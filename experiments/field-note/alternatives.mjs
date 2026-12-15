// A display line changes when someone reopens a different path. Keep
// its name on a real step. Only explicit continuations inherit it.
// An incoming offer might be the first child of the current draft.
export function alternativeOwners(entries) {
  const owners = new Map();
  for (const step of entries) {
    if (step.alternative) {
      owners.set(step.id, step);
    }
    else if (step.continuesAlternative && owners.has(step.parent)) {
      owners.set(step.id, owners.get(step.parent));
    }
  }
  return owners;
}

export function validAlternative(value) {
  return value === undefined || Boolean(value && typeof value === 'object' &&
    Object.keys(value).length === 2 &&
    typeof value.name === 'string' && typeof value.description === 'string' &&
    (value.name.trim() || value.description.trim()));
}

export function alternativeText(value) {
  return value ? [value.name, value.description].filter(Boolean).join(' · ') : '';
}

// Prepare a separate history for the guarded local save. Changing a
// label never creates a revision or alters the draft or its Redo path.
export function nameAlternative(data, id, name, description) {
  const next = structuredClone(data);
  const step = next.entries.find(entry => entry.id === id);
  if (!step) {
    throw new Error('alternatives: Reopen the list and choose a current alternative.');
  }
  const owners = alternativeOwners(next.entries);
  const owner = owners.get(id) ?? step;
  const value = { name: name.trim(), description: description.trim() };
  if (value.name || value.description) {
    owner.alternative = value;
  }
  else {
    delete owner.alternative;
    for (const entry of next.entries) {
      if (owners.get(entry.id) === owner) {
        delete entry.continuesAlternative;
      }
    }
  }
  return next;
}
