import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

// Open the locally served demo in a fresh profile. Never use a real Pod.
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
try {
  const page = await browser.newPage({
    hasTouch: true, viewport: { width: 360, height: 800 }
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack));
  page.setDefaultTimeout(7500);
  const button = name => page.getByRole('button', { name, exact: true });
  const log = page.locator('[data-kind=table] table');
  const input = (key, row) => log.getByLabel(key + ' · row ' + row, { exact: true });
  const result = page.locator('[data-kind=calculation] table:visible');
  const explain = name => result.getByRole('button', { name });
  const detail = page.locator('.solid-cobalt-inspector .solid-cobalt-step');
  const sources = () => log.locator('td[data-input] [data-part=cell]')
    .evaluateAll(cells => cells.map(field => field.getAttribute('aria-label')));

  await page.goto(process.argv[2] ?? 'http://127.0.0.1:4196/rehearsal.html');
  await button('Enable calculations').tap();
  const inspector = page.locator('.solid-cobalt-inspector');
  await inspector.getByText('remaining', { exact: true }).first().waitFor();
  await inspector.locator('[data-simply-command=solidCobaltToggleRun]:visible').tap();
  await button('Close inspector').tap();
  const code = name => inspector.getByRole('textbox', { name: 'Code for ' + name });
  const close = button('Close inspector');
  const equation = text => detail.getByRole('paragraph').filter({ hasText: text }).waitFor();
  const focus = field => field.and(page.locator(':focus')).waitFor();

  // Equal results have different operands and different source rows.
  await explain(/Scales minutes · 12/).tap();
  await equation('3 × 4 min = 12 min');
  assert.deepEqual(await sources(), ['duration · row 0']);
  await close.tap();
  await explain(/Chords minutes · 12/).tap();
  await equation('4 × 3 min = 12 min');
  assert.deepEqual(await sources(), ['duration · row 1']);
  await button('4 · Practice plan · remaining').tap();
  await equation('6 − 2 = 4');
  assert.deepEqual(await sources(), ['goal · row 1', 'done · row 1']);
  await button('2 · Practice log · done').tap();
  await focus(input('done', 1));
  await button('Inspect').tap();
  await equation('4 × 3 min = 12 min');
  await close.tap();

  await explain(/Rhythm minutes · Review/).evaluate(cell =>
    cell.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await explain(/Rhythm minutes · Review/).tap();
  await equation('More exercises completed than planned');
  await code('onPlan').waitFor();
  assert.deepEqual(await sources(), ['goal · row 2', 'done · row 2']);
  await close.tap();
  const goal = input('goal', 2);
  await goal.press('Control+a');
  await page.keyboard.type('6');
  await goal.press('Escape');
  await explain(/Rhythm minutes · 2/).waitFor();
  await explain(/Rhythm session · 3/).tap();
  await equation('2 min + 1 min = 3 min');
  await close.tap();

  await inspector.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.waitForFunction(() => solidCobaltApp.runtime.narrow === false);
  const first = explain(/Scales minutes/);
  await first.click();
  await equation('3 × 4 min = 12 min');
  await focus(first);
  await first.press('Control+Enter');
  await inspector.locator(':focus').waitFor();
  const minutes = code('minutes');
  await minutes.fill('lesson => lesson.duration + lesson.warmup');
  await explain(/Scales minutes · 7/).waitFor();
  await explain(/Chords minutes · 8/).waitFor();
  await equation('4 min + 3 min = 7 min');
  await minutes.press('Control+Enter');
  await focus(first);
  await first.press('ArrowRight');
  await focus(explain(/Scales session/));
  await close.press('Enter');

  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.reload();
  await explain(/Chords minutes · 8/).press('Enter');
  await equation('3 min + 5 min = 8 min');
  assert.deepEqual(await sources(), ['duration · row 1', 'warmup · row 1']);
  // Dropping the first record changes which source row owns each result.
  // Show the values without links until a supported query returns.
  await close.click();
  await explain(/Scales topic/).click();
  const practice = code('practice');
  await practice.waitFor();
  await page.waitForFunction(editor => editor.value.includes('.select('),
    await practice.elementHandle());
  const query = await practice.inputValue();
  await practice.fill(query.replace('.select(', '.where(row => row.goal < 8).select('));
  const rows = result.locator('tbody tr');
  await rows.nth(2).waitFor({ state: 'detached' });
  await rows.first().filter({ hasText: 'Chords' }).waitFor();
  assert.equal(await result.locator('td[data-step]').count(), 0);
  assert.deepEqual(await sources(), []);
  await practice.fill(query);
  await explain(/Scales minutes · 7/).waitFor();
  assert.deepEqual(errors, []);
  console.log('Rehearsal plan, duplicate results, correction, edits and offline links passed');
}
finally {
  await browser.close();
}
