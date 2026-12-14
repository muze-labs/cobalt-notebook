import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/navigation.html', import.meta.url).href;
const page = await browser.newPage({
  viewport: { width: 320, height: 720 }, hasTouch: true
});
const requests = [];
const errors = [];
page.setDefaultTimeout(3000);
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => requests.push(request.url()));
await page.context().setOffline(true);

const fullHistory = page.getByRole('switch', { name: 'Full history' });
const button = name => page.getByRole('button', { name, exact: true });
const press = key => page.keyboard.press(key);
const step = text => page.locator('.cn-step[data-kind="step"]').filter({ hasText: text });
const row = id => page.locator('.cn-step:has([data-cn-id="' + id + '"])');
const count = page.getByLabel('Count, row 1');
const reference = page.locator('.cn-reference');
const firstCount = reference.locator('tbody tr:first-of-type td:nth-child(2) span');
const saved = () => page.evaluate(() =>
  localStorage.getItem('cobalt-notebook.navigation.1'));

async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}

async function changeCount(value) {
  await count.tap();
  await page.waitForFunction(() => {
    const cell = document.querySelector('[aria-label="Count, row 1"]');
    return document.activeElement === cell && !cell.readOnly;
  });
  await press('Control+a');
  await page.keyboard.type(value);
  await press('Enter');
}

async function compare(text, { full = false } = {}) {
  await button('History').tap();
  const before = await saved();
  if (full && !await fullHistory.isChecked()) {
    await fullHistory.tap();
  }
  const target = typeof text === 'number' ? row(text) : step(text);
  await target.getByText('Compare', { exact: true }).tap();
  await button('Show differences').waitFor();
  assert.equal(await saved(), before);
}

async function expectWords(side, part, expected) {
  await page.waitForFunction(({ side, part, expected }) => {
    const ranges = CSS.highlights.get('cn-' + side + '-change') ?? [];
    const words = [];
    for (const range of ranges) {
      const field = range.startContainer.parentElement.closest('[data-cn-changed]');
      if (field?.dataset.cnChanged === part) {
        words.push(range.toString());
      }
    }
    return JSON.stringify(words) === JSON.stringify(expected);
  }, { side, part, expected });
}

async function inlineEdits() {
  const opening = page.locator('#cn-opening');
  await opening.focus();
  await press('Control+Home');
  await page.keyboard.type('Early. ');
  await expectWords('draft', 'opening', ['Early. ']);
  await opening.locator('strong').click();
  await opening.locator('strong').evaluate(el => {
    getSelection().setBaseAndExtent(el.firstChild, 1, el.firstChild, 4);
  });
  assert.equal(await page.evaluate(() => getSelection().toString()), 'ast');
  await page.keyboard.type('astern');
  await expectWords('draft', 'opening', ['Early. ', 'eastern']);
  await expectWords('reference', 'opening', ['east']);
  assert.equal(await opening.locator('strong').innerText(), 'eastern bank');
  await press('Shift+ArrowLeft');
  assert.equal(await page.evaluate(() => getSelection().toString()), 'n');
  await press('Control+z');
  await expectWords('draft', 'opening', ['Early. ']);
  await press('Control+z');
  await expectWords('draft', 'opening', []);
  assert.equal(await opening.locator('strong').innerText(), 'east bank');
  await press('Control+Shift+z');
  await expectWords('draft', 'opening', ['Early. ']);
  await press('Control+z');
  console.log('Live word changes, rich selection, undo and redo OK');
}

async function checkBars() {
  for (const sheet of [page.locator('main'), reference]) {
    // The toolbar count can update before the last table cell binds.
    const changed = sheet.locator('[data-cn-changed]');
    await changed.nth(4).waitFor({ state: 'attached' });
    const bars = await changed.evaluateAll(nodes =>
      nodes.map(el => {
        const bar = getComputedStyle(el, '::before');
        return [bar.borderLeftWidth, bar.borderLeftStyle, bar.borderLeftColor];
      }));
    assert.equal(bars.length, 5);
    for (const bar of bars) {
      assert.deepEqual(bar, bars[0]);
      assert.deepEqual(bar.slice(0, 2), ['4px', 'solid']);
    }
  }
}

