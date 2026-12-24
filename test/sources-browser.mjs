import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4671/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 }, colorScheme: 'dark'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.context().route('**/blocks/design.min.js', route => route.abort());
    await page.goto(new URL('styleguide.html', base).href);
    const tab = name => page.getByRole('tab', { name, exact: true });
    const field = name => page.getByRole('textbox', { name, exact: true });
    const open = name => page.locator('summary').filter({ hasText: name }).press('Enter');
    await page.locator('.solid-cobalt-prose').first().waitFor();
    await page.getByRole('button', { name: 'Inspect', exact: true }).click();
    await tab('Sources').press('Enter');
    await page.waitForFunction(() => CSS.highlights.get('solid-cobalt-file-name')?.size > 100);
    await open('design-editor.mjs');
    const js = field('design-editor.mjs');
    const aligned = el => el.previousElementSibling.textContent === el.value &&
      el.getBoundingClientRect().x === el.previousElementSibling.getBoundingClientRect().x;
    assert(await js.evaluate(aligned));
    await js.fill('export const colour = "blue";');
    await js.press('Control+Home');
    await js.press('Tab');
    assert.match(await js.inputValue(), /^\s+export/);
    await js.press('Shift+Tab');
    assert.equal(await js.inputValue(), 'export const colour = "blue";');
    await page.waitForFunction(() => {
      const field = document.querySelector('[aria-label="design-editor.mjs"]');
      return field.previousElementSibling.textContent === field.value &&
        [...CSS.highlights.get('solid-cobalt-file-string')].some(range =>
          range.toString() === '"blue"');
    });
    assert(await js.evaluate(aligned));
    await open('design.html');
    const html = field('design.html');
    assert(await html.evaluate(aligned));
    await html.fill('<strong>Example</strong>');
    await page.waitForFunction(() => [...CSS.highlights.get('solid-cobalt-file-tag')]
      .some(range => range.toString() === 'strong'));
    await tab('Values').click();
    assert(!await page.evaluate(() => CSS.highlights.has('solid-cobalt-file-key')));
    await tab('Sources').click();
    await page.waitForFunction(() => CSS.highlights.has('solid-cobalt-file-tag'));
    await open('design.html');
    assert.equal(await html.inputValue(), '<strong>Example</strong>');
    assert.deepEqual(errors, []);
    console.log(width, 'JS, HTML, indentation, mirror alignment, cleanup and edits');
    await page.close();
  }
}
finally {
  await browser.close();
}
