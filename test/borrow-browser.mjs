import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { article } from '../experiments/borrow/reading.mjs';
import { openNotebook } from '../src/notebook/document.mjs';
import { ada, ben } from '../experiments/field-note/authors.mjs';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/borrow.html', import.meta.url);
const errors = [];
const traffic = [];
let page;
async function open() {
  page = await browser.newPage({
    viewport: { width: 320, height: 720 }, hasTouch: true
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) {
      traffic.push(request.url());
    }
  });
  page.setDefaultTimeout(3500);
  await page.context().setOffline(true);
  await page.goto(url.href);
  await button(/How the two teams.*Live/).waitFor();
}
const button = name => page.getByRole('button', { name });
const text = () => page.getByRole('textbox');
const dialog = () => page.getByRole('dialog');
const enter = name => button(name).press('Enter');
const prose = () => page.locator('.cn-article').innerText();
const reviewed = 'When is a file really saved?';
const changed = 'Reopen offline. <img src=x> & “check” 🐦';
const file = (name, value) => ({
  name, buffer: Buffer.from(value), mimeType: 'text/turtle'
});
async function choose(action, files) {
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'), enter(action)
  ]);
  await picker.setFiles(files);
}
async function download(action) {
  const [item] = await Promise.all([
    page.waitForEvent('download'), enter(action)
  ]);
  return readFile(await item.path(), 'utf8');
}
async function fits() {
  assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('dialog[open]')]
      .every(el => el.scrollWidth <= el.clientWidth)));
}

