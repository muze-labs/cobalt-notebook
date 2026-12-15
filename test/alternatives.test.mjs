import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { alternativeOwners, nameAlternative } from '../experiments/field-note/alternatives.mjs';
import { stepLabels } from '../experiments/field-note/step-labels.mjs';
import { ada, ben } from '../experiments/field-note/authors.mjs';
import { checkedHistory, receive, writeCopy } from '../experiments/field-note/copies.mjs';
import {
  checkOffer, offer, reviewOffer, reviewUpdate, shareRevision
} from '../experiments/field-note/contributions.mjs';
import { example, readNote } from '../experiments/field-note/field-note.mjs';

function named(timeline, name, description = '', id = timeline.data.current) {
  const data = nameAlternative(timeline.data, id, name, description);
  return checkedHistory(data, timeline.writer);
}

function labelAt(timeline, id = timeline.data.current) {
  return alternativeOwners(timeline.data.entries).get(id)?.alternative;
}

test('renaming, undo, cancelled typing, a new direction and compaction', () => {
  const first = readNote(example(), ada, true).timeline;
  first.record('B1', '13');
  const more = named(first, '  First count  ');
  assert.equal(first.current().alternative, undefined);
  more.record('B1', '14', true);
  more.record('B1', '13', true);
  more.record('B1', '12');
  assert.equal(labelAt(more).name, 'First count');
  more.undo();
  const renamed = named(more, '', ' Count twice ', 3);
  assert.deepEqual(renamed.data.redo, [3]);
  renamed.record('B1', '11');
  assert.equal(labelAt(renamed), undefined);
  assert.equal(labelAt(renamed, 3).description, 'Count twice');
  assert.equal(renamed.data.entries.length, 4);
  renamed.reopen(3);
  assert.equal(labelAt(renamed).description, 'Count twice');
  assert.deepEqual(renamed.compact().entries.map(step => step.id), [3]);
  assert.equal(renamed.compact().entries[0].alternative.description, 'Count twice');
  const cleared = named(renamed, ' ', '');
  assert.equal(labelAt(cleared), undefined);
  assert.equal(cleared.stateAt().B1, '12');
  assert.doesNotMatch(writeCopy(cleared), /Count twice|continuesAlternative/);
});

test('share only the chosen details and leave a question free of draft labels', () => {
  const first = readNote(example(), ada, true).timeline;
  first.record('B1', '13');
  const original = named(first, 'East', 'Morning');
  original.undo();
  original.record('B1', '9');
  const draft = named(original, 'West', 'Evening');
  const shared = shareRevision(draft, 2);
  assert.deepEqual(shared.history.entries[0].alternative,
    { name: 'East', description: 'Morning' });
  assert.doesNotMatch(JSON.stringify(shared), /West|Evening/);
  const remote = checkedHistory(structuredClone(shared.history), ben);
  remote.record('B1', '12');
  const other = named(remote, 'Recount', 'Duplicate bird');
  const question = offer(other, shared, 'B1', 'Is this right?', undefined, true);
  assert.doesNotMatch(JSON.stringify(question), /Recount|Duplicate bird/);
  const change = offer(other, shared, 'B1', '');
  assert.equal(change.alternative.name, 'Recount');
  const reviewed = reviewOffer(draft, [], change, shared);
  assert.equal(labelAt(reviewed.timeline, reviewed.reference).name, 'Recount');
  assert.equal(labelAt(reviewed.timeline).name, 'West');
  assert.throws(() => checkOffer({ ...change, alternative: { name: 7 } }, shared));
  assert.throws(() => checkOffer({ ...question, alternative: change.alternative }, shared));
});

test('receiving an unnamed correction first leaves the next local edit named', () => {
  const draft = named(readNote(example(), ada, true).timeline, 'Morning');
  const invitation = shareRevision(draft);
  const remote = checkedHistory(structuredClone(invitation.history), ben);
  remote.record('B1', '17');
  const change = offer(remote, invitation, 'B1', '');
  delete change.alternative;
  const { timeline, reference } = reviewOffer(draft, [], change, invitation);
  assert.equal(labelAt(timeline, reference), undefined);
  timeline.record('B1', '11');
  assert.equal(labelAt(timeline).name, 'Morning');
  const update = shareRevision(timeline, timeline.data.current, [invitation]);
  const review = reviewUpdate(remote, invitation, update.id, [invitation, update]);
  assert.equal(labelAt(review.timeline, review.reference).name, 'Morning');
});

test('independently renamed copies retain both labels after renumbering and replay', () => {
  const mine = named(readNote(example(), ada, true).timeline, 'First');
  const other = named(checkedHistory(structuredClone(mine.data), ben), 'Second');
  mine.record('B1', '3');
  other.record('B1', '4');
  other.record('B1', '5');
  const text = writeCopy(other);
  const { timeline, reference } = receive(mine, text);
  assert.equal(reference, 4);
  assert.equal(labelAt(timeline).name, 'First');
  assert.equal(labelAt(timeline, reference).name, 'Second');
  assert.deepEqual(receive(timeline, text).timeline.data, timeline.data);
  const damaged = JSON.parse(text);
  damaged.history.entries[0].alternative.extra = 'not a supported field';
  assert.throws(() => receive(mine, JSON.stringify(damaged)), /copies:/);
  assert.equal(labelAt(mine).name, 'First');
  assert.equal(mine.stateAt().B1, '3');
});

test('a later full copy can name a previously unnamed snapshot', () => {
  const draft = named(readNote(example(), ada, true).timeline, 'First');
  draft.record('B1', '14');
  const invitation = shareRevision(draft);
  delete invitation.history.entries[0].alternative;
  const remote = checkedHistory(invitation.history, ben);
  const { timeline } = receive(remote, writeCopy(draft));
  assert.equal(labelAt(timeline).name, 'First');
  assert.equal(timeline.current().parent, null);
  const chosen = named(timeline, 'My wording');
  const replay = receive(chosen, writeCopy(draft));
  assert.equal(labelAt(replay.timeline).name, 'My wording');
});

test('same local number and name on two devices keep unique edits and human labels', () => {
  const local = named(readNote(example(), ada, true).timeline, 'Morning');
  const remote = checkedHistory(structuredClone(local.data), ben);
  local.record('B1', '13');
  remote.record('B1', '14');
  assert.equal(local.current().id, remote.current().id);
  assert.notEqual(local.current().uid, remote.current().uid);
  const { timeline, reference } = receive(local, writeCopy(remote));
  assert.notEqual(reference, remote.current().id);
  const label = stepLabels(timeline.data.entries);
  assert.equal(label(timeline.data.current), 'Morning · Cell B1 · 13');
  assert.equal(label(reference), 'Morning · Cell B1 · 14');
  const snapshot = shareRevision(timeline, reference).history.entries[0];
  assert.equal(snapshot.uid, remote.current().uid);
  assert.equal(receive(timeline, writeCopy(remote)).added, 0);
});

test('legacy revision numbers stay out of labels without rewriting history', () => {
  const timeline = readNote(example(), ada, true).timeline;
  timeline.record('B1', '13');
  timeline.mark(2, 'Revision #2');
  const before = writeCopy(timeline);
  const label = stepLabels(timeline.data.entries);
  assert.equal(label(2), 'Cell B1 · 13');
  assert.equal(writeCopy(timeline), before);
});
