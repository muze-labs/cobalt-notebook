import test from 'node:test';
import assert from 'node:assert/strict';
import {
  brief, capture, draft, evaluate, example, format, initial, opening, proposal
} from '../src/calculation.mjs';

test('a change in meaning needs an explicit change to the rule', () => {
  const { plan } = initial();
  assert.equal(evaluate(plan).result, 250);
  const updated = draft(capture(opening + ' 20 visitors get in free.'), plan);
  assert.deepEqual(evaluate(updated), { result: 250, unused: ['n4'] });
  assert.equal(updated.kept, false);
  updated.inputs[3].name = 'free';
  updated.formula = '(visitors - free) * ticket - printing';
  assert.equal(evaluate(updated).result, 150);
  updated.inputs[0].trial = '80';
  assert.equal(format(evaluate(updated, true).result, updated.unit), '−€50');
  assert.equal(evaluate(updated).result, 150);
  assert.equal(updated.inputs[0].raw, '120');
  const next = draft(capture(updated.source.text.replace('€5', '€6')), updated);
  assert.equal(evaluate(next, true).result, 250);
  assert.equal(next.kept, false);
  assert.equal(evaluate(plan).result, 250);
});

test('selection exposes only selected prose and keeps equal values distinct', () => {
  const passage = '🥕 5 for lunch, 5 for dinner';
  const text = 'private 14 ' + passage + ' secret 9';
  const start = text.indexOf(passage);
  const source = capture(text, start, start + passage.length);
  assert.deepEqual(source.numbers.map(item => +item.id),
    [text.indexOf('5'), text.lastIndexOf('5')]);
  const prompt = brief(source, 'id');
  assert.ok(prompt.includes(passage));
  assert.doesNotMatch(prompt, /private|secret|14|9/);
  assert.throws(() => capture('120 visitors', 1), /whole number/);
  assert.throws(() => capture('€1,20', 0, 2), /whole number/);
  assert.throws(() => capture('No quantities'), /1 to 12/);
  assert.throws(() => capture('1 '.repeat(13)), /1 to 12/);
});

test('decimal inputs, negative values, grouping and precedence', () => {
  const plan = draft(capture('−2,5 degrees now, 3 tomorrow and 4 later.'));
  plan.formula = 'n1 + n2 × n3';
  assert.equal(evaluate(plan).result, 9.5);
  plan.formula = '−(n1 + n2) ÷ n3';
  assert.equal(evaluate(plan).result, -0.125);
  plan.inputs[2].trial = '0';
  assert.throws(() => evaluate(plan, true), /divide by zero/);
  plan.inputs[2].trial = '1,000.00';
  assert.throws(() => evaluate(plan, true), /separators/);
});

test('a proposal is bound to the exact request and note', () => {
  const source = capture(opening);
  const json = JSON.stringify({ ...example, request: 'current' });
  assert.equal(evaluate(proposal(json, 'current', source, opening)).result, 250);
  assert.throws(() => proposal(json, 'earlier', source, opening), /request ID/);
  assert.throws(() => proposal(json, 'current', source, opening + '!'), /changed/);
  assert.throws(() => proposal('no idea', 'current', source, opening), /JSON/);
});

test('reject unsupported replies and expressions without interpreting code', () => {
  const source = capture(opening);
  const read = fields => proposal(JSON.stringify({
    ...example, request: 'x', ...fields
  }), 'x', source, opening);
  for (const fields of [
    { values: [0, 0, 0] }, { unit: '%' }, { assumption: ' ' },
    { names: ['visitors'] }, { names: ['a', 'a', 'c'] },
    { names: ['a', '1b', 'c'] }, { names: ['a', {}, 'c'] }
  ]) {
    assert.throws(() => read(fields), /Calculation/);
  }
  for (const formula of [
    'visitors - 20', 'visitors.ticket', 'visitors;', 'visitors ticket',
    'visitors + cost', '(visitors', 'visitors *', 'alert(1)', 'x'.repeat(241)
  ]) {
    assert.throws(() => read({ formula }), /Calculation/);
  }
});
