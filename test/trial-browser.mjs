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
const toggle = inspector.getByRole('button', { name: 'Console', exact: true });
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

const entries = panel.locator('.solid-cobalt-console-entry');
const hours = '$.reportFor("hours")';
async function compare() {
  await panel.getByRole('button', { name: 'Run' }).tap();
  await tables.first().getByText('rate', { exact: true }).waitFor();
  await field.press('ArrowUp');
  assert.equal(await field.inputValue(), original);
  await field.fill(hours);
  await field.press('Enter');
  await tables.last().getByText('hours', { exact: true }).waitFor();
  assert.equal(await tables.count(), 2);
  assert.equal(await tables.last().getByRole('row').count(), 2);
  assert.match(await tables.last().innerText(), /quote\s+hours\s+Estimate, Interviews/);
  assert.equal(await tables.first().getByRole('row').count(), 5);
  assert.match(await tables.first().innerText(), /fee\s+rate/);
  assert(await panel.evaluate(node => node.scrollWidth <= node.clientWidth));
}

async function checkPrompt() {
  const prompt = panel.locator('form');
  const short = (await prompt.boundingBox()).height;
  const before = await entries.last().boundingBox();
  await field.fill('1 +\n2 +\n3');
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  const grown = await prompt.boundingBox();
  assert(grown.height > short);
  const pushed = await entries.last().boundingBox();
  assert(pushed.y < before.y);
  assert(Math.abs(pushed.y + pushed.height - grown.y) < 1);
  const source = '1 +\n'.repeat(20) + '2';
  await field.fill(source);
  await field.press('Control+End');
  await panel.locator('[data-token~="tok-number"]').first().waitFor();
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.equal(await panel.locator('.solid-cobalt-ink').textContent(), source);
  const maximum = (await panel.boundingBox()).height / 2;
  const tall = (await prompt.boundingBox()).height;
  assert(tall <= maximum + 1 && tall >= maximum - 10);
  assert(await field.evaluate(node => node.parentElement.scrollHeight >
    node.parentElement.clientHeight));
  await field.press('Enter');
  await panel.getByRole('status').filter({ hasText: '22' }).waitFor();
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.equal((await prompt.boundingBox()).height, short);
  const latest = entries.last();
  const code = latest.locator('pre');
  const collapsed = (await code.boundingBox()).height;
  await latest.getByRole('button', { name: 'Show more' }).tap();
  assert((await code.boundingBox()).height > collapsed);
  await latest.getByRole('button', { name: 'Show less' }).tap();
  await latest.getByRole('button', { name: 'Recall' }).tap();
  assert.equal(await field.inputValue(), source);

  const wrapped = '/*' + 'word '.repeat(60) + '*/ 73';
  await field.fill(wrapped);
  await field.press('Enter');
  await latest.getByRole('button', { name: 'Show more' }).waitFor();
  assert.equal(await latest.locator('pre').textContent(), wrapped);
  assert.equal((await latest.locator('pre').boundingBox()).height, collapsed);
  await entries.first().getByRole('button', { name: 'Recall' }).tap();
  assert.equal(await field.inputValue(), original);
  await field.fill('12 * 12');
  await field.press('Enter');
  await latest.getByText('144', { exact: true }).waitFor();
  const recent = await latest.boundingBox();
  assert(Math.abs(recent.y + recent.height - (await prompt.boundingBox()).y) < 1);
}

async function resize(touch) {
  const handle = panel.getByRole('separator', { name: 'Console height' });
  const box = await handle.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const height = async () => Math.round((await panel.boundingBox()).height);
  const initial = await height();
  if (touch) {
    const client = await page.context().newCDPSession(page);
    for (const type of ['touchStart', 'touchMove', 'touchEnd']) {
      const touchPoints = type === 'touchEnd' ? [] :
        [{ x, y: type === 'touchStart' ? y : y - 48 }];
      await client.send('Input.dispatchTouchEvent', { type, touchPoints });
    }
    await client.detach();
  }
  else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 48, { steps: 4 });
    await page.mouse.up();
  }
  await page.waitForFunction(value =>
    document.querySelector('.solid-cobalt-console').offsetHeight === value, initial + 48);
  await handle.press('ArrowDown');
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.equal(await height(), initial + 32);
  for (const [key, limit] of [['Home', 'min'], ['End', 'max']]) {
    await handle.press(key);
    await page.evaluate(() => solidCobaltApp.binding.whenIdle());
    assert.equal(await height(), Number(await handle.getAttribute('aria-value' + limit)));
  }
  await handle.press('Shift+ArrowDown');
  await handle.press('Shift+ArrowDown');
  assert(await inspector.evaluate(node => node.scrollWidth <= node.clientWidth));
}

