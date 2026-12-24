import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4664/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const context = page.context();
  await context.route('**/blocks/design.min.js', route => route.abort());
  await page.goto(new URL('styleguide.html', base).href);
  const source = page.getByRole('textbox', { name: 'design-editor.mjs' });
  async function inspect() {
    await page.locator('.solid-cobalt-prose').first().waitFor();
    await page.getByRole('button', { name: 'Inspect', exact: true }).click();
    await page.getByRole('tab', { name: 'Sources' }).press('Enter');
    await page.locator('summary').filter({ hasText: 'design-editor.mjs' }).press('Enter');
    await source.waitFor();
  }
  await inspect();
  assert.match(await source.inputValue(), /export function mount/);
  assert.equal(await page.locator('.solid-cobalt-blocks .solid-cobalt-unavailable:visible').count(), 2);
  await source.fill('// Repair without the provider');
  await page.waitForFunction(() => window.solidCobaltApp.runtime.items[0].sourceFiles.some(item =>
    item.text === '// Repair without the provider'));
  await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await page.reload();
  await inspect();
  assert.equal(await source.inputValue(), '// Repair without the provider');
  assert.deepEqual(errors, []);
  console.log('Editor source stayed editable with both guide specimens unavailable');
}
finally {
  await browser.close();
}
