import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { differences, reading } from '../src/history/compare.mjs';
import { editSession } from '../src/history/edits.mjs';
import { describeSteps, mapRows, revisionRows } from '../src/history/map.mjs';

const prose = (text, annotations = []) => ({
  id: 'paragraph', kind: 'prose', value: { text, annotations }
});

test('the active colour follows reopen, including the redo continuation', () => {
  const timeline = editSession({ order: ['paragraph'], paragraph: prose('A') });
  timeline.record('paragraph', prose('A bird'));
  timeline.record('paragraph', prose('A heron'));
  timeline.undo();
  timeline.record('paragraph', prose('A gull'));
  timeline.undo();
  timeline.record('paragraph', prose('A sparrow'));
  timeline.undo();
  const before = structuredClone(timeline.data);
  const palette = new Map();
  const project = reference => describeSteps(timeline, reference, null, palette);
  const rows = project({ edit: 4 });
  assert.equal(rows.length, 5);
  assert.equal(rows.find(row => row.id === '4').status, 'Alternative · Reference');
  assert.equal(rows.find(row => row.id === '5').status, 'Redo');
  assert.equal(rows.find(row => row.id === '2').route['data-fork'], '');
  assert.equal(rows.filter(row => row.route['data-end'] === 'fork').length, 2);
  assert.deepEqual(timeline.data, before);
  const colours = list => new Map(list.map(row => [row.id, row.route['data-track']]));
  const initial = colours(rows);
  assert.equal(new Set(initial.values()).size, 3);
  assert.equal(initial.get('1'), initial.get('2'));
  assert.equal(initial.get('2'), initial.get('5'));
  assert.deepEqual(colours(project()), initial);
  timeline.redo();
  assert.deepEqual(colours(project()), initial);
  timeline.reopen(3);
  const positions = list => list.map(row => [row.id, row.level]);
  assert.deepEqual(positions(project()), positions(rows));
  assert.deepEqual(timeline.data.entries, before.entries);
  const reopened = colours(project());
  assert.equal(reopened.get('3'), initial.get('1'));
  assert.equal(reopened.get('5'), initial.get('3'));
  assert.equal(reopened.get('4'), initial.get('4'));
  assert.equal(new Set(reopened.values()).size, 3);
});

test('each line continues through nested forks and kept revision tips', () => {
  const entries = [null, 1, 2, 2, 4, 4, 2].map((parent, index) =>
    ({ id: index + 1, parent }));
  function tracks(path) {
    const rows = mapRows(entries, path, [], step => ({ id: step.id }));
    return new Map(rows.map(row => [row.id, row.route['data-track']]));
  }
  const active = tracks([1, 2, 4, 6]);
  assert.equal(new Set([1, 2, 4, 6].map(id => active.get(id))).size, 1);
  assert.equal(new Set(active.values()).size, 4);
  const alternative = tracks([1, 2, 3]);
  assert.equal(alternative.get(3), active.get(1));
  assert.equal(alternative.get(4), alternative.get(5));
  assert.notEqual(alternative.get(4), alternative.get(6));
  assert.equal(new Set(alternative.values()).size, 4);
  const positions = path => mapRows(entries, path, [], step => ({ id: step.id }))
    .map(row => [row.id, row.level]);
  assert.deepEqual(positions([1, 2, 4, 6]), positions([1, 2, 3]));
  const tip = tracks([1]);
  assert.notEqual(tip.get(1), tip.get(2));
});

test('switching a nested branch only exchanges the two path colours', () => {
  const entries = [null, 1, 2, 2, 4, 4, 2].map((parent, index) =>
    ({ id: index + 1, parent }));
  const palette = new Map();
  function show(path) {
    const rows = mapRows(entries, path, [], step => ({ id: step.id }), palette);
    return new Map(rows.map(row => [row.id, row.route['data-track']]));
  }
  const first = show([1, 2, 4, 6]);
  const next = show([1, 2, 3]);
  for (const id of [1, 2, 5, 7]) {
    assert.equal(next.get(id), first.get(id));
  }
  assert.equal(next.get(3), first.get(6));
  assert.equal(next.get(6), first.get(3));
  assert.equal(next.get(4), first.get(3));
  assert.deepEqual(show([1, 2, 4, 6]), first);

  const sibling = show([1, 2, 4, 5]);
  assert.equal(sibling.get(6), first.get(5));
  assert.equal(sibling.get(5), first.get(6));
  assert.equal(sibling.get(7), first.get(7));
  assert.equal(sibling.get(3), first.get(3));
  entries.push({ id: 8, parent: 4 });
  const added = show([1, 2, 4, 8]);
  for (const id of [3, 6, 7]) {
    assert.equal(added.get(id), sibling.get(id));
  }
  assert.equal(new Set(added.values()).size, 5);
});