try {
  const started = Date.now();
  await page.goto(url);
  await ready();
  console.log('Through reports (ms)', Date.now() - started);
  await openReport();
  const before = await snapshot();
  const writes = [];
  page.on('request', request => {
    if (request.method() !== 'GET') {
      writes.push(request.method());
    }
  });
  await startTrial();
  await compare();
  console.log('Through phone comparison (ms)', Date.now() - started);
  console.log(await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { requests: entries.length,
      bytes: entries.reduce((sum, item) => sum + item.decodedBodySize, 0) };
  }));
  await field.press('Escape');
  await button('Try this').and(page.locator(':focus')).waitFor();
  await button('Try this').press('Enter');
  await field.and(page.locator(':focus')).waitFor();
  await resize(true);
  await field.fill(hours);
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  const active = await toggle.evaluate(node => getComputedStyle(node).boxShadow);
  await toggle.press('Space');
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.notEqual(await toggle.evaluate(node => getComputedStyle(node).boxShadow), active);
  await toggle.tap();
  await field.and(page.locator(':focus')).waitFor();
  assert.equal(await field.inputValue(), hours);
  assert.equal(await tables.count(), 2);
  await field.fill('unfinished');
  await field.press('ArrowUp');
  assert.equal(await field.inputValue(), hours);
  await field.press('ArrowUp');
  assert.equal(await field.inputValue(), original);
  await field.press('ArrowDown');
  assert.equal(await field.inputValue(), hours);
  await field.press('ArrowDown');
  assert.equal(await field.inputValue(), 'unfinished');
  await field.press('Escape');
  await toggle.and(page.locator(':focus')).waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.tap();
  assert.equal(await field.inputValue(), 'unfinished');
  await field.fill('second draft');
  await button('Try this').tap();
  assert.equal(await field.inputValue(), original);
  await entries.last().getByText('Unfinished', { exact: true }).waitFor();
  await entries.last().getByRole('button', { name: 'Recall' }).tap();
  assert.equal(await field.inputValue(), 'second draft');
  for (const [source, expected] of [
    ['$.missing', /Missing value missing/],
    ['$.rate = 3', /cannot propose changes/],
    ['"<strong>text<\/strong>"', '<strong>text</strong>'],
    ['0', '0'],
    ['const n = 3; return n * 2', '6']
  ]) {
    await field.fill(source);
    await panel.getByRole('button', { name: 'Run' }).tap();
    await panel.getByRole('status').filter({ hasText: expected }).waitFor();
    assert.equal(await tables.count(), 2);
    assert.equal(await panel.locator('strong').count(), 0);
  }
  await checkPrompt();
  await field.fill('20 +');
  await field.press('Shift+Enter');
  await field.pressSequentially('22');
  assert.equal(await field.inputValue(), '20 +\n22');
  await field.press('Enter');
  await panel.getByRole('status').filter({ hasText: '42' }).waitFor();
  assert.deepEqual(await snapshot(), before);
  assert.deepEqual(writes, []);
  console.log('Recall, errors, write refusal, escaping, focus, history and results OK');

  await page.context().setOffline(true);
  await field.fill('$.hours + 12345');
  await page.reload();
  await ready();
  await openReport();
  await startTrial();
  assert.equal(await entries.count(), 0);
  await compare();
  await button('Close inspector').tap();
  await panel.waitFor({ state: 'hidden' });
  await button('More').tap();
  await button('Console').tap();
  await field.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(await tables.count(), 2);
  await field.fill('123');
  await field.evaluate(node => {
    node.form.requestSubmit();
    node.closest('section').querySelector('[data-simply-command="solidCobaltClearConsole"]').click();
  });
  await field.fill('456');
  await field.press('Enter');
  await panel.getByRole('status').filter({ hasText: '456' }).waitFor();
  assert.equal(await entries.count(), 1);
  await panel.getByRole('button', { name: 'Clear' }).tap();
  assert.equal(await entries.count(), 0);
  assert.equal(await field.inputValue(), '');
  assert.deepEqual(await snapshot(), before);
  console.log('Offline reload and Clear discard only the experiment');

  await button('Hide').tap();
  await inspector.getByText('contents', { exact: true }).tap();
  await button('Try this').tap();
  await field.press('Enter');
  const sections = tables.first().locator('tbody tr');
  await sections.nth(1).waitFor();
  assert.equal(await sections.nth(1).getByRole('cell').first().innerText(), '    Estimate');
  assert.equal(await sections.nth(2).getByRole('cell').first().innerText(), '    Interviews');
  await panel.getByRole('button', { name: 'Clear' }).tap();
  await button('Hide').tap();
  await button('Close inspector').tap();
  await page.setViewportSize({ width: 1280, height: 900 });
  await openReport();
  const draft = page.locator('.solid-cobalt-draft');
  const bounds = await draft.boundingBox();
  await startTrial();
  await compare();
  assert.deepEqual(await draft.boundingBox(), bounds);
  await resize(false);
  assert.deepEqual(await draft.boundingBox(), bounds);
  await button('Expand').tap();
  await button('Side by side').waitFor();
  const first = await entries.first().boundingBox();
  const second = await entries.last().boundingBox();
  assert(second.y >= first.y + first.height - 1);
  assert(await entries.last().evaluate(node =>
    parseFloat(getComputedStyle(node).borderBlockStartWidth) > 0));
  await button('Side by side').tap();
  await draft.waitFor();
  await page.emulateMedia({ media: 'print' });
  assert(await panel.isHidden());
  await page.emulateMedia({ media: 'screen' });
  const heading = page.getByRole('heading', { name: 'Estimate', exact: true });
  await heading.press('End');
  await heading.pressSequentially(' planning');
  await entries.first().getByText('Earlier result').waitFor();
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  await entries.last().getByRole('button', { name: 'Recall' }).tap();
  await field.press('Enter');
  await tables.last().getByText('Estimate planning, Interviews').waitFor();
  assert.match(await tables.nth(1).innerText(), /Estimate, Interviews/);
  await field.fill('12345');
  await field.evaluate(node => {
    node.form.requestSubmit();
    return solidCobaltApp.runtime.calculations.refresh();
  });
  await entries.last().getByText(/Run again/).waitFor();
  await entries.first().getByText('Earlier result').waitFor();
  assert.equal(await field.inputValue(), '12345');
  await button('Stop calculations').press('Space');
  await button('Run calculations').waitFor();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await button('Try this').count(), 0);
  assert.equal(await button('Console').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Desktop refresh, earlier results and Stop OK');
}
catch (error) {
  console.error(errors);
  if (process.env.TMPDIR) {
    await page.screenshot({ path: process.env.TMPDIR + '/fail.png' });
  }
  throw error;
}
finally {
  await browser.close();
}
