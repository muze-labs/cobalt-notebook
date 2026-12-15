import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { example, readNote } from '../experiments/field-note/field-note.mjs';
import { beginHistory, documentHistory } from '../experiments/field-note/history.mjs';

function history(data = beginHistory({ A: 'first', B: 'second' })) {
  return documentHistory(JSON.parse(JSON.stringify(data)), () => true);
}

test('grouping ends at a mark, undo or cancellation, including redo', () => {
  const h = history();
  h.record('A', 'one');
  h.record('A', 'one two', true);
  h.mark(2, '');
  h.record('A', 'three', true);
  h.undo();
  assert.equal(h.current().revision, 'Saved revision');
  h.record('B', 'temporary', true);
  h.record('B', 'second', true);
  assert.equal(h.current().revision, 'Saved revision');
  assert.equal(h.data.entries.length, 3);
  assert.equal(h.stateAt().A, 'one two');
  const loaded = history(h.data);
  loaded.redo();
  assert.deepEqual(loaded.stateAt(), { A: 'three', B: 'second' });
  assert.equal(loaded.redo(), undefined);
});

test('undo only the chosen cell and keep the sentence and other cells', () => {
  const { timeline: h } = readNote(example());
  h.record('B1', '8');
  h.record('B2', '11');
  h.record('ending', { text: 'Eight herons', annotations: [] });
  h.undoOnly(2);
  assert.equal(h.stateAt().B1, '2');
  assert.equal(h.stateAt().B2, '11');
  assert.equal(h.stateAt().ending.text, 'Eight herons');
  assert.equal(h.undoOnly(2), undefined);
  h.undo();
  assert.equal(h.stateAt().B1, '8');
  h.redo();
  assert.equal(h.stateAt().B1, '2');
});

test('equal text after a later edit does not make an older edit safe', () => {
  const h = history();
  h.record('A', 'same');
  h.record('A', 'other');
  h.record('A', 'same');
  assert.equal(h.undoOnly(2), undefined);
  assert.equal(h.current().id, 4);
  h.undo();
  h.undo();
  h.record('B', 'branch');
  assert.equal(h.redo(), undefined);
  assert.equal(h.undoOnly(3), undefined);
  assert.equal(h.undoOnly(4), undefined);
  h.reopen(3);
  assert.deepEqual(h.stateAt(), { A: 'other', B: 'second' });
  assert.equal(h.undoOnly(2), undefined);
  assert.equal(h.undoOnly(5), undefined);
  h.undo();
  assert.deepEqual(h.stateAt(), { A: 'same', B: 'second' });
  assert.equal(h.stateAt(5).B, 'branch');
});

test('reopen moves the cursor, preserves redo and branches from that exact step', () => {
  const h = history();
  h.record('A', 'B');
  h.record('A', 'C');
  h.record('A', 'D');
  const before = structuredClone(h.data.entries);
  h.reopen(2);
  assert.equal(h.current().id, 2);
  assert.deepEqual(h.data.entries, before);
  const loaded = history(h.data);
  loaded.undo();
  assert.equal(loaded.current().id, 1);
  loaded.redo();
  loaded.redo();
  assert.equal(loaded.current().id, 3);
  loaded.reopen(2);
  loaded.record('A', 'E', true);
  assert.equal(loaded.current().parent, 2);
  assert.equal(loaded.current().id, 5);
  assert.equal(loaded.redo(), undefined);
  assert.equal(loaded.stateAt(4).A, 'D');
  loaded.reopen(2);
  loaded.redo();
  assert.equal(loaded.current().id, 5);
  loaded.reopen(3);
  loaded.redo();
  assert.equal(loaded.current().id, 4);
  loaded.reopen(2);
  loaded.redo();
  assert.equal(loaded.current().id, 3);
});

