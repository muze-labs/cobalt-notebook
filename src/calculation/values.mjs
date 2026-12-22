import { isPageValue, pageField } from '../pages/counters.mjs';
import { validId } from '../notebook/identity.mjs';

// The visible result precedes a zero-width character with the paragraph's
// normal line height. Cobalt can place the caret just after the figure.
export const resultMarker = '\u200B';

// Each appearance has its own annotation so Cobalt can track adjacent
// copies separately. Original number declarations predate this attribute.
export function valueTag(id, name, instance) {
  if (!validId(id) || !/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(name) ||
      (instance !== undefined && !validId(instance))) {
    throw new Error('values: Invalid name or identity.');
  }
  const copy = instance ? ' data-solid-cobalt-instance="' + instance + '"' : '';
  return '<span data-solid-cobalt-value="' + id + '" title="' + name + '"' + copy + '>';
}

export function binding(tag) {
  const match = /^<span data-solid-cobalt-value="([a-f0-9-]{36})" title="([A-Za-z_][A-Za-z_0-9]{0,63})"(?: data-solid-cobalt-instance="([a-f0-9-]{36})")?>$/.exec(tag);
  return match && { id: match[1], name: match[2], instance: match[3] };
}

// Keep the editor's one-character offsets independent of the displayed
// number. SimplyFlow binds the current result outside the editable text.
export function resultTag(id, instance, explanation) {
  if ((!validId(id) && !isPageValue(id)) || !validId(instance)) {
    throw new Error('values: Invalid result reference.');
  }
  // Page values vary by placement, even within a single notebook.
  const path = isPageValue(id) ? 'solidCobaltPageValues.r' + instance
    : validId(explanation) ? 'solidCobaltInline.e' + explanation
    : 'solidCobaltInline.r' + id;
  return '<span data-solid-cobalt-result="' + id + '" data-solid-cobalt-instance="' +
    instance + '" role="img" data-simply-field="' + path +
    '" data-simply-transform="attributes" ' +
    'data-simply-attributes="data-result aria-label title data-caret-before ' +
    'role tabindex data-simply-command data-inspected">';
}

export function resultBinding(tag) {
  const match = /^<span data-solid-cobalt-result="([a-f0-9-]{36}|pageNr|pagesTotal)" data-solid-cobalt-instance="([a-f0-9-]{36})"/.exec(tag);
  if (!match) {
    return;
  }
  const expected = resultTag(match[1], match[2]);
  // Older clipboard fragments predate the review command. Accept only
  // the exact earlier binding. Turtle already reconstructs the new one.
  const previous = expected.replace(' data-inspected', '');
  if (tag === expected || tag === previous ||
      tag === previous.replace(' role tabindex data-simply-command', '')) {
    return { id: match[1], instance: match[2] };
  }
}

// Browsers can stop twice at the same offset, inside and outside the
// inline box. Cross a result in one step and leave it by one complete
// character, even when the neighbouring text starts with an emoji.
export function resultStep(value, offset, key) {
  const right = key === 'ArrowRight';
  const index = right ? offset : offset - 1;
  if (index < 0 || index >= value.text.length) {
    return;
  }
  const adjacent = value.annotations.some(({ range, tag }) =>
    (range[0] === offset || range[1] === offset) && resultBinding(tag));
  if (!adjacent) {
    return;
  }
  const characters = new Intl.Segmenter().segment(value.text);
  const character = characters.containing(index);
  return right ? character.index + character.segment.length : character.index;
}

// Cobalt grows ordinary formatting on insertion at its right edge.
// A result must always cover just the object replacement character.
export function trimResults(fragment) {
  let trimmed = false;
  for (const mark of fragment.annotations) {
    if (resultBinding(mark.tag) && mark.range[1] > mark.range[0] + 1) {
      mark.range[1] = mark.range[0] + 1;
      trimmed = true;
    }
  }
  return trimmed;
}

// Comparisons and excerpts name the referenced calculation in the
// chosen revision. They must never borrow a figure from the live draft.
export function referenceText(value, names, start = 0, end = value.text.length) {
  const part = value.text.slice(start, end);
  if (!part.includes(resultMarker)) {
    return part;
  }
  return part.replaceAll(resultMarker, (marker, offset) => {
    const mark = value.annotations?.find(a => a.range[0] === start + offset &&
      resultBinding(a.tag));
    if (!mark) {
      return marker;
    }
    const result = resultBinding(mark.tag);
    if (isPageValue(result.id)) {
      return '[' + pageField(result.id).name + ']';
    }
    return '[' + (names.get('urn:uuid:' + result.id) ?? 'Missing calculation') + ']';
  });
}

export function numeric(text) {
  return /^[+-]?\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

// Cobalt removes an annotation when its entire range is deleted and
// grows formatting into following prose. Give numbers their own edges.
export function retainValues(before, after, selection) {
  let changed = false;
  const delta = after.text.length - before.text.length;
  for (const mark of before.annotations) {
    if (!binding(mark.tag)) {
      continue;
    }
    const [start, end] = mark.range;
    const updated = after.annotations.find(a => a.tag === mark.tag);
    const replaces = selection?.start === start && selection.end === end;
    if (before.text === after.text && updated) {
      continue;
    }
    if (selection && (selection.end < start || selection.start > end)) {
      continue;
    }
    if (replaces && start < end && end + delta === start) {
      // Removing a selected occurrence keeps its previous value in the list.
      continue;
    }
    const sameEdges = after.text.startsWith(before.text.slice(0, start)) &&
      after.text.slice(end + delta) === before.text.slice(end);
    if (!sameEdges || end + delta < start) {
      continue;
    }
    let left = start;
    let right = end + delta;
    if (!replaces && delta > 0) {
      if (selection?.start === end && end > start) {
        const added = after.text.slice(end, right);
        right = end + added.match(/^[\d.,]*/)[0].length;
        if (/^[.,]$/.test(added) && right < after.text.length &&
            /\s/.test(after.text[right])) {
          right = end;
        }
      }
      else if (selection?.start === start && end > start) {
        const added = after.text.slice(start, start + delta);
        left += delta - added.match(/[+\d.,-]*$/)[0].length;
      }
    }
    if (updated && updated.range[0] === left && updated.range[1] === right) {
      continue;
    }
    if (updated) {
      updated.range = [left, right];
    }
    else {
      after.annotations.push({ range: [left, right], tag: mark.tag, order: mark.order });
    }
    changed = true;
  }
  return changed;
}
