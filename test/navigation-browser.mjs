import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/navigation.html', import.meta.url).href;
const errors = [];
const requests = [];

async function study(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
  page.setDefaultTimeout(3000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('request', request => requests.push(request.url()));
  await page.context().setOffline(true);
  await page.goto(url);
  await ready(page);
  return page;
}

async function ready(page) {
  await page.locator('#cn-opening[contenteditable=true]').waitFor();
  await page.getByLabel('Count, row 1').waitFor();
  assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth));
}

async function capture(page, name) {
  if (process.env.SHOTS) {
    await page.screenshot({path: process.env.SHOTS + '/' + name + '.png'});
  }
}

async function focusName(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    return element.getAttribute('aria-label') || element.tagName;
  });
}

async function move(page, key, destination) {
  await page.keyboard.press(key);
  assert.equal(await focusName(page), destination, key + ' to ' + destination);
}

async function caret(page) {
  return page.evaluate(() => {
    const range = getSelection().getRangeAt(0);
    const start = range.cloneRange();
    start.setStart(document.activeElement, 0);
    return { offset: start.toString().length, x: range.getBoundingClientRect().x };
  });
}

async function atEdge(page, label, edge) {
  const text = page.getByLabel(label, { exact: true });
  await text.focus();
  await text.press('Control+' + edge);
}

async function phone() {
  const page = await study(320, 720, true);
  const count = page.getByLabel('Count, row 1');
  await count.tap();
  assert.ok(await count.isEditable());
  await page.keyboard.press('End');
  await page.keyboard.type('8');
  assert.equal(await count.inputValue(), '28');
  console.log('Offline file open through phone edit (ms)',
    Math.round(await page.evaluate(() => performance.now())));
  await move(page, 'Escape', 'Count, row 1');
  assert.equal(await count.inputValue(), '2');
  await move(page, 'ArrowDown', 'Count, row 2');
  await page.keyboard.type('39');
  const second = page.getByLabel('Count, row 2');
  assert.equal(await second.inputValue(), '39');
  await move(page, 'ArrowLeft', 'Count, row 2');
  assert.equal(await second.evaluate(t => t.selectionStart), 1);
  await move(page, 'Shift+ArrowLeft', 'Count, row 2');
  assert.deepEqual(await second.evaluate(t =>
    [t.selectionStart, t.selectionEnd]), [0, 1]);
  await move(page, 'Enter', 'Count, row 2');
  assert.ok(!await second.isEditable());
  await move(page, 'ArrowRight', 'Location, row 2');
  await capture(page, 'table-focus');
  await move(page, 'F2', 'Location, row 2');
  const place = page.getByLabel('Location, row 2');
  await place.fill('Long grass near the reeds by the footbridge and the old pier');
  assert.ok((await place.boundingBox()).height > 75);
  await move(page, 'Enter', 'Location, row 2');
  await move(page, 'ArrowDown', 'Location, row 3');
  await move(page, 'ArrowDown', 'Closing paragraph');
  await move(page, 'Shift+Tab', 'Location, row 3');
  await move(page, 'Tab', 'Closing paragraph');
  await page.getByLabel('Location, row 3').tap();
  await page.keyboard.insertText('Reeds & <water>');
  await page.reload();
  await ready(page);
  assert.equal(await page.getByLabel('Location, row 3').inputValue(), 'Reeds & <water>');
  assert.equal(await second.inputValue(), '39');
  await page.getByRole('button', { name: 'Guide' }).tap();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await page.getByRole('button', { name: 'Reset' }).tap();
  await page.getByRole('button', { name: 'Cancel' }).tap();
  assert.equal(await second.inputValue(), '39');
  await page.getByRole('button', { name: 'Reset' }).tap();
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Reset everything' }).tap()
  ]);
  await ready(page);
  assert.equal(await second.inputValue(), '17');
  console.log('Touch, wrapped rows, edit mode, Escape, Tab, offline reload and reset OK');
  for (const column of ['Species', 'Count', 'Location']) {
    await roundTrip(page, column);
  }
  console.log('Three narrow round trips OK');
  await page.close();
}