test('compare marked words without confusing repeated text or block identities', () => {
  const left = prose('one one', [{ tag: '<strong>', range: [4, 7], order: 0 }]);
  const right = prose('one one', [{ tag: '<strong>', range: [0, 3], order: 0 }]);
  const extra = { ...left, id: 'extra' };
  const replaced = { ...left, id: 'old' };
  const [changed, added, removed] = differences([left, extra], [right, replaced]);
  assert.equal(changed.label, 'Formatting changed');
  assert.deepEqual(changed.draft, [[0, 3], [4, 7]]);
  const runs = reading(right, changed).pieces;
  assert.equal(runs.map(run => run.text).join(''), 'one one');
  assert.equal(runs[0].style['data-format'], 'strong');
  assert.equal(runs[1].style['data-change'], null);
  assert.equal(added.label, 'Added');
  assert.equal(removed.label, 'Removed');
  assert.deepEqual(differences([left], [structuredClone(left)]), []);
});

test('reading earlier Markdown keeps sources literal and describes deletion', () => {
  const item = { id: 'code', kind: 'markdown', value: { text: '# Days <b>a</b>' } };
  const [change] = differences([], [item]);
  assert.equal(reading(item, change).pieces[0].text, item.value.text);
  assert.equal(reading(item, change).label, 'Removed');
});

test('compact keeps the recent stretch on every branch and a reopened draft', async () => {
  const { planCompaction, compactHistory } = await import('../src/history/compact.mjs');
  const timeline = editSession({ order: ['paragraph'], paragraph: prose('A') });
  const type = value => timeline.record('paragraph', prose(value));
  type('B');
  type('C');
  assert.equal(planCompaction(timeline).removed, 0);
  type('D');
  type('E');
  timeline.current().revision = 'kept';
  type('F');
  type('G');
  timeline.reopen(3);
  type('H');
  type('I');
  type('J');
  timeline.reopen(9);
  type('K');
  type('L');
  timeline.reopen(4);
  const original = structuredClone(timeline.data);
  const { keep } = planCompaction(timeline);
  const { timeline: result, ids } = compactHistory(timeline, keep);
  assert.deepEqual(timeline.data, original);
  assert.deepEqual([...ids.keys()], [1, 3, 4, 5, 6, 7, 9, 10, 11, 12]);
  for (const [before, after] of ids) {
    assert.deepEqual(result.stateAt(after), timeline.stateAt(before));
  }
  assert.equal(result.stateAt().paragraph.value.text, 'D');
  result.redo();
  assert.equal(result.current().revision, 'kept');
  result.reopen(ids.get(12));
  result.undo();
  assert.equal(result.stateAt().paragraph.value.text, 'K');
  result.undo();
  assert.equal(result.stateAt().paragraph.value.text, 'I');
  result.undo();
  assert.equal(result.stateAt().paragraph.value.text, 'C');
  result.reopen(ids.get(7));
  result.record('paragraph', prose('new ending'));
  assert.equal(result.current().parent, ids.get(7));
  assert.equal(result.stateAt(ids.get(12)).paragraph.value.text, 'L');
});

test('remove only an alternative ending up to a fork or kept revision', async () => {
  const { planBranchRemoval, compactHistory } = await import('../src/history/compact.mjs');
  const timeline = editSession({ order: ['paragraph'], paragraph: prose('A') });
  const type = value => timeline.record('paragraph', prose(value));
  type('shared');
  type('first ending');
  timeline.undo();
  type('another fork');
  type('kept');
  timeline.current().revision = 'revision';
  type('change');
  type('unkept ending');
  timeline.reopen(4);
  type('current');
  type('redo');
  timeline.undo();
  const before = structuredClone(timeline.data);
  for (const id of [1, 2, 4, 5, 6, 8, 9, 100]) {
    assert.equal(planBranchRemoval(timeline, id), undefined);
  }
  const plan = planBranchRemoval(timeline, 7);
  assert.equal(plan.removed, 2);
  assert.deepEqual([...plan.keep], [1, 2, 3, 4, 5, 8, 9]);
  const { timeline: result, ids } = compactHistory(timeline, plan.keep);
  assert.deepEqual(timeline.data, before);
  assert.equal(planBranchRemoval(result, ids.get(5)), undefined);
  assert.equal(result.stateAt().paragraph.value.text, 'current');
  result.redo();
  assert.equal(result.stateAt().paragraph.value.text, 'redo');
  const outer = planBranchRemoval(result, ids.get(3));
  assert.equal(outer.removed, 1);
  assert(outer.keep.has(ids.get(2)));
  assert(outer.keep.has(ids.get(4)));
  assert(outer.keep.has(ids.get(5)));
});

