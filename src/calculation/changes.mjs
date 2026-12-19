import { isPassage } from '../blocks/sections.mjs';
import { binding, numeric } from './values.mjs';
import { definitions, replaceNumber } from './catalogue.mjs';
import { validName } from './plan.mjs';

// Proposals are applied to a fresh draft only after the writer reviews
// them. Any mismatch rejects the whole edit, including earlier fields.
export function applyChanges(items, changes) {
  const next = structuredClone(items);
  const known = definitions(next);
  const retained = next[0].retained ??= [];
  const seen = new Set();
  for (const change of changes) {
    const { name, number, before, origin } = change;
    const matches = known.filter(entry => entry.value.name === name);
    if (!validName(name) || seen.has(name) || matches.length > 1 ||
        known.some(entry => entry.value.alias === name ||
          entry.value.rows?.some(row => row.name === name))) {
      throw new Error('changes: Check the name ' + name + '.');
    }
    seen.add(name);
    const entry = matches[0];
    const id = entry?.id ?? 'urn:uuid:' + crypto.randomUUID();
    if (origin) {
      const source = known.find(entry => entry.id === origin);
      if (source?.kind !== 'import' || source.value.role !== 'function' ||
          (entry && entry.kind !== 'reference')) {
        throw new Error('changes: Check the linked function.');
      }
      const value = { name, origin };
      if (entry) {
        entry.value = value;
      }
      else {
        retained.push({ id, kind: 'reference', value });
      }
      continue;
    }
    const text = String(number);
    if (!Number.isFinite(number) || numeric(text) !== number ||
        (entry && entry.kind !== 'number') ||
        (entry ? numeric(entry.value.text) : undefined) !== before) {
      throw new Error('changes: Check the editable number ' + name + '.');
    }
    if (!entry) {
      retained.push({ id, kind: 'number', value: { name, text } });
      continue;
    }
    entry.value.text = text;
    for (const item of next) {
      if (!isPassage(item.kind)) {
        continue;
      }
      for (const i of item.value.annotations.keys()) {
        const mark = item.value.annotations[i];
        if (binding(mark.tag)?.id === id.slice(9)) {
          item.value = replaceNumber(item.value, mark, text);
        }
      }
    }
  }
  if (!retained.length) {
    delete next[0].retained;
  }
  return next;
}
