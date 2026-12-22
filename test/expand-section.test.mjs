import test from 'node:test';
import assert from 'node:assert/strict';
import { resultMarker, resultTag } from '../src/calculation/values.mjs';
import { explanations } from '../src/pages/explanations.mjs';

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
