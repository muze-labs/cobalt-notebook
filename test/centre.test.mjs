import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openNotebook } from '../src/notebook/document.mjs';
import { saveArticle, readArticle } from '../experiments/centre/library.mjs';
import { examples } from '../experiments/centre/examples.mjs';
import {
  assess, defaults, later, search, start, worklist
} from '../experiments/centre/quality.mjs';

const rules = defaults();
const data = (await examples()).map(item => assess(item, rules, start));

test('a fragment without metadata can lead a search and survive a review', async () => {
  const body = 'Offline save after a blackout.\n\nCheck again.';
  const first = await saveArticle(null, { body }, 'Ada', start);
  const fragment = assess(first, rules, start);
  assert.equal(fragment.score, 0);
  assert.equal(search([...data, fragment], 'offline blackout')[0].body, body);
  assert.equal(search(data, 'blackout').length, 0);
  const reviewed = await saveArticle(first, first, 'Ben', start, true);
  assert.equal(reviewed.revision, fragment.revision);
  assert.equal(reviewed.history.length, 1);
  assert.equal(openNotebook(reviewed.text).current.markdown, body);
  assert.equal(assess(reviewed, rules, start).due, '2027-06-15');
  assert.equal(readArticle(first.text).reviews.length, 0);
  await assert.rejects(saveArticle(null, { body: '  ' }, 'Ada', start));
});

test('a change leaves the previous review, metadata and author on the old step', async () => {
  const first = data[0];
  const next = await saveArticle(first, {
    ...first, body: 'Check the last change.', summary: '', title: 'What changed?'
  }, 'Liv', start);
  const restored = readArticle(next.text);
  assert.equal(restored.id, first.id);
  assert.equal(restored.history.length, 2);
  assert.equal(restored.summary, '');
  assert.equal(restored.author, 'Liv');
  assert.deepEqual(restored.history[1], first.history[0]);
  assert.deepEqual(restored.reviews, []);
  assert.equal(assess(restored, rules, start).reason, 'Edited since review');
  const corrected = await saveArticle(restored, {
    ...restored, body: 'Try it again.\n\n✅ <img src=x>'
  }, 'Ben', start, true);
  assert.equal(corrected.history.length, 3);
  assert.equal(corrected.reviews[0].by, 'Ben');
  assert.deepEqual(corrected.history[2], first.history[0]);
});

test('calendar reviews recur from the actual check and include the due day', async () => {
  assert.equal(later('2024-08-31', 6), '2025-02-28');
  assert.equal(later('2023-08-31', 6), '2024-02-29');
  const item = data[0];
  assert.equal(assess(item, rules, '2027-06-14').fresh, true);
  assert.equal(assess(item, rules, '2027-06-15').fresh, false);
  const checked = await saveArticle(item, item, 'Liv', '2027-07-07', true);
  assert.equal(assess(checked, rules, '2027-07-07').due, '2028-01-07');
  assert.equal(checked.reviews.length, 2);
});

test('coverage and title hits precede quality, which breaks a relevance tie', () => {
  const matches = search(data, 'SAVE');
  assert.deepEqual(matches.map(item => item.score), [100, 80, 40, 80]);
  assert.equal(search(data, 'save slow')[0].title, 'A save test for slow connections');
  assert.equal(search(data, 'Ada').every(x => x.author === 'Ada'), true);
  assert.equal(search(data, '').length, data.length);
});

test('different quality criteria change only the chosen topic and keep the evidence', () => {
  const changed = defaults();
  changed.Engineering.months = 12;
  changed.Engineering.example = false;
  const item = data.find(x => x.title.startsWith('Keep drafts'));
  assert.equal(item.score, 60);
  assert.equal(assess(item, changed, start).score, 100);
  assert.deepEqual(assess(data[1], changed, start), data[1]);
  assert.equal(assess(item, rules, start).score, 60);
});

test('personal, stable, bounded suggestions and per-revision deferral', () => {
  const ada = worklist(data, 'Ada', {}, start);
  const ben = worklist(data, 'Ben', {}, start);
  assert.notDeepEqual(ada, ben);
  const overlap = ada.find(item => ben.includes(item));
  const laterForAda = { [overlap.revision]: later(start, 1) };
  assert.ok(!worklist(data, 'Ada', laterForAda, start).includes(overlap));
  assert.ok(worklist(data, 'Ada', laterForAda, '2027-01-15').includes(overlap));
  const pool = data.map(item => ({ ...item, author: 'Ada', reason: 'First review' }));
  assert.equal(worklist(pool, 'Ada', {}, start).length, 10);
  assert.deepEqual(worklist(pool, 'Ada', {}, start), worklist(pool.reverse(), 'Ada', {}, start));
});
