import { trackColour } from '../history/tracks.mjs';
import { exampleStep } from '../tables/computed.mjs';

// Keep only the first route to each definition in this inspection.
// Receiver paths matter for linked functions and named table rows.
export function pathKey(pane) {
  return pane.linked || pane.kind === 'table' ? pane.id + '/' + pane.path : pane.id;
}

export function remember(view, panes) {
  view.visits ??= new Map();
  let parent;
  for (const [i, pane] of panes.entries()) {
    const id = pathKey(pane);
    if (!view.visits.has(id)) {
      const steps = view.steps.slice(0, i + 1);
      const { reverse, explanation } = steps.at(-1);
      view.visits.set(id, { id, parent, steps, reverse, explanation, table: pane.kind === 'table' });
    }
    parent = id;
  }
}

// Use the full graph for ordering, even when some steps are folded.
export function arrange(view, resolved) {
  const graph = new Map();
  for (const visit of view.visits.values()) {
    if (!resolved || resolved.has(visit.id)) {
      graph.set(visit.id, { ...visit, rails: [], inputs: new Set(), callers: new Set() });
    }
  }

  function connect(caller, input) {
    if (input && caller !== input) {
      caller.inputs.add(input);
      input.callers.add(caller);
    }
  }
  for (const row of graph.values()) {
    for (const link of resolved?.get(row.id)?.links ?? []) {
      connect(row, destination(graph, link));
    }
  }
  // An explanation or a recorded example may have no source-code link.
  const name = row => resolved?.get(row.id)?.path ?? row.id;
  const byName = [...graph.values()].sort((a, b) =>
    name(a).localeCompare(name(b)) || a.id.localeCompare(b.id));
  for (const row of byName) {
    const parent = graph.get(row.parent);
    if (parent) {
      connect(row.reverse ? row : parent, row.reverse ? parent : row);
    }
  }

  // Back references in a cycle are links, never parents for folding.
  const ordered = orderSteps(byName);
  view.parents = new Map(ordered.map(row => [row.id, []]));
  for (const row of ordered) {
    for (const input of row.inputs) {
      if (input.position > row.position) {
        view.parents.get(input.id).push(row.id);
      }
    }
  }

  const visible = visibleSteps(view);
  const rows = ordered.filter(row => visible.has(row.id));
  for (const [i, row] of rows.entries()) {
    row.position = i;
    if (row.closed) {
      row.inputs.clear();
    }
  }
  drawTracks(rows);
  return rows.map(({ inputs, callers, ...row }) => row);
}

// A second expanded caller keeps a shared input and its branch open.
function visibleSteps(view) {
  const visible = new Set();
  for (const [id, parents] of view.parents) {
    const open = parent => visible.has(parent) && !view.visits.get(parent).closed;
    if (!parents.length || parents.some(open)) {
      visible.add(id);
    }
  }
  return visible;
}

// Put a shared input after all its callers. Prefer the order of the
// caller's links for siblings. A cycle has no first caller, so leave
// its backward reference as a link and draw only forward connections.
function orderSteps(byName) {
  const remaining = new Set(byName);
  const ready = [...remaining].filter(row => !row.callers.size);
  const rows = [];
  while (remaining.size) {
    const row = ready.shift() ?? [...remaining].find(entry => !entry.parent) ??
      remaining.values().next().value;
    remaining.delete(row);
    row.position = rows.length;
    rows.push(row);
    const next = [];
    for (const input of row.inputs) {
      input.callers.delete(row);
      if (!input.callers.size && remaining.has(input)) {
        next.push(input);
      }
    }
    ready.unshift(...next);
  }
  return rows;
}

function drawTracks(rows) {
  for (const [start, caller] of rows.entries()) {
    // Every line crossing this row needs room to the left of its
    // station. Start a new line at the station's own centre.
    const lastLane = Math.max(-1, ...caller.rails.map(rail => rail.lane));
    caller.level = Math.min(3, lastLane + 1);
    const inputs = [...caller.inputs].map(row => row.position).filter(i => i > start);
    caller.fork = inputs.length > 1;
    if (!inputs.length) {
      continue;
    }
    // At the phone indent limit, continue a chain straight down.
    // Keep deeper crossings in words instead of drawing over the code.
    if (caller.level === 3 && (caller.fork || inputs[0] !== start + 1)) {
      continue;
    }
    const lane = caller.level;
    const end = Math.max(...inputs);
    const colour = lane === 3 ? caller.colour : trackColour(start);
    caller.colour = colour;
    const style = '--cn-lane:' + lane + ';--cn-track:' + colour;
    for (let i = start; i <= end; i++) {
      const joint = i === start ? 'start' : lane === 3 ? 'stop' : i === end ? 'end'
        : inputs.includes(i) ? 'branch' : null;
      if (joint) {
        rows[i].colour = colour;
      }
      rows[i].rails.push({ lane, line: { style, 'data-joint': joint } });
    }
  }
}

export function chooseStep(view, visit, action) {
  if (action === 'start') {
    const { id, column, path } = visit.steps.at(-1);
    view.steps = [{ id, column, path: visit.table ? path : undefined }];
    view.visits.clear();
    return;
  }
  if (action === 'fold') {
    toggleStep(visit);
    if (visibleSteps(view).has(pathKey(view.current))) {
      return;
    }
  }
  else {
    revealStep(view, visit);
  }
  view.steps = visit.steps.slice();
}

