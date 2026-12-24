import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4748/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
async function trial(width) {
  const page = await browser.newPage({
    viewport: { width, height: 850 }, colorScheme: 'dark', hasTouch: true
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const stations = panel.locator('.solid-cobalt-component-inspector .solid-cobalt-station');
  const active = stations.and(panel.locator('[data-current]'));
  const html = active.getByLabel('HTML source', { exact: true });
  const css = active.getByLabel('CSS source', { exact: true });
  const group = name => active.getByRole('group', { name, exact: true });
  const link = (name, label) => group(name).getByRole('button', { name: label });
  async function selected(field, expected) {
    await field.and(page.locator(':focus')).waitFor();
    assert.equal(await field.evaluate(node =>
      node.value.slice(node.selectionStart, node.selectionEnd)), expected);
  }
  try {
    await page.goto(new URL('buttons.html', base).href);
    await page.getByRole('button', { name: 'Select Primary button' }).press('Enter');
    await html.and(page.locator(':focus')).waitFor();
    const uses = group('Uses').locator('summary');
    assert.equal(await uses.innerText(), 'Uses (2)');
    const initial = await html.inputValue();
    await html.fill(initial.replace('ds-button-primary', 'ds-button-primary extra'));
    await uses.getByText('(3)').waitFor();
    await html.fill(initial);
    await uses.getByText('(2)').waitFor();
    await uses.tap();
    assert.equal(await uses.innerText(), 'Uses');
    const original = await html.elementHandle();
    await active.getByRole('button', { name: 'Show context' }).tap();
    await stations.nth(1).locator('[data-action=fold][aria-expanded=false]').waitFor();
    assert(await stations.last().getByLabel('CSS source').isHidden());
    assert(await active.getByRole('button', { name: 'Show context' }).isHidden());
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.equal(await stations.count(), 2);
    await link('Uses', /\.ds-button-primary Buttons/).tap();
    await selected(css, '.ds-button-primary');
    assert.equal(await stations.count(), 2);
    assert(await original.evaluate(field => field.isConnected));
    await stations.first().locator('[data-joint=start]').waitFor();
    await stations.last().locator('[data-joint=end]').waitFor();
    // Step across the branch boundary and return without selecting a link.
    const parent = stations.first();
    const child = stations.last();
    const childHead = child.locator('[data-action=fold]');
    await childHead.press('ArrowUp');
    await parent.locator(':focus').waitFor();
    await page.keyboard.press('ArrowDown');
    await childHead.and(page.locator(':focus')).waitFor();
    for (const action of ['button:not([data-action])', '[data-action=start]']) {
      await page.keyboard.press('ArrowDown');
      await child.locator('.solid-cobalt-path-head ' + action + ':focus').waitFor();
    }
    await page.keyboard.press('ArrowDown');
    await child.locator(':focus').waitFor();
    await child.and(panel.locator('[data-current]')).waitFor();
    assert.equal(await group('CSS Uses').isVisible(), false);
    const readers = group('CSS Used by');
    const count = await readers.locator('button').count();
    assert(count > 5);
    const summary = readers.locator('summary');
    assert.equal(await summary.innerText(), 'Used by (' + count + ')');
    await summary.press('Enter');
    await readers.getByRole('button').first().waitFor();
    const metrics = await readers.evaluate(group => {
      const row = group.querySelector('button').getBoundingClientRect();
      return { overflow: group.parentElement.scrollHeight - group.parentElement.clientHeight,
        height: row.height };
    });
    assert.equal(metrics.overflow, 0);
    assert(metrics.height >= 32 && metrics.height < 44, JSON.stringify(metrics));
    await group('Uses').locator('summary').tap();
    await active.getByRole('button', { name: 'Fold CSS editor' }).tap();
    await css.waitFor({ state: 'hidden' });
    const missing = link('Uses', /\.ds-button-default Missing/);
    const here = link('Uses', /\.ds-button-default Here/);
    const before = await css.inputValue();
    if (width < 500) {
      await missing.tap();
    }
    else {
      await missing.press('Enter');
    }
    await here.waitFor();
    await css.and(page.locator(':focus')).waitFor();
    const opening = before + '\n\n.ds-button-default {\n  ';
    assert.equal(await css.inputValue(), opening + '\n}');
    assert.equal(await css.evaluate(field => field.selectionStart), opening.length);
    assert.equal(await stations.count(), 2);
    await here.press('Enter');
    await selected(css, '.ds-button-default');
    assert.equal(await css.inputValue(), opening + '\n}');
    await css.press('Control+z');
    await missing.waitFor();
    assert.equal(await css.inputValue(), before);
    await link('CSS Used by', /\.ds-button Primary button/).tap();
    await selected(html, 'ds-button');
    assert.equal(await stations.count(), 2);
    await active.getByRole('button', { name: 'Open CSS editor' }).press('Enter');
    await css.fill('.extra { color: var(--new) }');
    await group('CSS Uses').locator('summary').tap();
    await link('CSS Uses', /--new Missing/).waitFor();
    await css.fill(':root { --new: red } .extra { color: var(--new) }');
    await group('CSS Uses').waitFor({ state: 'hidden' });
    await css.fill('.extra { border-radius: var(--ds-button-radius) }');
    await link('CSS Uses', /--ds-button-radius Buttons/).press('Enter');
    await selected(css, '--ds-button-radius');
    const long = '/* ' + 'extra wrapped text '.repeat(20) + ' */\n';
    await css.fill(long.repeat(12) + '.ds-button { color: red }\n.ds-button-primary { color: blue }\n' + long.repeat(12));
    await css.press('Control+Home');
    await link('Uses', /\.ds-button Here/).tap();
    await selected(css, '.ds-button');
    const token = active.locator('pre:has(+ textarea[data-source=css])')
      .getByText('ds-button', { exact: true }).first();
    await token.waitFor();
    const bounds = await token.boundingBox();
    const pane = await css.locator('..').boundingBox();
    assert(bounds.y >= Math.max(0, pane.y));
    assert(bounds.y + bounds.height <= Math.min(850, pane.y + pane.height));
    await stations.first().locator('[data-action=fold]').press('Enter');
    await stations.last().locator('[data-action=fold]').waitFor();
    assert.equal(await stations.count(), 1);
    await stations.first().locator('[data-action=fold]').press('Enter');
    await stations.nth(1).locator('textarea[data-source=css]').waitFor();
    await stations.nth(1).locator('[data-action=start]').press('Enter');
    await stations.first().locator('.solid-cobalt-path-head').waitFor({ state: 'detached' });
    assert.equal(await stations.count(), 1);
    await group('CSS Used by').locator('summary').tap();
    await link('CSS Used by', /\.ds-button-primary Primary button/).tap();
    await selected(html, 'ds-button-primary');
    assert.equal(await stations.count(), 2);
    await stations.first().locator('[data-joint=start]').waitFor();
    assert.match(await stations.last().getByLabel('CSS source').inputValue(), /extra wrapped/);
    const lastHtml = stations.last().getByLabel('HTML source');
    await lastHtml.fill('<span data-simply-field="title"></span>');
    await stations.last().getByRole('button', { name: 'Create sample data' }).tap();
    await stations.last().getByLabel('Data source').fill('{"title":"Test"}');
    await stations.first().getByLabel('HTML source').focus();
    assert(await stations.first().getByLabel('Data source').isHidden());
    assert.equal(await stations.last().getByLabel('Data source').inputValue(), '{"title":"Test"}');
    await page.goto(new URL('film-club.html', base).href);
    await page.getByRole('button', { name: 'Select component', exact: true }).press('Enter');
    await html.and(page.locator(':focus')).waitFor();
    await group('Uses').locator('summary').tap();
    await link('Uses', /\.ds-button Linked/).tap();
    const pinned = stations.nth(1).locator('.solid-cobalt-example');
    await pinned.waitFor();
    assert.match(await pinned.textContent(), /--ds-button-radius/);
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.deepEqual(errors, []);
    console.log(width, 'Class, variable, reverse link, repair and pinned source passed');
  }
  catch (error) {
    console.error(errors, await panel.locator('.solid-cobalt-relations').allInnerTexts());
    throw error;
  }
  finally {
    await page.close();
  }
}
try {
  await trial(390);
  await trial(1280);
}
finally {
  await browser.close();
}
