import { recordChange } from '../experiments/calculation/passages.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  brief, capture, draft, evaluate, example, format, initial, opening, proposal,
  exchange, interpret, prepareRequest
} from '../experiments/calculation/calculation.mjs';

test('a change in meaning needs an explicit change to the rule', () => {
  const { plan } = initial();
  assert.equal(evaluate(plan).result, 250);
  const addition = ' 20 visitors get in free.';
  recordChange(plan, opening, { insert: opening.length, text: addition });
  const updated = draft(capture(opening + addition), plan);
  assert.deepEqual(evaluate(updated), { result: 250, unused: ['n4'] });
  assert.equal(updated.kept, false);
  updated.inputs[3].name = 'free';
  updated.formula = '(visitors - free) * ticket - printing';
  assert.equal(evaluate(updated).result, 150);
  updated.inputs[0].trial = '80';
  assert.equal(format(evaluate(updated, true).result, updated.unit), '−€50');
  assert.equal(evaluate(updated).result, 150);
  assert.equal(updated.inputs[0].raw, '120');
  const price = opening.indexOf('€5') + 1;
  recordChange(updated, updated.source.text, { replace: [price, price + 1], text: '6' });
  const next = draft(capture(updated.source.text.replace('€5', '€6')), updated);
  assert.throws(() => evaluate(next), /Unknown input “ticket”/);
  next.inputs[1].name = 'ticket';
  assert.equal(evaluate(next, true).result, 250);
  assert.equal(next.kept, false);
  assert.equal(evaluate(plan).result, 250);
});

test('selection exposes only selected prose and keeps equal values distinct', () => {
  const passage = '🥕 5 for lunch, 5 for dinner';
  const text = 'private 14 ' + passage + ' secret 9';
  const start = text.indexOf(passage);
  const source = capture(text, start, start + passage.length);
  assert.deepEqual(source.numbers.map(item => item.start),
    [text.indexOf('5'), text.lastIndexOf('5')]);
  const request = prepareRequest(exchange(source, draft(source)), []);
  const prompt = brief({ ...request, token: 'id' });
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
  const request = prepareRequest(exchange(source, initial().plan), []);
  const json = JSON.stringify({ ...example, request: request.token });
  assert.equal(evaluate(proposal(json, request, opening)).result, 250);
  assert.throws(() => proposal(json, { ...request, token: 'earlier' }, opening), /request ID/);
  assert.throws(() => proposal(json, request, opening + '!'), /changed/);
  assert.throws(() => proposal('no idea', request, opening), /JSON/);
});

test('reject unsupported replies and expressions without interpreting code', () => {
  const source = capture(opening);
  const request = prepareRequest(exchange(source, initial().plan), []);
  const read = fields => proposal(JSON.stringify({
    ...example, request: request.token, ...fields
  }), request, opening);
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

test('the writer can share a fixed pair size without changing number order', () => {
  const text = "We're expecting 120 visitors. 20 visitors get in for free. " +
    "Tickets cost €5 per pair. The print lab will cost us €350. " +
    "How much is left for drinks?";
  const start = text.indexOf('pair');
  const plan = interpret(draft(capture(text)), start, start + 4,
    'pair', '2', 'Personal reason');
  const pair = plan.inputs[3];
  pair.trial = '999';
  const context = exchange(capture(text), plan);
  const closed = prepareRequest(context, context.choices);
  const shared = prepareRequest(context, [{ id: pair.id, include: true }]);
  assert.doesNotMatch(brief(closed), /pair = 2/);
  const prompt = brief(shared);
  assert.match(prompt, /Numbers in reading order: 120, 20, 5, 350/);
  assert.match(prompt, /pair = 2 for "pair"/);
  assert.ok(!prompt.includes(pair.id));
  assert.ok(!prompt.includes(pair.meaning.target.revision));
  assert.doesNotMatch(prompt, /Personal reason|pair = 999/);

  const reply = {
    request: shared.token, names: ['visitors', 'free', 'ticket', 'printing'],
    formula: '(visitors - free) / pair * ticket - printing',
    unit: '€', assumption: 'Two paying visitors share one ticket.'
  };
  const read = fields => proposal(JSON.stringify({ ...reply, ...fields }), shared, text);
  assert.throws(() => read({ request: closed.token }), /request ID/);
  assert.throws(() => read({ names: [...reply.names, 'pair'] }), /number of names/);
  assert.throws(() => read({ names: ['visitors', 'free', 'ticket', 'pair'] }),
    /different name/);
  assert.throws(() => read({ formula: 'visitors / 2' }), /Unknown input/);
  const result = read();
  assert.deepEqual(evaluate(result), { result: -100, unused: [] });
  assert.deepEqual(result.inputs[3], { ...pair, trial: '' });
  assert.equal(pair.trial, '999');
  assert.equal(result.inputs[4].id, plan.inputs[4].id);

  const unshared = { ...reply, request: closed.token };
  assert.throws(() => proposal(JSON.stringify(unshared), closed, text),
    /Unknown input “pair”/);
  unshared.formula = '(visitors - free) * ticket - printing';
  const privatePlan = proposal(JSON.stringify(unshared), closed, text);
  assert.deepEqual(evaluate(privatePlan), { result: 150, unused: ['pair'] });
  assert.equal(privatePlan.inputs[3].id, pair.id);
  plan.changes = null;
  assert.throws(() => exchange(capture(text), plan), /Review the updated note/);
});

test('only chosen interpretations inside the excerpt can enter a brief', () => {
  const text = 'Private 42. A dozen pairs for €5.';
  const start = text.indexOf('A dozen');
  let plan = draft(capture(text));
  for (const [word, name, value] of [
    ['Private', 'hidden', '23'], ['dozen', 'quantity', '12'], ['pairs', 'size', '2']
  ]) {
    const at = text.indexOf(word);
    plan = interpret(plan, at, at + word.length, name, value, 'Undisclosed');
  }
  const context = exchange(capture(text, start), plan);
  assert.equal(context.choices.length, 2);
  const choices = plan.inputs.filter(i => i.meaning && i.name !== 'size')
    .map(i => ({ id: i.id, include: true }));
  const request = prepareRequest(context, choices);
  assert.match(brief(request), /quantity = 12/);
  assert.doesNotMatch(brief(request), /Private|hidden|size =|Undisclosed/);
  const result = proposal(JSON.stringify({
    request: request.token, names: ['price'], formula: 'price * quantity',
    unit: '€', assumption: 'Per dozen'
  }), request, text);
  assert.equal(evaluate(result).result, 60);
  assert.deepEqual(result.inputs.filter(i => i.meaning).map(i => i.id),
    plan.inputs.filter(i => i.meaning).map(i => i.id));
});
