import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { calculations } from '../src/calculation/engine.mjs';

const engine = await newQuickJSWASMModuleFromVariant(variant);
const member = (name, role) =>
  ({ id: name, kind: 'import', alias: 'foo', name: 'foo.' + name, role });
const members = [member('rate', 'number'), member('bar', 'function'),
  { id: 'alias', kind: 'reference', name: 'bar', origin: 'bar' }];
function plan(...code) {
  return {
    members, inputs: [{ name: 'rate', number: 150 }],
    approved: new Map([['rate', { number: 100 }],
      ['bar', { isFunction: true, allowCaller: true, text: 'function(hours) { return hours * $.rate }' }]]),
    rules: code.map((text, i) => ({ id: 'id' + i, name: 'rule' + i, text }))
  };
}

test('the call selects the receiver and tracks only its rate', () => {
  const run = calculations(engine);
  const data = plan('return $.foo.bar(2)', 'return $.bar(2)',
    '$.other = $.foo.bar; return $.other(2)');
  const first = run(data);
  assert.deepEqual(first.map(row => row.number), [200, 300, 300]);
  assert.equal(first[2].changes[0].origin, 'bar');
  assert.deepEqual(first.map(row => row.trace.map(edge => [edge.from, edge.path])), [
    [['rule0', 'foo.bar'], ['foo.bar', 'foo.rate']],
    [['rule1', 'bar'], ['bar', 'rate']],
    [['rule2', 'other'], ['other', 'rate']]
  ]);
  data.inputs[0].number = 160;
  const second = run(data);
  assert.deepEqual(second.map(row => row.number), [200, 320, 320]);
  assert.deepEqual(second.map(row => row.runs), [1, 2, 2]);
  data.approved.set('rate', { number: 110 });
  assert.deepEqual(run(data).map(row => row.number), [220, 320, 320]);
  data.approved.delete('bar');
  assert.ok(run(data).every(row => row.error));
});

import { applyChanges } from '../src/calculation/changes.mjs';
import { valueTag } from '../src/calculation/values.mjs';
import { planFor } from '../src/calculation/plan.mjs';

test('function bodies stay inert, errors roll back, results and pins reject writes', () => {
  const run = calculations(engine);
  const data = plan('$.hours = 10', '$.hours = 10; throw Error()',
    'return 300', '$.rule2 = 9', 'return $.double(4)', '$.foo.rate = 3',
    'return $.foo.bar(2)', 'return $.double({})');
  data.rules.push({ id: 'local', name: 'double', isFunction: true, text: 'function(n) { return n * 2 }' });
  data.members = members.map(item => ({ ...item, at: 'pinned' }));
  data.approved.delete('rate');
  const results = run(data);
  assert.equal(results[0].changes[0].number, 10);
  assert.ok(results[1].error);
  assert.equal(results[1].changes, undefined);
  assert.match(results[3].error, /read-only/);
  assert.equal(results[4].number, 8);
  assert.match(results[5].error, /read-only/);
  assert.match(results[6].error, /access/);
  assert.equal(results[7].text, 'NaN');
  assert.equal(results[8].definition, true);
});

test('one reviewed edit updates repeated numbers and creates names, without stale overwrite', () => {
  const id = crypto.randomUUID();
  const items = [{ kind: 'title', value: { text: '' } },
    { kind: 'prose', value: { text: '150 and 150', annotations: [
      { range: [0, 3], tag: valueTag(id, 'rate') },
      { range: [8, 11], tag: valueTag(id, 'rate', crypto.randomUUID()) }
    ] } }];
  const run = calculations(engine);
  const data = plan('$.rate = 9; $.hours = 4; return $.rate * $.hours');
  const [result] = run(data);
  assert.equal(result.number, 36);
  const next = applyChanges(items, result.changes);
  assert.equal(next[1].value.text, '9 and 9');
  assert.equal(items[1].value.text, '150 and 150');
  assert.equal(planFor(next).inputs.find(row => row.name === 'hours').number, 4);
  assert.throws(() => applyChanges(next, result.changes), /editable/);
  data.inputs[0].number = 123;
  assert.equal(run(data)[0].changes[0].before, 123);
});

test('a linked function can propose a write only in the receiving notebook', () => {
  const run = calculations(engine);
  const data = plan('$.foo.bar(5)', '$.bar(5)', '$.bar = $.foo.bar');
  data.approved.set('bar', { isFunction: true, allowCaller: true, text: 'function(amount) { $.rate += amount }' });
  const result = run(data);
  assert.deepEqual(result[0].changes, [{ name: 'foo.rate', number: 105, before: 100 }]);
  assert.deepEqual(result[1].changes, [{ name: 'rate', number: 155, before: 150 }]);
  assert.equal(result[2].unchanged, true);
});

import { readers } from '../src/calculation/catalogue.mjs';

