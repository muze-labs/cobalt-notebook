import { layoutFields } from '../pages/storage.mjs';
import { calculationFields, importFields } from '../calculation/storage.mjs';
import { StateGraph, named, literal, rdf }
  from '@muze-labs/solid-app-data/state-rdf.mjs';
import { cobalt } from '@muze-labs/solid-app-data/cobalt-fragment.mjs';

const cn = 'urn:muze:cobalt:trial:';

// Replace only the explicitly marked, unreferenced working leaf. Never
// recycle an immutable revision ID or follow a reference to another graph.
// If another tool has extended a temporary node, stop instead of losing it.
export function withoutWorking(source, book) {
  const graph = new StateGraph(source);
  const root = named(book.id);
  const head = named(book.working);
  const owned = new Map();

  function own(node, predicates) {
    if (node.termType !== 'NamedNode' || owned.has(node.id) ||
        node.id === root.id || node.id === rdf + 'nil') {
      throw new Error('checkpoint: Shared or invalid draft data.');
    }
    owned.set(node.id, new Set(predicates));
  }

  function annotations(item) {
    const type = graph.one(item, rdf + 'type', 'iri');
    if (type && type.id !== cobalt + 'Fragment') {
      throw new Error('checkpoint: Unfamiliar draft block.');
    }
    let list = graph.one(item, cobalt + 'annotations', 'iri');
    while (list && list.id !== rdf + 'nil') {
      own(list, [rdf + 'first', rdf + 'rest']);
      const mark = graph.one(list, rdf + 'first', 'iri', true);
      own(mark, [cobalt + 'start', cobalt + 'end', cobalt + 'tag', cobalt + 'order']);
      list = graph.one(list, rdf + 'rest', 'iri', true);
    }
  }

  function ownText(fragment) {
    own(fragment, [rdf + 'type', rdf + 'value', cobalt + 'annotations']);
    annotations(fragment);
  }

  function ruleFields(item) {
    const keys = [...calculationFields];
    const fn = graph.one(item, cn + 'role', 'string')?.value === 'function';
    for (const key of fn ? ['columnLabel'] : ['columnLabel', 'caption']) {
      const fragment = graph.one(item, cn + key, 'iri');
      if (fragment) {
        ownText(fragment);
        keys.push(key);
      }
    }
    return keys;
  }

  function tableFields(item) {
    const caption = graph.one(item, cn + 'caption', 'iri');
    if (caption) {
      ownText(caption);
    }
    const shared = [cn + 'position', cn + 'identity'];
    const cells = graph.values(item, cn + 'column').map(column => {
      own(column, [...shared, cn + 'key', cn + 'cellType', cn + 'heading', cn + 'choicesFrom']);
      const heading = graph.one(column, cn + 'heading', 'iri');
      if (heading) {
        ownText(heading);
      }
      return graph.one(column, cn + 'identity', 'iri', true).id;
    });
    for (const row of graph.values(item, cn + 'row')) {
      own(row, [...shared, cn + 'rowName', ...cells]);
      for (const column of cells) {
        const cell = graph.values(row, column)[0];
        if (cell?.termType === 'NamedNode') {
          ownText(cell);
        }
      }
    }
    return [cn + 'name', cn + 'caption', cn + 'automaticName', cn + 'column', cn + 'row'];
  }

  own(head, [cn + 'sequence', cn + 'block', cn + 'parent', cn + 'link',
    cn + 'markdown', 'http://purl.org/dc/terms/creator']);
  for (const item of graph.values(head, cn + 'block')) {
    const kind = graph.one(item, cn + 'kind', 'iri', true).id;
    const fields = [cn + 'kind', cn + 'position', cn + 'identity',
      rdf + 'type', rdf + 'value', cobalt + 'annotations'];
    const layout = kind.startsWith(cn) && layoutFields[kind.slice(cn.length)];
    if (layout) {
      fields.push(...Object.keys(layout).map(key => cn + key));
    }
    if (kind === cn + 'title') {
      fields.push(cn + 'retained', cn + 'pageDesign', cn + 'localFormat',
        cn + 'sourceFile');
      for (const file of graph.values(item, cn + 'sourceFile')) {
        own(file, [cn + 'filename', cn + 'sourceText']);
      }
      for (const key of ['headerCell', 'footerCell']) {
        fields.push(cn + key);
        for (const cell of graph.values(item, cn + key)) {
          const content = graph.one(cell, cn + 'content', 'iri');
          if (content) {
            ownText(content);
          }
          own(cell, ['position', 'weight', 'alignment', 'text', 'content', 'pageFields']
            .map(name => cn + name));
        }
      }
      for (const node of graph.values(item, cn + 'retained')) {
        const type = graph.one(node, cn + 'kind', 'iri', true).id;
        if (type === cn + 'table') {
          own(node, [cn + 'position', cn + 'identity', cn + 'kind', ...tableFields(node)]);
          continue;
        }
        const keys = type === cn + 'number' ? ['name']
          : type === cn + 'reference' ? ['name', 'origin']
          : type === cn + 'import' ? importFields : ruleFields(node);
        const hasText = type === cn + 'number' || type === cn + 'calculation';
        own(node, [cn + 'position', cn + 'identity', cn + 'kind',
          ...(hasText ? [rdf + 'value'] : []), ...keys.map(key => cn + key)]);
      }
    }
    if (kind === cn + 'design') {
      fields.push(cn + 'componentField');
      for (const field of graph.values(item, cn + 'componentField')) {
        own(field, [cn + 'fieldDefinition', rdf + 'value']);
      }
      fields.push(cn + 'css', cn + 'templateName', cn + 'sampleSource');
      let cell = graph.one(item, cn + 'sampleSource', 'node');
      while (cell && cell.id !== rdf + 'nil') {
        own(cell, [rdf + 'first', rdf + 'rest']);
        cell = graph.one(cell, rdf + 'rest', 'node', true);
      }
    }
    if (kind === cn + 'calculation') {
      fields.push(cn + 'view', cn + 'definition', ...ruleFields(item).map(key => cn + key));
    }
    if (kind === cn + 'table') {
      fields.push(cn + 'definition', cn + 'tableSource', ...tableFields(item));
    }
    if (kind === cn + 'prose' || kind === cn + 'heading') {
      fields.push(cn + 'annotation');
      for (const mark of graph.values(item, cn + 'annotation')) {
        const properties = graph.values(mark, cn + 'result').length
          ? ['offset', 'result', 'instance']
          : graph.values(mark, cn + 'identity').length
            ? ['offset', 'identity', 'name', 'instance'] : ['start', 'end', 'tag'];
        own(mark, [cn + 'position', cn + 'order', ...properties.map(key => cn + key),
          ...(properties.includes('identity') ? [rdf + 'value'] : [])]);
      }
    }
    own(item, fields);
    annotations(item);
  }

  graph.quads = graph.quads.filter(({ subject, predicate, object }) => {
    const fields = owned.get(subject.id);
    if (fields) {
      if (!fields.has(predicate.id)) {
        throw new Error('checkpoint: Draft has additional data. Keep it first.');
      }
      return false;
    }
    if (object.termType !== 'NamedNode' || !owned.has(object.id)) {
      return true;
    }
    if (subject.id === root.id && object.id === head.id &&
        [cn + 'working', cn + 'current', cn + 'revision'].includes(predicate.id)) {
      return false;
    }
    throw new Error('checkpoint: Another resource references this draft.');
  });
  return graph.write();
}

export function retainWorking(source, book, description) {
  const graph = new StateGraph(source);
  if (description) {
    graph.set(named(book.working), cn + 'description', literal(description));
  }
  graph.set(named(book.id), cn + 'working', undefined);
  return graph.write();
}
