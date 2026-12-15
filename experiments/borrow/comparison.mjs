import { diffArrays } from 'diff';
import { inlineChanges } from '../../src/navigation/inline-changes.mjs';
import { article } from './reading.mjs';

export function linkKeys(step) {
  return step.links.map(link => JSON.stringify([
    link.target, link.at, link.location
  ])).sort();
}

function blocks(step) {
  const { title, blocks } = article(step.markdown);
  if (title) {
    blocks.unshift({ kind: 'title', text: title });
  }
  return blocks;
}

function segments(text, ranges) {
  const pieces = [];
  let start = 0;
  for (const [from, to] of ranges) {
    const gap = text.slice(start, from);
    const previous = pieces.at(-1);
    // Keep an entire replacement phrase together across matching spaces.
    if (previous?.changed && !gap.trim()) {
      previous.text += text.slice(start, to);
    }
    else {
      if (gap) {
        pieces.push({ text: gap });
      }
      pieces.push({ text: text.slice(from, to), changed: true });
    }
    start = to;
  }
  if (start < text.length) {
    pieces.push({ text: text.slice(start) });
  }
  return pieces;
}

function pair(left, right) {
  const a = left?.text ?? '';
  const b = right?.text ?? '';
  const sameKind = left?.kind === right?.kind;
  const changed = !sameKind || a !== b;
  let draft = [];
  let reference = [];
  if (changed) {
    if (sameKind) {
      ({ draft, reference } = inlineChanges(a, b));
    }
    // A replacement may exceed the field note's word comparison limit.
    // In that case mark the entire passage instead of hiding a difference.
    if (!draft.length && !reference.length) {
      draft = a ? [[0, a.length]] : [];
      reference = b ? [[0, b.length]] : [];
    }
  }
  return {
    left: segments(a, draft),
    right: segments(b, reference),
    row: {
      'data-change': changed ? '' : null,
      'data-left': left?.kind ?? 'absent',
      'data-right': right?.kind ?? 'absent'
    }
  };
}

// Anchor on unchanged blocks before comparing words, so an inserted
// paragraph doesn't shift the rest of the comparison down by one.
export function compare(left, right) {
  const a = blocks(left);
  const b = blocks(right);
  const changes = diffArrays(a, b, {
    comparator: (x, y) => x.kind === y.kind && x.text === y.text,
    maxEditLength: 512
  });
  const pairs = [];
  let i = 0;
  let j = 0;
  function changedUntil(endA, endB) {
    while (i < endA || j < endB) {
      pairs.push(pair(i < endA ? a[i++] : null, j < endB ? b[j++] : null));
    }
  }
  let endA = 0;
  let endB = 0;
  for (const change of changes ?? []) {
    if (change.removed) {
      endA += change.count;
    }
    else if (change.added) {
      endB += change.count;
    }
    else {
      changedUntil(endA, endB);
      for (let k = 0; k < change.count; k++) {
        pairs.push(pair(a[i++], b[j++]));
      }
      endA = i;
      endB = j;
    }
  }
  changedUntil(a.length, b.length);
  const count = pairs.filter(item => item.row['data-change'] === '').length;
  let report = count === 1 ? '1 changed passage' : count + ' changed passages';
  if (!count) {
    report = left.markdown === right.markdown
      ? 'Same text' : 'Only Markdown spacing differs';
  }
  if (linkKeys(left).join() !== linkKeys(right).join()) {
    report += ' · Links differ';
  }
  return { pairs, count, report };
}
