import { alternativeOwners } from './alternatives.mjs';
import { documentHistory, sameValue, validId } from './history.mjs';
import { example, partsOf, validPart } from './field-note.mjs';

const format = 'cobalt-field-note-1';
const links = ['parent', 'merged', 'taken', 'reversed', 'reopened'];
export const copyLimit = 4 * 1024 * 1024;

function check(ok) {
  if (!ok) {
    throw new Error('copies: Invalid or unsupported history. Your draft is unchanged.');
  }
}

function keys(object, allowed) {
  check(object && typeof object === 'object' && !Array.isArray(object));
  check(Object.keys(object).every(key => allowed.includes(key)));
}

// Restrict every retained value, including branches outside the current
// path. Even an old edit can be reopened in the live Cobalt editor.
function checkValue(part, value) {
  if (typeof value === 'string') {
    return;
  }
  keys(value, part === 'code' ? ['text'] : ['text', 'annotations', 'paragraphs']);
  for (const paragraph of value.paragraphs ?? []) {
    keys(paragraph, ['id', 'start']);
  }
  for (const item of value.annotations ?? []) {
    keys(item, ['tag', 'range', 'order']);
    if (!/^<\/?(strong|em|u)>$/.test(item.tag)) {
      throw new Error('copies: Only bold, italic and underline are supported. ' +
        'Check the history for links or other formatting.');
    }
  }
}

export function checkedHistory(data, writer) {
  keys(data, ['notebook', 'entries', 'current', 'redo', 'founder', 'source']);
  if (data.source !== undefined) {
    keys(data.source, ['notebook', 'step', 'founder']);
  }
  check(validId(data.notebook) && Array.isArray(data.entries));
  for (const entry of data.entries) {
    keys(entry, ['id', 'uid', ...links, 'revision', 'names', 'caret',
      'document', 'part', 'value', 'author', 'markedBy', 'snapshot',
      'alternative', 'continuesAlternative']);
    check(validId(entry.uid));
    if (entry.caret !== undefined) {
      keys(entry.caret, ['before', 'after']);
      check(Object.values(entry.caret).every(n => Number.isSafeInteger(n) && n >= 0));
    }
    if (entry.document) {
      check(entry.part === undefined && entry.value === undefined);
      for (const [part, value] of Object.entries(entry.document)) {
        checkValue(part, value);
      }
    }
    else {
      check(entry.document === undefined);
      checkValue(entry.part, entry.value);
    }
  }
  return documentHistory(data, validPart, writer);
}

export function writeCopy(timeline) {
  const serialized = JSON.stringify({ format, history: timeline.data }, null, 2);
  if (new Blob([serialized]).size > copyLimit) {
    throw new Error('copies: This copy exceeds the 4 MiB trial limit.');
  }
  checkedHistory(JSON.parse(serialized).history);
  return serialized;
}

function readCopy(text) {
  try {
    const file = JSON.parse(text);
    keys(file, ['format', 'history']);
    check(file.format === format);
    return checkedHistory(file.history);
  }
  catch (error) {
    if (error.message.startsWith('copies:')) {
      throw error;
    }
    check(false);
  }
}

function preserveNames(local, incoming) {
  const names = new Set([local.revision, ...(local.names ?? []),
    incoming.revision, ...(incoming.names ?? [])].filter(Boolean));
  if (names.size) {
    const [first, ...others] = names;
    if (!local.revision && incoming.markedBy) {
      local.markedBy = incoming.markedBy;
    }
    local.revision = first;
    if (others.length) {
      local.names = others;
    }
  }
}

export function receive(timeline, text) {
  const incoming = readCopy(text);
  const local = structuredClone(timeline.data);
  if (local.notebook !== incoming.data.notebook) {
    const pristine = local.entries.length === 1 && !local.entries[0].revision &&
      !local.entries[0].alternative &&
      local.current === 1 && sameValue(timeline.stateAt(), partsOf(example()));
    if (!pristine) {
      throw new Error('copies: Different notebook. Open it in a fresh browser ' +
        'profile to keep this notebook intact.');
    }
    return { open: true, timeline: incoming, added: incoming.data.entries.length };
  }

  // Local numbers are labels. Only the durable identities travel between
  // copies. Translate every edge, including citations and selective undo.
  const byId = new Map(local.entries.map(entry => [entry.uid, entry]));
  const numbers = new Map([[null, null]]);
  const localNames = alternativeOwners(local.entries);
  const incomingNames = alternativeOwners(incoming.data.entries);
  const continued = new Set(local.entries.filter(step =>
    step.continuesAlternative).map(step => step.parent));
  let added = 0;
  for (const entry of incoming.data.entries) {
    const copy = { ...entry };
    for (const link of links) {
      if (Object.hasOwn(entry, link)) {
        copy[link] = numbers.get(entry[link]);
      }
    }
    const known = byId.get(entry.uid);
    if (known) {
      check(known.author === entry.author);
      // A snapshot can skip private steps and a compacted root has
      // lost its links. Both still have to prove the complete state.
      if (known.parent === null || copy.parent === null || known.snapshot || copy.snapshot) {
        check(sameValue(timeline.stateAt(known.id), incoming.stateAt(entry.id)));
      }
      else {
        check(links.every(link => known[link] === copy[link]) &&
          known.part === copy.part && sameValue(known.value, copy.value) &&
          sameValue(known.document, copy.document));
      }
      preserveNames(known, copy);
    }
    else {
      copy.id = local.entries.at(-1).id + 1;
      local.entries.push(copy);
      added++;
    }
    const step = known ?? copy;
    numbers.set(entry.id, step.id);
    const name = incomingNames.get(entry.id)?.alternative;
    // Keep local wording on a step we already named. A known step
    // without details may have arrived in an earlier, unnamed snapshot.
    if (!name || localNames.has(step.id)) {
      continue;
    }
    const prior = localNames.get(step.parent);
    if (entry.continuesAlternative && step.parent === copy.parent &&
        !continued.has(step.parent) && sameValue(name, prior?.alternative)) {
      step.continuesAlternative = true;
      continued.add(step.parent);
      localNames.set(step.id, prior);
    }
    else {
      // A compacted root or an independent continuation needs to
      // carry its own wording when the histories meet.
      step.alternative = name;
      delete step.continuesAlternative;
      localNames.set(step.id, step);
    }
  }
  return { timeline: documentHistory(local, validPart, timeline.writer), added,
    reference: numbers.get(incoming.data.current) };
}
