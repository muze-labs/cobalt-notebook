import { labelSession } from './label-session.mjs';
import { needsPlacements } from '../pages/placement.mjs';
import { showComputedTables, releaseLabels } from '../tables/computed.mjs';
import { documentView } from './reflection.mjs';
import { execution } from './decisions.mjs';
import { permissions } from './permissions.mjs';
import { updateResultView } from '../tables/view.mjs';
import { planFor, linkLabel, inputValue } from './plan.mjs';
import { recorded, recordResults, resolveValue } from './records.mjs';

const reviewLinks = 'Review linked notebooks';

function inlineResult(figure, label, review, before) {
  return {
    'data-result': String(figure), 'aria-label': label,
    title: review ? label : 'Inspect ' + label,
    'data-caret-before': before ? '' : null,
    role: 'button',
    tabindex: '0',
    'data-simply-command': review ? 'solidCobaltLinked' : 'solidCobaltInspect'
  };
}

// One session belongs to one open copy. Ignore replies from older runs.
export function calculationSession(app) {
  const state = app.runtime;
  const docs = state.documents;
  const copy = docs.id;
  const outcomes = new Map();
  const figures = new Map();
  const observed = new Map();
  const grants = new Map();
  const access = permissions(docs);
  const preference = execution(docs);
  const labels = labelSession(app, docs, current);
  const inspection = { traces: new Map(), preview: labels.preview };
  let completed;
  let trialId = 0;
  let pendingTrial;

  function canTry() {
    return worker && completed === version && current(version) && latest &&
      !latest.plan.members.length && !latest.plan.rules.some(rule => rule.link);
  }

  function sendTrial(trial) {
    pendingTrial?.();
    return new Promise(resolve => {
      pendingTrial = resolve;
      worker.postMessage({ version, trialId: ++trialId, plan: { trial } });
    });
  }

  function showConsoleButton(available) {
    app.data.solidCobaltConsoleAvailable = {
      hidden: available ? null : '',
      'aria-expanded': String(app.data.solidCobaltConsolePanel?.hidden === null)
    };
  }

  function invalidateTrial(discard) {
    state.controlRun = null;
    if (state.controlAnswers) {
      for (const control of state.controlAnswers) {
        control.answer = [];
      }
      state.controlAnswers.clear();
    }
    pendingTrial?.();
    pendingTrial = null;
    if (state.trial) {
      if (discard) {
        app.actions.solidCobaltEndTrial();
      }
      else {
        app.actions.solidCobaltEarlierResults();
      }
    }
  }

  let mode;
  const proposals = new Map();
  let analyseDocument;
  const linkedRun = () => grants.size || access.grants.size;

  const decisions = new Map();
  let worker;
  let ready = false;
  let version = 0;
  let latest;
  let program;
  let inputs;
  let previousDocument;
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
    // A new paragraph remounts page rows even if every input is
    // unchanged. Keep local figures during edits within one permission scope.
    const reusable = !linkedRun() && !outputs.some(row => row?.changes?.length);
    display = { message, outputs, reusable, reflecting: Boolean(plan.documentData) };
    present(plan, message, outputs);
  }

  function present(plan, message, outputs) {
    const inline = {};
    proposals.clear();
    outcomes.clear();
    figures.clear();
    observed.clear();
    inspection.approved = plan.approved;
    inspection.traces.clear();
    const label = worker ? 'Stop calculations' : 'Enable calculations';
    app.data.solidCobaltRunLabel = worker ? 'Stop' : 'Run';
    app.data.solidCobaltRunIcon = {
      href: '../assets/feather-icons.svg#' + (worker ? 'square' : 'play')
    };
    // Keep Stop available even before the first rule in History.
    app.data.solidCobaltHasRules = {
      hidden: worker || plan.rules.length || plan.inputs.some(input => !input.type) ||
        state.items[0].actions?.length || state.items.some(item => item.kind === 'command') ||
        needsPlacements(state.items) ? null : '',
      'aria-label': worker ? 'Stop calculations' : 'Run calculations', title: label
    };
    // Numbers are editable in prose. Text and booleans can be empty or
    // change length, so their placements refer to the inspector value.
    for (const input of plan.inputs) {
      if (input.type === 'text' || input.type === 'boolean') {
        const key = 'r' + input.identity.slice(9);
        const shown = input.raw || '""';
        inline[key] = inlineResult(shown, input.name + ' · ' + shown,
          false, state.beforeResult === key);
      }
    }
    const rows = app.data.solidCobaltBody;
    for (const member of plan.members) {
      if (member.kind !== 'import') {
        continue;
      }
      const source = plan.approved?.get(member.id);
      const value = inputValue(source);
      const outcome = value !== undefined ? String(value) : '[' + member.name + ']';
      const label = member.name + ' · ' + outcome;
      const key = 'r' + member.id.slice(9);
      inline[key] = inlineResult(outcome, label, false, state.beforeResult === key);
      outcomes.set(member.id, outcome);
      if (value !== undefined && member.role !== 'function') {
        figures.set(member.id, { value });
      }
    }
    for (const [index, rule] of plan.rules.entries()) {
      const result = outputs[index];
      let outcome = result?.error?.replace(/^(engine|execute|plan): /, '') ?? message;
      const value = result?.recorded ?? result?.number ?? result?.text;
      const hasValue = value !== undefined;
      const count = result?.table?.cells.length;
      const summary = count === undefined ? value : count + (count === 1 ? ' row' : ' rows');
      if (hasValue) {
        const prefix = result.recorded !== undefined ? 'Recorded · ' : message;
        outcome = prefix + summary;
        figures.set(rule.id, { value: summary, recorded: result.recorded !== undefined });
      }
      else if (result?.noResult) {
        outcome = 'No result';
      }
      const definition = rule.isFunction;
      if (definition) {
        outcome = 'Function';
      }
      if (result?.changes?.length) {
        proposals.set(rule.id, result.changes);
        if (!hasValue) {
          outcome = 'Changes ready';
        }
      }
      if (result?.unchanged) {
        outcome = 'No changes';
      }
      outcomes.set(rule.id, outcome);
      const labelText = definition ? 'Function ' + rule.name
        : rule.name + ' · ' + outcome + ' · Read-only result';
      const review = !definition && (message === reviewLinks || result?.reviewLinks);
      const figure = hasValue ? String(value) : outcome;
      let inlineValue = figure;
      if (result?.noResult) {
        inlineValue = '';
      }
      else if (outcome === 'Off') {
        inlineValue = '[' + rule.name + ']';
      }
      else if (outcome === 'Calculating…' || outcome === 'Checking…') {
        inlineValue = '…';
      }
      const key = 'r' + rule.id.slice(9);
      const description = review ? reviewLinks + ' · ' + rule.name : labelText;
      inline[key] = inlineResult(review ? reviewLinks : inlineValue,
        description, review, state.beforeResult === key);
      inspection.traces.set(rule.id, result?.trace ?? []);
      observed.set(rule.id, new Set(result?.local));
      for (const row of rows) {
        if (row.definition !== rule.id) {
          continue;
        }
        const access = decisions.get(rule.id);
        row.resultName = rule.name;
        row.proposed = { hidden: proposals.has(rule.id) ? null : '' };
        row.renameLabel = definition ? 'Rename function' : 'Rename calculation';
        row.hideLabel = definition ? 'Hide function' : 'Hide calculation';
        row.legacy = { hidden: definition ? '' : null };
        row.runLabel = label;
        row.request = linkLabel(rule.link);
        row.permission = { hidden: rule.link ? null : '' };
        row.access = access || 'No access';
        row.allowLabel = grants.has(rule.id) ? 'Revoke access' : 'Allow read';
        row.refuse = { hidden: grants.has(rule.id) ? '' : null };
        let figureLabel = labelText;
        row.reviewLinks = { hidden: review ? null : '' };
        const selected = state.items.find(item => item.id === row.id)?.view === 'table';
        updateResultView(row, rule.name, selected, result, state.items);
        let shown = figure;
        if (selected && result?.table) {
          shown = summary;
          figureLabel = rule.name + ' · ' + shown + ' · Read only';
        }
        else if (selected && hasValue) {
          shown = result.recorded !== undefined
            ? 'Run to show table' : 'Table unavailable · ' + figure;
        }
        row.figure = {
          hidden: review && message === reviewLinks ? '' : null,
          'data-figure': hasValue ? '' : null,
          'aria-label': figureLabel, title: figureLabel
        };
        row.outcome = shown;
        row.reads = result?.reads?.join(' · ') ?? '';
      }
    }
    showComputedTables(app, plan, outputs, !worker);
    for (const [id, section] of state.explanations ?? []) {
      const field = inline['r' + section.result.slice(9)];
      if (field?.['data-simply-command'] === 'solidCobaltInspect') {
        field.title = field['aria-label'];
        if (state.reader) {
          const label = field['aria-label'] + ' · ' + section.heading.value.text;
          inline['e' + id.slice(9)] = { ...field, title: label, 'aria-label': label };
        }
      }
    }
    if (state.reader) {
      for (const [key, field] of Object.entries(inline)) {
        if (key.startsWith('r')) {
          field.role = 'img';
          field.tabindex = null;
          field.title = field['aria-label'];
          field['data-simply-command'] = null;
        }
      }
    }
    app.data.solidCobaltInline = inline;
    app.actions?.solidCobaltLabels?.();
    app.actions?.solidCobaltInspectRefresh?.();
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
    showConsoleButton(false);
    invalidateTrial(true);
    clearTimeout(pendingStatus);
    pendingStatus = undefined;
    display = undefined;
    finishProgress();
    analyseDocument = null;
    labels.clear();
    completed = undefined;
    previousDocument = undefined;
    latest = null;
    worker?.terminate();
    worker = null;
    ready = false;
    access.stopFollowing();
    access.clear();
    grants.clear();
    decisions.clear();
    version++;
  }

  function failed(message) {
    // Don't retry a broken runtime on every keystroke. The user can
    // restart manually, or try again on the next open.
    mode = 'stop';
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

  // Only an actual read needs a snapshot. Discard the first pass before
  // showing or recording anything, then rerun the same local program.
  async function supplyDocument(ticket) {
    let analyse = state.analyse;
    if (!analyse) {
      loading = true;
      state.host.notify('Loading document analysis…', { progress: true });
      try {
        analyse = (await app.api.loadSyntax()).analyse;
      }
      catch {
        if (current(ticket)) {
          failed('Document analysis unavailable. Reconnect and enable again.');
        }
        return;
      }
    }
    if (current(ticket)) {
      analyseDocument = analyse;
      await refresh();
    }
  }

  function start() {
    loading = true;
    state.host.notify('Loading calculations…', { progress: true });
    const unavailable = () => failed('Runtime unavailable. Reconnect and enable again.');
    try {
      worker = new Worker(state.host.standalone?.workerURL ?? './calculate.js',
        { type: state.host.standalone ? 'classic' : 'module' });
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
      if (data.trialId) {
        if (trialId === data.trialId) {
          pendingTrial?.(data.result);
          pendingTrial = null;
        }
        return;
      }
      if (data.batch) {
        labels.finish(data.batch, data.outputs);
        return;
      }
      finishProgress();
      if (data.error) {
        failed(data.error);
        return;
      }
      const { plan } = latest;
      if (data.outputs.some(result => result?.needsDocument)) {
        return supplyDocument(data.version);
      }
      completed = data.version;
      showConsoleButton(canTry());
      paint(plan, 'Result · ', data.outputs);
      if (!state.reader && plan.rules.some(rule => !rule.isFunction) && !linkedRun() && !plan.documentData) {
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

  async function refresh({ ifChanged, rebuild, reopen } = {}) {
    const plan = planFor(state.items);
    const hidden = (state.items[0].retained ?? []).filter(item => item.kind === 'calculation')
      .map(item => item.id);
    const links = plan.members.filter(member => member.kind === 'import');
    if (reopen || !links.length) {
      access.stopFollowing();
    }
    const placed = needsPlacements(state.items);
    const hasCommands = state.items.some(item => item.kind === 'command');
    const title = state.items[0];
    const design = placed && [title.tableLabel, title.templateTarget, title.templateRevision];
    const code = JSON.stringify([plan.rules, hidden, links, design, hasCommands]);
    // A changed program may no longer use the document.
    if (reopen || code !== program || plan.members.length) {
      analyseDocument = null;
    }
    if (analyseDocument && worker) {
      plan.documentData = JSON.stringify(documentView(state.items, analyseDocument));
    }
    const nextInputs = JSON.stringify([plan.inputs, plan.members]);
    const changed = nextInputs !== inputs || previousDocument !== plan.documentData ||
      placed && (ifChanged || rebuild);
    if (!reopen && (ifChanged || rebuild) && code === program && !changed) {
      // A console query may read prose even if no live rule reads it.
      invalidateTrial(false);
      if (!rebuild) {
        app.actions?.solidCobaltLabels?.();
      }
      if (rebuild && display) {
        plan.approved = inspection.approved;
        present(plan, display.message, display.outputs);
      }
      return;
    }
    const localEdit = !reopen && code === program && changed &&
      !linkedRun() && display?.reflecting === Boolean(plan.documentData);
    previousDocument = plan.documentData;
    inputs = nextInputs;
    // Older read(name, source) permissions belong to the exact rule.
    // Notebook decisions are restored separately from local storage.
    if (reopen || code !== program) {
      labels.clear();
      access.clear();
      grants.clear();
      decisions.clear();
      program = code;
    }
    showConsoleButton(false);
    invalidateTrial(reopen || plan.members.length || !plan.rules.length ||
      plan.rules.some(rule => rule.link));
    const ticket = ++version;
    proposals.clear();
    latest = null;
    if (!mode) {
      paint(plan, 'Checking…');
      const saved = await preference.mode().catch(() => 'stop');
      if (!current(ticket)) {
        return;
      }
      mode = saved;
    }
    // A fresh copy can evaluate its own calculations. Adding a link
    // ends automatic execution until the user reviews the linked run.
    const automatic = mode === 'auto' && !plan.members.length &&
      !plan.rules.some(rule => rule.link) &&
      (placed || hasCommands || plan.rules.some(rule => !rule.isFunction));
    const enabled = mode === 'run' || automatic;
    if (enabled && !worker) {
      start();
      if (!worker) {
        return;
      }
    }
    else if (!enabled && worker) {
      terminate();
      return refresh();
    }
    if (links.length) {
      paint(plan, 'Checking…');
      await access.load(plan, () => current(ticket));
      if (!current(ticket)) {
        return;
      }
      if (worker && [...access.status.values()].some(info => !info.ready)) {
        paint(plan, reviewLinks);
        return;
      }
    }
    if (!plan.rules.length && !placed && !hasCommands) {
      paint(plan, 'Off');
      if (worker) {
        // Drop the previous dependency graph without stopping the session.
        latest = { version: ticket, plan: { ...plan, external: new Map() } };
        send();
      }
      return;
    }
    // A quick number edit should go straight from one figure to the next.
    // Never hold a private result across an access or program change.
    const pending = worker ? 'Calculating…' : 'Checking…';
    if (localEdit && display?.reusable) {
      // Structural edits also replace the calculation rows. Populate
      // them immediately and bound the wait across successive edits.
      if (!ifChanged) {
        present(plan, display.message, display.outputs);
      }
      showComputedTables(app, plan, [], false);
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
        plan.external.set(id, inputValue(value));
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
    refresh, observed, outcomes, figures, access, proposals, inspection,
    canTry,
    trialSource(id) {
      return canTry() && display?.outputs.find(row => row.id === id && !row.definition);
    },
    async tryCalculation(source) {
      const trial = state.trial;
      const ticket = version;
      if (!canTry()) {
        return;
      }
      const analyse = state.analyse ?? (await app.api.loadSyntax()).analyse;
      if (!current(ticket) || state.trial !== trial) {
        return;
      }
      // Parse as a parenthesized expression first. Never execute twice
      // to distinguish an expression from a body with an explicit return.
      const expression = source.trim().replace(/;$/, '');
      const text = analyse(expression, true).problem
        ? source : 'return (' + expression + '\n)';
      const documentData = latest.plan.documentData ??
        JSON.stringify(documentView(state.items, analyse));
      return sendTrial({ text, documentData });
    },
    tryAction(action) {
      if (canTry()) {
        return sendTrial({ action });
      }
    },
    place(calls) {
      if (!worker) {
        return;
      }
      if (completed !== version || !latest) {
        return labels.previous();
      }
      const { plan } = latest;
      if (plan.members.length || plan.rules.some(rule => rule.link)) {
        return;
      }
      return labels.show(calls, worker, version, plan.documentData);
    },
    current: () => current(version),
    review() {
      const ticket = version;
      return () => current(ticket);
    },
    running: () => Boolean(worker),
    resume() {
      mode = undefined;
      state.channel?.postMessage({ type: 'execution', copy });
      return refresh();
    },
    async toggle() {
      const enable = !worker;
      mode = enable ? 'run' : 'stop';
      if (worker) {
        terminate();
      }
      else {
        start();
        if (!worker) {
          return;
        }
      }
      const refreshed = refresh();
      try {
        await preference.save(enable);
        state.channel?.postMessage({ type: 'execution', copy });
      }
      catch {
        if (current(version)) {
          state.host.notify('Could not remember this setting on this device.');
        }
      }
      return refreshed;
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
      if (id?.type === 'code-edit') {
        access.advance(id);
        id = id.copy;
      }
      if (id?.type === 'execution' && id.copy === copy) {
        mode = undefined;
        refresh();
      }
      else if (id?.type === 'linked' && id.copy === copy) {
        refresh();
      }
      else if (typeof id === 'string' && id !== copy &&
          (grants.size || access.watches(id))) {
        refresh();
      }
    },
    close() {
      closed = true;
      for (const table of state.computedTables?.values() ?? []) {
        releaseLabels(table);
      }
      state.computedTables?.clear();
      terminate();
    }
  };
}