test('removing a linked function warns about both callers and local aliases', () => {
  const title = { kind: 'title', retained: [
    { id: 'import', kind: 'import', value: { name: 'foo.bar' } },
    { id: 'link', kind: 'reference', value: { name: 'bar', origin: 'import' } }
  ] };
  const calculation = { id: 'rule', kind: 'calculation',
    value: { name: 'total', text: 'return $.foo.bar(2)' } };
  assert.deepEqual(readers([title, calculation], 'foo.bar'), ['total', 'bar']);
  assert.deepEqual(readers([title, calculation], 'foo.b'), []);
});

test('one proposal cannot silently combine changes to two notebooks', () => {
  const run = calculations(engine);
  const [result] = run(plan('$.foo.rate = 50; $.rate = 125'));
  assert.match(result.error, /one notebook/);
  assert.equal(result.changes, undefined);
});

test('two namespaces in a report keep Math and local variables separate', () => {
  const data = plan('let change = $.total - $.lastYear.total; return $.Math.round(change)',
    'return Math.floor($.total)', 'return $.change');
  data.inputs = [{ name: 'total', number: 119.6 }];
  data.members = [
    { id: 'value', kind: 'import', alias: 'lastYear', name: 'lastYear.total', role: 'number' },
    { id: 'code', kind: 'import', alias: 'Math', name: 'Math.round', role: 'function' }
  ];
  data.approved = new Map([
    ['value', { number: 90 }],
    ['code', { isFunction: true, text: 'function(n) { return Math.round(n) }' }]
  ]);
  const [change, total, missing] = calculations(engine)(data);
  assert.equal(change.number, 30);
  assert.equal(total.number, 119);
  assert.match(missing.error, /Missing value change/);
});

test('a spelling mistake creates a distinct entry, reading alone creates nothing', () => {
  const draft = [{ kind: 'title', retained: [
    { id: 'original', kind: 'number', value: { name: 'hours', text: '4' } }
  ] }];
  const [typo, missing] = calculations(engine)({
    ...planFor(draft), rules: [
      { id: 'a', name: 'setup', text: '$.huors = 10' },
      { id: 'b', name: 'check', text: 'return $.huors' }
    ]
  });
  assert.match(missing.error, /Missing value huors/);
  assert.equal(missing.changes, undefined);
  const updated = applyChanges(draft, typo.changes);
  assert.deepEqual(planFor(updated).inputs.map(item => [item.name, item.number]),
    [['hours', 4], ['huors', 10]]);
});

test('JavaScript handles defaults, rest arguments and receiver-dependent defaults', () => {
  const data = plan('return $.foo.bar()', 'return $.bar()', 'return $.bar(3, 5, 6)');
  data.approved.set('bar', { isFunction: true, allowCaller: true,
    text: 'function(n = $.rate, ...extra) { return n + extra.length };' });
  assert.deepEqual(calculations(engine)(data).map(row => row.number), [100, 150, 5]);
});

test('unfinished functions stay dormant and recover on editing the expression', () => {
  const run = calculations(engine);
  const data = plan('return $.double(4)', 'return 123');
  const fn = { id: 'local', name: 'double', isFunction: true, text: 'function(n,' };
  data.rules.push(fn);
  const [call, independent, definition] = run(data);
  assert.match(call.error, /function definition/);
  assert.equal(independent.number, 123);
  assert.equal(definition.definition, true);
  fn.text = '42';
  assert.match(run(data)[0].error, /Enter a function/);
  fn.text = 'function(n) { return 2 * n }';
  assert.equal(run(data)[0].number, 8);
});

test('String display keeps data usable in dependent calculations', () => {
  const run = calculations(engine);
  const data = plan(
    'return [$.rate, 3]',
    'return { cost: $.rate }',
    'return $.rule0[0] + read("rule1").cost',
    'return $.rate > 150',
    'return $.rule3 ? "larger" : "same"',
    'return null',
    'return $.rule5 === null',
    'return "function"',
    'return "notebook"',
    'return $.rule7 + $.rule8',
    'return 1 / 0',
    'return 9007199254740993n',
    'return ""',
    'return {toString() {return "custom"}}',
    'return 0',
    'let local = 42',
    'return $.rule15 === undefined'
  );
  const first = run(data);
  assert.deepEqual(first.map(row => row.text ?? row.number), [
    '150,3', '[object Object]', 300, 'false', 'same', 'null', 'true',
    'function', 'notebook', 'functionnotebook', 'Infinity', '9007199254740993',
    '', 'custom', 0, undefined, 'true'
  ]);
  assert.equal(first[15].noResult, true);
  assert.ok(first.every(row => !row.error));
  data.inputs[0].number = 160;
  const second = run(data);
  assert.equal(second[2].number, 320);
  assert.equal(second[4].text, 'larger');
  assert.equal(second[9].runs, 1);
});

