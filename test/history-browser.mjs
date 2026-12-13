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

const button = name => page.getByRole('button', { name, exact: true });
const count = page.getByLabel('Count, row 1');
const ending = page.locator('#cn-ending');
const step = text => page.getByRole('listitem').filter({ hasText: text });
const press = key => page.keyboard.press(key);
const type = text => page.keyboard.type(text);

async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}

async function ready() {
  await page.locator('#cn-opening[contenteditable=true]').waitFor();
  await count.waitFor();
}

async function reload() {
  await page.reload();
  await ready();
}

async function expectCount(value) {
  await page.waitForFunction(expected =>
    document.querySelector('[aria-label="Count, row 1"]').value === expected,
  value);
}

async function countBirds(n) {
  await count.tap();
  await page.waitForFunction(() => {
    const cell = document.querySelector('[aria-label="Count, row 1"]');
    return document.activeElement === cell && !cell.readOnly;
  });
  await press('Control+a');
  await type(n);
  await press('Enter');
  await expectCount(n);
}

async function history() {
  await button('History').tap();
  await step('Current').waitFor();
  assert.ok(await page.locator('#cn-history').evaluate(el =>
    el.scrollWidth <= el.clientWidth));
}

async function savedHistory() {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('cobalt-notebook.navigation.1')).history);
}

async function keep(row, description) {
  await row.getByText('Make revision').tap();
  await page.getByLabel('Name or explanation').fill(description);
  await button('Keep revision').tap();
  await step(description).waitFor();
}

