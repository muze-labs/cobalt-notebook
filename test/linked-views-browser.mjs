import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4748/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });

async function trial(width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!['GET', 'HEAD'].includes(request.method())) {
      errors.push(request.method());
    }
  });
  page.setDefaultTimeout(7500);
  const view = page.frameLocator('.solid-cobalt-linked-view');
  const button = name => view.getByRole('button', { name, exact: true });
  const status = view.locator('.cn-live [role=status]');
  async function pin() {
    return page.evaluate(async () => {
      const { documents, linkedCopies } = window.solidCobaltApp.runtime;
      const report = await documents.read(linkedCopies.weekend);
      const guide = await documents.read(linkedCopies.guide);
      const link = report.book.current.links.find(item => item.target === guide.book.id);
      return {
        at: link.at, latest: guide.book.current.id, count: documents.entries().length,
        source: guide.book.revisions.get(link.at).blocks.map(b => b.value.text).join('\n')
      };
    });
  }
  await page.goto(new URL('linked.html', base).href);
  await view.locator('main[data-paired]').waitFor();
  const original = await pin();
  assert.equal(original.count, 2);
  assert.equal(original.at, original.latest);
  await view.getByLabel('Pine').tap();
  await view.locator('#cn-font').selectOption('Georgia');
  await view.locator('#cn-live-radius').press('End');
  await status.filter({ hasText: 'Live preview' }).waitFor();
  const invite = button('Invite one more guest');
  async function checkStyles() {
    await invite.waitFor();
    assert.equal(await invite.evaluate(e => getComputedStyle(e).borderRadius), '24px');
    assert.match(await view.locator('#weekend h1').evaluate(e =>
      getComputedStyle(e).fontFamily), /Georgia/);
    const ticket = view.locator('.cn-ticket').last();
    assert.equal(await ticket.evaluate(e => getComputedStyle(e).backgroundColor),
      'rgb(0, 102, 82)');
    assert.equal(await ticket.evaluate(e => getComputedStyle(e).borderTopWidth), '5px');
    assert.equal(await view.locator('.cn-specimen').evaluate(e =>
      getComputedStyle(e).borderTopWidth), '5px');
  }
  await view.getByText('Button CSS', { exact: true }).click();
  const code = view.getByLabel('Button CSS', { exact: true });
  const editor = view.locator('[data-editor=buttons]');
  const source = await code.inputValue();
  assert.match(source, /--ds-button-radius: 24px/);
  const css = source + '\n.cn-ticket, .cn-specimen { border: 5px solid red; }';
  await code.fill(css);
  await editor.getByText('Live preview').waitFor();
  await checkStyles();
  assert(await code.evaluate(() => CSS.highlights.has('cn-tok-propertyName')));
  await button('Pause CSS').click();
  assert.equal(await invite.evaluate(e => getComputedStyle(e).borderRadius), '2px');
  await button('Resume CSS').click();
  await checkStyles();
  for (const bad of ['a { color: red', 'a { color: nonsense; }',
    '@import "https://example.invalid/test.css";']) {
    await code.fill(source + '\n' + bad);
    await editor.getByText(/last valid CSS/).waitFor();
    assert(await button('Apply CSS to weekend').isDisabled());
    await checkStyles();
  }
  await code.fill(css);
  await editor.getByText('Live preview').waitFor();
  assert.equal((await pin()).at, original.at);
  await button('Apply CSS to weekend').press('Enter');
  await status.filter({ hasText: 'Using saved styles' }).waitFor();
  const applied = await pin();
  assert.notEqual(applied.at, original.at);
  assert.equal(applied.at, applied.latest);
  assert.match(applied.source, /border: 5px solid red/);
  assert.match(applied.source, /--cn-ticket: #006652/);
  await page.evaluate(async () => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await checkStyles();
  await page.context().setOffline(true);
  await page.reload();
  await checkStyles();
  assert.equal((await pin()).at, applied.at);
  await button('Undo').click();
  await view.locator('#cn-buttons-status').filter({ hasText: 'Using saved styles' })
    .waitFor({ state: 'attached' });
  await view.locator('[data-simply-command=cnUndo]:disabled').first().waitFor();
  assert.equal(await invite.evaluate(e => getComputedStyle(e).borderRadius), '2px');
  assert.equal((await pin()).at, original.at);
  await page.context().setOffline(false);
  for (const name of ['guide', 'weekend']) {
    await button('Edit ' + name).tap();
    const title = page.locator('.solid-cobalt-heading[contenteditable=true]').first();
    await title.waitFor();
    const originalTitle = name === 'guide' ? 'The DS' : 'The €540 weekend';
    assert.equal(await title.textContent(), originalTitle);
    await title.press('Control+End');
    await page.keyboard.type(' trial');
    await title.press('Tab');
    await page.locator('.swb-account-button').tap();
    await page.locator('#muze-solid-ui-account-menu')
      .getByRole('button', { name: 'Read', exact: true }).tap();
    await view.locator('#' + name + ' h1')
      .filter({ hasText: originalTitle + ' trial' }).waitFor();
    console.log(width, name, 'native editor returned the edited title');
  }
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  await trial(390);
  await trial(1280);
}
finally {
  await browser.close();
}
