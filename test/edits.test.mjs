import test from 'node:test';
import assert from 'node:assert/strict';
import { editSession } from '../src/history/edits.mjs';

test('block undo keeps a later edit elsewhere and respects structural changes', () => {
  const original = { heading: { text: 'Title' }, note: { text: '' } };
  const edits = editSession(original);
  original.heading.text = 'Mutated after opening';
  edits.record('heading', { text: 'Draft' });
  const titleEdit = edits.current().id;
  edits.record('note', { text: 'Body' });
  edits.undoOnly(titleEdit);
  assert.deepEqual(edits.stateAt(), {
    heading: { text: 'Title' }, note: { text: 'Body' }
  });
  const undo = edits.current().id;
  edits.append({ document: { heading: { text: 'Title' } } });
  assert.equal(edits.undoOnly(undo), undefined);
  assert.equal(edits.stateAt().note, undefined);
  edits.undo();
  assert.equal(edits.stateAt().note.text, 'Body');
  edits.redo();
  assert.equal(edits.stateAt().note, undefined);
});

test('returning to the original text within a group preserves redo', () => {
  const edits = editSession({ note: 'before' });
  edits.record('note', 'after');
  edits.undo();
  edits.record('note', 'between', true);
  edits.record('note', 'before', true);
  edits.redo();
  assert.equal(edits.stateAt().note, 'after');
});
