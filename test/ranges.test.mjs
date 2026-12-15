import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, checkpoint } from '../experiments/calculation/ranges.mjs';

const text = 'The old man walked home.';
const t = { source: 'writer', revision: 'r12', block: 'A', range: [4, 11] };
const history = (steps, sourceText = text) => ({
  source: 'writer',
  revision: 'r12',
  lengths: { A: sourceText.length, B: 8 },
  steps
});
const step = (...changes) => ({
  revision: 'r13',
  parent: 'r12',
  block: 'A',
  changes
});
const next = (...changes) => ({
  revision: 'r14',
  parent: 'r13',
  block: 'A',
  changes
});
const insert = (at, text) => ({ insert: at, text });
const cut = (a, b) => ({ cut: [a, b] });
const replace = (a, b, text) => ({ replace: [a, b], text });
const replay = (...changes) => resolve(t, history([step(...changes)]));
const worked = step(insert(0, 'Yesterday, '), cut(11, 12), insert(11, 't'));

// Materialise the source separately. The resolver only receives block lengths.
function change(s, op) {
  if (op.format) {
    return s;
  }
  const [a, b] = op.cut ?? op.replace ?? [op.insert, op.insert];
  return s.slice(0, a) + (op.text ?? '') + s.slice(b);
}
function check(p, status, range, source, expected) {
  assert.equal(p.status, status);
  assert.deepEqual(p.range, range);
  assert.equal(p.review, status !== 'unchanged');
  assert.ok(p.reason);
  if (range) {
    assert.equal(source.slice(...range), expected);
  }
}
function unresolved(p, why) {
  check(p, 'unresolved', null);
  assert.match(p.reason, why);
  assert.equal(p.candidate, null);
}

// Section 5, row 8 first. Identical strings cannot identify an occurrence.
test('08 duplicate text · only the second go is marked', () => {
  const marked = { ...t, range: [3, 5] };
  for (const [op, status, range] of [
    [cut(0, 3), 'unchanged', [0, 2]],
    [cut(2, 5), 'deleted', null]
  ]) {
    const after = change('go go', op);
    assert.equal(after, 'go');
    check(
      resolve(marked, history([step(op)], 'go go')),
      status,
      range,
      after,
      'go'
    );
  }
});

for (const [name, ops, status, range, words] of [
  ['01 left edge', [insert(4, 'very ')], 'unchanged', [9, 16], 'old man'],
  ['02 right edge', [insert(11, '!')], 'unchanged', [4, 11], 'old man'],
  ['03 inside', [insert(8, 'wise ')], 'modified', [4, 16], 'old wise man'],
  ['04 remove prefix', [cut(4, 8)], 'partial', [4, 7], 'man'],
  [
    '05 unrelated reinsertion',
    [cut(4, 11), insert(4, 'old man')],
    'deleted',
    null
  ],
  ['06 UTF-16', [insert(0, '🙂')], 'unchanged', [6, 13], 'old man'],
  ['07 formatting', [{ format: [8, 11] }], 'unchanged', [4, 11], 'old man']
]) {
  test(name, () => {
    const p = replay(...ops);
    check(p, status, range, ops.reduce(change, text), words);
    assert.equal(p.layoutDirty, true);
    assert.equal(p.candidate, null);
  });
}

