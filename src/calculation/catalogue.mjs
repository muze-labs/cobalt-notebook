import { isPageValue } from '../pages/counters.mjs';
import { isPassage } from '../blocks/sections.mjs';
import { sameValue } from '../history/edits.mjs';
import { binding, valueTag, resultBinding, resultTag, resultMarker } from './values.mjs';

// Each document snapshot has exactly one title block. It carries the
// definitions that no longer have an occurrence, outside its public text.
function occurrences(items) {
  const result = [];
  for (const item of items) {
    if (item.kind === 'calculation' || item.kind === 'table') {
      result.push({ id: item.definition ?? item.id, kind: item.kind, value: item.value });
    }
    if (isPassage(item.kind)) {
      for (const mark of item.value.annotations) {
        const field = binding(mark.tag);
        if (field) {
          const text = item.value.text.slice(...mark.range);
          result.push({ id: 'urn:uuid:' + field.id, kind: 'number',
            value: { text, name: field.name } });
        }
      }
    }
  }
  return result;
}

export function definitions(items) {
  const values = new Map();
  for (const entry of occurrences(items)) {
    const earlier = values.get(entry.id);
    if (earlier && (earlier.kind !== entry.kind ||
        !sameValue(earlier.value, entry.value))) {
      throw new Error('catalogue: Conflicting occurrences of one definition.');
    }
    values.set(entry.id, entry);
  }
  for (const entry of items[0]?.retained ?? []) {
    if (values.has(entry.id)) {
      throw new Error('catalogue: Duplicate retained definition.');
    }
    values.set(entry.id, entry);
  }
  return [...values.values()];
}

// Other paragraphs may show the same number. Move their formatting
// endpoints with the replacement, preserving surrounding emphasis.
export function replaceNumber(fragment, mark, text) {
  const [start, end] = mark.range;
  const delta = text.length - (end - start);
  const updated = structuredClone(fragment);
  updated.text = fragment.text.slice(0, start) + text + fragment.text.slice(end);
  for (const other of updated.annotations) {
    if (other.tag === mark.tag) {
      other.range = [start, start + text.length];
      continue;
    }
    other.range = other.range.map(offset => {
      if (offset <= start) {
        return offset;
      }
      return offset >= end ? offset + delta : Math.min(offset, start + text.length);
    });
  }
  return updated;
}

// A paragraph can contain several copies. Only the changed occurrence
// supplies the new digits, even when it is the last one in that paragraph.
export function synchronize(items, edited, before, caret) {
  const prior = new Map(occurrences(before ? [before] : []).map(entry =>
    [entry.id, entry.value.text]));
  const changes = new Map();
  for (const entry of occurrences([edited])) {
    if (entry.kind === 'calculation' || prior.get(entry.id) !== entry.value.text) {
      changes.set(entry.id, entry.value);
    }
  }
  const peers = [];
  for (const [index, item] of items.entries()) {
    let value = item.value;
    if (item.kind === 'calculation' && item.id !== edited.id) {
      const replacement = changes.get(item.definition ?? item.id);
      if (replacement) {
        value = structuredClone(replacement);
      }
    }
    if (isPassage(item.kind)) {
      for (const position of value.annotations.keys()) {
        const mark = value.annotations[position];
        const field = binding(mark.tag);
        const replacement = field && changes.get('urn:uuid:' + field.id);
        if (!replacement || value.text.slice(...mark.range) === replacement.text) {
          continue;
        }
        const [start, end] = mark.range;
        if (item.id === edited.id && caret && end <= caret.offset) {
          caret.offset += replacement.text.length - (end - start);
        }
        value = replaceNumber(value, mark, replacement.text);
      }
    }
    if (value !== item.value) {
      items[index] = { ...item, value };
      peers.push(items[index]);
    }
  }
  return peers;
}

function setRetained(items, retained) {
  const title = { ...items[0] };
  if (retained.length) {
    title.retained = retained;
  }
  else {
    delete title.retained;
  }
  items[0] = title;
}

// Record the disappearance in the same undo step as the passage edit.
export function retainMissing(before, after) {
  const remaining = new Set(definitions(after).map(item => item.id));
  const missing = definitions(before).filter(item => !remaining.has(item.id));
  if (missing.length) {
    setRetained(after, [...(after[0].retained ?? []), ...missing]);
    return true;
  }
  return false;
}

