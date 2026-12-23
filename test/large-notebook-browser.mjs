import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// Point at a local reader launch page for Great Library notebook 02.
// Use a fresh profile for each run. Report timings without a machine-specific gate.
const url = new URL(process.argv[2]);
assert.equal(url.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });

async function check(viewport) {
  const page = await browser.newPage({ viewport, hasTouch: true });
  const errors = [];
  const writes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!['GET', 'HEAD'].includes(request.method())) {
      writes.push(request.method());
    }
  });
  const prose = page.locator('.solid-cobalt-prose:visible');
  const cells = page.locator('.solid-cobalt-cell[data-part]:visible');
  const painted = () => page.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      resolve(Math.round(performance.now()));
    }));
  }));
  await page.goto(url.href);
  await prose.filter({ hasText: 'About this document' }).first().waitFor();
  const open = await painted();
  const transfer = await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { entries: entries.length,
      bytes: entries.reduce((sum, entry) => sum + entry.transferSize, 0) };
  });
  assert.equal(await page.locator('[contenteditable=true]:visible').count(), 0);
  const paragraphs = await prose.allTextContents();
  const text = await cells.allTextContents();
  assert.equal(text.length, 39);
  assert(paragraphs.length > 150);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.context().setOffline(true);
  await page.locator('.swb-account-button').tap();
  const edit = page.locator('#muze-solid-ui-account-menu')
    .getByRole('button', { name: 'Edit', exact: true });
  await edit.waitFor();
  const start = await page.evaluate(() => Math.round(performance.now()));
  await edit.tap();
  await page.locator('.solid-cobalt-prose[contenteditable=true]').first().waitFor();
  const change = await painted() - start;
  console.log(viewport.width, { open, change, transfer });
  assert.deepEqual(await prose.allTextContents(), paragraphs);
  assert.deepEqual(await cells.allTextContents(), text);
  const paragraph = prose.nth(1);
  await paragraph.focus();
  await page.keyboard.press('End');
  const marker = 'Offline recovery check';
  await page.keyboard.insertText(marker);
  await page.waitForFunction(value => solidCobaltApp.runtime.documents.draft
    .some(block => block.value.text?.includes(value)), marker);
  await page.evaluate(async () => { await solidCobaltApp.runtime.documents.pending; });
  await page.reload();
  await prose.filter({ hasText: marker }).waitFor();
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await check({ width: 390, height: 844 });
  await check({ width: 1280, height: 720 });
}
finally {
  await browser.close();
}
