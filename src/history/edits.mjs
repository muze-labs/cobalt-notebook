export function sameValue(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

// Undo is local to this editing session. Kept revisions live in the document.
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

  // Returning to the original value during a typing group restores redo.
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
      onDiscard?.(current());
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

  return {
    data, current, append, stateAt, valueAt, record, finish, undo, redo,
    choices, undoOnly
  };
}
