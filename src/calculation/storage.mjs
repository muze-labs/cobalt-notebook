import { isPageValue } from '../pages/counters.mjs';
import { table, readText, writeText } from '../tables/storage.mjs';
import {
  named, literal, rdf, xsd
} from '@muze-labs/solid-app-data/state-rdf.mjs';
import {
  readFragment, writeFragment, validateFragment
} from '@muze-labs/solid-app-data/cobalt-fragment.mjs';
import { validId } from '../notebook/identity.mjs';
import { binding, valueTag, resultBinding, resultTag, resultMarker } from './values.mjs';
import { validName, inputKinds } from './plan.mjs';

const cn = 'urn:muze:cobalt:trial:';
const integer = n => literal(n, xsd + 'integer');
// Keep the stored object replacement character independent of the editor.
const marker = '\uFFFC';

function check(ok) {
  if (!ok) {
    throw new Error('calculation: Invalid named value or calculation data.');
  }
}

function identity(id) {
  check(id?.startsWith('urn:uuid:') && validId(id.slice(9)));
  return id;
}

export function validateProse(value) {
  // Retain the host's checks for ranges, links and formatting, including
  // on clipboard input. Never trust a supplied HTML attribute.
  const tags = [];
  const annotations = value.annotations.map(mark => {
    const result = resultBinding(mark.tag);
    tags.push(result ? resultTag(result.id, result.instance) : mark.tag);
    if (result) {
      check(value.text.slice(...mark.range) === resultMarker);
      return { ...mark, tag: '<u>' };
    }
    const field = binding(mark.tag);
    if (!field) {
      return mark;
    }
    check(validId(field.id) && (!field.instance || validId(field.instance)));
    return { ...mark, tag: '<u>' };
  });
  const clean = validateFragment({ text: value.text, annotations });
  clean.annotations.forEach((mark, i) => {
    mark.tag = tags[i];
  });
  return clean;
}

// Offsets on a binding address one character of the stored string.
// Formatting offsets address the expanded text so even partial emphasis
// inside a number can round-trip without changing the host's grammar.
export function writeProse(graph, item, value) {
  const { text, annotations } = validateProse(value);
  const fields = annotations.filter(a => binding(a.tag) || resultBinding(a.tag));
  if (!fields.length) {
    writeFragment(graph, item.id, value);
    return;
  }
  let stored = '';
  let offset = 0;
  const positions = new Map();
  for (const mark of fields.sort((a, b) => a.range[0] - b.range[0])) {
    const [start, end] = mark.range;
    check(start >= offset);
    stored += text.slice(offset, start);
    positions.set(mark, stored.length);
    stored += marker;
    offset = end;
  }
  graph.set(item, rdf + 'value', literal(stored + text.slice(offset)));
  for (const [index, mark] of annotations.entries()) {
    const node = named('urn:uuid:' + crypto.randomUUID());
    const field = binding(mark.tag);
    graph.add(item, cn + 'annotation', node);
    graph.set(node, cn + 'position', integer(index));
    graph.set(node, cn + 'order', integer(mark.order));
    const result = resultBinding(mark.tag);
    const instance = field?.instance ?? result?.instance;
    if (instance) {
      graph.set(node, cn + 'instance', named('urn:uuid:' + instance));
    }
    if (field || result) {
      graph.set(node, cn + 'offset', integer(positions.get(mark)));
    }
    if (result) {
      const prefix = isPageValue(result.id) ? cn : 'urn:uuid:';
      graph.set(node, cn + 'result', named(prefix + result.id));
    }
    else if (field) {
      graph.set(node, cn + 'identity', named('urn:uuid:' + field.id));
      graph.set(node, cn + 'name', literal(field.name));
      graph.set(node, rdf + 'value', literal(text.slice(...mark.range)));
    }
    else {
      graph.set(node, cn + 'start', integer(mark.range[0]));
      graph.set(node, cn + 'end', integer(mark.range[1]));
      graph.set(node, cn + 'tag', literal(mark.tag));
    }
  }
}

