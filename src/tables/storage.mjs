import { componentEditors } from '../blocks/component-editors.mjs';
import { literal, named, rdf, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { validId } from '../notebook/identity.mjs';
import { validName } from '../calculation/plan.mjs';
import { cobalt, readFragment, writeFragment }
  from '@muze-labs/solid-app-data/cobalt-fragment.mjs';
import { columnHeading, columnLetter, identity, setMarks, tableValue } from './data.mjs';

const cn = 'urn:muze:cobalt:trial:';
const datatype = type => type === 'number' ? 'double'
  : type === 'boolean' ? 'boolean' : 'string';

function check(ok) {
  if (!ok) {
    throw new Error('tables: Invalid table structure or cell value.');
  }
}

function append(graph, parent, relation, position, id) {
  const node = named(identity());
  graph.add(parent, cn + relation, node);
  graph.set(node, cn + 'position', literal(position, xsd + 'integer'));
  graph.set(node, cn + 'identity', named(id));
  return node;
}

export function writeText(graph, subject, predicate, value) {
  const fragment = named(identity());
  graph.set(subject, predicate, fragment);
  writeFragment(graph, fragment.id, value);
}

export function readText(graph, fragment) {
  check(graph.one(fragment, rdf + 'type', 'iri', true).id === cobalt + 'Fragment');
  graph.one(fragment, rdf + 'value', 'string', true);
  return readFragment(graph, fragment.id);
}

function write(graph, item, { name, columns, rows, automaticName, caption }) {
  writeText(graph, item, cn + 'caption', caption);
  if (automaticName) {
    graph.set(item, cn + 'automaticName', literal('true', xsd + 'boolean'));
  }
  graph.set(item, cn + 'name', literal(name));
  for (const [i, column] of columns.entries()) {
    const node = append(graph, item, 'column', i, column.id);
    graph.set(node, cn + 'key', literal(column.key));
    writeText(graph, node, cn + 'heading', columnHeading(column));
    graph.set(node, cn + 'cellType', literal(column.type));
    if (column.choicesFrom) {
      graph.set(node, cn + 'choicesFrom', named(column.choicesFrom));
    }
  }
  for (const [i, row] of rows.entries()) {
    const node = append(graph, item, 'row', i, row.id);
    if (row.name) {
      graph.set(node, cn + 'rowName', literal(row.name));
    }
    for (const [j, value] of row.cells.entries()) {
      if (value !== null) {
        const column = columns[j];
        if (column.type === 'text') {
          const annotations = row.marks?.[column.id] ?? [];
          writeText(graph, node, column.id, { text: value, annotations });
        }
        else {
          graph.set(node, column.id, literal(value, xsd + datatype(column.type)));
        }
      }
    }
  }
}

function read(graph, item) {
  const name = graph.one(item, cn + 'name', 'string', true).value;
  check(validName(name));
  const seen = new Set();
  function ordered(relation, project) {
    const nodes = graph.values(item, cn + relation);
    const entries = new Array(nodes.length);
    for (const node of nodes) {
      const id = graph.one(node, cn + 'identity', 'iri', true).id;
      const i = Number(graph.one(node, cn + 'position', 'integer', true).value);
      check(node.termType === 'NamedNode' && id.startsWith('urn:uuid:') &&
        validId(id.slice(9)) && !seen.has(id) && Number.isSafeInteger(i) &&
        i >= 0 && i < nodes.length && !entries[i]);
      seen.add(id);
      entries[i] = { id, ...project(node, i) };
    }
    return entries;
  }
  const keys = new Set();
  const columns = ordered('column', (node, index) => {
    const key = graph.one(node, cn + 'key', 'string', true).value;
    const type = graph.one(node, cn + 'cellType', 'string', true).value;
    check(key.trim() && !keys.has(key) && ['number', 'text', 'boolean'].includes(type));
    keys.add(key);
    const column = { key, type };
    const source = graph.one(node, cn + 'choicesFrom', 'iri');
    if (source) {
      check(type === 'text' && (source.id === componentEditors.id ||
        (source.id.startsWith('urn:uuid:') && validId(source.id.slice(9)))));
      column.choicesFrom = source.id;
    }
    const fragment = graph.one(node, cn + 'heading', 'iri');
    // Earlier drafts only stored a key. Infer their default letters by position.
    if (!fragment) {
      if (key === columnLetter(index)) {
        column.automatic = true;
      }
      return column;
    }
    const heading = readText(graph, fragment);
    if (!heading.text) {
      column.automatic = true;
    }
    else {
      check(heading.text === key);
      if (heading.annotations.length) {
        column.marks = heading.annotations;
      }
    }
    return column;
  });
  const names = new Set([name]);
  function rowName(node) {
    const alias = graph.one(node, cn + 'rowName', 'string')?.value;
    if (alias === undefined) {
      return {};
    }
    check(validName(alias) && !names.has(alias));
    names.add(alias);
    return { name: alias };
  }
  const rows = ordered('row', node => {
    const row = rowName(node);
    row.cells = columns.map(({ id, type }) => {
      if (type === 'text') {
        // Earlier trial revisions used plain strings, even for empty cells.
        // Read them in place so opening history never requires a rewrite.
        if (graph.values(node, id)[0]?.termType === 'Literal') {
          return graph.one(node, id, 'string', true).value;
        }
        const fragment = graph.one(node, id, 'iri', true);
        const value = readText(graph, fragment);
        setMarks(row, id, value.annotations);
        return value.text;
      }
      const term = graph.one(node, id, datatype(type));
      if (!term) {
        return null;
      }
      if (type === 'number') {
        check(term.value.trim() && Number.isFinite(Number(term.value)));
        return Number(term.value);
      }
      check(['true', 'false', '1', '0'].includes(term.value));
      return ['true', '1'].includes(term.value);
    });
    return row;
  });
  const automatic = graph.one(item, cn + 'automaticName', 'boolean')?.value;
  check(automatic === undefined || ['true', 'false', '1', '0'].includes(automatic));
  const auto = automatic === 'true' || automatic === '1';
  const fragment = graph.one(item, cn + 'caption', 'iri');
  // Previously the explicit calculation name doubled as the printed caption.
  const caption = fragment ? readText(graph, fragment)
    : { text: auto ? '' : name, annotations: [] };
  return tableValue(name, columns, rows, auto, caption);
}

export const table = {
  load: () => import('./editor.mjs'), create: tableValue, read, write
};
