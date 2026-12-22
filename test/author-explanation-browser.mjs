import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const folder = await mkdtemp(tmpdir() + '/explain-');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
let page;
const button = name => page.getByRole('button', { name, exact: true });
const inspector = () => page.locator('.solid-cobalt-inspector');
const tool = name => page.getByRole('group', { name: 'Figure tools' })
  .getByRole('button', { name, exact: true });
async function corner(name) {
  await button('Notebook menu').tap();
  await page.locator('#muze-solid-ui-account-menu')
    .getByRole('button', { name, exact: true }).press('Enter');
}
async function open(file) {
  page = await browser.newPage({
    offline: true, hasTouch: true, reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 }
  });
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(file).href);
  await page.locator('[data-result]').first().waitFor();
}
// Read the inert data block without launching the bundled editor.
async function turtle(file) {
  const inert = await browser.newPage({ offline: true, javaScriptEnabled: false });
  await inert.goto(pathToFileURL(file).href);
  const data = await inert.locator('#solid-portable-data').textContent();
  await inert.close();
  return Buffer.from(data, 'base64').toString('utf8');
}
async function save(file) {
  await corner('Keep a copy…');
  const pending = page.waitForEvent('download');
  await button('Download HTML').click();
  await (await pending).saveAs(file);
  await page.close();
  await open(file);
}
async function blocks() {
  return page.evaluate(() => solidCobaltApp.runtime.items);
}

try {
  await open('dist/quotation.html');
  await corner('Edit');
  const before = await blocks();
  await page.locator('[data-result="1140"]').tap();
  await tool('Add explanation').and(page.locator(':focus')).waitFor();
  assert.equal(await inspector().isVisible(), false);
  await page.keyboard.press('Escape');
  await tool('Add explanation').waitFor({ state: 'hidden' });
  await page.locator('[data-result="1140"]').tap();
  await tool('Add explanation').tap();
  const caret = page.locator('.solid-cobalt-prose:focus');
  await caret.waitFor();
  assert.equal(await caret.innerText().then(text => text.trim()), '');
  await page.keyboard.press('Control+z');
  await button('Hide explanation').waitFor({ state: 'hidden' });
  assert.deepEqual(await blocks(), before);
  await page.keyboard.press('Control+Shift+z');
  await button('Hide explanation').waitFor();
  await caret.waitFor();
  const detail = 'Includes two hours of preparation.';
  await page.keyboard.insertText(detail);
  const heading = page.locator('li[data-kind=heading] .solid-cobalt-prose')
    .filter({ hasText: 'Explanation' });
  await heading.tap();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  const question = 'What does the fee cover?';
  await page.keyboard.insertText(question);
  await button('Hide explanation').tap();
  await button(question).waitFor();
  await page.getByText('Next steps', { exact: true }).first().waitFor();
  const target = (await blocks()).find(item => item.explanationTarget).explanationTarget;
  await save(folder + '/quote.html');
  const data = await turtle(folder + '/quote.html');
  assert.match(data, /explanationTarget/);
  assert(data.includes(target) && data.includes(detail));
  await page.locator('[data-result="1140"]').press('Enter');
  await page.getByText(detail).first().waitFor();
  await corner('Edit');
  await page.locator('[data-result="1140"]').tap();
  await tool('Inspect').tap();
  await inspector().getByText('Opens · ' + question).waitFor();
  await button('Close inspector').tap();
  await page.locator('[data-result="1140"]').tap();
  await tool('Remove explanation').tap();
  await button('Inspect figure').waitFor({ state: 'hidden' });
  await page.getByText(detail).first().waitFor();
  await button('More').tap();
  await button('Undo').tap();
  await button('Inspect figure').waitFor();
  assert.ok((await blocks()).some(item => item.explanationTarget === target));
  if (!await page.locator('#solid-cobalt-more:popover-open').count()) {
    await button('More').tap();
  }
  await button('Redo').tap();
  await page.keyboard.press('Escape');
  await button('Inspect figure').waitFor({ state: 'hidden' });
  await page.getByText(detail).first().waitFor();
  const amount = page.locator('[data-result="1140"]');
  await amount.tap();
  await tool('Link explanation').tap();
  await tool('Back').tap();
  await tool('Link explanation').press('Enter');
  await tool(question).press('Enter');
  await button('Inspect figure').waitFor();
  assert.ok((await blocks()).some(item => item.explanationTarget === target));
  assert.equal(await inspector().isVisible(), false);
  await amount.tap();
  await tool('Link explanation').tap();
  await tool('Next steps').tap();
  await button('Next steps').waitFor();
  await amount.tap();
  await tool('Remove explanation').tap();
  await button('Inspect figure').waitFor({ state: 'hidden' });
  const fee = page.locator('.solid-cobalt-prose').filter({ hasText: 'Workshop fee' });
  await fee.tap();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await button('Link explanation').tap();
  await tool(question).waitFor();
  await page.keyboard.press('Escape');
  await fee.tap();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await button('Add explanation').tap();
  await page.locator('.solid-cobalt-prose:focus').waitFor();
  await page.keyboard.insertText('New breakdown');
  await page.getByText('New breakdown').first().waitFor();
  await page.close();
  console.log('One undo, redo, typing, rename, export and unlink passed');

  assert.match(await turtle('dist/north-quay.html'), /explanationTarget/);
  await open('dist/north-quay.html');
  await corner('Edit');
  await button('Can we afford it?').press('Enter');
  const targetHeading = page.locator('li[data-kind=heading] .solid-cobalt-prose')
    .filter({ hasText: 'Can we afford it?' });
  await button('Hide explanation').and(page.locator(':focus')).waitFor();
  await targetHeading.press('Home');
  await page.locator('li[data-kind=heading][data-active]:focus-within')
    .filter({ hasText: 'Can we afford it?' }).locator('.solid-cobalt-add').press('Enter');
  await button('Block settings').tap();
  await page.getByText('Opened by price in block 4').waitFor();
  await page.getByLabel('Block type and level').selectOption({ label: 'Paragraph' });
  await button('Apply block').tap();
  await button('Repair explanation…').tap();
  await inspector().getByText(/Explanation unavailable/).waitFor();
  await button('Close inspector').tap();
  await button('More').tap();
  await button('Undo').tap();
  await button('Inspect figure').tap();
  await inspector().locator('summary').filter({ hasText: 'Link to existing' }).tap();
  const alternate = 'What if the price rises?';
  await inspector().getByRole('button', { name: alternate }).tap();
  await button(alternate).waitFor();
  await page.getByRole('heading', { name: 'Can we afford it?' }).waitFor();
  await save(folder + '/quay.html');
  await button(alternate).waitFor();
  await corner('Edit');
  await button('Inspect figure').tap();
  await button('Unlink explanation').tap();
  await save(folder + '/unlinked.html');
  await page.getByRole('heading', { name: alternate }).waitFor();
  assert.equal(await page.locator('.solid-cobalt-explain:visible').count(), 0);
  await corner('Edit');
  await page.setViewportSize({ width: 1160, height: 840 });
  await page.locator('[data-result="€2,400,000"]').click();
  await tool('Add explanation').press('Enter');
  await page.locator('.solid-cobalt-prose:focus').waitFor();
  await page.keyboard.insertText('Estimate basis');
  await page.getByText('Estimate basis').first().waitFor();
  assert.deepEqual(errors, []);
  console.log('Existing target, explicit unlink across reload and second notebook passed');
}
catch (error) {
  console.error(errors, (await page.locator('body').innerText()).slice(-540));
  throw error;
}
finally {
  await browser.close();
  await rm(folder, { recursive: true, force: true });
}
