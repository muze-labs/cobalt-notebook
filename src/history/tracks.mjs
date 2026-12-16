// Alternate bright and dark metro lines so hue is only one cue.
const trackColours = [
  'var(--cn-blue)', '#e76600', '#55249d', '#009957', '#ba0041',
  '#008daa', '#66361b', '#a47e00', '#172941'
];

export function trackColour(index) {
  if (index < trackColours.length) {
    return trackColours[index];
  }
  // Keep varying the hue in golden-angle steps for longer histories.
  const hue = (index * 137.508) % 360;
  const lightness = index % 2 ? '58%' : '39%';
  return 'oklch(' + lightness + ' 0.175 ' + hue.toFixed(2) + ')';
}

export function trackTree(entries) {
  const nodes = new Map();
  for (const step of entries) {
    const node = { step, children: [] };
    nodes.set(step.id, node);
    if (step.parent !== null) {
      nodes.get(step.parent).children.push(node);
    }
  }
  return nodes;
}

// The standalone field note assigns colours to both sides of each fork.
function trackNodes(entries) {
  const nodes = trackTree(entries);
  let nextColour = 0;
  for (const node of nodes.values()) {
    const { step } = node;
    if (step.parent === null) {
      node.colour = trackColour(nextColour++);
      continue;
    }
    const parent = nodes.get(step.parent);
    if (parent.children[0] !== node) {
      parent.children[0].colour ??= trackColour(nextColour++);
      node.colour = trackColour(nextColour++);
    }
  }
  // Only after finding all forks can we carry colours along single paths.
  for (const node of nodes.values()) {
    node.colour ??= nodes.get(node.step.parent).colour;
  }
  return nodes;
}

// Lay out the path backwards from its tip, inserting alternate routes just
// above their shared parent. A saved root has no line to any other root.
export function branchTracks(entries, path, redo, reference) {
  const past = new Set(path);
  const active = new Set([...past, ...redo]);
  let current;
  const nodes = trackNodes(entries);
  const saved = [];
  let root;
  let count = 0;
  for (const node of nodes.values()) {
    const { step } = node;
    // Parents precede children, so the last path entry is the draft.
    if (past.has(step.id)) {
      current = node;
    }
    node.size = 1;
    node.branches = [];
    if (step.id === reference) {
      node.reference = reference;
    }
    if (step.parent === null) {
      if (active.has(step.id)) {
        root = node;
      }
      else {
        saved.push(node);
      }
      continue;
    }
    const parent = nodes.get(step.parent);
    // The redo path belongs to the current line. Within an alternative,
    // follow its first continuation and show later forks separately.
    if (active.has(step.id) || (!active.has(step.parent) && !parent.next)) {
      parent.next = node;
    }
    else {
      count++;
      parent.branches.push(node);
    }
  }

  for (const node of Array.from(nodes.values()).reverse()) {
    if (node.step.parent !== null) {
      const parent = nodes.get(node.step.parent);
      parent.size += node.size;
      if (node.reference) {
        parent.reference = node.reference;
      }
    }
  }
  return { root, saved, count, nodes, current };
}

export function referenceSteps(entries, id) {
  const nodes = trackNodes(entries);
  const reference = nodes.get(id);
  if (!reference) {
    return [];
  }
  const steps = [];
  const parent = nodes.get(reference.step.parent);
  if (parent) {
    steps.push({ step: parent.step, direction: 'previous' });
  }
  const source = nodes.get(reference.step.merged ?? reference.step.taken);
  if (source && source !== parent) {
    steps.push({ step: source.step, direction: 'previous', colour: source.colour,
      source: reference.step.merged ? 'Merged' : 'Taken from' });
  }
  for (const { step, colour } of reference.children) {
    steps.push({ step, direction: 'next', colour });
  }
  for (const { step, colour } of nodes.values()) {
    if (step.merged === id && step.parent !== id) {
      steps.push({ step, direction: 'next', colour });
    }
  }
  return steps;
}

export function track(row, route, end) {
  // At deeper forks, keep the main line in place. Use the same last
  // lane with an explicit parent label rather than a misleading elbow.
  const deep = route.length > 4;
  const visible = deep ? [...route.slice(0, 3), route.at(-1)] : route;
  const colour = visible.at(-1);
  row.level = visible.length - 1;
  const shadows = [];
  for (let i = 1; i < visible.length; i++) {
    const ink = 'var(--cn-rail-ink, ' + visible.at(-1 - i) + ')';
    shadows.push('calc(-' + i + ' * var(--cn-indent)) 0 ' + ink);
  }
  return {
    'data-end': deep && end === 'fork' ? 'deep' : end,
    'data-track': colour,
    style: '--cn-level:' + row.level +
      ';--cn-track:' + colour +
      ';--cn-rails:' + (shadows.join(',') || 'none')
  };
}
