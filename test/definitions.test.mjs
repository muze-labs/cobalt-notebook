import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { editSession } from '../src/history/edits.mjs';
import { describeSteps } from '../src/history/map.mjs';
import { differences } from '../src/history/compare.mjs';
import { changedEntries, definitionChanges } from '../src/history/definitions.mjs';
import { lineReview } from '../src/history/lines.mjs';
import { resultMarker, resultTag, valueTag } from '../src/calculation/values.mjs';

const title = { id: 'title', kind: 'title', value: { text: 'Costs' } };
const total = { id: 'rule', kind: 'calculation',
  value: { name: 'total', text: 'return 1', link: null } };
const hidden = { ...title, retained: [total] };
const latest = timeline => describeSteps(timeline)
  .find(row => row.selection['aria-current'] === 'step');

test('a retained rule and its repetitions share one history identity', () => {
  const page = { ...total, id: 'block', definition: 'rule' };
  const again = { ...page, id: 'another' };
  assert.deepEqual(definitionChanges([hidden], [title, page, again]), []);
  const timeline = editSession({ order: ['title'], title: hidden });
  timeline.append({ document: { order: ['title', 'block'], title, block: page } });
  assert.equal(latest(timeline).label, 'Showed code for total');
  timeline.append({ document: { order: ['title'], title: hidden } });
  assert.equal(latest(timeline).label, 'Hid code for total');
  const next = structuredClone([title, page, again]);
  next[1].value.text = 'return 2';
  const changes = definitionChanges([hidden], next);
  assert.deepEqual(changes.map(item => item.label), ['Edited calculation total']);
  assert.equal(changes[0].old.text, 'return 1');
  assert.equal(changes[0].current.text, 'return 2');
  assert.deepEqual(differences([title], [hidden]), []);
  const renamed = structuredClone(hidden);
  renamed.retained[0].value.name = 'amount';
  const [change] = definitionChanges([hidden], [renamed]);
  assert.match(change.label, /Renamed calculation total → amount/);
  const review = lineReview(change, 'Earlier', 'Draft');
  assert.equal(review.pairs.length, 0);
  assert.equal(review.context.hidden, null);
  assert.equal(review.before, 'return 1');
});

test('hidden code, named numbers and ordinary formatting stay distinct', () => {
  const doc = { order: ['title'], title: hidden };
  const timeline = editSession(doc);
  const next = structuredClone(hidden);
  next.retained[0].value.text = 'return 2';
  timeline.record('title', next);
  assert.equal(latest(timeline).label, 'Edited calculation total');
  assert.equal(latest(timeline).excerpt, 'return 1 → return 2');
  next.value.annotations = [{ range: [0, 5], tag: '<strong>' }];
  timeline.record('title', next);
  assert.equal(latest(timeline).label, 'Title formatting');
  const id = crypto.randomUUID();
  const number = { id: 'price', kind: 'prose', value: {
    text: '5 per hour', annotations: [{ range: [0, 1], tag: valueTag(id, 'rate') }]
  } };
  timeline.append({ document: { order: ['title', 'price'], title: next, price: number } });
  assert.equal(latest(timeline).label, 'Added value rate');
  const revised = structuredClone(number);
  revised.value.text = '6 per hour';
  timeline.record('price', revised);
  assert.equal(latest(timeline).label, 'Edited value rate');
  assert.equal(latest(timeline).excerpt, '5 → 6');
  timeline.undo();
  timeline.record('price', { ...number, value: { ...number.value, text: '5 per day' } });
  assert.equal(latest(timeline).label, 'Text edited');
});

