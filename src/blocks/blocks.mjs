import { invoice } from './placement.mjs';
import { bySubject } from './subjects.mjs';
import { readActions, writeActions } from './command.mjs';
import { canUseTemplate, checkFormats, offeredFormats } from '../pages/formats.mjs';
import { validLayout } from '../pages/styles.mjs';
import { readLayout, writeLayout } from '../pages/storage.mjs';
import { readRetained, writeRetained } from '../calculation/storage.mjs';
import { referenceText } from '../calculation/values.mjs';
import { sameValue } from '../history/edits.mjs';
import { definitions } from '../calculation/catalogue.mjs';
import {
  StateGraph, named, literal, xsd
} from '@muze-labs/solid-app-data/state-rdf.mjs';
import { types, provider } from './block-types.mjs';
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
  if (draft) {
    return [block('title'), block('markdown', draft)];
  }
  return basicTemplate();
}

// The built-in template needs no network and creates fresh block IDs.
function basicTemplate() {
  return [block('title'), block('prose')];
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
export function writeBlocks(destination, subject, blocks, recovery = false) {
  // Each snapshot owns one set of rows per table. Other placements
  // link to that snapshot's source, never to a prior revision.
  const tables = new Map();
  for (const [position, { id, kind, value }] of blocks.entries()) {
    const item = named('urn:uuid:' + crypto.randomUUID());
    const type = types.get(kind);
    // Only the new occurrence and its owned subjects are written here.
    // Keep StateGraph's checks local to this block, even on a long history.
    const graph = new StateGraph();
    graph.add(subject, cn + 'block', item);
    graph.set(item, cn + 'position', literal(position, xsd + 'integer'));
    graph.set(item, cn + 'identity', named(id));
    graph.set(item, cn + 'kind', named(type ? cn + kind : value.type));
    if (type) {
      const definition = blocks[position].definition ?? id;
      if (kind === 'table' && tables.has(definition)) {
        const source = tables.get(definition);
        if (!sameValue(source.value, value)) {
          throw new Error('blocks: Conflicting views of a table.');
        }
        graph.set(item, cn + 'tableSource', source.item);
      }
      else {
        type.write(graph, item, value);
        if (kind === 'table') {
          tables.set(definition, { item, value });
        }
      }
      if (kind === 'design' && blocks[position].templateName) {
        graph.set(item, cn + 'templateName', literal(blocks[position].templateName));
      }
      if (kind === 'calculation' && blocks[position].view === 'table') {
        graph.set(item, cn + 'view', literal('table'));
      }
      if (kind === 'title' && blocks[position].actions) {
        writeActions(graph, item, blocks[position].actions);
      }
      writeLayout(graph, item, blocks[position]);
      if (blocks[position].definition) {
        graph.set(item, cn + 'definition', named(blocks[position].definition));
      }
      if (blocks[position].retained) {
        writeRetained(graph, item, blocks[position].retained);
      }
    }
    else if (!recovery) {
      preserveUnknown(destination, subject, item, id, value.type);
    }
    for (const quad of graph.quads) {
      destination.quads.push(quad);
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
  const sources = new Map();
  const views = new Map();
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
    const source = kind === 'table' && graph.one(item, cn + 'tableSource', 'iri');
    const block = { id, kind };
    if (source) {
      if (['name', 'row', 'column', 'caption', 'automaticName'].some(key =>
          graph.values(item, cn + key).length)) {
        throw new Error('blocks: Table view also contains source data.');
      }
      views.set(block, source.id);
    }
    else {
      block.value = types.get(kind)?.read(graph, item) ??
        { type, text: 'Unavailable block · ' + type };
      if (kind === 'design') {
        const label = graph.one(item, cn + 'templateName', 'string')?.value;
        if (label) {
          block.templateName = label;
        }
      }
      if (kind === 'table') {
        sources.set(item.id, block);
      }
    }
    blocks[position] = block;
    readLayout(graph, item, blocks[position]);
    if (kind === 'calculation') {
      const view = graph.one(item, cn + 'view', 'string')?.value;
      if (view !== undefined) {
        if (view !== 'table') {
          throw new Error('blocks: Unsupported result view.');
        }
        blocks[position].view = view;
      }
    }
    if (kind === 'calculation' || kind === 'table') {
      const definition = graph.one(item, cn + 'definition', 'iri')?.id;
      if (definition) {
        if (!definition.startsWith('urn:uuid:') || !validId(definition.slice(9))) {
          throw new Error('blocks: Invalid definition identity.');
        }
        blocks[position].definition = definition;
      }
    }
    if (kind === 'title') {
      const actions = readActions(graph, item);
      if (actions.length) {
        blocks[position].actions = actions;
      }
      const retained = readRetained(graph, item);
      if (retained.length) {
        blocks[position].retained = retained;
      }
    }
  }
  for (const [view, target] of views) {
    const source = sources.get(target);
    if (!source || (source.definition ?? source.id) !== (view.definition ?? view.id)) {
      throw new Error('blocks: Missing or mismatched table source.');
    }
    view.value = source.value;
  }
  if (!blocks.length) {
    throw new Error('blocks: Missing title.');
  }
  if (blocks[0]?.formats) {
    checkFormats(blocks[0].formats, blocks);
  }
  if (!singleChange && !validLayout(blocks)) {
    throw new Error('blocks: Invalid heading level or missing style.');
  }
  // Reject conflicting definitions before editing or executing any of them.
  definitions(blocks);
  return blocks;
}

export const blockFormat = {
  fromTemplate(blocks, target, at, links, choice) {
    if (choice === 'invoice') {
      return invoice(blocks, target, at);
    }
    if (!canUseTemplate(blocks)) {
      throw new Error('blocks: This revision offers no designs or styles.');
    }
    const formats = offeredFormats(blocks[0]);
    if (!formats.length) {
      // Only the stylesheet travels. The author chooses their own pages.
      const styles = block('design');
      styles.value.css = '@import "' + target + '";';
      return { blocks: [block('title', 'Untitled notebook'), styles, block('prose')],
        links: [{ target, at }] };
    }
    const title = { ...blocks[0], formats, templateTarget: target, templateRevision: at };
    if (target === provider.target && at === provider.at) {
      title.componentTarget = target;
      title.componentRevision = at;
    }
    delete title.localFormats;
    if (!formats.includes(title.stylesheet)) {
      title.stylesheet = formats[0];
    }
    const end = blocks.findIndex(item => item.id === title.invoiceStart);
    delete title.invoiceStart;
    delete title.signatureBlock;
    delete title.sourceFiles;
    const body = blocks.slice(1, end > 0 ? end : undefined);
    return { blocks: [title, ...body], links };
  },
  reader(source) {
    const graph = bySubject(new StateGraph(source));
    return id => readBlocks(graph, named(id));
  },
  write(source, id, blocks) {
    const graph = new StateGraph(source);
    writeBlocks(graph, named(id), blocks);
    return graph.write();
  }
};