async function roundTrip() {
  await page.goto(url);
  await ready();
  await countBirds('13');
  console.log('Offline file open through committed cell edit (ms)',
    Math.round(await page.evaluate(() => performance.now())));
  await ending.focus();
  await press('Control+End');
  await type(' Thirteen herons.');
  await press('Control+z');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await expectCount('13');
  await press('Control+z');
  await expectCount('2');
  assert.equal(await count.evaluate(el => el === document.activeElement), true);
  await reload();
  await button('Redo').tap();
  await expectCount('13');
  await press('Control+Shift+z');
  assert.match(await ending.textContent(), /Thirteen/);
  await shot('edited');
  await history();
  await shot('history');
  await keep(step('Cell B1'), 'Original count <13>');
  await step('Cell B1').getByText('Undo only this').tap();
  await expectCount('2');
  assert.match(await ending.textContent(), /Thirteen/);
  await press('Control+z');
  await expectCount('13');
  await press('Control+z');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await countBirds('4');
  await reload();
  await history();
  await step('First step · #3').filter({ hasText: 'Thirteen' }).waitFor();
  await shot('fork');
  const branch = page.getByRole('button', { name: /Branch #3.*From #2.*2 steps/ });
  await button('Jump to 1 branch').press('Enter');
  assert.equal(await branch.evaluate(el => el === document.activeElement), true);
  await press('Space');
  await step('Closing paragraph').waitFor({ state: 'hidden' });
  assert.equal(await branch.getAttribute('aria-expanded'), 'false');
  assert.equal(await branch.evaluate(el => el === document.activeElement), true);
  await shot('folded');
  await press('Enter');
  await step('Closing paragraph').waitFor();
  assert.equal(await branch.getAttribute('aria-expanded'), 'true');
  const earlier = step('Original count');
  assert.equal(await earlier.getByRole('button', { name: 'Undo only this' }).count(), 0);
  await earlier.getByText(/later edit/).waitFor();
  const before = await savedHistory();
  await step('Closing paragraph').getByText('Reopen').tap();
  assert.match(await ending.textContent(), /Thirteen/);
  await expectCount('13');
  await reload();
  const selected = await savedHistory();
  assert.deepEqual(selected.entries, before.entries);
  assert.equal(selected.current, 3);
  await button('Undo').tap();
  await expectCount('13');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await button('Redo').tap();
  assert.match(await ending.textContent(), /Thirteen/);
  await countBirds('6');
  const fork = await savedHistory();
  assert.equal(fork.entries.at(-1).parent, 3);
  assert.equal(fork.entries.length, before.entries.length + 1);
  await history();
  await step('Current · #6 from #3').waitFor();
  await shot('reopened');
  await step('13 → 4').getByText('Reopen').tap();
  await expectCount('4');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await history();
  await keep(step('Closing paragraph'), 'Why the estimate changed');
  await button('Compact history…').tap();
  await page.locator('#cn-compact').getByText(/Original count/).waitFor();
  await shot('compact');
  await button('Cancel').tap();
  assert.equal((await savedHistory()).entries.length, 6);
  await step('Current · #5').waitFor();
  await button('Compact history…').tap();
  await button('Compact now').tap();
  await reload();
  await expectCount('4');
  assert.ok(await button('Undo').isDisabled());
  assert.ok(await button('Redo').isDisabled());
  await history();
  assert.equal(await page.getByRole('listitem').count(), 3);
  await step('Original count').getByText('Reopen').tap();
  await expectCount('13');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await countBirds('11');
  await history();
  await step('Why the estimate changed').getByText('Reopen').tap();
  assert.match(await ending.textContent(), /Thirteen/);
  await reload();
  assert.ok(await button('Undo').isDisabled());
  assert.equal((await savedHistory()).current, 3);
  await history();
  await step('13 → 11').getByText('Reopen').tap();
  await expectCount('11');
  await press('Control+z');
  await expectCount('13');
  assert.doesNotMatch(await ending.textContent(), /Thirteen/);
  await history();
  await step('Retained draft').getByText('Reopen').tap();
  await expectCount('4');
  console.log('Touch and keyboard history, branches, marks and compaction OK');
}

async function editorHistory() {
  await page.setViewportSize({ width: 1080, height: 900 });
  const caption = page.locator('#cn-caption');
  const code = page.getByLabel('Code note');
  const opening = page.locator('#cn-opening');
  const original = await opening.innerText();
  const originalCode = await code.inputValue();
  const originalCaption = await caption.innerText();
  await opening.focus();
  await press('Control+Home');
  await type('Early. ');
  await code.fill('const n = 4;');
  await caption.focus();
  await press('Control+End');
  await type(' Sunset.');
  await reload();
  await press('Control+z');
  assert.equal(await caption.innerText(), originalCaption);
  assert.equal(await code.inputValue(), 'const n = 4;');
  await press('Control+z');
  assert.equal(await code.inputValue(), originalCode);
  await press('Control+z');
  assert.equal(await opening.innerText(), original);
  assert.equal(await opening.locator('strong').innerText(), 'east bank');
  assert.equal(await page.evaluate(() => getSelection().anchorOffset), 0);
  await press('Control+y');
  assert.equal(await opening.innerText(), 'Early. ' + original);
  await count.tap();
  await press('Control+a');
  await type('17');
  await press('Escape');
  await expectCount('4');
  await press('Control+Shift+z');
  assert.equal(await code.inputValue(), 'const n = 4;');
  const allowed = await code.evaluate(el => el.dispatchEvent(
    new InputEvent('beforeinput', {
      inputType: 'historyUndo', bubbles: true, cancelable: true
    })));
  assert.equal(allowed, false);
  assert.equal(await code.inputValue(), originalCode);
  await opening.focus();
  await press('Control+a');
  await press('Backspace');
  assert.equal(await opening.textContent(), '');
  await press('Control+z');
  assert.equal(await opening.locator('strong').innerText(), 'east bank');
  await history();
  await shot('desktop');
  await button('Close').press('Enter');
  console.log('Code, caption, annotated prose, caret, cell cancellation and redo OK');
}

// A quick Undo can arrive before SimplyFlow has rendered the last edit.
// Confirm that the cell and the saved value still agree after it settles.
async function immediateUndo() {
  const countField = page.getByLabel('Count, row 1');
  for (const number of ['21', '33', '14']) {
    await countField.evaluate((cell, value) => {
      cell.click();
      cell.value = value;
      cell.dispatchEvent(new InputEvent('input', { bubbles: true }));
      cell.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'z', ctrlKey: true, cancelable: true, bubbles: true
      }));
    }, number);
    await expectCount('4');
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('cobalt-notebook.navigation.1')));
    assert.equal(saved.rows[0].count, '4');
    await press('Control+y');
    await expectCount(number);
    await press('Control+z');
    await expectCount('4');
  }
  console.log('Immediate undo and redo keep visible and stored cells together');
}

async function trackColours() {
  const colour = row => row.evaluate(el => getComputedStyle(el).color);
  const rows = [
    step('2 → 3'), step('3 → 5'), step('2 → 6'),
    step('2 → 7'), step('2 → 8')
  ];
  return Promise.all(rows.map(colour));
}

async function resetExample() {
  await button('Reset').tap();
  await Promise.all([page.waitForEvent('load'), button('Reset everything').tap()]);
  await ready();
}

