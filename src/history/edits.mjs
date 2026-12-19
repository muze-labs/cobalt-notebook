export function sameValue(left, right) {
  // A Turtle round trip can reorder fields in a block or a link.
  // Arrays (including annotations and retained entries) stay ordered.
  if (left === right) {
    return true;
  }
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object' ||
      Array.isArray(left) !== Array.isArray(right)) {
    return false;
  }
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key =>
    Object.hasOwn(right, key) && sameValue(left[key], right[key]));
}

// Editing steps belong to a working copy. Kept revisions live in the document.
export function editSession(document) {
  const root = { id: 1, parent: null, document: structuredClone(document) };
  const data = { entries: [root], current: root.id, redo: [] };
  return editHistory(data, new Map([[root.id, root]]));
}

export function editHistory(data, entries, { onAppend, onDiscard } = {}) {
  let group;

  function current() {
    return entries.get(data.current);
  }

  function stateAt(id = data.current) {
    const changes = {};
    let step = entries.get(id);
    if (!step) {
      throw new Error('history: Unknown edit.');
    }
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
    const entry = { id, parent: data.current, ...change };
    onAppend?.(entry, current());
    data.entries.push(entry);
    entries.set(id, entry);
    data.current = id;
    data.redo = [];
  }

  // Several placements may change in a single typing group. Keep them
  // together in history, including when a second keystroke extends it.
  function recordDocument(document, id, combine) {
    record(id, document[id], combine, { before: id, after: id }, document);
  }

  // Returning to the original value during a typing group restores redo.
  function record(part, value, combine = false, caret, document) {
    const continuing = combine && group?.part === part &&
      Boolean(document) === Boolean(current().document);
    if (!continuing) {
      const original = valueAt(data.current, part);
      if (sameValue(original, value)) {
        return;
      }
      const redo = data.redo;
      append(document ? { document, caret } : { part, value: structuredClone(value), caret });
      group = { part, original, redo };
    }
    else if (sameValue(group.original, value)) {
      onDiscard?.(current());
      entries.delete(data.current);
      data.current = data.entries.pop().parent;
      data.redo = group.redo;
      finish();
    }
    else if (document) {
      current().document = document;
    }
    else {
      current().value = structuredClone(value);
      if (caret && current().caret) {
        current().caret.after = caret.after;
      }
    }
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

  return {
    data, current, append, stateAt, valueAt, record, recordDocument, finish, undo, redo,
    choices, undoOnly, reopen
  };
}
