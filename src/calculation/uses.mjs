import { isPassage } from '../blocks/sections.mjs';
import { binding, resultBinding, resultMarker } from './values.mjs';

// Cache possible references for unchanged code, indexed by the draft value
// or approved source object. Dropping access also drops the cache key.
const parsed = new WeakMap();
export function referencesIn(source, fn, analyse) {
  const prior = parsed.get(source);
  if (prior?.text === source.text && prior.fn === fn) {
    return prior.references;
  }
  const { names, problem, dynamic } = analyse(source.text, fn);
  const references = { names, problem, dynamic };
  parsed.set(source, { text: source.text, fn, references });
  return references;
}

// Index direct callers by the name they read. A function can run as
// Rates.cost or as cost, with a different meaning of $.rate in each.
export function callersByName(entries, inspection, analyse) {
  const callers = new Map();
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const byName = new Map();
  const code = new Map();
  for (const entry of entries) {
    const name = entry.value.name;
    byName.set(name, byName.has(name) ? null : entry);
    if (entry.kind === 'table') {
      for (const row of entry.value.rows) {
        if (row.name) {
          byName.set(row.name, byName.has(row.name) ? null : entry);
        }
      }
    }
  }
  function add(target, caller, observed) {
    const root = target.split('.')[0];
    if (!byName.has(target) && byName.get(root)?.kind === 'table') {
      target = root;
    }
    if (!byName.get(target)) {
      return;
    }
    const entry = byName.get(target);
    if (entry.kind === 'table' && target !== entry.value.name) {
      add(entry.value.name, caller, observed);
    }
    if (!callers.has(target)) {
      callers.set(target, new Map());
    }
    const group = callers.get(target);
    if (!group.has(caller.path) || observed) {
      group.set(caller.path, { ...caller, observed, reverse: true });
    }
  }

  const traces = [...(inspection?.traces.values() ?? [])];
  // A proposed alias can be called before the writer keeps it.
  for (const trace of traces) {
    for (const { path, origin } of trace) {
      if (origin && !byName.has(path) && inspection.approved?.has(origin)) {
        byName.set(path, byId.get(origin));
      }
    }
  }
  for (const [path, entry] of byName) {
    if (!entry || !path) {
      continue;
    }
    const { id, kind, value } = entry;
    const linked = kind === 'import' || kind === 'reference';
    const origin = kind === 'reference' ? value.origin : id;
    const source = linked ? inspection?.approved?.get(origin) : value;
    const fn = linked ? byId.get(origin)?.value.role === 'function' : value.isFunction;
    if (typeof source?.text !== 'string' || (!fn && kind !== 'calculation')) {
      continue;
    }
    const caller = { id, path, fn: Boolean(fn) };
    code.set(path, caller);
    const scope = path.slice(0, path.lastIndexOf('.') + 1);
    if (analyse) {
      for (const name of referencesIn(source, fn, analyse).names) {
        add(scope + name, caller, false);
      }
    }
  }
  for (const trace of traces) {
    for (const { from, path } of trace) {
      const caller = code.get(from);
      if (caller) {
        add(path, caller, true);
      }
    }
  }
  return callers;
}

// Inline results occupy one character. Display the definition name
// in the excerpt without copying a transient result into the draft.
export function passages(items, current) {
  const rows = [];
  for (const { id, kind, value } of items) {
    if (!isPassage(kind)) {
      continue;
    }
    for (const { tag, range } of value.annotations) {
      const result = resultBinding(tag);
      const mark = result ?? binding(tag);
      if (!mark || 'urn:uuid:' + mark.id !== current.id) {
        continue;
      }
      const [start, end] = range;
      const before = value.text.slice(Math.max(0, start - 34), start);
      const after = value.text.slice(end, end + 34);
      const label = result ? current.path : value.text.slice(start, end);
      const text = (start > 34 ? '…' : '') + before + '[' + label + ']' + after +
        (end + 34 < value.text.length ? '…' : '');
      rows.push({
        id: id + '/' + (mark.instance ?? start), block: id, start, end,
        instance: mark.instance, result: Boolean(result),
        text: text.replaceAll(resultMarker, '…').trim()
      });
    }
  }
  return rows;
}
