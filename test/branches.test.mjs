import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  branchMap, branchRows, referenceSteps, historyView, revealStep, toggleHistory
} from '../experiments/field-note/branches.mjs';

function describe({ id }) {
  return { id, detail: 'Step #' + id, style: {} };
}

test('show the chosen path, redo and saved roots once, even with forks', () => {
  // 1 → 2 → 3, 2 → 4, 1 → 5 → 6, and a disconnected revision.
  const entries = [null, 1, 2, 2, 1, 5, null].map((parent, index) =>
    ({ parent, id: index + 1 }));
  const tree = branchMap(entries, [1, 5], [6]);
  const rows = branchRows(tree, new Set(), describe);
  const steps = rows.filter(row => !row.toggle);
  assert.deepEqual(steps.map(row => row.id), [6, 5, 3, 4, 2, 1, 7]);
  assert.equal(tree.count, 2);
  assert.equal(rows.find(row => row.toggle && row.id === 2).origin,
    'From Edit · 3 steps');
  const folded = branchRows(tree, new Set([2]), describe);
  assert.deepEqual(folded.filter(row => !row.toggle).map(row => row.id),
    [6, 5, 1, 7]);
  assert.equal(folded.find(row => row.toggle).toggle['aria-expanded'], 'false');
});

test('only the latest step on each visible path offers details, including Redo', () => {
  const entries = [null, 1, 2, 1, 4, 4, null].map((parent, i) =>
    ({ parent, id: i + 1 }));
  entries[1].alternative = { name: 'First count', description: '' };
  entries[2].continuesAlternative = true;
  const map = branchMap(entries, [1, 2], [3]);
  const actions = folded => branchRows(map, folded, describe)
    .filter(row => row.edit?.hidden === null)
    .map(row => [row.id, row.action, row.alternative]);
  assert.deepEqual(actions(new Set([4, 7])), [[3, 'Edit details', 'First count']]);
  assert.deepEqual(actions(new Set()), [
    [3, 'Edit details', 'First count'], [5, 'Add details', ''],
    [6, 'Add details', ''], [7, 'Add details', '']
  ]);
});

test('a folded branch never conceals a step that becomes current or redo', () => {
  const entries = [null, 1, 1, 2].map((parent, index) =>
    ({ parent, id: index + 1 }));
  const tree = branchMap(entries, [1, 2], [4]);
  const rows = branchRows(tree, new Set([2, 3]), describe);
  assert.deepEqual(rows.filter(row => !row.toggle).map(row => row.id), [4, 2, 1]);
  assert.equal(rows.find(row => row.toggle).origin, 'From Edit · 1 step');
});

test('switching compacted roots keeps later descendants and forks visible', () => {
  const entries = [null, null, 1, 3, 3, 2].map((parent, index) =>
    ({ parent, id: index + 1 }));
  const tree = branchMap(entries, [2, 6], []);
  const rows = branchRows(tree, new Set(), describe);
  const steps = rows.filter(row => !row.toggle);
  assert.deepEqual(steps.map(row => row.id), [6, 2, 4, 5, 3, 1]);
  assert.equal(rows.find(row => row.toggle).origin, 'From Edit · 1 step');
});

test('each fork keeps its colour across cursor changes and folding', () => {
  const entries = [{ id: 1, parent: null }];
  for (let id = 2; id <= 13; id++) {
    entries.push({ id, parent: 1 });
  }
  entries.push({ id: 14, parent: 2 }, { id: 15, parent: 2 });
  entries.push({ id: 16, parent: 14 });

  function tracks(current, folded = []) {
    const tree = branchMap(entries, [1, current], []);
    const rows = branchRows(tree, new Set(folded), describe);
    const colours = new Map();
    for (const row of rows) {
      const colour = row.style['data-track'];
      if (colours.has(row.id)) {
        assert.equal(colour, colours.get(row.id));
      }
      colours.set(row.id, colour);
    }
    return colours;
  }

  const original = tracks(13);
  assert.equal(new Set(original.values()).size, 15);
  assert.equal(original.get(16), original.get(14));
  assert.deepEqual(tracks(6), original);
  const remaining = new Map(original);
  remaining.delete(5);
  remaining.delete(9);
  assert.deepEqual(tracks(13, [5, 9]), remaining);
  entries.push({ id: 17, parent: 1 });
  const extended = tracks(17);
  for (const [id, colour] of original) {
    assert.equal(extended.get(id), colour);
  }
});

