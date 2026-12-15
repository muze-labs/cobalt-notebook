import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { ada, ben } from '../experiments/field-note/authors.mjs';
import { example, readNote, validPart } from '../experiments/field-note/field-note.mjs';
import { checkedHistory, receive, writeCopy } from '../experiments/field-note/copies.mjs';
import { documentHistory } from '../experiments/field-note/history.mjs';
import { message, targets, readThreads } from '../experiments/field-note/discussions.mjs';
import { candidate, propose } from '../experiments/field-note/reconcile.mjs';
import {
  shareRevision, separateWork, changedParts, offer, reviewOffer, responseOptions, responseTo,
  workingCopy, reviewUpdate
} from '../experiments/field-note/contributions.mjs';

function observe() {
  const local = readNote(example(), ada, true).timeline;
  local.record('B1', 'private count');
  local.undo();
  local.record('B1', '13');
  local.mark(3, 'private explanation');
  local.record('A2', 'private species');
  const invitation = shareRevision(local, 3);
  const remote = checkedHistory(structuredClone(invitation.history), ben);
  const thread = {
    ...message({ text: 'Was one counted twice?', annotations: [] }, remote.current().uid, ben),
    target: targets(remote.stateAt()).find(t => t.part === 'B1'),
    replies: [message({ text: 'private reply', annotations: [] }, remote.current().uid, ben)]
  };
  remote.record('B2', 'private experiment');
  remote.record('B1', '12');
  return { local, remote, invitation, thread };
}

test('disclose one snapshot and a projected change, without revision labels or private replies', () => {
  const { local, remote, invitation, thread } = observe();
  assert.equal(invitation.history.notebook, local.data.notebook);
  assert.equal(invitation.history.entries[0].author, ada);
  assert.deepEqual(changedParts(remote, invitation), ['B1', 'B2']);
  const offered = offer(remote, invitation, 'B1', '', thread);
  assert.equal(offered.text, 'Was one counted twice?');
  assert.equal(offered.value, '12');
  assert.notEqual(offered.id, remote.current().uid);
  assert.doesNotMatch(JSON.stringify({ invitation, offered }), /private/);
  const copy = structuredClone(remote.data);
  const original = structuredClone(local.data);
  const result = reviewOffer(local, [], offered, invitation);
  assert.deepEqual(local.data, original);
  assert.deepEqual(remote.data, copy);
  assert.equal(result.timeline.data.current, original.current);
  assert.equal(result.timeline.stateAt(result.reference).B2, local.stateAt().B2);
  assert.equal(result.timeline.stateAt(result.reference).B1, '12');
  assert.equal(result.timeline.data.entries.at(-1).parent, 3);
  assert.equal(result.threads[0].author, ben);
  assert.equal(result.threads[0].step, local.data.entries[2].uid);
  assert.equal(readThreads({ notebook: original.notebook, threads: result.threads },
    original.notebook).length, 1);
  const again = reviewOffer(result.timeline, result.threads, offered, invitation);
  assert.deepEqual(again.timeline.data, result.timeline.data);
  assert.deepEqual(again.threads, result.threads);
});

test('send only a question, do not add a history step or disclose the proposed count', () => {
  const { local, remote, invitation, thread } = observe();
  const question = offer(remote, invitation, 'B1', '', thread, true);
  assert.ok(!Object.hasOwn(question, 'value'));
  const result = reviewOffer(local, [], question, invitation);
  assert.deepEqual(result.timeline.data, local.data);
  assert.equal(result.reference, undefined);
  assert.equal(result.threads.length, 1);
  assert.throws(() => offer(remote, invitation, 'B1', '',
    { ...thread, step: remote.current().uid }), /does not match/);
});

test('conflicts require a choice and the merger, contributor and founder survive a copy', () => {
  const { local, remote, invitation } = observe();
  local.record('B1', '14');
  const proposed = offer(remote, invitation, 'B1', 'Correction');
  const { timeline, reference } = reviewOffer(local, [], proposed, invitation);
  const plan = propose(timeline, reference, false);
  assert.equal(plan.rows.length, 1);
  assert.equal(candidate(timeline, plan), undefined);
  plan.rows[0].result = '12';
  const merged = candidate(timeline, plan);
  assert.equal(merged.stateAt().A2, 'private species');
  assert.equal(merged.current().author, ada);
  assert.equal(merged.data.entries.at(-2).author, ben);
  merged.mark(reference, 'Ben proposed');
  const back = receive(readNote(example()).timeline, writeCopy(merged)).timeline;
  assert.equal(back.data.founder, ada);
  assert.equal(back.current().merged, reference);
  assert.equal(back.compact().entries.find(entry => entry.id === reference).author, ben);
  assert.equal(back.compact().entries.find(entry => entry.id === reference).markedBy, ada);
  merged.undo();
  assert.equal(merged.stateAt().B1, '14');
});