// An outline hides only the source. A manually closed branch also
// hides children that are not shared by another open branch.
export function toggleStep(visit) {
  visit.closed = !visit.closed && !visit.outline;
  visit.outline = false;
}

export function revealStep(view, visit) {
  visit.outline = false;
  visit.closed = false;
  // A reference can point into a folded branch. Reveal just one route.
  const visible = visibleSteps(view);
  let id = visit.id;
  while (!visible.has(id)) {
    const parents = view.parents.get(id);
    if (!parents?.length) {
      break;
    }
    id = parents.find(parent => visible.has(parent)) ?? parents[0];
    view.visits.get(id).closed = false;
  }
}

function destination(visits, link) {
  const { id, path, definition } = link;
  return visits.get(id + '/' + path) ?? visits.get(id ?? definition);
}

export function visited(view, link) {
  return destination(view.visits, link);
}

// Inspect only the open part of the trail. The first unvisited or
// folded input is enough to offer expansion. Cycles add no new stops.
export function moreContext(view, root, inputs) {
  const open = new Set(view.routes.filter(row => !row.closed).map(row => row.id));
  const pending = new Set([root]);
  for (const id of pending) {
    for (const link of inputs(id)) {
      if (!link.id) {
        continue;
      }
      const target = visited(view, link);
      if (!target || !open.has(target.id)) {
        return true;
      }
      pending.add(target.id);
    }
  }
  return false;
}

export function pathHeading(row, i, name, relation, selected, count) {
  const folded = row.closed || row.outline;
  const style = '--cn-level:' + row.level +
    ';--cn-track:' + (row.colour ?? trackColour(0));
  return {
    index: String(i), relation, rails: row.rails, name,
    position: { style, 'data-fork': row.fork ? '' : null,
      'data-current': selected ? '' : null, 'data-closed': folded ? '' : null },
    toggle: { 'aria-expanded': String(!folded),
      'aria-label': (folded ? 'Open ' : 'Close ') + name },
    start: { 'aria-label': 'Start here at ' + name,
      hidden: count === 1 && !row.closed ? '' : null },
    selection: { 'aria-current': selected ? 'step' : null, 'aria-label': relation + ' ' + name }
  };
}

function readPath(app, panes, previous) {
  const { inspector, computedTables, items, calculations, analyse } = app.runtime;
  const resolved = new Map(panes.map(pane => [pathKey(pane), pane]));
  const visits = [...inspector.visits.values()];
  // Resolve other visited branches against the current draft and grants.
  for (const visit of visits.toReversed()) {
    if (!resolved.has(visit.id)) {
      for (const pane of app.api.follow(items, visit.steps, calculations, analyse)) {
        resolved.set(pathKey(pane), pane);
      }
    }
  }
  const rows = arrange(inspector, resolved);
  inspector.routes = rows.map(row => inspector.visits.get(row.id));
  inspector.moreContext = moreContext(inspector, pathKey(inspector.current),
    id => resolved.get(id)?.links ?? []);
  return rows.map((row, i) => {
    const { id, parent, steps, reverse, explanation } = row;
    const pane = resolved.get(id);
    const { column } = steps.at(-1);
    const example = column && exampleStep(computedTables?.get(column.block), column);
    const name = example ? example.label + ' · ' + pane.path : pane.path;
    const selected = id === pathKey(inspector.current);
    const from = resolved.get(parent)?.path;
    const relation = !parent ? 'Starting point'
      : explanation ? 'Explanation for ' + from
      : from + (reverse ? ' is used by' : ' uses');
    const text = !pane.available ? pane.outcome
      : pane.kind === 'table' ? 'Source table' : pane.text;
    const prior = inspector.previous && pathKey(inspector.previous) === id;
    return {
      ...pathHeading(row, i, name, relation, selected, visits.length),
      context: prior ? {
        class: 'solid-cobalt-body solid-cobalt-caller solid-cobalt-procedure',
        'aria-label': inspector.current.reading ? 'Previous definition' : 'Calling definition'
      } : { class: 'solid-cobalt-body', 'aria-label': null },
      previous: prior ? previous : [],
      tokens: selected ? [] : pane.syntax?.tokens?.length
        ? pane.syntax.tokens : [{ text: String(text ?? ''), style: {} }]
    };
  });
}

// Keep the active editor mounted between two lists. Changing branches
// must not recreate its textarea or reset a draft's caret.
export function showPath(app, panes = [], previous = []) {
  let rows = [];
  if (panes.length) {
    remember(app.runtime.inspector, panes);
    rows = readPath(app, panes, previous);
  }
  const i = rows.findIndex(row => row.position['data-current'] === '');
  const active = rows[i];
  const fields = {
    solidCobaltAbove: i < 0 ? [] : rows.slice(0, i),
    solidCobaltBelow: rows.slice(i + 1),
    solidCobaltStation: active?.position ?? {},
    solidCobaltHeading: active ? [active] : []
  };
  for (const [name, value] of Object.entries(fields)) {
    if (!app.api.sameValue(app.data[name], value)) {
      app.data[name] = value;
    }
  }
}