test('revision filter carries a hidden elbow and keeps each ending', () => {
  const timeline = editSession({ order: ['paragraph'], paragraph: prose('A') });
  timeline.record('paragraph', prose('A bird'));
  timeline.current().revision = 'urn:mark';
  timeline.record('paragraph', prose('A heron'));
  timeline.record('paragraph', prose('First ending'));
  timeline.reopen(3);
  timeline.record('paragraph', prose('Side branch'));
  timeline.record('paragraph', prose('Other ending'));
  const revisions = new Map([['urn:mark', { number: 1, description: 'First' }]]);
  const rows = describeSteps(timeline, null, revisions);
  const visible = revisionRows(rows);
  assert.deepEqual(visible.map(row => row.id), ['4', '6', '3', '2', '1']);
  assert.equal(visible[1].route['data-end'], 'fork');
  assert.equal(visible[1].route['data-track'], visible[2].route['data-track']);
  assert.equal(rows[1].route['data-end'], null, 'full map keeps its own bend');
  timeline.undo();
  assert.equal(timeline.data.current, 5);
  assert.equal(revisionRows(describeSteps(timeline, null, revisions)).length, 6);
});

test('one map joins a fresh opening to earlier and sibling revisions', () => {
  const timeline = editSession({ order: ['paragraph'], paragraph: prose('A') });
  timeline.current().revision = 'urn:three';
  const revisions = new Map([
    ['urn:one', { number: 1, parent: null }],
    ['urn:two', { number: 2, parent: 'urn:one' }],
    ['urn:three', { number: 3, parent: 'urn:one', description: 'Selected' }]
  ]);
  const rows = describeSteps(timeline, null, revisions);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].description, 'Selected');
  assert.equal(rows[0].label, 'Opening state');
  assert.equal(rows[1].status, 'Alternative · Kept revision 2');
  assert.equal(rows[2].route['data-fork'], '');
  assert.equal(rows[2].route['data-track'], rows[0].route['data-track']);
  assert.equal(timeline.data.entries.length, 1);
  delete timeline.current().revision;
  const draft = describeSteps(timeline, null, revisions, new Map(), 'urn:three');
  assert.equal(revisionRows(draft).length, 4);
  assert.equal(draft.find(row => row.id === '1').status, 'Current');
});

test('History distinguishes new headings, conversions and level changes on forks', () => {
  const title = { id: 'title', kind: 'title', value: { text: 'Quote' } };
  const heading = (id, level) => ({ id, kind: 'heading', level, value: { text: id } });
  const first = heading('Scope', 1);
  const terms = level => heading('Terms', level);
  const details = level => heading('Details', level);
  const paragraph = { id: 'Terms', kind: 'prose', value: { text: 'Terms' } };
  function document(...blocks) {
    const all = [title, first, ...blocks];
    return { order: all.map(block => block.id),
      ...Object.fromEntries(all.map(block => [block.id, block])) };
  }
  const timeline = editSession(document());
  function change(label, ...blocks) {
    timeline.append({ document: document(...blocks) });
    const row = describeSteps(timeline).find(item => item.selection['aria-current']);
    assert.equal(row.label, label);
    assert.equal(row.excerpt, 'Terms');
  }
  change('Added heading 2', terms(2));
  change('Heading 2 → Paragraph', paragraph);
  change('Paragraph → Heading 1', terms(1));
  change('Heading down from 1 to 2', terms(2));
  timeline.append({ document: document(terms(2), details(3)) });
  change('Heading up from 2 to 1', terms(1), details(2));
  timeline.undo();
  change('Removed heading 2', details(2));
  const alternative = describeSteps(timeline).find(row => row.status === 'Alternative');
  assert.equal(alternative.label, 'Heading up from 2 to 1');
});
