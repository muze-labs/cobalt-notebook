export function isPassage(kind) {
  return kind === 'prose' || kind === 'heading';
}

export function previousLevel(items, index) {
  for (let i = index - 1; i > 0; i--) {
    if (items[i].kind === 'heading') {
      return items[i].level;
    }
  }
  return 0;
}

export function validLevels(items) {
  let previous = 0;
  for (const item of items) {
    if (item.kind === 'heading') {
      if (!Number.isSafeInteger(item.level) ||
          item.level < 1 || item.level > previous + 1) {
        return false;
      }
      previous = item.level;
    }
  }
  return true;
}

// Joining or deleting paragraphs can remove a parent. Count the ancestors
// still present, keeping siblings together even when several levels vanished.
export function closeGaps(items) {
  const path = [];
  for (const [index, item] of items.entries()) {
    if (item.kind !== 'heading') {
      continue;
    }
    while (path.length && path.at(-1) >= item.level) {
      path.pop();
    }
    path.push(item.level);
    if (item.level !== path.length) {
      items[index] = { ...item, level: path.length };
    }
  }
  return items;
}

// Zero converts a heading to a paragraph. Its children move up one level.
// A new heading starts a section at this point in the existing order.
export function setLevel(items, index, level) {
  const current = items[index];
  if (!isPassage(current.kind) || !Number.isInteger(level) ||
      level < 0 || level > previousLevel(items, index) + 1) {
    throw new Error('sections: Use the next level before going deeper.');
  }
  const next = items.slice();
  const kind = level ? 'heading' : 'prose';
  const changed = { ...current, kind };
  if (current.kind !== kind) {
    delete changed.paragraph;
  }
  if (level) {
    changed.level = level;
  }
  else {
    delete changed.level;
  }
  next[index] = changed;
  if (current.kind === 'heading') {
    const delta = level ? level - current.level : -1;
    for (let i = index + 1; i < items.length; i++) {
      const child = items[i];
      if (child.kind !== 'heading') {
        continue;
      }
      if (child.level <= current.level) {
        break;
      }
      next[i] = { ...child, level: child.level + delta };
    }
  }
  return closeGaps(next);
}
