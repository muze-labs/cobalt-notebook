import { validParagraphs } from './paragraphs.mjs';
import { initialObservations, observationParts, validObservations } from './table.mjs';
import { beginHistory, documentHistory, sameValue } from './history.mjs';

export const names = {
  opening: 'Opening paragraph',
  code: 'Code',
  caption: 'Image caption',
  ending: 'Closing paragraph'
};

function prose(text, phrase) {
  const start = text.indexOf(phrase);
  const annotations = phrase ? [
    { range: [start, start + phrase.length], tag: '<strong>', order: 1 }
  ] : [];
  return { text, annotations };
}

export function example() {
  return {
    opening: prose('We reached the east bank just before sunrise. For ten minutes, ' +
      'we counted every bird that crossed the water.', 'east bank'),
    code: { text: 'const mins = 10;\nconst n = 24;\nconst rate = n / mins;' },
    caption: prose('First light over the north shore.'),
    rows: initialObservations(),
    ending: prose('Next time, start at the footbridge and follow the western path. ' +
      'Will we see the same birds from the other side?')
  };
}

export function partsOf(draft) {
  const { opening, caption, ending, code } = draft;
  const parts = { opening, caption, ending, code };
  for (const [address, cell] of Object.entries(observationParts(draft.rows))) {
    parts[address] = cell.value;
  }
  return parts;
}

const keys = Object.keys(partsOf(example()));
export function validPart(key, value) {
  if (key === null) {
    return Object.keys(value).length === keys.length &&
      keys.every(part => validPart(part, value[part]));
  }
  if (!keys.includes(key)) {
    return false;
  }
  if (!Object.hasOwn(names, key)) {
    return typeof value === 'string';
  }
  if (typeof value?.text !== 'string' || !validParagraphs(key, value)) {
    return false;
  }
  if (key === 'code') {
    return true;
  }
  return Array.isArray(value.annotations) && value.annotations.every(item =>
    typeof item.tag === 'string' && Number.isInteger(item.order) &&
    Array.isArray(item.range) && item.range.length === 2 &&
    item.range.every(n => Number.isInteger(n) && n >= 0 && n <= value.text.length)
    && item.range[0] <= item.range[1]);
}

// The original single draft is still directly readable. Never replace
// a newer draft with a replay from a stale or damaged history.
export function readNote(saved, writer, fresh = false) {
  const { history, ...draft } = saved;
  if (!validObservations(draft.rows) || !validPart(null, partsOf(draft))) {
    throw new Error('field-note: invalid draft');
  }
  const parts = partsOf(draft);
  if (history !== undefined) {
    try {
      const timeline = documentHistory(history, validPart, writer);
      if (sameValue(timeline.stateAt(), parts)) {
        return { draft, timeline };
      }
    }
    catch {
      // The visible draft can still be recovered independently.
    }
  }
  return {
    draft,
    timeline: documentHistory(beginHistory(parts, fresh ? writer : undefined), validPart, writer),
    warning: history === undefined ? '' : 'History mismatch. Saving paused.'
  };
}

export function draftFrom(parts) {
  const { opening, caption, ending, code } = parts;
  const rows = initialObservations();
  for (const [address, { row, field }] of Object.entries(observationParts(rows))) {
    rows[row][field] = parts[address];
  }
  return structuredClone({ opening, caption, ending, code, rows });
}
