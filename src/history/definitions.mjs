import { isPassage } from '../blocks/sections.mjs';
import { definitions } from '../calculation/catalogue.mjs';
import { binding, resultBinding } from '../calculation/values.mjs';
import { linkLabel } from '../calculation/plan.mjs';

// Compare authored definitions, independent of how many places show
// them. The title holds definitions without a visible code block.
function edition(items) {
  const entries = definitions(items);
  const versions = new Map();
  for (const { id, kind, value } of entries) {
    const { name, link } = value;
    let role = kind;
    let text = value.text;
    if (kind === 'number') {
      role = 'value';
    }
    else if (kind === 'text' || kind === 'boolean') {
      role = kind === 'text' ? 'text value' : 'boolean value';
    }
    else if (kind === 'import') {
      role = 'link';
      text = [value.role + ' ' + value.input, value.location,
        value.at || 'Live draft', value.target, value.member].filter(Boolean).join('\n');
    }
    else if (kind === 'reference') {
      role = 'function reference';
      const source = entries.find(entry => entry.id === value.origin);
      text = source ? source.value.name + '\n' + value.origin : value.origin;
    }
    else if (value.isFunction) {
      role = 'function';
    }
    else if (link) {
      text = linkLabel(link) + '\n' + text;
    }
    versions.set(id, { role, name, text });
  }
  return versions;
}

// Linked code reviews already have two maps in this shape. Compare the
// approved edition by identity, even when a name or its role changed.
export function changedEntries(before, after) {
  const changes = [];
  for (const id of new Set([...after.keys(), ...before.keys()])) {
    const old = before.get(id);
    const current = after.get(id);
    if (old && current && old.role === current.role &&
        old.name === current.name && old.text === current.text) {
      continue;
    }
    const { role, name } = current ?? old;
    let label;
    if (role === 'link' && (!old || !current)) {
      label = (old ? 'Unlinked ' : 'Linked ') + name;
    }
    else if (old && current && old.role !== current.role) {
      label = 'Changed ' + old.role + ' ' + old.name + ' → ' + role + ' ' + name;
    }
    else if (old && current && old.name !== current.name) {
      label = 'Renamed ' + role + ' ' + old.name + ' → ' + name;
    }
    else {
      const action = !old ? 'Added' : !current ? 'Removed' : 'Edited';
      label = action + ' ' + role + (name ? ' ' + name : '');
    }
    changes.push({ id, label, old, current });
  }
  return changes;
}

export function definitionChanges(before, after) {
  return changedEntries(edition(before), edition(after));
}

// Count placements by definition so typing before a marker or splitting
// a paragraph does not look like inserting another use of the name.
function placementChanges(before, after) {
  const counts = new Map();
  function count(items, amount) {
    for (const item of items) {
      if (!isPassage(item.kind)) {
        continue;
      }
      for (const { tag } of item.value.annotations) {
        const mark = binding(tag) ?? resultBinding(tag);
        if (mark) {
          const id = 'urn:uuid:' + mark.id;
          counts.set(id, (counts.get(id) ?? 0) + amount);
        }
      }
    }
  }
  count(before, -1);
  count(after, 1);
  return [...counts].filter(([, amount]) => amount !== 0);
}

function describePlacements(changes, items) {
  const names = new Map(definitions(items).map(entry => [entry.id, entry.value.name]));
  const labels = [];
  for (const [id, amount] of changes) {
    const name = names.get(id);
    if (name) {
      labels.push(amount > 0 ? 'Inserted ' + name + ' in text'
        : 'Removed ' + name + ' from text');
    }
  }
  if (labels.length) {
    return { label: labels[0], excerpt: labels.slice(1).join(' · ') };
  }
}

export function describeDefinitions(before, after, documentAtStep) {
  const uses = placementChanges(before, after);
  // A single paragraph does not know which other copies still exist.
  // Read its own historical context only when a placement changed.
  if (uses.length && documentAtStep) {
    const [previous] = before;
    after = documentAtStep();
    before = after.map(item => item.id === previous.id ? previous : item);
  }
  const [first, ...others] = definitionChanges(before, after);
  if (!first) {
    return uses.length ? describePlacements(uses, after) : undefined;
  }
  const { label, old, current } = first;
  if (others.length) {
    return { label, excerpt: others.map(change => change.label).join(' · ') };
  }
  if ((current ?? old).role === 'link') {
    return { label, excerpt: (current ?? old).text.split('\n')[0] };
  }
  // Show the line where editing started, even in a long function.
  const left = old?.text ?? '';
  const right = current?.text ?? '';
  let offset = 0;
  while (offset < left.length && left[offset] === right[offset]) {
    offset++;
  }
  function line(text) {
    const start = Math.max(text.lastIndexOf('\n', offset - 1) + 1, offset - 24);
    const end = text.indexOf('\n', offset);
    return text.slice(start, end < 0 ? undefined : end).trim().slice(0, 60);
  }
  const excerpt = left === right ? '' : [line(left), line(right)]
    .filter(Boolean).join(' → ');
  return { label, excerpt };
}
