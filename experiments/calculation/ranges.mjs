// One recorded passage, one source, a single parent per revision.
// Public projections are data. Only an optional in-memory checkpoint keeps replay state.
const id = value => typeof value === 'string' && value.trim().length > 0;
const offset = n => Number.isSafeInteger(n) && n >= 0;
const valid = (r, size) =>
  Array.isArray(r) &&
  r.length === 2 &&
  r.every(offset) &&
  r[0] < r[1] &&
  r[1] <= size;
function requireValue(ok, reason) {
  if (!ok) {
    throw new RangeError(reason);
  }
}

// A named destination selects a branch. Without one the continuation must be unique.
function path(source, base, steps, destination, past) {
  requireValue(Array.isArray(steps), 'Missing history');
  const byId = new Map(),
    children = new Map();
  for (const step of steps) {
    requireValue(
      id(step?.revision) && id(step.parent),
      'Invalid revision or parent'
    );
    requireValue(
      step.source === undefined || step.source === source,
      'Wrong source in history'
    );
    requireValue(
      !past.has(step.revision) && !byId.has(step.revision),
      'Duplicate or cyclic revision'
    );
    byId.set(step.revision, step);
    const next = children.get(step.parent) ?? [];
    next.push(step.revision);
    children.set(step.parent, next);
  }
  if (destination === undefined) {
    destination = base;
    while (children.has(destination)) {
      const next = children.get(destination);
      requireValue(
        next.length === 1,
        'Competing successors. Choose a revision'
      );
      destination = next[0];
    }
  }
  const route = [],
    seen = new Set();
  for (let cursor = destination; cursor !== base; ) {
    requireValue(!seen.has(cursor), 'Cycle in history');
    seen.add(cursor);
    const step = byId.get(cursor);
    requireValue(step, 'Unknown revision or missing parent');
    route.push(step);
    cursor = step.parent;
  }
  return route.reverse();
}

function initial(t, history) {
  requireValue(id(t?.source) && t.source === history?.source, 'Wrong source');
  requireValue(
    id(t.revision) && t.revision === history.revision,
    'Wrong starting revision'
  );
  const lengths = new Map(Object.entries(history.lengths ?? {}));
  requireValue(id(t.block) && lengths.has(t.block), 'Unknown block');
  for (const [key, size] of lengths) {
    requireValue(id(key) && offset(size), 'Invalid block length');
  }
  requireValue(valid(t.range, lengths.get(t.block)), 'Invalid recorded range');
  return {
    target: {
      source: t.source,
      block: t.block,
      revision: t.revision,
      range: [...t.range]
    },
    revision: t.revision,
    past: new Set([t.revision]),
    lengths,
    range: [...t.range],
    survivors: [[...t.range]],
    candidate: null,
    modified: false,
    partial: false,
    layoutDirty: false
  };
}

// Track intervals of surviving original characters separately from the visible span.
// An inserted middle word must never keep a deleted quotation alive on its own.
function cut(s, [a, b], replacement) {
  const pos = n => (n <= a ? n : Math.max(a, n - (b - a)));
  if (s.candidate) {
    const [x, y] = s.candidate;
    s.candidate = a < y && b > x ? null : s.candidate.map(pos);
  }
  if (!s.range) {
    return;
  }
  const [l, r] = s.range;
  const overlaps = a < r && b > l;
  if (overlaps) {
    const lost = s.survivors.some(([x, y]) => a < y && b > x);
    s.modified = true;
    if (lost && !(replacement && l < a && b < r)) {
      s.partial = true;
    }
  }
  s.survivors = s.survivors.map(run => run.map(pos)).filter(([x, y]) => x < y);
  s.range = s.survivors.length ? s.range.map(pos) : null;
}

function insert(s, at, n) {
  const shift = ([l, r]) => [l + (at <= l ? n : 0), r + (at < r ? n : 0)];
  if (s.candidate) {
    const [l, r] = s.candidate;
    s.candidate = l < at && at < r ? null : shift(s.candidate);
  }
  if (!s.range) {
    return;
  }
  const [l, r] = s.range;
  if (l < at && at < r) {
    s.modified = true;
  }
  s.range = shift(s.range);
  s.survivors = s.survivors.flatMap(([x, y]) =>
    x < at && at < y
      ? [
          [x, at],
          [at + n, y + n]
        ]
      : [shift([x, y])]
  );
}

