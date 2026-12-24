import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4664/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const errors = [];
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 }, colorScheme: 'dark'
    });
    context.setDefaultTimeout(9000);
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    const page = await context.newPage();
    await page.goto(new URL('invoice.html', base).href);
    await page.locator('.solid-cobalt-prose').first().waitFor();
    await button(page, 'Inspect').click();
    await tab(page, 'Notebooks').click();
    const muze = page.getByRole('link', { name: /Muze/ });
    await muze.waitFor();
    assert.match(await muze.getAttribute('href'), /muze.html/);
    const opened = context.waitForEvent('page');
    await muze.press('Enter');
    const brand = await opened;
    await button(brand, 'Select Muze signature').waitFor();
    await brand.goto(new URL('studio.html', base).href);
    const cover = button(brand, 'Select guide.css');
    await cover.waitFor();
    const sheet = brand.locator('.solid-cobalt-sheet');
    assert.deepEqual(await sheet.evaluate(el => [
      getComputedStyle(el).colorScheme, getComputedStyle(el).backgroundColor
    ]), ['light', 'rgb(255, 255, 255)']);
    await cover.press('Enter');
    await tab(brand, 'Component').waitFor();
    const css = brand.getByLabel('CSS source', { exact: true });
    await css.waitFor();
    const source = await css.inputValue();
    await tab(brand, 'Component').press('End');
    await brand.getByRole('link', { name: /Style Guide/i }).waitFor();
    await tab(brand, 'Notebooks').press('Home');
    await css.waitFor();
    assert.equal(await css.inputValue(), source);
    await page.reload();
    await page.locator('.solid-cobalt-prose').first().waitFor();
    await context.setOffline(true);
    await button(page, 'Inspect').click();
    await tab(page, 'Notebooks').click();
    await muze.waitFor();
    assert.match(await muze.getAttribute('href'), /draft=/);
    console.log(width, 'continuous paper, pivots, standalone and offline template links');
    await context.close();
  }
  assert.deepEqual(errors, []);
}
finally {
  await browser.close();
}
