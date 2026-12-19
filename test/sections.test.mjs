import test from 'node:test';
import assert from 'node:assert/strict';
import {
  closeGaps, previousLevel, setLevel, validLevels
} from '../src/blocks/sections.mjs';
import {
  readStyles, writeStyles, styleName, validLayout
} from '../src/pages/styles.mjs';

function documentWith(...levels) {
  return [{ kind: 'title' }, ...levels.map((level, id) => level
    ? { id, kind: 'heading', level } : { id, kind: 'prose' })];
}

function levels(items) {
  return items.slice(1).map(item => item.level ?? 0);
}

test('descend one step, return any number of steps', () => {
  const items = documentWith(1, 2, 0, 3, 0, 1);
  assert(validLevels(items));
  assert.equal(previousLevel(items, 5), 3);
  assert.deepEqual(levels(setLevel(items, 5, 4)), [1, 2, 0, 3, 4, 1]);
  assert.throws(() => setLevel(items, 3, 4), /sections/);
  assert.throws(() => setLevel(items, 1, 2), /sections/);
  assert(!validLevels(documentWith(1, 0, 3)));
});

test('indent and outdent carry descendants and keep identities and explicit styles', () => {
  const items = documentWith(1, 1, 0, 2, 3, 2, 1);
  items[4].paragraph = 'h-Note';
  const moved = setLevel(items, 2, 2);
  assert.deepEqual(levels(moved), [1, 2, 0, 3, 4, 3, 1]);
  assert.equal(styleName(moved[2]), 'subheading');
  assert.equal(styleName(moved[4]), 'h-Note');
  assert.deepEqual(setLevel(moved, 2, 1), items);
  assert.deepEqual(levels(setLevel(items, 2, 0)), [1, 0, 0, 1, 2, 1, 1]);
  assert.deepEqual(levels(items), [1, 1, 0, 2, 3, 2, 1]);
});

test('a range deletion can remove several parents without separating siblings', () => {
  assert.deepEqual(levels(closeGaps(documentWith(0, 3, 4, 3, 1))), [0, 1, 2, 1, 1]);
});

test('custom selectors round trip, missing references and cross-kind names fail', () => {
  const rules = readStyles('.h-Title { color: #233344 } .p-Body-2 { font-size: 15pt }');
  const items = documentWith(1, 0);
  items[0].stylesheet = writeStyles(rules);
  items[1].paragraph = 'h-Title';
  items[2].paragraph = 'p-Body-2';
  assert(validLayout(items));
  assert.deepEqual(readStyles(items[0].stylesheet), rules);
  items[2].paragraph = 'h-Title';
  assert(!validLayout(items));
  items[2].paragraph = 'p-missing';
  assert(!validLayout(items));
  assert.throws(() => readStyles('.p-foo:hover { color: #233344 }'), /pages/);
});
