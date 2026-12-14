import { strict as assert } from 'node:assert';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/navigation.html', import.meta.url).href;
const original = 'cobalt-notebook.navigation.1';
const context = await browser.newContext({ viewport: { width: 320, height: 720 }, hasTouch: true });
const page = await context.newPage();
page.setDefaultTimeout(3000);
const errors = [];
page.on('pageerror', error => {
  errors.push(error.message);
  console.error(error.message);
});
await page.context().setOffline(true);
const share = page.locator('#cn-sharing');
const send = page.locator('#cn-send');
const notes = page.locator('#cn-notes');
const button = (name, root = page) => root.getByRole('button', { name, exact: true });
const press = (name, root) => button(name, root).tap();
const saved = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
async function shot(name) {
  if (process.env.SHOTS) {
    await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  }
}
async function fit(element) {
  assert.ok(await element.evaluate(el => el.scrollWidth <= el.clientWidth));
}
async function count(value, row = 1) {
  await page.getByLabel('Count, row ' + row).tap();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(value);
  await page.keyboard.press('Enter');
}
async function switchWriter(name) {
  await Promise.all([page.waitForEvent('load'), press('Switch to ' + name)]);
  await share.waitFor();
  await fit(share);
}
async function checkSavedMessage() {
  await press('Close', share);
  await page.getByLabel('Count, row 2').tap();
  await page.keyboard.press('Enter');
  await press('Notes · 1');
  await press('Add note', notes);
  await notes.getByText('Cell B2 · 777', { exact: true }).waitFor();
  await page.getByLabel('Private message').tap();
  await page.keyboard.type('Double check the counts');
  await press('Save note');
  await press('Close', notes);
  await page.reload();
  await press('Share · Ben');
  const later = share.locator('.cn-dispatch').filter({ hasText: 'Double check the counts' });
  assert.equal(await button('Question only…', later).count(), 0);
  await press('With change…', later);
  await send.getByText(/later note is copied/).waitFor();
  const payload = async () => JSON.parse(await send.locator('pre').textContent());
  assert.equal((await payload()).part, 'B2');
  assert.equal((await payload()).text, 'Double check the counts');
  await press('Cancel', send);
  await press(/^Offer Cell B1/);
  const picker = send.getByText('Use a saved note', { exact: true });
  await picker.tap();
  await shot('chooser');
  await fit(send);
  await press(/Double check the counts/, send);
  await send.locator('.cn-excerpt').getByText(/Double check the counts/).waitFor();
  const attached = await payload();
  assert.equal(attached.text, 'Double check the counts');
  assert.equal(attached.part, 'B1');
  assert.equal(attached.target.quote, '13');
  assert.equal(attached.value, '12');
  assert.ok(!JSON.stringify(attached).includes('"777"'));
  await shot('attached');
  await picker.press('Enter');
  await button('Undo note selection', send).press('Enter');
  await page.waitForFunction(() => JSON.parse(document.querySelector('#cn-send pre')
    .textContent).text === '');
  await press('Cancel', send);
  console.log('Later question, selecting a message across cells and removing it passed');
}
async function checkDesktop(copy) {
  await page.setViewportSize({ width: 1400, height: 850 });
  const keyboard = async (name, root) => button(name, root).press('Enter');
  await share.getByText('My notebooks', { exact: true }).press('Enter');
  await Promise.all([page.waitForEvent('load'),
    share.getByRole('button', { name: /^Working copy/ }).press('Enter')]);
  await count('15');
  await keyboard('Share · Ben');
  await share.waitFor();
  await share.getByLabel('Message for a change').fill('Recount before sending.');
  await shot('desktop');
  await keyboard(/^Offer Cell B1/);
  await send.getByText(/Recount before sending/).first().waitFor();
  await keyboard('Send offer');
  await switchWriter('Ada');
  await keyboard('Close', share);
  await count('14');
  await keyboard('Share · Ada');
  const latest = share.getByRole('article').filter({ hasText: 'Recount before sending.' });
  await keyboard('Review & compare', latest);
  await notes.locator('article[data-cn-linked]').waitFor();
  await fit(notes);
  await shot('compare');
  await keyboard('Close', notes);
  await keyboard('Bring in…');
  await button('Use reference').waitFor();
  assert.ok(await button('Merge tracks').isDisabled());
  await keyboard('Use reference');
  await page.locator('#cn-review [data-simply-command=cnAcceptChanges]:enabled').waitFor();
  await keyboard('Merge tracks');
  await keyboard('Done');
  const merged = await saved(original);
  assert.equal(merged.history.entries.at(-1).author, 'https://ada.example/profile#me');
  assert.equal(merged.history.entries.at(-2).author, 'https://ben.example/profile#me');
  assert.equal(merged.history.entries.at(-1).document.B1, '15');
  assert.equal((await saved(copy)).history.entries.at(-1).value, '15');
  await keyboard('Share · Ada');
  await keyboard('Review & compare', latest);
  await notes.locator('article[data-cn-linked]').waitFor();
  assert.deepEqual(await saved(original), merged);
  await keyboard('Close', notes);
  await keyboard('Done');
  await keyboard('History');
  await shot('history');
  await keyboard('Compact history…');
  await page.getByText(/Releasing shared steps/).waitFor();
  await keyboard('Cancel', page.locator('#cn-compact'));
  await keyboard('Close', page.locator('#cn-history'));
  const other = await page.context().newPage();
  await other.goto(url);
  await other.getByRole('button', { name: 'Share · Ada' }).waitFor();
  await keyboard('Share · Ada');
  await keyboard('Share draft with Ben…');
  const amount = () => page.evaluate(() =>
    Object.keys(localStorage).filter(key => key.includes('.trial.mail.')).length);
  const sent = await amount();
  await other.getByLabel('Count, row 1').tap();
  await other.keyboard.press('Control+a');
  await other.keyboard.type('16');
  await other.keyboard.press('Enter');
  await keyboard('Share snapshot');
  await send.getByText(/Changed elsewhere/).waitFor();
  assert.equal(await amount(), sent);
  await other.close();
  console.log('Keyboard, conflict, replay, compaction warning and stale delivery passed');
}
async function checkUpdate(copy) {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.reload();
  await count('33', 3);
  await press('Share · Ada');
  await press('Share draft with Ben…');
  await send.getByText(/links to earlier snapshots/).waitFor();
  await press('Share snapshot');
  const sent = await saved(original);
  const draft = await saved(copy);
  await switchWriter('Ben');
  await button('Review update').waitFor();
  await fit(share);
  await press('Updates from Ada · 1');
  assert.ok(await button('Review update').evaluate(el => el === document.activeElement));
  await shot('update');
  await press('Review update');
  await button('Bring in…').waitFor();
  const review = await saved(copy);
  assert.equal(review.history.current, draft.history.current);
  assert.equal(review.history.entries.length, draft.history.entries.length + 1);
  assert.deepEqual(review.privateNotes, draft.privateNotes);
  assert.deepEqual(review.rows, draft.rows);
  const incoming = review.history.entries.at(-1);
  assert.equal(incoming.uid, sent.history.entries.at(-1).uid);
  await press('Bring in…');
  const dialog = page.locator('#cn-review');
  await fit(dialog);
  await dialog.getByText(/The original stays unchanged/).waitFor();
  await shot('update-review');
  assert.ok(await button('Update my copy').isDisabled());
  await press('Cancel', dialog);
  await press('Done');
  await page.reload();
  await press('Share · Ben');
  await button('Compare update · Shared update').press('Enter');
  assert.deepEqual((await saved(copy)).history, review.history);
  await button('Bring in…').press('Enter');
  await button('Keep draft', dialog.getByRole('group', { name: 'Cell B1' })).press('Enter');
  await dialog.locator('[data-simply-command=cnAcceptChanges]:enabled').waitFor();
  await button('Update my copy').press('Enter');
  await press('Done');
  const merged = await saved(copy);
  assert.equal(merged.history.entries.at(-1).parent, draft.history.current);
  assert.equal(merged.history.entries.at(-1).merged, incoming.id);
  assert.deepEqual(merged.privateNotes, draft.privateNotes);
  assert.equal(merged.received, draft.received);
  await press('Undo');
  assert.equal((await saved(copy)).history.current, draft.history.current);
  await press('Redo');
  await count('778', 2);
  await page.reload();
  await button('Share · Ben').waitFor();
  for (const [row, value] of [[1, '15'], [2, '778'], [3, '33']]) {
    assert.equal(await page.getByLabel('Count, row ' + row).inputValue(), value);
  }
  await press('Share · Ben');
  await button(/^Offer Cell B2/).waitFor();
  assert.equal(await button(/^Offer Cell B3/).count(), 0);
  await press(/^Offer Cell B1/);
  const payload = JSON.parse(await send.locator('pre').textContent());
  assert.equal(payload.base, incoming.uid);
  assert.equal(payload.target.quote, '16');
  assert.equal(payload.value, '15');
  await press('Cancel', send);
  await switchWriter('Ada');
  assert.deepEqual(await saved(original), sent);
  console.log('Update in place, conflict, private notes, undo, reload and next offer passed');
}
async function checkReset() {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.reload();
  await press('Share · Ada');
  await switchWriter('Ben');
  await press('Close', share);
  const unrelated = {
    'cobalt-notebook.calculation-study.1': 'keep',
    'cobalt-notebook.trial.unrelated': 'keep'
  };
  await page.evaluate(items => {
    Object.assign(localStorage, items);
    localStorage.setItem('cobalt-notebook.show-resolved-in-margin', 'true');
    sessionStorage.setItem('other', 'keep');
  }, unrelated);
  const records = () => page.evaluate(() => ({ ...localStorage }));
  const before = await records();
  const dialog = page.locator('#cn-reset');
  await press('Reset');
  await dialog.waitFor();
  await fit(dialog);
  await shot('reset');
  await press('Cancel', dialog);
  assert.deepEqual(await records(), before);

  await press('Reset');
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(k => k.includes('.trial.mail.'));
    localStorage.setItem(key, localStorage.getItem(key) + ' ');
  });
  const changed = await records();
  await press('Reset everything', dialog);
  await dialog.getByText(/demo changed elsewhere/).waitFor();
  assert.deepEqual(await records(), changed);

  await page.reload();
  await press('Reset');
  await Promise.all([page.waitForEvent('load'), press('Reset everything', dialog)]);
  await button('Share · Ada').waitFor();
  assert.deepEqual(await records(), unrelated);
  assert.deepEqual(await page.evaluate(() => ({ ...sessionStorage })), { other: 'keep' });
  assert.equal(await page.getByLabel('Count, row 1').inputValue(), '2');
  await press('Share · Ada');
  await share.getByText('Nothing received yet.').waitFor();
  await switchWriter('Ben');
  await share.getByText('Nothing received yet.').waitFor();
  console.log('Full demo reset, cancellation, stale inbox and unrelated data passed');
}
try {
  const start = Date.now();
  await page.goto(url);
  await count('13');
  await shot('phone');
  await press('Share · Ada');
  await fit(share);
  await press('Share draft with Ben…');
  await fit(send);
  await press('Share snapshot');
  await share.getByText('Delivered to Ben on this device.').waitFor();
  console.log('Offline file open through sharing a revision (ms)', Date.now() - start);
  const initial = await saved(original);
  await switchWriter('Ben');
  await shot('inbox');
  await Promise.all([page.waitForEvent('load'), press('Continue in my copy')]);
  await button('Share · Ben').waitFor();
  const slot = await page.evaluate(() => sessionStorage.getItem('cobalt-notebook.trial.Ben.'));
  const copy = 'cobalt-notebook.trial.Ben.' + slot;
  assert.equal((await saved(copy)).history.entries.length, 1);
  await page.getByLabel('Count, row 1').tap();
  await page.keyboard.press('Enter');
  await press('Notes');
  await press('Add note', notes);
  await notes.getByText('Cell B1 · 13', { exact: true }).waitFor();
  await page.getByLabel('Private message').tap();
  await page.keyboard.type('One heron flew back?');
  await press('Save note');
  await press('Close', notes);
  await count('777', 2);
  await press('Share · Ben');
  await button('Question only…').waitFor();
  assert.equal(await button('With change…').count(), 0);
  await press(/^Offer Cell B2/);
  await send.getByText('Use a saved note', { exact: true }).tap();
  await press(/One heron flew back/, send);
  await send.locator('.cn-excerpt').getByText(/One heron flew back/).waitFor();
  const otherCount = JSON.parse(await send.locator('pre').textContent());
  assert.equal(otherCount.part, 'B2');
  assert.equal(otherCount.target.part, 'B2');
  assert.equal(otherCount.target.quote, '17');
  assert.equal(otherCount.text, 'One heron flew back?');
  assert.equal(otherCount.value, '777');
  await press('Cancel', send);
  await press('Close', share);
  await count('12');
  await press('Share · Ben');
  await share.waitFor();
  await shot('changes');
  await press('With change…');
  await shot('preview');
  const data = await send.locator('pre').textContent();
  assert.ok(data.includes('One heron flew back?'));
  assert.ok(!data.includes('"777"'));
  await press('Cancel', send);
  await checkSavedMessage();
  await press(/^Offer Cell B1/);
  await send.getByText('Use a saved note', { exact: true }).tap();
  await press(/One heron flew back/, send);
  await send.locator('.cn-excerpt').getByText(/One heron flew back/).waitFor();
  await press('Send offer');
  const independent = await saved(copy);
  assert.deepEqual(await saved(original), initial);
  await switchWriter('Ada');
  await shot('offers');
  await press('Review & compare');
  await notes.waitFor();
  await shot('note');
  assert.match(await notes.innerText(), /One heron flew back/);
  const review = await saved(original);
  assert.equal(review.history.current, 2);
  assert.equal(review.history.entries.length, 3);
  assert.ok(!JSON.stringify(review).includes('"777"'));
  assert.equal(review.privateNotes.threads[0].author, 'https://ben.example/profile#me');
  await press('Close', notes);
  await press('Bring in…');
  await press('Merge tracks');
  await press('Done');
  await press('Notes · 1');
  await press('Reply', notes);
  await page.getByLabel('Private message').tap();
  await page.keyboard.type('Keep this reply private.');
  await press('Post reply');
  await press('Reply', notes);
  await page.getByLabel('Private message').tap();
  await page.keyboard.type('Agreed. Counted once.');
  await press('Post reply');
  await press('Resolve here');
  await press('Close', notes);
  await press('Share · Ada');
  await share.getByText('2 saved replies · Resolution · Merged changes').waitFor();
  await shot('inbox-replies');
  await press('Share reply or resolution…');
  assert.ok(await button('Send response').isDisabled());
  await press('Agreed. Counted once.', send);
  await send.getByLabel('Resolution · Merged changes').check();
  await send.getByLabel('Include Cell B1 ·').check();
  await fit(send);
  await shot('response');
  await page.waitForFunction(() => {
    const payload = JSON.parse(document.querySelector('#cn-send pre').textContent);
    return payload.resolved && payload.result !== undefined;
  });
  const answer = JSON.parse(await send.locator('pre').textContent());
  assert.equal(answer.text, 'Agreed. Counted once.');
  assert.equal(answer.resolved, true);
  assert.equal(answer.result, '12');
  assert.equal(answer.step, (await saved(original)).history.entries.at(-1).uid);
  await press('Send response');
  await share.getByText(/1 response sent/).waitFor();
  await switchWriter('Ben');
  assert.ok(!(await share.innerText()).includes('Keep this reply private.'));
  await share.getByText(/Agreed. Counted once/).waitFor();
  assert.deepEqual(await saved(copy), independent);
  await press('Start separate work…');
  await Promise.all([page.waitForEvent('load'), press('Create notebook')]);
  await press('Share · Ben');
  await share.getByText(/From Ada ·/).first().waitFor();
  await shot('fork');
  assert.deepEqual(await saved(copy), independent);
  await fit(share);
  await checkDesktop(copy);
  await checkUpdate(copy);
  await checkReset();
  assert.deepEqual(errors, []);
  console.log('Private drafts, selective offer, review, merge, response and separate work OK');
}
catch (error) {
  await shot('failed');
  console.log((await page.locator('dialog[open]').allInnerTexts()).join(' ').slice(-700));
  throw error;
}
finally {
  await browser.close();
}
