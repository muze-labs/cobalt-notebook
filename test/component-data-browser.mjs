import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4700/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
async function trial(width) {
  const page = await browser.newPage({
    viewport: { width, height: 850 }, hasTouch: true, colorScheme: 'dark'
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith(base.origin)) {
      errors.push(request.url());
    }
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const data = panel.getByLabel('Data source', { exact: true });
  const sample = page.frameLocator('.solid-cobalt-blocks .solid-cobalt-specimen').first();
  try {
    await page.goto(new URL('buttons.html', base).href);
    await button('Select component').press('Enter');
    const insert = button('Insert sample table');
    const generate = button('Create sample data');
    const markup = panel.getByLabel('HTML source', { exact: true });
    const css = panel.getByLabel('CSS source', { exact: true });
    await markup.and(page.locator(':focus')).waitFor();
    assert(await data.isHidden());
    assert(await insert.isHidden());
    assert(await generate.isHidden());
    await css.press('Control+End');
    await css.press('ArrowDown');
    await panel.getByRole('group', { name: 'CSS Used by' }).locator('summary')
      .and(page.locator(':focus')).waitFor();
    await page.keyboard.press('ArrowDown');
    assert(await data.isHidden());
    await markup.fill('<span data-simply-field="name"></span>');
    await generate.waitFor();
    assert(await data.isVisible());
    const foldData = button('Fold DATA editor');
    const heading = await foldData.boundingBox();
    const action = await generate.boundingBox();
    assert(action.y < heading.y + heading.height && action.x + action.width <= width);
    await foldData.press('Enter');
    await data.waitFor({ state: 'hidden' });
    await page.keyboard.press('Tab');
    await generate.and(page.locator(':focus')).waitFor();
    await generate.press('Enter');
    await data.and(page.locator(':focus')).waitFor();
    assert.deepEqual(JSON.parse(await data.inputValue()), { name: '' });
    // With focus in the source, expanded labels should have no command underline.
    for (const part of ['HTML', 'CSS', 'DATA']) {
      const label = button('Fold ' + part + ' editor');
      assert.equal(await label.evaluate(node => getComputedStyle(node).boxShadow), 'none');
    }
    await data.press('Control+z');
    await generate.waitFor();
    await button('Close inspector').tap();
    await panel.waitFor({ state: 'hidden' });
    await page.locator('.solid-cobalt-prose:visible').first().tap();
    await page.locator('li[data-active]:focus-within > .solid-cobalt-add').tap();
    const menu = page.locator('#solid-cobalt-insert:popover-open');
    await menu.getByRole('button', { name: 'Component', exact: true }).tap();
    await markup.and(page.locator(':focus')).waitFor();
    assert(await data.isHidden());
    await menu.waitFor({ state: 'hidden' });
    assert.equal(await insert.count(), 0);
    assert(await css.isHidden());
    await button('Open CSS editor').tap();
    await css.waitFor();
    await css.fill('.test {}');
    await css.fill('');
    await css.and(page.locator(':focus')).waitFor();
    for (const [editor, language] of [[markup, 'HTML'], [css, 'CSS']]) {
      assert.equal(await editor.inputValue(), '');
      assert.equal(await editor.getAttribute('placeholder'), 'Write ' + language + ' here');
      const box = await editor.boundingBox();
      assert(box.height >= 44 && box.height < 55);
    }
    await markup.fill('<p>data-simply-field</p>');
    assert(await data.isHidden());
    const map = '<ul data-simply-map="films"><template><li>' +
      '<strong data-simply-field=":key"></strong>' +
      '<span data-simply-field=":value"></span></li></template></ul>';
    await markup.fill(map);
    await data.waitFor();
    assert.equal(await data.inputValue(), '');
    assert.equal(await data.getAttribute('placeholder'), 'Write JSON here');
    assert.equal((await data.boundingBox()).height, 44);
    await button('Full DATA editor').tap();
    await generate.tap();
    await data.and(page.locator(':focus')).waitFor();
    await button('Minimize DATA editor').tap();
    assert.deepEqual(JSON.parse(await data.inputValue()), { films: { item: '' } });
    const films = JSON.stringify({ films: { today: '<b>Arrival</b>' } });
    await data.fill(films);
    await sample.getByText('today').waitFor();
    await sample.getByText('<b>Arrival</b>').waitFor();
    assert.equal(await sample.locator('b').count(), 0);
    await markup.fill('<p>Unbound</p>');
    await data.waitFor({ state: 'hidden' });
    await markup.fill(map);
    await data.waitFor();
    assert.equal(await data.inputValue(), films);
    await data.fill('{"films":[]}');
    await panel.getByText(/films needs a keyed object/).waitFor();
    await data.fill('');
    await data.and(page.locator(':focus')).waitFor();
    await css.tap();
    await css.fill('/* films.css */\n.films { color: #123456 }');
    await markup.fill(`<table class="films">
      <tbody data-simply-list="screenings">
        <template><tr>
          <td data-simply-field="film"></td>
          <td data-simply-field="time"></td>
        </tr></template>
      </tbody>
    </table>`);
    await generate.tap();
    await data.and(page.locator(':focus')).waitFor();
    await data.fill(JSON.stringify({ screenings: [
      { film: 'The General', time: '18:30' },
      { film: 'City Lights', time: '20:15' }
    ] }));
    await sample.getByText('City Lights').waitFor();
    assert.equal(await sample.locator('tbody tr').count(), 2);
    assert.equal(await sample.locator('.films').evaluate(node =>
      getComputedStyle(node).color), 'rgb(18, 52, 86)');
    await css.press('Control+End');
    await css.press('ArrowDown');
    await panel.getByRole('group', { name: 'CSS Used by' }).locator('summary')
      .and(page.locator(':focus')).waitFor();
    await page.keyboard.press('ArrowDown');
    await button('Fold DATA editor').and(page.locator(':focus')).waitFor();
    await page.keyboard.press('ArrowDown');
    await button('Full DATA editor').and(page.locator(':focus')).waitFor();
    await page.keyboard.press('ArrowDown');
    await data.and(page.locator(':focus')).waitFor();
    await data.fill('');
    await data.and(page.locator(':focus')).waitFor();
    await generate.press('Enter');
    await data.and(page.locator(':focus')).waitFor();
    assert.deepEqual(JSON.parse(await data.inputValue()), {
      screenings: [{ film: '', time: '' }]
    });
    await data.press('Control+z');
    await generate.waitFor();
    assert.equal(await data.inputValue(), '');
    await generate.tap();
    await generate.waitFor({ state: 'hidden' });
    const issue = panel.locator('[role=status]');
    await data.fill('{"screenings":[{"film":"A","time":"8"},{"film":"B"}]}');
    await issue.getByText(/Missing screenings\[1\]\.time/).waitFor();
    await data.fill('{"screenings":{}}');
    await issue.getByText(/screenings needs an array/).waitFor();
    assert.equal(await generate.isVisible(), false);
    const rows = [
      { film: 'Hello, world', time: '18:00' },
      { film: '<b>Arrival</b>', time: '20:00' }
    ];
    await data.fill(JSON.stringify({ screenings: rows }));
    await sample.getByText('<b>Arrival</b>').waitFor();
    assert.equal(await sample.locator('b').count(), 0);
    await data.fill('{"screenings":');
    await panel.getByText(/last valid version/).waitFor();
    await sample.getByText('Hello, world').waitFor();
    const model = {
      programme: { title: 'Weekend' }, tags: ['Free', 'Local'],
      venues: [{ rooms: [{ name: 'Annex' }] }],
      screenings: [{ film: 'Moon', time: '22:00' }], count: 0, available: false
    };
    await data.fill(JSON.stringify(model));
    await sample.getByText('Moon').waitFor();
    await markup.fill(`<strong data-simply-field="programme.title"></strong>
      <span data-simply-field="count"></span>
      <span data-simply-field="available"></span>
      <ul data-simply-list="tags">
        <template><li data-simply-field=":value"></li></template>
      </ul>
      <div data-simply-list="venues"><template>
        <ul data-simply-list="rooms"><template>
          <li data-simply-field="name"></li>
        </template></ul>
      </template></div>` + await markup.inputValue());
    await sample.getByText('Weekend').waitFor();
    await sample.getByText('Local').waitFor();
    await sample.getByText('Annex').waitFor();
    assert.deepEqual(await sample.locator('span').allTextContents(), ['0', 'false']);
    const original = await markup.inputValue();
    await markup.fill(original + '<span data-simply-field="programme"></span>');
    await issue.getByText(/Conflicting HTML bindings for programme/).waitFor();
    assert.deepEqual(JSON.parse(await data.inputValue()), model);
    await markup.fill(original);
    await data.fill('');
    await generate.tap();
    await generate.waitFor({ state: 'hidden' });
    assert.deepEqual(JSON.parse(await data.inputValue()), {
      programme: { title: '' }, count: '', available: '', tags: [''],
      venues: [{ rooms: [{ name: '' }] }], screenings: [{ film: '', time: '' }]
    });
    await data.fill(JSON.stringify(model));
    await sample.getByText('Moon').waitFor();
    await data.fill(JSON.stringify({ ...model, count: { bad: '<b>HTML</b>' } }));
    await panel.getByText(/single value/).waitFor();
    await sample.getByText('Moon').waitFor();
    await data.fill(JSON.stringify(model));
    await panel.getByText(/single value/).waitFor({ state: 'hidden' });
    await data.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await page.locator('.solid-cobalt-select-component:focus').waitFor();
    await page.keyboard.press('Enter');
    await data.and(page.locator(':focus')).waitFor();
    assert(await css.isVisible());
    await page.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
    await page.context().setOffline(true);
    await page.reload();
    await sample.getByText('Moon').waitFor();
    assert.deepEqual(errors, []);
    console.log(width, 'Authored CSS, data editing, escaped text and offline reload passed');
  }
  catch (error) {
    console.error(errors, await panel.locator('[role=status]').allTextContents());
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
