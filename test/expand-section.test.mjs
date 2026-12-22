import test from 'node:test';
import assert from 'node:assert/strict';
import { resultMarker, resultTag } from '../src/calculation/values.mjs';
import { explanations, preserveExplanations, explanationOptions } from '../src/pages/explanations.mjs';

const title = { kind: 'title', explanationStyle: 'p-amount' };
const result = crypto.randomUUID();
function amount(id) {
  const tag = resultTag(result, crypto.randomUUID());
  return {
    id, kind: 'prose', paragraph: 'p-amount',
    value: { text: '€' + resultMarker, annotations: [{ tag, range: [1, 2] }] }
  };
}
const question = { id: 'why', kind: 'heading', level: 2, value: { text: 'Why?' } };

test('only the styled occurrence opens the next section, including subsections', () => {
  const first = amount('first');
  const second = amount('second');
  delete second.paragraph;
  const detail = { ...question, id: 'detail', level: 3 };
  const sibling = { ...question, id: 'next' };
  const sections = explanations([title, first, question, detail, sibling,
    second, { ...question, id: 'other' }]);
  assert.deepEqual([...sections.keys()], ['first']);
  assert.deepEqual(sections.get('first').blocks, [question, detail]);
  assert.equal(sections.get('first').result, 'urn:uuid:' + result);
});

test('missing heading, absent opt-in or ambiguous results stay ordinary', () => {
  const price = amount('price');
  assert.equal(explanations([{}, price, question]).size, 0);
  assert.equal(explanations([title, price, { kind: 'prose' }, question]).size, 0);
  assert.equal(explanations([title, price]).size, 0);
  price.value.annotations.push(...amount('again').value.annotations);
  assert.equal(explanations([title, price, question]).size, 0);
});

test('a connection follows the section past edits and never picks a substitute', () => {
  const price = { ...amount('price'), explanationTarget: 'why' };
  const sibling = { ...question, id: 'other' };
  const renamed = { ...question, value: { text: 'New heading' } };
  const moved = [{}, sibling, price, { ...sibling, id: 'between' }, renamed];
  assert.equal(explanations(moved).get('price').heading, renamed);
  assert.equal(explanations([{}, renamed, sibling, price]).get('price').heading, renamed);
  const items = [title, price, sibling];
  const missing = explanations(items);
  assert.equal(missing.size, 0);
  const [repair] = explanationOptions({ items, explanations: missing }, price.id, true);
  assert.match(repair.label, /unavailable/);
  assert.deepEqual(repair.choices.map(row => row.pair), ['price/other']);
  assert.equal(explanations([title, { ...amount('price'), noExplanation: true },
    question]).size, 0);
});

test('a structural edit preserves an older style pairing without editing the opening', () => {
  const price = amount('price');
  const opening = [title, price, question];
  const next = [title, price, { ...question, id: 'inserted' }, question];
  const changed = preserveExplanations(opening, next);
  assert.equal(explanations(changed).get('price').heading, question);
  assert.equal(price.explanationTarget, undefined);
  assert.equal(explanations(preserveExplanations(opening, next.slice(0, 3))).size, 0);
});

test('two placements can share a section but a figure cannot hide its own trigger', () => {
  const a = { ...amount('first'), explanationTarget: 'why' };
  const b = { ...amount('second'), explanationTarget: 'why' };
  assert.equal(explanations([{}, a, b, question]).size, 2);
  assert.equal(explanations([{}, question, a]).size, 0);
});
