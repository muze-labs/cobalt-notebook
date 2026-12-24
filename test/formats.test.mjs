import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFormats, pageFormat, rememberFormat, replacePageSource } from '../src/pages/formats.mjs';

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
  const flow = '@page {size: auto}';
  assert.equal(pageFormat(flow), 'Continuous');
  checkFormats([flow, a4, letter], [{}]);
  assert.throws(() => checkFormats([flow, flow], [{}]), /per paper size/);
});

test('a custom style must be available after switching in either direction', () => {
  const lead = '.p-Lead { color: #223344 }';
  const items = [{ stylesheet: a4 + lead }, { paragraph: 'p-Lead' }];
  checkFormats([letter + lead, a4 + lead], items);
  assert.throws(() => checkFormats([a4 + lead, letter], items), /Lead.*Letter/);
  assert.throws(() => checkFormats([a4, letter + lead], [{}]), /Letter.*Lead/);
});

test('edit inactive CSS without switching or publishing a private size', () => {
  const title = { stylesheet: a4, formats: [a4, letter], localFormats: ['Letter'] };
  const draft = letter.replace('letter', 'A5');
  const next = replacePageSource([title], letter, draft);
  assert.equal(next.stylesheet, a4);
  assert.deepEqual(next.formats, [a4, draft]);
  assert.deepEqual(next.localFormats, ['A5']);
  assert.deepEqual(title.formats, [a4, letter]);
  assert.throws(() => replacePageSource([title], letter, a4), /per paper size/);
});

test('reject invalid page CSS and preserve paragraph styles in use', () => {
  const sheet = a4 + '.p-Lead { color: #223344 }';
  const items = [{ stylesheet: sheet }, { paragraph: 'p-Lead' }];
  assert.throws(() => replacePageSource(items, sheet, a4), /still in use/);
  assert.throws(() => replacePageSource(items, sheet, sheet + '{'), /pages:/);
  assert.equal(items[0].stylesheet, sheet);
});
