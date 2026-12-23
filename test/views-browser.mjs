import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { follow, openNotebook } from '../src/notebook/document.mjs';
import { stylesheet } from '../experiments/views/source.mjs';

const browser = await chromium.launch({ channel: 'chrome' });
const file = new URL('../dist/views.html', import.meta.url);
const errors = [];

async function trial(width) {
  const page = await browser.newPage({ viewport: { width, height: 840 }, hasTouch: true });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith(file.href)) {
      errors.push(request.url());
    }
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const radius = locator => locator.evaluate(el => getComputedStyle(el).borderTopLeftRadius);
  const invite = button('Invite one more guest');
  async function visit(section) {
    await page.goto(file.href + '#' + section);
    await page.locator('#' + section).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  async function download(name) {
    const event = page.waitForEvent('download');
    await button(name).click();
    return readFile(await (await event).path(), 'utf8');
  }
  await page.context().setOffline(true);
  await visit('guide');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.cn-paint').count(), 6);
  await page.locator('.cn-index a[href="#buttons"]').tap();
  const control = page.locator('#cn-radius');
  await control.press('End');
  await page.waitForFunction(() => getComputedStyle(
    document.querySelector('.cn-specimen a')).borderTopLeftRadius === '24px');
  const example = page.getByRole('link', { name: 'Open report' });
  assert.equal(await radius(example), '24px');
  await example.tap();
  await invite.waitFor();
  assert.equal(await radius(invite), '2px');
  await invite.press('Enter');
  await page.getByText(/weekend brings in €535/).waitFor();
  assert.equal(await page.locator('[data-free]').count(), 13);
  assert.deepEqual(await page.locator('.cn-ticket b').allTextContents(), ['€240', '€235']);
  await visit('buttons');
  await button('Apply to weekend').tap();
  await page.getByText(/24 px. Styles match/).waitFor();
  await visit('tables');
  await page.locator('#cn-heading').fill('Patrons <em>');
  await visit('weekend');
  await page.reload();
  await invite.waitFor();
  assert.equal(await radius(invite), '24px');
  assert.equal(await page.locator('#tables thead th').nth(1).textContent(), 'Patrons <em>');
  assert.equal(await page.locator('#accounts thead th').nth(1).textContent(), 'Tickets');
  assert.deepEqual(await page.locator('tfoot td').allTextContents(), ['€535', '€535']);
  await page.getByText('How the views work').click();
  const report = openNotebook(await download('Download report source ↓'));
  const guide = openNotebook(await download('Download linked style guide ↓'));
  const pin = report.current.links.find(link => link.target === guide.id);
  const css = stylesheet(follow(pin, guide).markdown);
  assert.match(css, /--ds-button-radius: 24px/);
  assert.doesNotMatch(css, /@import/);
  await visit('source');
  assert((await download('Download CSS ↓')).endsWith(css));
  await visit('buttons');
  await button('Undo application').click();
  await visit('forms');
  await page.locator('#cn-guests').fill('61');
  await page.getByText(/Enter a whole number/).waitFor();
  await page.locator('#cn-guests').fill('60');
  await visit('weekend');
  assert(await invite.isDisabled());
  assert.equal(await radius(invite), '2px');
  await button('Reset').click();
  await page.getByText(/weekend brings in €540/).waitFor();
  await page.emulateMedia({ media: 'print' });
  assert(!await invite.isVisible());
  assert(await page.locator('#accounts table').isVisible());
  assert.deepEqual(errors, []);
  console.log(width, 'offline guide, style pin, tickets, independent headings and reset passed');
  await page.close();
}

try {
  await trial(390);
  await trial(1280);
}
finally {
  await browser.close();
}
