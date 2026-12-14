import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const page = await browser.newPage({
  viewport: { width: 320, height: 720 }, hasTouch: true
});
const errors = [];
page.setDefaultTimeout(3000);
page.on('pageerror', error => errors.push(error.message));
await page.context().setOffline(true);

const button = name => page.getByRole('button', { name, exact: true });
const panel = page.getByRole('dialog', { name: 'History', exact: true });
const preview = id => panel.locator('[data-cn-id="' + id + '"]');
const selected = panel.locator('[data-reference]');
const current = panel.locator('[aria-current="step"]');
const reference = page.getByLabel('Read-only reference');
const count = page.getByLabel('Count, row 1');
const saved = () => page.evaluate(() =>
  JSON.parse(localStorage.getItem('cobalt-notebook.navigation.1')));
async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}
async function setCount(value) {
  await count.tap();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(value);
  await page.keyboard.press('Enter');
}
async function dock() {
  await button('History').tap();
  await button('Keep open').tap();
}
async function checkStep(id) {
  await selected.locator('[data-cn-id="' + id + '"]').waitFor();
  await reference.waitFor();
  assert.ok(await page.locator('main').isHidden());
  assert.equal(await page.locator('[data-cn-changed]').count(), 0);
  assert.ok(await page.evaluate(() =>
    document.body.scrollWidth <= innerWidth && document.body.scrollHeight <= innerHeight));
}

try {
  const start = Date.now();
  await page.goto(new URL('../dist/navigation.html', import.meta.url).href);
  await setCount('13');
  await button('Undo').tap();
  await setCount('5');
  await button('Undo').tap();
  const before = await saved();
  await dock();
  const slider = page.getByRole('slider', { name: 'History panel height' });
  const height = (await panel.boundingBox()).height;
  await slider.press('ArrowRight');
  assert.ok((await panel.boundingBox()).height > height);
  await shot('phone-panel');
  assert.equal(await preview(2).count(), 0);
  await panel.locator('[data-cn-branch="2"]').tap();
  await preview(2).tap();
  await checkStep(2);
  console.log('Offline file open through fork and preview (ms)', Date.now() - start);
  await shot('phone-preview');
  assert.match(await current.textContent(), /Current\s+· Ada/);
  const mark = reference.locator('[data-cn-step="B1"]');
  assert.equal(await mark.innerText(), '13');
  assert.ok(await mark.evaluate(el => {
    const box = el.getBoundingClientRect();
    const area = el.closest('.cn-scroll').getBoundingClientRect();
    return box.top >= area.top && box.bottom <= area.bottom;
  }));
  assert.ok(await page.evaluate(() => CSS.highlights.get('cn-step-change').size > 0));
  await page.keyboard.press('ArrowDown');
  await checkStep(1);
  assert.equal(await reference.locator('[data-cn-step]').count(), 0);
  await panel.locator('[data-cn-branch="2"]').tap();
  await page.getByRole('button', { name: 'Next step Cell B1 · 13' }).tap();
  await checkStep(2);
  assert.deepEqual(await saved(), before);
  await button('Back to draft').tap();
  await count.waitFor();
  assert.equal(await count.inputValue(), '2');
  await button('Redo').tap();
  assert.equal(await count.inputValue(), '5');
  await setCount('8');
  await current.getByText('5 → 8').waitFor();
  await preview(2).tap();
  await selected.getByText('Reopen').tap();
  await current.getByText('2 → 13').waitFor();
  assert.equal(await count.inputValue(), '13');
  await panel.getByText('Close', { exact: true }).tap();
  await page.setViewportSize({ width: 1280, height: 800 });
  await dock();
  await shot('wide-panel');
  const paper = await page.locator('main').boundingBox();
  assert.ok((await panel.boundingBox()).width <= paper.x);
  await panel.locator('[data-cn-branch="3"]').press('Enter');
  await preview(3).press('Enter');
  await checkStep(3);
  await shot('wide-preview');
  assert.equal((await saved()).history.current, 2);
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  // The dialog closes before the editor binding restores the draft.
  await count.waitFor({ state: 'visible' });
  assert.equal(await count.inputValue(), '13');
  await dock();
  await preview(3).click();
  await selected.getByText('Compare').click();
  await button('Bring in…').waitFor();
  assert.ok(await panel.isHidden());
  assert.ok(await count.isVisible());
  assert.ok(await reference.isVisible());
  await dock();
  await checkStep(3);
  await page.reload();
  await count.waitFor();
  assert.ok(await panel.isHidden());
  assert.equal(await count.inputValue(), '13');
  assert.deepEqual(errors, []);
  console.log('History panel and read-only previews passed');
}
finally {
  if (errors.length) {
    console.log(errors);
  }
  await browser.close();
}