test('09 ordered r12 → r13 → r14 including inverse offset shift', () => {
  const steps = [worked, next(cut(0, 11))];
  const after = worked.changes.reduce(change, text);
  assert.equal(after, 'Yesterday, the old man walked home.');
  check(
    resolve(t, history(steps), 'r13'),
    'unchanged',
    [15, 22],
    after,
    'old man'
  );
  check(
    resolve(t, history(steps)),
    'unchanged',
    [4, 11],
    after.slice(11),
    'old man'
  );
});
test('10 missing step or competing successors require a decision, with no writes', () => {
  const alt = { ...step(cut(4, 11)), revision: 'other' };
  const fork = history([worked, alt]);
  const before = structuredClone({ t, fork });
  unresolved(resolve(t, history([next(cut(0, 11))]), 'r14'), /missing parent/);
  unresolved(resolve(t, history([next(cut(0, 11))])), /missing parent/);
  unresolved(resolve(t, fork), /Competing/);
  assert.equal(resolve(t, fork, 'other').status, 'deleted');
  assert.deepEqual(resolve(t, fork, 'r13').range, [15, 22]);
  assert.deepEqual({ t, fork }, before);
});
test('11 reordering and edits to another block preserve block identity', () => {
  const move = { revision: 'r13', parent: 'r12', order: ['B', 'A'] };
  const p = resolve(t, history([move, { ...next(cut(0, 8)), block: 'B' }]));
  check(p, 'unchanged', [4, 11], text, 'old man');
  assert.equal(p.target.block, 'A');
  assert.equal(p.layoutDirty, true);
});
test('12 read-only source · integration boundary with independent notes and collection', () => {
  // The host simulates permissions. Resolution has no edit or permission API.
  const source = Object.freeze({ text, revision: 'r12' });
  const read = () => source.text;
  assert.throws(() => {
    source.text = 'changed';
  }, TypeError);
  const notes = [],
    entries = [];
  const bookmark = Object.freeze({ ...t, range: Object.freeze([...t.range]) });
  entries.push({ target: bookmark });
  notes.push({ owner: 'Reader', target: bookmark, body: 'Which person?' });
  check(
    resolve(entries[0].target, history([], read())),
    'unchanged',
    [4, 11],
    read(),
    'old man'
  );
  assert.equal(notes[0].target, bookmark);
  assert.equal(read(), text);
});

