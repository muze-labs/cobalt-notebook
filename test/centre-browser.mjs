import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { readArticle } from '../experiments/centre/library.mjs';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
const url = new URL('../dist/centre.html', import.meta.url).href;
const context = await browser.newContext({
  viewport: { width: 320, height: 740 }, hasTouch: true, offline: true
});
const errors = [];
context.on('page', tab => tab.on('pageerror', e => errors.push(e.message)));
context.on('request', request => {
  if (/^https?:/.test(request.url())) {
    errors.push(request.url());
  }
});
context.setDefaultTimeout(4000);
const page = await context.newPage();
const button = name => page.getByRole('button', { name, exact: true });
const role = name => page.getByRole('combobox', { name, exact: true });
const panel = page.locator('#cn-article');
const editor = page.locator('#cn-edit');
const tasks = page.locator('.cn-task');
const stars = page.locator('.cn-favourite');
const results = page.locator('.cn-result');
const input = page.getByRole('searchbox');
const enter = name => button(name).press('Enter');
const fits = async () => {
  assert.ok(await page.evaluate(() => [document.documentElement,
    ...document.querySelectorAll('dialog[open]')].every(element =>
      element.scrollWidth <= element.clientWidth)));
};
const close = async () => {
  await enter('Close');
  await panel.waitFor({ state: 'hidden' });
};
try {
  const started = Date.now();
  await page.goto(url);
  await tasks.first().waitFor();
  await fits();
  assert.ok(await tasks.count() <= 10);
  const firstTasks = await tasks.allTextContents();
  await input.fill('save');
  await results.first().waitFor();
  assert.equal(await tasks.first().isVisible(), false);
  assert.match(await results.first().innerText(), /100% quality/);
  await results.first().tap();
  await panel.getByText('When is a file really saved?', { exact: true }).waitFor();
  console.log('Offline launch through finding and opening an article (ms)', Date.now() - started);
  await fits();
  await close();
  await page.locator('.cn-result:focus').waitFor();
  await enter('Back to home');
  await role('Reader').selectOption('Ben');
  await stars.filter({ hasText: 'Writing an error' }).waitFor();
  assert.notDeepEqual(await tasks.allTextContents(), firstTasks);
  await role('Reader').selectOption('Ada');
  await stars.filter({ hasText: 'Handing over' }).waitFor();
  assert.deepEqual(await tasks.allTextContents(), firstTasks);

  const due = tasks.filter({ hasText: 'Review a dependency update' });
  await due.tap();
  await enter('Confirm up to date');
  await panel.getByText(/Next review 15 Jun 2027/).waitFor();
  await close();
  await page.locator('[data-simply-list=tasks]:focus').waitFor();
  assert.equal(await due.count(), 0);
  const postponed = tasks.filter({ hasText: 'Keep drafts' });
  await postponed.press('Enter');
  await enter('Remind me in a month');
  await panel.waitFor({ state: 'hidden' });
  await page.reload();
  await tasks.first().waitFor();
  assert.equal(await postponed.count(), 0);
  assert.equal(await due.count(), 0);
  await enter('15 Dec 2026');
  await enter('Advance six months');
  await due.waitFor();
  await postponed.waitFor();

  await enter('New article');
  const body = 'Blackout check. <img src=x> & “read this”';
  await editor.getByLabel('Article text').fill(body);
  await page.reload();
  await editor.getByText('Recovered draft').waitFor();
  assert.equal(await editor.getByLabel('Article text').inputValue(), body);
  await fits();
  await enter('Save article');
  await panel.getByText('0% quality · General').waitFor();
  assert.equal(await panel.locator('img').count(), 0);
  await enter('Favourite');
  await panel.locator('[aria-pressed=true]').waitFor();
  await close();
  await input.fill('blackout');
  await results.filter({ hasText: 'Blackout check' }).first().tap();
  await enter('Edit article');
  await editor.getByLabel('Title').fill('Reopen after a blackout');
  await editor.getByLabel('Topic').selectOption('Engineering');
  await editor.getByLabel('Summary').fill('Find the last saved file.');
  await editor.getByRole('checkbox').check();
  await enter('Save article');
  await panel.getByText('80% quality · Engineering').waitFor();
  await panel.getByText(/Next review 15 Dec 2027/).waitFor();
  await panel.getByRole('button', { name: 'Quality criteria' }).click();
  await fits();
  await page.getByLabel('Worked example', { exact: true }).filter({ visible: true }).uncheck();
  await role('Review every').selectOption('3');
  await enter('Save criteria');
  await panel.getByText('100% quality · Engineering').waitFor();
  await panel.getByText(/Next review 15 Sept 2027/).waitFor();
  await panel.getByText('History and reviews').click();
  const [file] = await Promise.all([
    page.waitForEvent('download'), enter('Download full notebook (.ttl)')
  ]);
  const saved = readArticle(await readFile(await file.path(), 'utf8'));
  assert.equal(saved.body, body);
  assert.equal(saved.history.length, 2);
  assert.equal(saved.history[1].title, '');
  assert.equal(saved.reviews[0].by, 'Ada');
  await close();
  await page.reload();
  await stars.filter({ hasText: 'Reopen after' }).waitFor();
  await role('Reader').selectOption('Liv');
  await stars.filter({ hasText: 'Reopen after' }).waitFor({ state: 'detached' });
  await input.fill('blackout');
  await results.first().press('Enter');
  await panel.getByText(/Next review 15 Sept 2027/).waitFor();
  await enter('Edit article');
  await editor.getByLabel('Article text').fill('A revised check.');
  await enter('Save article');
  await panel.getByText('Nobody has reviewed this version yet.').waitFor();
  await close();
  await page.setViewportSize({ width: 1280, height: 850 });
  await enter('Back to home');
  await fits();
  await button(/All articles/).click();
  await results.nth(18).waitFor();

  const stale = await context.newPage();
  await stale.goto(url);
  await stale.getByRole('button', { name: 'New article' }).click();
  await stale.getByLabel('Article text').fill('Preserve this draft');
  await role('Reader').selectOption('Ben');
  await stars.filter({ hasText: 'Writing an error' }).waitFor({ state: 'attached' });
  await stale.getByRole('button', { name: 'Save article' }).click();
  await stale.getByText(/another tab/).filter({ visible: true }).waitFor();
  assert.equal(await stale.getByLabel('Article text').inputValue(), 'Preserve this draft');

  const blocked = await browser.newPage();
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Unavailable'); } });
  });
  await blocked.goto(url);
  await blocked.getByText(/Temporary examples only/).waitFor();
  await blocked.locator('.cn-task').first().waitFor();
  assert.deepEqual(errors, []);
  console.log('Personal lists, ranking, offline draft, reviews, date, rules and stale tab passed');
}
finally {
  await browser.close();
}
