import { editHistory } from '../../src/history/edits.mjs';
import { validId } from '../../src/notebook/identity.mjs';
import { alternativeOwners, validAlternative } from './alternatives.mjs';
import { validAuthor } from './authors.mjs';

export { sameValue } from '../../src/history/edits.mjs';
export { validId };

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

  function onAppend(entry, prior) {
    entry.uid = crypto.randomUUID();
    // A review can already have added another child to this step.
    // Only the writer's continuation carries their name forward.
    if ((prior.alternative || prior.continuesAlternative) &&
        !data.redo.length && !continued.has(prior.id)) {
      entry.continuesAlternative = true;
      continued.add(prior.id);
    }
    if (writer) {
      entry.author = writer;
    }
  }

  function onDiscard(entry) {
    if (entry.continuesAlternative) {
      continued.delete(entry.parent);
    }
  }

  const edits = editHistory(data, entries, { onAppend, onDiscard });
  const { current, finish, stateAt } = edits;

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

  return { ...edits, writer, reopen, mark, compact };
}
