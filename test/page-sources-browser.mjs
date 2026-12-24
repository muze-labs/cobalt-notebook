import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4674/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const title = page => page.evaluate(() => window.solidCobaltApp.runtime.items[0]);

async function sources(page) {
  await page.locator('.solid-cobalt-prose').first().waitFor();
  await button(page, 'Inspect').click();
  await page.getByRole('tab', { name: 'Sources' }).press('Enter');
  await page.waitForFunction(() => CSS.highlights.get('solid-cobalt-file-key')?.size);
}
async function sheet(page, name) {
  await page.locator('.solid-cobalt-files summary').filter({ hasText: name }).press('Enter');
  const field = page.getByRole('textbox', { name });
  await field.waitFor();
  return field;
}

try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 }, colorScheme: 'dark'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(10000);
    await page.goto(new URL('muze.html', base).href);
    await sources(page);
    const a4 = await sheet(page, 'A4 · Page CSS · Current');
    const original = await a4.inputValue();
    assert.match(original, /size: A4 portrait/);
    const edited = original.replace('20mm', '25mm');
    await a4.fill(edited + '\n.bad {');
    await page.getByRole('alert').filter({ hasText: 'not saved' }).waitFor();
    assert.equal((await title(page)).stylesheet, original);
    await a4.fill(edited);
    await page.waitForFunction(() => document.querySelector('.solid-cobalt-sheet')
      .style.getPropertyValue('--solid-paper-margin').trim() === '25mm');
    const letter = await sheet(page, 'Letter · Page CSS');
    const other = (await letter.inputValue()).replace('20mm', '17mm');
    await letter.fill(other);
    assert.deepEqual((await title(page)).formats, [edited, other]);
    assert.equal((await title(page)).stylesheet, edited);
    await button(page, 'Close inspector').click();
    await button(page, 'More').click();
    await button(page, 'Document settings').click();
    const format = page.locator('select[name=format]');
    assert.equal(await format.inputValue(), 'A4');
    await format.selectOption({ label: 'Letter' });
    await button(page, 'Close document settings').click();
    assert.equal((await title(page)).stylesheet, other);
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.context().setOffline(true);
    await page.reload();
    await sources(page);
    assert.equal(await (await sheet(page, 'Letter · Page CSS · Current')).inputValue(), other);
    assert.equal(await (await sheet(page, 'A4 · Page CSS')).inputValue(), edited);
    assert.deepEqual(errors, []);
    console.log(width, 'A4 and Letter, validation, settings selection and offline reload');
    await page.close();
  }
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.context().route('**/blocks/design.min.js', route => route.abort());
  await page.goto(new URL('invoice.html', base).href);
  await sources(page);
  assert(!await (await sheet(page, 'A4 · Page CSS')).isEditable());
  console.log('Invoice shows inherited CSS without Component');
}
finally {
  await browser.close();
}
