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
  const result = page.locator('[data-kind=calculation] table:visible');
  const explain = name => result.getByRole('button', { name });
  const detail = page.locator('.solid-cobalt-inspector .solid-cobalt-step');

  await page.goto(process.argv[2] ?? 'http://127.0.0.1:4196/computed.html');
  await button('Enable calculations').tap();
  const inspector = page.locator('.solid-cobalt-inspector');
  await inspector.getByText('paid', { exact: true }).first().waitFor();
  await inspector.locator('[data-simply-command=solidCobaltToggleRun]:visible').tap();
  await button('Close inspector').tap();
  const path = inspector.locator('.solid-cobalt-path');
  const head = path.locator('.solid-cobalt-path-head');
  const names = () => head.locator('strong').allTextContents();
  const current = name => head.locator('[aria-current=step]').filter({ hasText: name }).waitFor();
  const active = path.locator('.solid-cobalt-detail');
  const group = name => active.getByRole('group', { name, exact: true });
  const link = (groupName, name) => group(groupName).getByRole('button',
    { name: new RegExp('^' + name + ' ') });
  const input = name => link('Uses', name);
  const usedBy = name => link('Used by', name);
  const amount = 'Friday · amount';
  const friday = explain(/Friday amount/);
  await friday.tap();
  await current(amount);
  const caller = usedBy('payingVisitors');
  await caller.waitFor();
  const order = [
    group('Used by').getByRole('heading'), caller,
    detail.getByRole('heading', { name: amount }),
    detail.getByRole('paragraph'), active.getByRole('textbox')
  ];
  const boxes = await Promise.all(order.map(item => item.boundingBox()));
  for (let i = 1; i < boxes.length; i++) {
    assert(boxes[i - 1].y + boxes[i - 1].height <= boxes[i].y);
  }
  const editorBox = await active.getByRole('textbox').boundingBox();
  assert(editorBox.width > (await active.boundingBox()).width * .9);
  await caller.tap();
  await current('payingVisitors');
  assert.deepEqual(await names(), ['payingVisitors', amount]);
  await usedBy('weekend').tap();
  await current('weekend');
  await path.locator('[aria-current=step]').tap();
  await page.evaluate(() => solidCobaltApp.binding.whenIdle());
  assert.deepEqual(await names(), ['weekend', 'payingVisitors', amount]);
  await input('payingVisitors').tap();
  await current('payingVisitors');
  await input('paid').tap();
  await current('paid');
  assert.deepEqual(await names(), ['weekend', 'payingVisitors', amount, 'paid']);
  assert.match(await active.getByRole('textbox').inputValue(), /sale.visits - sale.free/);
  await usedBy('payingVisitors').tap();
  await current('payingVisitors');
  await input('valid').tap();
  await current('valid');
  assert.deepEqual(await names(), ['weekend', 'payingVisitors', 'valid', amount, 'paid']);
  await input('issue').tap();
  await current('issue');
  assert.equal((await names()).length, 6);
  await button('Close valid').tap();
  await button('Open valid').waitFor();
  assert.deepEqual(await names(), ['weekend', 'payingVisitors', 'valid', amount, 'paid']);
  await button('Open valid').tap();
  await button('Close issue').waitFor();
  await head.getByText('payingVisitors', { exact: true }).tap();
  await current('payingVisitors');
  await input('amount').tap();
  await current(amount);
  assert.equal((await names()).length, 6);
  await button('Close payingVisitors').tap();
  await button('Open payingVisitors').waitFor();
  assert.deepEqual(await names(), ['weekend', 'payingVisitors']);
  await button('Open payingVisitors').tap();
  await button('Close issue').waitFor();
  await button('Start here at Friday · amount').tap();
  await current(amount);
  assert.deepEqual(await names(), [amount]);
  await detail.getByRole('paragraph').filter({ hasText: '60 × €5 = €300' }).waitFor();
  await usedBy('payingVisitors').tap();
  await input('paid').tap();
  await button('Start here at payingVisitors').tap();
  await current('payingVisitors');
  assert.deepEqual(await names(), ['payingVisitors']);
  await usedBy('weekend').waitFor();
  await input('paid').waitFor();
  await input('amount').tap();
  await current('amount');
  assert.deepEqual(await names(), ['payingVisitors', 'amount']);
  await button('Close inspector').tap();

  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.setViewportSize({ width: 1200, height: 850 });
  await page.reload();
  await friday.press('Enter');
  await current(amount);
  assert.deepEqual(await names(), [amount]);
  await input('paid').press('Enter');
  await current('Friday · paid');
  assert.deepEqual(await names(), [amount, 'Friday · paid']);
  await usedBy('payingVisitors').press('Enter');
  await current('payingVisitors');
  assert.deepEqual(await names(), ['payingVisitors', amount, 'Friday · paid']);
  const readers = await group('Used by').boundingBox();
  const editor = await active.getByRole('textbox').boundingBox();
  const uses = await group('Uses').boundingBox();
  assert(readers.y + readers.height <= editor.y);
  assert(editor.y + editor.height <= uses.y);
  for (const step of await path.locator('.solid-cobalt-station').all()) {
    const body = await step.locator('.solid-cobalt-body').boundingBox();
    for (const line of await step.locator('.solid-cobalt-path-rails span').all()) {
      const rail = await line.boundingBox();
      assert(rail.x + rail.width < body.x);
    }
  }
  await button('amount uses Friday · paid').press('Enter');
  await current('Friday · paid');
  await button('Close Friday · amount').press('Enter');
  const reopen = button('Open Friday · amount');
  await reopen.and(page.locator(':focus')).waitFor();
  assert.deepEqual(await names(), ['payingVisitors', amount, 'Friday · paid']);
  await current('Friday · paid');
  assert.match(await active.getByRole('textbox').inputValue(), /sale.visits - sale.free/);
  await reopen.press('Enter');
  await button('Close Friday · paid').waitFor();
  await button('amount uses Friday · paid').press('Enter');
  await current('Friday · paid');
  await usedBy('amount').press('Enter');
  await current(amount);
  await link('Explanation', 'arithmetic').press('Enter');
  await current('arithmetic');
  assert.match(await path.innerText(), /Explanation for amount/);
  await button('Start here at arithmetic').press('Enter');
  await inspector.getByRole('textbox', { name: 'Code for arithmetic' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Code path, caller order, siblings, references and offline navigation passed');
}
finally {
  await browser.close();
}
