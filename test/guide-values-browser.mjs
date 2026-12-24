import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4701/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 }, colorScheme: 'dark', hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', error => { console.log(error.message); errors.push(error.message); });
    const button = name => page.getByRole('button', { name, exact: true });
    const field = name => page.getByLabel(name, { exact: true });
    const option = name => page.getByRole('option', { name, exact: true });
    async function values(name) {
      await button('Inspect').tap();
      await page.getByRole('tab', { name: /Values/ }).tap();
      await page.getByRole('button', { name: new RegExp('^' + name + '\\b') }).tap();
    }
    await page.goto(new URL('styleguide.html', base).href);
    await button('Select guide.css').waitFor();
    assert.equal(await page.locator('[data-kind=table]').count(), 0);
    await values('Component');
    const label = field('Name · row 3');
    await label.tap();
    await label.fill('Purpose');
    const type = field('Type · row 3');
    await type.tap();
    await type.fill('Instructions');
    await option('Add “Instructions” to Types').tap();
    const editor = field('Editor · row 4');
    await editor.and(page.locator(':focus')).waitFor();
    await editor.press('Alt+ArrowDown');
    await option('Text').tap();
    await editor.filter({ hasText: 'Text' }).waitFor();
    await button('Close inspector').tap();
    await button('Select guide.css').press('Enter');
    await page.locator('summary').filter({ hasText: 'Purpose' }).tap();
    await field('Purpose').fill('Still editable');
    await page.waitForFunction(() => window.solidCobaltApp.runtime.items[1].value
      .fields?.some(field => field.text === 'Still editable'));
    await field('HTML source').press('Escape');
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await context.setOffline(true);
    await page.reload();
    await button('Select guide.css').waitFor();
    await values('Types');
    await editor.filter({ hasText: 'Text' }).waitFor();
    await button('Close inspector').tap();
    await values('Component');
    await type.filter({ hasText: 'Instructions' }).waitFor();
    await type.tap();
    await type.press('Alt+ArrowDown');
    await option('Instructions').waitFor();
    await type.press('Escape');
    await button('Close inspector').tap();
    await button('Select guide.css').press('Enter');
    assert.equal(await field('Purpose').inputValue(), 'Still editable');
    assert.deepEqual(errors, []);
    console.log(width, 'hidden tables, add, focus, component editing and offline recovery');
    await context.close();
  }
}
finally {
  await browser.close();
}
