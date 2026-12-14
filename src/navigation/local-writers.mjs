import { stepLabels } from './step-labels.mjs';
import { ada, ben, authorName } from './authors.mjs';
import { documentHistory, validId } from './history.mjs';
import { draftFrom, validPart } from './field-note.mjs';
import { invitationStep, checkOffer } from './contributions.mjs';

const prefix = 'cobalt-notebook.trial.';
const mail = prefix + 'mail.';
const role = prefix + 'writer';
const legacy = 'cobalt-notebook.navigation.1';
export const notePreference = 'cobalt-notebook.show-resolved-in-margin';

// Each tab can play a different role. The drafts and deliveries survive
// reloads. Both roles share one browser trust boundary.
function shelf(writer) {
  return prefix + authorName(writer) + '.';
}

function slotKey(writer, slot) {
  if (slot === 'home' && writer === ada) {
    return legacy;
  }
  if (slot !== 'home' && !validId(slot)) {
    throw new Error('local-writers: Invalid notebook location.');
  }
  return shelf(writer) + slot;
}

export function activeWriter() {
  try {
    const writer = sessionStorage.getItem(role) === ben ? ben : ada;
    const slot = sessionStorage.getItem(shelf(writer)) || 'home';
    // Another tab may have reset the demo and removed this working copy.
    if (slot !== 'home' && localStorage.getItem(slotKey(writer, slot)) === null) {
      sessionStorage.removeItem(shelf(writer));
      sessionStorage.removeItem(role);
      return { writer: ada, slot: 'home', key: legacy };
    }
    const inbox = sessionStorage.getItem(prefix + 'open');
    sessionStorage.removeItem(prefix + 'open');
    return { writer, slot, key: slotKey(writer, slot), inbox };
  }
  catch {
    return { writer: ada, slot: 'home', key: legacy };
  }
}

export function switchTo(writer, slot) {
  if (slot) {
    sessionStorage.setItem(shelf(writer), slot);
  }
  else {
    sessionStorage.setItem(prefix + 'open', 'yes');
  }
  sessionStorage.setItem(role, writer);
  location.reload();
}

export function notebooks(writer) {
  const keys = Object.keys(localStorage).filter(key => key.startsWith(shelf(writer)));
  const list = [{ slot: 'home', label: 'My field notebook' }];
  for (const key of keys) {
    const slot = key.slice(shelf(writer).length);
    if (!validId(slot)) {
      continue;
    }
    const { history, received } = JSON.parse(localStorage.getItem(key));
    const copy = received && slot !== history.notebook;
    const label = copy ? 'Working copy' : history.source ? 'Separate work' : 'Field notebook';
    list.push({
      slot, invitation: copy ? received : undefined,
      label: label + ' · ' + history.notebook.slice(0, 8) +
        ' · ' + stepLabels(history.entries)(history.current)
    });
  }
  return list;
}

export function storeBook(writer, slot, history, received) {
  const key = slotKey(writer, slot);
  if (localStorage.getItem(key) !== null) {
    throw new Error('local-writers: This copy already exists. Open it from My notebooks.');
  }
  const document = draftFrom(documentHistory(history, validPart).stateAt());
  localStorage.setItem(key, JSON.stringify({ ...document, history, received }));
}

export function deliver(item) {
  const key = mail + item.id;
  if (localStorage.getItem(key) !== null) {
    throw new Error('local-writers: Already delivered.');
  }
  localStorage.setItem(key, JSON.stringify(item));
}

export function delivery(id) {
  const item = JSON.parse(localStorage.getItem(mail + id));
  if (!item || item.id !== id || !validId(id)) {
    throw new Error('local-writers: The original delivery is missing.');
  }
  return item;
}

export function deliveries() {
  const items = Object.keys(localStorage).filter(key => key.startsWith(mail))
    .map(key => delivery(key.slice(mail.length)));
  for (const item of items) {
    if (typeof item.created !== 'string' || !Number.isFinite(Date.parse(item.created))) {
      throw new Error('local-writers: Invalid date.');
    }
    if (item.kind === 'revision') {
      invitationStep(item);
    }
    else if (item.kind === 'offer') {
      checkOffer(item, delivery(item.invitation));
    }
    else if (item.kind === 'response') {
      const offer = delivery(item.offer);
      if (offer.kind !== 'offer' || offer.to !== item.from || offer.from !== item.to ||
          typeof item.text !== 'string' || typeof item.resolved !== 'boolean' ||
          (item.result !== undefined && typeof item.result !== 'string') ||
          ((item.resolved || item.result !== undefined) && !validId(item.step)) ||
          (!item.resolved && item.result === undefined && !item.text.trim())) {
        throw new Error('local-writers: Invalid response.');
      }
    }
    else {
      throw new Error('local-writers: Unknown delivery.');
    }
  }
  return items.sort((a, b) => b.created.localeCompare(a.created));
}

// An offer needs its base in the sender's history even after compaction.
// Do not let an unreadable inbox block unrelated document recovery.
export function sharedSteps(timeline) {
  const links = new Set();
  try {
    for (const item of deliveries()) {
      if (item.kind === 'revision' &&
          item.history.notebook === timeline.data.notebook) {
        links.add(item.history.entries[0].uid);
      }
    }
  }
  catch {
    // Sharing reports the storage error when the writer opens it.
  }
  return links;
}

// Capture only the field study's keys. Other studies can share this origin.
// Keep the values until confirmation so a concurrent edit cancels the reset.
export function demoRecords() {
  const records = new Map();
  let books = 0;
  let messages = 0;
  for (const key of Object.keys(localStorage)) {
    if (key === legacy || key === slotKey(ben, 'home') ||
        [ada, ben].some(writer => key.startsWith(shelf(writer)) &&
          validId(key.slice(shelf(writer).length)))) {
      books++;
    }
    else if (key.startsWith(mail) && validId(key.slice(mail.length))) {
      messages++;
    }
    else if (key !== notePreference) {
      continue;
    }
    records.set(key, localStorage.getItem(key));
  }
  return { records, books, messages };
}

export function resetDemo(expected) {
  const { records } = demoRecords();
  if (records.size !== expected.size) {
    return false;
  }
  for (const [key, value] of records) {
    if (expected.get(key) !== value) {
      return false;
    }
  }
  for (const key of [role, shelf(ada), shelf(ben), prefix + 'open']) {
    sessionStorage.removeItem(key);
  }
  for (const key of records.keys()) {
    localStorage.removeItem(key);
  }
  return true;
}
