import { literal, named, rdf, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';

const cn = 'urn:muze:cobalt:trial:';
const punctuation = new Map([
  ['{', 'openObject'], ['}', 'closeObject'], ['[', 'openArray'],
  [']', 'closeArray'], [',', 'comma'], [':', 'colon'], ['null', 'null']
]);
const symbols = new Map([...punctuation].map(([key, name]) => [cn + name, key]));

// Tokenize even unfinished source. JSON.parse alone decides validity.
export function* sampleTokens(source) {
  const pattern = /"(?:[^"\\]|\\[\s\S])*"?|\s+|[{}\[\],:]|[^"\s{}\[\],:]+|./g;
  for (const match of source.matchAll(pattern)) {
    const text = match[0];
    let kind = '';
    if (text.startsWith('"')) {
      const after = match.index + text.length;
      kind = /^\s*:/.test(source.slice(after)) ? 'tok-propertyName' : 'tok-string';
    }
    else if (/^(true|false|null)$/.test(text)) {
      kind = 'tok-keyword';
    }
    else if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(text)) {
      kind = 'tok-number';
    }
    yield { text, style: { 'data-token': kind } };
  }
}

// The editable document is an ordered source, including formatting and
// incomplete tokens. Save native RDF terms, never a serialized JSON blob.
function term({ text, style }) {
  if (punctuation.has(text)) {
    return named(cn + punctuation.get(text));
  }
  if (style['data-token'] === 'tok-number') {
    return literal(text, xsd + (/[.eE]/.test(text) ? 'double' : 'integer'));
  }
  if (text === 'true' || text === 'false') {
    return literal(text, xsd + 'boolean');
  }
  if (text.startsWith('"') && text.endsWith('"') && text.length > 1) {
    return literal(text.slice(1, -1), cn + 'quotedText');
  }
  return literal(text);
}

export function writeSample(graph, item, source) {
  let subject = item;
  let predicate = named(cn + 'sampleSource');
  // Each list cell is new. Append directly to avoid scanning earlier cells.
  for (const token of sampleTokens(source)) {
    const cell = named('urn:uuid:' + crypto.randomUUID());
    graph.quads.push({ subject, predicate, object: cell });
    graph.quads.push({ subject: cell, predicate: named(rdf + 'first'), object: term(token) });
    subject = cell;
    predicate = named(rdf + 'rest');
  }
  graph.quads.push({ subject, predicate, object: named(rdf + 'nil') });
}

export function readSample(graph, item) {
  let cell = graph.one(item, cn + 'sampleSource', 'node');
  const seen = new Set();
  const tokens = [];
  while (cell && cell.id !== rdf + 'nil') {
    const values = graph.values(cell, rdf + 'first');
    if (seen.has(cell.id) || values.length !== 1) {
      throw new Error('sample-source: Invalid sample list.');
    }
    seen.add(cell.id);
    const [value] = values;
    if (symbols.has(value.id)) {
      tokens.push(symbols.get(value.id));
    }
    else if (value.datatype?.id === cn + 'quotedText') {
      tokens.push('"' + value.value + '"');
    }
    else if (['string', 'integer', 'double', 'boolean'].some(type =>
      value.datatype?.id === xsd + type) && !value.language) {
      tokens.push(value.value);
    }
    else {
      throw new Error('sample-source: Unknown sample token.');
    }
    cell = graph.one(cell, rdf + 'rest', 'node', true);
  }
  return tokens.join('');
}
