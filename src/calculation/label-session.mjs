import { localSource } from './records.mjs';
import { planFor } from './plan.mjs';
import { documentView } from './reflection.mjs';

// A function in a linked design must come from the selected kept revision.
// Never start the template notebook, run its calculations or read its draft.
export function labelSession(app, docs, current) {
  let signature;
  let batch = 0;
  let pending;
  let shown = [];
  let pinned;
  let results = new Map();

  async function source(title) {
    if (!title.templateTarget) {
      return;
    }
    const target = title.templateTarget;
    const at = title.templateRevision;
    if (pinned?.target === target && pinned.at === at) {
      return pinned.functions;
    }
    const { step } = await localSource(docs, { target, at });
    const functions = planFor(step.blocks).rules.filter(rule => rule.isFunction);
    pinned = { target, at, functions };
    return functions;
  }

  function finish(id, outputs) {
    if (batch !== id || !pending || !current(pending.version)) {
      return;
    }
    shown = pending.calls;
    results = new Map(shown.map(({ key, name }, index) => [
      key, outputs?.[index] ?? { text: '[' + name + ']', error: 'Label unavailable' }
    ]));
    pending = null;
    app.actions.solidCobaltLabels();
    if (app.runtime.inspector?.current?.fn) {
      app.actions.solidCobaltInspectRefresh();
    }
  }

  async function send(id, worker, { version, calls, documentData }) {
    try {
      const state = app.runtime;
      const functions = await source(state.items[0]);
      if (!documentData) {
        const analyse = state.analyse ?? (await app.api.loadSyntax()).analyse;
        if (id !== batch || !current(version)) {
          return;
        }
        documentData = JSON.stringify(documentView(state.items, analyse));
      }
      if (id === batch && current(version)) {
        const placements = { calls, functions, documentData };
        worker.postMessage({ version, batch: id, plan: { placements } });
      }
    }
    catch {
      finish(id);
    }
  }

  return {
    finish,
    preview(name) {
      const calls = shown.filter(call => call.name === name);
      if (!calls.length) {
        return '';
      }
      if (app.runtime.items[0].templateTarget) {
        return 'These labels use the pinned template. Open it in Document settings to edit them.';
      }
      const lines = calls.slice(0, 3).map(({ key, here }, index) => {
        const result = results.get(key);
        const place = here.role === 'table' ? 'Table ' + (index + 1)
          : 'Page ' + here.pageNr + ' ' + here.role;
        return place + ' → ' + (result.error ?? (result.text || 'Empty'));
      });
      if (calls.length > lines.length) {
        lines.push('and ' + (calls.length - lines.length) + ' more');
      }
      return lines.join('\n');
    },
    previous() {
      return { results, pending: true };
    },
    clear() {
      batch++;
      pending = null;
      signature = undefined;
      shown = [];
      results.clear();
    },
    show(calls, worker, version, documentData) {
      const next = JSON.stringify([version, calls]);
      if (signature !== next) {
        signature = next;
        batch++;
        pending = { calls, version, documentData };
        send(batch, worker, pending);
      }
      return { results, pending: Boolean(pending) };
    }
  };
}
