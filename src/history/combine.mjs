import { diffArrays } from 'diff';
import { concatFragments, sliceFragment } from '@muze-labs/cobalt-rich-text-note';
import { tokens } from './inline-changes.mjs';

// Express a side's edits in coordinates of the original sequence.
function edits(base, side, comparator) {
  const diff = diffArrays(base, side, { comparator, maxEditLength: 512 });
  if (!diff) {
    return;
  }
  const edits = [];
  let offset = 0;
  let edit;
  for (const chunk of diff) {
    if (chunk.added || chunk.removed) {
      if (!edit) {
        edit = { start: offset, end: offset, insert: [] };
        edits.push(edit);
      }
      if (chunk.added) {
        edit.insert = chunk.value;
      }
      else {
        edit.end += chunk.count;
      }
    }
    else {
      edit = null;
    }
    if (!chunk.added) {
      offset += chunk.count;
    }
  }
  return edits;
}

export function combine(base, mine, theirs, equal) {
  const left = edits(base, mine, equal);
  const right = edits(base, theirs, equal);
  if (!left || !right) {
    return;
  }
  const result = [];
  let cursor = 0;
  let previous;
  for (const edit of [...left, ...right].sort((a, b) => a.start - b.start)) {
    const { start, end, insert } = edit;
    if (previous && (start < cursor || start === previous.start)) {
      if (start === previous.start && end === previous.end &&
          insert.length === previous.insert.length &&
          insert.every((word, i) => equal(word, previous.insert[i]))) {
        continue;
      }
      return;
    }
    for (let i = cursor; i < start; i++) {
      result.push(base[i]);
    }
    result.push(...insert);
    cursor = end;
    previous = edit;
  }
  return result.concat(base.slice(cursor));
}

function words(value) {
  return tokens(value).map(word => ({ ...word, value }));
}

export function combineWords(base, mine, theirs) {
  if (!Intl.Segmenter || [base, mine, theirs].some(value =>
    value.text.length > 100000 ||
    value.annotations?.some(a => !/^<(strong|em|u)>$/.test(a.tag)))) {
    return;
  }
  const merged = combine(words(base), words(mine), words(theirs),
    (a, b) => a.text === b.text && a.style === b.style);
  if (!merged) {
    return;
  }
  if (!mine.annotations) {
    return { text: merged.map(word => word.text).join('') };
  }
  // Slice whole runs from their source to carry the Cobalt annotations.
  let result = { text: '', annotations: [] };
  for (let i = 0; i < merged.length;) {
    const { value, start } = merged[i];
    let end = start;
    while (merged[i]?.value === value && merged[i].start === end) {
      end += merged[i++].text.length;
    }
    result = concatFragments(result, sliceFragment(value, start, end)).fragment;
  }
  return result;
}
