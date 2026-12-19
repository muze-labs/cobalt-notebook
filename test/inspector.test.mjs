import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, usesOf } from '../src/calculation/syntax.mjs';
import { indent } from '../src/calculation/indent.mjs';
import { editDefinition, follow } from '../src/calculation/trail.mjs';
import { passages } from '../src/calculation/uses.mjs';
import { resultMarker, resultTag, valueTag } from '../src/calculation/values.mjs';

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

test('direct callers combine possible references and actual reads of this draft', () => {
  const rate = { id: 'rate', kind: 'number', value: { name: 'rate', text: '3' } };
  const fn = { id: 'cost', kind: 'calculation',
    value: { name: 'cost', isFunction: true, text: 'n => n * $.rate + read("rate")' } };
  const items = [{ kind: 'title', retained: [rate, fn,
    { id: 'maybe', kind: 'calculation',
      value: { name: 'maybe', text: 'return false ? $["rate"] : 0' } },
    { id: 'total', kind: 'calculation',
      value: { name: 'total', text: 'return $.cost(2) // $.rate' } },
    { id: 'indirect', kind: 'calculation',
      value: { name: 'indirect', text: 'const key = "rate"; return $[key]' } },
    { id: 'example', kind: 'calculation',
      value: { name: 'example', text: 'return "$.rate"' } }
  ] }];
  const traces = new Map([
    ['total', [{ from: 'total', path: 'cost' }, { from: 'cost', path: 'rate' }]],
    ['indirect', [{ from: 'indirect', path: 'rate' }]]
  ]);
  const session = { inspection: { traces }, outcomes: new Map() };
  const root = { id: 'rate' };
  const readers = syntax => follow(items, [root], session, syntax)[0].callers
    .map(row => [row.path, row.observed]);
  assert.deepEqual(readers(analyse), [['cost', true], ['maybe', false], ['indirect', true]]);
  assert.deepEqual(readers(null), [['cost', true], ['indirect', true]]);
  const [number] = follow(items, [root], session, analyse);
  const [, cost] = follow(items, [root, number.callers[0]], session, analyse);
  assert.deepEqual(cost.callers.map(row => row.path), ['total']);
  assert.equal(cost.links[0].observed, true);
  traces.clear();
  const original = fn.value.text;
  fn.value.text = 'n => n';
  assert.deepEqual(readers(analyse), [['maybe', false]]);
  fn.value.text = original;
  assert.deepEqual(readers(analyse), [['cost', false], ['maybe', false]]);
});

test('local and linked callers keep their receivers and drop revoked bodies', () => {
  const items = [{ kind: 'title', retained: [
    { id: 'cost', kind: 'import', value: { name: 'Rates.cost', role: 'function' } },
    { id: 'num', kind: 'import', value: { name: 'Rates.rate', role: 'number' } },
    { id: 'alias', kind: 'reference', value: { name: 'cost', origin: 'cost' } },
    { id: 'rate', kind: 'number', value: { name: 'rate', text: '3' } }
  ] }];
  const approved = new Map([['cost', { text: 'n => n * $.rate' }]]);
  const session = { inspection: { approved, traces: new Map() } };
  const [local] = follow(items, [{ id: 'rate' }], session, analyse);
  const [linked] = follow(items, [{ id: 'num' }], session, analyse);
  assert.deepEqual(local.callers.map(row => row.path), ['cost']);
  assert.deepEqual(linked.callers.map(row => row.path), ['Rates.cost']);
  const path = [{ id: 'num' }, linked.callers[0]];
  assert.equal(follow(items, path, session, analyse)[1].text, 'n => n * $.rate');
  approved.clear();
  const blocked = follow(items, path, session, analyse);
  assert.equal(blocked.length, 1);
  assert.deepEqual(blocked[0].callers, []);
});

test('prose links track each annotation independently of names and plain numbers', () => {
  const id = crypto.randomUUID();
  const current = { id: 'urn:uuid:' + id, path: 'total' };
  const text = '📚 total ' + resultMarker + ' or ' + resultMarker;
  const a = text.indexOf(resultMarker);
  const b = text.lastIndexOf(resultMarker);
  const annotations = [a, b].map(start => ({
    range: [start, start + 1], tag: resultTag(id, crypto.randomUUID())
  }));
  const items = [{ id: 'one', kind: 'prose', value: { text, annotations } }];
  const rows = passages(items, current);
  assert.deepEqual(rows.map(row => row.start), [a, b]);
  assert.notEqual(rows[0].id, rows[1].id);
  assert.deepEqual(rows.map(row => row.text), ['📚 total [total] or …', '📚 total … or [total]']);
  annotations.shift();
  assert.deepEqual(passages(items, current), [rows[1]]);
  assert.deepEqual(passages(items, { id: 'other' }), []);
});

test('ambiguous targets stay unresolved until only one definition remains', () => {
  const retained = [
    { id: 'total', kind: 'calculation', value: { name: 'total', text: 'return $.rate' } },
    { id: 'a', kind: 'number', value: { name: 'rate', text: '3' } },
    { id: 'b', kind: 'number', value: { name: 'rate', text: '5' } }
  ];
  const items = [{ kind: 'title', retained }];
  const callers = id => follow(items, [{ id }], null, analyse)[0].callers;
  assert.deepEqual(callers('a'), []);
  assert.deepEqual(callers('b'), []);
  retained.pop();
  assert.equal(callers('a')[0].path, 'total');
});

test('passages distinguish adjacent copies from unbound digits', () => {
  const id = crypto.randomUUID();
  const current = { id: 'urn:uuid:' + id, path: 'rate' };
  const annotations = [
    { range: [0, 1], tag: valueTag(id, 'rate') },
    { range: [1, 2], tag: valueTag(id, 'rate', crypto.randomUUID()) }
  ];
  const items = [{ id: 'one', kind: 'prose', value: { text: '777', annotations } }];
  const rows = passages(items, current);
  assert.deepEqual(rows.map(row => row.text), ['[7]77', '7[7]7']);
  assert.notEqual(rows[0].id, rows[1].id);
});

test('a named row leads to its hidden table and back to the reader', () => {
  const retained = [
    { id: 'table', kind: 'table', value: {
      name: 'quotation', rows: [{ name: 'saturday' }]
    } },
    { id: 'total', kind: 'calculation', value: {
      name: 'total', text: 'return $.saturday.hours'
    } }
  ];
  const items = [{ kind: 'title', retained }];
  const [total] = follow(items, [{ id: 'total' }], null, analyse);
  assert.deepEqual(total.links, [
    { id: 'table', path: 'saturday', observed: false }
  ]);
  const [table] = follow(items, [{ id: 'table' }], null, analyse);
  assert.deepEqual(table.callers.map(link => link.id), ['total']);
});
