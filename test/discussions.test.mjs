import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { receive, writeCopy } from '../experiments/field-note/copies.mjs';
import {
  discussionLinks, linkedSteps, locatePassage, message, readThreads,
  sameTarget, selectedPassage, targets
} from '../experiments/field-note/discussions.mjs';
import { example, readNote, validPart } from '../experiments/field-note/field-note.mjs';
import { documentHistory } from '../experiments/field-note/history.mjs';
import { identify } from '../experiments/field-note/paragraphs.mjs';

function text(value) {
  return { text: value, annotations: [] };
}

function discussion(timeline) {
  const target = targets(timeline.stateAt()).find(item => item.part === 'B1');
  const post = message(text('Counted twice?'), timeline.current().uid);
  return { ...post, target, replies: [] };
}

test('the local editor result keeps the Workbench body fields and escapes HTML', () => {
  const fragment = text('13 < 14');
  fragment.annotations.push({ tag: '<strong>', range: [0, 2], order: 1 });
  const { body } = message(fragment, crypto.randomUUID());
  assert.equal(body.version, 1);
  assert.ok(body.id);
  assert.deepEqual(body.fragment, fragment);
  assert.equal(body.html, '<strong>13</strong> &lt; 14');
  assert.throws(() => message(text('  ')), /Write a message/);
  fragment.annotations[0].tag = '<img>';
  assert.throws(() => message(fragment), /Use bold/);
});

test('a later split removes the live target and leaves the original intact', () => {
  const { timeline } = readNote(example());
  const parts = timeline.stateAt();
  const original = targets(parts)[0];
  const changed = text('First line\n' + parts.opening.text);
  identify('opening', parts.opening, changed, 0, 11);
  const moved = targets({ ...parts, opening: changed })[1];
  assert.ok(sameTarget(moved, original));
  assert.equal(moved.quote, original.quote);
  const split = text(changed.text.replace('We reached', 'We\nreached'));
  identify('opening', changed, split, 13, 14);
  assert.ok(!targets({ ...parts, opening: split }).some(t => sameTarget(t, original)));
  assert.equal(original.start, 0);
});

test('reject misdirected layers, broken replies, duplicate IDs and invalid targets', () => {
  const { timeline } = readNote(example());
  const root = discussion(timeline);
  const notebook = timeline.data.notebook;
  const layer = { notebook, threads: [root] };
  assert.deepEqual(readThreads(undefined, notebook), []);
  assert.throws(() => readThreads(layer, crypto.randomUUID()));
  assert.throws(() => readThreads({ notebook, threads: [root, root] }, notebook));
  const reply = message(text('Yes'), timeline.current().uid);
  root.replies.push(reply);
  assert.throws(() => readThreads(layer, notebook));
  reply.parent = root.body.id;
  assert.deepEqual(readThreads(layer, notebook), [root]);
  root.target.paragraph = 'opening';
  assert.throws(() => readThreads(layer, notebook));
});

test('follow messages across a fork and remapped step numbers after import', () => {
  const { timeline } = readNote(example());
  timeline.record('B1', '13');
  const thread = discussion(timeline);
  timeline.finish();
  timeline.record('B1', '12');
  const reply = message(text('Removed duplicate'), timeline.current().uid);
  thread.replies.push({ ...reply, parent: thread.body.id });
  timeline.undo();
  timeline.record('B1', '11');
  thread.resolved = timeline.current().uid;
  const before = writeCopy(timeline);
  const links = discussionLinks([thread]);
  assert.equal(links.size, 3);
  assert.ok(links.get(reply.step).has(thread.body.id));
  assert.deepEqual(linkedSteps(timeline, [thread]).map(s => s.id), [2, 3]);
  timeline.mark(2, 'First count');
  assert.deepEqual(linkedSteps(timeline, [thread]).map(s => s.id), [3]);
  const retained = documentHistory(timeline.compact(new Set(links.keys())), validPart);
  assert.equal(retained.stateAt(3).B1, '12');
  assert.doesNotMatch(writeCopy(retained), /Removed duplicate|Counted twice/);
  const released = documentHistory(timeline.compact(), validPart);
  assert.equal(linkedSteps(released, [thread]).length, 0);
  const returned = receive(released, before).timeline;
  const [restored] = linkedSteps(returned, [thread]);
  assert.equal(restored.uid, reply.step);
  assert.notEqual(restored.id, 3);
  assert.equal(returned.stateAt(restored.id).B1, '12');
  assert.equal(returned.stateAt().B1, '11');
});

test('selection offsets survive repeated words and an excerpt shorter than the range', () => {
  const { timeline } = readNote(example());
  const parts = timeline.stateAt();
  parts.opening = text('same same ' + 'abc'.repeat(60));
  const options = targets(parts);
  const focus = { part: 'opening', paragraph: 'opening', start: 5, end: 9 };
  const second = selectedPassage(parts, options, focus);
  assert.equal(second.start, 5);
  assert.equal(second.quote, 'same');
  const long = selectedPassage(parts, options, { ...focus, end: 180 });
  assert.equal(long.quote.length, 120);
  assert.equal(long.end, 180);
  assert.equal(selectedPassage(parts, options, { ...focus, end: 5 }), undefined);
  assert.equal(selectedPassage(parts, options, { ...focus, paragraph: 'old' }), undefined);
});

test('locate only inside the surviving paragraph and avoid ambiguous matches', () => {
  const { timeline } = readNote(example());
  const original = text('same same');
  timeline.record('opening', original);
  const target = { ...targets(timeline.stateAt())[0], start: 5, end: 9, quote: 'same' };
  const thread = { step: timeline.current().uid, target };
  function locate() {
    return locatePassage(timeline, thread, {
      id: timeline.current().id, uid: timeline.current().uid,
      targets: targets(timeline.stateAt())
    });
  }
  assert.equal(locate().start, 5);
  const moved = text('same\nsame same');
  identify('opening', original, moved, 0, 5);
  timeline.record('opening', moved);
  assert.equal(locate().start, 10);
  assert.equal(locate().end, 14);
  const edited = { ...moved, text: 'same\nsame same again' };
  timeline.record('opening', edited);
  assert.equal(locate().end, undefined);
  const split = text('same\nsame\n same again');
  identify('opening', edited, split, 9, 10);
  timeline.record('opening', split);
  assert.equal(locate(), undefined);
});