test('linked functions consume and return data, writes still require editable numbers', () => {
  const data = plan('return $.foo.bar({ title: "Cost" }, true)',
    'return $.rule0.join(": ")', 'return $.bar({ title: "Here" }, false)',
    '$.rate = "oops"', '$.rate = 3; return { toString() { throw Error() } }');
  data.approved.set('bar', { isFunction: true, allowCaller: true,
    text: 'function(item, show) { return [item.title, show ? $.rate : "none"] }' });
  const result = calculations(engine)(data);
  assert.equal(result[0].text, 'Cost,100');
  assert.equal(result[1].text, 'Cost: 100');
  assert.equal(result[2].text, 'Here,none');
  assert.match(result[3].error, /finite number/);
  assert.match(result[4].error, /display/);
  assert.equal(result[4].changes, undefined);
});

test('text results can be read through either kind of approved link', () => {
  const data = plan('return $.foo.rate', 'return read("x","last")');
  data.rules[1].link = { name: 'x', alias: 'last' };
  data.external = new Map([['id1', 'notebook']]);
  data.approved.set('rate', { text: 'function' });
  const run = calculations(engine);
  assert.deepEqual(run(data).map(row => row.text), ['function', 'notebook']);
  data.approved.set('rate', { text: '' });
  assert.equal(run(data)[0].text, '');
  data.approved.clear();
  assert.match(run(data)[0].error, /access/);
});

test('a zero-argument function can return its own name as text', () => {
  const bar = { id: 'local', name: 'bar', isFunction: true,
    text: "function() { return 'bar'; }" };
  const answer = { id: 'result', name: 'answer', text: 'return $.bar()' };
  const run = calculations(engine);
  const local = run({ inputs: [], rules: [bar, answer] });
  assert.equal(local[1].text, 'bar');
  const linked = plan(answer.text, 'return $.foo.bar()');
  linked.approved.set('bar', { ...bar, allowCaller: true });
  assert.deepEqual(run(linked).map(row => row.text), ['bar', 'bar']);
});

test('caller access is separate for pending and saved aliases, including revocation', () => {
  const run = calculations(engine);
  const data = plan('return $.foo.bar(2)', 'return $.bar(2)',
    '$.other = $.foo.bar; return $.other(2)');
  const fn = data.approved.get('bar');
  for (const allowCaller of [undefined, true, false]) {
    data.approved.set('bar', { ...fn, allowCaller });
    const [direct, saved, pending] = run(data);
    assert.equal(direct.number, 200);
    for (const local of [saved, pending]) {
      if (allowCaller) {
        assert.equal(local.number, 300);
      }
      else {
        assert.match(local.error, /foo needs caller access/);
        assert.equal(local.reviewLinks, true);
        assert.equal(local.changes, undefined);
      }
    }
  }
});

test('only blocked operations request review, never a lookalike value', () => {
  const run = calculations(engine);
  const data = plan('return $.foo.rate', 'return "Review linked notebooks"',
    'return $.missing', 'return $.rule0');
  data.approved.clear();
  const [unavailable, literal, error, dependent] = run(data);
  assert.equal(dependent.reviewLinks, true);
  assert.equal(unavailable.reviewLinks, true);
  assert.equal(literal.text, 'Review linked notebooks');
  assert.equal(literal.reviewLinks, undefined);
  assert.match(error.error, /Missing value/);
  assert.equal(error.reviewLinks, undefined);
  data.approved.set('rate', { number: 0 });
  const [ready] = run(data);
  assert.equal(ready.number, 0);
  assert.equal(ready.reviewLinks, undefined);
});

test('text and booleans keep their type for direct and linked reads', () => {
  const local = [
    { id: 'a', kind: 'text', value: { name: 'ticket', text: '0012' } },
    { id: 'b', kind: 'boolean', value: { name: 'paid', text: 'false' } }
  ];
  const data = plan(
    'return read("ticket") + ($.paid ? " paid" : " due")',
    'return $.foo.paid === false && $.foo.ticket === "0012"',
    '$.ticket = 9',
    '$.foo.paid = 1'
  );
  data.inputs = planFor([{ kind: 'title', retained: local }]).inputs;
  data.members = [member('ticket', 'text'), member('paid', 'boolean')];
  data.approved = new Map([['ticket', { text: '0012' }], ['paid', { boolean: false }]]);
  const run = calculations(engine);
  const first = run(data);
  assert.equal(first[0].text, '0012 due');
  assert.equal(first[1].text, 'true');
  assert.match(first[2].error, /read-only/);
  assert.match(first[3].error, /read-only/);
  local[0].value.text = '';
  local[1].value.text = 'true';
  data.inputs = planFor([{ kind: 'title', retained: local }]).inputs;
  data.approved.set('paid', { boolean: true });
  const changed = run(data);
  assert.equal(changed[0].text, ' paid');
  assert.equal(changed[1].text, 'false');
  data.approved.delete('paid');
  assert.match(run(data)[1].error, /access/);
});
