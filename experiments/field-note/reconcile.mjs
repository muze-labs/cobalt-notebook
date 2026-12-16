import { paragraphs } from './paragraphs.mjs';
import { combine, combineWords } from '../../src/history/combine.mjs';
import { concatFragments } from '@muze-labs/cobalt-rich-text-note';
import { documentHistory, sameValue } from './history.mjs';
import { validPart } from './field-note.mjs';

// Find the most recent common state by ancestry, never by step number.
// Two incomparable common ancestors need a manual review as well.
export function sharedStep(entries, left, right) {
  const mine = new Set([left]);
  const theirs = new Set([right]);
  const older = new Set();
  let shared;
  for (const { id, parent, merged } of entries.toReversed()) {
    if (mine.has(id) && theirs.has(id) && !older.has(id)) {
      if (shared) {
        return;
      }
      shared = id;
      older.add(id);
    }
    for (const set of [mine, theirs, older]) {
      if (set.has(id)) {
        set.add(parent);
        if (merged) {
          set.add(merged);
        }
      }
    }
  }
  return shared;
}

// Only merge text within a surviving identity. If one side edited a
// paragraph that the other split or joined, ask which version to use.
function combineParagraphs(part, base, mine, theirs) {
  const original = paragraphs(part, base);
  const draft = paragraphs(part, mine);
  const reference = paragraphs(part, theirs);
  const ids = combine([...original.keys()], [...draft.keys()],
    [...reference.keys()], (a, b) => a === b);
  if (!ids?.length || new Set(ids).size !== ids.length) {
    return;
  }
  for (const [id, value] of original) {
    for (const side of [draft, reference]) {
      if (!ids.includes(id) && side.has(id) && !sameValue(side.get(id), value)) {
        return;
      }
    }
  }
  let joined = { text: '', annotations: [] };
  const boundaries = [];
  for (const id of ids) {
    const left = draft.get(id);
    const right = reference.get(id);
    const fragment = left && right
      ? suggested(original.get(id), left, right) : left ?? right;
    if (!fragment) {
      return;
    }
    const separator = boundaries.length ? '\n' : '';
    boundaries.push({ id, start: joined.text.length + separator.length });
    joined = concatFragments(joined, fragment, separator).fragment;
  }
  return { ...joined, paragraphs: boundaries };
}

function suggested(base, mine, theirs, part) {
  if (sameValue(mine, theirs) || sameValue(base, theirs)) {
    return mine;
  }
  if (sameValue(base, mine)) {
    return theirs;
  }
  if (base === undefined || typeof mine === 'string') {
    return;
  }
  if (base.paragraphs || mine.paragraphs || theirs.paragraphs) {
    return combineParagraphs(part, base, mine, theirs);
  }
  return combineWords(base, mine, theirs);
}

export function propose(timeline, reference, take) {
  const { entries, current } = timeline.data;
  const source = entries.find(step => step.id === reference);
  const baseId = take ? source.parent : sharedStep(entries, current, reference);
  const mine = timeline.stateAt();
  const theirs = timeline.stateAt(reference);
  const base = baseId ? timeline.stateAt(baseId) : {};
  const rows = [];
  if (!(take && !baseId)) {
    for (const part of Object.keys(mine)) {
      if (sameValue(base[part], theirs[part]) || sameValue(mine[part], theirs[part])) {
        continue;
      }
      const result = suggested(base[part], mine[part], theirs[part], part);
      rows.push({ part, mine: mine[part], theirs: theirs[part], base: base[part],
        suggestion: result, result });
    }
  }
  return { current, reference, parent: source.parent, take, baseId, mine, rows };
}

export function outcome(plan) {
  const result = { ...plan.mine };
  for (const row of plan.rows) {
    if (row.result === undefined) {
      return;
    }
    result[row.part] = row.result;
  }
  return result;
}

export function candidate(timeline, plan) {
  const document = outcome(plan);
  if (!document || timeline.data.current !== plan.current ||
      plan.baseId === plan.reference || plan.current === plan.reference) {
    return;
  }
  const copy = documentHistory(structuredClone(timeline.data), validPart, timeline.writer);
  if (plan.take) {
    const changed = plan.rows.filter(row => !sameValue(row.result, row.mine));
    if (!plan.baseId || !changed.length) {
      return;
    }
    if (changed.length === 1) {
      const { part, result } = changed[0];
      copy.append({ part, value: result, taken: plan.reference });
    }
    else {
      copy.append({ document, taken: plan.reference });
    }
  }
  else {
    // Even declining all changes settles this track through the reference.
    copy.append({ document, merged: plan.reference });
  }
  return copy;
}