export function insertValue(items, field, entry, edit) {
  const { item, start, end } = field;
  const next = items.slice();
  const value = structuredClone(item.value);
  const number = entry.kind === 'number';
  const text = number ? entry.value.text : resultMarker;
  const instance = crypto.randomUUID();
  const id = isPageValue(entry.id) ? entry.id : entry.id.slice(9);
  const tag = number ? valueTag(id, entry.value.name, instance) : resultTag(id, instance);
  // Preserve formatting covering the selection, including an exact match.
  const formats = value.annotations.filter(mark => !binding(mark.tag) &&
    !resultBinding(mark.tag) && start < end &&
    mark.range[0] <= start && mark.range[1] >= end);
  value.annotations = value.annotations.filter(mark => !formats.includes(mark));
  edit.deleteRange(value, start, end);
  edit.insertText(value, start, text, { growAtEnd: false });
  for (const mark of formats) {
    mark.range[1] += text.length - (end - start);
    value.annotations.push(mark);
  }
  const offset = start + text.length;
  value.annotations.push({ range: [start, offset], tag, order: edit.getNextOrder(value) });
  next[items.indexOf(item)] = { ...item, value };
  if (number) {
    setRetained(next, (next[0].retained ?? []).filter(kept => kept.id !== entry.id));
  }
  const retained = retainMissing(items, next);
  return { next, offset, retained };
}

export function referenceCount(items, id) {
  let total = 0;
  for (const item of items) {
    if (isPassage(item.kind)) {
      total += item.value.annotations.filter(mark =>
        resultBinding(mark.tag)?.id === id.slice(9)).length;
    }
  }
  return total;
}

export function forget(items, id) {
  const entry = definitions(items).find(item => item.id === id);
  const next = structuredClone(items).filter(item =>
    !['calculation', 'table'].includes(item.kind) || (item.definition ?? item.id) !== id);
  setRetained(next, (next[0].retained ?? []).filter(entry => entry.id !== id));
  for (const item of next) {
    if (isPassage(item.kind)) {
      // Never turn a private or stale computed figure into stored prose.
      for (const index of item.value.annotations.keys()) {
        const mark = item.value.annotations[index];
        if (resultBinding(mark.tag)?.id === id.slice(9)) {
          item.value = replaceNumber(item.value, mark, '[' + entry.value.name + ']');
        }
      }
      item.value.annotations = item.value.annotations.filter(mark =>
        binding(mark.tag)?.id !== id.slice(9) && resultBinding(mark.tag)?.id !== id.slice(9));
    }
  }
  return next;
}

export function restore(items, definition, block, tableIndex = items.length) {
  const next = items.slice();
  const retained = next[0].retained ?? [];
  if (definition.kind === 'text' || definition.kind === 'boolean') {
    const paragraph = block('prose', resultMarker);
    const tag = resultTag(definition.id.slice(9), crypto.randomUUID());
    paragraph.value.annotations.push({ range: [0, 1], tag, order: 0 });
    next.push(paragraph);
    return next;
  }
  setRetained(next, retained.filter(item => item.id !== definition.id));
  if (definition.kind === 'table') {
    const existing = next.find(item => item.kind === 'table' &&
      (item.definition ?? item.id) === definition.id);
    const placement = existing
      ? { id: 'urn:uuid:' + crypto.randomUUID(), kind: 'table',
          definition: definition.id, value: existing.value }
      : structuredClone(definition);
    next.splice(tableIndex, 0, placement);
  }
  else if (definition.kind === 'calculation') {
    if (next.some(item => item.id === definition.id)) {
      const row = block('calculation');
      row.value = structuredClone(definition.value);
      row.definition = definition.id;
      next.push(row);
    }
    else {
      next.push(structuredClone(definition));
    }
  }
  else {
    const { text, name } = definition.value;
    const paragraph = block('prose', text);
    const tag = valueTag(definition.id.slice(9), name);
    paragraph.value.annotations.push({ range: [0, text.length], tag, order: 0 });
    next.push(paragraph);
  }
  return next;
}

export function readers(items, name, observed = new Map()) {
  // A literal in an unvisited branch is still useful to warn about.
  // Never run code to discover uses or claim the list is exhaustive.
  const parts = name.split('.');
  if (parts.length > 2 || parts.some(part => !/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(part))) {
    return [];
  }
  const path = parts.join('\\s*\\.\\s*');
  const field = new RegExp('\\$\\s*\\.\\s*' + path + '\\b');
  const call = new RegExp('\\bread\\s*\\(\\s*(["\'\x60])' + path + '\\1\\s*\\)');
  const entries = definitions(items);
  const target = entries.find(item => item.value.name === name);
  return entries.filter(item => {
    if (item.kind === 'reference') {
      return item.value.origin === target?.id;
    }
    return item.kind === 'calculation' && (field.test(item.value.text) ||
      call.test(item.value.text) || observed.get(item.id)?.has(name));
  }).map(item => item.value.name);
}