export function readProse(graph, item) {
  const nodes = graph.values(item, cn + 'annotation');
  const fragment = readFragment(graph, item.id);
  if (!nodes.length) {
    return fragment;
  }
  check(!fragment.annotations.length);
  const annotations = new Array(nodes.length);
  const embeds = [];
  for (const node of nodes) {
    const number = key => Number(graph.one(node, cn + key, 'integer', true).value);
    const index = number('position');
    check(Number.isSafeInteger(index) && index >= 0 && index < nodes.length &&
      !annotations[index]);
    const id = graph.one(node, cn + 'identity', 'iri')?.id;
    const order = number('order');
    const result = graph.one(node, cn + 'result', 'iri')?.id;
    const instance = graph.one(node, cn + 'instance', 'iri')?.id;
    const copy = instance && identity(instance).slice(9);
    check(!(id && result));
    if (id || result) {
      const page = result?.startsWith(cn) && result.slice(cn.length);
      const tag = result ? resultTag(isPageValue(page) ? page : identity(result).slice(9), copy)
        : valueTag(identity(id).slice(9), graph.one(node, cn + 'name', 'string', true).value, copy);
      const raw = result ? resultMarker : graph.one(node, rdf + 'value', 'string', true).value;
      annotations[index] = { range: [], tag, order };
      embeds.push({ offset: number('offset'), raw, mark: annotations[index] });
    }
    else {
      const tag = graph.one(node, cn + 'tag', 'string', true).value;
      check(!binding(tag) && !resultBinding(tag) && !instance);
      annotations[index] = { range: [number('start'), number('end')], tag, order };
    }
  }
  let text = '';
  let cursor = 0;
  for (const { offset, raw, mark } of embeds.sort((a, b) => a.offset - b.offset)) {
    check(Number.isSafeInteger(offset) && offset >= cursor &&
      fragment.text[offset] === marker);
    text += fragment.text.slice(cursor, offset);
    mark.range = [text.length, text.length + raw.length];
    text += raw;
    cursor = offset + 1;
  }
  return validateProse({ text: text + fragment.text.slice(cursor), annotations });
}

export const calculationFields = [
  'resultName', 'target', 'input', 'alias', 'at', 'location', 'parameters', 'role'
];
export const importFields = ['alias', 'input', 'target', 'at', 'location',
  'member', 'role'];

