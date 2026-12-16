import { branchMap, branchRows } from '../field-note/branches.mjs';
import { byline, excerpt, historyPath, article } from './reading.mjs';
import { linkKeys } from './comparison.mjs';

function agrees(a, b) {
  return a.parent === b.parent && a.author === b.author &&
    a.markdown === b.markdown && linkKeys(a).join() === linkKeys(b).join();
}

// Collect a read-only index. A repeated revision ID is evidence of a
// common step only when both files agree about that step and its parent.
export function collect(files, file) {
  const copies = files.filter(item => item.notebook.id === file.notebook.id);
  const all = new Map();
  for (const copy of copies) {
    const { notebook } = copy;
    if (notebook.founder !== file.notebook.founder ||
        JSON.stringify(notebook.source) !== JSON.stringify(file.notebook.source) ||
        JSON.stringify(notebook.provenance) !== JSON.stringify(file.notebook.provenance)) {
      return null;
    }
    for (const step of notebook.revisions.values()) {
      const entry = all.get(step.id);
      if (!entry) {
        all.set(step.id, { step, holders: [copy] });
        continue;
      }
      if (!agrees(step, entry.step)) {
        return null;
      }
      entry.holders.push(copy);
    }
  }
  return { copies, all };
}

export function commonStep(left, right) {
  const ancestors = new Set(historyPath(left.file.notebook, left.step)
    .map(step => step.id));
  return historyPath(right.file.notebook, right.step)
    .find(step => ancestors.has(step.id));
}

export function location(files, file) {
  const matches = files.filter(item => item.name === file.name);
  return matches.length === 1 ? file.name :
    file.name + ' (' + (matches.indexOf(file) + 1) + ')';
}

export function stepTitle(step) {
  return article(step.markdown).title || excerpt(step.markdown);
}

export function tracks(group, reading, review, full) {
  const { all, copies } = group;
  const { file, step, other } = reading;
  const entries = new Map();
  // Turtle has no statement order. The field note map expects parents
  // before children. Always lay out the same copy first when browsing.
  function include(tip) {
    const pending = [];
    let item = tip;
    while (item && !entries.has(item.id)) {
      pending.push(item);
      item = all.get(item.parent)?.step;
    }
    for (const member of pending.reverse()) {
      entries.set(member.id, {
        id: member.id, parent: member.parent, revision: stepTitle(member)
      });
    }
  }
  for (const copy of copies) {
    include(copy.notebook.current);
  }
  include(step);
  if (other) {
    include(other.step);
  }
  const compact = entries.size;
  if (full) {
    for (const entry of all.values()) {
      include(entry.step);
    }
  }
  const path = historyPath(copies[0].notebook).map(item => item.id);
  const map = branchMap([...entries.values()], path, [], other?.step.id);
  const shared = other && commonStep(reading, other);
  const rows = branchRows(map, new Set(), ({ id, revision, parent }) => {
    const { step: item, holders } = all.get(id);
    const tips = holders.filter(copy => copy.notebook.current.id === id);
    const active = step.id === id;
    const second = other?.step.id === id;
    let label = parent ? 'Earlier' : file.notebook.source ? 'Borrowed text' : 'First draft';
    if (tips.length) {
      label = copies.length === 1 ? 'Selected in this file' :
        tips.map(copy => location(copies, copy)).join(' · ');
    }
    if (file.notebook.id === review.target && id === review.at) {
      label = 'Reviewed';
    }
    const fork = map.nodes.get(id).children.length > 1;
    let description = fork ? 'Shared starting point' : '';
    if (copies.length > 1 && !tips.length && holders.length === 1) {
      description = location(copies, holders[0]);
    }
    return {
      id, label: label + ' · ' + byline(item.author),
      summary: revision, description,
      badge: other ? active ? 'A' : second ? 'B' : '' : '',
      compareButton: {
        'aria-label': 'Compare with ' + label + ' · ' + revision,
        hidden: active || second ? '' : null
      },
      style: {
        'aria-current': active ? 'step' : null,
        'data-reference': second ? '' : null
      }
    };
  }).filter(row => row.style['data-kind'] === 'step');
  return {
    history: rows,
    canExpand: full || all.size > compact,
    shared: shared ? stepTitle(shared) : ''
  };
}