async function phone() {
  await page.goto(url);
  await page.locator('#cn-opening[contenteditable=true]').waitFor();
  await changeCount('13');
  await press('Control+z');
  await changeCount('4');
  await compare('2 → 13', { full: true });
  console.log('Offline file open through comparing branches (ms)',
    Math.round(await page.evaluate(() => performance.now())));
  await button('Next diff · 1').waitFor();
  assert.equal(await button('Show differences').getAttribute('aria-pressed'), 'true');
  await expectWords('draft', 'B1', ['4']);
  await expectWords('reference', 'B1', ['13']);
  await expectSelected('B1', '13');
  await shot('changes');
  await button('Next diff · 1').tap();
  await page.getByText('Editing “4” · Read-only “13”', { exact: true }).waitFor();
  await shot('draft');
  assert.equal(await count.inputValue(), '4');
  const top = (await count.boundingBox()).y;
  await button('Read-only Cell B1 · 13').tap();
  await shot('reference');
  assert.equal(await firstCount.innerText(), '13');
  assert.ok(Math.abs((await firstCount.boundingBox()).y - top) < 4);
  await button('Editing Cell B1 · 4').tap();
  await changeCount('5');
  await button('Editing Cell B1 · 5').waitFor();
  await expectWords('draft', 'B1', ['5']);
  await press('Control+z');
  await button('Editing Cell B1 · 4').waitFor();
  await button('History').tap();
  await shot('map');
  await step('First step · Reference').filter({ hasText: '2 → 13' }).waitFor();
  await button('Close').tap();
}

async function checkAlignment() {
  const sheets = await page.locator('main, .cn-reference').evaluateAll(nodes =>
    nodes.map(sheet => {
      const blocks = sheet.querySelectorAll('.cn-prose, .cn-code, img, tbody tr');
      return Array.from(blocks, block => block.getBoundingClientRect().top);
    }));
  assert.equal(sheets[0].length, 8);
  assert.deepEqual(sheets[0], sheets[1]);
  assert.ok(await page.locator('.cn-scroll').evaluate(el =>
    el.scrollWidth <= el.clientWidth));
  assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth));
}

async function browseSteps() {
  // Draft #3 has a redo to #4. Both #2 and #3 start at #1.
  const before = await saved();
  await button('Previous step Starting note').tap();
  await button('Read-only Starting note').waitFor();
  await expectWords('reference', 'B1', ['2']);
  assert.equal(await firstCount.innerText(), '2');
  const group = page.getByRole('group', { name: 'Browse read-only steps' });
  assert.equal(await group.getByRole('button').count(), 2);
  const stripes = await group.locator('button').evaluateAll(buttons =>
    buttons.map(button => getComputedStyle(button).borderLeftColor));
  assert.notEqual(stripes[0], stripes[1]);
  await shot('phone-fork');
  await button('Next step Cell B1 · 4').press('Enter');
  await button('Matches draft').waitFor();
  await button('Next step Cell B1 · 5').waitFor();
  await expectSelected('B1', '4');
  assert.ok(await button('Next step Cell B1 · 5').evaluate(el => el === document.activeElement));
  await press('Enter');
  await button('Read-only Cell B1 · 5').waitFor();
  await expectWords('reference', 'B1', ['5']);
  assert.equal(await group.getByRole('button').count(), 1);
  await button('Previous step Cell B1 · 4').press('Space');
  await button('Matches draft').waitFor();
  await button('Previous step Starting note').press('Enter');
  await button('Next step Cell B1 · 13').tap();
  await button('Read-only Cell B1 · 13').waitFor();
  await expectWords('reference', 'B1', ['13']);
  await button('Editing Cell B1 · 4').tap();
  assert.equal(await count.inputValue(), '4');
  assert.equal(await saved(), before);
  console.log('Both forks, a redo step and keyboard travel leave the draft intact');
}

async function branches() {
  await button('History').tap();
  const fold = page.locator('[data-cn-branch="2"]');
  await fold.press('Space');
  await fold.getByText(/Contains reference/).waitFor();
  await fold.press('Enter');
  await step('First step · Reference').filter({ hasText: '2 → 13' }).getByText('Reopen').tap();
  await button('Matches draft').waitFor();
  await button('History').tap();
  await step('Current · Reference').waitFor();
  await page.locator('[data-cn-branch="3"]').tap();
  await step('First step').filter({ hasText: '2 → 4' }).getByText('Reopen').tap();
  await button('Editing Cell B1 · 4').waitFor();
  assert.equal(await count.inputValue(), '4');
  await button('Read-only Cell B1 · 13').tap();
  await button('Undo').tap();
  await button('Editing Starting note').waitFor();
  assert.equal(await count.inputValue(), '2');
  assert.equal(await count.evaluate(el => el === document.activeElement), true);
  await press('Control+y');
  await button('Editing Cell B1 · 4').waitFor();
  await button('Read-only Cell B1 · 13').tap();
  assert.equal(await firstCount.innerText(), '13');
  await button('Editing Cell B1 · 4').tap();
  await button('Show differences').tap();
  await button('Next diff · 1').waitFor({ state: 'hidden' });
  await shot('phone');
  await compare('Starting note');
  assert.equal(await button('Show differences').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('[data-cn-changed]').count(), 0);
  await button('Read-only Starting note').tap();
  assert.equal(await firstCount.innerText(), '2');
  await button('Next step Cell B1 · 13').tap();
  await button('Read-only Cell B1 · 13').waitFor();
  assert.equal(await button('Show differences').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('[data-cn-changed]').count(), 0);
  await button('Done').tap();
  await reference.waitFor({ state: 'hidden' });
  assert.equal(await reference.isVisible(), false);
  assert.equal(await count.inputValue(), '4');
  console.log('Fixed reference, folded and coincident steps, Undo and Reopen OK');
}

