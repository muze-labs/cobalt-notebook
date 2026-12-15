import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  changedParts, differenceText, stepChange
} from '../experiments/field-note/comparison.mjs';
import { inlineChanges } from '../experiments/field-note/inline-changes.mjs';
import { example, readNote } from '../experiments/field-note/field-note.mjs';
import { observationParts } from '../experiments/field-note/table.mjs';

test('comparison reports changed values in reading order across branches', () => {
  const { timeline, draft } = readNote(example());
  const cells = observationParts(draft.rows);
  timeline.record('B1', '13');
  timeline.record('ending', { text: 'Thirteen herons.', annotations: [] });
  const reference = timeline.stateAt();
  timeline.undoOnly(2);
  assert.deepEqual(changedParts(timeline.stateAt(), reference, cells), ['B1']);
  timeline.reopen(2);
  timeline.record('code', { text: 'const n = 13;' });
  timeline.record('opening', { text: reference.opening.text, annotations: [] });
  const before = structuredClone(timeline.data);
  const current = timeline.stateAt();
  assert.deepEqual(changedParts(current, reference, cells),
    ['opening', 'code', 'ending']);
  assert.equal(differenceText(current.opening, reference.opening), 'Formatting differs');
  assert.deepEqual(timeline.data, before);
});

test('excerpts show empty values, line breaks and changes after a long prefix', () => {
  assert.equal(differenceText('', '13'), 'Editing “(empty)” · Read-only “13”');
  assert.equal(differenceText('a\nb', 'ab'), 'Editing “a↵b” · Read-only “ab”');
  const prefix = 'birds '.repeat(60) + '🦆';
  const excerpts = differenceText(prefix + '4', prefix + '13');
  assert.match(excerpts, /🦆4.*🦆13/);
  assert.ok(excerpts.length < 80);
});

test('separate edits leave unchanged words, punctuation and emoji unmarked', () => {
  const draft = '🦆 The west bank at sunset.';
  const reference = '🦆 The east bank at sunrise.';
  const changes = inlineChanges(draft, reference);
  assert.deepEqual(changes.draft.map(pair => draft.slice(...pair)), ['west', 'sunset']);
  assert.deepEqual(changes.reference.map(pair => reference.slice(...pair)),
    ['east', 'sunrise']);
  assert.deepEqual(inlineChanges('go!', 'go'), { draft: [[2, 3]], reference: [] });
  assert.deepEqual(inlineChanges('go', 'go!'), { draft: [], reference: [[2, 3]] });
  assert.deepEqual(inlineChanges('const n = 13;', 'const n = 4;'),
    { draft: [[10, 12]], reference: [[10, 11]] });
});

test('compare visible formatting while respecting movement of styled words', () => {
  const bold = { text: 'a bird', annotations: [
    { range: [2, 6], tag: '<strong>', order: 1 }
  ] };
  const moved = { text: 'see a bird', annotations: [
    { range: [6, 10], tag: '<strong>', order: 1 }
  ] };
  assert.deepEqual(inlineChanges(moved, bold), { draft: [[0, 4]], reference: [] });
  assert.deepEqual(inlineChanges(bold, { text: bold.text, annotations: [] }),
    { draft: [[2, 6]], reference: [[2, 6]] });
});

test('very large replacements fall back to the existing part markers', () => {
  assert.deepEqual(inlineChanges('one '.repeat(650), 'two '.repeat(650)),
    { draft: [], reference: [] });
});

test('the chosen step compares with its parent across forks and compaction', () => {
  const { timeline } = readNote(example());
  timeline.record('B1', '13');
  timeline.record('B1', '14');
  timeline.undo();
  timeline.record('B1', '15');
  timeline.mark(4, 'Last count');
  timeline.reopen(3);
  assert.equal(stepChange(timeline, 4).summary, '“13” → “15”');
  assert.equal(stepChange(timeline, 1), null);
  const copy = example();
  copy.rows[0].count = '14';
  const retained = readNote({ ...copy, history: timeline.compact() });
  assert.equal(retained.warning, undefined);
  assert.equal(stepChange(retained.timeline, 4), null);
});

test('step emphasis isolates a deletion or a formatting change', () => {
  const { timeline } = readNote(example());
  const opening = timeline.stateAt().opening;
  timeline.record('opening', { text: opening.text, annotations: [] });
  const emphasis = stepChange(timeline, 2);
  assert.equal(emphasis.summary, 'Formatting changed');
  assert.deepEqual(emphasis.ranges.map(pair => opening.text.slice(...pair)), ['east bank']);
  timeline.record('A1', 'Grey ');
  const deletion = stepChange(timeline, 3);
  assert.equal(deletion.offset, 5);
  assert.deepEqual(deletion.ranges, []);
  assert.match(deletion.summary, /heron/);
});
