import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4664/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 840 } });
context.setDefaultTimeout(15000);
const errors = [];
context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const items = page => page.evaluate(() => window.solidCobaltApp.runtime.items);
async function open(name) {
  const page = await context.newPage();
  await page.goto(new URL(name + '.html', base).href);
  await page.locator('.solid-cobalt-blocks .solid-cobalt-prose').first().waitFor();
  return page;
}

try {
  const guide = await open('styleguide');
  const muze = await open('muze');
  const ds = await open('studio');
  const original = await items(ds);
  const title = (await items(muze))[0];
  assert.equal(title.componentTarget, original[0].componentTarget);
  assert.equal(title.componentRevision, original[0].componentRevision);
  assert.notEqual(title.templateTarget, title.componentTarget);
  assert(!(await items(guide)).some(item => item.kind === 'markdown'));
  await button(guide, 'Inspect').click();
  await guide.getByRole('tab', { name: 'Sources' }).click();
  await guide.locator('summary').filter({ hasText: 'rename-label' }).click();
  const caption = guide.getByRole('textbox', { name: 'rename-label' });
  await caption.fill('Rename HTML');
  await button(guide, 'Close inspector').click();
  await button(guide, 'History').click();
  await button(guide, 'Keep revision').click();
  const dialog = guide.getByRole('dialog', { name: 'Keep revision' });
  await button(dialog, 'Keep revision').click();
  await dialog.waitFor({ state: 'hidden' });
  await button(guide, 'Close history').click();
  await button(muze, 'More').click();
  await button(muze, 'Document settings').click();
  await button(muze, 'Update Inspector label').press('Enter');
  await button(muze, 'Select Muze signature').press('Enter');
  await button(muze, 'Rename HTML').waitFor();
  assert.deepEqual(await items(ds), original);
  assert.equal((await items(muze))[0].componentRevision, title.componentRevision);
  await muze.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await context.setOffline(true);
  await muze.reload();
  await button(muze, 'Select Muze signature').press('Enter');
  await button(muze, 'Rename HTML').waitFor();
  assert.deepEqual(errors, []);
  console.log('Muze adopted a Style Guide Inspector label offline across reload, The DS unchanged');
}
finally {
  await browser.close();
}
