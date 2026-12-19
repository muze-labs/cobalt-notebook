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
      fields.push(cn + 'retained');
      for (const node of graph.values(item, cn + 'retained')) {
        const type = graph.one(node, cn + 'kind', 'iri', true).id;
        const keys = type === cn + 'number' ? ['name']
          : type === cn + 'reference' ? ['name', 'origin']
          : type === cn + 'import' ? importFields : calculationFields;
        const hasText = type === cn + 'number' || type === cn + 'calculation';
        own(node, [cn + 'position', cn + 'identity', cn + 'kind',
          ...(hasText ? [rdf + 'value'] : []), ...keys.map(key => cn + key)]);
      }
    }
    if (kind === cn + 'calculation') {
      fields.push(cn + 'definition', ...calculationFields.map(key => cn + key));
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
