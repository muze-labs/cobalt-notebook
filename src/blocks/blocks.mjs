import { validLayout } from '../pages/styles.mjs';
import { readLayout, writeLayout } from '../pages/storage.mjs';
import { readRetained, writeRetained } from '../calculation/storage.mjs';
import { referenceText } from '../calculation/values.mjs';
import { definitions } from '../calculation/catalogue.mjs';
import {
  StateGraph, named, literal, xsd
} from '@muze-labs/solid-app-data/state-rdf.mjs';
import { types } from './block-types.mjs';
import { validId } from '../notebook/identity.mjs';

const cn = 'urn:muze:cobalt:trial:';

export function block(kind, text = '') {
  const value = types.get(kind).create(text);
  return { id: 'urn:uuid:' + crypto.randomUUID(), kind, value };
}

export function asBlocks(draft) {
  if (Array.isArray(draft)) {
    return draft;
  }
  return [block('title'), draft ? block('markdown', draft) : block('prose')];
}

export function plainText(draft) {
  if (typeof draft === 'string') {
    return draft;
  }
  const names = new Map(definitions(draft).map(item => [item.id, item.value.name]));
  return draft.map(item => referenceText(item.value, names)).join('\n');
}

// The block ID survives ordinary edits. Each revision owns separate values
// so an annotation added today cannot alter yesterday's paragraph.
export function writeBlocks(graph, subject, blocks, recovery = false) {
  for (const [position, { id, kind, value }] of blocks.entries()) {
    const item = named('urn:uuid:' + crypto.randomUUID());
    const type = types.get(kind);
    graph.add(subject, cn + 'block', item);
    graph.set(item, cn + 'position', literal(position, xsd + 'integer'));
    graph.set(item, cn + 'identity', named(id));
    graph.set(item, cn + 'kind', named(type ? cn + kind : value.type));
    if (type) {
      type.write(graph, item, value);
      writeLayout(graph, item, blocks[position]);
      if (blocks[position].definition) {
        graph.set(item, cn + 'definition', named(blocks[position].definition));
      }
      if (blocks[position].retained) {
        writeRetained(graph, item, blocks[position].retained);
      }
    }
    else if (!recovery) {
      preserveUnknown(graph, subject, item, id, value.type);
    }
  }
}

// The parent remains in the same graph. Copy the unknown occurrence's
// statements onto the new occurrence, sharing its original linked data.
// A working copy only needs identity and type to find it again.
function preserveUnknown(graph, subject, item, id, type) {
  const parent = graph.one(subject, cn + 'parent', 'iri');
  const original = parent && graph.values(parent, cn + 'block').find(candidate =>
    graph.one(candidate, cn + 'identity', 'iri', true).id === id &&
    graph.one(candidate, cn + 'kind', 'iri', true).id === type);
  if (!original) {
    throw new Error('blocks: Cannot copy an unknown block outside its notebook.');
  }
  for (const quad of graph.quads.slice()) {
    if (quad.subject.termType === 'NamedNode' && quad.subject.id === original.id &&
        ![cn + 'position', cn + 'identity', cn + 'kind'].includes(quad.predicate.id)) {
      graph.add(item, quad.predicate.id, quad.object);
    }
  }
}

export function readBlocks(graph, subject, { singleChange = false } = {}) {
  const items = graph.values(subject, cn + 'block');
  const blocks = new Array(items.length);
  const seen = new Set();
  for (const item of items) {
    const position = Number(graph.one(item, cn + 'position', 'integer', true).value);
    const id = graph.one(item, cn + 'identity', 'iri', true).id;
    const type = graph.one(item, cn + 'kind', 'iri', true).id;
    const name = type.startsWith(cn) ? type.slice(cn.length) : null;
    const kind = types.has(name) ? name : 'unavailable';
    if (item.termType !== 'NamedNode' || !Number.isSafeInteger(position) ||
        position < 0 || position >= items.length || blocks[position] ||
        !id.startsWith('urn:uuid:') || !validId(id.slice(9)) || seen.has(id) ||
        (!singleChange && (position === 0) !== (kind === 'title'))) {
      throw new Error('blocks: Invalid block identity, type or order.');
    }
    seen.add(id);
    const value = types.get(kind)?.read(graph, item) ??
      { type, text: 'Unavailable block · ' + type };
    blocks[position] = { id, kind, value };
    readLayout(graph, item, blocks[position]);
    if (kind === 'calculation') {
      const definition = graph.one(item, cn + 'definition', 'iri')?.id;
      if (definition) {
        if (!definition.startsWith('urn:uuid:') || !validId(definition.slice(9))) {
          throw new Error('blocks: Invalid calculation identity.');
        }
        blocks[position].definition = definition;
      }
    }
    if (kind === 'title') {
      const retained = readRetained(graph, item);
      if (retained.length) {
        blocks[position].retained = retained;
      }
    }
  }
  if (!blocks.length) {
    throw new Error('blocks: Missing title.');
  }
  if (!singleChange && !validLayout(blocks)) {
    throw new Error('blocks: Invalid heading level or missing style.');
  }
  // Reject conflicting definitions before editing or executing any of them.
  definitions(blocks);
  return blocks;
}

export const blockFormat = {
  reader(source) {
    const graph = new StateGraph(source);
    return id => readBlocks(graph, named(id));
  },
  write(source, id, blocks) {
    const graph = new StateGraph(source);
    writeBlocks(graph, named(id), blocks);
    return graph.write();
  }
};
