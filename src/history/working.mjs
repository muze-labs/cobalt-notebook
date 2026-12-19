import { editHistory, editSession, sameValue } from './edits.mjs';
import { readBlocks, writeBlocks } from '../blocks/blocks.mjs';
import { StateGraph, named, literal, xsd }
  from '@muze-labs/solid-app-data/state-rdf.mjs';

const local = 'urn:muze:cobalt:device:';
const number = value => literal(value, xsd + 'integer');

export function snapshot(items) {
  const values = { order: [] };
  for (const item of items) {
    values.order.push(item.id);
    values[item.id] = item;
  }
  return structuredClone(values);
}

export function blocksAt(timeline, id) {
  const state = timeline.stateAt(id);
  return state.order.map(key => state[key]);
}

export function workingHistory(items, revision) {
  const timeline = editSession(snapshot(items));
  if (revision) {
    timeline.current().revision = revision;
  }
  return timeline;
}

// Only the device graph owns these subjects. A text change stores one
// block, while a structural operation stores its new order and contents.
const serialized = new WeakMap();

// A typing group replaces its value. Reuse the native Turtle of unchanged
// steps so a keystroke does not re-encode every earlier block and mark.
export function historyTurtle(copy, timeline) {
  if (!timeline) {
    return '';
  }
  const { current, entries, redo } = timeline.data;
  const header = new StateGraph();
  header.set(copy, local + 'current', number(current));
  const parts = [header.write()];
  for (const step of entries) {
    const index = redo.indexOf(step.id);
    const previous = serialized.get(step);
    if (previous?.copy === copy.id && previous.index === index &&
        previous.value === step.value && previous.document === step.document &&
        previous.revision === step.revision) {
      parts.push(previous.text);
      continue;
    }
    const node = named(copy.id + '/edit/' + step.id);
    const record = new StateGraph();
    record.add(copy, local + 'step', node);
    record.set(node, local + 'position', number(step.id));
    if (step.parent) {
      record.set(node, local + 'previous', number(step.parent));
    }
    if (index >= 0) {
      record.set(node, local + 'redo', number(index));
    }
    if (step.revision) {
      record.set(node, local + 'marked', named(step.revision));
    }
    if (step.localFork) {
      record.set(node, local + 'fork', literal('true', xsd + 'boolean'));
    }
    if (step.mergedFrom) {
      record.set(node, local + 'mergedFrom', named(step.mergedFrom));
    }
    if (step.part) {
      record.set(node, local + 'changedBlock', named(step.part));
      writeBlocks(record, node, [step.value], true);
    }
    else {
      const blocks = step.document.order.map(key => step.document[key]);
      writeBlocks(record, node, blocks, true);
      for (const key of ['before', 'after']) {
        if (step.caret?.[key]) {
          record.set(node, local + key, named(step.caret[key]));
        }
      }
    }
    for (const id of new Set(record.quads.map(quad => quad.subject.id))) {
      if (id !== copy.id) {
        record.add(copy, local + 'owns', named(id));
      }
    }
    const text = record.write();
    serialized.set(step, { copy: copy.id, index, value: step.value,
      document: step.document, revision: step.revision, text });
    parts.push(text);
  }
  return parts.join('\n');
}

// StateGraph validates each field. Restrict its scans to the subject
// being read, since the history contains many independent block values.
function bySubject(source) {
  const subjects = new Map();
  for (const quad of source.quads) {
    const id = quad.subject.id;
    if (!subjects.has(id)) {
      subjects.set(id, new StateGraph());
    }
    subjects.get(id).quads.push(quad);
  }
  const empty = new StateGraph();
  return {
    one(subject, ...args) {
      const record = subjects.get(subject.id) ?? empty;
      return record.one(subject, ...args);
    },
    values(subject, predicate) {
      const record = subjects.get(subject.id) ?? empty;
      return record.values(subject, predicate);
    }
  };
}

export function readHistory(source, copy, draft) {
  const graph = bySubject(source);
  const integer = (node, key) =>
    Number(graph.one(node, local + key, 'integer')?.value);
  const reference = (node, key) => graph.one(node, local + key, 'iri')?.id;
  const current = integer(copy, 'current');
  if (Number.isNaN(current)) {
    return null;
  }
  const redo = [];
  const entries = graph.values(copy, local + 'step').map(node => {
    const id = integer(node, 'position');
    const parent = integer(node, 'previous') || null;
    const revision = reference(node, 'marked');
    const localFork = graph.one(node, local + 'fork', 'boolean')?.value === 'true';
    const index = integer(node, 'redo');
    if (Number.isSafeInteger(index) && index >= 0) {
      redo[index] = id;
    }
    const part = reference(node, 'changedBlock');
    const items = readBlocks(graph, node, { singleChange: Boolean(part) });
    if (part) {
      if (items.length !== 1 || items[0].id !== part || !parent) {
        throw new Error('working: Invalid change.');
      }
      return { id, parent, revision, localFork, part, value: items[0] };
    }
    const caret = { before: reference(node, 'before'), after: reference(node, 'after') };
    const mergedFrom = reference(node, 'mergedFrom');
    return { id, parent, revision, localFork, caret, mergedFrom,
      document: snapshot(items) };
  }).sort((a, b) => a.id - b.id);
  const byId = new Map();
  for (const step of entries) {
    if (step.id !== byId.size + 1 ||
        (step.id === 1 ? step.parent !== null : !byId.has(step.parent))) {
      throw new Error('working: Invalid history order.');
    }
    byId.set(step.id, step);
  }
  let previous = current;
  for (const id of redo.toReversed()) {
    if (byId.get(id)?.parent !== previous) {
      throw new Error('working: Invalid redo path.');
    }
    previous = id;
  }
  const timeline = editHistory({ entries, current, redo }, byId);
  if (!sameValue(blocksAt(timeline), draft)) {
    throw new Error('working: History does not match this draft.');
  }
  return timeline;
}