async function writing() {
  const opening = page.locator('#cn-opening');
  const ending = page.locator('#cn-ending');
  const code = page.getByLabel('Code note');
  await changeCount('13');
  await ending.focus();
  await press('Control+End');
  await page.keyboard.type(' Thirteen herons landed.');
  await compare('Current');
  await button('Matches draft').waitFor();
  assert.equal(await button('Show differences').getAttribute('aria-pressed'), 'true');
  // A correction stays in the same step. Erasing the whole insertion
  // removes that temporary path and keeps the reference untouched.
  await ending.focus();
  await press('Control+End');
  await page.keyboard.type(' Suf');
  await button(/^Next step /).waitFor();
  await press('Backspace');
  await page.keyboard.type('n');
  await button(/^Editing Closing paragraph/).waitFor();
  await expectWords('draft', 'ending', [' Sun']);
  for (let i = 0; i < 4; i++) {
    await press('Backspace');
  }
  await button(/^Editing Closing paragraph/).waitFor();
  await button(/^Next step /).waitFor({ state: 'hidden' });
  await button('Matches draft').waitFor();
  await count.tap();
  await count.fill('9');
  await button(/^Next step /).waitFor();
  await press('Escape');
  await button(/^Next step /).waitFor({ state: 'hidden' });
  await button('Matches draft').waitFor();
  await changeCount('4');
  await button(/^Next step /).waitFor();
  await button('Next diff · 1').press('Enter');
  assert.match(await ending.innerText(), /Thirteen herons landed/);
  assert.equal(await ending.getAttribute('data-cn-changed'), null);
  const started = await saved();
  await checkAlignment();
  await page.setViewportSize({ width: 1200, height: 1000 });
  await reference.waitFor();
  await checkAlignment();
  await shot('desktop');
  assert.equal(await saved(), started);
  assert.equal(await reference.locator('textarea, [contenteditable=true]').count(), 0);
  assert.equal(await reference.getByRole('row').count(), 4);
  assert.equal(await reference.locator('strong').innerText(), 'east bank');
  assert.match(await reference.innerText(), /Thirteen herons landed/);
  await inlineEdits();
  await opening.focus();
  await press('Control+Home');
  await page.keyboard.type('At dawn. ');
  await code.fill('const n = 4;\nconst explanation = "<script>";');
  await page.locator('#cn-caption').focus();
  await press('Control+End');
  await page.keyboard.type(' West.');
  const location = page.getByLabel('Location, row 1');
  await location.click();
  await location.fill('A new, much longer location near the footbridge. '.repeat(3));
  await press('Enter');
  await button('Next diff · 5').waitFor();
  await checkAlignment();
  await checkBars();
  await expectWords('draft', 'opening', ['At dawn. ']);
  await expectWords('reference', 'opening', []);
  await expectWords('draft', 'caption', [' West.']);
  await expectWords('reference', 'code', ['mins = 10;\nconst ', '24', 'rate', 'n / mins']);
  await shot('several');
  const highlights = side => side.locator('[data-cn-changed]').evaluateAll(nodes =>
    nodes.map(el => el.dataset.cnChanged));
  const parts = ['opening', 'code', 'caption', 'B1', 'C1'];
  assert.deepEqual(await highlights(reference), parts);
  assert.deepEqual(await highlights(page.locator('main')), parts);
  assert.equal(await firstCount.innerText(), '13');
  await button('Show differences').press('Space');
  await page.locator('[data-cn-changed]').first().waitFor({ state: 'detached' });
  assert.equal(await reference.isVisible(), true);
  assert.equal(await page.evaluate(() => CSS.highlights.has('cn-draft-change')), false);
  assert.equal(await page.evaluate(() => CSS.highlights.has('cn-reference-change')), false);
  await button('Show differences').press('Space');
  await page.setViewportSize({ width: 320, height: 700 });
  await checkAlignment();
  await button('Next diff · 5').waitFor();
  await button('Next diff · 5').tap();
  await page.getByText('Opening paragraph · 1 of 5', { exact: true }).waitFor();
  await shot('excerpt');
  await page.emulateMedia({ forcedColors: 'active' });
  await checkBars();
  await shot('contrast');
  await page.emulateMedia({ forcedColors: 'none' });
  await button('Next diff · 5').press('Enter');
  await page.getByText('Code · 2 of 5', { exact: true }).waitFor();
  await code.evaluate(field => { field.scrollLeft = field.scrollWidth; });
  await page.waitForFunction(() => {
    const field = document.querySelector('#cn-program');
    const mirror = document.querySelector('.cn-code .cn-mirror');
    return field.scrollLeft > 0 && field.scrollLeft === mirror.scrollLeft;
  });
  await page.setViewportSize({ width: 640, height: 360 });
  await checkAlignment();
  await shot('landscape');
  await page.setViewportSize({ width: 320, height: 720 });
  await compare('Current');
  await button('Matches draft').waitFor();
  await page.locator('[data-cn-pane="reference"]').tap();
  assert.equal(await reference.locator('pre').innerText(), await code.inputValue());
  assert.equal(await reference.locator('script').count(), 0);
  await button('Done').tap();
  assert.equal(await count.inputValue(), '4');
  console.log('Editable draft and inert reference align across prose, code and cells');
}

