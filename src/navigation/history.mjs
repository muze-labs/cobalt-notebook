import { alternativeOwners, validAlternative } from './alternatives.mjs';
import { validAuthor } from './authors.mjs';

// Each editor supplies independent, serializable parts. Edits replace one
// part. Roots and older saved restoration steps hold complete documents.
export function beginHistory(document, founder) {
  return {
    notebook: crypto.randomUUID(), ...(founder && { founder }),
    entries: [{
      id: 1, uid: crypto.randomUUID(), parent: null,
      ...(founder && { author: founder }), document: structuredClone(document)
    }],
    current: 1,
    redo: []
  };
}

function requireHistory(condition) {
  if (!condition) {
    throw new Error('history: incomplete or inconsistent saved history');
  }
}

export function validId(id) {
  return typeof id === 'string' &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
}

export function sameValue(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function documentHistory(data, validPart, writer) {
  const entries = new Map();
  requireHistory(Array.isArray(data.entries));
  // Older device histories predate file exchange. Allocate identities in
  // memory and persist them with the next save, including before export.
  const legacy = data.notebook === undefined;
  if (legacy) {
    data.notebook = crypto.randomUUID();
  }
  requireHistory(validId(data.notebook) && validAuthor(data.founder));
  if (data.source !== undefined) {
    requireHistory(validId(data.source.notebook) && validId(data.source.step) &&
      data.source.notebook !== data.notebook && validAuthor(data.source.founder));
  }
  const known = new Set();
  const continued = new Set();
  let previous = 0;
  for (const entry of data.entries) {
    const { id, parent, part, value, document, revision } = entry;
    requireHistory(Number.isSafeInteger(id) && id > previous && id < Number.MAX_SAFE_INTEGER);
    requireHistory(parent === null || (parent < id && entries.has(parent)));
    requireHistory(validAuthor(entry.author) && validAuthor(entry.markedBy));
    requireHistory(validAlternative(entry.alternative));
    if (entry.continuesAlternative !== undefined) {
      const prior = entries.get(parent);
      requireHistory(entry.continuesAlternative === true && !entry.alternative &&
        !continued.has(parent) && (prior?.alternative || prior?.continuesAlternative));
      continued.add(parent);
    }
    requireHistory(revision === undefined || typeof revision === 'string');
    if (document) {
      requireHistory(!part && validPart(null, document));
    }
    else {
      requireHistory(parent && typeof part === 'string' && validPart(part, value));
    }
    if (entry.uid === undefined) {
      entry.uid = crypto.randomUUID();
    }
    requireHistory(validId(entry.uid) && !known.has(entry.uid));
    known.add(entry.uid);
    for (const link of ['merged', 'taken', 'reopened', 'reversed']) {
      if (entry[link] !== undefined) {
        requireHistory(parent && entries.has(entry[link]));
      }
    }
    if (entry.snapshot !== undefined) {
      requireHistory(entry.snapshot === true && document && parent &&
        !entry.merged && !entry.taken && !entry.reopened && !entry.reversed);
    }
    requireHistory(!entry.merged || (document && !entry.taken));
    requireHistory(entry.names === undefined || (revision && Array.isArray(entry.names) &&
      entry.names.every(name => typeof name === 'string')));
    entries.set(id, entry);
    previous = id;
  }
  requireHistory(entries.has(data.current) && Array.isArray(data.redo));
  let next = data.current;
  for (const id of data.redo.toReversed()) {
    requireHistory(entries.get(id)?.parent === next);
    next = id;
  }
  let group;

  function current() {
    return entries.get(data.current);
  }

  function stateAt(id = data.current) {
    const changes = {};
    let step = entries.get(id);
    requireHistory(step);
    while (!step.document) {
      if (!Object.hasOwn(changes, step.part)) {
        changes[step.part] = step.value;
      }
      step = entries.get(step.parent);
    }
    return structuredClone({ ...step.document, ...changes });
  }

  function valueAt(id, part) {
    let step = entries.get(id);
    while (!step.document && step.part !== part) {
      step = entries.get(step.parent);
    }
    const value = step.document ? step.document[part] : step.value;
    return structuredClone(value);
  }

  function finish() {
    group = undefined;
  }

  function append(change) {
    finish();
    const id = data.entries.at(-1).id + 1;
    const entry = { id, uid: crypto.randomUUID(), parent: data.current, ...change };
    // A review can already have added another child to this step.
    // Only the writer's continuation carries their name forward.
    const prior = current();
    if ((prior.alternative || prior.continuesAlternative) &&
        !data.redo.length && !continued.has(prior.id)) {
      entry.continuesAlternative = true;
      continued.add(prior.id);
    }
    if (writer) {
      entry.author = writer;
    }
    data.entries.push(entry);
    entries.set(id, entry);
    data.current = id;
    data.redo = [];
  }

  // Group rapid typing or a cell editing session. Returning to the
  // original value (including Escape) also recovers the previous redo.
  function record(part, value, combine = false, caret) {
    const continuing = combine && group?.part === part;
    if (!continuing) {
      const original = valueAt(data.current, part);
      if (sameValue(original, value)) {
        return;
      }
      const redo = data.redo;
      append({ part, value: structuredClone(value), caret });
      group = { part, original, redo };
    }
    else if (sameValue(group.original, value)) {
      if (current().continuesAlternative) {
        continued.delete(current().parent);
      }
      entries.delete(data.current);
      data.current = data.entries.pop().parent;
      data.redo = group.redo;
      finish();
    }
    else {
      current().value = structuredClone(value);
      if (caret && current().caret) {
        current().caret.after = caret.after;
      }
    }
  }

  function undo() {
    finish();
    const step = current();
    if (step.parent === null) {
      return;
    }
    data.redo.push(step.id);
    data.current = step.parent;
    return step;
  }

  function redo() {
    finish();
    if (data.redo.length) {
      data.current = data.redo.pop();
      return current();
    }
  }

  // Only the most recent change to a part on this path is independent.
  // A full document restoration is a boundary for every part.
  function choices() {
    const path = new Set();
    const reversible = new Set();
    const seen = new Set();
    let step = current();
    let restored = false;
    while (step) {
      path.add(step.id);
      if (step.document) {
        restored = true;
      }
      else if (!restored && !seen.has(step.part)) {
        reversible.add(step.id);
        seen.add(step.part);
      }
      step = entries.get(step.parent);
    }
    return { path, reversible };
  }

  function undoOnly(id) {
    if (!choices().reversible.has(id)) {
      return;
    }
    const { part, parent } = entries.get(id);
    const value = valueAt(parent, part);
    append({ part, value, reversed: id });
    return current();
  }

  function reopen(id) {
    if (id === data.current || !entries.has(id)) {
      return;
    }
    finish();

    // Off the selected path, redo can only follow a sole child.
    const nextStep = new Map();
    for (const step of data.entries) {
      if (step.parent !== null) {
        const parent = step.parent;
        nextStep.set(parent, nextStep.has(parent) ? null : step.id);
      }
    }

    // On the selected path, reopening an ancestor should behave like
    // undoing back to it, even when other children share the same parent.
    let step = entries.get(data.redo[0] ?? data.current);
    while (step.parent !== null) {
      nextStep.set(step.parent, step.id);
      step = entries.get(step.parent);
    }

    data.current = id;
    const future = [];
    let child = nextStep.get(id);
    while (child) {
      future.push(child);
      child = nextStep.get(child);
    }
    data.redo = future.reverse();
    return current();
  }

  function mark(id, description) {
    finish();
    const step = entries.get(id);
    step.revision = description.trim() || 'Saved revision';
    if (writer) {
      step.markedBy = writer;
    }
  }

  // Build a separate candidate so a failed save cannot erase history.
  function compact(retain = new Set()) {
    const kept = [];
    const owners = alternativeOwners(data.entries);
    for (const { id, uid, revision, names, author, markedBy } of data.entries) {
      if (revision || id === data.current || retain.has(uid)) {
        const alternative = owners.get(id)?.alternative;
        kept.push({
          id, uid, revision, names, author, markedBy,
          ...(alternative && { alternative }),
          parent: null, document: stateAt(id)
        });
      }
    }
    return { ...data, entries: kept, current: data.current, redo: [] };
  }

  return { data, writer, current, append, stateAt, valueAt, record, finish, undo, redo, choices,
    undoOnly, reopen, mark, compact };
}