try {
  await open();
  await fits();
  await page.getByRole('heading', { name: 'How we review a change' }).waitFor();
  await page.getByRole('blockquote').getByText(/book the bus/).waitFor();
  await button(/The missing Wednesday Live/).tap();
  await page.getByRole('heading', { name: 'The missing Wednesday' }).waitFor();
  assert.match(await prose(), /thirty children/);
  await enter('Muze example');
  await page.getByRole('heading', { name: 'How we review a change' }).waitFor();
  await button(/How the two teams.*Live/).tap();
  await fits();
  const history = page.getByRole('region', { name: 'History' });
  await page.getByRole('heading', { name: 'Compare revisions' }).waitFor();
  await history.getByText('Shared starting point').waitFor();
  assert.equal(await history.getByText('Reviewed · Ada').count(), 1);
  assert.equal(await page.locator('.cn-pair[data-change]').count(), 4);
  assert.equal(await page.locator('nav button').count(), 3);
  assert.ok(await page.locator('mark').count() > 0);
  await enter('Next difference');
  await page.locator('[data-change]:focus').waitFor();
  await page.getByText('Difference 1 of 4').waitFor();
  await button(/Read B/).tap();
  await page.locator('h1:focus').waitFor();
  assert.match(await prose(), /keyboard/);
  await enter('Full history');
  await history.getByText('Check that the last edit survives reopening.').waitFor();
  await enter('Full history');
  await button(/^Reviewed · Ada/).tap();
  await page.getByRole('heading', { name: reviewed }).waitFor();
  assert.match(await prose(), /hand over the file/i);
  await button(/^First draft/).tap();
  await page.getByText('Try saving a document.', { exact: true }).first().waitFor();
  assert.equal(await prose(), 'Try saving a document.');
  await enter('Muze example');
  await page.getByRole('heading', { name: 'How we review a change' }).waitFor();
  await enter(/When is a file really saved.*Exact/);
  assert.equal(await dialog().count(), 0);
  await button(/Reviewed · Ada/).waitFor();
  await page.getByRole('heading', { name: reviewed }).waitFor();
  const original = await download('Download full file');
  const source = openNotebook(original);
  const pin = source.current.parent;
  const method = source.revisions.get(pin);
  assert.match(method.markdown, /## Hand over the file/);
  await enter(/Start a project/);
  await page.locator('textarea:focus').waitFor();
  assert.equal(await text().evaluate(el => el.scrollTop), 0);
  await fits();
  await text().fill('Discard this');
  page.once('dialog', confirmation => confirmation.accept());
  await page.keyboard.press('Escape');
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  await enter(/Start a project/);
  assert.equal(await text().inputValue(), method.markdown);
  await text().fill(changed);
  await page.reload();
  await dialog().getByText(/Recovered your draft/).waitFor();
  assert.equal(await text().inputValue(), changed);
  const saved = await download('Save & download');
  const project = openNotebook(saved);
  assert.notEqual(project.id, source.id);
  assert.deepEqual(project.source, { target: source.id, at: pin });
  assert.equal(project.revisions.size, 2);
  assert.equal(project.current.markdown, changed);
  assert.equal(project.current.author, ben);
  const start = project.revisions.get(project.current.parent);
  assert.equal(start.markdown, method.markdown);
  assert.deepEqual(start.links, method.links);
  assert.equal(start.author, ada);
  assert.doesNotMatch(saved, /Try saving|last edit|Discard this/);
  await button(/Original revision.*unavailable/).waitFor();
  await choose('Add files', [file('original.ttl', original)]);
  await button(/Original revision.*1 copy/).tap();
  await button(/Reviewed · Ada/).waitFor();
  assert.equal(await download('Download full file'), original);

  await enter(/Start a project/);
  const adaptation = method.markdown.replace('When is a file really saved?',
    'A check for the timetable') + '\n\n## For next week\n\nTry this offline.';
  await text().fill(adaptation);
  const adaptedFile = await download('Save & download');
  const direct = openNotebook(adaptedFile);
  assert.deepEqual(direct.source, project.source);
  assert.notEqual(direct.id, project.id);
  assert.equal(direct.current.markdown, adaptation);
  assert.deepEqual(direct.current.links, method.links);
  await page.getByRole('heading', { name: 'For next week' }).waitFor();
  await choose('Open files', [file('new-project.ttl', adaptedFile)]);
  await button(/The missing Wednesday Notebook unavailable/).waitFor();
  await page.getByRole('heading', { name: 'For next week' }).waitFor();
  await choose('Add files', [file('source.ttl', original)]);
  await button(/Original revision.*1 copy/).waitFor();
  await page.locator('#cn-title:focus').waitFor();
  const note = await readFile(new URL('../experiments/borrow/review-note.ttl',
    import.meta.url), 'utf8');
  await choose('Add files', [file('renamed-note.ttl', note)]);
  await button(/The missing Wednesday Live/).tap();
  await page.getByRole('heading', { name: 'The missing Wednesday' }).waitFor();
  await enter(/When is a file really saved.*Exact/);
  await page.getByRole('heading', { name: reviewed }).waitFor();
  await enter(/A check for the timetable new-project/);
  await button(/Original revision.*1 copy/).waitFor();
  await page.context().close();
  await open();
  await choose('Open files', [file('new-name.ttl', saved)]);
  await button(/Original revision.*unavailable/).waitFor();
  assert.equal(await page.locator('nav button').count(), 1);
  assert.equal(await prose(), changed);
  assert.equal(await page.locator('img').count(), 0);
  await enter(/Original revision/);
  await dialog().getByText(/Notebook unavailable/).waitFor();
  await page.keyboard.press('Escape');
  await button(/^Borrowed text/).tap();
  await page.getByRole('heading', { name: reviewed }).waitFor();
  await button(/^Selected in this file · Ben/).tap();
  await enter('Edit project');
  await text().fill('Another check.');
  const continued = openNotebook(await download('Save & download'));
  assert.equal(continued.id, project.id);
  assert.equal(continued.current.parent, project.current.id);
  assert.deepEqual(continued.source, project.source);
  assert.equal(continued.current.markdown, 'Another check.');
  // The download can finish before the article has rendered the new edit.
  // Establish what is on screen before testing the rejected import.
  await page.locator('.cn-article').getByText('Another check.', { exact: true }).waitFor();
  await choose('Open files', [file('bad.ttl', 'broken')]);
  await page.getByText(/Could not open/).waitFor();
  assert.equal(await prose(), 'Another check.');
  await choose('Add files', [file('a'.repeat(120) + '.ttl', original)]);
  await button(/Original revision.*1 copy/).waitFor();
  await fits();
  await enter(/Original revision/);
  await page.getByRole('heading', { name: reviewed }).waitFor();
  await fits();
  await page.setViewportSize({ width: 1200, height: 760 });
  await fits();
  await enter('Muze example');
  await page.getByRole('heading', { name: 'How we review a change' }).waitFor();
  await page.locator('nav').getByRole('button', { name: /How the two/ }).click();
  await page.getByRole('heading', { name: 'Compare revisions' }).waitFor();
  await fits();
  for (const [side, team] of [['left', 'editor'], ['right', 'accessibility']]) {
    const file = await readFile(new URL('../experiments/borrow/' + team +
      '-team.ttl', import.meta.url), 'utf8');
    const doc = article(openNotebook(file).current.markdown);
    const passages = page.locator('.cn-passage.cn-' + side + ' > span');
    assert.deepEqual(await passages.allTextContents(),
      [doc.title, ...doc.blocks.map(block => block.text)]);
  }
  await enter(/Compare with Reviewed/);
  await button(/Read B Shared/).waitFor();
  await enter(/Read B/);
  await page.getByRole('heading', { name: reviewed }).waitFor();
  await enter(/Compare with accessibility-team/);
  await enter(/Read B/);
  await page.getByRole('heading', { name: 'Reopen a file with the keyboard' }).waitFor();
  const keyboard = await readFile(new URL('../experiments/borrow/accessibility-team.ttl',
    import.meta.url), 'utf8');
  assert.equal(await download('Download full file'), keyboard);
  await enter(/Start a project/);
  const borrowed = openNotebook(await download('Save & download'));
  assert.equal(borrowed.source.at, openNotebook(keyboard).current.id);
  assert.equal(borrowed.revisions.size, 1);
  await choose('Open files', [file('one.ttl', original), file('two.ttl', keyboard)]);
  await page.getByRole('heading', { name: 'Compare revisions' }).waitFor();
  await button(/Read A one.ttl/).waitFor();
  await button(/Read B two.ttl/).waitFor();
  await choose('Open files', [file('one.ttl', original),
    file('two.ttl', keyboard.replace('yesterday’s work', 'an inconsistent edit'))]);
  await page.getByText(/Copies disagree/).waitFor();
  assert.equal(await button('Compare copies').count(), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(traffic, []);
  console.log('Offline borrowing, divergent copies, draft recovery and independent reopen passed');
}
finally {
  await browser.close();
}
