import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { calculations, evaluate } from '../src/calculation/engine.mjs';
import { numeric, valueTag } from '../src/calculation/values.mjs';
import { planFor } from '../src/calculation/plan.mjs';
import { definitions, readers, retainMissing, restore, forget }
  from '../src/calculation/catalogue.mjs';

const engine = await newQuickJSWASMModuleFromVariant(variant);
const rule = (name, text, link = null) => ({ id: name, name, text, link });
const inputs = numbers => Object.entries(numbers).map(([name, number]) =>
  ({ name, number }));

test('dynamic dependencies drop the old rate and follow a forward reference', () => {
  const run = calculations(engine);
  const rules = [
    rule('annual', 'return read("monthly") * 12'),
    rule('monthly', 'const rate = read("newContract") ? read("newRate") : read("oldRate");\n' +
      'return read("hours") * rate')
  ];
  const values = { newContract: 0, oldRate: 100, newRate: 110, hours: 10 };
  function change(edit, monthly, runs) {
    Object.assign(values, edit);
    const outputs = run({ inputs: inputs(values), rules });
    assert.deepEqual(outputs.map(row => row.number), [monthly * 12, monthly]);
    assert.deepEqual(outputs.map(row => row.runs), [runs, runs]);
    return outputs[1].reads;
  }
  change({}, 1000, 1);
  change({ newRate: 120 }, 1000, 1);
  const reads = change({ newContract: 1 }, 1200, 2);
  assert.deepEqual(reads, ['newContract = 1', 'newRate = 120', 'hours = 10']);
  change({ oldRate: 105 }, 1200, 2);
  change({ hours: 12 }, 1440, 3);
});

test('tickets, no free places, changed assumptions and invalid numbers', () => {
  const run = calculations(engine);
  const rules = [rule('drinks',
    'return (read("visitors") - read("free")) * read("ticket") - read("printing")')];
  for (const [visitors, free, expected] of [[120, 0, 250], [120, 20, 150], [80, 20, -50]]) {
    const values = inputs({ visitors, free, ticket: 5, printing: 350 });
    assert.equal(run({ inputs: values, rules })[0].number, expected);
  }
  assert.ok(Number.isNaN(numeric('')));
  assert.equal(numeric('0'), 0);
  assert.equal(numeric('-2,5'), -2.5);
  assert.match(run({ inputs: [], rules })[0].error, /Missing value visitors/);
  const duplicate = [...inputs({ visitors: 1 }), ...inputs({ visitors: 2 })];
  assert.match(run({ inputs: duplicate, rules })[0].error, /Ambiguous/);
});

test('check each external read, scope to a rule and revoke downstream results', () => {
  const run = calculations(engine);
  const link = { name: 'annual', alias: 'last', target: 'urn:uuid:' + crypto.randomUUID(),
    location: 'https://example.org/year.ttl' };
  const external = new Map([['difference', 12345]]);
  for (const source of [link.alias, link.target, link.location]) {
    const rules = [
      rule('local', 'return 8000'),
      rule('difference', 'return read("local") - read("annual", "' + source + '")', link),
      rule('copy', 'return read("difference")'),
      rule('other', 'return read("annual", "last")', link)
    ];
    const plan = { inputs: [], rules };
    assert.match(run(plan)[1].error, /access/);
    const allowed = run({ ...plan, external });
    assert.equal(allowed[2].number, -4345);
    assert.match(allowed[3].error, /access/);
    const revoked = run(plan);
    assert.equal(revoked[0].number, 8000);
    assert.match(revoked[2].error, /access/);
    assert.doesNotMatch(JSON.stringify(revoked), /4345|12345/);
  }
  const rules = [rule('difference',
    'try { return read("pri" + "vate", "last") } catch { return 1 }', link)];
  assert.match(run({ inputs: [], rules, external })[0].error, /Read from another notebook/);
});

test('a cycle activated after the first run fails and recovers', () => {
  const run = calculations(engine);
  const rules = [rule('a', 'return read("switch") ? read("b") : 1'),
    rule('b', 'return read("a")')];
  const change = value => run({ rules, inputs: inputs({ switch: value }) });
  assert.equal(change(0)[1].number, 1);
  assert.match(change(1)[1].error, /Circular/);
  assert.equal(change(0)[1].number, 1);
  assert.match(run({ inputs: [], rules: [rule('a', 'return read("a")')] })[0].error,
    /Circular/);
});

test('only numeric results cross the runtime boundary, interrupted code is isolated', () => {
  const run = body => evaluate(engine, body, () => 1);
  assert.equal(run('return typeof fetch === "undefined" && typeof document === "undefined" ' +
    '&& typeof postMessage === "undefined" ? 1 : 0'), 1);
  assert.throws(() => run('return Promise.resolve(1)'), /finite/);
  assert.throws(() => run('return 0 / 0'), /finite/);
  assert.throws(() => run('return read({})'), /Use read/);
  assert.throws(() => run('for (;;) {}'), /Time limit/);
  assert.equal(run('return 42'), 42);
});

