import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4659/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 840 } });
context.setDefaultTimeout(10000);
const errors = [];
context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const items = page => page.evaluate(() => window.solidCobaltApp.runtime.items);
const formats = page => page.locator('select[name=format]');
const offer = page => page.getByLabel('Offer this format to new notebooks');
async function ready(page) {
  await page.waitForFunction(() => {
    const state = window.solidCobaltApp?.runtime;
    return state?.items && !state.mounting && !state.busy;
  });
}
async function open(name) {
  const page = await context.newPage();
  await page.goto(new URL(name + '.html', base).href);
  await button(page, 'Select guide.css').waitFor();
  await ready(page);
  return page;
}
async function settings(page) {
  await button(page, 'More').click();
  await button(page, 'Document settings').click();
  await formats(page).waitFor();
}
async function keep(page) {
  await button(page, 'History').click();
  await button(page, 'Keep revision').click();
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  await button(dialog, 'Keep revision').click();
  await dialog.waitFor({ state: 'hidden' });
  await ready(page);
  await button(page, 'Close history').click();
}
async function use(page) {
  await button(page, 'History').click();
  const entry = page.locator('.solid-cobalt-map > li')
    .filter({ has: page.locator('[aria-current=step]') });
  const opening = context.waitForEvent('page');
  await button(entry, 'Use as template').press('Enter');
  const copy = await opening;
  await ready(copy);
  return copy;
}
async function independentSystem(source) {
  const copy = await use(source);
  await button(source, 'Close history').click();
  const content = await items(copy);
  assert(!JSON.stringify(content).includes('--ds-'));
  const css = copy.getByLabel('CSS source', { exact: true });
  const primary = copy.frameLocator('.solid-cobalt-blocks iframe').nth(1)
    .locator('.guide-primary');
  const swatch = () => primary.evaluate(node =>
    getComputedStyle(node, '::before').backgroundColor);
  const original = await swatch();
  assert.equal(original, 'rgb(152, 200, 51)');
  const names = new Set(content[1].value.css.match(/--guide-[a-z-]+/g));
  const missing = await primary.evaluate((node, names) => {
    const styles = getComputedStyle(node);
    return names.filter(name => !styles.getPropertyValue(name).trim());
  }, [...names]);
  assert.deepEqual(missing, []);
  await button(copy, 'Select component').press('Enter');
  await button(copy, 'Open CSS editor').press('Enter');
  await css.fill(':root { --guide-primary: var(--orchard-plum); }');
  await css.press('Escape');
  await copy.locator('.solid-cobalt-prose:visible').last().click();
  await copy.locator('li[data-active]:focus-within > .solid-cobalt-add').click();
  await button(copy.locator('#solid-cobalt-insert:popover-open'), 'Component').click();
  const html = copy.getByLabel('HTML source', { exact: true });
  await html.fill('<button class="orchard-button">Pick fruit</button>');
  const rules = '/* orchard.css */\n:root { --orchard-plum: #732153; }\n' +
    '.orchard-button { color: white; background: var(--orchard-plum); }';
  assert(await css.isHidden());
  await button(copy, 'Open CSS editor').click();
  await css.fill(rules);
  await css.press('Escape');
  await copy.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await context.setOffline(true);
  await copy.reload();
  await ready(copy);
  const fruit = copy.frameLocator('.solid-cobalt-blocks iframe').last()
    .getByRole('button', { name: 'Pick fruit' });
  assert.equal(await fruit.evaluate(node => getComputedStyle(node).backgroundColor),
    'rgb(115, 33, 83)');
  assert.notEqual(await swatch(), original);
  assert.equal(await swatch(), 'rgb(115, 33, 83)');
  await button(copy, 'More').click();
  const download = copy.waitForEvent('download');
  await button(copy, 'Download all CSS').click();
  const exported = await readFile(await (await download).path(), 'utf8');
  assert.equal(exported.trim(), rules);
  await context.setOffline(false);
  await copy.close();
  console.log('Independent palette and button reopened offline and exported alone');
}
try {
  const downstream = [];
  context.on('request', request => {
    if (/\/(studio|muze)\.ttl$/.test(request.url())) {
      downstream.push(request.url());
    }
  });
  const source = await open('styleguide');
  await independentSystem(source);
  assert.deepEqual(downstream, []);
  const guide = await open('studio');
  const conflict = await use(source);
  await button(source, 'Close history').click();
  await button(conflict, 'Select guide.css').press('Enter');
  const local = conflict.getByLabel('CSS source', { exact: true });
  const mine = (await local.inputValue()).replace('#ff896d', '#a72214');
  await local.fill(mine);
  await local.press('Escape');
  const originalPin = (await items(conflict))[0].templateRevision;
  await settings(guide);
  assert.equal(await formats(guide).inputValue(), 'Continuous');
  assert(!await offer(guide).isChecked());
  await button(guide, 'Close document settings').click();
  const plain = await use(guide);
  const starter = await items(plain);
  assert.equal(starter.length, 3);
  assert(!starter[0].formats && !starter[0].templateTarget);
  assert.match(starter[1].value.css, /^@import "urn:uuid:/);
  await button(plain, 'Select component').press('Enter');
  await button(plain, 'Insert copy · Project actions').click();
  await plain.frameLocator('.solid-cobalt-blocks iframe').first()
    .locator('.ds-button-primary').waitFor();
  await plain.close();
  await button(guide, 'Close history').click();
  console.log('Styles only, no inherited guide layout');
  await settings(source);
  assert(await offer(source).isChecked());
  await formats(source).selectOption({ label: 'A4' });
  await offer(source).uncheck();
  assert.equal(await formats(source).inputValue(), 'A4');
  await button(source, 'Close document settings').click();
  await button(source, 'Select guide.css').press('Enter');
  const css = source.getByLabel('CSS source', { exact: true });
  const changed = (await css.inputValue()).replace('#ff896d', '#ad2195');
  await css.fill(changed);
  await css.press('Escape');
  await keep(source);
  const child = await use(source);
  const first = await items(child);
  assert.equal(first[0].formats.length, 1);
  assert.match(first[0].stylesheet, /size: auto/);
  assert.equal(first[1].value.css, changed);
  console.log('Selected A4, passed on Continuous');
  await settings(conflict);
  await button(conflict, 'Update template').click();
  await conflict.getByText(/Both guides changed the presentation CSS/).waitFor();
  const preserved = await items(conflict);
  assert.equal(preserved[0].templateRevision, originalPin);
  assert.equal(preserved[1].value.css, mine);
  await conflict.close();
  console.log('Conflicting cover retained the previous pin and local CSS');
  const before = await items(guide);
  const shared = () => guide.evaluate(() => window.solidCobaltApp.runtime.design.stylesheet);
  const exported = await shared();
  assert(exported.includes('buttons.css') && !exported.includes('guide.css'));
  await settings(guide);
  await button(guide, 'Update template').click();
  await guide.waitForFunction(css =>
    window.solidCobaltApp.runtime.items[1].value.css === css, changed);
  await ready(guide);
  const updated = await items(guide);
  assert.notEqual(before[0].templateRevision, updated[0].templateRevision);
  assert.equal(before[1].value.data, updated[1].value.data);
  assert.deepEqual(before.slice(2), updated.slice(2));
  assert.equal(await shared(), exported);
  await guide.evaluate(() => window.solidCobaltApp.runtime.documents.pending);
  await context.setOffline(true);
  await guide.reload();
  await ready(guide);
  assert.equal((await items(guide))[1].value.css, changed);
  await guide.frameLocator('.solid-cobalt-blocks iframe').first()
    .getByRole('heading', { name: 'The DS' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Updated framing, preserved data and shared CSS, reopened offline');
}
finally {
  await browser.close();
}
