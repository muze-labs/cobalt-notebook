import { stepLabels } from './step-labels.mjs';
import { alternativeOwners, alternativeText } from './alternatives.mjs';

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
  const owners = alternativeOwners(entries);
  return {
    root, saved, count, nodes, lines: indexLines(nodes, root),
    owners, label: stepLabels(entries, owners),
    gaps: earlierStretches(nodes, current)
  };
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

function track(row, route, end) {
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

// The active route follows the draft and its selected Redo. Every other
// line is identified by its first step, even inside a hidden branch.
function indexLines(nodes, root) {
  const lines = new Map();
  for (const node of nodes.values()) {
    const parent = nodes.get(node.step.parent);
    if (parent?.next === node) {
      node.line = parent.line;
    }
    else {
      node.line = node.step.id;
      lines.set(node.line, {
        first: node, parent: parent?.line, current: node === root
      });
    }
    lines.get(node.line).head = node.step;
  }
  return lines;
}

// Older stretches stop at every landmark. A gap uses its oldest ID so
// first-parent lookup also finds the marker for a link into that stretch.
function earlierStretches(nodes, current) {
  const gaps = new Map();
  let older = false;
  let stretch = [];
  for (let node = current; node; node = nodes.get(node.step.parent)) {
    const { step, branches } = node;
    const id = step.id;
    if (older && step.parent && !step.revision && !branches.length) {
      stretch.push(id);
    }
    else if (stretch.length) {
      for (const member of stretch) {
        gaps.set(member, stretch);
      }
      stretch = [];
    }
    if (step.revision) {
      older = true;
    }
  }
  return gaps;
}

export function revealStep(map, options, id) {
  const node = map.nodes.get(id);
  if (options.full || !node) {
    return options;
  }
  const visible = new Set(options.visible);
  let line = map.lines.get(node.line);
  while (line && !line.current) {
    visible.add(line.first.step.id);
    line = map.lines.get(line.parent);
  }
  const expanded = new Set(options.expanded);
  const gap = map.gaps.get(id);
  if (gap) {
    expanded.add(gap.at(-1));
  }
  return { ...options, visible: [...visible], expanded: [...expanded] };
}

function toggleKeys(values, keys, show) {
  const selected = new Set(values);
  for (const key of keys) {
    if (show) {
      selected.add(key);
    }
    else {
      selected.delete(key);
    }
  }
  return [...selected];
}

export function toggleHistory(map, options, folded, key) {
  // Folding from full history changes only the chosen path. Keep
  // the other paths and older stretches open in the custom view.
  if (options.full) {
    options = {
      full: false,
      visible: [...map.lines.keys()],
      expanded: [...map.gaps.keys()]
    };
  }
  if (key.startsWith('gap-')) {
    const id = Number(key.slice(4));
    const show = !options.expanded.includes(id);
    return { ...options, expanded: toggleKeys(options.expanded, [id], show) };
  }
  if (key.startsWith('fork-')) {
    const point = map.nodes.get(Number(key.slice(5)));
    const ids = point.branches.map(node => node.step.id);
    const show = ids.some(id => folded.has(id));
    return { ...options, visible: toggleKeys(options.visible, ids, show) };
  }
  const id = Number(key);
  if (folded.has(id)) {
    return revealStep(map, options, id);
  }
  return { ...options, visible: options.visible.filter(value => value !== id) };
}

export function historyView(map, options, describe) {
  const visible = new Set(options.visible);
  const folded = new Set();
  const choices = [];
  for (const [id, line] of map.lines) {
    const { first, current, head, parent } = line;
    const shown = options.full || current || (visible.has(id) && !folded.has(parent));
    if (!shown) {
      folded.add(id);
    }
    const start = first.step.parent;
    const alternative = map.owners.get(head.id)?.alternative;
    const label = alternative?.name || alternative?.description || map.label(head.id);
    const origin = start ? 'From ' + map.label(start) : '';
    const revision = head.revision && alternative ? map.label(head.id) : '';
    const detail = [origin, revision].filter(Boolean).join(' · ');
    choices.push({
      id, label, detail, description: alternative?.name ? alternative.description : '',
      status: current ? 'Current' : shown ? 'Visible' : 'Hidden',
      control: {
        'data-cn-choice': id, 'aria-pressed': String(shown),
        disabled: current ? '' : null, style: '--cn-track:' + first.colour
      }
    });
  }
  const expanded = options.full ? null : new Set(options.expanded);
  const rows = branchRows(map, folded, describe, expanded);
  return { rows, choices, folded, shown: choices.length - folded.size };
}

function marker(id, label, origin, key, closed, rails, end) {
  const row = {
    id, label, origin, key,
    toggle: { 'aria-expanded': String(!closed), 'data-cn-branch': key }
  };
  row.style = {
    ...track(row, rails, end),
    'data-kind': 'branch', 'data-tip': end === 'fork' ? '' : null
  };
  return row;
}

function stepCount(size) {
  return size + (size === 1 ? ' step' : ' steps');
}

function gapMarker(gap, route, closed) {
  const oldest = gap.at(-1);
  const range = 'Earlier edits';
  const label = (closed ? 'Show ' : 'Hide ') + stepCount(gap.length);
  const row = marker(oldest, label, range, 'gap-' + oldest, closed, route, null);
  row.style['data-kind'] = 'gap';
  return row;
}

export function branchRows(map, folded, describe, expanded) {
  const rows = [];

  function alternatives(node, ancestors) {
    // When just one of many siblings is requested, the others still
    // share one marker. Hidden links terminate there until expanded.
    const { branches, step } = node;
    const through = node.next?.colour ?? node.colour;
    const rails = [...ancestors, through];
    if (branches.length > 1) {
      const hidden = branches.filter(branch => folded.has(branch.step.id));
      const count = branches.reduce((sum, branch) => sum + branch.size, 0);
      const key = 'fork-' + step.id;
      const label = branches.length + ' alternatives from ' + map.label(step.id);
      const shown = branches.length - hidden.length;
      const origin = shown + ' visible · ' + stepCount(count);
      const header = marker(key, label, origin, key, hidden.length > 0,
        [...rails, node.colour], hidden.length ? 'fork' : null);
      header.members = hidden.map(branch => branch.step.id);
      rows.push(header);
    }
    for (const branch of branches) {
      const { id, parent } = branch.step;
      const closed = folded.has(id);
      if (closed && branches.length > 1) {
        continue;
      }
      let origin = 'From ' + map.label(parent) + ' · ' + stepCount(branch.size);
      if (closed && branch.reference) {
        origin += ' · Contains reference';
      }
      const { head } = map.lines.get(id);
      const alternative = map.owners.get(head.id)?.alternative;
      const label = alternative?.name || alternative?.description || map.label(head.id);
      if (alternative?.name && alternative.description) {
        origin = alternative.description + ' · ' + origin;
      }
      rows.push(marker(id, label, origin, id, closed,
        [...rails, branch.colour], closed ? 'fork' : null));
      if (!closed) {
        line(branch, rails);
      }
    }
  }

  function line(first, ancestors) {
    const steps = [];
    for (let node = first; node; node = node.next) {
      steps.push(node);
    }
    for (const node of steps.reverse()) {
      const route = [...ancestors, node.colour];
      const gap = expanded && map.gaps.get(node.step.id);
      if (gap) {
        const closed = !expanded.has(gap.at(-1));
        if (node.step.id === gap[0]) {
          rows.push(gapMarker(gap, route, closed));
        }
        if (closed) {
          continue;
        }
      }
      if (node.branches.length) {
        alternatives(node, ancestors);
      }
      const row = describe(node.step, first.step.id);
      const owner = map.owners.get(node.step.id);
      if (!node.next || row.style['aria-current'] || row.style['data-reference'] === '') {
        row.alternative = alternativeText(owner?.alternative);
      }
      if (!node.next) {
        row.action = owner ? 'Edit details' : 'Add details';
        row.edit = {
          hidden: null, 'data-cn-name': node.step.id,
          'aria-label': row.action + ' for ' + map.label(node.step.id)
        };
      }
      else {
        row.edit = { hidden: '' };
      }
      let end = null;
      if (node === first) {
        end = route.length === 1 ? 'root' : 'fork';
      }
      Object.assign(row.style, track(row, route, end), {
        'data-kind': 'step', 'data-tip': node.next ? null : ''
      });
      rows.push(row);
    }
  }
  line(map.root, []);
  for (const node of map.saved.toReversed()) {
    // After compaction, any retained root can acquire later edits.
    if (!folded.has(node.step.id)) {
      line(node, []);
    }
  }
  connectSteps(rows, map.nodes, map.label);
  return rows;
}

// A folded header stands in for every step hidden inside that branch.
// Use row positions, since reopening a branch can reverse the order of
// the two ends of a link on screen.
function connectSteps(rows, nodes, label) {
  const positions = new Map();
  for (const [index, row] of rows.entries()) {
    positions.set(row.id, index);
    for (const id of row.members ?? []) {
      positions.set(id, index);
    }
    row.joins = [];
    row.transfers = [];
    // Only the ancestor tracks occupy an expanded heading.
    const expanded = row.toggle?.['aria-expanded'] === 'true';
    row.outer = expanded ? row.level - 1 : row.level;
  }

  function position(id) {
    while (id && !positions.has(id)) {
      id = nodes.get(id).step.parent;
    }
    return positions.get(id);
  }

  // Give solid merges first choice of lanes, including when a writer
  // takes an edit first and later merges that same track.
  let lanes = 0;
  const merges = [];
  const takes = [];
  for (const { step } of nodes.values()) {
    if (step.merged) {
      merges.push(step);
    }
    else if (step.taken) {
      takes.push(step);
    }
  }
  for (const step of [...merges, ...takes]) {
    const id = step.merged ?? step.taken;
    const source = position(id);
    const target = position(step.id);
    if (source === target) {
      continue;
    }
    const from = rows[source];
    const to = rows[target];
    const colour = nodes.get(id).colour;
    if (step.taken) {
      if (from?.toggle) {
        from.origin += ' · Taken into ' + label(step.id);
      }
      else {
        from?.transfers.push(transfer(id, step.id, 'Taken into ' + label(step.id), colour));
      }
      if (to?.toggle) {
        to.origin += ' · Took change from ' + label(id);
      }
      else {
        to?.transfers.push(transfer(step.id, id, 'Took change from ' + label(id), colour));
      }
    }
    else {
      if (from?.toggle) {
        from.origin += ' · Merged into ' + label(step.id);
      }
      else if (from) {
        from.detail += ' · Merged into ' + label(step.id);
      }
      if (to?.toggle) {
        to.origin += ' · Merged ' + label(id);
      }
    }
    // A hidden saved root has no visible fork. Keep the jump at the
    // other end but wait until both are on the map to draw the line.
    if (!from || !to) {
      continue;
    }
    const top = Math.min(source, target);
    const bottom = Math.max(source, target);
    const kind = step.taken ? 'take' : 'merge';
    const lane = routeLink(rows, top, bottom, colour, kind);
    lanes = Math.max(lanes, lane);
  }
  for (const row of rows) {
    row.style.style += ';--cn-outer:' + Math.max(row.level, row.outer);
    // Keep room for the text and buttons even with many overlapping merges.
    if (lanes > 5) {
      row.style.style += ';--cn-indent:min(30vw / ' + lanes + ', 9rem / ' + lanes + ')';
    }
  }
}

function transfer(from, id, label, colour) {
  return {
    id, label,
    link: { 'data-cn-from': from, 'data-cn-to': id, style: '--cn-incoming:' + colour }
  };
}

// A link may run straight to a tip. At an earlier step the track
// continues above its circle, so the link needs its own lane.
function routeLink(rows, top, bottom, colour, kind) {
  const last = rows[bottom];
  const extend = last.style['data-tip'] === '' && !last.joins.length;
  let lane = extend ? last.level : last.outer + 1;
  for (let i = top; i < bottom; i++) {
    lane = Math.max(lane, rows[i].outer + 1);
  }
  for (let i = top; i <= bottom; i++) {
    const row = rows[i];
    row.outer = lane;
    const end = i === top ? 'top' : i === bottom ? 'bottom' : 'through';
    row.joins.push({
      line: {
        'data-bend': end, 'data-link': kind,
        style: '--cn-lane:' + lane + ';--cn-incoming:' + colour
      }
    });
  }
  return lane;
}
