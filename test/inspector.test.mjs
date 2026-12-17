import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, usesOf } from '../src/calculation/syntax.mjs';
import { indent } from '../src/calculation/indent.mjs';
import { editDefinition, follow } from '../src/calculation/trail.mjs';
import { valueTag } from '../src/calculation/values.mjs';

test('colouring preserves source, finds possible reads and never runs code', () => {
  const script = [
    '// $.comment', 'const sample = "$.text";',
    'throw Error("never execute");',
    'return ok ? $.foo.bar(2) : $.amount + read("rate") + $[key]'
  ].join('\n');
  const result = analyse(script);
  assert.equal(result.tokens.map(token => token.text).join(''), script);
  assert.deepEqual([...result.names], ['foo.bar', 'amount', 'rate']);
  assert.equal(result.problem, '');
  assert.equal(analyse('function(n) { return n * $.rate };', true).problem, '');
  assert.equal(analyse('return $.').offset, 9);
  assert.match(analyse('// one\nreturn (').problem, /line 2/);
});

test('indent and outdent preserve the selection and exclude the next line', () => {
  const original = 'one\ntwo\nthree';
  const indented = indent(original, 1, 8, false);
  assert.deepEqual(indented, { text: '  one\n  two\nthree', start: 3, end: 12 });
  assert.deepEqual(indent(indented.text, 3, 12, true),
    { text: original, start: 1, end: 8 });
  assert.deepEqual(indent('\tone', 0, 0, true), { text: 'one', start: 0, end: 0 });
});

test('a change reaches all occurrences without losing formatting or hidden rules', () => {
  const key = crypto.randomUUID();
  const id = 'urn:uuid:' + key;
  const items = [{ kind: 'title', retained: [{ kind: 'calculation', id: 'total',
    value: { text: 'return $.rate', name: 'total' } }] },
  { kind: 'prose', value: { text: '2 + 2', annotations: [
    { range: [0, 1], tag: valueTag(key, 'rate') },
    { range: [4, 5], tag: valueTag(key, 'rate', crypto.randomUUID()) },
    { range: [0, 5], tag: '<b>' }
  ] } }];
  editDefinition(items, id, '33');
  assert.equal(items[1].value.text, '33 + 33');
  assert.deepEqual(items[1].value.annotations.map(mark => mark.range),
    [[0, 2], [5, 7], [0, 7]]);
  const panes = follow(items, [{ id: 'total' }, { id, path: 'rate' }], null, analyse);
  assert.equal(panes[0].visible, false);
  assert.equal(panes[1].text, '33');
});

test('a blocked or revoked source has no code in the trail', () => {
  const items = [{ kind: 'title', retained: [
    { kind: 'import', id: 'fn', value: { name: 'foo.cost', role: 'function' } },
    { kind: 'import', id: 'rate', value: { name: 'foo.rate', role: 'number' } }
  ] }];
  const approved = new Map([['fn', { text: 'n => n * $.rate' }]]);
  const session = { inspection: { approved, traces: new Map() } };
  const path = [{ id: 'fn' }, { id: 'rate', path: 'foo.rate' }];
  const [fn, number] = follow(items, path, session, analyse);
  assert.equal(fn.text, 'n => n * $.rate');
  assert.equal(number.text, '');
  approved.clear();
  const blocked = follow(items, path, session, analyse);
  assert.equal(blocked.length, 1);
  assert.equal(blocked[0].text, '');
});

test('a local alias keeps the source notebook and pin without granting access', () => {
  const value = { name: 'Math.round', alias: 'Math', role: 'function',
    target: 'urn:book', at: 'urn:revision' };
  const items = [{ kind: 'title', retained: [
    { kind: 'import', id: 'fn', value },
    { kind: 'reference', id: 'alias', value: { name: 'round', origin: 'fn' } }
  ] }];
  const [alias] = follow(items, [{ id: 'alias' }], null, analyse);
  assert.deepEqual(alias.provider.value, value);
  assert.equal(alias.text, '');
  assert.equal(alias.outcome, 'Review linked notebooks');
  items[0].retained.shift();
  const [missing] = follow(items, [{ id: 'alias' }], null, analyse);
  assert.equal(missing.provider, null);
});

test('mark every literal use, respecting receivers, comments and quoted examples', () => {
  const script = [
    '// $.cost()', 'const note = "$.cost";',
    'return $.cost(2) + $["cost"](3) + $.Rates.cost(4) + read("rate") + $.rate'
  ].join('\n');
  const syntax = analyse(script);
  function uses(name, scope) {
    return usesOf(syntax, new Set([name]), scope).map(([a, b]) => script.slice(a, b));
  }
  assert.deepEqual(uses('cost'), ['$.cost', '$["cost"]']);
  assert.deepEqual(uses('Rates.cost'), ['$.Rates.cost']);
  assert.deepEqual(uses('rate'), ['read("rate")', '$.rate']);
  assert.deepEqual(uses('rate', 'Rates.'), []);
  assert.deepEqual(uses('Rates.rate', 'Rates.'), ['read("rate")', '$.rate']);
});
