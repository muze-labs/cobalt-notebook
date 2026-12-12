import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const context = await browser.newContext({ viewport: { width: 320, height: 720 } });
const page = await context.newPage();
page.setDefaultTimeout(2500);
const errors = [];
const requests = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error') {
    errors.push(message.text());
  }
});
page.on('request', request => requests.push(request.url()));

const url = new URL('../dist/index.html', import.meta.url).href;
const button = name => page.getByRole('button', { name, exact: true });
const press = async name => {
  const target = button(name);
  await target.and(page.locator(':enabled')).waitFor();
  await target.press('Enter');
};
const note = page.getByLabel('Note text');
const rule = page.getByLabel('Rule', { exact: true });
const visitors = page.getByLabel('Try another value for visitors');
const result = async answer => {
  await page.waitForFunction(value =>
    document.querySelector('output').innerText === value, answer);
};
async function reflow() {
  assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth));
}
async function screenshot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({path: process.env.SHOTS + '/' + name + '.png',
      fullPage: true });
  }
}

try {
  await page.context().setOffline(true);
  await page.goto(url);
  await result('€250');
  await visitors.fill('100');
  await result('€150');
  console.log('Cold file open through first what-if (ms)',
    Math.round(await page.evaluate(() => performance.now())));
  await press('Restore original');
  await result('€250');
  await reflow();
  await screenshot('opening');
  await page.keyboard.press('Control+Home');
  await button('Guide').focus();
  await page.keyboard.press('Enter');
  assert.ok(await page.getByRole('dialog').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await button('Guide').evaluate(b => b === document.activeElement));
  await press('120 Select in note');
  assert.equal(await note.evaluate(n =>
    n.value.slice(n.selectionStart, n.selectionEnd)), '120');
  await press('Keep calculation');
  await button('Save trial').waitFor();
  const updated = await note.inputValue() + ' 20 visitors get in free.';
  await note.fill(updated);
  await result('—');
  await page.locator('[data-simply-command=saveTrial]:disabled').waitFor();
  await press('Review updated note');
  await page.getByText('Outside the rule: n4.').waitFor();
  await page.getByLabel('Input name for 20', {exact:true}).fill('free');
  await rule.fill('(visitors - free) * ticket - printing');
  await page.getByLabel('Assumption').fill('Only paying visitors buy a ticket.');
  await result('€150');
  await press('Keep calculation');
  await button('Save trial').waitFor();
  await visitors.fill('80');
  await result('−€50');
  assert.equal(await note.inputValue(), updated);
  await press('Save trial');
  await page.getByLabel('Description (optional)').fill('A quieter opening');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.getByText('A quieter opening').waitFor();
  await reflow();
  await screenshot('saved');
  await press('Restore original');
  await result('€150');
  await page.reload();
  await result('€150');
  await note.fill(updated.replace('€5', '€6'));
  await press('Review updated note');
  await result('€250');
  await press('Keep calculation');
  await button('Save trial').waitFor();
  await press('Remove calculation');
  await press('Remove');
  assert.ok(await note.isEditable());
  assert.equal(await note.inputValue(), updated.replace('€5', '€6'));
  await press('Reopen');
  await press('Reopen trial');
  await result('−€50');
  assert.equal(await note.inputValue(), updated);
  await press('Restore original');
  await press('Ask an AI');
  await page.getByRole('dialog').waitFor();
  await press('Cancel');
  await result('€150');
  console.log('Phone, keyboard, stale assumption, trial, offline recovery OK');

  await page.setViewportSize({width: 1200, height: 860});
  const excerpt = '6 boxes & 4 pears per box. How many pears?';
  const text = 'PRIVATE 42. ' + excerpt + ' Private 12.';
  await note.fill(text);
  await note.evaluate((n, excerpt) => {
    n.focus();
    const start = n.value.indexOf(excerpt);
    n.setSelectionRange(start, start + excerpt.length);
  }, excerpt);
  await press('Ask an AI');
  await page.getByRole('dialog').waitFor();
  const prompt = await page.getByLabel('1. Review the brief').inputValue();
  assert.ok(prompt.includes(excerpt), prompt);
  assert.doesNotMatch(prompt, /private/i);
  const request = prompt.match(/exact string "([^"]+)"/)[1];
  const reply = page.getByLabel('2. Paste the JSON reply');
  const data = {
    request, names: ['boxes', 'pears'], formula: 'boxes * pears',
    unit: '', assumption: '<b>All boxes</b> are full.'
  };
  await reply.fill(JSON.stringify({...data, formula:'alert(1)'}));
  await press('Review proposal');
  await page.getByText(/Unknown input/).waitFor();
  await reply.fill(JSON.stringify(data));
  await press('Review proposal');
  await result('24');
  assert.equal(await page.getByLabel('Assumption').inputValue(), data.assumption);
  await press('Discard draft');
  await result('—');
  assert.equal(await note.inputValue(), text);
  await note.evaluate((n, excerpt) => {
    const start = n.value.indexOf(excerpt);
    n.setSelectionRange(start, start + excerpt.length);
  }, excerpt);
  await press('Build by hand');
  await page.getByText('By hand', {exact: true}).waitFor();
  await rule.fill('n1 * n2');
  await result('24');
  await press('Keep calculation');
  await button('Save trial').waitFor();
  await reflow();
  await screenshot('manual');
  await page.reload();
  await result('24');
  assert.equal(await note.inputValue(), text);
  await note.fill(text.replace('boxes', 'empty boxes'));
  await result('—');
  await press('Review updated note');
  await page.getByText('Select the updated passage to review it.').waitFor();
  await result('—');
  await note.fill(text);
  await result('24');
  await press('Reset');
  await press('Cancel');
  await result('24');
  await press('Reset');
  await press('Reset study');
  await result('€250');
  assert.equal(await button('Reopen').count(), 0);
  await page.getByText('Offline example', {exact: true}).waitFor();
  const other = await page.context().newPage();
  await other.goto(url);
  await other.getByLabel('Note text').fill('Other tab with 7 pears');
  await other.getByText('Paused', {exact: true}).first().waitFor();
  await note.fill('Keep this tab visible');
  await page.getByText(/Saving paused/).waitFor();
  assert.equal(await note.inputValue(), 'Keep this tab visible');
  await other.reload();
  assert.equal(await other.getByLabel('Note text').inputValue(),
    'Other tab with 7 pears');
  await other.close();
  assert.ok(requests.every(path => path === url));
  console.log('Wide layout, manual and synthetic assistant flows, reset, competing edit OK');
}
finally {
  if (errors.length) {
    console.error(errors);
  }
  await browser.close();
}
assert.deepEqual(errors, []);
