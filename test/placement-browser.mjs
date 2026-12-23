import { openRelations } from './open-relations.mjs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:4652/placement.html';
assert.equal(new URL(url).hostname, '127.0.0.1');
const output = await mkdtemp(join(tmpdir(), 'placement-'));
console.log('Trial files', output);
const browser = await chromium.launch({ channel: 'chrome' });
const source = await browser.newPage({
  viewport: { width: 360, height: 800 }, hasTouch: true
});
let page = source;
const button = name => page.getByRole('button', { name, exact: true });
const settings = () => page.getByRole('complementary', { name: 'Document settings' });
const format = () => settings().getByLabel('Template format');
const errors = [];

async function ready() {
  page.setDefaultTimeout(7500);
  await page.getByRole('heading', { name: 'Harbour voices', exact: true }).waitFor();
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

async function closeSettings() {
  await button('Close document settings').press('Enter');
  await settings().waitFor({ state: 'hidden' });
  await ready();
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

const heading = name => page.getByRole('heading', { name, exact: true });
const table = n => page.getByText('Table ' + n + ' · Listening stops', { exact: true });
const footer = text => page.locator('[data-side=footer].solid-cobalt-running')
  .filter({ hasText: text });
const running = () => page.locator('.solid-cobalt-running').allInnerTexts();

async function followLabels() {
  await button('Inspect').tap();
  const panel = page.locator('.solid-cobalt-inspector');
  const uses = panel.getByRole('group', { name: 'Used by' });
  await panel.getByRole('tab', { name: 'Functions' }).press('Enter');
  await panel.getByText('tableLabel', { exact: true }).tap();
  await openRelations(uses);
  await uses.getByRole('button', { name: 'Table 1 · stops' }).waitFor();
  await button('Stop calculations').press('Space');
  await page.getByText('[tableLabel]', { exact: true }).first().waitFor();
  await openRelations(uses);
  await uses.getByRole('button', { name: 'Table 2 · stops' }).press('Enter');
  const focused = page.locator('[data-kind=table]').nth(1).locator(':focus');
  await focused.waitFor();
  assert.ok(await focused.evaluate(node => node.getBoundingClientRect().top < innerHeight));
  await button('Inspect').tap();
  await panel.getByRole('textbox', { name: 'Code for tableLabel' }).waitFor();
  await button('Run calculations').press('Space');
  await panel.getByText('Review the code', { exact: false }).waitFor();
  await button('Run calculations').press('Space');
  await table(2).waitFor();
  await button('Close inspector').tap();
  await button('Inspect').tap();
  await panel.getByRole('tab', { name: 'Functions' }).press('Enter');
  await panel.getByText('footer', { exact: true }).tap();
  await openRelations(uses);
  await uses.getByRole('button', { name: 'Footer · All pages' }).press('Enter');
  await button('Edit footer on page 1').and(page.locator(':focus')).waitFor();
  console.log('Used by reaches the second table while stopped and the shared footer');
}

async function changeFooter() {
  await button('Inspect').tap();
  const panel = page.locator('.solid-cobalt-inspector');
  await panel.getByRole('tab', { name: 'Functions' }).press('Enter');
  await panel.getByText('footer', { exact: true }).tap();
  const code = panel.getByRole('textbox', { name: 'Code for footer' });
  await panel.getByText(/Page 2 footer → Harbour Trust · Delivery · 2 of 2/).waitFor();
  const previous = await code.inputValue();
  await code.fill(previous.replace(' of ', ' / '));
  await footer('Delivery · 2 / 2').waitFor();
  await button('Close inspector').tap();
}

try {
  source.context().on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
  source.on('pageerror', error => errors.push(error.message));
  const start = performance.now();
  await source.goto(url);
  await ready();
  console.log('Ready in ms', Math.round(performance.now() - start));
  await table(1).waitFor();
  await table(2).waitFor();
  await footer('Delivery · 2 of 2').waitFor();
  console.log('Labels in ms', Math.round(performance.now() - start));
  const original = await current();
  const tables = original.items.filter(item => item.kind === 'table');
  assert.equal(tables.length, 2);
  assert.equal(tables[1].definition, tables[0].id);
  assert.deepEqual(await running(), [
    'Harbour voices', 'Harbour Trust · Field notes · 1 of 2',
    'Field notes', 'Harbour Trust · Delivery · 2 of 2'
  ]);
  console.log('Loaded bytes', await page.evaluate(() => {
    const resources = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { count: resources.length,
      bytes: resources.reduce((sum, item) => sum + item.decodedBodySize, 0) };
  }));

  await followLabels();
  assert.deepEqual(await current(), original);
  await borrow('Use as template');
  const client = page;
  await footer('Delivery · 2 of 2').waitFor();
  await page.locator('[data-result="Harbour Trust"]').tap();
  const customer = page.getByRole('textbox', { name: 'Value of customer', exact: true });
  await customer.fill('River Club');
  await footer('River Club · Delivery · 2 of 2').waitFor();
  await button('Close inspector').tap();
  await heading('Delivery').fill('Shipping');
  await footer('Shipping · 2 of 2').waitFor();
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.reload();
  await ready();
  await footer('Shipping · 2 of 2').waitFor();
  await table(2).waitFor();
  console.log('Phone, same-length heading edit, pinned template and offline reload OK');

  await page.setViewportSize({ width: 1280, height: 900 });
  await more('Document settings');
  await format().waitFor();
  const opened = page.context().waitForEvent('page');
  await settings().getByRole('link', { name: 'Open template' }).press('Enter');
  page = await opened;
  await ready();
  await more('Document settings');
  await button('Edit template designs').press('Enter');
  const label = settings().getByLabel('Table label function');
  assert.equal(await label.inputValue(), 'tableLabel(here)');
  await label.selectOption('None');
  await table(1).waitFor({ state: 'hidden' });
  await label.selectOption('tableLabel(here)');
  await table(1).waitFor();
  await closeSettings();

  const editor = page.getByLabel('Footer · All pages');
  await button('Edit footer on page 1').press('Enter');
  async function insert(name) {
    await editor.and(page.locator(':focus')).waitFor();
    await editor.press('Home');
    await editor.press('Shift+End');
    if (!await button('Insert value').isVisible()) {
      await button('Values').tap();
    }
    await button('Insert value').tap();
    const dialog = page.getByRole('dialog', { name: 'Insert value' });
    await dialog.getByText(name, { exact: true }).tap();
    await editor.and(page.locator(':focus')).waitFor();
  }
  await insert('Current section');
  assert.equal((await running()).at(-1), 'Delivery');
  await insert('footer');
  await footer('Delivery · 2 of 2').waitFor();
  await editor.press('Escape');
  console.log('Table label selector and two Insert value choices OK');
  await changeFooter();
  await keep('Separate page numbers with a slash');
  const updated = await current();
  page = client;
  await page.bringToFront();
  await button('Update template').waitFor();
  assert.equal((await current()).items[0].templateRevision, original.head);
  await footer('Shipping · 2 of 2').waitFor();
  await button('Update template').press('Enter');
  await footer('River Club · Shipping · 2 / 2').waitFor();
  await closeSettings();
  assert.equal((await current()).items[0].templateRevision, updated.head);
  await more('Undo');
  await ready();
  await footer('Shipping · 2 of 2').waitFor();
  await more('Redo');
  await ready();
  await footer('River Club · Shipping · 2 / 2').waitFor();
  console.log('Edit on template, explicit update, Undo and Redo offline OK');
  await page.keyboard.press('Escape');
  const path = join(output, 'guide.pdf');
  await page.pdf({ path, preferCSSPageSize: true });
  const text = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' });
  const sheets = text.split('\f').filter(part => part.trim());
  assert.equal(sheets.length, 2);
  assert.match(sheets[0], /Harbour voices[\s\S]*Table 1 · Listening stops[\s\S]*Field notes · 1 \/ 2/);
  assert.match(sheets[1], /Field notes[\s\S]*Table 2 · Listening stops[\s\S]*Shipping · 2 \/ 2/);
  assert.doesNotMatch(text, /Inspect|Template format|Save to Pod|127\.0\.0\.1|^stops$/m);
  console.log('Two-page PDF matches the client');
  await button('Inspect').press('Enter');
  await button('Stop calculations').press('Space');
  await footer('[footer]').first().waitFor();
  await page.getByText('[tableLabel]', { exact: true }).first().waitFor();
  assert.equal((await running())[2], 'Field notes');
  await button('Close inspector').press('Enter');
  await more('Print or save PDF');
  const alert = page.getByText('Print with missing labels?', { exact: true });
  await alert.waitFor();
  await button('Cancel').press('Enter');
  console.log('Stop keeps section fields, print warns and can be cancelled');
  assert.deepEqual(errors, []);
}
catch (error) {
  console.error(errors, await running());
  await page.screenshot({path:join(output,'error.png')});
  throw error;
}
finally {
  await browser.close();
}
