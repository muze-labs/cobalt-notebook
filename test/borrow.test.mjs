import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile as readText } from 'node:fs/promises';
import { ada } from '../experiments/field-note/authors.mjs';
import { createNotebook, deriveNotebook, revise } from '../src/notebook/document.mjs';
import { collect, commonStep, tracks } from '../experiments/borrow/tracks.mjs';
import { compare } from '../experiments/borrow/comparison.mjs';
import { article, readFile, resolve, historyPath } from '../experiments/borrow/reading.mjs';

async function example(name) {
  const url = new URL('../experiments/borrow/' + name + '.ttl', import.meta.url);
  return readFile('same-name.ttl', await readText(url, 'utf8'));
}

test('live links follow either selection while a citation fixes the words', async () => {
  const centre = await example('muze');
  const files = [await example('accessibility-team'), await example('editor-team')];
  const links = centre.notebook.current.links;
  const live = resolve(links.find(link =>
    !link.at && link.target === files[0].notebook.id), files).choices;
  assert.equal(live.length, 2);
  assert.notEqual(live[0].step.markdown, live[1].step.markdown);
  const review = resolve(links.find(link => link.at), files).choices;
  assert.equal(review.length, 2);
  assert.deepEqual(review[0].step, review[1].step);
  assert.match(review[0].step.markdown, /^# When is a file really saved/);
  assert.match(review[0].step.markdown, /## Hand over the file/);
  for (const { file } of live) {
    assert.equal(file.notebook.current.parent, review[0].step.id);
  }
  assert.equal(review[0].file, files[0]);
  assert.equal(review[1].file, files[1]);
});

test('wrong files and missing revisions leave a link unresolved', async () => {
  const centre = await example('muze');
  const file = await example('editor-team');
  const citation = { target: file.notebook.id, at: file.notebook.current.id };
  assert.match(resolve(citation, [centre]).description, /Notebook unavailable/);
  const other = await example('accessibility-team');
  assert.match(resolve(citation, [other]).description, /revision unavailable/);
  assert.deepEqual(resolve(citation, [other, centre]).choices, []);
  assert.equal(resolve(citation, [other, centre, file]).choices[0].file, file);
});

test('a citation can open a different path without changing the file selection', async () => {
  const first = await createNotebook({ author: ada, markdown: 'start' });
  const base = readFile('original', first).notebook.current.id;
  const left = await revise(first, ada, { markdown: 'left' });
  const pin = readFile('left', left).notebook.current.id;
  const both = await revise(left, ada, { markdown: 'right' }, base);
  const file = readFile('moved.ttl', both);
  const link = { target: file.notebook.id, at: pin };
  const path = from => historyPath(file.notebook, from).map(step => step.markdown);
  assert.deepEqual(path(resolve(link, [file]).choices[0].step), ['left', 'start']);
  assert.deepEqual(path(), ['right', 'start']);
});

test('the worked example cites the same method the teams adapted', async () => {
  const centre = await example('muze');
  const note = await example('review-note');
  const editor = await example('editor-team');
  const [method] = note.notebook.current.links;
  const [review] = resolve(method, [editor]).choices;
  assert.ok(method.at);
  assert.deepEqual(centre.notebook.current.links.find(link => link.at), method);
  for (const step of [centre.notebook.current, review.step, editor.notebook.current]) {
    const link = step.links.find(item => item.target === note.notebook.id);
    assert.equal(resolve(link, [note]).choices[0].step, note.notebook.current);
  }
});

test('older downloads can still cite the original review and either team', async () => {
  const centre = await example('muze');
  const editor = await example('editor-team');
  const keyboard = await example('accessibility-team');
  const first = historyPath(centre.notebook).at(-1);
  const old = first.links.find(link => link.at);
  const copies = resolve(old, [editor, keyboard]).choices;
  assert.equal(copies.length, 2);
  for (const { step } of copies) {
    assert.equal(step.markdown, 'Check that the document opens after saving.');
  }
  assert.equal(editor.notebook.revisions.get(
    'urn:uuid:d1539fbe-550a-41a7-b314-4427ddb76f50').markdown,
    'Check that the last edit survives reopening.');
  assert.equal(keyboard.notebook.revisions.get(
    'urn:uuid:71161a62-dbfb-4ad4-8e7a-77d3cd4843fb').markdown,
    'Reopen the saved document using only the keyboard.');
});

test('reading separates blocks and keeps unfamiliar markup as text', () => {
  const body = '# Title\r\n\r\nIntro\n## Next\n> Example\n\n<a>\nmore';
  assert.deepEqual(article(body), {
    title: 'Title',
    blocks: [
      { kind: 'paragraph', text: 'Intro' },
      { kind: 'heading', text: 'Next' },
      { kind: 'quote', text: 'Example' },
      { kind: 'paragraph', text: '<a>\nmore' }
    ]
  });
});

test('the team files form one fork, with retained alternatives on request', async () => {
  const a = await example('editor-team');
  const b = await example('accessibility-team');
  const library = [a, b, await example('review-note')];
  const group = collect(library, a);
  const reading = {
    file: a, step: a.notebook.current,
    other: { file: b, step: b.notebook.current }
  };
  const shared = commonStep(reading, reading.other);
  const pin = { target: a.notebook.id, at: shared.id };
  assert.deepEqual(group.all.get(shared.id).holders, [a, b]);
  const compact = tracks(group, reading, pin, false);
  assert.equal(compact.history.length, 5);
  assert.equal(compact.history.filter(row => row.id === shared.id).length, 1);
  assert.equal(compact.history.filter(row => row.description === 'Shared starting point').length, 1);
  assert.match(compact.history[0].label, /same-name.ttl \(1\)/);
  assert.match(compact.history[1].label, /same-name.ttl \(2\)/);
  const full = tracks(group, reading, pin, true);
  assert.equal(full.history.length, group.all.size);
  assert.equal(group.all.size, 9);
  assert.notEqual(a.notebook.current.id, b.notebook.current.id);
});

test('same identity cannot invent an ancestor or silently combine conflicting claims', async () => {
  const a = await example('editor-team');
  const b = await example('accessibility-team');
  const changed = readFile('conflict', b.text.replace('Try saving', 'Different'));
  assert.equal(collect([a, changed], a), null);
  const independent = await createNotebook({ author: ada, markdown: a.notebook.current.markdown });
  const unrelated = readFile('other', independent);
  const copy = readFile('copy', independent.replace(unrelated.notebook.id, a.notebook.id));
  const group = collect([a, copy], a);
  const reading = {
    file: a, step: a.notebook.current,
    other: { file: copy, step: copy.notebook.current }
  };
  assert.equal(commonStep(reading, reading.other), undefined);
  const map = tracks(group, reading, {}, false);
  assert.equal(map.history.filter(row => row.style['data-end'] === 'root').length, 2);
  assert.equal(map.shared, '');
});

test('compare keeps insertions aligned and marks individual changed words', () => {
  const a = { markdown: '# Review\n\nSave online.\n\nEnd', links: [] };
  const b = { markdown: '# Review\n\nSave offline.\n\nExtra\n\nEnd', links: [] };
  const { pairs, count } = compare(a, b);
  assert.equal(count, 2);
  assert.deepEqual(pairs[1].left.filter(s => s.changed).map(s => s.text), ['online']);
  assert.deepEqual(pairs[1].right.filter(s => s.changed).map(s => s.text), ['offline']);
  assert.equal(pairs[2].row['data-left'], 'absent');
  assert.deepEqual(pairs[3].left, pairs[3].right);
  assert.equal(compare(b, a).pairs[2].row['data-right'], 'absent');
  assert.match(compare(a, { ...a, links: [{ target: 'x' }] }).report, /Links differ/);
});

test('a long replacement still has a visible change beyond the word limit', () => {
  const left = { markdown: 'old '.repeat(400), links: [] };
  const right = { markdown: 'new '.repeat(400), links: [] };
  const { pairs } = compare(left, right);
  assert.equal(pairs[0].left[0].changed, true);
  assert.equal(pairs[0].right[0].changed, true);
});

test('copies claiming different earlier origins stay separate', async () => {
  const first = await createNotebook({ author: ada, markdown: 'guide' });
  const original = readFile('original', first).notebook;
  const second = await deriveNotebook(first, original.current.id, ada);
  const child = readFile('child', second).notebook;
  const third = await deriveNotebook(second, child.current.id, ada);
  const one = readFile('one', third);
  const two = readFile('two', third.replace(original.id, 'urn:uuid:' + crypto.randomUUID()));
  assert.deepEqual(one.notebook.source, two.notebook.source);
  assert.equal(collect([one, two], one), null);
});
