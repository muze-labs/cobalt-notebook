import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readNote, example, validPart } from '../experiments/field-note/field-note.mjs';
import { receive, writeCopy } from '../experiments/field-note/copies.mjs';
import { candidate, propose } from '../experiments/field-note/reconcile.mjs';
import { documentHistory } from '../experiments/field-note/history.mjs';

const fresh = () => readNote(example()).timeline;
const other = h => receive(fresh(), writeCopy(h)).timeline;

test('a renamed round trip keeps both names, remaps numbers and deduplicates', () => {
  const local = fresh();
  local.record('B1', '13');
  const remote = other(local);
  remote.mark(2, 'Observed');
  local.mark(2, 'First');
  local.record('B1', '4');
  remote.record('B1', '5');
  remote.mark(3, 'Second observer');
  const copy = writeCopy(remote);
  const before = structuredClone(local.data);
  const { timeline, reference, added } = receive(local, copy);
  assert.deepEqual(local.data, before);
  assert.equal(reference, 4);
  assert.equal(added, 1);
  assert.equal(timeline.data.entries[1].revision, 'First');
  assert.deepEqual(timeline.data.entries[1].names, ['Observed']);
  assert.equal(timeline.data.entries[3].revision, 'Second observer');
  const plan = propose(timeline, reference, false);
  assert.equal(plan.rows[0].result, undefined);
  plan.rows[0].result = '4';
  const merged = candidate(timeline, plan);
  assert.deepEqual(receive(merged, copy).timeline.data, merged.data);
  remote.record('A2', 'Duck');
  const next = receive(merged, writeCopy(remote));
  assert.equal(next.added, 1);
  const changes = propose(next.timeline, next.reference, false);
  assert.equal(changes.baseId, 4);
  assert.deepEqual(changes.rows.map(row => row.part), ['A2']);
  const returned = receive(remote, writeCopy(merged));
  assert.equal(returned.timeline.stateAt(returned.reference).B1, '4');
  assert.equal(returned.timeline.data.entries.at(-1).merged, 3);
});

test('reject unrelated, corrupted, inconsistent or active content on a side path', () => {
  const h = fresh();
  h.record('B1', '13');
  assert.throws(() => receive(h, writeCopy(fresh())), /Different notebook/);
  const remote = other(h);
  remote.record('opening', remote.stateAt().opening);
  remote.record('ending', { text: 'X', annotations: [] });
  remote.undo();
  const copy = writeCopy(remote);
  const before = structuredClone(h.data);
  for (const corrupt of [
    entries => entries[1].value = '0',
    entries => entries[2].parent = 3,
    entries => entries[2].value.annotations.push({
      tag: '<a href="javascript:alert(1)">', range: [0, 1], order: 2
    }),
    entries => entries[2].value.paragraphs = [{ id: 'ending', start: 5 }],
    entries => entries[2].uid = entries[0].uid,
    entries => delete entries[1].uid
  ]) {
    const file = JSON.parse(copy);
    corrupt(file.history.entries);
    assert.throws(() => receive(h, JSON.stringify(file)), /copies:/);
    assert.deepEqual(h.data, before);
  }
  assert.throws(() => receive(h, '{'), /copies:/);
});

test('compaction before return preserves identity without inventing a base', () => {
  const h = fresh();
  h.record('B1', '13');
  const remote = other(h);
  h.record('B1', '4');
  remote.record('B1', '5');
  const short = documentHistory(remote.compact(), validPart);
  const { timeline, reference } = receive(h, writeCopy(short));
  assert.equal(propose(timeline, reference, false).baseId, undefined);
  assert.equal(receive(timeline, writeCopy(short)).added, 0);
});
