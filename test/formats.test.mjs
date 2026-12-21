import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFormats, pageFormat, rememberFormat } from '../src/pages/formats.mjs';

const a4 = '@page { size: A4 portrait; margin: 24mm }';
const letter = '@page { size: letter portrait; margin: 19mm }';

test('update one template design without changing another or an earlier revision', () => {
  const earlier = [a4, letter];
  const changed = a4.replace('24mm', '22mm');
  const designs = rememberFormat(earlier, changed);
  assert.deepEqual(designs, [changed, letter]);
  assert.deepEqual(designs.map(pageFormat), ['A4', 'Letter']);
  assert.deepEqual(earlier, [a4, letter]);
  assert.throws(() => checkFormats([changed, a4], [{}]), /per paper size/);
  assert.throws(() => checkFormats(['@page {size: auto}'], [{}]), /per paper size/);
});

test('a custom style must be available after switching in either direction', () => {
  const lead = '.p-Lead { color: #223344 }';
  const items = [{ stylesheet: a4 + lead }, { paragraph: 'p-Lead' }];
  checkFormats([letter + lead, a4 + lead], items);
  assert.throws(() => checkFormats([a4 + lead, letter], items), /Lead.*Letter/);
  assert.throws(() => checkFormats([a4, letter + lead], [{}]), /Letter.*Lead/);
});
