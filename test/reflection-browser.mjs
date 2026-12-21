import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:4174/reflection.html';
assert.equal(new URL(url).hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({
  viewport: { width: 360, height: 800 }, hasTouch: true
});
page.setDefaultTimeout(7500);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const open = () => button('Inspect').tap();
const close = () => button('Close inspector').tap();
const run = button('Run calculations');
const stop = button('Stop calculations');
const inspector = page.locator('.solid-cobalt-inspector');
const tables = page.locator('[data-kind=calculation] table:visible');
const heading = name => page.getByRole('heading', { name, exact: true });

async function ready() {
  await heading('Harbour voices').waitFor();
  await page.waitForFunction(() => {
    const state = solidCobaltApp.runtime;
    return navigator.serviceWorker.controller && !state.mounting && !state.busy;
  });
}

async function quotes(amount, includesRecording) {
  await page.locator('[data-result="' + amount + '"]').nth(1).waitFor();
  const reads = await page.evaluate(() => {
    const { items, calculations } = solidCobaltApp.runtime;
    const quote = items[0].retained.find(item => item.value.name === 'quote');
    return calculations.inspection.traces.get(quote.id).map(edge => edge.path);
  });
  assert(reads.includes('rate'));
  assert.equal(reads.includes('audio'), includesRecording);
}

async function reports(section) {
  await tables.nth(2).getByText('functionsIn', { exact: true }).waitFor();
  await tables.first().getByText(section, { exact: true }).waitFor();
  const report = tables.nth(1);
  await report.getByText(section + ', Interviews', { exact: true }).first().waitFor();
  assert.match(await report.innerText(), /quote\s+audio/);
  assert.match(await report.innerText(), /fee\s+rate/);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function outline(level) {
  const contents = tables.first();
  const interviews = contents.getByRole('row').filter({ hasText: 'Interviews' });
  await interviews.getByText(String(level), { exact: true }).waitFor();
  // Measure the first visible character, so collapsed whitespace fails too.
  const positions = await contents.evaluate(table => {
    return [...table.rows].slice(1).map(row => {
      const field = row.cells[0].querySelector(':scope > span:last-child');
      const start = field.textContent.search(/\S/);
      const range = document.createRange();
      range.setStart(field.firstChild, start);
      range.setEnd(field.firstChild, start + 1);
      return range.getBoundingClientRect().left;
    });
  });
  const [title, estimate, interview, check, functions] = positions;
  assert.equal(title, check);
  assert.equal(estimate, functions);
  const step = estimate - title;
  assert(step > 0);
  assert(Math.abs(interview - title - (level - 1) * step) < 1);
}

try {
  const start = Date.now();
  await page.goto(url);
  await ready();
  console.log('Cold phone through editable heading and offline control (ms)', Date.now() - start);
  await reports('Estimate');
  await quotes(380, false);
  console.log('Through automatic first reports (ms)', Date.now() - start);
  assert(await inspector.isHidden());
  await open();
  await stop.waitFor();
  await inspector.getByText(/5 rows/).first().waitFor();
  assert.doesNotMatch(await inspector.innerText(), /\[object Object\]|Allow document reads/i);
  await close();
  console.log(await page.evaluate(() => {
    const totals = {};
    for (const resource of [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')]) {
      const ext = new URL(resource.name).pathname.split('.').pop();
      const type = ext.includes('/') ? 'html' : ext;
      totals[type] ??= { count: 0, bytes: 0 };
      totals[type].count++;
      totals[type].bytes += resource.decodedBodySize;
    }
    return totals;
  }));
  await outline(2);
  await heading('Interviews').press('Alt+Shift+ArrowRight');
  await outline(3);
  await heading('Interviews').press('Alt+Shift+ArrowLeft');
  await outline(2);
  await heading('Estimate').press('End');
  await page.evaluate(() => {
    const tick = () => {
      const table = document.querySelector('[data-kind=calculation] table');
      if (!table?.getBoundingClientRect().height) {
        window.lostTable = true;
      }
      window.frame = requestAnimationFrame(tick);
    };
    tick();
  });
  await heading('Estimate').pressSequentially(' planning', { delay: 50 });
  await reports('Estimate planning');
  assert.equal(await page.evaluate(() => {
    cancelAnimationFrame(window.frame);
    return Boolean(window.lostTable);
  }), false);

  const paragraph = page.getByRole('textbox', { name: 'Rich text block' })
    .filter({ hasText: 'Add 0 interviews' });
  await paragraph.tap({ position: { x: 12, y: 9 } });
  await paragraph.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Control+Home');
  for (const letter of 'Add ') {
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.insertText('1');
  await quotes(570, true);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.reload();
  await ready();
  await heading('Estimate planning').waitFor();
  await quotes(570, true);
  await reports('Estimate planning');
  console.log('Phone, keyboard, stable tables, conditional reads and offline reload OK');

  await page.setViewportSize({ width: 1366, height: 900 });
  await open();
  await stop.press('Space');
  await run.waitFor();
  await tables.first().waitFor({ state: 'hidden' });
  await page.reload();
  await ready();
  await open();
  await run.waitFor();
  assert.equal(await tables.count(), 0);
  await run.press('Enter');
  await inspector.getByText(/Review the code before/).waitFor();
  await run.click();
  await stop.waitFor();
  await close();
  await reports('Estimate planning');
  await outline(2);
  const code = page.getByRole('textbox', { name: 'JavaScript calculation' }).first();
  const formula = await code.inputValue();
  await code.fill('while (true) {}');
  await page.getByText(/Time limit reached/).first().waitFor();
  await quotes(570, true);
  await code.fill(formula);
  await reports('Estimate planning');
  assert.deepEqual(errors, []);
  console.log('Wide layout, remembered Stop, restart and slow rule recovery OK');
}
finally {
  await browser.close();
}
