import { editHistory } from './edits.mjs';
import { trackTree } from './tracks.mjs';

function isRevision(node) {
  return node.children.length > 1 || node.step.localFork || node.step.revision;
}

// Keep each tip's recent edits. The writer may also be partway along
// an older path, with steps still available to redo.
export function planCompaction(timeline) {
  const { entries, current } = timeline.data;
  const nodes = trackTree(entries);
  const keep = new Set([entries[0].id]);
  for (const node of nodes.values()) {
    if (isRevision(node)) {
      keep.add(node.step.id);
    }
    if (node.step.id === current || !node.children.length) {
      let position = node.step;
      while (!keep.has(position.id)) {
        keep.add(position.id);
        position = nodes.get(position.parent).step;
      }
    }
  }
  return { keep, removed: entries.length - keep.size };
}

// Recheck eligibility at activation. Never cross a shared point or
// remove a step reachable by Undo or Redo from the current draft.
export function planBranchRemoval(timeline, tip) {
  const { entries, redo } = timeline.data;
  const nodes = trackTree(entries);
  const { path } = timeline.choices();
  const active = new Set([...path, ...redo]);
  let node = nodes.get(tip);
  if (!node || node.children.length) {
    return;
  }
  const keep = new Set(nodes.keys());
  while (node.step.parent !== null && !isRevision(node) && !active.has(node.step.id)) {
    keep.delete(node.step.id);
    node = nodes.get(node.step.parent);
  }
  const removed = entries.length - keep.size;
  if (removed) {
    return { keep, removed };
  }
}

// The local file numbers steps consecutively. Reconnect surviving
// children to their closest surviving ancestor. A single block change
// cannot reconstruct the other edits on a removed stretch.
export function compactHistory(timeline, keep) {
  const entries = [];
  const ids = new Map();
  const nearest = new Map();
  for (const node of trackTree(timeline.data.entries).values()) {
    const { step } = node;
    const parent = nearest.get(step.parent) ?? null;
    if (!keep.has(step.id)) {
      nearest.set(step.id, parent);
      continue;
    }
    const id = entries.length + 1;
    ids.set(step.id, id);
    nearest.set(step.id, id);
    const entry = step.part && !ids.has(step.parent)
      ? { id, parent, document: timeline.stateAt(step.id), revision: step.revision }
      : { ...step, id, parent };
    // A fork can lose its second child without losing its revision.
    if (node.children.length > 1 || step.localFork) {
      entry.localFork = true;
    }
    entries.push(entry);
  }
  const current = ids.get(timeline.data.current);
  const redo = timeline.data.redo.filter(id => keep.has(id)).map(id => ids.get(id));
  const byId = new Map(entries.map(step => [step.id, step]));
  return { timeline: editHistory({ entries, current, redo }, byId), ids };
}