test('an exact replacement is a candidate only, even when the words match', () => {
  for (const word of ['old man', 'visitor']) {
    const p = replay(replace(4, 11, word));
    check(p, 'deleted', null);
    assert.deepEqual(p.candidate, [4, 4 + word.length]);
  }
  assert.deepEqual(
    replay(replace(4, 11, 'he'), insert(0, '!')).candidate,
    [5, 7]
  );
  assert.equal(replay(replace(4, 11, 'he'), cut(4, 5)).candidate, null);
});
test('new characters cannot keep the original alive', () => {
  const ops = [insert(8, 'wise '), cut(4, 8), cut(9, 12)];
  assert.equal(ops.reduce(change, text), 'The wise  walked home.');
  check(replay(...ops), 'deleted', null);
  check(
    resolve(t, history([step(cut(4, 11)), next(insert(4, 'old man'))])),
    'deleted',
    null
  );
});
test('Harbour · same edit, different fates for passage and pinned note', () => {
  const prefix = 'Pieter looked at the tide. ',
    line = '“We leave tomorrow.”',
    s = prefix + line;
  const a = s.indexOf('tomorrow'),
    b = a + 8;
  const passage = { ...t, range: [prefix.length, s.length] };
  const note = { owner: 'Sam', target: { ...t, range: [a, b] } };
  const saved = structuredClone(note);
  const op = replace(a, b, 'tonight'),
    h = history([step(op)], s);
  check(
    resolve(passage, h),
    'modified',
    [prefix.length, s.length - 1],
    change(s, op),
    '“We leave tonight.”'
  );
  const p = resolve(note.target, h);
  check(p, 'deleted', null);
  assert.equal(change(s, op).slice(...p.candidate), 'tonight');
  assert.deepEqual(note, saved);
});
test('Requirement 7 · two replacements, evidence pinned to 30 days', () => {
  const s = 'Keep the records for 30 days.',
    at = s.indexOf('30');
  const testResult = {
    owner: 'Jo',
    target: { ...t, range: [0, s.length] },
    passed: true
  };
  const saved = structuredClone(testResult);
  const ops = [replace(at, at + 2, '90'), replace(at, at + 2, '120')];
  const h = history([step(ops[0]), next(ops[1])], s);
  check(
    resolve(testResult.target, h),
    'modified',
    [0, s.length + 1],
    ops.reduce(change, s),
    'Keep the records for 120 days.'
  );
  assert.deepEqual(testResult, saved);
});
test('cached intermediate state preserves flags, survivors and candidate identity', () => {
  for (const [first, last] of [
    [worked, next(cut(0, 11))],
    [step(cut(4, 11)), next(insert(4, 'old man'))],
    [step(insert(8, 'x')), next(cut(4, 8), cut(5, 8))],
    [step(replace(4, 11, 'visitor')), next(insert(0, 'A '))],
    [step(cut(4, 6)), next(insert(5, 'a'))]
  ]) {
    const initial = checkpoint(t, history([first]));
    const expected = resolve(t, history([first, last]));
    assert.deepEqual(initial.follow([last]).result, expected);
    assert.deepEqual(initial.follow([last]).result, expected);
    assert.deepEqual(initial.result, resolve(t, history([first])));
  }
});
test('invalid input, cycles and incomplete history give no provisional range', () => {
  for (const [h, pattern] of [
    [{ ...history([]), source: 'other' }, /source/],
    [{ ...history([]), revision: 'wrong' }, /revision/],
    [history([{ ...worked, source: 'other' }]), /source/],
    [history([{ ...worked, revision: 'r12' }]), /cyclic/],
    [history([{ ...worked, block: 'unknown' }]), /block/],
    [history([worked, worked]), /Duplicate/],
    [history([step(cut(4, 3))]), /cut/],
    [history([step(cut(0, 7), insert(24, '!'))]), /position/],
    [history([step({ cut: [0, 1], insert: 1, text: 'a' })]), /ambiguous/],
    [history([step({ rewrite: 'all' })]), /Unsupported/],
    [history([step({ format: [4, 300] })]), /formatting/],
    [history([{ revision: 'r13', parent: 'r12', order: ['B', 'B'] }]), /order/],
    [history([step(replace(4, 11, ''))]), /insertion/]
  ]) {
    unresolved(resolve(t, h), pattern);
  }
  const cycle = history([{ ...worked, parent: 'r14' }, next(cut(0, 1))]);
  unresolved(resolve(t, cycle, 'r14'), /Cycle/);
  for (const range of [
    [6, 6],
    [1.5, 4],
    [-1, 1],
    [1, 30]
  ]) {
    unresolved(resolve({ ...t, range }, history([])), /range/);
  }
});

test('exhaustive short histories · tagged characters give an independent reference', () => {
  let cases = 0;
  function visit(chars, ops) {
    if (ops.length) {
      // Membership travels on each character. Inserted characters have no original ID.
      const members = chars.filter(c => c.inside);
      const originals = members.filter(c => c.original);
      const start = chars.findIndex(c => c.inside);
      const expected = originals.length
        ? [start, start + members.length]
        : null;
      const p = resolve(
        { ...t, range: [1, 4] },
        history([step(...ops)], 'abcde')
      );
      assert.deepEqual(p.range, expected);
      assert.equal(p.status === 'deleted', !originals.length);
      cases++;
    }
    if (ops.length === 3) {
      return;
    }
    for (let i = 0; i <= chars.length; i++) {
      const inside = !!(chars[i - 1]?.inside && chars[i]?.inside);
      visit(
        [...chars.slice(0, i), { inside, original: false }, ...chars.slice(i)],
        [...ops, insert(i, 'x')]
      );
      for (let j = i + 1; j <= chars.length; j++) {
        visit([...chars.slice(0, i), ...chars.slice(j)], [...ops, cut(i, j)]);
      }
    }
  }
  visit(
    Array.from('abcde', (_, i) => ({ inside: i > 0 && i < 4, original: true })),
    []
  );
  assert.ok(cases > 1000);
  console.log(cases, 'short histories');
});