function edit(s, block, op) {
  const size = s.lengths.get(block),
    here = block === s.target.block;
  requireValue(
    op && typeof op === 'object' && !Array.isArray(op),
    'Invalid operation'
  );
  const keys = Object.keys(op).sort().join(' ');
  if (keys === 'format') {
    requireValue(valid(op.format, size), 'Invalid formatting range');
  }
  else if (keys === 'cut') {
    requireValue(valid(op.cut, size), 'Invalid cut');
    if (here) {
      cut(s, op.cut, false);
    }
    s.lengths.set(block, size - (op.cut[1] - op.cut[0]));
  }
  else if (keys === 'insert text' || keys === 'replace text') {
    requireValue(
      typeof op.text === 'string' && op.text.length,
      'Empty or invalid insertion'
    );
    const replace = keys === 'replace text';
    if (replace) {
      requireValue(valid(op.replace, size), 'Invalid replacement');
    }
    const [a, b] = replace ? op.replace : [op.insert, op.insert];
    requireValue(offset(a) && a <= size, 'Invalid insertion position');
    const n = op.text.length,
      next = size - (b - a) + n;
    requireValue(offset(next), 'Block length overflow');
    if (here) {
      const exact = replace && s.range?.[0] === a && s.range[1] === b;
      if (replace) {
        cut(s, [a, b], true);
      }
      insert(s, a, n);
      if (exact) {
        s.candidate = [a, a + n];
      }
    }
    s.lengths.set(block, next);
  }
  else {
    throw new RangeError('Unsupported or ambiguous operation');
  }
  if (here) {
    s.layoutDirty = true;
  }
}

function apply(s, step) {
  if (Object.hasOwn(step, 'order')) {
    const order = step.order;
    requireValue(
      !Object.hasOwn(step, 'changes') &&
        Array.isArray(order) &&
        order.length === s.lengths.size &&
        new Set(order).size === order.length &&
        order.every(key => s.lengths.has(key)),
      'Invalid block order'
    );
    s.layoutDirty = true;
  }
  else {
    requireValue(s.lengths.has(step.block), 'Unknown block in history');
    requireValue(
      Array.isArray(step.changes) && step.changes.length,
      'Missing changes'
    );
    for (const op of step.changes) {
      edit(s, step.block, op);
    }
  }
  s.revision = step.revision;
  s.past.add(step.revision);
}

function result(s) {
  const [status, reason] = !s.range
    ? [
        'deleted',
        s.candidate
          ? 'All original characters replaced. Review the candidate separately'
          : 'No original characters survive'
      ]
    : s.partial
      ? ['partial', 'Part of the selection was removed']
      : s.modified
        ? ['modified', 'The wording inside the passage was edited']
        : ['unchanged', 'No selected wording was edited'];
  return {
    target: structuredClone(s.target),
    revision: s.revision,
    status,
    reason,
    range: s.range?.slice() ?? null,
    candidate: s.candidate?.slice() ?? null,
    review: status !== 'unchanged',
    layoutDirty: s.layoutDirty
  };
}

function failure(t, destination, error) {
  if (!(error instanceof RangeError)) {
    throw error;
  }
  return {
    result: {
      target: t,
      revision: destination ?? null,
      status: 'unresolved',
      reason: error.message,
      range: null,
      candidate: null,
      review: true,
      layoutDirty: true
    }
  };
}

function run(s, steps, destination) {
  try {
    const route = path(s.target.source, s.revision, steps, destination, s.past);
    for (const step of route) {
      apply(s, step);
    }
    // An implicit head cannot safely ignore a disconnected tail.
    if (destination === undefined) {
      requireValue(
        route.length === steps.length,
        'Disconnected history, missing parent or cycle'
      );
    }
    return {
      result: result(s),
      follow: (more, to) => run(structuredClone(s), more, to)
    };
  }
  catch (error) {
    return failure(s.target, destination, error);
  }
}

export function checkpoint(target, history, destination) {
  try {
    return run(initial(target, history), history.steps, destination);
  }
  catch (error) {
    return failure(target, destination, error);
  }
}

export function resolve(target, history, destination) {
  return checkpoint(target, history, destination).result;
}
