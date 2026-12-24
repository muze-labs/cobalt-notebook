import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4748/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
async function trial(width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => { console.error(error.message); errors.push(error.message); });
  page.on('request', request => {
    if (!['GET', 'HEAD'].includes(request.method()) ||
        !request.url().startsWith(base.origin)) {
      errors.push(request.url());
    }
  });
  page.setDefaultTimeout(6000);
  const button = name => page.getByRole('button', { name, exact: true });
  const sample = page.frameLocator('.solid-cobalt-blocks .solid-cobalt-specimen').first();
  const first = sample.getByRole('button').first();
  const radius = async size => {
    await first.waitFor();
    assert.equal(await first.evaluate(el => getComputedStyle(el).borderRadius), size);
  };
  const open = async name => {
    await page.goto(new URL(name + '.html', base).href);
    await button('Select component').waitFor();
    await first.waitFor();
  };
  const switchMode = async name => {
    await page.locator('.swb-account-button').tap();
    await page.locator('#muze-solid-ui-account-menu')
      .getByRole('button', { name, exact: true }).tap();
    await page.waitForFunction(read => !!window.solidCobaltApp.runtime.reader === read &&
      !window.solidCobaltApp.runtime.mounting, name === 'Read');
  };
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const css = panel.getByLabel('CSS source', { exact: true });
  const markup = panel.getByLabel('HTML source', { exact: true });
  const block = page.locator('.solid-cobalt-blocks .solid-cobalt-design').first();
  const toolbar = page.getByRole('group', { name: 'Component tools' });
  async function tool(action, name = 'component', index = 0) {
    await button('Select ' + name).nth(index).tap();
    await toolbar.getByRole('button', { name: 'Inspect' }).and(page.locator(':focus')).waitFor();
    await toolbar.getByRole('button', { name: action, exact: true }).tap();
  }
  async function close() {
    await button('Close inspector').tap();
    await panel.waitFor({ state: 'hidden' });
  }
  const submit = async (name, previous = '') => {
    const field = page.getByRole('dialog').getByLabel('Name', { exact: true });
    await field.waitFor();
    assert.equal(await field.inputValue(), previous);
    assert.equal(await field.evaluate(node => node.required), false);
    await field.fill(name);
    await field.press('Enter');
    await field.waitFor({ state: 'hidden' });
  };
  await open('buttons');
  await radius('4px');
  assert.equal(await sample.getByRole('button').count(), 4);
  async function geometry() {
    await page.evaluate(async () => {
      await window.solidCobaltApp.binding.whenIdle();
      await document.fonts.ready;
    });
    return page.locator(
      '[data-kind=heading] .solid-cobalt-prose, .solid-cobalt-specimen'
    ).evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, y, width, height, font: getComputedStyle(node).fontSize };
    }));
  }
  assert.equal(await block.locator('textarea, .solid-cobalt-rule-more').count(), 0);
  assert.equal(await block.innerText(), '');
  const editing = await geometry();
  await switchMode('Read');
  await button('Inspect component').waitFor();
  assert.deepEqual(await geometry(), editing);
  await button('Inspect component').tap();
  await css.waitFor();
  assert.equal(await css.isEditable(), false);
  const missingClass = panel.getByRole('button', { name: /ds-button-default Missing/ });
  await panel.getByRole('group', { name: 'Uses', exact: true }).locator('summary').tap();
  await missingClass.waitFor();
  assert(await missingClass.isDisabled());
  assert.equal(await markup.isEditable(), false);
  assert.equal(await button('HTML').count(), 0);
  assert.equal(await button('Name template').count(), 0);
  await close();
  await switchMode('Edit');
  const preview = button('Select component');
  await preview.press('Enter');
  await panel.locator('textarea[data-source=html]:focus').waitFor();
  assert.equal(await block.locator('textarea').count(), 0);
  assert.equal(await toolbar.isVisible(), false);
  const htmlText = await markup.inputValue();
  const cssText = await css.inputValue();
  const selection = field => field.evaluate(node => [
    node.selectionStart, node.selectionEnd, node === document.activeElement
  ]);
  assert.deepEqual(await selection(markup), [0, 0, true]);
  await markup.press('Tab');
  assert.equal(await markup.inputValue(), '  ' + htmlText);
  await markup.press('Shift+Tab');
  assert.equal(await markup.inputValue(), htmlText);
  await markup.press('End');
  const end = htmlText.indexOf('\n');
  assert.deepEqual(await selection(markup), [end, end, true]);
  await markup.press('Home');
  assert.deepEqual(await selection(markup), [0, 0, true]);
  const wrapped = '<button>' + 'Long label '.repeat(24) + '</button>';
  await markup.fill(wrapped);
  await markup.press('Control+Home');
  await markup.press('ArrowDown');
  const [offset, , inside] = await selection(markup);
  assert(inside && offset > 0 && offset < wrapped.length);
  await markup.fill(htmlText.replace('Reserve seats', 'Take a seat'));
  await sample.getByText('Take a seat').waitFor();
  await markup.press('Control+End');
  const last = (await markup.inputValue()).length;
  assert.deepEqual(await selection(markup), [last, last, true]);
  const uses = panel.getByRole('group', { name: 'Uses', exact: true });
  const readers = panel.getByRole('group', { name: 'CSS Used by' });
  const summary = uses.locator('summary');
  const focused = target => target.and(page.locator(':focus')).waitFor();
  const arrow = async (key, target) => {
    await page.keyboard.press(key);
    await focused(target);
  };
  await markup.press('ArrowLeft');
  await arrow('ArrowDown', summary);
  assert.match(await summary.innerText(), /Uses \(5\)/);
  await summary.press('Enter');
  const links = uses.getByRole('button');
  for (const link of await links.all()) {
    await arrow('ArrowDown', link);
  }
  await arrow('ArrowDown', button('Fold CSS editor'));
  await arrow('ArrowDown', button('Full CSS editor'));
  await arrow('ArrowDown', css);
  assert.deepEqual(await selection(css), [0, 0, true]);
  const focusRing = () => css.evaluate(field => {
    const pane = field.parentElement;
    const section = pane.closest('section');
    const targets = [section, pane, ...section.querySelectorAll('.solid-cobalt-source-heading button')];
    return targets.filter(node => getComputedStyle(node).outlineStyle !== 'none')
      .map(node => node === pane ? 'source' : node.ariaLabel);
  });
  assert.deepEqual(await focusRing(), ['source']);
  await css.press('ArrowRight');
  await arrow('ArrowUp', button('Full CSS editor'));
  assert.deepEqual(await focusRing(), ['Full CSS editor']);
  await arrow('ArrowUp', button('Fold CSS editor'));
  assert.deepEqual(await focusRing(), ['Fold CSS editor']);
  for (const link of (await links.all()).reverse()) {
    await arrow('ArrowUp', link);
  }
  await arrow('ArrowUp', summary);
  await summary.press('Space');
  await arrow('ArrowUp', markup);
  assert.deepEqual(await selection(markup), [last, last, true]);
  await arrow('ArrowRight', summary);
  await arrow('ArrowRight', button('Fold CSS editor'));
  await arrow('ArrowRight', button('Full CSS editor'));
  await arrow('ArrowRight', css);
  await css.press('Control+End');
  await arrow('ArrowRight', readers.locator('summary'));
  await arrow('ArrowLeft', css);
  await css.press('Control+Home');
  await arrow('ArrowLeft', button('Full CSS editor'));
  await arrow('ArrowLeft', button('Fold CSS editor'));
  await arrow('ArrowLeft', summary);
  await arrow('ArrowLeft', markup);
  assert.deepEqual(await selection(markup), [last, last, true]);
  await css.focus();
  await css.fill(cssText.replace('4px', '18px'));
  await radius('18px');
  await css.press('Control+z');
  await panel.locator('textarea[data-source=css]:focus').waitFor();
  await radius('4px');
  await css.evaluate(field => {
    field.setSelectionRange(42, 51, 'backward');
    field.parentElement.scrollTop = 90;
  });
  const mounted = await css.elementHandle();
  await css.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  assert(await mounted.evaluate(field => field.isConnected));
  await preview.press('Enter');
  await panel.locator('textarea[data-source=css]:focus').waitFor();
  assert(await css.evaluate((field, original) => field === original, mounted));
  assert.deepEqual(await selection(css), [42, 51, true]);
  assert.equal(await css.evaluate(field => field.parentElement.scrollTop), 90);
  await css.press('Escape');
  await block.locator('.solid-cobalt-select-component:focus').waitFor();
  await panel.waitFor({ state: 'hidden' });
  await sample.getByText('Take a seat').waitFor();
  await button('Select Primary button').press('Enter');
  await panel.locator('textarea[data-source=html]:focus').waitFor();
  assert.deepEqual(await selection(markup), [0, 0, true]);
  await markup.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await preview.press('Enter');
  await panel.locator('textarea[data-source=css]:focus').waitFor();
  assert.deepEqual(await selection(css), [42, 51, true]);
  assert.equal(await css.evaluate(field => field.selectionDirection), 'backward');
  assert.equal(await css.evaluate(field => field.parentElement.scrollTop), 90);
  await markup.fill(htmlText);
  await sample.getByText('Reserve seats').waitFor();
  await markup.press('Control+End');
  await arrow('ArrowDown', summary);
  await css.focus();
  await css.evaluate(node => node.setSelectionRange(4, 10));
  const cssNode = await css.elementHandle();
  await button('Fold CSS editor').tap();
  await css.waitFor({ state: 'hidden' });
  assert(await cssNode.evaluate(field => field.isConnected));
  assert(await button('Full CSS editor').isHidden());
  await button('Open CSS editor').focus();
  await arrow('ArrowDown', readers.locator('summary'));
  await arrow('ArrowUp', button('Open CSS editor'));
  await button('Open CSS editor').press('Enter');
  await button('Full CSS editor').waitFor();
  await css.waitFor();
  await css.focus();
  assert.deepEqual(await selection(css), [4, 10, true]);
  await css.press('Control+Enter');
  await block.locator('.solid-cobalt-select-component:focus').waitFor();
  await preview.press('Control+Enter');
  await panel.locator('textarea[data-source=css]:focus').waitFor();
  assert.deepEqual(await selection(css), [4, 10, true]);
  await close();
  await preview.focus();
  await preview.press('Control+Space');
  await toolbar.getByRole('button', { name: 'Inspect' }).and(page.locator(':focus')).waitFor();
  await toolbar.getByRole('button', { name: 'Dock block toolbar' }).tap();
  const slot = page.locator('.muze-solid-notebook-block-tools[data-docked]');
  await slot.getByRole('button', { name: 'Float block toolbar' }).waitFor();
  const dock = await slot.elementHandle();
  await page.locator('.solid-cobalt-blocks .solid-cobalt-prose').first().focus();
  await slot.getByRole('button', { name: 'Text', exact: true }).waitFor();
  await toolbar.waitFor({ state: 'hidden' });
  await preview.focus();
  await toolbar.getByRole('button', { name: 'Inspect' }).waitFor();
  assert(await slot.evaluate((node, original) => node === original, dock));
  assert.equal(await slot.getByRole('button', { name: 'Text', exact: true }).count(), 0);
  await button('Float block toolbar').tap();
  await slot.waitFor({ state: 'detached' });
  await preview.focus();
  await preview.press('Control+Space');
  await toolbar.getByRole('button', { name: 'Inspect' }).press('Enter');
  await css.waitFor();
  const panes = panel.locator('.solid-cobalt-component-inspector .solid-cobalt-panes:visible');
  const status = panel.locator('.solid-cobalt-design-error');
  await button('Expand component').press('Enter');
  await button('Restore component').waitFor();
  const live = panel.frameLocator('.solid-cobalt-specimen').getByRole('button').first();
  await live.waitFor();
  assert.equal(Math.round((await panel.boundingBox()).width), width);
  const expandedHtml = await panes.first().boundingBox();
  const expandedCss = await panes.nth(1).boundingBox();
  const feedback = await status.boundingBox();
  assert(expandedHtml.height > 100 && expandedCss.height > 100);
  assert(feedback.height > 0 && feedback.y >= expandedCss.y + expandedCss.height - 1);
  assert.equal(expandedHtml.y === expandedCss.y, width >= 1000);
  const initialCss = await css.inputValue();
  await css.fill(initialCss.replace('4px', '16px'));
  await live.waitFor();
  assert.equal(await live.evaluate(node => getComputedStyle(node).borderRadius), '16px');
  await css.fill(initialCss + '\n.bad { color:');
  await status.getByText(/last valid version/).waitFor();
  assert.deepEqual(await status.boundingBox(), feedback);
  assert.deepEqual(await panes.nth(1).boundingBox(), expandedCss);
  await css.fill(initialCss);
  await live.waitFor();
  assert.equal(await status.textContent(), '');
  assert.deepEqual(await status.boundingBox(), feedback);
  await button('Full CSS editor').tap();
  await live.waitFor();
  assert.equal(await markup.isVisible(), false);
  await button('Minimize CSS editor').tap();
  await button('Restore component').tap();
  assert(await panel.getByLabel('Data source').isHidden());
  assert(await button('Insert sample table').isHidden());
  const htmlBox = await panes.first().boundingBox();
  const cssBox = await panes.nth(1).boundingBox();
  if (htmlBox.y === cssBox.y) {
    assert.equal(htmlBox.height, cssBox.height);
  }
  assert(cssBox.height <= 320);
  const beforeScroll = await panes.first().evaluate(node => node.scrollTop);
  assert(await panes.nth(1).evaluate(node => {
    node.scrollTop = 90;
    return node.scrollTop > 0;
  }));
  assert.equal(await panes.first().evaluate(node => node.scrollTop), beforeScroll);
  if (width === 390) {
    await panel.locator('.solid-cobalt-specimen').waitFor();
  }
  for (const [name, field, other] of [['CSS', css, markup], ['HTML', markup, css]]) {
    const source = await field.inputValue();
    await field.evaluate(node => node.setSelectionRange(2, 5));
    const expand = button('Full ' + name + ' editor');
    assert.equal(await expand.getAttribute('title'), 'Full ' + name + ' editor');
    assert.equal(await expand.locator('svg:visible').count(), 1);
    assert.equal(await expand.innerText(), '');
    await expand.press('Enter');
    const minimize = button('Minimize ' + name + ' editor');
    await minimize.waitFor();
    assert.equal(await minimize.getAttribute('title'), 'Minimize ' + name + ' editor');
    assert.equal(await minimize.locator('svg:visible').count(), 1);
    assert.equal(await other.isVisible(), false);
    assert.equal(await button('Rendering').isVisible(), false);
    const full = await panel.locator('.solid-cobalt-panes:visible').boundingBox();
    // The source fills the component panel between the pivots and toolbar.
    const inspector = await panel.locator('.solid-cobalt-component-inspector').boundingBox();
    const bottom = inspector.y + inspector.height;
    assert(full.height > inspector.height * 0.8);
    assert(Math.abs(full.y + full.height + feedback.height - bottom) < 3);
    await minimize.tap();
    await other.waitFor();
    await page.evaluate(() => window.solidCobaltApp.binding.whenIdle());
    assert.equal(await field.inputValue(), source);
    assert.deepEqual(await field.evaluate(node => [node.selectionStart, node.selectionEnd]),
      [2, 5]);
  }
  const sheet = await css.inputValue();
  const rounded = sheet.replace('4px', '24px');
  await css.fill(rounded);
  await radius('24px');
  await css.fill(sheet + '\na { color:');
  await page.getByText(/last valid version/).waitFor();
  await radius('24px');
  await css.fill(rounded);
  const original = await markup.inputValue();
  await markup.fill('<button>Half written');
  await page.getByText(/Close the button/).waitFor();
  assert.equal(await first.textContent(), 'Reserve seats');
  await markup.fill('<img src="https://example.invalid/a">');
  await page.getByText(/Unsupported in components/).waitFor();
  assert.equal(await first.textContent(), 'Reserve seats');
  await markup.fill(original.replace('Reserve seats', 'Choose seats'));
  await sample.getByText('Choose seats').waitFor();
  await markup.press('Control+z');
  await page.waitForFunction(() => document.querySelector('textarea[data-source=html]')
    .value.includes('Reserve seats'));
  await markup.press('Control+y');
  await sample.getByText('Choose seats').waitFor();
  for (const name of ['HTML', 'CSS', 'Rendering']) {
    assert.equal(await button(name).count(), 0);
  }
  const longSheet = rounded + '\n.button { color: red; }'.repeat(400);
  await css.fill(longSheet);
  assert.equal(await css.inputValue(), longSheet);
  await css.fill(rounded);
  await sample.getByText('Choose seats').waitFor();
  await close();
  await tool('Name');
  await submit('Variants');
  await button('Select Variants').waitFor();
  await button('Select Variants').press('Control+z');
  await button('Select component').waitFor();
  await tool('Rename', 'Primary button');
  await submit('', 'Primary button');
  await button('Select component').nth(1).waitFor();
  await tool('Inspect', 'component', 1);
  await button('Full HTML editor').tap();
  await button('Name template').tap();
  await submit('Main action');
  const heading = panel.locator('.solid-cobalt-source-heading');
  await heading.getByText('Main action', { exact: true }).waitFor();
  await button('Minimize HTML editor').tap();
  await heading.getByText('Main action', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Rename', exact: true }).tap();
  await submit('Main action', 'Main action');
  await close();
  await button('Select Main action').waitFor();
  await tool('Duplicate', 'Main action');
  await button('Select component').nth(1).waitFor();
  await tool('Remove', 'component', 1);
  await button('Select component').nth(1).waitFor({ state: 'detached' });
  await button('History').tap();
  await button('Keep revision').tap();
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  await dialog.getByRole('button', { name: 'Keep revision' }).tap();
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => !window.solidCobaltApp.runtime.busy);
  await open('film-club');
  await radius('4px');
  assert.equal(await first.textContent(), 'Book two seats · €10');
  await tool('Inspect');
  await button('Use latest kept styles').tap();
  await page.waitForFunction(() => !window.solidCobaltApp.runtime.busy);
  await radius('24px');
  if (!await panel.isVisible()) {
    await tool('Inspect');
  }
  const insert = button('Insert copy · Main action');
  await insert.waitFor();
  assert.equal(await page.getByRole('button', { name: /Insert copy/ }).count(), 1);
  await insert.tap();
  await page.frameLocator('.solid-cobalt-blocks .solid-cobalt-specimen').nth(1).getByText('Continue').waitFor();
  assert.equal(await button('Select component').count(), 2);
  await tool('Inspect');
  await close();
  await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await page.context().setOffline(true);
  await page.reload();
  await radius('24px');
  await page.frameLocator('.solid-cobalt-blocks .solid-cobalt-specimen')
    .nth(1).getByText('Continue').waitFor();
  await tool('Inspect');
  await css.waitFor();
  assert.match(await css.inputValue(), /@import/);
  await close();
  // The author can add a note to an existing page, even disconnected.
  await page.locator('.solid-cobalt-prose:visible').first().tap();
  await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
  const menu = page.locator('#solid-cobalt-insert:popover-open');
  await menu.getByRole('button', { name: 'Component', exact: true }).tap();
  await markup.waitFor();
  await button('Open CSS editor').press('Enter');
  const newSource = markup;
  await newSource.fill('<button class="ds-button">In the notebook</button>');
  await sample.getByText('In the notebook').waitFor();
  await radius('24px');
  await newSource.press('Control+z');
  await sample.getByText('Book two seats · €10').waitFor();
  await page.locator('.solid-cobalt-design .solid-cobalt-specimen').first().waitFor();
  assert.equal(await sample.getByText('In the notebook').count(), 0);
  // Check short, growing, overflowing and shortened source in both panes.
  await markup.fill('<button>A</button>');
  await css.fill('');
  const heights = () => panes.evaluateAll(nodes => nodes.map(node => node.clientHeight));
  const minimum = await heights();
  assert.equal(minimum.length, 2);
  assert(minimum.every(height => height === 44), minimum);
  await css.fill('/* css */\n'.repeat(4));
  const growing = await heights();
  assert(growing[1] > minimum[1] && growing[1] < cssBox.height);
  if (htmlBox.y === cssBox.y) {
    assert.equal(growing[0], growing[1]);
  }
  else {
    assert.equal(growing[0], minimum[0]);
  }
  await css.fill('/* css */\n'.repeat(40));
  assert.equal((await heights())[1], Math.round(cssBox.height));
  await css.fill('');
  assert.deepEqual(await heights(), minimum);
  await close();
  // Optional design names must not change the required program name.
  await page.context().setOffline(false);
  for (const kind of ['Calculation', 'Function']) {
    await page.locator('.solid-cobalt-prose:visible').first().tap();
    await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
    await menu.getByRole('button', { name: kind, exact: true }).tap();
    const variable = page.getByRole('dialog').getByLabel('Name', { exact: true });
    await variable.waitFor();
    assert.equal(await variable.evaluate(node => node.required), true);
    await variable.fill(kind === 'Function' ? 'fee' : 'amount');
    await variable.press('Enter');
    await page.getByLabel('JavaScript ' + kind.toLowerCase(), { exact: true }).waitFor();
  }
  await switchMode('Read');
  for (const kind of ['calculation', 'function']) {
    const source = page.getByLabel('JavaScript ' + kind, { exact: true });
    await source.waitFor();
    assert.equal(await source.isEditable(), false);
  }
  await button('Collapse function fee').press('Enter');
  await button('Show function fee').press('Enter');
  await page.getByLabel('JavaScript function', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(width, 'Read, Edit, CSS, examples, template copies, links and offline reload OK');
  await page.close();
}
try {
  await trial(390);
  await trial(1280);
}
finally {
  await browser.close();
}