async function nestedBranches() {
  await page.setViewportSize({ width: 320, height: 720 });
  await resetExample();
  // #2 has two futures. Leave both behind by returning to #1 and
  // trying two further counts, then undo so the latest path is redo.
  await countBirds('3');
  await countBirds('4');
  await press('Control+z');
  await expectCount('3');
  await countBirds('5');
  await press('Control+z');
  await press('Control+z');
  await expectCount('2');
  await countBirds('6');
  await press('Control+z');
  await expectCount('2');
  await countBirds('7');
  await press('Control+z');
  await expectCount('2');
  await countBirds('8');
  await press('Control+z');
  await reload();
  await history();
  const saved = () => page.evaluate(() =>
    localStorage.getItem('cobalt-notebook.navigation.1'));
  const before = await saved();
  const branch = id => page.getByRole('button', { name: 'Branch #' + id + ' ' });
  await step('Redo · #7').waitFor();
  await step('Current · #1').waitFor();
  await branch(2).getByText('From #1 · 3 steps').waitFor();
  await branch(4).getByText('From #2 · 1 step').waitFor();
  await branch(5).getByText('From #1 · 1 step').waitFor();
  const colours = await trackColours();
  assert.equal(new Set(colours).size, 5);
  const stripe = await branch(2).evaluate(el =>
    getComputedStyle(el).borderInlineStartColor);
  assert.equal(stripe, colours[0]);
  await branch(4).tap();
  await step('3 → 5').waitFor({ state: 'hidden' });
  await branch(2).tap();
  await branch(4).waitFor({ state: 'hidden' });
  await step('2 → 6').waitFor();
  await branch(5).tap();
  await branch(6).tap();
  await step('2 → 7').waitFor({ state: 'hidden' });
  await shot('tracks');
  await branch(5).tap();
  await branch(6).tap();
  await step('Redo · #7').waitFor();
  await step('Current · #1').waitFor();
  await branch(2).press('Enter');
  await branch(4).waitFor();
  assert.equal(await branch(4).getAttribute('aria-expanded'), 'false');
  await branch(4).press('Space');
  await step('3 → 5').waitFor();
  assert.deepEqual(await trackColours(), colours);
  assert.equal(await saved(), before);
  await shot('nested');
  await page.emulateMedia({ forcedColors: 'active' });
  await branch(4).getByText('From #2 · 1 step').waitFor();
  await shot('contrast');
  await page.emulateMedia({ forcedColors: 'none' });
  await step('3 → 5').getByRole('button', { name: 'Reopen' }).tap();
  await expectCount('5');
  await reload();
  await history();
  assert.deepEqual(await trackColours(), colours);
  await button('Close').tap();
  await press('Control+z');
  await expectCount('3');
  await press('Control+z');
  await expectCount('2');
  console.log('Nested forks, siblings, keyboard and touch folding, recovery OK');
}

// Sample the rendered lines between markers, including the outer track
// that runs alongside each alternative. Fit the full map in one screenshot.
async function paintedTracks() {
  const png = await page.screenshot();
  return page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const colours = {};
    for (const row of document.querySelectorAll('.cn-step[data-kind="step"]')) {
      const label = row.querySelector('.cn-step-meta').textContent;
      const id = label.match(/· #(\d+)/)[1];
      const rect = row.querySelector('.cn-line').getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      function pixel(left) {
        return Array.from(context.getImageData(left, y, 1, 1).data).join(',');
      }
      colours[id] = pixel(x);
      const style = getComputedStyle(row);
      const indent = parseFloat(style.getPropertyValue('--cn-indent'));
      colours['outer' + id] = pixel(x - indent);
    }
    return colours;
  }, png.toString('base64'));
}

