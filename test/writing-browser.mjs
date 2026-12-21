import assert from 'node:assert/strict';

export async function trial({ page, button, prose, insert, checkWidth, waitForDraft, root }) {
  const key = name => page.keyboard.press(name);
  async function moveFocus(shortcut, name) {
    await key(shortcut);
    await button(name).and(page.locator(':focus')).waitFor();
  }
  const inline = prose().locator('[data-solid-cobalt-result]');
  const dialog = page.getByRole('dialog');
  const code = page.getByLabel('JavaScript calculation', { exact: true });
  const focus = () => prose().and(page.locator(':focus')).waitFor();
  const occurrences = () => inline.evaluateAll(nodes =>
    nodes.map(node => node.dataset.solidCobaltInstance));
  async function select(start, end = start) {
    await prose().focus();
    await key('Control+Home');
    for (let i = 0; i < start; i++) {
      await key('ArrowRight');
    }
    for (let i = start; i < end; i++) {
      await key('Shift+ArrowRight');
    }
  }
  async function checkText(text) {
    await focus();
    assert.equal(await prose().textContent(), text.replaceAll('@', '\u200b'));
    assert.equal(await code.inputValue(), 'return 300');
  }
  async function insertTotal() {
    await insert('Insert value');
    await dialog.getByLabel('Value name').fill('total');
    await button('Insert').press('Enter');
    await dialog.waitFor({state: 'hidden'});
    await focus();
  }

  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const floating = page.locator('.muze-solid-notebook-block-tools');
  for (const width of [1100, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await prose().tap();
    await moveFocus('Control+Space', 'Text');
    const empty = await prose().boundingBox();
    const bar = await floating.boundingBox();
    assert(Math.abs(bar.y - empty.y - empty.height - 8) < 2,
      'Toolbar below empty paragraph ' + JSON.stringify({ empty, bar }));
    const arrow = await floating.evaluate(node =>
      parseFloat(getComputedStyle(node, '::before').left) + 7);
    assert(Math.abs(bar.x + arrow - empty.x) < 2, 'Points to the empty paragraph');
    assert(Math.abs(bar.x - Math.max(8, empty.x - bar.width / 2)) < 2);
    await key('Escape');
    await focus();
  }
  await page.keyboard.insertText('Estimate ');
  await insert('Calculation');
  await dialog.getByLabel('Name', {exact: true}).fill('total');
  await button('Use name').press('Enter');
  await code.fill('return 300');
  await prose().tap();
  await key('End');
  await insertTotal();
  await page.keyboard.insertText(' each. Due ');
  await insertTotal();
  const original = 'Estimate @ each. Due @';
  await checkText(original);
  const [first, second] = await occurrences();

  await select(0, 15);
  await moveFocus('Control+Space', 'Text');
  const more = page.locator('[popovertarget="solid-cobalt-more"]');
  const moreBounds = await more.boundingBox();
  const save = await button('Save to Pod').boundingBox();
  assert.equal((await button('Save to Pod').textContent()).trim(), 'Save');
  assert(Math.abs(moreBounds.x - save.x - save.width) < 2);
  await button('Dock block toolbar').tap();
  await button('Float block toolbar').waitFor();
  await button('Text').and(page.locator(':focus')).waitFor();
  const docked = await button('Text').boundingBox();
  assert(docked.x > moreBounds.x + moreBounds.width);
  assert(Math.abs(docked.y - moreBounds.y) < 3);
  await moveFocus('ArrowUp', 'Bold');
  const background = node => getComputedStyle(node).backgroundColor;
  async function checkRows(group, toggle, phone = false) {
    const row = page.getByRole('group', {name: group});
    const bounds = await row.boundingBox();
    const main = button('Text').locator('..');
    const bar = await main.boundingBox();
    const first = await row.getByRole('button').first().boundingBox();
    assert(Math.abs(bounds.x - first.x) < 1);
    assert(Math.abs(bounds.width - bar.width) < 1);
    const shade = await row.evaluate(background);
    assert.equal(await button(toggle).evaluate(background), shade);
    assert.notEqual(await main.evaluate(background), shade);
    if (phone) {
      const history = await button('History').boundingBox();
      const inspect = await button('Inspect').boundingBox();
      assert(bounds.x >= history.x + history.width);
      assert(bounds.x + bounds.width <= inspect.x);
    }
    const rightEdge = phone ? (await button('Inspect').boundingBox()).x : Infinity;
    const left = Math.min(bar.x, rightEdge - bounds.width);
    assert(Math.abs(bounds.x - left) < 1);
    return bounds;
  }
  const textPopup = await checkRows('Text formatting', 'Text', true);
  assert(textPopup.y + textPopup.height <= docked.y + 1);
  await moveFocus('ArrowDown', 'Text');
  await button('Values').tap();
  await button('Insert value').waitFor();
  await checkRows('Inline values', 'Values', true);
  await page.emulateMedia({colorScheme: 'dark'});
  await checkRows('Inline values', 'Values', true);
  await page.screenshot({path: root + '/../dark-docked.png'});
  await page.emulateMedia({colorScheme: 'light'});
  const values = page.getByRole('group', {name: 'Inline values'});
  const labels = await values.getByRole('button').allTextContents();
  assert.deepEqual(labels.map(label => label.trim()), ['Name', 'Inspect', 'Insert']);
  await checkWidth();
  await page.screenshot({path: root + '/../phone-docked.png'});
  await page.setViewportSize({width: 1152, height: 800});
  const wideMore = await more.boundingBox();
  const wideText = await button('Text').boundingBox();
  assert(wideText.x > wideMore.x + wideMore.width);
  assert(wideText.x - wideMore.x - wideMore.width < 10);
  await checkRows('Inline values', 'Values');
  await page.screenshot({path: root + '/../wide-docked.png'});
  // Simulate longer translated commands without changing the source labels.
  const large = await page.addStyleTag({ content:
    '#solid-cobalt-values-tools button { min-inline-size: 7rem; }'
  });
  const wider = await checkRows('Inline values', 'Values');
  assert(wider.width >= 3 * 112);
  await large.evaluate(style => style.remove());
  await page.setViewportSize({width: 360, height: 800});
  await button('Values').tap();
  await button('Float block toolbar').tap();
  await button('Dock block toolbar').waitFor();
  await button('Text').and(page.locator(':focus')).waitFor();
  await moveFocus('ArrowLeft', 'Text');
  await moveFocus('ArrowRight', 'Values');
  await moveFocus('ArrowDown', 'Insert value');
  await checkRows('Inline values', 'Values');
  const longLabels = await page.addStyleTag({ content:
    '#solid-cobalt-values-tools button { min-inline-size: 90px; }'
  });
  await checkRows('Inline values', 'Values');
  assert(await values.evaluate(row => row.scrollWidth >= 270));
  await longLabels.evaluate(style => style.remove());
  assert(await button('Inspect number').isDisabled());
  await moveFocus('ArrowLeft', 'Insert value');
  await moveFocus('ArrowUp', 'Values');
  await button('Insert value').waitFor({state: 'hidden'});
  await moveFocus('ArrowLeft', 'Text');
  await moveFocus('ArrowDown', 'Bold');
  await moveFocus('ArrowRight', 'Italic');
  await page.screenshot({path: root + '/../toolbar-keyboard.png'});
  const formatting = page.getByRole('group', {name: 'Text formatting'});
  await checkRows('Text formatting', 'Text');
  const icon = name => button(name).locator('svg').boundingBox();
  assert((await icon('Italic')).width < (await icon('Text')).width);
  const labelSize = node => getComputedStyle(node).fontSize;
  assert.equal(await button('Italic').evaluate(labelSize),
    await button('Text').evaluate(labelSize));
  assert((await button('Italic').boundingBox()).height >= 44);
  await moveFocus('ArrowUp', 'Text');
  await button('Bold').waitFor({state: 'hidden'});
  await key('Enter');
  await button('Bold').waitFor();
  for (const name of ['Values', 'Block', 'Dock block toolbar', 'Close block toolbar', 'Bold']) {
    await moveFocus('Tab', name);
  }
  await key('Escape');
  await focus();
  await button('Text').waitFor({state: 'hidden'});
  await key('End');
  await page.waitForFunction(() => !solidCobaltApp.runtime.controller.hasSelection());
  await select(0, 15);
  await button('Text').tap();
  await button('Bold').waitFor();
  assert.equal(await button('Text').getAttribute('aria-expanded'), 'true');
  await button('Values').tap();
  await button('Insert value').waitFor();
  assert.equal(await button('Bold').count(), 0);
  await button('Values').tap();
  await button('Insert value').waitFor({state: 'hidden'});
  await button('Text').tap();
  await page.screenshot({path: root + '/../toolbar-phone.png'});
  await button('Bold').tap();
  await prose().locator('strong [data-solid-cobalt-result]').waitFor();
  await checkWidth();

  await select(0, 15);
  await key('Control+x');
  await checkText('. Due @');
  assert.deepEqual(await occurrences(), [second]);
  await key('Control+v');
  await checkText(original);
  await prose().locator('strong [data-solid-cobalt-result]').waitFor();
  const [pasted, kept] = await occurrences();
  assert.notEqual(pasted, first);
  assert.equal(kept, second);
  await key('Control+z');
  await checkText('. Due @');
  await key('Control+z');
  await checkText(original);
  assert.deepEqual(await occurrences(), [first, second]);

  // A native range, like a touch handle selection, bypasses Shift+Arrow.
  await inline.last().evaluate(node => {
    const selection = getSelection();
    selection.selectAllChildren(node);
  });
  await key('Control+x');
  await checkText('Estimate @ each. Due ');
  await key('Control+v');
  await checkText(original);
  await key('Control+v');
  await checkText(original + '@');
  assert.equal(new Set(await occurrences()).size, 3);
  await key('Control+z');
  await checkText(original);

  await button('More options for total').tap();
  await button('Enable calculations').tap();
  await page.locator('[data-result="300"]').nth(1).waitFor();
  // Shift+End used to cut the last figure without highlighting it.
  // Check each caret position in "Due " and just before the figure.
  const beforeLineCut = await occurrences();
  const highlighted = prose().locator('[data-cobalt-selection="true"]');
  const selectedResults = highlighted.locator('[data-solid-cobalt-result]');
  for (let start = 17; start <= 21; start++) {
    await select(start);
    await key('Shift+End');
    await selectedResults.and(page.locator('[data-result="300"]')).waitFor();
    assert.equal(await highlighted.textContent(),
      original.slice(start).replace('@', '\u200b'));
  }
  await select(18, 19);
  await key('Shift+End');
  await key('Shift+ArrowLeft');
  assert.equal(await selectedResults.count(), 0);
  assert.equal(await highlighted.textContent(), 'ue ');
  await key('Shift+End');
  await key('Control+x');
  await checkText('Estimate @ each. D');
  await key('Control+z');
  await checkText(original);
  assert.deepEqual(await occurrences(), beforeLineCut);
  await select(original.length);
  await key('Shift+Home');
  assert.equal(await selectedResults.count(), 2);

  for (const width of [360, 280, 1280]) {
    await page.setViewportSize({width, height: 800});
    if (width === 280) {
      await select(2);
      assert((await inline.first().boundingBox()).y < (await inline.last().boundingBox()).y);
      await key('Shift+End');
      assert.equal(await selectedResults.count(), 1);
      assert.equal(await selectedResults.getAttribute('data-solid-cobalt-instance'), first);
    }
    for (const [offset, move] of [[9, 'ArrowRight'], [21, 'ArrowRight'], [21, 'End']]) {
      await select(offset);
      await key(move);
      const result = offset === 9 ? inline.first() : inline.last();
      await page.waitForFunction(span => {
        const caret = getSelection().getRangeAt(0).getBoundingClientRect();
        return Math.abs(caret.x - span.getBoundingClientRect().right) < 2;
      }, await result.elementHandle());
      await page.keyboard.type('!');
      await checkText(original.slice(0, offset + 1) + '!' + original.slice(offset + 1));
      await key('Control+z');
      await checkText(original);
    }
  }
  await select(0, 15);
  await button('Text').tap();
  await button('Bold').waitFor();
  await page.screenshot({path: root + '/../toolbar-wide.png'});
  await key('Control+c');
  const other = await page.context().newPage();
  await other.goto(new URL('/notebook/', page.url()).href);
  await other.getByRole('link', {name: 'New notebook'}).tap();
  const destination = other.getByRole('textbox', {name: 'Rich text block'});
  await destination.tap();
  await other.keyboard.press('Control+v');
  assert.equal(await destination.textContent(), 'Estimate 300 each');
  assert.equal(await destination.locator('strong, [data-solid-cobalt-result]').count(), 0);
  await other.close();
  await page.bringToFront();
  await select(original.length);
  await key('Control+v');
  await checkText(original + 'Estimate @ each');
  await code.fill('return 450');
  await page.locator('[data-result="450"]').nth(2).waitFor();
  await code.fill('return 300');
  await page.locator('[data-result="300"]').nth(2).waitFor();
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await inline.nth(2).waitFor();
  await prose().focus();
  await checkText(original + 'Estimate @ each');
  assert.equal(await prose().locator('strong [data-solid-cobalt-result]').count(), 2);
  assert.equal(new Set(await occurrences()).size, 3);
  await page.setViewportSize({width: 320, height: 800});
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  await select(0, 3);
  await button('Text').tap();
  const rect = await formatting.boundingBox();
  assert(await formatting.evaluate(row => row.scrollWidth > row.clientWidth));
  const touch = await page.context().newCDPSession(page);
  async function swipe(type, x) {
    await touch.send('Input.dispatchTouchEvent', {
      type, touchPoints: x ? [{ x, y: rect.y + rect.height / 2 }] : []
    });
  }
  await swipe('touchStart', rect.x + rect.width - 18);
  for (let distance = 48; distance < rect.width; distance += 36) {
    await swipe('touchMove', rect.x + rect.width - distance);
  }
  await swipe('touchEnd');
  await touch.detach();
  await page.waitForFunction(() => document.querySelector('#solid-cobalt-text-tools')
    .scrollLeft > 0);
  await moveFocus('Control+Space', 'Text');
  await moveFocus('ArrowDown', 'Bold');
  for (const name of ['Italic', 'Underline', 'Link', 'Link']) {
    await moveFocus('ArrowRight', name);
  }
  const link = await button('Link').boundingBox();
  assert(link.x >= rect.x && link.x + link.width <= rect.x + rect.width + 1);
  await moveFocus('Shift+Tab', 'Underline');
  await key('Enter');
  await prose().locator('u').filter({ hasText: /^Est$/ }).waitFor();
  await checkWidth();
  console.log('Touch scrolling and keyboard formatting with large text passed');
  console.log('Keyboard and native cuts, paste, styles, undo, caret and offline passed');
}
