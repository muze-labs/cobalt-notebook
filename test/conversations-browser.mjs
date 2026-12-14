import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const page = await browser.newPage({
  viewport: { width: 320, height: 720 }, hasTouch: true
});
const errors = [];
page.setDefaultTimeout(3000);
page.on('pageerror', error => errors.push(error.message));
await page.context().setOffline(true);

const key = 'cobalt-notebook.navigation.1';
const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const button = (name, root = page) => root.getByRole('button', { name, exact: true });
const notes = page.locator('#cn-notes');
const history = page.locator('#cn-history');
const toggle = notes.getByRole('checkbox', { name: 'Show resolved notes' });
const reference = page.getByLabel('Read-only reference');
const composer = page.getByLabel('Private message');
const close = root => button('Close', root).tap();
async function setCount(value, row = 1) {
  await page.getByLabel('Count, row ' + row).tap();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(value);
  await page.keyboard.press('Enter');
}
async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}
async function checkSize(dialog) {
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
}

async function visibleIn(element, parent) {
  const box = await element.boundingBox();
  const area = await parent.boundingBox();
  return box.y >= area.y && box.y + box.height <= area.y + area.height;
}

async function checkConnections() {
  await page.evaluate(k => localStorage.removeItem(k), key);
  await page.setViewportSize({ width: 1280, height: 550 });
  await page.reload();
  await button('Notes').click();
  await toggle.uncheck();
  const scroller = page.locator('.cn-scroll');
  const opening = page.getByLabel('Opening paragraph', { exact: true });
  const first = notes.getByRole('article', { name: /Opening paragraph/ });
  const pin = button('Open notes near Opening paragraph');
  const selection = () => page.evaluate(() =>
    CSS.highlights.get('cn-note-selection')?.values().next().value?.toString());
  async function add(text) {
    await button('Add note', notes).click();
    await composer.waitFor();
    await page.keyboard.type(text);
    await button('Save note').click();
    await notes.locator('article:focus').getByText(text, { exact: true }).waitFor();
  }
  await opening.focus();
  await page.keyboard.press('Control+Home');
  for (const char of 'We reached the ') {
    await page.keyboard.press('ArrowRight');
  }
  for (const char of 'east bank') {
    await page.keyboard.press('Shift+ArrowRight');
  }
  await add('East or west?');
  await page.locator('#cn-program').focus();
  await page.locator('#cn-program').evaluate(el => el.setSelectionRange(6, 10));
  await add('Minutes?');
  await page.getByLabel('Species, row 1').click();
  await page.getByLabel('Species, row 1').evaluate(el => el.setSelectionRange(5, 10));
  await add('Which bird?');
  const unchanged = await saved();
  await scroller.evaluate(el => el.scrollTop = el.scrollHeight);
  assert.ok(!await visibleIn(pin, scroller));
  await first.getByText('East or west?').click();
  await page.locator('.cn-pin[data-cn-linked][aria-label*="Opening"]').waitFor();
  await page.waitForFunction(() => CSS.highlights.has('cn-note-selection'));
  assert.ok(await visibleIn(pin, scroller));
  assert.equal(await selection(), 'east bank');
  assert.ok(await first.evaluate(el => el.hasAttribute('data-cn-linked')));
  await shot('note-to-marker');

  await notes.evaluate(el => el.scrollTop = 0);
  assert.ok(!await visibleIn(first, notes));
  await pin.click();
  await first.locator('button.cn-locate').waitFor();
  await page.waitForFunction(() =>
    document.activeElement.matches('article[data-cn-linked]') &&
    document.activeElement.textContent.includes('East or west?'));
  assert.ok(await visibleIn(first.locator('.cn-locate'), notes));
  await shot('marker-to-note');

  const code = notes.getByRole('article', { name: /Code/ });
  await code.locator('.cn-locate').press('Enter');
  await page.waitForFunction(() =>
    CSS.highlights.get('cn-note-selection')?.values().next().value?.toString() === 'mins');
  assert.equal(await page.locator('.cn-pin[data-cn-linked]').count(), 1);
  assert.equal(await notes.locator('article[data-cn-linked]').count(), 1);
  await shot('code-located');
  await button('Open notes near Cell A1').click();
  await page.waitForFunction(() =>
    CSS.highlights.get('cn-note-selection')?.values().next().value?.toString() === 'heron');
  await shot('cell-located');
  assert.deepEqual(await saved(), unchanged);

  await opening.focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.type('Earlier. ');
  await first.getByText('East or west?').click();
  await page.waitForFunction(() =>
    CSS.highlights.get('cn-note-selection')?.values().next().value?.toString() === 'east bank');
  await opening.focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' Another east bank.');
  await first.getByText('East or west?').click();
  await page.locator('.cn-pin[data-cn-linked]').waitFor();
  assert.equal(await selection(), undefined);
  await close(notes);
  await page.locator('[data-cn-located]').waitFor({ state: 'detached' });
  assert.equal(await page.locator('[data-cn-linked]').count(), 0);
  console.log('Sidebar to marker, marker to sidebar, shifted and ambiguous selections passed');
}

