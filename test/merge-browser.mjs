import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/navigation.html', import.meta.url).href;
const page = await browser.newPage({
  viewport: { width: 320, height: 720 }, hasTouch: true
});
const errors = [];
page.setDefaultTimeout(3000);
page.on('pageerror', error => errors.push(error.message));
await page.context().setOffline(true);

const fullHistory = page.getByRole('switch', { name: 'Full history' });
const button = name => page.getByRole('button', { name, exact: true });
const press = key => page.keyboard.press(key);
const step = text => page.locator('.cn-step[data-kind="step"]').filter({ hasText: text });
const row = id => page.locator('.cn-step:has([data-cn-id="' + id + '"])');
const count = page.getByLabel('Count, row 1');
const saved = () => page.evaluate(() =>
  JSON.parse(localStorage.getItem('cobalt-notebook.navigation.1')));
async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}
async function expectCount(value) {
  await page.waitForFunction(value =>
    document.querySelector('[aria-label="Count, row 1"]')?.value === value, value);
}
async function changeCount(value) {
  await count.tap();
  await press('Control+a');
  await page.keyboard.type(value);
  await press('Enter');
}
async function compare(text, branch) {
  await button('History').tap();
  if (branch) {
    await page.locator('[data-cn-branch="' + branch + '"]').tap();
  }
  const target = typeof text === 'number' ? row(text) : step(text);
  await target.getByText('Compare', { exact: true }).tap();
  await button('Bring in…').waitFor();
}
try {
  const start = Date.now();
  await page.goto(url);
  await changeCount('13');
  await button('Undo').tap();
  await changeCount('5');
  await compare('2 → 13', 2);
  await shot('compare');
  const before = await saved();
  await button('Bring in…').tap();
  await shot('review');
  console.log('Offline file open through first conflict (ms)', Date.now() - start);
  assert.ok(await button('Apply change').isDisabled());
  await button('Use reference').press('Enter');
  await button('Apply change').waitFor();
  await button('Cancel').tap();
  assert.deepEqual(await saved(), before);
  await button('Bring in…').tap();
  await button('Use reference').tap();
  await button('Apply change').tap();
  await expectCount('13');
  assert.equal((await saved()).history.entries.at(-1).taken, 2);
  await button('Undo').tap();
  await expectCount('5');
  await button('Bring in…').tap();
  await button('Merge both tracks').tap();
  await button('Edit result…').tap();
  await page.getByLabel('Combined version').fill('9');
  await button('Use wording').tap();
  await button('Merge tracks').tap();
  await expectCount('9');
  assert.equal((await saved()).history.entries.at(-1).merged, 2);
  await page.reload();
  await button('History').tap();
  await row(5).getByText('Merged changes', { exact: true }).first().waitFor();
  await shot('phone-merge');
  await page.locator('[data-cn-branch="4"]').tap();
  const history = page.locator('#cn-history');
  const fold = history.locator('[data-cn-branch="2"]');
  assert.ok(await history.evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.equal(await fold.getAttribute('aria-expanded'), 'false');
  await fold.getByText(/Merged into Merged changes/).waitFor();
  await shot('folded-merge');
  await fold.press('Enter');
  await step('First step · Merged into Merged changes').waitFor();
  await page.setViewportSize({ width: 900, height: 1900 });
  await shot('map');
  await checkMergeLine();
  await page.emulateMedia({ forcedColors: 'active' });
  await checkMergeLine();
  await shot('forced-merge');
  await page.emulateMedia({ forcedColors: 'none' });
  await button('Keep open').tap();
  const original = await saved();
  await history.getByRole('button', { name: /Preview Merged changes/ }).click();
  await history.locator('[data-reference] [data-cn-id="5"]:focus').waitFor();
  await shot('merge-panel');
  await button('Took change from Cell B1 · 13').press('Enter');
  assert.ok(await button('Taken into Cell B1 · 13').evaluate(el => el === document.activeElement));
  await history.locator('[data-reference]').getByText('Merged changes').first().waitFor({
    state: 'attached'
  });
  await button('Previous step Merged · Cell B1 · 13').click();
  await history.locator('[data-reference]').getByText('2 → 13').waitFor();
  await button('Next step Merged changes').click();
  await button('Previous step Cell B1 · 5').click();
  await history.locator('[data-reference]').getByText('2 → 5').waitFor();
  assert.deepEqual(await saved(), original);
  await button('Close').tap();
  await page.setViewportSize({ width: 320, height: 720 });
  await button('Undo').tap();
  await expectCount('5');
  await button('Redo').tap();
  await expectCount('9');
  const ending = page.locator('#cn-ending');
  await ending.focus();
  await press('Control+Home');
  await press('ArrowRight');
  await press('Enter');
  const split = (await saved()).ending;
  assert.equal(split.paragraphs.length, 2);
  await press('Backspace');
  const joined = (await saved()).ending;
  assert.equal(joined.paragraphs.length, 1);
  assert.ok(!split.paragraphs.some(p => p.id === joined.paragraphs[0].id));
  await press('Control+z');
  assert.deepEqual((await saved()).ending, split);
  await press('Control+Home');
  await press('Enter');
  assert.deepEqual((await saved()).ending.paragraphs.slice(1).map(p => p.id),
    split.paragraphs.map(p => p.id));
  await page.reload();
  await button('History').tap();
  await fullHistory.tap();
  await step('Split ·').waitFor();
  await step('Joined ·').waitFor();
  await button('Close').tap();
  console.log('Split, join, undo, insert at start and reload OK');
  await button('Reset').tap();
  await Promise.all([page.waitForEvent('load'), button('Reset everything').tap()]);
  await page.locator('#cn-opening[contenteditable=true]').waitFor();
  await wordTrial();
  await exchangeTrial();
  assert.deepEqual(errors, []);
  console.log('Selective change, cancellation, conflict editing, merge and reload OK');
}
finally {
  await shot('last');
  if (errors.length) {
    console.log(errors);
  }
  await browser.close();
}

function control(tab, name) {
  return tab.getByRole('button', { name, exact: true });
}

async function exchange(tab) {
  await control(tab, 'History').click();
  await control(tab, 'Exchange copies…').click();
}

async function download(tab) {
  await exchange(tab);
  const event = tab.waitForEvent('download');
  await control(tab, 'Download copy').click();
  const buffer = await readFile(await (await event).path());
  await tab.locator('#cn-exchange').getByText('Close').click();
  await control(tab, 'Close').click();
  return { name: 'renamed.json', mimeType: 'application/json', buffer };
}

async function inspect(tab, file) {
  await exchange(tab);
  await tab.getByLabel('Notebook copy').setInputFiles(file);
  await control(tab, 'Review file').click();
}

async function exchangeTrial() {
  const file = await download(page);
  const second = await browser.newPage();
  second.setDefaultTimeout(3000);
  second.on('pageerror', error => errors.push(error.message));
  await second.context().setOffline(true);
  await second.goto(url);
  await inspect(second, file);
  await Promise.all([second.waitForEvent('load'), control(second, 'Open copy').click()]);
  const caption = second.locator('#cn-caption');
  await second.locator('#cn-caption[contenteditable=true]').waitFor();
  await caption.focus();
  await second.keyboard.press('Control+End');
  await second.keyboard.type(' Fog.');
  await second.locator('#cn-opening').focus();
  await second.keyboard.press('Control+Home');
  await second.keyboard.type('Early. ');
  const returned = await download(second);
  await changeCount('12');
  const before = await saved();
  await inspect(page, returned);
  await button('Add to history & compare').waitFor();
  await shot('receive');
  assert.deepEqual(await saved(), before);
  await button('Add to history & compare').tap();
  await button('Bring in…').tap();
  await button('Merge both tracks').tap();
  const opening = page.getByRole('group', { name: 'Opening paragraph' });
  await opening.getByText('Edit result…').tap();
  await press('Control+End');
  await press('Enter');
  await page.keyboard.type('Clear skies.');
  await button('Use wording').tap();
  await opening.locator('.cn-formatted').filter({ hasText: /Clear skies/ }).waitFor();
  await button('Take this change').tap();
  await button('Merge both tracks').tap();
  await opening.locator('.cn-formatted').filter({ hasText: /Clear skies/ }).waitFor();
  await page.locator('#cn-review summary').tap();
  await shot('preview');
  await button('Merge tracks').tap();
  await page.reload();
  await expectCount('12');
  assert.match(await page.locator('#cn-caption').textContent(), /Fog/);
  const final = await saved();
  assert.match(final.opening.text, /^Early.*\nClear skies\.$/);
  assert.equal(final.opening.paragraphs.length, 2);
  assert.equal(await page.locator('#cn-opening strong').innerText(), 'east bank');
  await compare('Current ·');
  await button('Read-only Merged changes').tap();
  await page.locator('[data-cn-step="caption"]').waitFor();
  assert.equal(await page.locator('[data-cn-step]').count(), 2);
  await button('Done').tap();
  await inspect(page, returned);
  await page.getByText(/0 steps to add/).waitFor();
  await button('Add to history & compare').tap();
  assert.deepEqual(await saved(), final);
  await button('Bring in…').tap();
  await button('Merge both tracks').tap();
  assert.ok(await button('Merge tracks').isDisabled());
  await button('Cancel').tap();
  await page.setViewportSize({ width: 1200, height: 800 });
  await shot('wide');
  await button('Done').click();
  await button('Undo').click();
  await compare(final.history.current);
  await button('Bring in…').click();
  await button('Merge both tracks').click();
  const original = await saved();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('test: storage full'); };
  });
  await button('Merge tracks').click();
  await page.getByRole('heading', { name: 'Saving paused' }).waitFor();
  assert.deepEqual(await saved(), original);
  await button('Close').click();
  await button('Cancel').click();
  assert.doesNotMatch(await page.locator('#cn-opening').textContent(), /Clear skies/);
  await second.close();
  console.log('Two offline browser profiles, renamed copy and repeat import OK');
}
// Read the actual painted rail from the upper bend through the rows
// past the borrowed edit and down to the incoming step circle.
async function checkMergeLine() {
  const png = await page.screenshot();
  const result = await page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    const pixel = (x, y) => context.getImageData(x, y, 1, 1).data.join(',');
    const lines = document.querySelectorAll('.cn-join[data-link="merge"]');
    const start = lines[0].getBoundingClientRect();
    const end = lines[lines.length - 1].getBoundingClientRect();
    const source = lines[lines.length - 1].closest('li');
    const rail = source.querySelector('.cn-line').getBoundingClientRect();
    const colour = pixel(rail.x + 3, rail.top + 45);
    // A crossing deliberately cuts the older track just above and
    // below the bend. Its centre and the rest of the rail stay painted.
    const crossing = document.querySelector('[data-link="take"][data-bend="top"]')
      .getBoundingClientRect().top + 3;
    let gaps = 0;
    for (let y = start.top + 26; y < end.bottom - 26; y++) {
      if (Math.abs(y - crossing) > 6 && pixel(start.right - 3, y) !== colour) {
        gaps++;
      }
    }
    return { gaps, colour, crossing: pixel(start.right - 3, crossing),
      background: pixel(rail.x + 13, rail.top + 45),
      top: pixel(start.x + 16, start.y + 3), bottom: pixel(end.right - 10, end.bottom - 9),
      bends: document.querySelectorAll('[data-link="merge"][data-bend="top"]').length };
  }, png.toString('base64'));
  assert.equal(result.bends, 1);
  assert.notEqual(result.colour, result.background);
  assert.equal(result.crossing, result.colour);
  assert.equal(result.top, result.colour);
  assert.equal(result.bottom, result.colour);
  assert.equal(result.gaps, 0);
}

