import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:4740/reflection.html';
assert.equal(new URL(url).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 360, height: 800 }, hasTouch: true
});
page.setDefaultTimeout(7500);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const inspector = page.locator('.solid-cobalt-inspector');
const panel = inspector.getByRole('region', { name: 'Console', exact: true });
const field = panel.getByRole('textbox', { name: 'Console input' });
const tables = panel.getByRole('table');
const original = '$.reportFor("rate")';

async function ready() {
  await page.getByText('Estimate, Interviews', { exact: true }).first().waitFor();
  await page.waitForFunction(() => {
    const state = solidCobaltApp.runtime;
    return navigator.serviceWorker.controller && !state.mounting && !state.busy;
  });
}

async function snapshot() {
  return page.evaluate(async () => {
    const { items, documents, calculations } = solidCobaltApp.runtime;
    await documents.pending;
    return {
      items, draft: documents.draft, head: documents.book.current.id,
      history: [...documents.book.revisions.keys()],
      traces: [...calculations.inspection.traces], proposals: [...calculations.proposals],
      results: [...calculations.outcomes]
    };
  });
}

async function openReport() {
  await button('Inspect').tap();
  await inspector.getByRole('tab', { name: 'Computed' }).press('Enter');
  await inspector.getByText('rateReport', { exact: true }).tap();
  await inspector.getByRole('textbox', { name: 'Code for rateReport' }).waitFor();
}

async function startTrial() {
  await button('Try this').press('Enter');
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.inputValue(), original);
  assert.equal(await tables.count(), 0);
  assert.equal(await page.getByRole('dialog').count(), 0);
}

const control = page.locator('.solid-cobalt-question');
const select = control.getByRole('combobox');
const report = control.getByRole('table');
const dialog = page.getByRole('dialog');
try {
  await page.goto(url);
  await ready();
  await openReport();
  await startTrial();
  await field.press('Enter');
  await button('Make control…').tap();
  await dialog.getByLabel('Question').fill('Which assumption?');
  await dialog.getByLabel('Choices').fill('Hourly rate = rate\nHours = hours');
  await dialog.getByLabel('Button label').fill('Show report');
  await dialog.getByLabel('Default choice number').fill('3');
  await button('Save control').press('Enter');
  await dialog.getByText(/default row/).waitFor();
  await dialog.getByLabel('Default choice number').fill('1');
  await button('Save control').press('Enter');
  await select.waitFor();
  assert.equal(await select.inputValue(), 'Hourly rate');
  await button('Show report').tap();
  await report.getByText('rate', { exact: true }).waitFor();
  await select.selectOption('Hours');
  await report.waitFor({ state: 'hidden' });
  await button('Show report').press('Enter');
  await report.getByText('hours', { exact: true }).waitFor();
  await button('Try in console').tap();
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.inputValue(), '$.reportFor("hours")');
  await button('Close inspector').tap();
  await button('Edit control…').tap();
  await dialog.getByLabel('Default choice number').fill('2');
  await dialog.getByLabel('Question').fill('Compare assumptions');
  await button('Save control').tap();
  await page.getByText('Compare assumptions', { exact: true }).waitFor();
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.equal(await select.inputValue(), 'Hours');
  await snapshot();
  await page.context().setOffline(true);
  await page.reload();
  await ready();
  await select.waitFor();
  assert.equal(await select.inputValue(), 'Hours');
  assert.equal(await report.count(), 0);
  await page.locator('.swb-account-button').tap();
  await button('Read').tap();
  await button('Edit control…').waitFor({ state: 'hidden' });
  const before = await snapshot();
  await select.selectOption('Hourly rate');
  await button('Show report').tap();
  await report.getByText('rate', { exact: true }).waitFor();
  assert.equal(await report.getByRole('row').count(), 5);
  assert.deepEqual(await snapshot(), before);
  assert(await control.evaluate(node => node.scrollWidth <= node.clientWidth));
  await page.locator('.swb-account-button').tap();
  await button('Edit').tap();
  await button('Show report').tap();
  await report.waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await button('Inspect').tap();
  await inspector.getByRole('tab', { name: 'Functions' }).press('Enter');
  await inspector.getByText('reportFor', { exact: true }).first().tap();
  const code = inspector.getByRole('textbox', { name: 'Code for reportFor' });
  await code.fill('function(name) { return "Changed " + name }');
  await report.waitFor({ state: 'hidden' });
  await button('Close inspector').tap();
  await button('Show report').tap();
  await control.getByText('Changed hours').waitFor();
  await button('Try in console').tap();
  await field.press('Enter');
  await panel.getByRole('region', { name: 'Console history' })
    .getByText('Changed hours', { exact: true }).waitFor();
  await button('Close inspector').tap();
  await button('Remove control').tap();
  await control.waitFor({ state: 'hidden' });
  await button('More').tap();
  await button('Undo').tap();
  await select.waitFor();
  assert.deepEqual(errors, []);
  console.log('Control, console, editing and private offline reader trial OK');
}
catch (error) {
  console.error(errors, (await page.locator('body').innerText()).slice(-700));
  if (process.env.TMPDIR) {
    await page.screenshot({ path: process.env.TMPDIR + '/control.png' });
  }
  throw error;
}
finally {
  await browser.close();
}