test('reject missing or substituted bases, a changed author, wrong addressee and unsafe formatting', () => {
  const { local, remote, invitation } = observe();
  const proposal = offer(remote, invitation, 'B1', '');
  const before = structuredClone(local.data);
  for (const fields of [{ to: ben }, { from: ada }, { notebook: crypto.randomUUID() },
    { base: crypto.randomUUID() }, { part: 'code' }, { value: 12 }]) {
    assert.throws(() => reviewOffer(local, [], { ...proposal, ...fields }, invitation));
  }
  const compact = documentHistory(local.compact(), validPart, ada);
  delete compact.data.entries[0].revision;
  const released = documentHistory(compact.compact(), validPart, ada);
  assert.throws(() => reviewOffer(released, [], proposal, invitation), /unavailable/);
  const changed = structuredClone(invitation);
  changed.history.entries[0].document.B1 = '15';
  assert.throws(() => reviewOffer(local, [], proposal, changed));
  const other = JSON.parse(writeCopy(local));
  other.history.entries[0].author = ben;
  assert.throws(() => receive(local, JSON.stringify(other)));
  assert.deepEqual(local.data, before);
  remote.record('opening', { text: 'link', annotations: [
    { tag: '<a href="x">', range: [0, 4], order: 0 }
  ] });
  assert.throws(() => offer(remote, invitation, 'opening', ''), /formatting/);
});

test('starting another work preserves the original and the inherited paragraph identities', () => {
  const { remote } = observe();
  remote.record('opening', { text: 'Paragraph', annotations: [],
    paragraphs: [{ id: crypto.randomUUID(), start: 0 }] });
  const original = structuredClone(remote.data);
  const derived = checkedHistory(separateWork(remote), ben);
  assert.deepEqual(remote.data, original);
  assert.notEqual(derived.data.notebook, original.notebook);
  assert.equal(derived.data.founder, ben);
  assert.equal(derived.data.source.notebook, original.notebook);
  assert.equal(derived.data.source.step, remote.current().uid);
  assert.deepEqual(derived.data.entries, original.entries);
  assert.equal(derived.data.entries[0].author, ada);
  assert.deepEqual(derived.compact().source, derived.data.source);
  assert.equal(JSON.parse(writeCopy(derived)).history.source.founder, ada);
});

test('old data remains unattributed when opened by a simulated writer', () => {
  const legacy = readNote(example()).timeline;
  const loaded = readNote({ ...example(), history: legacy.data }, ada).timeline;
  assert.equal(loaded.current().author, undefined);
  assert.equal(loaded.data.founder, undefined);
  loaded.record('B1', '13');
  assert.equal(loaded.current().author, ada);
});

test('a saved reply and an earlier resolution can travel independently', () => {
  const { local, remote, invitation, thread } = observe();
  const question = offer(remote, invitation, 'B1', '', thread, true);
  const { threads } = reviewOffer(local, [], question, invitation);
  const incoming = threads[0];
  const resolved = local.current().uid;
  const reply = message({ text: 'Confirmed', annotations: [] }, resolved, ada);
  reply.parent = question.id;
  incoming.replies.push(reply, { ...reply, author: ben });
  incoming.resolved = resolved;
  incoming.resolvedBy = ada;
  local.record('B1', 'unrelated newer value');
  const options = responseOptions(local, threads, question);
  assert.deepEqual(options.replies, [reply]);
  assert.equal(responseOptions(local, threads, { ...question, id: crypto.randomUUID() })
    .replies.length, 0);
  assert.throws(() => responseOptions(remote, threads, question));
  const send = (choices, saved = options) => responseTo(local, question, saved,
    { created: reply.created, text: '', ...choices }, crypto.randomUUID());
  const words = send({ text: reply.body.fragment.text });
  assert.equal(words.text, 'Confirmed');
  assert.equal(words.step, undefined);
  assert.equal(words.result, undefined);
  assert.equal(words.resolved, false);
  const status = send({ includeResolution: true });
  assert.equal(status.step, resolved);
  assert.equal(status.result, undefined);
  assert.equal(status.text, '');
  assert.equal(status.resolved, true);
  const both = send({ includeResolution: true, includeResult: true });
  assert.equal(both.result, '13');
  assert.equal(both.step, resolved);
  const compact = documentHistory(local.compact(), validPart, ada);
  const released = responseOptions(compact, threads, question);
  assert.equal(released.step, undefined);
  const unavailable = send({ includeResolution: true, includeResult: true }, released);
  assert.equal(unavailable.step, resolved);
  assert.equal(unavailable.result, undefined);
  incoming.resolved = null;
  assert.ok(!responseOptions(local, threads, question).resolved);
});