function luminance(pixel) {
  const [red, green, blue] = pixel.split(',').map(channel => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

async function twoForks() {
  await page.setViewportSize({ width: 900, height: 2100 });
  await resetExample();
  // Recreate #3 → #4 → #5, #3 → #6 → #7 → #8, then #4 → #9.
  for (const value of ['3', '4', '2', '13']) {
    await countBirds(value);
  }
  await press('Control+z');
  await press('Control+z');
  await expectCount('4');
  for (const value of ['6', '7', '8']) {
    await countBirds(value);
  }
  await history();
  await step('4 → 2').getByText('Reopen').tap();
  await expectCount('2');
  await countBirds('13');
  await history();
  await step('Current · #9 from #4').waitFor();
  await shot('two-forks');
  const tracks = await paintedTracks();
  const segments = [3, 4, 5, 6, 9].map(id => tracks[id]);
  console.log('Painted lines for #3, #4, #5, #6, #9', segments);
  assert.equal(new Set(segments).size, 5);
  for (const colour of segments) {
    assert.ok(1.05 / (luminance(colour) + 0.05) >= 3, 'line against white');
  }
  // The two pairs of parallel lines should also differ in greyscale.
  assert.ok(luminance(tracks[4]) > 2 * luminance(tracks[6]));
  assert.ok(luminance(tracks[5]) > 2 * luminance(tracks[9]));
  assert.equal(tracks[6], tracks[7]);
  assert.equal(tracks[6], tracks[8]);
  assert.equal(tracks.outer5, tracks[9]);
  assert.equal(tracks.outer6, tracks[4]);

  await page.emulateMedia({ forcedColors: 'active' });
  const forced = await paintedTracks();
  assert.equal(forced.outer5, forced[9]);
  assert.equal(forced.outer6, forced[4]);
  await page.emulateMedia({ forcedColors: 'none' });
}

async function typingGroups() {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.clock.install();
  await resetExample();
  const opening = page.locator('#cn-opening');
  const original = await opening.innerText();
  await opening.tap();
  await press('Control+End');
  await type(' Red bird');
  await page.clock.fastForward(1500);
  await type(' flies');
  for (let i = 0; i < 3; i++) {
    await press('Backspace');
  }
  const partial = (await savedHistory()).entries.at(-1);
  assert.equal(partial.value.text, original + ' Red bird fl');
  await type('ew');
  const corrected = original + ' Red bird flew';
  assert.equal(await opening.innerText(), corrected);
  assert.equal((await savedHistory()).entries.length, 2);
  await page.clock.fastForward(3000);
  await type(' away');
  await reload();
  await press('Control+z');
  assert.equal(await opening.innerText(), corrected);
  await press('Control+z');
  assert.equal(await opening.innerText(), original);
  await press('Control+y');
  assert.equal(await opening.innerText(), corrected);

  // The caret now follows the correction. Moving it starts a fresh step.
  await press('Control+Home');
  await press('Delete');
  await press('Delete');
  assert.equal(await opening.innerText(), corrected.slice(2));
  await press('Control+z');
  assert.equal(await opening.innerText(), corrected);
  await press('Control+y');
  assert.equal(await opening.innerText(), corrected.slice(2));

  const code = page.getByLabel('Code note');
  const source = await code.inputValue();
  await code.focus();
  await press('Control+End');
  await type(' testt');
  await press('Backspace');
  await type('!');
  await press('ArrowLeft');
  await type('?');
  await press('Control+z');
  assert.equal(await code.inputValue(), source + ' test!');
  await press('Control+z');
  assert.equal(await code.inputValue(), source);
  await press('Control+y');
  assert.equal(await code.evaluate(el => el.selectionStart), source.length + 6);

  const caption = page.locator('#cn-caption');
  const text = await caption.innerText();
  await caption.focus();
  await press('Control+End');
  await type(' A');
  await caption.evaluate(el => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', ' bird');
    el.dispatchEvent(new ClipboardEvent('paste', {
      clipboardData, bubbles: true, cancelable: true
    }));
  });
  await type(' landed');
  await press('Control+z');
  assert.equal(await caption.innerText(), text + ' A bird');
  await press('Control+z');
  assert.equal(await caption.innerText(), text + ' A');
  await press('Control+z');
  assert.equal(await caption.innerText(), text);
  console.log('Immediate corrections, pauses, forward delete, movement and paste OK');
}

async function storageFailure() {
  await history();
  await button('Compact history…').tap();
  const stored = await page.evaluate(() => {
    const saved = localStorage.getItem('cobalt-notebook.navigation.1');
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
    return saved;
  });
  const size = await page.getByRole('listitem').count();
  await button('Compact now').tap();
  await page.getByRole('heading', { name: 'Saving paused' }).waitFor();
  await page.getByLabel('Saving paused').getByText('Close').tap();
  assert.equal(await page.getByRole('listitem').count(), size);
  await button('Close').tap();
  await press('Control+z');
  await press('Control+y');
  assert.equal(await page.evaluate(() =>
    localStorage.getItem('cobalt-notebook.navigation.1')), stored);
  await reload();
  await history();
  assert.equal(await page.getByRole('listitem').count(), size);
  await button('Close').tap();
  console.log('Failed compaction preserves memory and persisted history OK');
}

try {
  await roundTrip();
  await editorHistory();
  await immediateUndo();
  await nestedBranches();
  await storageFailure();
  await twoForks();
  await button('Close').tap();
  await typingGroups();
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
