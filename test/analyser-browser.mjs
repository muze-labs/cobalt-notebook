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

  const first = explain(/Scales minutes · 12/);
  const second = explain(/Chords minutes · 12/);
  const analyser = code('arithmetic');
  const uses = inspector.getByRole('group', { name: 'Uses', exact: true });
  const explanation = inspector.getByRole('group', { name: 'Explanation', exact: true });
  const type = explanation.getByRole('button', { name: /^arithmetic / });
  await first.tap();
  await equation('3 × 4 min = 12 min');
  await uses.getByRole('button', { name: /^duration / }).waitFor();
  const callers = inspector.getByRole('group', { name: 'Used by', exact: true });
  await callers.getByRole('button', { name: /^practice / }).waitFor();
  for (const group of [uses, callers]) {
    assert.doesNotMatch(await group.innerText(), /arithmetic|practiceView/);
  }
  await type.tap();
  await analyser.waitFor();
  const original = await analyser.inputValue();
  assert.ok(original.includes('×'));
  await analyser.fill(original.replace('×', 'times'));
  await close.tap();
  await second.tap();
  await equation('4 times 3 min = 12 min');
  assert.deepEqual(await sources(), ['duration · row 1']);
  await close.tap();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.reload();
  await first.press('Enter');
  await equation('3 times 4 min = 12 min');
  // The equation can be visible while the rest of the pane is binding.
  // Finishing the refresh must leave focus on the link we just reached.
  await type.focus();
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.ok(await type.evaluate(link => link === document.activeElement));
  await page.keyboard.press('Enter');
  await analyser.fill('() => { throw Error("cannot explain") }');
  await close.press('Enter');
  await second.press('Enter');
  await explanation.getByRole('button', { name: /arithmetic Explanation failed/ }).waitFor();
  assert.deepEqual(await sources(), []);
  assert.equal(await detail.getByRole('button').count(), 0);
  await type.press('Enter');
  await analyser.fill(original);
  await close.press('Enter');
  await second.press('Enter');
  await equation('4 × 3 min = 12 min');
  // A missing type is repairable from the same place. Keep the
  // calculation visible and avoid silently using automatic recognition.
  const settings = explanation.getByRole('button', { name: /^practiceView / });
  await settings.press('Enter');
  const view = code('practiceView');
  await view.waitFor();
  const configuration = await view.inputValue();
  const field = 'field: "minutes", analyser: "arithmetic"';
  assert.ok(configuration.includes(field));
  await view.fill(configuration.replace(field, field.replace('arithmetic', 'other')));
  await close.press('Enter');
  await first.press('Enter');
  await explanation.getByRole('button', { name: /practiceView Missing analyser · other/ }).waitFor();
  assert.deepEqual(await sources(), []);
  await settings.press('Enter');
  await view.fill(configuration);
  await close.press('Enter');
  await first.press('Enter');
  await equation('3 × 4 min = 12 min');
  assert.deepEqual(errors, []);
  console.log('Editable arithmetic, offline reuse, failure and recovery passed');
}
finally {
  await browser.close();
}