// Start at the caption's first character, the stuck position in the old demo.
async function boundary(page) {
  await atEdge(page, 'Image caption', 'Home');
  assert.equal((await caret(page)).offset, 0);
  await move(page, 'ArrowUp', 'IMG');
  await move(page, 'ArrowDown', 'Image caption');
  assert.equal((await caret(page)).offset, 0);
  await move(page, 'ArrowDown', 'Species, row 1');
  await move(page, 'ArrowUp', 'Image caption');
  await move(page, 'ArrowLeft', 'IMG');
  await move(page, 'ArrowLeft', 'Code note');
  await move(page, 'ArrowRight', 'IMG');
  await move(page, 'ArrowRight', 'Image caption');
  await atEdge(page, 'Image caption', 'End');
  await move(page, 'ArrowRight', 'Species, row 1');
  await move(page, 'ArrowLeft', 'Image caption');
  await atEdge(page, 'Closing paragraph', 'Home');
  await move(page, 'ArrowLeft', 'Location, row 3');
  await move(page, 'ArrowRight', 'Closing paragraph');
  await atEdge(page, 'Opening paragraph', 'End');
  await move(page, 'ArrowRight', 'Code note');
  await move(page, 'ArrowLeft', 'Opening paragraph');
}

// Use the actual browser layout to choose the starting positions. A shorter
// code line, centred caption or empty cell must not replace the original x.
async function roundTrip(page, column) {
  const box = await page.getByLabel(column + ', row 1').boundingBox();
  const paragraph = await page.locator('#cn-opening').boundingBox();
  await page.mouse.click(box.x + box.width / 2, paragraph.y + 12);
  const origin = await caret(page);
  const route = [];
  for (let step = 0; step < 26; step++) {
    await page.keyboard.press('ArrowDown');
    const name = await focusName(page);
    if (route.at(-1) !== name) {
      route.push(name);
    }
    if (name === 'Closing paragraph') {
      break;
    }
  }
  assert.deepEqual(route.filter(name => name !== 'Opening paragraph'), [
    'Code note', 'IMG', 'Image caption', column + ', row 1',
    column + ', row 2', column + ', row 3', 'Closing paragraph'
  ]);
  const end = await caret(page);
  assert.ok(Math.abs(end.x - origin.x) < 11, JSON.stringify({origin, end}));
  for (let step = 0; step < 26; step++) {
    await page.keyboard.press('ArrowUp');
    if (await focusName(page) === 'Opening paragraph') {
      while ((await caret(page)).offset > origin.offset && step++ < 26) {
        await page.keyboard.press('ArrowUp');
      }
      break;
    }
  }
  assert.equal(await focusName(page), 'Opening paragraph');
  assert.equal((await caret(page)).offset, origin.offset);
}

async function editing(page) {
  const caption = page.getByLabel('Image caption', {exact: true});
  await atEdge(page, 'Image caption', 'Home');
  const allowed = await caption.evaluate(element => element.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'ArrowUp', bubbles: true, isComposing: true, cancelable: true
    })));
  assert.equal(allowed, true);
  await move(page, 'Shift+ArrowRight', 'Image caption');
  assert.equal(await page.evaluate(() => getSelection().toString()), 'F');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await move(page, 'ArrowDown', 'Count, row 1');
  await move(page, 'ArrowUp', 'Image caption');
  await page.keyboard.type('New caption');
  const program = page.getByLabel('Code note');
  await program.fill('edited');
  await atEdge(page, 'Opening paragraph', 'End');
  await page.keyboard.type(' Today.');
  await page.reload();
  await ready(page);
  assert.equal(await caption.textContent(), 'New caption');
  assert.equal(await program.inputValue(), 'edited');
  assert.match(await page.locator('#cn-opening').textContent(), / Today\.$/);
}

try {
  await phone();
  const page = await study(1080, 960, false);
  await capture(page, 'navigation');
  await boundary(page);
  for (const column of ['Species', 'Count', 'Location']) {
    await roundTrip(page, column);
  }
  await editing(page);
  await page.evaluate(() => {
    const key = 'cobalt-notebook.navigation.1';
    const data = JSON.parse(localStorage.getItem(key));
    data.code.text = 'Another draft';
    localStorage.setItem(key, JSON.stringify(data));
  });
  await page.getByLabel('Code note').fill('Still here');
  await page.getByRole('alert').filter({ hasText: /Changed elsewhere/ }).waitFor();
  assert.equal(await page.getByLabel('Code note').inputValue(), 'Still here');
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('heading', { name: 'Saving paused' }).waitFor();
  await page.reload();
  await ready(page);
  assert.equal(await page.getByLabel('Code note').inputValue(), 'Another draft');
  console.log('Caption edges, three round trips, selection, composition guard and edits OK');
  assert.deepEqual(errors, []);
  assert.ok(requests.every(path => path === url));
}
finally {
  if (errors.length) {
    console.error(errors);
  }
  await browser.close();
}
