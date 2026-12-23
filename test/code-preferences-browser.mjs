import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4748/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });

async function trial(width, colorScheme) {
  const context = await browser.newContext({
    viewport: { width, height: 850 }, hasTouch: true, colorScheme
  });
  const errors = [];
  context.on('weberror', event => errors.push(event.error().message));
  context.setDefaultTimeout(6000);
  const book = await context.newPage();
  const preferences = await context.newPage();
  const select = book.getByRole('button', { name: 'Select component', exact: true });
  const wrap = book.getByRole('button', { name: 'Wrap code lines' });
  await book.goto(new URL('buttons.html', base).href);
  await select.press('Enter');
  const css = book.getByLabel('CSS source', { exact: true });
  await css.waitFor();
  const sheet = `@layer reset, theme.buttons;
@layer theme.buttons {
  button { --ink: #124cb2; color: var(--ink); }
}`;
  await css.fill(sheet);
  const inspector = book.locator('.solid-cobalt-component-inspector');
  const layer = inspector.getByText('theme.buttons', { exact: true }).first();
  await layer.waitFor();
  assert.equal(await layer.evaluate(el => el.parentElement.dataset.token), 'tok-layer');
  assert.equal(await inspector.locator('[data-token=tok-variableName]').count(), 2);
  assert.equal(await inspector.getByRole('status').textContent(), '');
  assert.equal(await inspector.locator('pre:has(+ textarea[data-source=css])').textContent(), sheet);
  await css.fill('@layer theme..buttons { button { color:red } }');
  await inspector.getByText(/Check the CSS syntax/).waitFor();
  await css.fill(sheet);
  const color = () => layer.evaluate(el => getComputedStyle(el).color);
  const initial = await color();
  await preferences.goto(new URL('preferences/', base).href);
  await preferences.locator('#swb-preferences-applications-tab').tap();
  await preferences.locator('[data-swb-app-id=notebook]').tap();
  const palette = preferences.getByLabel('Syntax colours');
  const lines = preferences.getByLabel('Long lines');
  await palette.selectOption('ocean');
  await preferences.locator('.solid-cobalt-settings [data-palette=ocean]').waitFor();
  await book.locator('.solid-cobalt[data-palette=ocean]').waitFor();
  assert.notEqual(await color(), initial);
  await lines.selectOption('false');
  await book.locator('.solid-cobalt[data-wrap=false]').waitFor();
  assert.equal(await wrap.getAttribute('aria-pressed'), 'false');
  await css.fill(sheet + '\n/* ' + 'long code '.repeat(30) + '*/');
  await css.evaluate(field => { field.scrollLeft = 120; });
  await book.waitForFunction(() => {
    const field = document.querySelector('.solid-cobalt-component-inspector textarea[data-source=css]');
    return field.scrollLeft > 0 && field.previousElementSibling.scrollLeft === field.scrollLeft;
  });
  await css.press('Escape');
  await select.tap();
  await book.getByRole('group', { name: 'Component tools' })
    .getByRole('button', { name: 'Inspect', exact: true }).tap();
  await css.waitFor();
  assert.equal(await css.evaluate(field => field.scrollLeft), 120);
  assert.equal(await wrap.getAttribute('aria-pressed'), 'false');
  await wrap.press('Enter');
  await preferences.locator('.solid-cobalt-settings [data-wrap=true]').waitFor();
  assert.equal(await lines.inputValue(), 'true');
  await book.reload();
  await book.locator('.solid-cobalt[data-palette=ocean][data-wrap=true]').waitFor();
  await select.waitFor();
  assert.deepEqual(errors, []);
  console.log(width, colorScheme, 'layers, properties, live preferences and reload OK');
  await context.close();
}

try {
  await trial(390, 'light');
  await trial(1280, 'dark');
}
finally {
  await browser.close();
}