async function checkSidebar() {
  const opening = page.getByLabel('Opening paragraph', { exact: true });
  const resolvedPin = button('Open resolved notes near Opening paragraph');
  const pin = button('Open notes near Opening paragraph');
  const add = button('Add note', notes);
  const quote = notes.locator('#cn-compose blockquote');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(k => localStorage.removeItem(k), key);
  await page.reload();
  await page.locator('main img').tap();
  await button('Add note here').tap();
  await page.getByText(/^Illustration · At sunrise/).waitFor();
  await checkSize(notes);
  await shot('phone-new-note');
  await button('Cancel').tap();
  await close(notes);
  assert.equal(await saved(), null);

  await page.setViewportSize({ width: 1280, height: 800 });
  await button('Notes').click();
  assert.ok(await notes.evaluate(el => !el.matches(':modal')));
  const paper = await page.locator('main').boundingBox();
  assert.ok(paper.x + paper.width <= (await notes.boundingBox()).x);
  await opening.focus();
  await page.keyboard.press('Control+Home');
  for (const char of 'We reached the ') {
    await page.keyboard.press('ArrowRight');
  }
  for (const char of 'east bank') {
    await page.keyboard.press('Shift+ArrowRight');
  }
  await add.click();
  assert.equal(await quote.innerText(), 'Opening paragraph · east bank');
  await page.keyboard.type('Was it the east side?');
  await shot('sidebar-compose');
  await button('Save note').click();
  await button('Original · Starting note').waitFor();
  const original = await saved();
  assert.equal(original.history.entries.length, 1);
  assert.equal(original.privateNotes.threads[0].target.quote, 'east bank');
  await pin.waitFor();
  await button('Resolve here').click();
  await pin.waitFor({ state: 'hidden' });
  await button('Notes').waitFor();
  const resolved = await saved();
  assert.ok(!await toggle.isChecked());
  await notes.getByText(/^No open notes/).waitFor();
  assert.equal(await notes.getByRole('article').count(), 0);
  assert.ok(await toggle.evaluate(el => el === document.activeElement));
  await toggle.press('Space');
  await button('Reopen discussion').waitFor();
  await resolvedPin.waitFor();
  assert.equal(await resolvedPin.innerText(), '1');
  assert.ok(await resolvedPin.locator('.cn-pin-check').isVisible());
  await button('Notes').waitFor();
  assert.deepEqual(await saved(), resolved);
  await page.reload();
  await resolvedPin.click();
  assert.ok(await toggle.isChecked());
  await toggle.click();
  await resolvedPin.waitFor({ state: 'hidden' });
  await button('Reopen discussion').waitFor({ state: 'hidden' });
  await toggle.check();
  await button('Reopen discussion').click();
  await toggle.uncheck();
  await button('Notes · 1').waitFor();
  await pin.waitFor();

  await page.locator('#cn-heading').click();
  await add.click();
  assert.equal(await quote.innerText(), 'Title · Morning bird count');
  await button('Cancel').click();
  await page.getByLabel('Count, row 1').focus();
  await add.click();
  assert.equal(await quote.innerText(), 'Cell B1 · 2');
  await page.keyboard.type('How many?');
  await setCount('18', 2);
  await button('Save note').click();
  await button('Notes · 2').waitFor();
  const changed = await saved();
  assert.equal(changed.history.entries.length, 2);
  assert.equal(changed.privateNotes.threads[0].step, original.history.entries[0].uid);
  await notes.getByText('Draft · Cell B2 · 18', { exact: true }).waitFor();
  await button('Resolve here', notes.getByRole('article', { name: /B1/ })).click();
  await button('Notes · 1').waitFor();
  await button('Open notes near Cell B1').waitFor({ state: 'hidden' });
  await notes.getByText('How many?', { exact: true }).filter({ visible: true })
    .waitFor({ state: 'hidden' });
  assert.equal(await notes.getByRole('article').count(), 1);
  await shot('sidebar-open');
  await toggle.check();
  const grey = button('Open resolved notes near Cell B1');
  await grey.waitFor();
  assert.equal(await notes.getByRole('article').count(), 2);
  const colour = element => element.evaluate(el => getComputedStyle(el).color);
  assert.equal(await colour(grey), 'rgb(104, 110, 120)');
  assert.notEqual(await colour(grey), await colour(pin));
  await shot('sidebar-resolved');
  // A later open note on the same row must take priority in the margin.
  await page.getByLabel('Species, row 1').focus();
  await add.click();
  await page.keyboard.type('Is the species correct?');
  await button('Save note').click();
  const mixed = button('Open notes near Cell A1');
  await mixed.waitFor();
  assert.equal(await mixed.innerText(), '2');
  assert.equal(await colour(mixed), await colour(pin));
  await mixed.click();
  const species = notes.getByRole('article', { name: /A1/ });
  await notes.locator('article[data-cn-linked]:focus').waitFor();
  assert.ok(await species.evaluate(el => el === document.activeElement));
  await toggle.uncheck();
  await notes.getByRole('article', { name: /B1/ }).waitFor({ state: 'hidden' });
  assert.equal(await mixed.innerText(), '1');
  await button('Resolve here', species).click();
  await mixed.waitFor({ state: 'hidden' });
  await button('Notes · 1').waitFor();
  const proseNote = notes.getByRole('article', { name: /Opening paragraph/ });
  await button('Original · Starting note', proseNote).click();
  await reference.waitFor();
  assert.ok(await notes.isVisible());
  assert.equal(await page.evaluate(() =>
    CSS.highlights.get('cn-note-selection').values().next().value.toString()), 'east bank');
  await checkSize(notes);
  await shot('sidebar-history');
  await reference.locator('img').click();
  await add.click();
  assert.match(await quote.innerText(), /^Illustration · At sunrise/);
  await button('Cancel').click();
  await close(history);
  await close(notes);
  await page.getByLabel('Image caption', { exact: true }).focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Control+Shift+ArrowRight');
  await button('Add note here').click();
  assert.equal((await quote.innerText()).trim(), 'Image caption · First');
  await page.keyboard.press('Escape');
  await notes.getByText('Draft · Cell B2 · 18', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await notes.waitFor({ state: 'hidden' });
  await pin.click();
  await button('Original · Starting note', proseNote).click();
  await reference.waitFor();
  await button(/^Compact/, history).click();
  await button('Release linked steps').click();
  await button('Compact now').click();
  await reference.waitFor({ state: 'hidden' });
  await notes.getByText('Draft · Retained note', { exact: true }).waitFor();
  assert.ok(await button('Original · Step unavailable', proseNote).isDisabled());
  console.log('Unedited selection, open counts, margin preference and live sidebar passed');
}

try {
  const start = Date.now();
  await page.goto(new URL('../dist/navigation.html', import.meta.url).href);
  await setCount('13');
  const before = await saved();
  await button('Notes').tap();
  await button('Add note').tap();
  await notes.getByText('Cell B1 · 13', { exact: true }).waitFor();
  await button('Save note').tap();
  await page.getByText('Write a message first.').waitFor();
  await composer.tap();
  await page.keyboard.type('Double count? <img>');
  await button('Save note').tap();
  await button('Original · Cell B1 · 13').waitFor();
  console.log('Offline file open through first private note (ms)', Date.now() - start);
  assert.equal(await notes.locator('img').count(), 0);
  assert.deepEqual((await saved()).history, before.history);
  await close(notes);
  await setCount('12');
  await button('Notes · 1').tap();
  await notes.getByText('Here · 12').waitFor();
  const scroll = page.locator('.cn-scroll');
  await scroll.evaluate(el => el.scrollTop = 0);
  await notes.locator('.cn-locate').tap();
  await notes.waitFor({ state: 'hidden' });
  const locatedCount = page.locator('td[data-cn-located]').getByLabel('Count, row 1');
  await locatedCount.waitFor();
  assert.ok(await visibleIn(locatedCount, scroll));
  await button('Notes · 1').tap();
  await button('Reply').tap();
  assert.equal(await composer.textContent(), '');
  await page.keyboard.type('Removed duplicate.');
  await button('Post reply').tap();
  await button('Reply · Cell B1 · 12').waitFor();
  await button('Resolve here').tap();
  await notes.getByText(/^No open notes/).waitFor();
  assert.equal(await notes.getByRole('article').count(), 0);
  await shot('phone-resolved-hidden');
  await toggle.tap();
  await button('Resolved · Cell B1 · 12').waitFor();
  await checkSize(notes);
  await shot('phone-discussion');
  const after = await saved();
  await button('Original · Cell B1 · 13').tap();
  await reference.locator('[data-cn-step="B1"]').getByText('13').waitFor();
  await checkSize(history);
  await shot('phone-original');
  await button('Private notes', history.locator('[data-reference]')).tap();
  await notes.getByText('Reference · Cell B1 · 13').waitFor();
  await button('Resolved · Cell B1 · 12').tap();
  await reference.locator('[data-cn-step="B1"]').getByText('12').waitFor();
  assert.deepEqual(await saved(), after);
  await close(history);
  await button('Undo').tap();
  await page.reload();
  await button('Notes').tap();
  await notes.getByText('Removed duplicate.').waitFor();
  await button('Reopen discussion').tap();
  await button('Resolve here').waitFor();
  await toggle.uncheck();
  await close(notes);
  await button('Notes · 1').waitFor();
  await button('Redo').tap();
  await setCount('15', 2);
  await button('History').tap();
  await button('Keep open').tap();
  await history.locator('[data-cn-id="2"]').tap();
  await button('Notes').tap();
  await button('Add note').tap();
  await notes.getByText('Cell B1 · 13', { exact: true }).waitFor();
  await button('Cancel').tap();
  await close(notes);
  await close(history);
  await button('History').tap();
  await button(/^Exchange/).tap();
  const download = page.waitForEvent('download');
  await button('Download copy').tap();
  const copy = await readFile(await (await download).path(), 'utf8');
  assert.deepEqual(JSON.parse(copy).history, (await saved()).history);
  assert.doesNotMatch(copy, /privateNotes|Double count|Removed duplicate/);
  await close(page.locator('#cn-exchange'));
  await button(/^Compact/).tap();
  assert.ok(await button('Compact now').isDisabled());
  await page.getByText(/refer to Cell B1 · 13, Cell B1 · 12/).waitFor();
  await button('Keep linked steps').tap();
  await page.getByText(/Future copies/).waitFor();
  await shot('phone-retain');
  await button('Compact now').tap();
  await close(history);
  await page.reload();
  await button('Notes · 1').tap();
  await button('Reply · Retained note · Cell B1 · 12').waitFor();
  await button('Original · Retained note · Cell B1 · 13').tap();
  const value = reference.getByText('13', { exact: true });
  await value.waitFor();
  assert.ok(await value.evaluate(el => {
    const area = el.closest('.cn-scroll').getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return box.top >= area.top && box.bottom <= area.bottom;
  }));
  await close(history);
  await setCount('16', 2);
  await button('History').tap();
  await button(/^Compact/).tap();
  await page.getByText(/refer to Retained note · Cell B1 · 13, Retained note · Cell B1 · 12/).waitFor();
  await button('Release linked steps').tap();
  await page.getByText(/lose links to Retained note · Cell B1 · 13, Retained note · Cell B1 · 12/).waitFor();
  await button('Compact now').tap();
  await close(history);
  await button('Notes · 1').tap();
  assert.ok(await button('Original · Step unavailable').isDisabled());
  await notes.getByText('Double count? <img>').waitFor();
  await close(notes);
  console.log('Question, reply, preview, redo, copy and compaction passed');

  await page.setViewportSize({ width: 1280, height: 800 });
  const opening = page.getByLabel('Opening paragraph', { exact: true });
  await opening.focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await button('Notes · 1').press('Enter');
  await button('Add note').press('Enter');
  await page.getByText(/^Opening paragraph 2 ·/).waitFor();
  assert.ok(await composer.evaluate(el => el === document.activeElement));
  await page.keyboard.type('Which shore?');
  await button('Save note').press('Enter');
  await notes.locator('article').getByText('Which shore?').waitFor();
  await page.keyboard.press('Escape');
  const pin = button('Open notes near Opening paragraph 2');
  await pin.waitFor();
  const box = await pin.boundingBox();
  const prose = await opening.boundingBox();
  assert.ok(box.x >= prose.x + prose.width && Math.abs(box.y - prose.y) < 2);
  const count = await page.getByLabel('Count, row 1').boundingBox();
  const cellPin = await button('Open notes near Cell B1').boundingBox();
  assert.ok(Math.abs(count.y - cellPin.y) < 2);
  await shot('margin');
  await opening.focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await pin.waitFor({ state: 'hidden' });
  await button('Notes · 2').click();
  await notes.getByText(/Original paragraph absent/).waitFor();
  await close(notes);
  await button('Undo').click();
  await page.emulateMedia({ forcedColors: 'active' });
  await pin.press('Enter');
  await shot('forced-notes');
  const first = notes.locator('article').filter({ hasText: 'Double count?' });
  const doc = (await saved()).history;
  await button('Delete…', first).click();
  await button('Cancel').click();
  await button('Delete…', first).click();
  await button('Delete discussion').click();
  await first.waitFor({ state: 'hidden' });
  assert.equal((await saved()).privateNotes.threads.length, 1);
  assert.deepEqual((await saved()).history, doc);
  await button('Add note').click();
  await page.getByText('Change target', { exact: true }).click();
  await button(/^Cell A1/).click();
  await page.getByText('Cell A1 · Grey heron').waitFor();
  await page.keyboard.type('Unsaved text');
  const stale = JSON.stringify(await saved()) + ' ';
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, stale]);
  await button('Save note').click();
  await page.locator('#cn-compose').getByText(/Changed elsewhere/).waitFor();
  assert.equal(await composer.textContent(), 'Unsaved text');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), stale);
  await page.evaluate(k => localStorage.removeItem(k), key);
  await page.reload();
  await button('Notes').click();
  await button('Add note').click();
  await page.keyboard.type('On this untouched example.');
  await button('Save note').click();
  await close(notes);
  const local = await saved();
  await button('History').click();
  await button(/^Exchange/).click();
  await page.getByLabel('Notebook copy').setInputFiles({
    name: 'other.json', mimeType: 'application/json', buffer: Buffer.from(copy)
  });
  await button('Review file').click();
  await page.getByText(/This example has private notes/).waitFor();
  assert.ok(await button('Open copy').isHidden());
  assert.deepEqual(await saved(), local);
  local.privateNotes.notebook = 'wrong';
  await page.evaluate(([k, v]) => localStorage.setItem(k, v),
    [key, JSON.stringify(local)]);
  await page.reload();
  await button('Notes').click();
  await notes.getByText(/Cannot read private notes/).waitFor();
  assert.deepEqual(await saved(), local);
  await page.emulateMedia({ forcedColors: 'none' });
  await checkSidebar();
  await checkConnections();
  assert.deepEqual(errors, []);
  console.log('Paragraph identity, keyboard, margin, forced colours and stale tab passed');
}
finally {
  if (errors.length) {
    console.log(errors);
  }
  await shot('last');
  await browser.close();
}
