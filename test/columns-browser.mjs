import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// Open the locally served demo in a fresh profile. Never use a real Pod.
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
try {
  const page = await browser.newPage({
    hasTouch: true, viewport: { width: 360, height: 800 }
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7500);
  const button = name => page.getByRole('button', { name, exact: true });
  const sales = page.locator('[data-kind=table] table');
  const input = (key, row) => sales.getByLabel(key + ' · row ' + row, { exact: true });
  const result = page.locator('[data-kind=calculation] table:visible');
  const explain = name => result.getByRole('button', { name });
  const detail = page.locator('.solid-cobalt-inspector .solid-cobalt-step');
  const total = amount => page.locator('[data-result="' + amount + '"]').waitFor();
  const sources = () => sales.locator('td[data-input] [data-part=cell]')
    .evaluateAll(cells => cells.map(field => field.getAttribute('aria-label')));

  await page.goto(process.argv[2] ?? 'http://127.0.0.1:4192/columns.html');
  await button('Enable calculations').tap();
  const inspector = page.locator('.solid-cobalt-inspector');
  await inspector.getByText('byNight', { exact: true }).first().waitFor();
  await inspector.locator('[data-simply-command=solidCobaltToggleRun]:visible').tap();
  await button('Close inspector').tap();
  await total('€540.00');
  const equations = detail.getByRole('paragraph');
  const equation = text => equations.filter({ hasText: text }).waitFor();
  const focused = field => field.and(page.locator(':focus')).waitFor();
  async function checkSource(key) {
    await inspector.waitFor({ state: 'hidden' });
    const field = input(key, 0);
    await focused(field);
    assert(await field.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return document.elementFromPoint(rect.x + rect.width / 2,
        rect.y + rect.height / 2) === element;
    }), key + ' visible in the notebook');
    await button('Inspect').tap();
    await focused(detail.getByRole('heading', { name: 'Friday · paid' }));
    await equation('60 × €5 = €300');
    await equation('60 − 0 = 60');
  }

  // Both 60s are actionable. Only the second is a sales entry.
  await explain(/Friday amount/).tap();
  await button('60 · Paying visitors · paid').tap();
  await equation('60 − 0 = 60');
  assert.equal(await equations.count(), 2);
  await button('60 · Ticket sales · visits').tap();
  await checkSource('visits');
  await button('€5 · Ticket sales · price').tap();
  await checkSource('price');
  await button('0 · Ticket sales · free').tap();
  await checkSource('free');
  await button('Close inspector').tap();
  await explain(/Saturday day/).tap();
  await detail.getByText('sales.day → Saturday').waitFor();
  assert.deepEqual(await sources(), ['day · row 1']);
  await button('Close inspector').tap();
  await explain(/Saturday day/).and(page.locator(':focus')).waitFor();
  await explain(/Saturday amount/).tap();
  await equation('48 × €5 = €240');
  await detail.getByText('Math.round(row.paid * sale.price * 100) / 100').waitFor();
  assert.equal(await page.locator('.solid-cobalt-blocks').getByText('48 × €5 = €240').count(), 0);
  assert.deepEqual(await sources(), ['price · row 1']);
  assert.equal(await result.locator('td[data-input] button').innerText(), '48');
  const paid = button('Paying visitors · paid 48');
  await paid.tap();
  await equation('60 − 12 = 48');
  assert.deepEqual(await sources(), ['free · row 1', 'visits · row 1']);
  await inspector.getByRole('navigation').getByRole('button', { name: /Saturday · amount/i }).tap();
  await equation('48 × €5 = €240');
  assert.deepEqual(await sources(), ['price · row 1']);
  await paid.tap();
  await button('Ticket sales · free 12').tap();
  await inspector.waitFor({ state: 'hidden' });
  const free = input('free', 1);
  await free.and(page.locator(':focus')).waitFor();
  await free.press('Enter');
  await free.press('Control+a');
  await page.keyboard.type('13');
  await free.press('Escape');
  await total('€535.00');
  await explain(/Saturday paid/).tap();
  await equation('60 − 13 = 47');
  await button('Close inspector').tap();
  await free.press('Control+z');
  await total('€540.00');
  await input('price', 1).press('Enter');
  await page.keyboard.press('Enter');
  const day = input('day', 2);
  await day.and(page.locator(':focus')).waitFor();
  await page.keyboard.type('Sunday');
  await day.press('Tab');
  await page.keyboard.type('2');
  await page.keyboard.press('Tab');
  await page.keyboard.type('50');
  await page.keyboard.press('Tab');
  await page.keyboard.type('5');
  await page.keyboard.press('Escape');
  await total('€780.00');
  await explain(/Sunday amount/).press('Enter');
  await equation('48 × €5 = €240');
  assert.deepEqual(await sources(), ['price · row 2']);
  await button('Close inspector').press('Enter');
  await explain(/Sunday amount/).and(page.locator(':focus')).waitFor();
  assert.deepEqual(await sources(), []);
  await page.setViewportSize({ width: 1100, height: 850 });
  await explain(/Sunday day/).press('Enter');
  await detail.getByText('sales.day → Sunday').waitFor();
  await button('Inspect column rules').press('Enter');
  await detail.getByRole('heading', { level: 2 }).waitFor({ state: 'hidden' });
  assert.deepEqual(await sources(), []);
  await inspector.getByRole('heading', { name: 'byNight' }).waitFor();
  await button('Close inspector').press('Enter');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.reload();
  await total('€780.00');
  await explain(/Sunday amount/).press('Enter');
  await equation('48 × €5 = €240');
  assert.deepEqual(await sources(), ['price · row 2']);
  await button('48 · Paying visitors · paid').press('Enter');
  await equation('50 − 2 = 48');
  await button('€5 · Ticket sales · price').press('Enter');
  const price = input('price', 2);
  await price.and(page.locator(':focus')).waitFor();
  // F2 also edits the last price without adding a row.
  await price.press('F2');
  await price.press('Control+a');
  await page.keyboard.type('6');
  await price.press('Escape');
  await total('€828.00');
  await equation('48 × €6 = €288');
  await equation('50 − 2 = 48');
  await button('€6 · Ticket sales · price').waitFor();
  assert.deepEqual(await sources(), ['free · row 2', 'visits · row 2']);
  await price.press('Control+z');
  await total('€780.00');
  await equation('48 × €5 = €240');
  await explain(/Sunday paid/).press('Enter');
  await equation('50 − 2 = 48');
  await page.emulateMedia({ media: 'print' });
  assert(!await detail.isVisible());
  await page.emulateMedia({ media: 'screen' });
  await inspector.getByRole('tab', { name: 'Values', exact: true }).click();
  await detail.getByRole('heading', { level: 2 }).waitFor({ state: 'hidden' });
  assert.deepEqual(await sources(), []);
  assert.deepEqual(errors, []);
  console.log('Day binding, inputs, editing, undo, Sunday and offline reload passed');
}
finally {
  await browser.close();
}