async function compaction() {
  await compare('2 → 13', { full: true });
  await button('History').tap();
  await button('Compact history…').tap();
  await page.getByText(/reference will be removed/).waitFor();
  await shot('warning');
  await button('Cancel').tap();
  await step('First step · Reference').filter({ hasText: '2 → 13' }).getByText('Make revision').tap();
  await page.getByLabel('Name or explanation').fill('Revisit the original count');
  await button('Keep revision').tap();
  await button('Close').tap();
  await page.setViewportSize({ width: 1200, height: 900 });
  await button('Previous step Starting note').click();
  const named = button('Next step Revisit the original count');
  await named.waitFor();
  await expectWords('reference', 'B1', ['2']);
  await shot('desktop-fork');
  await named.click();
  await expectWords('reference', 'B1', ['13']);
  await page.setViewportSize({ width: 320, height: 720 });
  await button('History').tap();
  await step('First step · Reference').filter({ hasText: '2 → 13' }).waitFor();
  await button('Compact history…').tap();
  assert.equal(await page.getByText(/reference will be removed/).count(), 0);
  await button('Compact now').tap();
  await button('Close').tap();
  await button('Read-only Revisit the original count').tap();
  assert.equal(await firstCount.innerText(), '13');
  assert.equal(await page.locator('.cn-reference-steps button').count(), 0);
  assert.equal(await reference.locator('[data-cn-step]').count(), 0);
  assert.equal(await page.evaluate(() => CSS.highlights.has('cn-step-change')), false);
  await button('Done').tap();
  await changeCount('8');
  await changeCount('9');
  await compare('4 → 8');
  await button('History').tap();
  await button('Compact history…').tap();
  await page.getByText(/reference will be removed/).waitFor();
  await button('Compact now').tap();
  await button('Close').tap();
  await button('Show differences').waitFor({ state: 'hidden' });
  await compare('Revisit the original count', { full: true });
  const before = await saved();
  await page.reload();
  await count.waitFor();
  assert.equal(await count.inputValue(), '9');
  assert.equal(await saved(), before);
  assert.equal(await reference.isVisible(), false);
  await compare('Revisit the original count', { full: true });
  await button('Read-only Revisit the original count').tap();
  assert.equal(await firstCount.innerText(), '13');
  console.log('Cancel, retention, explicit removal, offline reload and reselect OK');
}

async function expectSelected(part, words) {
  await page.waitForFunction(({ part, words }) => {
    const block = document.querySelector('.cn-reference [data-cn-step]');
    if (block?.dataset.cnStep !== part) {
      return false;
    }
    const ranges = CSS.highlights.get('cn-step-change');
    if (!ranges) {
      return false;
    }
    const first = ranges.values().next().value;
    const rect = first?.getClientRects()[0] ?? block.getBoundingClientRect();
    const port = document.querySelector('.cn-scroll').getBoundingClientRect();
    return rect.top >= port.top - 1 && rect.bottom <= port.bottom + 1 &&
      Array.from(ranges, range => range.toString()).join('') === words;
  }, { part, words });
}