async function wordTrial() {
  await changeCount('13');
  const opening = page.locator('#cn-opening');
  await opening.focus();
  async function replaceWord(word, replacement) {
    await opening.evaluate((element, word) => {
      const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node = nodes.nextNode();
      while (!node.data.includes(word)) {
        node = nodes.nextNode();
      }
      const index = node.data.indexOf(word);
      getSelection().setBaseAndExtent(node, index, node, index + word.length);
    }, word);
    await page.keyboard.insertText(replacement);
  }
  await replaceWord('east', 'west');
  await press('Control+End');
  await page.keyboard.type(' Later.');
  await button('Undo').tap();
  await button('Undo').tap();
  await button('Undo').tap();
  await opening.focus();
  await replaceWord('sunrise', 'noon');
  await compare(3, 2);
  await button('Bring in…').tap();
  await page.locator('.cn-result').getByText(/west bank just before noon/).first()
    .waitFor();
  await button('Apply change').tap();
  await page.waitForFunction(() => document.getElementById('cn-opening')
    .textContent.includes('west bank just before noon'));
  await expectCount('2');
  await button('History').tap();
  await step('Took change from Opening paragraph').waitFor();
  assert.equal(await page.locator('.cn-join[data-link="merge"]').count(), 0);
  const taken = page.locator('.cn-join[data-link="take"]');
  const source = row(3);
  await source.locator('[data-link="take"][data-bend="bottom"]').waitFor();
  assert.equal(await taken.first().evaluate(el => getComputedStyle(el).borderRightStyle),
    'dashed');
  const beforeJump = await saved();
  await shot('take');
  await page.locator('[data-cn-branch="2"]').press('Enter');
  await page.getByText(/Taken into Opening paragraph/).waitFor();
  await button(/^Took change from Opening paragraph/).tap();
  const back = button(/^Taken into Opening paragraph/);
  await back.and(page.locator(':focus')).waitFor();
  await shot('source');
  await back.press('Enter');
  assert.ok(await button(/^Took change from Opening paragraph/).evaluate(el => document.activeElement === el));
  assert.deepEqual(await saved(), beforeJump);
  await button('Close').tap();
  await button('Bring in…').tap();
  await button('Merge both tracks').tap();
  await button('Merge tracks').tap();
  await expectCount('13');
  await button(/^Next step Opening paragraph/).tap();
  await button('Bring in…').tap();
  await button('Merge both tracks').tap();
  await button('Merge tracks').tap();
  await button('Done').tap();
  await button('History').tap();
  await row(7).getByText('Merged changes', { exact: true }).first().waitFor();
  await row(8).getByText('Merged changes', { exact: true }).first().waitFor();
  const fold = page.locator('[data-cn-branch="2"]');
  const marker = () => fold.evaluate(el => {
    const rail = el.closest('li').querySelector('.cn-line');
    return getComputedStyle(rail, '::after').content;
  });
  assert.equal(await marker(), 'none');
  await fold.press('Enter');
  await fold.getByText(/Merged into Merged changes.*Merged into Merged changes/).waitFor();
  assert.notEqual(await marker(), 'none');
  await shot('two-folded');
  await fold.press('Enter');
  for (const [id, destination] of [[3, 7], [4, 8]]) {
    const source = row(id);
    await source.getByText(/Merged into Merged changes/).waitFor();
    assert.equal((await saved()).history.entries[destination - 1].merged, id);
    await source.locator('[data-link="merge"][data-bend="bottom"]')
      .waitFor({ state: 'attached' });
  }
  assert.equal(await marker(), 'none');
  await shot('demo-phone');
  await page.setViewportSize({ width: 900, height: 1900 });
  await shot('demo');
  await button('Close').tap();
  await page.setViewportSize({ width: 320, height: 720 });
  await button('Reset').tap();
  await Promise.all([page.waitForEvent('load'), button('Reset everything').tap()]);
  await count.waitFor();
  console.log('Combined independent edits to the same sentence OK');
}
