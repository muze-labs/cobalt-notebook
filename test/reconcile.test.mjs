import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readNote, example, validPart } from '../experiments/field-note/field-note.mjs';
import { candidate, propose, outcome, sharedStep } from '../experiments/field-note/reconcile.mjs';
import { boundaries, identify, lineage } from '../experiments/field-note/paragraphs.mjs';
import { documentHistory } from '../experiments/field-note/history.mjs';

const fresh = () => readNote(example()).timeline;
const prose = text => ({ text, annotations: [] });

test('take just west from a later step and keep my time, count and emphasis', () => {
  const h = fresh();
  const original = h.stateAt().opening;
  h.record('B1', '13');
  h.record('opening', { ...original, text: original.text.replace('east', 'west') });
  h.reopen(1);
  h.record('opening', { ...original, text: original.text.replace('sunrise', 'noon') });
  const before = structuredClone(h.data);
  const plan = propose(h, 3, true);
  const next = candidate(h, plan);
  assert.deepEqual(h.data, before);
  const result = next.stateAt();
  assert.equal(result.B1, '2');
  assert.match(result.opening.text, /west bank just before noon/);
  assert.equal(result.opening.annotations.length, 1);
  assert.equal(result.opening.text.slice(...result.opening.annotations[0].range), 'west bank');
  assert.equal(next.current().taken, 3);
  assert.equal(sharedStep(next.data.entries, 5, 3), 1);
  next.undo();
  assert.deepEqual(next.stateAt(), h.stateAt());
  next.redo();
  const full = candidate(next, propose(next, 3, false));
  assert.equal(full.stateAt().B1, '13');
  assert.deepEqual(full.stateAt().opening, result.opening);
});

test('same word or cell needs a decision, then merge only subsequent work', () => {
  const h = fresh();
  h.record('B1', '4');
  h.record('caption', prose('Two birds.'));
  h.reopen(1);
  h.record('B1', '5');
  h.record('caption', prose('One bird.'));
  const plan = propose(h, 3, false);
  assert.equal(outcome(plan), undefined);
  assert.equal(candidate(h, plan), undefined);
  for (const row of plan.rows) {
    row.result = row.part === 'B1' ? row.mine : row.theirs;
  }
  const merged = candidate(h, plan);
  assert.equal(merged.stateAt().B1, '5');
  assert.equal(merged.stateAt().caption.text, 'Two birds.');
  assert.equal(candidate(merged, propose(merged, 3, false)), undefined);
  merged.reopen(3);
  merged.record('ending', prose('Second trip'));
  merged.reopen(6);
  const later = propose(merged, 7, false);
  assert.equal(later.baseId, 3);
  assert.deepEqual(later.rows.map(row => row.part), ['ending']);
  assert.equal(outcome(later).B1, '5');
  const reload = documentHistory(candidate(merged, later).data, validPart);
  reload.undo();
  assert.deepEqual(reload.stateAt(), merged.stateAt());
  reload.redo();
  assert.equal(reload.stateAt().ending.text, 'Second trip');
});

test('compaction disconnects roots and requires a manual decision', () => {
  const h = fresh();
  h.record('B1', '4');
  h.mark(2, 'four');
  h.record('B1', '8');
  const compact = documentHistory(h.compact(), validPart);
  const plan = propose(compact, 2, false);
  assert.equal(plan.baseId, undefined);
  assert.equal(outcome(plan), undefined);
  assert.equal(candidate(compact, propose(compact, 2, true)), undefined);
});

function change(old, text, before, after, soft) {
  const value = prose(text);
  identify('ending', old, value, before, after, soft);
  assert.ok(validPart('ending', value));
  return value;
}

test('insert around a paragraph, split, join and undo with stable identities', () => {
  const first = prose('AB');
  const before = change(first, '\nAB', 0, 1);
  assert.equal(before.paragraphs[1].id, 'ending');
  const both = change(before, '\nAB\n', 3, 4);
  const edited = change(both, '\nACB\n', 2, 3);
  assert.deepEqual(edited.paragraphs.map(p => p.id), both.paragraphs.map(p => p.id));
  const split = change(edited, '\nAC\nB\n', 3, 4);
  assert.match(lineage('ending', edited, split), /Split · ending → .+ \+ .+/);
  const joined = change(split, edited.text, 4, 3);
  assert.match(lineage('ending', split, joined), /Joined · .+ \+ .+ → .+/);
  assert.notEqual(joined.paragraphs[1].id, 'ending');
  const h = fresh();
  for (const value of [edited, split, joined]) {
    h.record('ending', value);
  }
  h.undo();
  assert.deepEqual(h.stateAt().ending, split);
  h.undo();
  assert.deepEqual(h.stateAt().ending, edited);
  h.redo();
  assert.deepEqual(h.stateAt().ending, split);
  const soft = change(first, 'A\nB', 1, 2, true);
  assert.equal(boundaries('ending', soft).length, 1);
});

test('split versus edit needs review, independent paragraphs can combine', () => {
  const h = fresh();
  const first = prose('AB');
  const pair = change(first, 'A\nB', 1, 2);
  h.record('ending', first);
  h.record('ending', pair);
  h.undo();
  h.record('ending', prose('ABC'));
  assert.equal(outcome(propose(h, 3, false)), undefined);
  h.reopen(3);
  h.record('ending', change(pair, 'AA\nB', 0, 1));
  h.undo();
  h.record('ending', change(pair, 'A\nBB', 2, 3));
  const result = outcome(propose(h, 5, false)).ending;
  assert.equal(result.text, 'AA\nBB');
  assert.deepEqual(result.paragraphs.map(p => p.id), pair.paragraphs.map(p => p.id));
});

test('two competing merge bases require review', () => {
  const h = fresh();
  h.record('B1', '4');
  h.undo();
  h.record('B2', '5');
  const first = candidate(h, propose(h, 2, false));
  first.reopen(2);
  const second = candidate(first, propose(first, 3, false));
  assert.equal(propose(second, 4, false).baseId, undefined);
});