export const calculation = {
  load: () => import('./editor.mjs'),
  create: () => ({ text: '', name: '', link: null }),
  write(graph, item, { text, name, link, isFunction, isCommand, columnLabel, caption }) {
    if (isFunction) {
      check(!link);
      graph.set(item, cn + 'role', literal(isCommand ? 'command' : 'function'));
    }
    if (columnLabel) {
      writeText(graph, item, cn + 'columnLabel', columnLabel);
    }
    if (caption && !isFunction) {
      writeText(graph, item, cn + 'caption', caption);
    }
    graph.set(item, rdf + 'value', literal(text));
    graph.set(item, cn + 'resultName', literal(name));
    if (link) {
      graph.set(item, cn + 'input', literal(link.name));
      graph.set(item, cn + 'alias', literal(link.alias));
      graph.set(item, cn + 'target', named(identity(link.target)));
      if (link.at) {
        graph.set(item, cn + 'at', named(identity(link.at)));
      }
      if (link.location) {
        graph.set(item, cn + 'location', named(link.location));
      }
    }
  },
  read(graph, item) {
    const text = graph.one(item, rdf + 'value', 'string', true).value;
    const name = graph.one(item, cn + 'resultName', 'string', true).value;
    const target = graph.one(item, cn + 'target', 'iri')?.id;
    let link = null;
    if (target) {
      const input = graph.one(item, cn + 'input', 'string', true).value;
      const alias = graph.one(item, cn + 'alias', 'string', true).value;
      const at = graph.one(item, cn + 'at', 'iri')?.id || '';
      const location = graph.one(item, cn + 'location', 'iri')?.id || '';
      check(validName(input) && (!alias || validName(alias)) && (!at || identity(at)));
      check(!location || (/^https?:\/\//.test(location) && URL.canParse(location)));
      link = { name: input, alias, target: identity(target), at, location };
    }
    const params = graph.one(item, cn + 'parameters', 'string')?.value;
    const role = graph.one(item, cn + 'role', 'string')?.value;
    if (role !== undefined) {
      check(['function', 'command'].includes(role) && params === undefined && !link);
    }
    // The first trial stored the parameter names separately from the body.
    if (params !== undefined) {
      const names = params ? params.split(',').map(part => part.trim()) : [];
      check(!link && names.every(validName));
      const source = 'function(' + params + ') {\n' + text + '\n}';
      return { text: source, name, link, isFunction: true };
    }
    const value = { text, name, link };
    const label = graph.one(item, cn + 'columnLabel', 'iri');
    if (label) {
      value.columnLabel = readText(graph, label);
    }
    if (role === 'function' || role === 'command') {
      value.isFunction = true;
      if (role === 'command') {
        value.isCommand = true;
      }
      return value;
    }
    const caption = graph.one(item, cn + 'caption', 'iri');
    if (caption) {
      value.caption = readText(graph, caption);
    }
    return value;
  }
};

// A retained rule uses the same codec as its visible block. The title
// block is versioned like every other block, including in working history.
export function writeRetained(graph, item, retained) {
  for (const [position, entry] of retained.entries()) {
    const node = named('urn:uuid:' + crypto.randomUUID());
    graph.add(item, cn + 'retained', node);
    graph.set(node, cn + 'position', integer(position));
    graph.set(node, cn + 'identity', named(identity(entry.id)));
    graph.set(node, cn + 'kind', named(cn + entry.kind));
    if (entry.kind === 'calculation') {
      calculation.write(graph, node, entry.value);
    }
    else if (entry.kind === 'table') {
      table.write(graph, node, entry.value);
    }
    else if (entry.kind === 'reference') {
      graph.set(node, cn + 'name', literal(entry.value.name));
      graph.set(node, cn + 'origin', named(identity(entry.value.origin)));
    }
    else if (entry.kind === 'import') {
      const { alias, input, target, at, location, member, role } = entry.value;
      graph.set(node, cn + 'alias', literal(alias));
      graph.set(node, cn + 'input', literal(input));
      graph.set(node, cn + 'role', literal(role));
      graph.set(node, cn + 'target', named(identity(target)));
      graph.set(node, cn + 'member', named(identity(member)));
      if (at) {
        graph.set(node, cn + 'at', named(identity(at)));
      }
      if (location) {
        graph.set(node, cn + 'location', named(location));
      }
    }
    else {
      graph.set(node, cn + 'name', literal(entry.value.name));
      check(inputKinds.includes(entry.kind));
      const boolean = entry.kind === 'boolean';
      const text = entry.value.text;
      check(!boolean || text === 'true' || text === 'false');
      graph.set(node, rdf + 'value', literal(text, xsd + (boolean ? 'boolean' : 'string')));
    }
  }
}

export function readRetained(graph, item) {
  const nodes = graph.values(item, cn + 'retained');
  const retained = new Array(nodes.length);
  for (const node of nodes) {
    const position = Number(graph.one(node, cn + 'position', 'integer', true).value);
    check(Number.isSafeInteger(position) && position >= 0 &&
      position < nodes.length && !retained[position]);
    const id = identity(graph.one(node, cn + 'identity', 'iri', true).id);
    const type = graph.one(node, cn + 'kind', 'iri', true).id;
    if (type === cn + 'calculation') {
      retained[position] = { id, kind: 'calculation', value: calculation.read(graph, node) };
    }
    else if (type === cn + 'table') {
      retained[position] = { id, kind: 'table', value: table.read(graph, node) };
    }
    else if (type === cn + 'reference') {
      const name = graph.one(node, cn + 'name', 'string', true).value;
      const origin = identity(graph.one(node, cn + 'origin', 'iri', true).id);
      check(validName(name));
      retained[position] = { id, kind: 'reference', value: { name, origin } };
    }
    else if (type === cn + 'import') {
      const string = key => graph.one(node, cn + key, 'string', true).value;
      const iri = key => graph.one(node, cn + key, 'iri')?.id || '';
      const alias = string('alias');
      const input = string('input');
      const role = string('role');
      const member = identity(iri('member'));
      const target = identity(iri('target'));
      const at = iri('at');
      const location = iri('location');
      check(validName(alias) && validName(input) && (!at || identity(at)));
      check(inputKinds.includes(role) || ['calculation', 'function'].includes(role));
      check(!location || (/^https?:\/\//.test(location) && URL.canParse(location)));
      const name = alias + '.' + input;
      retained[position] = { id, kind: 'import',
        value: { name, alias, input, target, at, location, member, role } };
    }
    else {
      const kind = inputKinds.find(kind => type === cn + kind);
      check(kind);
      const datatype = kind === 'boolean' ? 'boolean' : 'string';
      let text = graph.one(node, rdf + 'value', datatype, true).value;
      if (kind === 'boolean') {
        check(['true', 'false', '1', '0'].includes(text));
        text = String(text === 'true' || text === '1');
      }
      const name = graph.one(node, cn + 'name', 'string', true).value;
      check(validName(name));
      retained[position] = { id, kind, value: { text, name } };
    }
  }
  return retained;
}
