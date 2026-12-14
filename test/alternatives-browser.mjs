import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const page = await browser.newPage({
  viewport: { width: 320, height: 720 }, hasTouch: true
});
await page.context().setOffline(true);
page.setDefaultTimeout(3500);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const press = name => button(name).tap();
const picker = page.locator('.cn-branch-picker summary');
const details = page.locator('#cn-mark');
const history = page.locator('#cn-history');
const send = page.locator('#cn-send');
const saved = () => page.evaluate(() =>
  JSON.parse(localStorage.getItem('cobalt-notebook.navigation.1')).history);
const payload = async () => JSON.parse(await send.locator('pre').textContent());
async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}
async function count(value) {
  await page.getByLabel('Count, row 1').tap();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(value);
  await page.keyboard.press('Enter');
}
async function switchTo(writer) {
  await Promise.all([page.waitForEvent('load'), press('Switch to ' + writer)]);
}
async function name(id, title, description) {
  const edit = history.locator('[data-cn-name="' + id + '"]');
  await edit.press('Enter');
  await details.getByLabel('Name', { exact: true }).fill(title);
  await details.getByLabel('Description').fill(description);
  await shot('name');
  await button('Save details').press('Enter');
  await edit.and(page.locator(':focus')).waitFor();
}

try {
  await page.goto(new URL('../dist/navigation.html', import.meta.url).href);
  await count('13');
  await press('Undo');
  await count('12');
  await press('History');
  const current = history.locator('[aria-current="step"]');
  await current.getByText('Add details').waitFor();
  assert.equal(await history.getByText('Add details').count(), 1);
  await shot('head');
  await history.locator('[data-cn-branch="2"]').tap();
  assert.equal(await history.getByText('Add details').count(), 2);
  const before = await saved();
  await name(2, 'First <count>', 'Includes the returning bird');
  await name(3, 'Count once', 'Ignore the return flight');
  assert.equal((await saved()).entries.length, before.entries.length);
  assert.equal((await saved()).current, before.current);
  await history.locator('[data-cn-name="3"]').tap();
  await details.getByLabel('Name', { exact: true }).fill('Discard this');
  await press('Cancel');
  assert.equal((await saved()).entries[2].alternative.name, 'Count once');
  await current.getByText('Make revision').tap();
  await details.getByLabel('Name or explanation').and(page.locator(':focus')).waitFor();
  assert.equal(await details.getByLabel('Name or explanation').inputValue(), '');
  assert.ok(await details.getByLabel('Name', { exact: true }).isHidden());
  await press('Cancel');
  await current.getByText('Edit details').tap();
  await details.getByLabel('Name', { exact: true }).and(page.locator(':focus')).waitFor();
  assert.equal(await details.getByLabel('Description').inputValue(), 'Ignore the return flight');
  await press('Cancel');
  await picker.press('Enter');
  assert.equal(await history.locator('.cn-branch-choices button').count(), 2);
  await shot('named-options');
  assert.doesNotMatch(await history.innerText(), /#\d+/);
  assert.doesNotMatch(await history.ariaSnapshot(), /#\d+/);
  assert.ok(await history.evaluate(el => el.scrollWidth <= el.clientWidth));
  await picker.tap();
  await press('Exchange copies…');
  const exchange = page.locator('#cn-exchange');
  await exchange.locator('.cn-alternative-info').getByText(/First <count>/).waitFor();
  await exchange.locator('.cn-alternative-info').getByText(/Count once/).waitFor();
  await exchange.getByRole('button', { name: 'Close' }).tap();
  await press('Close');
  await page.reload();
  await press('History');
  const hidden = page.locator('[data-cn-branch="2"]');
  await hidden.getByText('First <count>').waitFor();
  await hidden.tap();
  await history.getByRole('listitem').filter({ hasText: 'First step' })
    .getByText('Reopen').tap();
  await count('14');
  await page.reload();
  await press('History');
  await history.locator('[aria-current="step"]').getByText(/First <count>/).waitFor();
  await shot('reopened');
  await press('Close');
  await press('Share · Ada');
  await press('Share draft with Ben…');
  const include = send.getByRole('checkbox', { name: /Include alternative details/ });
  assert.ok(await include.isChecked());
  await send.getByText(/Includes the returning bird/).first().waitFor();
  assert.doesNotMatch(JSON.stringify(await payload()), /Count once|Ignore the return/);
  await shot('snapshot');
  const uid = (await payload()).history.entries[0].uid;
  assert.ok(!(await send.innerText()).includes(uid.slice(0, 8)));
  await include.uncheck();
  await page.waitForFunction(() => !JSON.parse(
    document.querySelector('#cn-send pre').textContent).history.entries[0].alternative);
  const omitted = await payload();
  await press('Share snapshot');
  await send.waitFor({ state: 'hidden' });
  const delivered = await page.evaluate(id =>
    JSON.parse(localStorage.getItem('cobalt-notebook.trial.mail.' + id)), omitted.id);
  assert.deepEqual(delivered, omitted);
  assert.doesNotMatch(JSON.stringify(delivered), /First <count>|returning bird/);
  await press('Share draft with Ben…');
  assert.ok(await include.isChecked());
  assert.equal((await payload()).history.entries[0].alternative.name, 'First <count>');
  await press('Share snapshot');
  await switchTo('Ben');
  const named = page.locator('.cn-dispatch').filter({ hasText: 'First <count>' });
  await named.waitFor();
  assert.ok(!(await named.innerText()).includes(uid.slice(0, 8)));
  await Promise.all([page.waitForEvent('load'),
    named.getByRole('button', { name: 'Continue in my copy' }).tap()]);
  await count('11');
  await press('History');
  await press('Keep open');
  await current.getByText('Edit details').waitFor();
  await name(2, 'Ben’s count', 'Two birds were counted twice');
  await press('Close');
  await press('Share · Ben');
  await press(/^Offer Cell B1/);
  assert.equal((await payload()).alternative.name, 'Ben’s count');
  await shot('correction');
  await press('Send offer');
  await switchTo('Ada');
  await page.locator('.cn-dispatch').getByText(/Ben’s count/).first().waitFor();
  await press('Review & compare');
  await press('History');
  await history.locator('[data-reference]').getByText(/Ben’s count/).waitFor();
  assert.equal((await saved()).current, 4);
  await shot('review');
  await page.setViewportSize({ width: 1120, height: 860 });
  await picker.press('Enter');
  await shot('desktop');
  await history.locator('[data-cn-name="4"]').press('Enter');
  const field = details.getByLabel('Name', { exact: true });
  await field.fill('Unsent name');
  await page.evaluate(() => {
    const key = 'cobalt-notebook.navigation.1';
    const other = JSON.parse(localStorage.getItem(key));
    other.history.entries[1].alternative.name = 'Other tab';
    localStorage.setItem(key, JSON.stringify(other));
  });
  await button('Save details').press('Enter');
  await details.getByText(/Changed elsewhere/).waitFor();
  assert.equal(await field.inputValue(), 'Unsent name');
  assert.equal((await saved()).entries[1].alternative.name, 'Other tab');
  assert.deepEqual(errors, []);
  console.log('Alternative names, switching, reload, preview, offer and review OK');
}
catch (error) {
  await shot('failed');
  console.log(errors, (await page.locator('dialog[open]').allInnerTexts()).join(' ').slice(-700));
  throw error;
}
finally {
  await browser.close();
}
