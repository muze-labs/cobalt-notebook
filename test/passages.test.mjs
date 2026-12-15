import test from 'node:test';
import assert from 'node:assert/strict';
import { capture, draft, evaluate, initial, interpret, opening, upgrade }
  from '../experiments/calculation/calculation.mjs';
import { observedChange, paused, recordChange } from '../experiments/calculation/passages.mjs';

function edit(plan, start, end, value) {
  const { text } = plan.source;
  const next = text.slice(0, start) + value + text.slice(end);
  const inputType = value ? 'insertText' : 'deleteContentBackward';
  const event = { text, start, end, inputType, data: value };
  recordChange(plan, text, observedChange(event, next, inputType));
  return draft(capture(next), JSON.parse(JSON.stringify(plan)));
}

test('two identical outcomes with opposite answers about the second 5', () => {
  for (const [start, end] of [[0, 2], [1, 3]]) {
    const plan = draft(capture('5 5'));
    const second = plan.inputs[1];
    second.name = 'price';
    plan.formula = 'price';
    const result = edit(plan, start, end, '');
    assert.equal(result.source.text, '5');
    assert.equal(result.inputs[0].id === second.id, start === 0);
    if (start === 0) {
      assert.equal(evaluate(result).result, 5);
      assert.deepEqual(result.inputs[0].target.range, [0, 1]);
    }
    else {
      assert.throws(() => evaluate(result), /Unknown input “price”/);
    }
  }
});

test('a pasted copy cannot inherit the name of the cut passage', () => {
  const { plan } = initial();
  const split = opening.indexOf('Tickets');
  const first = opening.slice(0, split);
  const rest = opening.slice(split);
  const pos = rest.indexOf('The print');
  recordChange(plan, opening, { cut: [0, split] });
  recordChange(plan, rest, { insert: pos, text: first });
  const result = draft(capture(rest.slice(0, pos) + first + rest.slice(pos)), plan);
  assert.deepEqual(result.inputs.map(i => i.name), ['ticket', 'n2', 'printing']);
  assert.throws(() => evaluate(result), /Unknown input “visitors”/);
});

test('a rewrite, missing events and exact replacements leave names for review', () => {
  const { plan } = initial();
  const [a, b, c, d] = opening.split('. ');
  for (const next of [[b, a, c, d], [a, c, b, d]]) {
    const result = draft(capture(next.join('. ')), plan);
    assert.deepEqual(result.inputs.map(i => i.name), ['n1', 'n2', 'n3']);
    assert.throws(() => evaluate(result), /Unknown input/);
  }
  const old = draft(capture('5 5'));
  old.formula = 'n1';
  const replaced = edit(old, 0, 1, '5');
  assert.ok(paused(old, '5 5'));
  assert.equal(replaced.inputs[1].name, 'n2');
  assert.throws(() => evaluate(replaced), /Unknown input “n1”/);
  const extended = edit(replaced, 1, 1, '0');
  assert.ok(!extended.inputs.some(i => i.name === 'n1'));
  assert.notEqual(extended.inputs[0].id, replaced.inputs[0].id);
});

test('check input type, selection, surrounding text, paste, deletion and IME', () => {
  const before = { text: 'a🥕b', start: 3, end: 3 };
  function observe(inputType, after, options = {}) {
    return observedChange({ ...before, inputType, ...options }, after, inputType);
  }
  assert.deepEqual(observe('deleteContentBackward', 'ab'), { cut: [1, 3] });
  assert.deepEqual(observe('deleteContentForward', 'a🥕'), { cut: [3, 4] });
  assert.deepEqual(observe('insertFromPaste', 'a🥕\n5b', { data: '\r\n5' }),
    { insert: 3, text: '\n5' });
  assert.equal(observe('insertText', 'xa🥕b', { data: 'x' }), null);
  assert.equal(observe('insertText', 'a🥕xb', { data: 'y' }), null);
  assert.equal(observe('insertText', 'a🥕xb', { composing: true }), null);
  assert.equal(observe('historyUndo', 'a🥕xb'), null);
  assert.equal(observedChange(null, 'ab', 'deleteContentForward'), null);
  assert.equal(observedChange({ ...before, inputType: 'insertText' },
    'ab', 'deleteContentForward'), null);
});

test('a named interpretation has an origin, a current passage and an explicit value', () => {
  const text = opening.replace('each', 'per pair of visitors');
  const plan = edit(initial().plan, opening.indexOf('each'),
    opening.indexOf('each') + 4, 'per pair of visitors');
  const start = text.indexOf('pair');
  const add = (name, value) => interpret(plan, start, start + 4,
    name, value, 'One ticket admits two visitors.');
  assert.throws(() => add('ticket', '2'), /different name/);
  assert.throws(() => add('perPair', '2 + 3'), /decimal/);
  assert.throws(() => add('2', '2'), /letter/);
  const pair = add('perPair', '2');
  pair.formula = 'visitors / perPair * ticket - printing';
  assert.equal(evaluate(pair).result, -50);
  const earlier = structuredClone(pair);
  const changedWord = edit(structuredClone(pair), start, start, 're');
  assert.throws(() => evaluate(changedWord), /Unknown input “perPair”/);
  const shifted = edit(pair, 0, 0, 'Today: ');
  const input = shifted.inputs.find(i => i.name === 'perPair');
  assert.equal(input.id, earlier.inputs[2].id);
  assert.deepEqual(input.meaning.target, earlier.inputs[2].target);
  assert.equal(input.meaning.confirmedBy, 'writer');
  assert.equal(input.target.range[0], start + 7);
  const revised = interpret(shifted, ...input.target.range, 'perPair', '3', '');
  assert.equal(evaluate(revised).result, -150);
  const group = edit(shifted, ...input.target.range, 'group');
  assert.throws(() => evaluate(group), /Unknown input “perPair”/);
  assert.equal(evaluate(earlier).result, -50);
});

test('legacy offsets are anchored only to their saved snapshot', () => {
  const old = { source: { text: '5 5', start: 0, end: 3 },
    inputs: ['0', '2'].map(id => ({ id, raw: '5', trial: '', name: 'v' + id })),
    formula: 'v2' };
  upgrade(old);
  assert.equal(evaluate(old).result, 5);
  assert.deepEqual(old.inputs[1].target.range, [2, 3]);
  recordChange(old, '5 5!', { cut: [3, 4] });
  assert.ok(paused(old, '5 5'));
  assert.throws(() => evaluate(draft(capture('5 5'), old)), /Unknown input/);
});
