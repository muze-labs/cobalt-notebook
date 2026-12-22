import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const folder = await mkdtemp(tmpdir() + '/portable-');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
let page;
const button = name => page.getByRole('button', { name, exact: true });
const amount = text => page.locator('[data-result="' + text + '"]').first();
async function open(path, target, width = 390) {
  const started = performance.now();
  page = await browser.newPage({ offline: true, viewport: { width, height: 844 } });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!/^(file|blob|data):/.test(request.url())) {
      errors.push(request.url());
    }
  });
  await page.goto(pathToFileURL(path).href);
  await amount(target).waitFor();
  console.log(target, 'offline in', Math.round(performance.now() - started), 'ms');
}
async function corner(name) {
  await button('Notebook menu').click();
  await page.locator('#muze-solid-ui-account-menu').getByRole('button',
    { name, exact: true }).press('Enter');
}
async function download(name, history = false) {
  await corner('Keep a copy…');
  if (history) {
    await page.getByLabel('Include kept revisions').check();
  }
  const pending = page.waitForEvent('download');
  await button('Download HTML').click();
  await (await pending).saveAs(folder + '/' + name);
}
async function styles() {
  await button('More').click();
  await button('Document settings').click();
  await button('Edit template designs').click();
  await page.getByRole('tab', { name: 'CSS' }).click();
  return page.getByLabel('Document CSS');
}
try {
  await open('dist/quotation.html', '1140');
  await corner('About this notebook');
  await page.getByRole('dialog').getByText(/Cobalt Notebook/).waitFor();
  await page.keyboard.press('Escape');
  const rate = page.getByRole('textbox', { name: /^rate/i }).first();
  await rate.fill('oops');
  await corner('Keep a copy…');
  await button('Download HTML').click();
  await page.getByText(/correct any invalid numbers/).first().waitFor();
  assert.equal(await rate.inputValue(), 'oops');
  await rate.fill('80');
  await amount('960').waitFor();
  const warning = page.waitForEvent('dialog');
  const reload = page.reload({ timeout: 1200 }).catch(() => null);
  const prompt = await warning;
  assert.equal(prompt.type(), 'beforeunload');
  await prompt.dismiss();
  await reload;
  await corner('Undo');
  await amount('1140').waitFor();
  await corner('Redo');
  await amount('960').waitFor();
  await download('fee.html');
  await page.reload();
  await amount('1140').waitFor();
  await page.close();
  await open(folder + '/fee.html', '960');
  await page.close();

  await open('dist/north-quay.html', '€2,400,000');
  await amount('€2,400,000').press('Enter');
  await button('Hide explanation').and(page.locator(':focus')).waitFor();
  await page.getByRole('textbox', { name: 'increase' }).fill('15');
  await amount('€2,697,000').waitFor();
  await corner('Edit');
  await page.setViewportSize({ width: 1280, height: 860 });
  await button('More').click();
  await button('Console').click();
  const consoleInput = page.getByRole('textbox', { name: 'Console input' });
  await consoleInput.fill('7 * 13');
  await consoleInput.press('Enter');
  await page.locator('.solid-cobalt-console-entry').getByText('91', { exact: true }).waitFor();
  await button('Inspect').click();
  const css = await styles();
  const original = await css.inputValue();
  const modified = original.replace(/#143537/ig, '#482061');
  assert.notEqual(modified, original);
  await css.fill(modified);
  await button('Close document settings').click();
  await button('History').click();
  await button('Keep revision').click();
  await page.locator('dialog[open] textarea').fill('Revised quay design');
  await page.locator('dialog[open]').getByRole('button', { name: 'Keep revision' }).click();
  await page.getByText('Revised quay design', { exact: true }).first().waitFor();
  await download('quay.html', true);
  await page.close();
  await open(folder + '/quay.html', '€2,697,000', 1024);
  await corner('Edit');
  assert.match(await (await styles()).inputValue(), /#482061/);
  await button('Close document settings').click();
  await button('History').click();
  await page.getByText('Revised quay design', { exact: true }).first().waitFor();
  await download('fresh.html');
  await page.close();
  await open(folder + '/fresh.html', '€2,697,000');
  assert.equal(await page.evaluate(() =>
    solidCobaltApp.runtime.documents.book.revisions.size), 1);
  await corner('About this notebook');
  const turtle = page.waitForEvent('download');
  await button('Export current data (.ttl)').click();
  assert.match((await turtle).suggestedFilename(), /\.ttl$/);
  assert.deepEqual(errors, []);
  console.log('Offline reader, forms, editor, revision choice and second generation passed');
}
catch (error) {
  console.error(errors, (await page.locator('body').innerText()).slice(0, 900));
  await page.screenshot({ path: tmpdir() + '/portable-failure.png' });
  throw error;
}
finally {
  await browser.close();
  await rm(folder, { recursive: true, force: true });
}
