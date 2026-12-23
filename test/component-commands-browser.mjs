import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4748/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
async function trial(width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const html = panel.getByLabel('HTML source', { exact: true });
  const select = page.getByRole('button', { name: 'Select component', exact: true });
  const uses = panel.getByRole('group', { name: 'Uses', exact: true });
  const trail = panel.locator('.solid-cobalt-component-inspector .solid-cobalt-station');
  const code = panel.getByRole('textbox', { name: 'Code for x' });
  try {
    await page.goto(new URL('buttons.html', base).href);
    await select.press('Enter');
    await html.and(page.locator(':focus')).waitFor();
    const text = '<button data-simply-command="x">Reserve</button>';
    await html.fill(text + text);
    await uses.locator('summary').tap();
    await uses.getByText('Missing').tap();
    await code.and(page.locator(':focus')).waitFor();
    assert.equal(await code.inputValue(), 'function(element, value, event) {\n  \n}');
    await panel.getByText('Command', { exact: true }).waitFor();
    const update = 'function(element, value, event) {\n  return $.x(value);\n}';
    await code.fill(update);
    await panel.getByRole('group', { name: 'Used by' }).locator('summary').tap();
    await panel.getByRole('group', { name: 'Used by' }).getByText(/Component in block/).tap();
    await uses.locator('summary').tap();
    await uses.getByText('Command', { exact: true }).waitFor();
    assert.equal(await html.inputValue(), text + text);
    await panel.getByRole('button', { name: 'Show context' }).tap();
    await trail.nth(1).locator('[data-action=fold][aria-expanded=false]').waitFor();
    assert(await trail.last().locator('.solid-cobalt-example').isHidden());
    await trail.last().locator('[data-action=fold]').press('Enter');
    await trail.nth(1).locator('.solid-cobalt-example').waitFor();
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.equal(await trail.count(), 2);
    assert.equal(await html.inputValue(), text + text);
    assert.equal(await trail.last().locator('.solid-cobalt-example').textContent(), update);
    await trail.last().locator('[data-joint=end]').waitFor();
    assert(await panel.getByRole('button', { name: 'Show context' }).isHidden());
    assert.equal(await trail.count(), 2);
    await trail.last().locator('[data-action=start]').press('Enter');
    await code.and(page.locator(':focus')).waitFor();
    assert(await panel.getByRole('button', { name: 'Show context' }).isHidden());
    assert.equal(await panel.locator('.solid-cobalt-path-head').count(), 1);
    assert.equal(await code.inputValue(), update);
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.context().setOffline(true);
    await page.reload();
    await select.press('Enter');
    await html.and(page.locator(':focus')).waitFor();
    await uses.locator('summary').tap();
    await uses.getByRole('button', { name: 'x Command' }).press('Enter');
    await code.and(page.locator(':focus')).waitFor();
    assert.equal(await code.inputValue(), update);
    assert.deepEqual(errors, []);
    console.log(width, 'Missing command, return link, edit and offline reload passed');
  }
  catch (error) {
    console.error(errors, (await panel.allInnerTexts()).join('').slice(0,400));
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