test('repeat updates keep the local branch and use the latest merged snapshot', () => {
  const { local, remote, invitation } = observe();
  local.undo();
  const mail = [invitation];
  local.record('B3', 'undisclosed step');
  const hidden = local.current().uid;
  local.record('B3', '40');
  const first = shareRevision(local, local.data.current, mail);
  mail.push(first);
  assert.deepEqual(first.previous, [invitation.history.entries[0].uid]);
  assert.ok(!JSON.stringify(first).includes(hidden));
  assert.doesNotMatch(JSON.stringify(first), /undisclosed|private/);
  const before = structuredClone(remote.data);
  const reviewed = reviewUpdate(remote, invitation, first.id, mail);
  assert.deepEqual(remote.data, before);
  assert.equal(workingCopy(reviewed.timeline, invitation, mail).base, invitation);
  const updated = candidate(reviewed.timeline, propose(reviewed.timeline, reviewed.reference, false));
  assert.equal(updated.current().parent, before.current);
  assert.equal(updated.current().author, ben);
  assert.equal(updated.stateAt().B3, '40');
  assert.equal(updated.stateAt().B2, 'private experiment');
  assert.equal(workingCopy(updated, invitation, mail).base, first);
  updated.undo();
  assert.equal(workingCopy(updated, invitation, mail).base, invitation);
  updated.redo();
  updated.record('B3', '41');
  local.record('A1', 'Heron');
  const second = shareRevision(local, local.data.current, mail);
  mail.push(second);
  const next = reviewUpdate(updated, invitation, second.id, mail);
  assert.equal(next.timeline.data.entries.at(-1).parent, reviewed.reference);
  const plan = propose(next.timeline, next.reference, false);
  assert.equal(plan.baseId, reviewed.reference);
  assert.deepEqual(plan.rows.map(row => row.part), ['A1']);
  const result = candidate(next.timeline, plan);
  assert.equal(result.stateAt().B3, '41');
  assert.equal(result.stateAt().A1, 'Heron');
  assert.equal(workingCopy(result, invitation, mail).base, second);
  assert.deepEqual(reviewUpdate(result, invitation, second.id, mail).timeline.data, result.data);
  const copy = receive(local, writeCopy(result));
  assert.deepEqual(copy.timeline.stateAt(copy.reference), result.stateAt());
  const full = receive(result, writeCopy(local));
  assert.deepEqual(full.timeline.stateAt(full.reference), local.stateAt());
});

test('skip an update without importing its contents or applying it later by accident', () => {
  const { local, remote, invitation } = observe();
  local.undo();
  const mail = [invitation];
  local.record('B3', 'skipped');
  const first = shareRevision(local, local.data.current, mail);
  mail.push(first);
  local.record('B3', '50');
  const latest = shareRevision(local, local.data.current, mail);
  mail.push(latest);
  const { timeline, reference } = reviewUpdate(remote, invitation, latest.id, mail);
  const merged = candidate(timeline, propose(timeline, reference, false));
  assert.doesNotMatch(writeCopy(merged), /skipped/);
  assert.ok(workingCopy(merged, invitation, mail).updates.get(first.id).superseded);
  assert.throws(() => reviewUpdate(merged, invitation, first.id, mail));
  assert.equal(merged.stateAt().B3, '50');
});

test('update refuses an unrelated path, separate work, changed base or missing step', () => {
  const { local, remote, invitation } = observe();
  const mail = [invitation];
  const sibling = shareRevision(local, 2, mail);
  assert.ok(!sibling.previous);
  assert.throws(() => reviewUpdate(remote, invitation, sibling.id, [...mail, sibling]));
  const item = shareRevision(local, local.data.current, mail);
  mail.push(item);
  const fork = checkedHistory(separateWork(remote), ben);
  assert.throws(() => reviewUpdate(fork, invitation, item.id, mail));
  const compact = documentHistory(remote.compact(), validPart, ben);
  assert.throws(() => reviewUpdate(compact, invitation, item.id, mail), /unavailable/);
  const substituted = structuredClone(invitation);
  substituted.history.entries[0].document.B1 = '16';
  assert.throws(() => reviewUpdate(remote, substituted, item.id, mail));
  const before = structuredClone(remote.data);
  const result = reviewUpdate(remote, invitation, item.id, mail);
  item.history.entries[0].document.B2 = '42';
  assert.throws(() => reviewUpdate(result.timeline, invitation, item.id, mail));
  assert.deepEqual(remote.data, before);
});