test('reference travel follows direct links even on an inactive track', () => {
  const entries = [null, 1, 2, 1, 2, 2, 5, null].map((parent, index) =>
    ({ parent, id: index + 1 }));
  const rows = branchRows(branchMap(entries, [1, 4], []), new Set(), describe);
  const buttons = referenceSteps(entries, 2);
  assert.deepEqual(buttons.map(item => item.step.id), [1, 3, 5, 6]);
  assert.equal(buttons[0].direction, 'previous');
  for (const { step, colour, direction } of buttons.slice(1)) {
    assert.equal(direction, 'next');
    const row = rows.find(row => row.id === step.id && !row.toggle);
    assert.equal(colour, row.style['data-track']);
  }
  assert.deepEqual(referenceSteps(entries, 8), []);
  assert.deepEqual(referenceSteps(entries, 99), []);
});

test('merge paths use the source colour through folds and alternate paths', () => {
  // 1 → 2 → 3, 1 → 4 → 5 takes 3, 6 merges 3. Continue 3 to 7, merge again.
  const entries = [null, 1, 2, 1, 4, 5, 3, 6].map((parent, i) =>
    ({ parent, id: i + 1 }));
  entries[4].taken = 3;
  entries[5].merged = 3;
  entries[7].merged = 7;

  const tree = branchMap(entries, [1, 4, 5, 6, 8], []);
  const rows = branchRows(tree, new Set(), describe);
  const step = id => rows.find(row => !row.toggle && row.id === id);
  const ends = (row, kind = 'merge') => row.joins
    .filter(join => join.line['data-link'] === kind)
    .map(join => join.line['data-bend']);
  assert.deepEqual(ends(step(5), 'take'), ['top']);
  assert.deepEqual(ends(step(7), 'take'), ['through']);
  assert.deepEqual(ends(step(3), 'take'), ['bottom']);
  assert.equal(step(3).transfers[0].id, 5);
  assert.equal(step(5).transfers[0].id, 3);
  assert.ok(step(5).joins.at(-1).line.style.endsWith(step(3).style['data-track']));
  assert.deepEqual(ends(step(8)), ['top']);
  assert.deepEqual(ends(step(6)), ['top', 'through']);
  assert.deepEqual(ends(step(5)), ['through', 'through']);
  assert.deepEqual(ends(step(3)), ['bottom']);
  assert.deepEqual(ends(step(7)), ['through', 'bottom']);
  assert.deepEqual(ends(rows.find(row => row.toggle)), ['through', 'through']);
  assert.match(step(3).detail, /Merged into Merged changes/);
  assert.notEqual(step(6).joins[0].line.style, step(6).joins[1].line.style);
  assert.ok(step(6).joins[0].line.style.endsWith(step(3).style['data-track']));

  const closed = branchRows(tree, new Set([2]), describe);
  const header = closed.find(row => row.toggle);
  assert.deepEqual(ends(header), ['bottom', 'bottom']);
  assert.deepEqual(ends(header, 'take'), ['bottom']);
  assert.match(header.origin, /Taken into Edit/);
  assert.match(header.origin, /Merged into Merged changes.*Merged into Merged changes/);

  const other = branchMap(entries, [1, 2, 3, 7], []);
  const hidden = branchRows(other, new Set([4]), describe);
  assert.match(hidden.find(row => row.toggle).origin, /Took change from Edit/);
  assert.match(hidden.find(row => row.toggle).origin, /Merged Edit.*Merged Edit/);
  assert.deepEqual(ends(hidden.find(row => row.id === 7)), ['top']);
});

