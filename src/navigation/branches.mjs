// Alternate bright and dark metro lines so hue is only one cue.
const trackColours = [
  'var(--cn-blue)', '#e76600', '#55249d', '#009957', '#ba0041',
  '#008daa', '#66361b', '#a47e00', '#172941'
];

function trackColour(index) {
  if (index < trackColours.length) {
    return trackColours[index];
  }
  // Keep varying the hue in golden-angle steps for longer histories.
  const hue = (index * 137.508) % 360;
  const lightness = index % 2 ? '58%' : '39%';
  return 'oklch(' + lightness + ' 0.175 ' + hue.toFixed(2) + ')';
}

// History and comparison use the same parent links and track colours.
function trackNodes(entries) {
  const nodes = new Map();
  let nextColour = 0;
  for (const step of entries) {
    const node = { step, children: [] };
    nodes.set(step.id, node);
    if (step.parent === null) {
      node.colour = trackColour(nextColour++);
      continue;
    }
    const parent = nodes.get(step.parent);
    // When a fork appears, give both paths their own colour. Use creation
    // order so changing the selected path never recolours the map.
    if (parent.children.length) {
      parent.children[0].colour ??= trackColour(nextColour++);
      node.colour = trackColour(nextColour++);
    }
    parent.children.push(node);
  }
  // Only after finding all forks can we carry colours along single paths.
  for (const node of nodes.values()) {
    node.colour ??= nodes.get(node.step.parent).colour;
  }
  return nodes;
}

// Lay out the path backwards from its tip, inserting alternate routes just
// above their shared parent. A saved root has no line to any other root.
export function branchMap(entries, path, redo, reference) {
  const active = new Set([...path, ...redo]);
  const nodes = trackNodes(entries);
  const saved = [];
  let root;
  let count = 0;
  for (const node of nodes.values()) {
    const { step } = node;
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
  return { root, saved, count };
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
  for (const { step, colour } of reference.children) {
    steps.push({ step, direction: 'next', colour });
  }
  return steps;
}

function track(route, end) {
  // At deeper forks, keep the main line in place. Use the same last
  // lane with an explicit parent label rather than a misleading elbow.
  const deep = route.length > 4;
  const visible = deep ? [...route.slice(0, 3), route.at(-1)] : route;
  const colour = visible.at(-1);
  const shadows = [];
  for (let i = 1; i < visible.length; i++) {
    const ink = 'var(--cn-rail-ink, ' + visible.at(-1 - i) + ')';
    shadows.push('calc(-' + i + ' * var(--cn-indent)) 0 ' + ink);
  }
  return {
    'data-end': deep && end === 'fork' ? 'deep' : end,
    'data-track': colour,
    style: '--cn-level:' + (visible.length - 1) +
      ';--cn-track:' + colour +
      ';--cn-rails:' + (shadows.join(',') || 'none')
  };
}

export function branchRows(map, folded, describe) {
  const rows = [];
  function line(first, ancestors) {
    const steps = [];
    for (let node = first; node; node = node.next) {
      steps.push(node);
    }
    for (const node of steps.reverse()) {
      // Continue the line from above until it meets the shared parent.
      const through = node.next?.colour ?? node.colour;
      for (const branch of node.branches) {
        const { id, parent } = branch.step;
        const branchRails = [...ancestors, through];
        const closed = folded.has(id);
        const size = branch.size + (branch.size === 1 ? ' step' : ' steps');
        let origin = 'From #' + parent + ' · ' + size;
        if (closed && branch.reference) {
          origin += ' · Reference #' + branch.reference;
        }
        rows.push({
          id, label: 'Branch #' + id, origin,
          style: {
            ...track([...branchRails, branch.colour], closed ? 'fork' : null),
            'data-kind': 'branch', 'data-tip': ''
          },
          toggle: { 'aria-expanded': String(!closed), 'data-cn-branch': id }
        });
        if (!closed) {
          line(branch, branchRails);
        }
      }
      const route = [...ancestors, node.colour];
      const row = describe(node.step, first.step.id);
      let end = null;
      if (node === first) {
        end = route.length === 1 ? 'root' : 'fork';
      }
      Object.assign(row.style, track(route, end), {
        'data-kind': 'step', 'data-tip': !node.next && route.length === 1 ? '' : null
      });
      rows.push(row);
    }
  }
  line(map.root, []);
  for (const node of map.saved.toReversed()) {
    // After compaction, any retained root can acquire later edits.
    line(node, []);
  }
  return rows;
}