async function selectedStep() {
  await page.reload();
  await button('Reset').tap();
  await Promise.all([page.waitForEvent('load'), button('Reset everything').tap()]);
  await page.locator('#cn-opening[contenteditable=true]').waitFor();
  const scroller = page.locator('.cn-scroll');
  const opening = page.locator('#cn-opening');
  const caption = page.locator('#cn-caption');
  const code = page.getByLabel('Code note');
  const ending = page.locator('#cn-ending');
  async function append(field, text) {
    await field.focus();
    await press('Control+End');
    await page.keyboard.insertText(text);
  }
  await append(opening, ' Early.');
  await append(code, ' // watch');
  await append(caption, ' West.');
  await changeCount('9');
  await append(caption, ' Evening.');
  await append(ending, ' Far away.'.repeat(45));
  await append(ending, ' Sunset');
  await press('Control+End');
  for (let i = 0; i < 7; i++) {
    await press('Backspace');
  }
  await append(code, ' ' + 'x'.repeat(140));
  await append(code, ' farther');
  await append(opening, ' Later.');
  const before = await saved();
  await compare(5);
  await expectSelected('B1', '9');
  assert.equal(await firstCount.innerText(), '9');
  assert.equal(await reference.locator('[data-cn-changed="B1"]').count(), 0);

  await scroller.evaluate(el => { el.scrollTop = 0; });
  await button(/^Previous step Image caption/).press('Enter');
  await expectSelected('caption', ' West.');
  await expectWords('draft', 'caption', [' Evening.']);
  await shot('selected-caption');
  const scroll = await scroller.evaluate(el => el.scrollTop);
  await button('Next step Cell B1 · 9').press('Enter');
  await expectSelected('B1', '9');
  assert.equal(await scroller.evaluate(el => el.scrollTop), scroll);
  await button(/^Previous step Image caption/).tap();
  await button(/^Previous step Code/).tap();
  await expectSelected('code', ' // watch');
  await button('Show differences').tap();
  await page.locator('[data-cn-step]').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => CSS.highlights.has('cn-step-change')), false);
  await button('Show differences').tap();
  await expectSelected('code', ' // watch');

  await page.setViewportSize({ width: 1120, height: 640 });
  await compare(8);
  await expectSelected('ending', ' Sunset');
  await shot('selected-long');
  await scroller.evaluate(el => { el.scrollTop = 0; });
  await button(/^Next step Closing paragraph/).click();
  await expectSelected('ending', '');
  await page.locator('.cn-step-note').getByText(/Sunset/).waitFor();
  await shot('selected-removal');
  await compare(11);
  await expectSelected('code', ' farther');
  assert.ok(await reference.locator('pre').evaluate(el => el.scrollLeft > 0));
  await checkAlignment();
  await shot('selected-code');
  assert.equal(await saved(), before);
  await scroller.evaluate(el => { el.scrollTop = 0; });
  await page.keyboard.press('Tab');
  await opening.focus();
  await press('Control+Home');
  await page.keyboard.type('New ');
  await expectWords('draft', 'opening', ['New ', ' Later.']);
  assert.equal(await scroller.evaluate(el => el.scrollTop), 0);
  console.log('Selected parent edit, visible and hidden ranges, deletion and code OK');
}

async function failedCompaction() {
  await button('Done').tap();
  await changeCount('12');
  await changeCount('15');
  await compare('9 → 12');
  const before = await saved();
  await button('History').tap();
  await button('Compact history…').tap();
  await page.getByText(/reference will be removed/).waitFor();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await button('Compact now').tap();
  await page.getByLabel('Saving paused').getByText('Close').tap();
  await button('Close').tap();
  await page.locator('[data-cn-pane="reference"]').tap();
  assert.equal(await firstCount.innerText(), '12');
  await page.locator('[data-cn-pane="draft"]').tap();
  assert.equal(await count.inputValue(), '15');
  assert.equal(await saved(), before);
  console.log('Failed compaction keeps the draft, reference and saved steps');
}

try {
  await phone();
  await browseSteps();
  await branches();
  await writing();
  await compaction();
  await failedCompaction();
  await selectedStep();
  assert.deepEqual(errors, []);
  assert.ok(requests.every(path => path === url));
}
catch (error) {
  console.error(errors, await page.locator('body').innerText());
  await shot('failure');
  throw error;
}
finally {
  await browser.close();
}
