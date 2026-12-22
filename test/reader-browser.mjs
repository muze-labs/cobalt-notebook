import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:4509/';
assert.equal(new URL(base).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 }, hasTouch: true
});
page.setDefaultTimeout(7500);
const errors = [];
const writes = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => {
  if (!['GET', 'HEAD'].includes(request.method())) {
    writes.push(request.method());
  }
});
const button = name => page.getByRole('button', { name, exact: true });
const result = text => page.locator('[data-result="' + text + '"]').first();
const amount = text => result(text).waitFor();
const field = name => page.getByRole('textbox', { name, exact: true });
const trigger = page.locator('.swb-account-button');
const menu = page.locator('#muze-solid-ui-account-menu');
async function corner(name, keyboard = false) {
  if (!await menu.isVisible()) {
    if (keyboard) {
      await trigger.press('ArrowDown');
    }
    else {
      await trigger.tap();
    }
  }
  const action = menu.getByRole('button', { name, exact: true });
  if (keyboard) {
    const enabled = menu.getByRole('button', { disabled: false });
    assert(await enabled.first().evaluate(item => item === document.activeElement));
    for (let index = 1; index < await enabled.count(); index++) {
      if (await action.evaluate(item => item === document.activeElement)) {
        break;
      }
      await page.keyboard.press('ArrowDown');
    }
    await action.and(page.locator(':focus')).waitFor();
    await page.keyboard.press('Enter');
  }
  else {
    await action.tap();
  }
  await menu.waitFor({ state: 'hidden' });
}
async function reading() {
  await trigger.waitFor();
  await page.locator('.solid-cobalt-editing[data-reader]').waitFor();
  assert.equal(await page.locator('.swb-suite-header').evaluate(header =>
    header.getBoundingClientRect().height), 0);
  assert.equal(await page.locator('.solid-cobalt-head:visible, .solid-cobalt-reader-bar:visible, ' +
    '.swb-suite-header .solid-corner-name:visible, .muze-solid-ui-account-status:visible').count(), 0);
  assert(!await button('More').isVisible());
}
async function snapshot() {
  return page.evaluate(async () => {
    const { documents, timeline } = solidCobaltApp.runtime;
    await documents.pending;
    return { draft: documents.draft, revision: documents.book.current.id,
      requested: documents.requested, steps: timeline.data.entries.length,
      step: timeline.current().id };
  });
}
async function more(name) {
  if (!await page.locator('#solid-cobalt-more:popover-open').count()) {
    await button('More').click();
  }
  await button(name).click();
}
try {
  const started = performance.now();
  await page.goto(new URL('read-quotation.html', base).href);
  await amount('1140');
  await reading();
  console.log('Cold open to fee (ms)', Math.round(performance.now() - started));
  assert.equal(await page.locator('[contenteditable=true]:visible').count(), 0);
  assert(!await button('More').isVisible());
  const number = page.locator('[data-solid-cobalt-value]').first();
  const border = (element, pseudo) => element.evaluate((node, part) =>
    getComputedStyle(node, part).borderBlockEndWidth, pseudo);
  assert.equal(await border(number), '0px');
  assert.equal(await border(result('1140'), '::before'), '0px');
  const original = await snapshot();
  const rate = field(/^rate\b/i);
  assert((await rate.boundingBox()).height >= 40);
  await rate.fill('oops');
  await page.locator('.solid-cobalt-reader-hint:visible').waitFor();
  assert(await rate.evaluate(input => !input.validity.valid));
  await rate.press('Tab');
  assert.equal(await rate.inputValue(), 'oops');
  assert.equal(await rate.getAttribute('aria-invalid'), 'true');
  assert.equal(await page.locator('.solid-cobalt-reader-hint:visible').count(), 0);
  assert.deepEqual(await snapshot(), original);
  await rate.focus();
  await rate.fill('80');
  await amount('960');
  assert.equal(await page.locator('[data-solid-cobalt-value]').allTextContents()
    .then(values => values.filter(text => text === '80').length), 2);
  await trigger.tap();
  await menu.waitFor();
  assert.doesNotMatch(await menu.innerText(), /private trial/i);
  const labels = await menu.getByRole('button').allTextContents();
  assert.deepEqual(labels.slice(-3).map(text => text.trim()), ['Edit', 'Undo', 'Redo']);
  assert(await menu.getByRole('button', { name: 'preferences' }).isVisible());
  await corner('Undo');
  await amount('1140');
  await corner('Redo');
  await amount('960');
  assert.deepEqual(await snapshot(), original);
  await page.context().setOffline(true);
  await page.reload();
  await amount('1140');
  await rate.fill('85');
  await amount('1020');
  await rate.press('Tab');
  await rate.fill('80');
  await amount('960');
  await corner('Edit', true);
  await button('More').waitFor();
  assert.notEqual(await border(number), '0px');
  assert(await page.locator('.solid-cobalt-head').isVisible());
  assert(await page.locator('.muze-solid-ui-account-status').isVisible());
  const changed = await snapshot();
  assert.equal(changed.steps, original.steps + 1);
  assert.equal(changed.revision, original.revision);
  assert.equal(changed.requested, false);
  await more('Undo');
  await amount('1140');
  await more('Redo');
  await amount('960');
  await page.reload();
  await amount('960');
  await corner('Read', true);
  await reading();
  assert.equal(await rate.inputValue(), '80');
  assert.deepEqual(await snapshot(), changed);
  console.log('Private inputs, session undo, one local edit and offline recovery OK');

  await corner('Edit');
  const paragraph = page.locator('.solid-cobalt-prose:visible')
    .filter({ hasText: 'Additional work' });
  await page.waitForFunction(() => !solidCobaltApp.runtime.mounting);
  await paragraph.tap();
  await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
  await button('Block settings').tap();
  const offer = page.getByLabel('Let readers try named numbers in this paragraph');
  assert(!await offer.isChecked());
  await offer.check();
  await button('Apply block').click();
  await offer.waitFor({ state: 'hidden' });
  await snapshot();
  await page.reload();
  await amount('960');
  await more('Read');
  await rate.nth(1).waitFor();
  await rate.nth(1).fill('100');
  await amount('1200');
  assert.equal(await rate.first().inputValue(), '100');
  console.log('Author opt-in and shared controls after reload OK');

  await corner('Edit');
  await button('More').waitFor();
  await rate.nth(1).waitFor();
  assert.equal(await rate.first().inputValue(), '100');
  const editing = await snapshot();
  await rate.nth(1).fill('');
  await rate.nth(1).pressSequentially('85');
  await amount('1020');
  assert.equal(await rate.first().inputValue(), '85');
  const typed = await snapshot();
  assert.equal(typed.steps, editing.steps + 1);
  assert.equal(typed.requested, false);
  await rate.nth(1).press('Control+z');
  await amount('1200');
  assert.equal(await rate.first().inputValue(), '100');
  await more('Redo');
  await amount('1020');
  await page.reload();
  await amount('1020');
  assert.equal(await rate.nth(1).inputValue(), '85');
  await rate.first().fill('85x');
  await paragraph.tap({ position: { x: 12, y: 9 } });
  await page.keyboard.press('Control+Home');
  const start = (await paragraph.innerText()).indexOf('85');
  assert(start > 0);
  for (let i = 0; i < start; i++) {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.insertText('90');
  await amount('1080');
  assert.equal(await rate.first().inputValue(), '90');
  assert.equal(await rate.nth(1).inputValue(), '90');
  console.log('Edit inputs, grouped Undo, Redo, reload and prose updates OK');

  await page.context().setOffline(false);
  await page.goto(new URL('read-north-quay.html', base).href);
  const price = result('€2,400,000');
  await price.waitFor();
  assert.notEqual(await border(price, '::before'), '0px');
  const before = await snapshot();
  await price.press('Enter');
  const increase = field('increase');
  const fields = page.locator('.solid-cobalt-reader-fields').filter({ has: increase });
  const hint = fields.locator('.solid-cobalt-reader-hint:visible');
  await increase.tap();
  const height = await fields.evaluate(element => element.offsetHeight);
  await increase.fill('');
  await hint.waitFor();
  assert.equal(await fields.evaluate(element => element.offsetHeight), height);
  const group = await fields.boundingBox();
  assert((await hint.boundingBox()).y >= group.y + group.height);
  await price.waitFor();
  await field('reserve').focus();
  assert.equal(await increase.inputValue(), '');
  assert.equal(await increase.getAttribute('aria-invalid'), 'true');
  await increase.fill('15');
  await hint.waitFor({ state: 'hidden' });
  await amount('€2,697,000');
  await page.locator('.solid-cobalt-running').filter({ hasText: '197,000 over budget' })
    .first().waitFor();
  await increase.press('Control+z');
  await price.waitFor();
  await increase.press('Control+Shift+z');
  await amount('€2,697,000');
  await button('Hide explanation').click();
  await increase.waitFor({ state: 'hidden' });
  assert.deepEqual(await snapshot(), before);
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    await page.waitForFunction(() => {
      const area = document.querySelector('.solid-cobalt-draft');
      return area.scrollWidth <= area.clientWidth + 1;
    });
  }
  await result('€2,697,000').press('Enter');
  await increase.fill('15.');
  await corner('Edit');
  await button('More').waitFor();
  await increase.waitFor();
  assert.equal(await increase.inputValue(), '15.');
  assert.equal(await increase.getAttribute('aria-invalid'), 'true');
  await amount('€2,697,000');
  await increase.fill('15');
  await page.locator('[data-reader-value][aria-invalid=true]').waitFor({ state: 'hidden' });
  assert.equal((await snapshot()).steps, before.steps + 1);
  await corner('Read');
  await reading();
  await increase.waitFor();
  await amount('€2,697,000');
  console.log('Slanted corner, full editor and return to the expanded section OK');
  console.log('Unfinished values stay visible across blur and Edit OK');
  const table = new URL('the-540-weekend.ttl', base);
  const route = new URLSearchParams({ resource: table, view: 'read' });
  await page.goto(new URL('notebook/#' + route, base).href);
  const grids = page.locator('.solid-cobalt-grid:visible');
  await grids.filter({ hasText: '240' }).first().waitFor();
  assert.equal(await page.locator('[contenteditable=true]:visible').count(), 0);
  assert.equal(await grids.locator('input:enabled:visible, textarea:not([readonly]):visible')
    .count(), 0);
  await corner('Edit');
  await grids.locator('.solid-cobalt-table-caption[contenteditable=true]').first().waitFor();
  console.log('Read-only source table, caption and calculated cells OK');
  await button('Notebooks').click();
  await page.locator('.solid-cobalt-overview:visible').waitFor();
  await trigger.click();
  await menu.waitFor();
  assert.equal(await menu.locator('.solid-cobalt-corner:visible').count(), 0);
  assert(await menu.getByRole('button', { name: 'account', exact: true }).isVisible());
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  console.log('Disclosure, keyboard, reserve, running footer and widths OK');
}
finally {
  await browser.close();
}
