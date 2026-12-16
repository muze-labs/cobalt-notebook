import { planFor, linkLabel } from './plan.mjs';
import { recorded, recordResults, resolveValue } from './records.mjs';

// One session belongs to one open copy. No grants survive reopening,
// replacing code, or switching accounts. Ignore replies from older runs.
export function calculationSession(app) {
  const state = app.runtime;
  const docs = state.documents;
  const copy = docs.id;
  const outcomes = new Map();
  const observed = new Map();
  const grants = new Map();
  const decisions = new Map();
  let worker;
  let ready = false;
  let version = 0;
  let latest;
  let program;
  let inputs;
  let timeout;
  let pendingStatus;
  let display;
  let loading = false;
  let closed = false;

  function current(ticket) {
    return !closed && ticket === version && docs === state.documents &&
      docs.id === copy && docs.owner === state.host.selectedWebId;
  }

  function paint(plan, message, outputs = []) {
    clearTimeout(pendingStatus);
    pendingStatus = undefined;
    display = grants.size ? undefined : { message, outputs };
    present(plan, message, outputs);
  }

  function present(plan, message, outputs) {
    const inline = {};
    outcomes.clear();
    observed.clear();
    const label = worker ? 'Stop calculations' : 'Enable calculations';
    app.data.solidCobaltRunLabel = label;
    // Keep Stop available even before the first rule in History.
    app.data.solidCobaltHasRules = { hidden: worker || plan.rules.length ? null : '' };
    const rows = app.data.solidCobaltBody;
    for (const [index, rule] of plan.rules.entries()) {
      const result = outputs[index];
      let outcome = result?.error ?? message;
      if (result?.recorded !== undefined) {
        outcome = 'Recorded · ' + result.recorded;
      }
      else if (Number.isFinite(result?.number)) {
        outcome = message + result.number;
      }
      outcomes.set(rule.id, outcome);
      const labelText = rule.name + ' · ' + outcome + ' · Read-only result';
      const number = result?.recorded ?? result?.number;
      const numeric = Number.isFinite(number);
      const figure = numeric && message !== 'Private · ' ? String(number) : outcome;
      let inlineValue = figure;
      if (outcome === 'Off') {
        inlineValue = '[' + rule.name + ']';
      }
      else if (outcome === 'Calculating…' || outcome === 'Checking…') {
        inlineValue = '…';
      }
      const key = 'r' + rule.id.slice(9);
      inline[key] = {
        'data-result': String(inlineValue),
        'data-caret-before': state.beforeResult === key ? '' : null,
        'aria-label': labelText, title: labelText
      };
      observed.set(rule.id, new Set(result?.local));
      const listed = app.data.solidCobaltValues.find(entry => entry.id === rule.id);
      if (listed) {
        listed.outcome = outcome;
      }
      for (const row of rows) {
        if (row.definition !== rule.id) {
          continue;
        }
        const access = decisions.get(rule.id);
        row.resultName = rule.name;
        row.runLabel = label;
        row.request = linkLabel(rule.link);
        row.permission = { hidden: rule.link ? null : '' };
        row.access = access || 'No access';
        row.allowLabel = grants.has(rule.id) ? 'Revoke access' : 'Allow read';
        row.refuse = { hidden: grants.has(rule.id) ? '' : null };
        row.figure = {
          'data-number': numeric ? '' : null,
          'aria-label': labelText, title: labelText
        };
        row.outcome = figure;
        row.reads = result?.reads?.join(' · ') ?? '';
      }
    }
    app.data.solidCobaltInline = inline;
  }

  function finishProgress() {
    clearTimeout(timeout);
    if (loading) {
      loading = false;
      if (!state.busy && !state.syncing) {
        state.host.clearProgress();
      }
    }
  }

  function terminate() {
    clearTimeout(pendingStatus);
    pendingStatus = undefined;
    display = undefined;
    finishProgress();
    worker?.terminate();
    worker = null;
    ready = false;
    grants.clear();
    decisions.clear();
    version++;
  }

  function failed(message) {
    terminate();
    paint(planFor(state.items), message);
  }

  function send() {
    if (ready && latest && current(latest.version)) {
      clearTimeout(timeout);
      timeout = setTimeout(() => failed('Stopped. Check for slow calculations.'), 3000);
      worker.postMessage(latest);
    }
  }

  function start() {
    loading = true;
    state.host.notify('Loading calculations…', { progress: true });
    const unavailable = () => failed('Runtime unavailable. Reconnect and enable again.');
    try {
      worker = new Worker('./calculate.js', { type: 'module' });
    }
    catch {
      unavailable();
      return;
    }
    const running = worker;
    timeout = setTimeout(unavailable, 30000);
    worker.onerror = event => {
      event.preventDefault();
      if (running === worker) {
        unavailable();
      }
    };
    worker.onmessage = ({ data }) => {
      if (running !== worker) {
        return;
      }
      if (data.ready) {
        ready = true;
        send();
        return;
      }
      if (!current(data.version)) {
        return;
      }
      finishProgress();
      if (data.error) {
        failed(data.error);
        return;
      }
      const { plan } = latest;
      paint(plan, plan.external.size ? 'Private · ' : 'Result · ', data.outputs);
      if (plan.rules.length && !grants.size) {
        recordResults(docs.store, copy, plan, data.outputs).then(() => {
          docs.onShelfChange?.(copy);
        }).catch(() => {
          if (current(data.version)) {
            state.host.notify('Could not record these results on this device.');
          }
        });
      }
    };
  }

  async function refresh({ ifChanged = false, reopen = false } = {}) {
    const plan = planFor(state.items);
    const hidden = (state.items[0].retained ?? []).filter(item => item.kind === 'calculation')
      .map(item => item.id);
    const code = JSON.stringify([plan.rules, hidden]);
    // Typing beside a result leaves the plan intact. Keep the displayed
    // value and any in-flight work, including a pending offline lookup.
    const nextInputs = JSON.stringify(plan.inputs);
    if (ifChanged && code === program && nextInputs === inputs) {
      return;
    }
    const localEdit = !reopen && code === program && nextInputs !== inputs &&
      !grants.size;
    inputs = nextInputs;
    // Reopening a draft leaves execution alone. A permission to read
    // a different notebook still belongs to the draft we just left.
    if (reopen || code !== program) {
      grants.clear();
      decisions.clear();
      program = code;
    }
    const ticket = ++version;
    latest = null;
    if (!plan.rules.length) {
      paint(plan, 'Off');
      if (worker) {
        // Drop the previous dependency graph without stopping the session.
        latest = { version: ticket, plan: { inputs: [], rules: [], external: new Map() } };
        send();
      }
      return;
    }
    // A quick number edit should go straight from one figure to the next.
    // Never hold a private result across an access or program change.
    const pending = worker ? 'Calculating…' : 'Checking…';
    if (localEdit && display) {
      // Structural edits also replace the calculation rows. Populate
      // them immediately and bound the wait across successive edits.
      if (!ifChanged) {
        present(plan, display.message, display.outputs);
      }
      pendingStatus ??= setTimeout(() => {
        if (current(version)) {
          paint(plan, pending);
        }
      }, 120);
    }
    else {
      paint(plan, pending);
    }
    if (!worker) {
      try {
        const cache = await recorded(docs.store, copy, plan);
        if (current(ticket)) {
          paint(plan, 'Off', plan.rules.map(rule => cache.has(rule.id)
            ? { recorded: cache.get(rule.id) } : null));
        }
      }
      catch {
        // A failed lookup must clear the previous figure too.
        if (current(ticket)) {
          paint(plan, 'Off');
        }
      }
      return;
    }
    plan.external = new Map();
    for (const [id, source] of grants) {
      const rule = plan.rules.find(item => item.id === id);
      try {
        const value = await resolveValue(docs, rule.link, source);
        if (!current(ticket)) {
          return;
        }
        plan.external.set(id, value.number);
        decisions.set(id, value.description);
      }
      catch (error) {
        if (!current(ticket)) {
          return;
        }
        decisions.set(id, error.message);
      }
    }
    if (current(ticket)) {
      latest = { version: ticket, plan };
      send();
    }
  }

  return {
    refresh, observed, outcomes,
    running: () => Boolean(worker),
    toggle() {
      if (worker) {
        terminate();
      }
      else {
        start();
        if (!worker) {
          return;
        }
      }
      return refresh();
    },
    granted: id => grants.has(id),
    decide(id, source) {
      if (source) {
        grants.set(id, source);
        decisions.set(id, 'Allowed for this session');
      }
      else {
        grants.delete(id);
        decisions.set(id, 'Access denied');
      }
      return refresh();
    },
    changed(id) {
      if (worker && grants.size && id !== copy) {
        refresh();
      }
    },
    close() {
      closed = true;
      terminate();
    }
  };
}
