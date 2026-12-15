import { resolve } from './ranges.mjs';

// The textarea supplies the pre-edit range. Check the whole result before
// trusting it. A diff alone cannot tell which 5 was removed from "5 5".
export function observedChange(before, after, inputType) {
  if (!before || before.inputType !== inputType || before.composing) {
    return null;
  }
  const { text, data } = before;
  let { start, end } = before;
  if (['deleteContentBackward', 'deleteContentForward', 'deleteByCut']
    .includes(inputType)) {
    if (start === end) {
      const removed = text.length - after.length;
      if (inputType === 'deleteContentBackward') {
        start -= removed;
      }
      else if (inputType === 'deleteContentForward') {
        end += removed;
      }
    }
    if (start < 0 || end > text.length || start >= end ||
        text.slice(0, start) + text.slice(end) !== after) {
      return null;
    }
    return { cut: [start, end] };
  }
  if (!['insertText', 'insertFromPaste', 'insertLineBreak'].includes(inputType)) {
    return null;
  }
  const inserted = after.slice(start, after.length - (text.length - end));
  if (!inserted || text.slice(0, start) + inserted + text.slice(end) !== after ||
      (data != null && inserted !== data.replace(/\r\n?/g, '\n'))) {
    return null;
  }
  return start === end ? { insert: start, text: inserted }
    : { replace: [start, end], text: inserted };
}

export function paused(plan, text) {
  return plan.inputs.length > 0 &&
    (plan.source.text !== text || plan.changes === null || plan.changes.length > 0);
}

// A null history marks an evidence gap, including native undo/redo.
// Keep the browser's own history intact. Never infer identity from equality.
export function recordChange(plan, before, change) {
  if (!plan?.inputs.length || plan.changes === null) {
    return;
  }
  if (!change || (!plan.changes.length && plan.source.text !== before)) {
    plan.changes = null;
    return;
  }
  plan.changes.push(change);
}

export function target(source, range) {
  return { source: source.id, block: 'body', revision: source.revision, range };
}

// A surviving quote may now be inside a different word ("pair" → "repair").
// Ask for confirmation if the adjacent word characters change.
function wordEdges(text, [start, end]) {
  const left = text.slice(0, start).match(/[\p{L}\p{M}\p{N}]$/u);
  const right = text.slice(end).match(/^[\p{L}\p{M}\p{N}]/u);
  return (left?.[0] ?? '') + '|' + (right?.[0] ?? '');
}

// Replay against the captured snapshot, including after a reload.
// Intermediate steps are private to this review.
export function follow(plan, next) {
  if (!plan.changes) {
    return () => null;
  }
  const { source } = plan;
  let text = source.text;
  let parent = source.revision;
  const steps = plan.changes.map((change, index) => {
    const [start, end] = change.cut ?? change.replace ??
      [change.insert, change.insert];
    text = text.slice(0, start) + (change.text ?? '') + text.slice(end);
    const revision = index === plan.changes.length - 1
      ? next.revision : 'step-' + index;
    const step = { block: 'body', parent, revision, changes: [change] };
    parent = revision;
    return step;
  });
  const history = {
    source: source.id, revision: source.revision,
    lengths: { body: source.text.length }, steps
  };
  return input => {
    if (text !== next.text) {
      return null;
    }
    const result = resolve(input.target, history);
    if (result.review) {
      return null;
    }
    const [start, end] = result.range;
    if (start < next.start || end > next.end ||
        text.slice(start, end) !== (input.meaning?.quote ?? input.raw)) {
      return null;
    }
    if (input.meaning && wordEdges(text, result.range) !==
        wordEdges(source.text, input.target.range)) {
      return null;
    }
    return result.range;
  };
}