test('reopen on another path stops redo at an undecided fork', () => {
  const h = history();
  h.record('A', 'B');
  h.record('A', 'C');
  h.record('A', 'D');
  h.undo();
  h.record('A', 'E');
  h.reopen(1);
  h.record('B', 'another path');
  h.reopen(2);
  assert.equal(h.redo().id, 3);
  assert.equal(h.redo(), undefined);
  assert.equal(h.current().id, 3);
  h.reopen(5);
  assert.equal(h.current().parent, 3);
  assert.equal(h.stateAt(4).A, 'D');
});

test('old restoration steps retain their original meaning', () => {
  const data = beginHistory({ A: 'first', B: 'second' });
  data.entries.push({ id: 2, parent: 1, part: 'A', value: 'edited' });
  data.entries.push({ id: 3, parent: 2, document: data.entries[0].document,
    reopened: 1 });
  data.current = 3;
  const h = history(data);
  assert.equal(h.undoOnly(2), undefined);
  h.undo();
  assert.equal(h.stateAt().A, 'edited');
  h.reopen(3);
  assert.equal(h.stateAt().A, 'first');
  assert.equal(h.data.entries.length, 3);
});

test('compaction keeps earlier, alternate and current states by value', () => {
  const h = history();
  h.record('A', 'discard this draft');
  h.record('A', 'keep this');
  h.record('B', 'variant');
  h.undo();
  h.record('B', 'changed');
  h.mark(1, 'before');
  h.mark(4, 'another way');
  const compact = h.compact();
  assert.equal(h.data.entries.length, 5);
  assert.ok(!JSON.stringify(compact).includes('discard this draft'));
  const loaded = history(compact);
  assert.equal(loaded.undo(), undefined);
  assert.equal(loaded.redo(), undefined);
  assert.deepEqual(loaded.stateAt(), { A: 'keep this', B: 'changed' });
  loaded.reopen(4);
  assert.deepEqual(loaded.stateAt(), { A: 'keep this', B: 'variant' });
  loaded.reopen(1);
  assert.deepEqual(loaded.stateAt(), { A: 'first', B: 'second' });
  assert.equal(loaded.undo(), undefined);
  assert.equal(loaded.redo(), undefined);
  assert.equal(loaded.stateAt(4).B, 'variant');
});

test('legacy drafts keep annotations and changed fields, snapshots do not alias', () => {
  const legacy = example();
  legacy.rows[0].species = 'Little egret';
  const { draft, timeline } = readNote(legacy);
  const old = structuredClone(draft.opening);
  draft.opening.annotations = [];
  timeline.record('opening', draft.opening);
  timeline.mark(2, 'plain');
  const loaded = readNote(JSON.parse(JSON.stringify({
    ...draft, history: timeline.data
  })));
  assert.ok(!loaded.warning);
  loaded.timeline.undo();
  const values = loaded.timeline.stateAt();
  assert.deepEqual(values.opening, old);
  assert.equal(values.A1, 'Little egret');
  values.opening.text = 'rewritten';
  assert.deepEqual(loaded.timeline.stateAt().opening, old);
  loaded.timeline.redo();
  assert.deepEqual(loaded.timeline.stateAt().opening.annotations, []);
});

test('reject inconsistent ancestry, invalid part values and stale replay', () => {
  const { timeline } = readNote(example());
  timeline.record('B1', '4');
  timeline.undo();
  for (const corrupt of [
    h => h.entries[1].parent = 2,
    h => h.entries[1].id = 1,
    h => h.entries[1].value = 7,
    h => h.entries[1].part = 'B100',
    h => h.redo.push(1),
    h => h.current = 9,
    h => h.entries[0].document.opening.annotations[0].range = [-1, 999],
    h => h.entries[0].document.B1 = '0'
  ]) {
    const data = structuredClone(timeline.data);
    corrupt(data);
    const loaded = readNote({ ...example(), history: data });
    assert.match(loaded.warning, /Saving paused/);
    assert.deepEqual(loaded.draft, example());
    assert.equal(loaded.timeline.undo(), undefined);
  }
});
