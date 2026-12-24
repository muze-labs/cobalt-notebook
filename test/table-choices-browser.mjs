import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4701/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: 840 }, colorScheme: 'dark', hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', error => { console.log(error.message); errors.push(error.message); });
    const button = name => page.getByRole('button', { name, exact: true });
    const grid = name => page.getByRole('region', { name, exact: true });
    const cell = (table, key, index) => grid(table)
      .getByLabel(key + ' · row ' + index, { exact: true });
    const type = cell('Component', 'Type', 3);
    const list = page.getByRole('listbox', { name: 'Cell suggestions' });
    const option = name => list.getByRole('option', { name, exact: true });
    const dialog = page.getByRole('dialog');
    const pick = label => dialog.getByRole('button', { name: label, exact: true });
    async function edit(field, text) {
      await field.tap();
      await field.fill(text);
    }
    await page.goto(new URL('styleguide.html', base).href);
    // Exercise the same definitions placed back on the page.
    await button('Select guide.css').waitFor();
    for (const name of ['Component', 'Types']) {
      await button('Inspect').press('Enter');
      await page.getByRole('tab', { name: /Values/ }).click();
      await page.getByRole('button', { name: new RegExp('^' + name + '\\b') }).click();
      await button('More inspector actions').click();
      await button('Put back in notebook').click();
      await page.getByRole('region', { name, exact: true }).waitFor();
    }
    await type.and(page.locator('[contenteditable]')).waitFor();
    assert.equal(await grid('Component').getByText('Types.Name').count(), 0);
    const caption = grid('Types').getByLabel('Table caption');
    await edit(caption, 'Available types');
    assert.match(await type.getAttribute('aria-description'), /Types\.Name/);
    await cell('Types', 'Name', 0).tap();
    await grid('Types').getByRole('button', { name: 'Open table tools' }).tap();
    await button('Name table').press('Enter');
    await dialog.getByLabel('Name', { exact: true }).fill('Types2');
    await button('Use name').press('Enter');
    await grid('Types2').waitFor();
    assert.match(await type.getAttribute('aria-description'), /Types2\.Name/);
    await edit(type, 'Txet');
    await option('Add “Txet” to Types2').waitFor();
    assert.equal(await type.getAttribute('aria-invalid'), null);
    await option('Text').waitFor();
    await type.press('Escape');
    await list.waitFor({ state: 'hidden' });
    assert.equal(await type.textContent(), 'Txet');
    await type.fill('te');
    await option('Text').waitFor();
    assert.equal(await option('HTML').count(), 0);
    await type.press('ArrowDown');
    await page.keyboard.press('Enter');
    await type.filter({ hasText: 'Text' }).waitFor();
    assert.equal(await cell('Types2', 'Name', 4).count(), 0);
    await edit(type, 'Instructions');
    await option('Add “Instructions” to Types2').tap();
    const editor = cell('Types2', 'Editor', 4);
    await editor.and(page.locator(':focus')).waitFor();
    assert.equal(await cell('Types2', 'Name', 4).textContent(), 'Instructions');
    await type.filter({ hasText: 'Instructions' }).waitFor();
    assert.equal(await type.textContent(), 'Instructions');
    await editor.press('Control+z');
    await editor.waitFor({ state: 'detached' });

    await type.filter({ hasText: 'Instructions' }).waitFor();
    assert.equal(await type.textContent(), 'Instructions');
    await type.press('Control+y');
    await editor.and(page.locator('[contenteditable]')).waitFor();
    await editor.tap();
    assert.equal(await editor.getAttribute('spellcheck'), 'false');
    for (const name of ['HTML', 'CSS', 'JSON', 'Text']) {
      await option(name).waitFor();
    }
    await editor.pressSequentially('te');
    await option('Text').waitFor();
    assert.equal(await list.getByRole('option').count(), 1);
    await editor.fill('Txet');
    await option('HTML').waitFor();
    assert.equal(await list.getByRole('option').count(), 4);
    const invalid = editor.and(page.locator('[aria-invalid=true]'));
    await invalid.waitFor();
    await editor.press('Escape');
    await cell('Types2', 'Name', 4).focus();
    assert.match(await editor.getAttribute('aria-description'), /Unknown editor “Txet”/);
    assert.equal(await editor.evaluate(field =>
      getComputedStyle(field).textDecorationStyle), 'wavy');
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    assert.match(await type.getAttribute('aria-description'), /Types2\.Name/);
    await invalid.filter({ hasText: 'Txet' }).waitFor();
    assert.match(await editor.getAttribute('title'), /Unknown editor “Txet”/);
    await editor.tap();
    assert.equal(await editor.getAttribute('spellcheck'), 'false');
    await editor.press('Alt+ArrowDown');
    await option('Text').tap();
    await editor.filter({ hasText: 'Text' }).waitFor();
    assert.equal(await editor.getAttribute('aria-invalid'), null);
    assert.equal(await editor.getAttribute('title'), null);
    await button('Select guide.css').press('Enter');
    await page.getByLabel('HTML source', { exact: true }).waitFor();
    if (width > 800) {
      const field = cell('Types2', 'Editor', 0);
      const html = page.getByLabel('HTML source', { exact: true });
      const original = await html.inputValue();
      const warning = page.locator('.solid-cobalt-component-inspector')
        .getByRole('status').filter({ hasText: 'Could not find editor “HTM”' });
      await edit(field, 'HTM');
      await warning.waitFor();
      assert.match(await field.getAttribute('title'), /Unknown editor “HTM”/);
      assert.match(await field.getAttribute('aria-description'), /Unknown editor “HTM”/);
      await html.waitFor({ state: 'hidden' });
      await field.fill('HTML');
      await warning.waitFor({ state: 'hidden' });
      await html.waitFor();
      assert.equal(await html.inputValue(), original);
    }
    const note = page.getByLabel('Documentation', { exact: true });
    await page.locator('summary').filter({ hasText: 'Documentation' }).tap();
    await note.fill('Keep this');
    await page.waitForFunction(() => window.solidCobaltApp.runtime.items[1].value
      .fields?.some(field => field.text === 'Keep this'));
    await page.getByLabel('HTML source', { exact: true }).press('Escape');
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await type.tap();
    await type.press('Alt+ArrowDown');
    await option('Instructions').waitFor();
    await page.keyboard.press('Escape');
    await list.waitFor({ state: 'hidden' });
    await button('Select guide.css').press('Enter');
    await page.getByLabel('HTML source', { exact: true }).waitFor();
    assert.equal(await note.inputValue(), 'Keep this');
    await page.getByLabel('HTML source', { exact: true }).press('Escape');
    console.log(width, 'choose, add a type, assign editor and reopen offline');
    async function sources(linked) {
      await type.tap();
      await grid('Component').getByRole('button', { name: 'Open table tools' }).tap();
      const tools = page.locator('.muze-solid-notebook-block-tools');
      const toggle = tools.getByRole('button', { name: linked ? 'Types2.Name' : 'Type', exact: true });
      await toggle.tap();
      const choices = tools.getByRole('button', { name: 'Choices', exact: true });
      assert.equal(await choices.getAttribute('aria-pressed'), String(linked));
      const text = tools.getByRole('group', { name: 'Column type' })
        .getByRole('button', { name: 'Text', exact: true });
      assert.equal(await text.getAttribute('aria-pressed'), String(!linked));
      await choices.tap();
    }
    await sources(true);
    await pick('Free text').press('Enter');
    const linked = type.and(page.locator('[aria-autocomplete=list]'));
    await linked.waitFor({ state: 'hidden' });
    await type.filter({ hasText: 'Instructions' }).waitFor();
    await type.press('Control+z');
    await linked.waitFor();
    await type.press('Control+y');
    await linked.waitFor({ state: 'hidden' });
    await type.filter({ hasText: 'Instructions' }).waitFor();
    await sources(false);
    await pick('Types2.Name').press('Enter');
    await linked.waitFor();
    assert.deepEqual(errors, []);
    console.log(width, 'source selection leaves text intact');
    await context.close();
  }
}
finally {
  await browser.close();
}
