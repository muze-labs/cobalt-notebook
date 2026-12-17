import { diffArrays } from 'diff';

// Pair consecutive removals and additions. A matching line ends a pair
// of edits so separated changes never drift together across a gap.
export function lineReview(change, left, right) {
  const { old, current, label } = change;
  const before = old ? old.text.split('\n') : [];
  const after = current ? current.text.split('\n') : [];
  const parts = diffArrays(before, after, { maxEditLength: 512 });
  const pairs = [];
  let previous = 0;
  let next = 0;
  let context = false;
  function pair(removed, added) {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) {
      const hasLeft = i < removed.length;
      const hasRight = i < added.length;
      pairs.push({
        removed: { hidden: hasLeft ? null : '' },
        added: { hidden: hasRight ? null : '' },
        left: hasLeft ? left + ' · Removed line ' + (previous + i + 1) : '',
        right: hasRight ? right + ' · Added line ' + (next + i + 1) : '',
        before: removed[i] ?? '', after: added[i] ?? ''
      });
    }
    previous += removed.length;
    next += added.length;
  }
  // Fall back to the full sources rather than making thousands of
  // controls for unrelated pastes beyond the comparison budget.
  if (!parts) {
    pairs.push({
      removed: { hidden: old ? null : '' }, added: { hidden: current ? null : '' },
      left: left + ' · Removed', right: right + ' · Added',
      before: old?.text ?? '', after: current?.text ?? ''
    });
  }
  for (let index = 0; index < (parts?.length ?? 0); index++) {
    const part = parts[index];
    if (part.removed) {
      const following = parts[index + 1];
      pair(part.value, following?.added ? following.value : []);
      if (following?.added) {
        index++;
      }
    }
    else if (part.added) {
      pair([], part.value);
    }
    else {
      previous += part.count;
      next += part.count;
      context = true;
    }
  }
  return {
    target: { 'data-change-id': change.id },
    summary: label, pairs,
    context: { hidden: context ? null : '' },
    left, right, before: context ? old.text : '', after: context ? current.text : ''
  };
}
