import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4701/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 }, colorScheme: 'dark'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const field = name => page.getByLabel(name, { exact: true });
    const cell = (key, index) => page.getByRole('region', { name: 'Component', exact: true })
      .getByLabel(key + ' · row ' + index, { exact: true });
    const inspect = async () => {
      await button('Select guide.css').press('Enter');
      await field('HTML source').waitFor();
    };
    const close = () => field('HTML source').press('Escape');
    await page.goto(new URL('styleguide.html', base).href);
    // Exercise the same definitions placed back on the page.
    await button('Select guide.css').waitFor();
    for (const name of ['Component', 'Types']) {
      await button('Inspect').press('Enter');
      await page.getByRole('tab', { name: /Values/ }).click();
      await page.getByRole('button', { name: new RegExp('^' + name + '\\b') }).click();
      await button('More inspector actions').click();
      await button('Put back in notebook').click();
      await page.getByRole('region', { name, exact: true }).waitFor();
    }
    await cell('Name', 3).waitFor();
    await inspect();
    const note = field('Documentation');
    const summary = name => page.locator('summary').filter({ hasText: name });
    await note.waitFor({ state: 'hidden' });
    await summary('Documentation').press('Enter');
    await page.keyboard.press('Tab');
    await note.and(page.locator(':focus')).waitFor();
    const height = async () => (await note.boundingBox()).height;
    const initial = await height();
    const font = editor => editor.evaluate(node => getComputedStyle(node).fontFamily);
    assert.equal(await font(note), await font(field('HTML source')));
    assert.match(await font(note), /monospace/);
    await note.fill('One\nTwo\nThree\nFour\nFive');
    assert(await height() > initial);
    await note.fill('');
    await note.and(page.locator(':focus')).waitFor();
    assert.equal(await height(), initial);
    await note.pressSequentially('A guide only');
    assert.equal(await note.inputValue(), 'A guide only');
    await close();
    await cell('Name', 3).click();
    await cell('Name', 3).fill('Purpose');
    await inspect();
    await field('Purpose').waitFor();
    assert.equal(await field('Purpose').inputValue(), 'A guide only');
    await close();
    await cell('Type', 3).click();
    await button('Open table tools').click();
    await button('+ Row').press('Enter');
    await cell('Name', 4).and(page.locator('[contenteditable]')).waitFor();
    await cell('Name', 4).click();
    await cell('Name', 4).fill('Notes');
    await cell('Type', 4).click();
    await cell('Type', 4).fill('Text');
    await inspect();
    await summary('Notes').click();
    await field('Notes').fill('Keep me');
    await close();
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await inspect();
    await field('Purpose').waitFor();
    assert.equal(await field('Purpose').inputValue(), 'A guide only');
    assert.equal(await field('Notes').inputValue(), 'Keep me');
    const css = field('CSS source');
    const original = await css.inputValue();
    assert.match(original, /guide.css/);
    await close();
    const type = cell('Type', 1);
    await type.click();
    await type.fill('Text');
    await inspect();
    assert.equal(await css.isVisible(), false);
    assert.equal(await field('CSS').inputValue(), '');
    await close();
    await type.click();
    await type.fill('CSS');
    await inspect();
    await css.waitFor();
    assert.equal(await css.inputValue(), original);
    await close();
    await button('Select component').press('Enter');
    assert.equal(await field('Purpose').inputValue(), '');
    assert.equal(await field('Notes').inputValue(), '');
    assert.deepEqual(errors, []);
    console.log(width, 'rename, add and recover two fields offline');
    await context.close();
  }
}
finally {
  await browser.close();
}
