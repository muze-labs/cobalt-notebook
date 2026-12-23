import { isPassage } from '../blocks/sections.mjs';
import { inputValue, inputKinds } from './plan.mjs';
import { binding } from './values.mjs';
import { callersByName } from './uses.mjs';
import { definitions, replaceNumber } from './catalogue.mjs';

// Resolve each step against the current draft. An approved function may
// run under a local name even before the proposed alias has been saved.
export function follow(items, steps, session, analyse, contextEntries) {
  const entries = contextEntries ?? definitions(items);
  const inspection = session?.inspection;
  const callers = contextEntries ? new Map() : callersByName(entries, inspection, analyse);
  let observed;
  let trace;
  let previous;
  const panes = [];
  for (const step of steps) {
    const entry = entries.find(item => item.id === step.id);
    if (!entry) {
      break;
    }
    const { id, kind, value } = entry;
    const alias = kind === 'reference';
    const linked = alias || kind === 'import';
    const source = alias ? entries.find(row => row.id === value.origin) : entry;
    const approved = linked && inspection?.approved?.get(source?.id);
    const fn = linked ? source?.value.role === 'function' : value.isFunction;
    const code = fn || kind === 'calculation';
    const path = step.path || value.name;
    // A calculation goes through Checking while a local input changes.
    // Keep an open local editor stable across that gap. Never retain
    // an inaccessible linked value or its former source text.
    const incoming = step.reverse ? previous?.callers : previous?.links;
    if (linked && step.path && !incoming?.some(link =>
      link.path === path && link.id === id)) {
      break;
    }
    if (step.reverse) {
      trace = undefined;
    }
    if (kind === 'calculation' && !fn) {
      trace = inspection?.traces.get(id) ?? [];
    }
    const text = linked ? String(inputValue(approved) ?? '') : value.text;
    const scope = path.slice(0, path.lastIndexOf('.') + 1);
    // With no particular calculation selected, combine calls across runs
    // of this function in the current evaluation.
    if (!trace && !observed) {
      observed = [...(inspection?.traces.values() ?? [])].flat();
    }
    const used = (trace ?? observed).filter(edge => edge.from === path);
    const syntax = code && analyse && (!linked || approved) ? analyse(text, fn) : null;
    const links = [];
    const updates = new Map();
    function checkUpdate(entry) {
      const id = entry.kind === 'reference' ? entry.value.origin : entry.id;
      const info = session?.access?.status.get(id);
      if (info?.update || info?.live) {
        const { id: sourceId, alias } = info.link;
        const label = info.live ? 'Following $.' + alias + ' edits'
          : 'Review $.' + alias + ' update';
        updates.set(sourceId, { id: sourceId, label });
      }
    }
    checkUpdate(entry);
    function add(name, origin, observed) {
      if (links.some(link => link.path === name)) {
        return;
      }
      const target = entries.find(row => row.value.name === name) ??
        entries.find(row => row.id === origin) ??
        entries.find(entry => entry.kind === 'table' &&
          entry.value.rows.some(row => row.name === name));
      if (target) {
        checkUpdate(target);
        links.push({ id: target.id, path: name, observed });
      }
    }
    for (const edge of used) {
      add(edge.path, edge.origin, true);
    }
    for (const name of syntax?.names ?? []) {
      const root = name.split('.')[0];
      const localTable = !scope && root !== name && entries.some(entry =>
        entry.kind === 'table' && (entry.value.name === root ||
          entry.value.rows.some(row => row.name === root)));
      add(localTable ? root : scope + name, undefined, false);
    }
    const origin = source?.value.name ?? 'Missing source';
    const detail = linked ? (origin === path ? 'Read only' : origin + ' · Read only') : '';
    const outcome = linked && !approved ? 'Review linked notebooks'
      : !linked && fn ? inspection?.preview?.(path) ?? ''
      : !linked && code ? session?.outcomes.get(id) ?? '' : '';
    const type = linked ? source?.value.role : kind;
    previous = { id, kind, type, path, scope, text, syntax, links, updates,
      available: !linked || Boolean(approved),
      callers: [...(callers.get(path)?.values() ?? [])],
      reading: step.reverse ? previous?.path : undefined,
      detail, outcome, code, linked, fn, command: value.isCommand,
      provider: linked && source?.kind === 'import' ? source : null,
      visible: kind === 'calculation' && items.some(item =>
        (item.definition ?? item.id) === id) };
    panes.push(previous);
  }
  if (previous) {
    // The local name of an imported function can change its receiver.
    // Highlight calls by either name, but keep their inputs distinct.
    const origin = previous.provider?.id ?? previous.id;
    previous.uses = new Set([previous.path]);
    for (const { id, kind, value } of entries) {
      if (id === origin || (kind === 'reference' && value.origin === origin)) {
        previous.uses.add(value.name);
      }
    }
  }
  return panes;
}

// Keep the block objects mounted. The title owns retained definitions.
// Return every changed block so the caller can record one undo step.
export function editDefinition(items, id, text) {
  const changed = [];
  for (const item of items) {
    if (item.kind === 'calculation' && (item.definition ?? item.id) === id) {
      item.value = { ...item.value, text };
      changed.push(item);
    }
    if (isPassage(item.kind)) {
      const original = item.value;
      for (const index of original.annotations.keys()) {
        const mark = item.value.annotations[index];
        if (binding(mark.tag)?.id === id.slice(9)) {
          item.value = replaceNumber(item.value, mark, text);
        }
      }
      if (item.value !== original) {
        changed.push(item);
      }
    }
    const retained = item.retained?.find(entry => entry.id === id);
    if (retained &&
        (inputKinds.includes(retained.kind) || retained.kind === 'calculation')) {
      retained.value = { ...retained.value, text };
      changed.push(item);
    }
  }
  return changed;
}
