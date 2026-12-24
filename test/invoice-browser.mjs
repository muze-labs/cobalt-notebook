import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4664/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
const button = (page, name) => page.getByRole('button', { name, exact: true });
const items = page => page.evaluate(() => window.solidCobaltApp.runtime.items);

async function phone() {
  const context = await browser.newContext({ viewport: { width: 390, height: 840 } });
  context.setDefaultTimeout(10000);
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  return context;
}

async function checkSignature(page, colour = 'rgb(190, 30, 45)') {
  const band = page.frameLocator('iframe[title="Document signature"]').locator('.muze-band');
  await band.waitFor();
  assert.equal(await band.locator('strong').innerText(), 'MUZE');
  assert.equal(await band.evaluate(el => getComputedStyle(el).backgroundColor),
    colour);
  assert(!(await items(page)).some(item => item.kind === 'design'));
  assert.equal(await page.evaluate(() => window.solidCobaltApp.runtime.modules.component), false);
}

try {
  const isolated = await phone();
  const requests = [];
  isolated.on('request', request => {
    if (/design\.min\.js|\/(styleguide|studio|muze)\.ttl/.test(request.url())) {
      requests.push(request.url());
    }
  });
  await isolated.route('**/blocks/design.min.js', route => route.abort());
  const page = await isolated.newPage();
  await page.goto(new URL('invoice.html', base).href);
  await checkSignature(page);
  const original = await items(page);
  const line = page.locator('.solid-cobalt-prose').filter({ hasText: 'workshop' });
  await line.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' trial');
  await page.getByText(/workshop.*trial/).first().waitFor();
  await page.keyboard.press('Control+z');
  assert(!((await line.innerText()).includes('trial')));
  await page.keyboard.type(' revised');
  await button(page, 'History').click();
  await button(page, 'Keep revision').click();
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  await button(dialog, 'Keep revision').click();
  await dialog.waitFor({ state: 'hidden' });
  await button(page, 'Close history').click();
  await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await isolated.setOffline(true);
  await page.reload();
  await checkSignature(page);
  assert.match(await line.innerText(), /revised/);
  await page.emulateMedia({ media: 'print' });
  await checkSignature(page);
  const pdf = await page.pdf({ printBackground: true });
  const print = execFileSync('pdftotext', ['-', '-'], { input: pdf }).toString();
  assert.match(print, /MUZE/);
  assert.match(print, /revised/);
  assert.deepEqual(requests, []);
  console.log('Invoice edited, undone, kept, reopened and printed offline without Component');
  const guides = await phone();
  const muze = await guides.newPage();
  await muze.goto(new URL('muze.html', base).href);
  await button(muze, 'Select Muze signature').waitFor();
  await button(muze, 'History').click();
  const created = guides.waitForEvent('page');
  await button(muze, 'Create invoice').press('Enter');
  const child = await created;
  await checkSignature(child);
  assert.deepEqual(await items(child), original);
  await button(muze, 'Close history').click();
  await button(muze, 'Select Muze signature').press('Enter');
  const css = muze.getByLabel('CSS source', { exact: true });
  await css.fill((await css.inputValue()).replace('#be1e2d', '#184677'));
  await css.press('Escape');
  await button(muze, 'History').click();
  await button(muze, 'Keep revision').click();
  const keep = muze.getByRole('dialog', { name: 'Keep revision' });
  await button(keep, 'Keep revision').click();
  await keep.waitFor({ state: 'hidden' });
  const next = guides.waitForEvent('page');
  const step = muze.locator('.solid-cobalt-map > li')
    .filter({ has: muze.locator('[aria-current=step]') });
  await button(step, 'Create invoice').press('Enter');
  await checkSignature(await next, 'rgb(24, 70, 119)');
  await checkSignature(child);
  assert.deepEqual(errors, []);
  console.log('Keyboard creation from Muze reproduced the standalone invoice');
}
finally {
  await browser.close();
}
