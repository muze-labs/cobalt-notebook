import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:4501/';
assert.equal(new URL(base).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 }, hasTouch: true
});
page.setDefaultTimeout(7500);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const question = 'Can we afford it?';
const heading = page.getByRole('heading', { name: question, exact: true });
const result = text => page.locator('[data-result="' + text + '"]');
const footer = text => page.locator('[data-side=footer].solid-cobalt-running')
  .filter({ hasText: text }).first().waitFor();
const inspector = page.locator('.solid-cobalt-inspector');

async function more(name) {
  if (!await page.locator('#solid-cobalt-more:popover-open').count()) {
    await button('More').tap();
  }
  await button(name).tap();
}

async function open(name) {
  await page.goto(new URL(name + '.html', base).href);
  await page.waitForURL('**/notebook/**');
  await page.waitForFunction(() => window.solidCobaltApp?.runtime.items &&
    navigator.serviceWorker.controller && !solidCobaltApp.runtime.mounting);
}

async function snapshot() {
  return page.evaluate(async () => {
    const { documents, items, timeline } = solidCobaltApp.runtime;
    await documents.pending;
    return { items, head: documents.book.current.id, step: timeline.current().id };
  });
}

try {
  const started = performance.now();
  await open('quay-template');
  await footer('360 BELOW LIMIT');
  await button(question).waitFor();
  console.log('First template ready (ms)', Math.round(performance.now() - started));
  console.log('Cold resources', await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { requests: entries.length,
      decoded: entries.reduce((sum, entry) => sum + entry.decodedBodySize, 0) };
  }));
  assert.equal(await heading.count(), 0);
  await result('1140').tap();
  await button('Show').tap();
  await heading.waitFor();
  await button('Hide explanation').press('Enter');
  await button(question).waitFor();
  await more('Document settings');
  await button('Edit template designs').press('Enter');
  await page.getByRole('tab', { name: 'Page setup' }).click();
  const style = page.getByLabel('Explanation style');
  assert.equal(await style.inputValue(), 'total');
  await style.selectOption({ label: 'None' });
  await heading.waitFor();
  await style.selectOption({ label: 'total' });
  await button('Close document settings').tap();
  await button(question).waitFor();

  await open('north-quay');
  await footer('100,000 available');
  const price = result('€2,400,000');
  const before = await snapshot();
  assert.ok(before.step);
  assert.ok((await button(question).boundingBox()).height >= 43);
  assert.equal(await heading.count(), 0);
  await price.tap();
  await button('Show').tap();
  await heading.waitFor();
  assert.equal(await inspector.isVisible(), false);
  assert.equal(await button('Hide explanation').getAttribute('aria-expanded'), 'true');
  await button('Hide explanation').press('Space');
  await button(question).waitFor();
  assert.deepEqual(await snapshot(), before);
  await button('Inspect figure').tap();
  await inspector.getByRole('textbox', { name: 'Code for price' }).waitFor();
  await button('Close inspector').tap();
  await button('Inspect figure').and(page.locator(':focus')).waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await price.press('Enter');
  await button('Show').press('Enter');
  await heading.waitFor();
  const prose = page.getByRole('textbox', { name: 'Rich text block' })
    .filter({ hasText: 'Allow a' });
  await prose.tap({ position: { x: 12, y: 9 } });
  await page.keyboard.press('Control+Home');
  for (let index = 0; index < 8; index++) {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.insertText('15');
  await result('€2,697,000').waitFor();
  await footer('197,000 over budget');
  await button('Hide explanation').tap();
  await button(question).waitFor();
  await snapshot();
  await page.context().setOffline(true);
  await page.reload();
  await footer('197,000 over budget');
  await button(question).waitFor();
  assert.equal(await heading.count(), 0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ media: 'print' });
  await heading.waitFor();
  assert.equal(await button(question).count(), 0);
  await page.emulateMedia({ media: 'screen' });
  await more('Document settings');
  await button('Update template').press('Enter');
  await footer('197,000 ABOVE LIMIT');
  await button('Close document settings').press('Enter');
  await button(question).press('Enter');
  await heading.waitFor();
  await more('Undo');
  await footer('197,000 over budget');
  await result('€2,697,000').waitFor();
  assert.deepEqual(errors, []);
  console.log('Both figures, design opt-in, edit, inspection, print, offline update and Undo OK');
}
finally {
  await browser.close();
}
