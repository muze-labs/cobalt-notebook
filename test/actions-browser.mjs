import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:4745/';
assert.equal(new URL(base).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
page.setDefaultTimeout(7500);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const amount = number => page.locator('[data-result="' + number + '"]').first().waitFor();
const dialog = page.getByRole('dialog');
const selects = ['Definition', 'Reader input', 'Actions from', 'Action', 'Amount from'];
const field = name => dialog.getByRole(selects.includes(name) ? 'combobox' : 'textbox',
  { name, exact: true });
const hours = page.getByRole('textbox', { name: 'hours', exact: true });
const line = page.locator('.solid-cobalt-prose:visible').filter({ hasText: 'We expect' });

async function insert(name) {
  await line.tap();
  await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
  await button(name).tap();
}
async function corner(name) {
  await page.locator('.swb-account-button').tap();
  await page.locator('#muze-solid-ui-account-menu').getByRole('button', { name, exact: true }).tap();
}
async function saved() {
  return page.evaluate(async () => {
    const { documents, timeline } = solidCobaltApp.runtime;
    await documents.pending;
    return { draft: documents.draft, history: timeline.current().id };
  });
}
try {
  const start = Date.now();
  await page.goto(base + 'action-quotation.html');
  await amount(1140);
  await button('Shorten workshop').tap();
  await page.getByText(/Open the linked notebook/).waitFor();
  await amount(1140);
  await button('Add an hour').press('Enter');
  await amount(1235);
  console.log('Cold phone through missing source and local action (ms)', Date.now() - start);
  console.log(await page.evaluate(() => {
    const resources = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { requests: resources.length,
      decoded: resources.reduce((sum, resource) => sum + resource.decodedBodySize, 0) };
  }));
  await page.goto(base + 'workshop-actions.html');
  await button('Shorten workshop').waitFor();
  await saved();
  // Change the library draft. Consumers must still use its kept action.
  await button('More').tap();
  await button('Console').tap();
  await button('Define action…').tap();
  await field('Definition').selectOption('shortenWorkshop');
  await field('JavaScript').fill('$.hours = 99');
  await button('Save action').tap();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal((await saved()).draft[0].actions[1].text, '$.hours = 99');
  await page.goto(base + 'quotation.html');
  await amount(1140);
  await insert('Block settings');
  await dialog.getByLabel('Let readers try named numbers in this paragraph').check();
  await field('Reader input').selectOption('hours');
  await button('Apply block').tap();
  await hours.waitFor();
  assert.equal(await page.locator('[data-reader-value]:visible').count(), 1);
  await button('More').tap();
  await button('Console').tap();
  await page.getByLabel('Console input').fill('$.hours += amount');
  await button('Define action…').tap();
  await field('Action name').fill('extendWorkshop');
  await button('Test privately').tap();
  await dialog.getByText(/12 → 13/).waitFor();
  await button('Save action').tap();
  await amount(1140);
  await insert('Button or form');
  await field('Button label').fill('One more hour');
  await button('Save button').tap();
  await button('One more hour').waitFor();
  console.log('Private test and local button saved');
  await insert('Button or form');
  await field('Button label').fill('Shorten');
  const source = field('Actions from');
  const option = (await source.locator('option').allTextContents())
    .find(text => text.startsWith('Workshop actions'));
  await source.selectOption(option);
  await field('Action').selectOption('shortenWorkshop');
  await field('Amount from').selectOption('Reader fills in a field');
  await field('Field label').fill('Hours to remove');
  assert.equal(await field('Action').inputValue(), 'shortenWorkshop');
  await button('Save button').tap();
  await button('Shorten').waitFor();
  await saved();
  await page.context().setOffline(true);
  await page.reload();
  await amount(1140);
  await corner('Read');
  await button('Edit button…').first().waitFor({ state: 'hidden' });
  const before = await saved();
  await button('One more hour').press('Enter');
  await amount(1235);
  assert.equal(await hours.inputValue(), '13');
  const input = page.getByLabel('Hours to remove');
  await input.fill('3');
  await input.press('Enter');
  await amount(950);
  assert.equal(await hours.inputValue(), '10');
  await corner('Undo');
  await amount(1235);
  await corner('Undo');
  await amount(1140);
  assert.deepEqual(await saved(), before);
  await corner('Edit');
  await page.setViewportSize({ width: 1240, height: 900 });
  await button('More').tap();
  await button('Console').tap();
  await button('Define action…').tap();
  await field('Definition').selectOption('extendWorkshop');
  await field('JavaScript').fill('$.hours += 2 * amount');
  await button('Save action').tap();
  await dialog.waitFor({ state: 'hidden' });
  await button('One more hour').tap();
  await amount(1330);
  assert.deepEqual(errors, []);
  console.log('Linked form, updates, offline reload and reader Undo OK');
}
catch (error) {
  console.error(errors, (await page.locator('body').innerText()).slice(-800));
  if (process.env.TMPDIR) {
    await page.screenshot({ path: process.env.TMPDIR + '/actions.png' });
  }
  throw error;
}
finally {
  await browser.close();
}
