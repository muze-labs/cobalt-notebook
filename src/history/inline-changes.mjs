import { generateRuns } from '@muze-labs/cobalt-rich-text-note';
import { diffArrays } from 'diff';

let words;

// Keep punctuation and spaces. Cobalt run boundaries also let us compare
// emphasis without counting a shifted annotation as a formatting change.
export function tokens(value) {
  words ??= new Intl.Segmenter(undefined, { granularity: 'word' });
  const text = value.text ?? value;
  const runs = value.annotations
    ? generateRuns(value)
    : [{ start: 0, end: text.length, state: {} }];
  const result = [];
  for (const { start, end, state } of runs) {
    const style = Object.values(state).map(item => item.tag).sort().join('');
    for (const word of words.segment(text.slice(start, end))) {
      result.push({ text: word.segment, style, start: start + word.index });
    }
  }
  return result;
}

export function inlineChanges(draft, reference) {
  // For formatting alone, repeated words and spaces stay at their offsets.
  const sameText = (draft.text ?? draft) === (reference.text ?? reference);
  const changes = diffArrays(tokens(reference), tokens(draft), {
    comparator: (a, b) => a.text === b.text && a.style === b.style &&
      (!sameText || a.start === b.start),
    // Keep unrelated large pastes from blocking the editor. The existing
    // left bar and the text excerpts still work if we hit the limit.
    maxEditLength: 512
  });
  const result = { draft: [], reference: [] };
  let left = 0;
  let right = 0;
  for (const change of changes ?? []) {
    const length = change.value.reduce((sum, token) => sum + token.text.length, 0);
    if (change.added) {
      result.draft.push([left, left + length]);
    }
    if (change.removed) {
      result.reference.push([right, right + length]);
    }
    if (!change.removed) {
      left += length;
    }
    if (!change.added) {
      right += length;
    }
  }
  return result;
}

// Map UTF-16 offsets to the existing text, including runs split by emphasis.
// Never insert markup into the editor or borrow the writer's selection.
export function addRanges(highlight, element, ranges) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  let offset = 0;
  function point(index) {
    while (node && offset + node.length < index) {
      offset += node.length;
      node = walker.nextNode();
    }
    return [node, index - offset];
  }
  for (const [start, end] of ranges) {
    const from = point(start);
    const to = point(end);
    if (!node) {
      return;
    }
    const range = new Range();
    range.setStart(...from);
    range.setEnd(...to);
    highlight.add(range);
  }
}
