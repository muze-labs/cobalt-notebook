import { sliceFragment } from '@muze-labs/cobalt-rich-text-note';
import { validId } from './history.mjs';

// The original paragraph's name is local to this notebook. Keep old
// multiline fragments intact. Only new paragraph breaks get a boundary.
export function boundaries(part, value) {
  return value.paragraphs ?? [{ id: part, start: 0 }];
}

export function validParagraphs(part, value) {
  const list = value.paragraphs;
  if (list === undefined) {
    return true;
  }
  if (!['opening', 'ending'].includes(part) || !Array.isArray(list) ||
      list[0]?.start !== 0) {
    return false;
  }
  const ids = new Set();
  for (const { id, start } of list) {
    if (ids.has(id) || (id !== part && !validId(id)) ||
        !Number.isInteger(start) || (ids.size &&
          (start <= list[ids.size - 1].start || value.text[start - 1] !== '\n'))) {
      return false;
    }
    ids.add(id);
  }
  return true;
}

export function paragraphs(part, value) {
  const list = boundaries(part, value);
  return new Map(list.map(({ id, start }, index) => {
    const next = list[index + 1];
    const end = next ? next.start - 1 : value.text.length;
    return [id, sliceFragment(value, start, end)];
  }));
}

// A Cobalt change supplies the complete resulting value. Anchor the
// replacement at the selection so adjacent empty lines stay distinct.
export function identify(part, old, value, before, after, soft = false) {
  if (old.text === value.text) {
    if (old.paragraphs) {
      value.paragraphs = old.paragraphs;
    }
    return false;
  }
  const delta = value.text.length - old.text.length;
  let start = 0;
  const limit = Math.min(before ?? old.text.length, after ?? value.text.length);
  while (start < limit && old.text[start] === value.text[start]) {
    start++;
  }
  let end = old.text.length;
  while (end > start && end + delta > (after ?? start) &&
         old.text[end - 1] === value.text[end + delta - 1]) {
    end--;
  }
  const list = boundaries(part, old);
  const first = list.findLastIndex(p => p.start <= start);
  const last = list.findLastIndex(p => p.start <= end);
  const inserted = value.text.slice(start, end + delta);
  const starts = [list[first].start];
  if (!soft) {
    for (const match of inserted.matchAll(/\n/g)) {
      starts.push(start + match.index + 1);
    }
  }
  let preserve = -1;
  if (first === last) {
    const atStart = list[first].start === start;
    const next = list[first + 1];
    const atEnd = (next ? next.start - 1 : old.text.length) === end;
    if (starts.length === 1 || atEnd) {
      preserve = 0;
    }
    else if (atStart) {
      preserve = starts.length - 1;
    }
  }
  if (old.paragraphs || starts.length > 1) {
    value.paragraphs = [
      ...list.slice(0, first),
      ...starts.map((start, index) => ({
        id: index === preserve ? list[first].id : crypto.randomUUID(), start
      })),
      ...list.slice(last + 1).map(p => ({ id: p.id, start: p.start + delta }))
    ];
  }
  return first !== last || starts.length > 1;
}

export function lineage(part, before, after) {
  if (!['opening', 'ending'].includes(part)) {
    return '';
  }
  const from = boundaries(part, before).map(p => p.id);
  const to = boundaries(part, after).map(p => p.id);
  const inputs = from.filter(id => !to.includes(id));
  const outputs = to.filter(id => !from.includes(id));
  const show = ids => ids.map(id => id.slice(0, 8)).join(' + ');
  if (!inputs.length && !outputs.length) {
    return '';
  }
  if (!inputs.length) {
    return 'Inserted paragraph · ' + show(outputs);
  }
  if (!outputs.length) {
    return 'Removed paragraph · ' + show(inputs);
  }
  const action = inputs.length > outputs.length ? 'Joined' :
    inputs.length < outputs.length ? 'Split' : 'Replaced';
  return action + ' · ' + show(inputs) + ' → ' + show(outputs);
}