const initial = { visible: [], expanded: [], full: false };

function visibleSteps(map, options = initial) {
  const { rows } = historyView(map, options, describe);
  return rows.filter(row => !row.toggle).map(row => row.id);
}

test('show the current stretch, redo and forks back to the start', () => {
  const entries = [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 11, 12]
    .map((parent, i) => ({ id: i + 1, parent, revision: [3, 7, 12].includes(i + 1) }));
  const main = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const map = branchMap(entries, main, []);
  assert.deepEqual(visibleSteps(map), [10, 9, 8, 7, 4, 3, 1]);
  const undone = branchMap(entries, main.slice(0, 8), [10, 9]);
  assert.deepEqual(visibleSteps(undone), visibleSteps(map));
  const earlier = branchMap(entries, main.slice(0, 6), [10, 9, 8, 7]);
  assert.deepEqual(visibleSteps(earlier), [10, 9, 8, 7, 6, 5, 4, 3, 1]);
  const side = branchMap(entries, [1, 2, 3, 4, 11, 12, 13], []);
  assert.deepEqual(visibleSteps(side), [13, 12, 4, 3, 1]);
  const toggled = toggleHistory(side, initial, new Set([5]), '5');
  assert.deepEqual(visibleSteps(side, toggled), [13, 12, 10, 9, 8, 7, 6, 5, 4, 3, 1]);
  const fork = branchMap(entries, [1, 2, 3, 4], []);
  assert.deepEqual(visibleSteps(fork), [4, 3, 1]);
  assert.equal(historyView(fork, initial, describe).choices.length, 3);
});

test('one jump into 400 edits reveals just the missing stretch or route', () => {
  const entries = Array.from({ length: 400 }, (_, i) => ({
    id: i + 1, parent: i < 300 ? i || null : 150,
    revision: [100, 200, 299].includes(i + 1)
  }));
  const path = entries.slice(0, 300).map(step => step.id);
  const map = branchMap(entries, path, []);
  const before = structuredClone(entries);
  const summary = historyView(map, initial, describe);
  assert.deepEqual(visibleSteps(map), [300, 299, 200, 150, 100, 1]);
  assert.equal(summary.choices.length, 101);
  assert.equal(summary.rows.filter(row => row.style['data-kind'] === 'branch').length, 1);
  const revealed = revealStep(map, initial, 356);
  const partial = historyView(map, revealed, describe);
  assert.equal(partial.shown, 2);
  assert.equal(partial.rows.filter(row => row.style['data-kind'] === 'branch').length, 2);
  assert.deepEqual(visibleSteps(map, revealed), [300, 299, 200, 356, 150, 100, 1]);
  const steps = visibleSteps(map, revealStep(map, revealed, 224));
  assert.ok(steps.includes(224) && steps.includes(356));
  assert.ok(!steps.includes(158) && !steps.includes(355));
  const full = { ...initial, full: true };
  assert.equal(new Set(visibleSteps(map, full)).size, 400);
  assert.deepEqual(entries, before);
});

test('a change taken from a saved root can still reveal its source', () => {
  const entries = [
    { id: 1, parent: null }, { id: 2, parent: null, revision: 'Kept' },
    { id: 3, parent: 1, taken: 2 }
  ];
  const map = branchMap(entries, [1, 3], []);
  const view = historyView(map, initial, describe);
  const target = view.rows.find(row => row.id === 3);
  assert.equal(target.transfers[0].id, 2);
  assert.equal(target.joins.length, 0);
  const options = revealStep(map, initial, 2);
  const source = historyView(map, options, describe).rows.find(row => row.id === 2);
  assert.equal(source.transfers[0].id, 3);
  assert.equal(source.joins.length, 1);
});
