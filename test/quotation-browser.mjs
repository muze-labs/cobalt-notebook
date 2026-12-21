import { writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:4220/quotation.html';
assert.equal(new URL(url).hostname, '127.0.0.1');
const output = await mkdtemp(join(tmpdir(), 'workshop-'));
console.log('Trial files', output);
const browser = await chromium.launch({ channel: 'chrome' });
const source = await browser.newPage({
  viewport: { width: 360, height: 800 }, hasTouch: true
});
let page = source;
const button = name => page.getByRole('button', { name, exact: true });
const settings = () => page.getByRole('complementary', { name: 'Document settings' });
const format = () => settings().getByLabel('Template format');
const rates = () => page.locator('[data-solid-cobalt-value]');
const prose = text => page.getByRole('textbox', { name: 'Rich text block' })
  .filter({ hasText: text });
const errors = [];

async function ready() {
  page.setDefaultTimeout(7500);
  await page.getByRole('heading', { name: 'Workshop quotation', exact: true }).waitFor();
  await page.waitForFunction(() => {
    const state = solidCobaltApp.runtime;
    return navigator.serviceWorker.controller && !state.mounting && !state.busy;
  });
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
}

async function current(tab = page) {
  return tab.evaluate(() => {
    const state = solidCobaltApp.runtime;
    const book = state.documents.book;
    return {
      id: book.id, head: book.current.id, count: book.revisions.size,
      origin: book.provenance, items: state.items
    };
  });
}

async function borrow(name = 'Borrow') {
  await button('History').tap();
  const entry = page.locator('.solid-cobalt-map > li')
    .filter({ has: page.locator('[aria-current=step]') });
  const opening = page.context().waitForEvent('page');
  await entry.getByRole('button', { name }).press('Enter');
  page = await opening;
  await ready();
  await entry.getByRole('button', { name }).and(entry.locator(':focus')).waitFor();
}

async function more(name) {
  if (!await page.locator('#solid-cobalt-more:popover-open').count()) {
    await button('More').tap();
  }
  await button(name).tap();
}

async function checkFormat(label) {
  await more('Document settings');
  await format().waitFor();
  assert.deepEqual(await format().locator('option').allTextContents(), ['A4', 'Letter']);
  await settings().getByRole('tab', { name: 'Template' })
    .and(page.locator(':focus')).waitFor();
  assert.equal(await format().inputValue(), label);
  assert.equal(await settings().getByLabel('Page size').isVisible(), false);
}

async function closeSettings() {
  await button('Close document settings').press('Enter');
  await settings().waitFor({ state: 'hidden' });
  await ready();
}

async function run() {
  await page.locator('[data-solid-cobalt-result]').tap();
  await button('Run calculations').tap();
  const review = page.getByText('Review the code', { exact: false }).first();
  await review.or(page.locator('[data-result="1140"]')).first().waitFor();
  if (await review.isVisible()) {
    await button('Run calculations').tap();
  }
  await page.locator('[data-result="1140"]').waitFor();
  await button('Close inspector').tap();
}

async function changeRate(index, replacement, expected) {
  const marker = rates().nth(index);
  const paragraph = index === 1 ? prose('We expect') : prose('Additional work');
  await paragraph.tap({ position: { x: 12, y: 9 } });
  await paragraph.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Control+Home');
  const before = (await paragraph.innerText()).indexOf(await marker.innerText());
  assert(before > 0);
  for (let i = 0; i < before; i++) {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.insertText(replacement);
  await page.locator('[data-result="' + expected + '"]').waitFor();
  assert.deepEqual(await rates().allInnerTexts(), ['12', replacement, replacement]);
}

async function keep(description) {
  await button('History').tap();
  await button('Keep revision').tap();
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  await dialog.getByRole('textbox').fill(description);
  await dialog.getByRole('button', { name: 'Keep revision' }).press('Enter');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(value =>
    solidCobaltApp.runtime.documents.book.current.description === value,
    description);
  await button('Close history').tap();
  await ready();
}

async function save(name) {
  const text = await page.evaluate(() => solidCobaltApp.runtime.documents.source);
  await writeFile(join(output, name + '.ttl'), text);
  return text;
}

async function editDesigns() {
  const before = await current();
  await checkFormat('A4');
  await button('Edit template designs').press('Enter');
  await settings().getByLabel('Orientation').selectOption('landscape');
  await ready();
  const landscape = await current();
  const title = landscape.items[0];
  assert.match(title.stylesheet, /A4 landscape/);
  assert(title.formats.includes(title.stylesheet));
  assert.equal(title.formats.length, 2);
  assert.equal(title.formats[1], before.items[0].formats[1]);
  await settings().getByRole('button', { name: 'Undo' }).press('Enter');
  await ready();
  assert.deepEqual((await current()).items, before.items);
  await more('Redo');
  await ready();
  await page.reload();
  await ready();
  assert.deepEqual((await current()).items, landscape.items);
  console.log('Live edit saved landscape, preserved Letter and survived Undo, Redo and reload');
  await checkFormat('A4');
  await button('Edit template designs').press('Enter');
  const paper = settings().getByLabel('Page size');
  await paper.and(page.locator(':focus')).waitFor();
  await paper.selectOption('letter');
  assert.equal((await current()).items[0].stylesheet, title.formats[1]);
  await paper.selectOption('A5');
  await closeSettings();
  await button('Edit header on page 1').tap();
  const header = page.getByLabel('Header · All pages');
  const longTitle = 'Studio Kade  /  Cartography '.repeat(5);
  await header.fill(longTitle);
  await header.press('Control+a');
  await header.press('Control+i');
  await header.locator('em').waitFor();
  await header.press('End');
  await button('Cell').tap();
  assert(await button('Grow').isDisabled());
  await button('Add cell').tap();
  await button('Shrink').tap();
  await button('Grow').press('Enter');
  const equal = (await current()).items[0].headerCells;
  assert.equal(equal[0].weight, equal[1].weight);
  await button('Shrink').tap();
  await button('Shrink').tap();
  await button('Align').tap();
  await button('Align right').tap();
  await button('Values').tap();
  await button('Insert value').tap();
  await page.getByText('Page number', { exact: true }).tap();
  await header.and(page.locator(':focus')).waitFor();
  await button('Close block toolbar').tap();
  const left = button('Edit header on page 1');
  const right = button('Edit header cell 2 on page 1');
  await right.waitFor();
  assert(await left.locator('span').evaluate(span =>
    span.scrollWidth > span.clientWidth && getComputedStyle(span).textOverflow === 'ellipsis'));
  const box = await left.boundingBox();
  const number = await right.boundingBox();
  assert(Math.abs(box.width - number.width * 3) < 1);
  assert.equal(await right.innerText(), '1');
  await left.tap();
  await header.and(page.locator(':focus')).waitFor();
  assert.equal(await header.textContent(), longTitle);
  await header.press('Escape');
  await button('Edit footer on page 1').tap();
  const footer = page.getByLabel('Footer · All pages');
  await footer.and(page.locator(':focus')).waitFor();
  await footer.fill('Page ');
  await footer.press('End');
  await button('Values').press('Enter');
  await button('Insert value').press('Enter');
  await page.getByLabel('Value name').fill('Page number');
  await page.getByLabel('Value name').press('Enter');
  await footer.and(page.locator(':focus')).waitFor();
  await page.keyboard.insertText(' of ');
  await button('Values').tap();
  await button('Insert value').press('Enter');
  await page.getByLabel('Value name').fill('Page count');
  await page.getByLabel('Value name').press('Enter');
  await footer.and(page.locator(':focus')).waitFor();
  await footer.press('Control+a');
  await button('Text').tap();
  await button('Bold').tap();
  await footer.locator('strong').waitFor();
  await button('Edit footer on page 1').locator('strong').waitFor();
  await button('Close block toolbar').tap();
  await ready();
  await page.reload();
  await ready();
  await more('Document settings');
  await settings().getByRole('tab', { name: 'Template' })
    .and(page.locator(':focus')).waitFor();
  assert.equal(await format().inputValue(), 'A5');
  assert.deepEqual(await format().locator('option').allTextContents(),
    ['A4', 'A5', 'Letter']);
  await button('Edit template designs').press('Enter');
  await settings().getByText('Template formats', { exact: true }).tap();
  await button('Clear designs').press('Enter');
  await closeSettings();
  await more('Document settings');
  await settings().getByRole('tab', { name: 'Typography' }).waitFor();
  await button('Close document settings').tap();
  await more('Undo');
  await ready();
  assert.equal((await current()).items[0].formats.length, 3);
  await page.keyboard.press('Escape');
}

async function updateDesign(client, original) {
  const prior = await current();
  await checkFormat('A4');
  await settings().getByText(/Studio Kade.*revision 6/).waitFor();
  assert.equal(await button('Edit template designs').count(), 0);
  const opened = page.context().waitForEvent('page');
  await settings().getByRole('link', { name: 'Open template' }).press('Enter');
  page = await opened;
  await ready();
  assert.deepEqual(await current(), original);
  await editDesigns();
  const designer = page;
  await client.bringToFront();
  page = client;
  assert.deepEqual(await current(), prior);
  assert.equal(await button('Update template').count(), 0);
  await designer.bringToFront();
  page = designer;
  await keep('Offer a smaller A5 design');
  const latest = await current();
  await client.bringToFront();
  page = client;
  await button('Update template').waitFor();
  await settings().getByText(/revision 7.*smaller A5/).waitFor();
  assert.deepEqual(await current(), prior);
  await button('Update template').press('Enter');
  await format().and(page.locator(':focus')).waitFor();
  assert.equal(await format().inputValue(), 'A4');
  assert.match((await current()).items[0].stylesheet, /A4 landscape/);
  await closeSettings();
  const updated = await current();
  assert.equal(updated.items[0].templateRevision, latest.head);
  assert.equal(updated.items[0].templateTarget, original.id);
  assert.equal(updated.items[0].formats.length, 3);
  assert(updated.items[0].formats.some(sheet => sheet.includes('A4 landscape')));
  assert.equal(updated.items[0].headerCells[0].text, 'Studio Kade  /  Cartography '.repeat(5));
  assert.deepEqual(updated.items[0].headerCells[1],
    { align: 'right', fields: true, weight: 1, text: '{page}' });
  assert.equal(updated.items[0].footerCells[0].text, 'Page {page} of {pages}');
  assert.equal(updated.items[0].footerCells[0].fields, true);
  const firstSheet = page.locator('.solid-cobalt-paper').first();
  await firstSheet.locator('[data-side=header] em').waitFor();
  await firstSheet.locator('[data-side=footer] strong')
    .filter({ hasText: /^Page 1 of / }).waitFor();
  await page.locator('.solid-cobalt-paper').first().getByText(/^Page 1 of /).waitFor();
  assert.equal(await button('Edit footer on page 1').count(), 0);
  assert.deepEqual(updated.items.slice(1), prior.items.slice(1));
  assert.deepEqual(updated.items[0].retained, prior.items[0].retained);
  await more('Undo');
  await ready();
  assert.deepEqual(await current(), prior);
  await more('Redo');
  await ready();
  await page.keyboard.press('Escape');
  await keep('Use the new template');
  await page.reload();
  await ready();
  assert.deepEqual((await current()).items, updated.items);
  await more('Document settings');
  await settings().getByText(/Studio Kade.*revision 7/).waitFor();
  assert.equal(await button('Update template').count(), 0);
  await button('Close document settings').tap();
  console.log('Opened template offline, kept design, updated, undid and restored');
}

async function sharedDock() {
  const block = page.locator('.muze-solid-notebook-block-tools');
  const row = block.locator('.solid-cobalt-tool-row:first-child');
  const paragraph = prose('To reserve');
  const edit = button('Edit footer on page 1');
  const stable = async () => {
    await button('Align').waitFor();
    await page.evaluate(() => solidCobaltApp.binding.whenIdle());
    const before = await row.boundingBox();
    for (const group of ['Text', 'Align', 'Values', 'Cell']) {
      await button(group).tap();
      await block.locator('[aria-expanded=true][data-simply-value=' + group + ']').waitFor();
      assert.equal(await block.locator('.solid-cobalt-tool-row[role=group]:visible').count(), 1);
      assert.deepEqual(await row.boundingBox(), before);
    }
    await button('Cell').tap();
  };
  const footer = page.getByLabel('Footer · All pages');
  async function checkPointer(edge) {
    await page.waitForFunction(edge => {
      const selection = getSelection().getRangeAt(0).getBoundingClientRect();
      const bar = document.querySelector('.muze-solid-notebook-block-tools');
      const box = bar.getBoundingClientRect();
      const style = getComputedStyle(bar, '::before');
      const tip = box.left + parseFloat(style.left) + parseFloat(style.width) / 2;
      const target = selection[edge];
      const left = Math.max(8, Math.min(target - box.width / 2, innerWidth - box.width - 8));
      return Math.abs(tip - target) < 1 && Math.abs(box.left - left) < 1;
    }, edge);
  }
  await edit.tap();
  await footer.and(page.locator(':focus')).waitFor();
  await footer.press('End');
  await checkPointer('right');
  await footer.press('Shift+Home');
  await checkPointer('left');
  await footer.press('Home');
  await footer.press('Shift+End');
  await checkPointer('right');
  await button('Align').tap();
  await button('Align right').tap();
  await footer.press('End');
  await checkPointer('right');
  await button('Align left').tap();
  await button('Align').tap();
  await stable();
  await button('Dock block toolbar').tap();
  await button('Float block toolbar').waitFor();
  await stable();
  await paragraph.focus();
  await button('Align').waitFor({ state: 'hidden' });
  await button('Float block toolbar').waitFor();
  await paragraph.press('End');
  await button('Values').tap();
  await block.getByRole('button', { name: 'Insert value' }).tap();
  const chooser = page.getByRole('dialog', { name: 'Insert value' });
  await chooser.getByText('rate', { exact: true }).waitFor();
  assert.doesNotMatch(await chooser.innerText(), /\$\.page/);
  await chooser.getByText('Page number', { exact: true }).tap();
  await paragraph.locator('[aria-label="Page number · 1"]').waitFor();
  await ready();
  await edit.tap();
  await button('Align').waitFor();
  await button('Float block toolbar').waitFor();
  await button('Values').tap();
  await button('Insert value').tap();
  assert.equal(await chooser.getByText('rate', { exact: true }).count(), 0);
  await chooser.getByText('Page count', { exact: true }).tap();
  await footer.and(page.locator(':focus')).waitFor();
  assert.match(await footer.textContent(), /\{pages\}/);
  await footer.press('Control+a');
  await button('Text').tap();
  await button('Italic').tap();
  await footer.locator('em').waitFor();
  await button('Edit footer on page 1').locator('em').waitFor();
  assert.equal(await paragraph.locator('em').count(), 0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await button('History').waitFor();
  await button('Text').tap();
  await stable();
  await button('Float block toolbar').tap();
  await button('Dock block toolbar').waitFor();
  await stable();
  await button('Close block toolbar').tap();
  await edit.and(page.locator(':focus')).waitFor();
  console.log('Stable contextual groups, shared dock and insertion targets passed');
}

async function printLetter(label, width, height) {
  const path = join(output, label + '.pdf');
  await page.pdf({ path, preferCSSPageSize: true });
  const info = execFileSync('pdfinfo', [path], { encoding: 'utf8' });
  const size = info.match(/^Page size:\s+([\d.]+) x ([\d.]+) pts/m);
  assert(Math.abs(Number(size[1]) - width) < 1);
  assert(Math.abs(Number(size[2]) - height) < 1);
  const text = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' });
  assert.match(text, /RIVER CLUB/);
  assert.equal(text.split('\f').filter(part => part.trim()).length, 1);
  assert.match(text, /STUDIO KADE/);
  assert.match(text, /€1140/);
  assert.doesNotMatch(text, /Inspect|Template format|Save to Pod|127\.0\.0\.1/);
}

try {
  source.context().on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  source.on('pageerror', error => errors.push(error.message));
  source.setDefaultTimeout(7500);
  const start = performance.now();
  await source.goto(url);
  await ready();
  console.log('Ready in ms', Math.round(performance.now() - start));
  const original = await current();
  assert.equal(original.count, 6);
  await borrow('Use as template');
  const client = page;
  const copy = await current();
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.count, 1);
  assert.equal(copy.origin[0].target, original.id);
  assert.equal(copy.origin[0].at, original.head);
  const expected = structuredClone(original.items);
  expected[0].templateTarget = original.id;
  expected[0].templateRevision = original.head;
  assert.deepEqual(copy.items, expected);
  await prose('Prepared for').fill('Prepared for River Club · 21 December 2026');
  await run();
  await page.context().setOffline(true);
  const draft = page.locator('.solid-cobalt-draft');
  assert.equal(await draft.locator('.solid-cobalt-row').count(), 0);
  assert.doesNotMatch(await draft.innerText(), /Origin|urn:/);
  await button('History').tap();
  const history = page.getByRole('complementary', { name: 'History' });
  const origin = history.getByText('Origin', { exact: true });
  assert.equal(await history.getByText(original.id, { exact: true }).isVisible(), false);
  await history.evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
  await origin.press('Enter');
  await history.getByText(original.id, { exact: true }).waitFor();
  await history.getByText(original.head, { exact: true }).waitFor();
  const compare = history.getByRole('button', { name: /^Compare with / });
  await compare.waitFor();
  assert(await history.evaluate(el => el.scrollWidth <= el.clientWidth));
  await compare.press('Enter');
  await button('Close comparison').tap();
  await ready();
  console.log('Origin stays in History and opens the source comparison offline');
  await checkFormat('A4');
  await format().selectOption({ label: 'Letter' });
  await closeSettings();
  assert.match((await current()).items[0].stylesheet, /margin: 19mm/);
  await checkFormat('Letter');
  await button('Close document settings').tap();
  await more('Undo');
  await ready();
  assert.deepEqual((await current()).items[0], copy.items[0]);
  await more('Redo');
  await ready();
  await page.setViewportSize({ width: 1160, height: 900 });
  await printLetter('Letter', 612, 792);
  await checkFormat('Letter');
  await format().selectOption({ label: 'A4' });
  await closeSettings();
  await printLetter('A4', 595, 842);
  await keep('Offer River Club a workshop for €1140');
  const offered = await current();
  const offer = await save('offer');
  await changeRate(2, '80', '960');
  await more('Undo');
  await ready();
  await page.locator('[data-result="1140"]').waitFor();
  assert.deepEqual(await rates().allInnerTexts(), ['12', '95', '95']);
  await borrow();
  const privateCopy = page;
  assert.equal((await current()).origin[0].at, offered.head);
  await run();
  await changeRate(2, '80', '960');
  await keep('Private trial at €80');
  await save('trial');
  assert.equal(await client.evaluate(() =>
    solidCobaltApp.runtime.documents.source), offer);
  await client.bringToFront();
  page = client;
  await button('Close history').tap();
  await prose('To reserve').focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.insertText('Our original offer was €1140. ');
  await changeRate(1, '97', '1164');
  await changeRate(2, '98', '1176');
  await prose('Our original offer was €1140').waitFor();
  await keep('Correct the rate and preserve the original offer');
  const corrected = await save('corrected');
  assert.doesNotMatch(corrected, /Private trial|rdf:value "80"/);
  assert.match(corrected, /Our original offer was €1140/);
  assert.deepEqual(await privateCopy.locator('[data-solid-cobalt-value]')
    .allInnerTexts(), ['12', '80', '80']);
  await ready();
  await client.reload();
  await ready();
  assert.deepEqual(await rates().allInnerTexts(), ['12', '98', '98']);
  await prose('Our original offer was €1140').waitFor();
  assert.equal((await current()).count, 3);
  assert.deepEqual(await current(source), original);
  await updateDesign(client, original);
  assert.equal((await current(privateCopy)).items[0].templateRevision, original.head);
  // A derived notebook can place page values in its own prose.
  for (const id of ['pageNr', 'pagesTotal']) {
    await prose('To reserve').focus();
    await page.keyboard.press('End');
    await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
    await button('Insert value').tap();
    await page.getByText(id === 'pageNr' ? 'Page number' : 'Page count', { exact: true }).tap();
    await page.locator('[data-solid-cobalt-result="' + id + '"][data-result]').waitFor();
    await ready();
  }
  await page.reload();
  await ready();
  const total = await page.locator('.solid-cobalt-paper').count();
  for (const id of ['pageNr', 'pagesTotal']) {
    await page.locator('[data-solid-cobalt-result="' + id + '"][data-result="' +
      total + '"]').waitFor();
  }
  page = source;
  await source.bringToFront();
  await button('Close history').tap();
  await sharedDock();
  assert.deepEqual(errors, []);
  console.log('Offline copy, layout Undo, two prints and repeated rate passed');
}
finally {
  await browser.close();
}