test('the list keeps disappeared values and rules until explicit removal', () => {
  const tag = valueTag(crypto.randomUUID(), 'hours');
  const title = { kind: 'title', value: { text: '', annotations: [] } };
  const paragraph = { kind: 'prose', value: { text: '12 hours',
    annotations: [{ tag, range: [0, 2], order: 0 }] } };
  const formula = { id: 'm', kind: 'calculation',
    value: { name: 'monthly', text: 'return read("hours") * 100', link: null } };
  const before = [title, paragraph, formula];
  const after = [title];
  assert.ok(retainMissing(before, after));
  assert.deepEqual(planFor(after), planFor(before));
  const [hours, monthly] = definitions(after);
  assert.deepEqual(readers(after, 'hours'), ['monthly']);
  const next = restore(after, monthly);
  const restored = restore(next, hours, (kind, text) =>
    ({ kind, value: { text, annotations: [] } }));
  assert.deepEqual(planFor(restored), planFor(before));
  assert.equal(restored[2].value.annotations[0].tag, tag);
  assert.equal(forget(restored, hours.id)[2].value.text, '12');
  assert.equal(planFor(forget(after, hours.id)).inputs.length, 0);
  assert.equal(definitions(before).length, 2);
});

import * as fragmentEdit from '@muze-labs/cobalt-rich-text-note';
import { insertValue, referenceCount, synchronize } from '../src/calculation/catalogue.mjs';
import { resultMarker, referenceText, resultStep, resultTag }
  from '../src/calculation/values.mjs';

test('adjacent results each take one step and leave neighbouring characters intact', () => {
  const id = crypto.randomUUID();
  const value = {
    text: 'e\u0301' + resultMarker + resultMarker + '🌱',
    annotations: [2, 3].map(offset => ({
      tag: resultTag(id, crypto.randomUUID()), range: [offset, offset + 1]
    }))
  };
  assert.equal(resultStep(value, 2, 'ArrowLeft'), 0);
  assert.equal(resultStep(value, 2, 'ArrowRight'), 3);
  assert.equal(resultStep(value, 3, 'ArrowRight'), 4);
  assert.equal(resultStep(value, 4, 'ArrowRight'), 6);
  assert.equal(resultStep(value, 4, 'ArrowLeft'), 3);
  assert.equal(resultStep(value, 3, 'ArrowLeft'), 2);
  assert.equal(resultStep(value, 0, 'ArrowRight'), undefined);
  const number = { text: '20', annotations: [
    { tag: valueTag(id, 'hours'), range: [0, 2] }
  ] };
  assert.equal(resultStep(number, 0, 'ArrowRight'), undefined);
});

test('a result stays a reference while its formula is hidden or renamed', () => {
  const title = { kind: 'title', value: { text: '', annotations: [] } };
  const paragraph = { id: 'p', kind: 'prose', value: { text: 'Total: amount.',
    annotations: [{ tag: '<strong>', range: [7, 13], order: 0 }] } };
  const rule = { id: 'urn:uuid:' + crypto.randomUUID(), kind: 'calculation',
    value: { name: 'price', text: 'return 100', link: null } };
  const initial = [title, paragraph, rule];
  const field = { item: paragraph, start: 7, end: 13 };
  const { next, offset } = insertValue(initial, field, rule, fragmentEdit);
  assert.equal(offset, 8);
  assert.equal(next[1].value.text, 'Total: ' + resultMarker + '.');
  assert.deepEqual(next[1].value.annotations[0].range, [7, 8]);
  const hidden = next.slice(0, 2);
  assert.ok(retainMissing(next, hidden));
  assert.equal(referenceCount(hidden, rule.id), 1);
  assert.deepEqual(planFor(hidden), planFor(initial));
  const names = new Map([[rule.id, 'newPrice']]);
  assert.equal(referenceText(hidden[1].value, names), 'Total: [newPrice].');
  const removed = forget(hidden, rule.id);
  assert.equal(removed[1].value.text, 'Total: [price].');
  assert.equal(referenceCount(removed, rule.id), 0);
  assert.equal(paragraph.value.text, 'Total: amount.');
});

test('inline numbers restore a retained input and synchronize in one sentence', () => {
  const id = 'urn:uuid:' + crypto.randomUUID();
  const entry = { id, kind: 'number', value: { text: '7', name: 'count' } };
  const title = { kind: 'title', retained: [entry] };
  const item = { id: 'p', kind: 'prose', value: { text: ' and ', annotations: [] } };
  const first = insertValue([title, item], { item, start: 0, end: 0 }, entry, fragmentEdit);
  assert.equal(first.next[0].retained, undefined);
  const end = { item: first.next[1], start: 6, end: 6 };
  const { next } = insertValue(first.next, end, entry, fragmentEdit);
  const edited = structuredClone(next);
  fragmentEdit.insertText(edited[1].value, 7, '5');
  const caret = { offset: 8 };
  synchronize(edited, edited[1], next[1], caret);
  assert.equal(edited[1].value.text, '75 and 75');
  assert.equal(caret.offset, 9);
  assert.equal(planFor(edited).inputs.length, 1);
  assert.equal(next[1].value.text, '7 and 7');
});