test('keeping a definition preserves its label when reopening the revision', () => {
  const timeline = editSession({ order: ['title'], title });
  const link = { id: 'remote', kind: 'import', value: {
    name: 'Rates.rate', input: 'rate', role: 'number', alias: 'Rates',
    target: 'urn:book', member: 'urn:rate'
  } };
  const linked = { order: ['title'], title: { ...title, retained: [link] } };
  timeline.append({ document: linked });
  assert.equal(latest(timeline).label, 'Linked Rates.rate');
  timeline.current().revision = 'saved';
  const revisions = new Map([['saved', { number: 1, parent: null }]]);
  const rows = () => describeSteps(timeline, null, revisions);
  assert.equal(rows()[0].label, 'Linked Rates.rate');
  assert.match(rows()[0].status, /Kept revision 1/);
  timeline.append({ document: { order: ['title'], title } });
  assert.equal(rows()[0].label, 'Unlinked Rates.rate');
  timeline.append({ document: linked, revision: 'saved' });
  assert.equal(rows()[0].label, 'Revision opened');
  assert.equal(rows()[2].label, 'Linked Rates.rate');
});

test('review compares the same IDs and keeps additions, removals and changed roles', () => {
  const rule = { role: 'function', name: 'round', text: 'n => Math.round(n)' };
  const before = new Map([['same', rule], ['gone', rule], ['changed', rule]]);
  const after = new Map([['same', { ...rule }], ['fresh', rule],
    ['changed', { ...rule, role: 'calculation' }]]);
  const [added, changed, removed] = changedEntries(before, after);
  assert.equal(added.label, 'Added function round');
  assert.equal(changed.label, 'Changed function round → calculation round');
  assert.equal(removed.label, 'Removed function round');
  const left = lineReview(removed, 'Approved', 'Proposed').pairs[0];
  const right = lineReview(added, 'Approved', 'Proposed').pairs[0];
  assert.equal(left.added.hidden, '');
  assert.equal(left.before, rule.text);
  assert.equal(right.removed.hidden, '');
  assert.equal(right.after, rule.text);
  assert.deepEqual(changedEntries(before, structuredClone(before)), []);
});

test('separated line changes keep their line numbers and optional full context', () => {
  const old = { text: 'same\nold\nextra\nkeep\nold again\nend' };
  const current = { text: 'same\nnew\nkeep\nnew again\nend' };
  const result = lineReview({ old, current }, 'Approved', 'Proposed');
  assert.deepEqual(result.pairs.map(row => [row.before, row.after]),
    [['old', 'new'], ['extra', ''], ['old again', 'new again']]);
  assert.equal(result.pairs[1].added.hidden, '');
  assert.equal(result.pairs[2].left, 'Approved · Removed line 5');
  assert.equal(result.pairs[2].right, 'Proposed · Added line 4');
  assert.equal(result.before, old.text);
  assert.equal(result.after, current.text);
  const huge = { text: 'x\n'.repeat(1000) };
  const whole = lineReview({ old, current: huge }, 'Approved', 'Proposed');
  assert.equal(whole.pairs.length, 1);
  assert.equal(whole.pairs[0].after, huge.text);
});

test('inserting and removing references uses names from their own step', () => {
  const key = crypto.randomUUID();
  const entry = { id: 'urn:uuid:' + key, kind: 'text',
    value: { name: 'ticket', text: '0012' } };
  const page = { ...title, retained: [entry] };
  const plain = { id: 'body', kind: 'prose', value: { text: '', annotations: [] } };
  const document = { order: ['title', 'body'], title: page, body: plain };
  const timeline = editSession(document);
  const marker = { range: [0, 1], tag: resultTag(key, crypto.randomUUID()) };
  const placed = { ...plain, value: { text: resultMarker, annotations: [marker] } };
  timeline.append({ document: { ...document, body: placed } });
  assert.equal(latest(timeline).label, 'Inserted ticket in text');
  timeline.record('body', plain);
  assert.equal(latest(timeline).label, 'Removed ticket from text');
  timeline.append({ document: { ...document, title } });
  assert.deepEqual(describeSteps(timeline).map(row => row.label), [
    'Removed text value ticket', 'Removed ticket from text',
    'Inserted ticket in text', 'Opening state'
  ]);
});
