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
const visitors = page.getByLabel('Try another value for visitors', { exact: true });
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
  await note.press('Control+End');
  await page.keyboard.insertText(' 20 visitors get in free.');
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
  await press('5 Select in note');
  await note.press('6');
  await press('Review updated note');
  await page.getByText(/No confirmed passage for ticket/).waitFor();
  await result('—');
  await page.getByLabel('Input name for 6', { exact: true }).fill('ticket');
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
  // A second wholesale replacement cannot prove the original inputs survived.
  await result('—');
  await press('Reset');
  await press('Cancel');
  await result('—');
  await press('Reset');
  await press('Reset study');
  await result('€250');
  assert.equal(await button('Reopen').count(), 0);
  await page.getByText('Offline example', {exact: true}).waitFor();
  async function select(word) {
    await page.waitForFunction(word => document.querySelector('#cn-text').value.includes(word), word);
    await note.evaluate((n, word) => {
      const start = n.value.indexOf(word);
      if (start < 0) {
        throw new Error('Missing word ' + word);
      }
      n.focus();
      n.setSelectionRange(start, start + word.length);
    }, word);
  }
  async function reset() {
    await press('Reset');
    await press('Reset study');
    await result('€250');
    await page.waitForFunction(() => document.querySelector('#cn-text').value.includes('€5 each.'));
  }
  const inputName = raw => page.getByLabel('Input name for ' + raw,
    { exact: true });
  const state = () => page.evaluate(() =>
    JSON.parse(localStorage.getItem('cobalt-notebook.calculation-study.1')));

  await page.setViewportSize({ width: 320, height: 720 });
  await select('each');
  await page.keyboard.insertText('per pair of visitors');
  await result('—');
  await page.reload();
  await press('Review updated note');
  await result('€250');
  await select('pair');
  await press('Give selection a value');
  await page.getByLabel('Input name', { exact: true }).fill('visitorsPerTicket');
  await page.getByLabel('Value', { exact: true }).fill('2');
  await page.getByLabel('Why this value?', { exact: false })
    .fill('One ticket admits two visitors.');
  await screenshot('meaning-dialog');
  await press('Confirm value');
  await page.getByText(/You interpreted “pair” as 2/).waitFor();
  await rule.fill('visitors / visitorsPerTicket * ticket - printing');
  await page.getByLabel('Assumption').fill('Each pair buys one ticket.');
  await result('−€50');
  await press('Keep calculation');
  await press('Save trial');
  await page.getByLabel('Description (optional)').fill('Pair pricing');
  await page.getByRole('dialog').getByRole('button', { name: 'Save trial' }).press('Enter');
  await page.getByText('Pair pricing').waitFor();
  await reflow();
  await screenshot('pair');
  await press('2 Select in note');
  assert.equal(await note.evaluate(n =>
    n.value.slice(n.selectionStart, n.selectionEnd)), 'pair');
  await page.keyboard.insertText('group');
  await press('Review updated note');
  await page.getByText(/No confirmed passage for visitorsPerTicket/).waitFor();
  await result('—');
  await page.reload();
  await press('Reopen');
  await press('Reopen trial');
  await result('−€50');
  await page.getByText(/You interpreted “pair” as 2/).waitFor();
  await visitors.fill('121');
  await result('−€47.5');
  await press('Restore original');
  await press('2 Select in note');
  await press('Give selection a value');
  await page.getByLabel('Value', { exact: true }).fill('3');
  await press('Confirm value');
  await result('−€150');
  await press('3 Select in note');
  await press('Give selection a value');
  await press('Remove value');
  await result('—');
  await press('Discard draft');
  await result('−€50');
  console.log('Offline interpretation, changed word, retained trial and odd count OK');

  const budget = "We're expecting 120 visitors. 20 visitors get in for free. " +
    "Tickets cost €5 per pair. The print lab will cost us €350. " +
    "How much is left for drinks?";
  await note.fill(budget);
  await press('Build by hand');
  await inputName('20').waitFor();
  await select('pair');
  await press('Give selection a value');
  await page.getByLabel('Input name', { exact: true }).fill('pair');
  await page.getByLabel('Value', { exact: true }).fill('2');
  await page.getByLabel('Why this value?', { exact: false }).fill('Local reason');
  await press('Confirm value');
  await page.getByText(/You interpreted “pair” as 2/).waitFor();
  const pair = (await state()).plan.inputs.find(input => input.meaning);
  await note.press('Control+a');
  await press('Ask an AI');
  const share = page.getByRole('checkbox', { name: /pair = 2/ });
  const preview = page.getByLabel('1. Review the brief');
  const tokenOf = text => text.match(/exact string "([^"]+)"/)[1];
  await share.waitFor();
  assert.equal(await share.isChecked(), false);
  const closed = await preview.inputValue();
  assert.doesNotMatch(closed, /pair = 2/);
  await share.press('Space');
  await page.waitForFunction(() =>
    document.querySelector('#cn-ai [readonly]').value.includes('pair = 2'));
  const published = await preview.inputValue();
  assert.match(published, /Numbers in reading order: 120, 20, 5, 350/);
  assert.doesNotMatch(published, /Local reason/);
  assert.notEqual(tokenOf(published), tokenOf(closed));
  await reflow();
  await screenshot('include-pair');
  // Keep the actual clipboard untouched while checking what Copy brief exports.
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: async text => { window.copiedBrief = text; }
    });
  });
  await press('Copy brief');
  await page.getByText('Copied', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.copiedBrief), published);
  const proposed = {
    request: tokenOf(published), names: ['visitors', 'free', 'ticket', 'printing'],
    formula: '(visitors - free) / pair * ticket - printing',
    unit: '€', assumption: 'Two paying visitors share one ticket.'
  };
  await reply.fill(JSON.stringify({ ...proposed, request: tokenOf(closed) }));
  await press('Review proposal');
  await page.getByText(/Check the request ID/).waitFor();
  await reply.fill(JSON.stringify(proposed));
  await press('Review proposal');
  await result('−€100');
  await press('Keep calculation');
  await button('Save trial').waitFor();
  await page.reload();
  await result('−€100');
  assert.deepEqual((await state()).plan.inputs.find(i => i.meaning), pair);
  await press('2 Select in note');
  assert.equal(await note.evaluate(n =>
    n.value.slice(n.selectionStart, n.selectionEnd)), 'pair');
  await note.press('Control+a');
  await press('Ask an AI');
  await share.waitFor();
  assert.equal(await share.isChecked(), false);
  assert.doesNotMatch(await preview.inputValue(), /pair = 2/);
  await share.check();
  await page.waitForFunction(() =>
    document.querySelector('#cn-ai [readonly]').value.includes('pair = 2'));
  await share.uncheck();
  await page.waitForFunction(() =>
    !document.querySelector('#cn-ai [readonly]').value.includes('pair = 2'));
  await press('Cancel');
  await result('−€100');
  console.log('Opt-in brief, request change, −€100 and local interpretation after reload OK');

  for (const [start, end] of [[0, 2], [1, 3]]) {
    await note.fill('5 5');
    await press('Build by hand');
    await inputName('5').nth(1).fill('price');
    await rule.fill('price');
    await result('5');
    const original = (await state()).plan.inputs[1];
    await note.evaluate((n, range) => {
      n.focus();
      n.setSelectionRange(...range);
    }, [start, end]);
    await note.press('Backspace');
    await result('—');
    assert.equal(await note.inputValue(), '5');
    await press('Review updated note');
    await page.getByText('Review new source', { exact: true }).waitFor();
    assert.equal(await inputName('5').inputValue(), start ? 'n1' : 'price');
    assert.equal((await state()).plan.inputs[0].id === original.id, !start);
    await result(start ? '—' : '5');
  }

  await reset();
  await select("We're expecting 120 visitors. ");
  await note.press('Control+x');
  await select('The print');
  await note.press('ArrowLeft');
  await note.press('Control+v');
  assert.match(await note.inputValue(), /^Tickets cost €5 each. We're expecting 120/);
  await press('Review updated note');
  await page.getByText(/No confirmed passage for visitors/).waitFor();
  assert.equal(await inputName('5').inputValue(), 'ticket');
  assert.equal(await inputName('350').inputValue(), 'printing');
  assert.notEqual(await inputName('120').inputValue(), 'visitors');
  await result('—');
  await screenshot('reordered');

  await reset();
  const original = await note.inputValue();
  await note.evaluate(n => n.addEventListener('beforeinput',
    e => e.preventDefault(), { once: true }));
  await note.press('Control+End');
  await note.press('x');
  assert.equal(await note.inputValue(), original);
  await result('€250');
  await note.press('y');
  await result('—');
  await note.press('Control+z');
  assert.equal(await note.inputValue(), original);
  await page.getByText('Paused', { exact: true }).first().waitFor();
  assert.equal((await state()).plan.changes, null);
  await note.press('Control+y');
  assert.equal(await note.inputValue(), original + 'y');
  await press('Review updated note');
  await page.getByText(/No confirmed passage for visitors, ticket, printing/).waitFor();
  await result('—');

  await reset();
  await note.press('Control+End');
  const session = await context.newCDPSession(page);
  await session.send('Input.imeSetComposition', {
    text: 'あ', selectionStart: 1, selectionEnd: 1
  });
  await session.send('Input.insertText', { text: 'あ' });
  assert.equal(await note.inputValue(), original + 'あ');
  await press('Review updated note');
  await page.getByText(/No confirmed passage for visitors, ticket, printing/).waitFor();
  await result('—');
  await reset();
  console.log('Duplicate deletions, cut/paste, cancel, undo/redo and CDP composition OK');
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
