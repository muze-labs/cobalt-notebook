import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';


const root = resolve(process.argv[2], 'www');
const files = new Map();
const collections = Boolean(process.env.COLLECTIONS);
const pod = process.env.TRIAL_POD;
if (pod) {
  assert.match(pod, /^http:\/\/127\.0\.0\.1:\d+\/$/);
}
const filename = 'budget-' + crypto.randomUUID().slice(-8) + '.ttl';
let saved;
let network;
const types = {
  '.wasm': 'application/wasm', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.ttl': 'text/turtle', '.svg': 'image/svg+xml'
};
let origin;
let online = true;
let writes = 0;
const notebookWrites = [];
const markdownPath = '/assets/notebook/blocks/markdown.min.js';
let downloads = 0;
let runtimeDownloads = 0;
let runtimeOnline = true;
let damageModule = false;
let untrustedRequests = 0;
const server = createServer(async (request, response) => {
  const { pathname, href } = new URL(request.url, origin);
  response.setHeader('Cache-Control', 'no-store');
  // Count both normal browser and offline worker requests.
  if (pathname === '/unknown-editor.js') {
    untrustedRequests++;
  }
  if (/\/(calculate\.js|emscripten-module\.wasm)$/.test(pathname)) {
    if (!online || !runtimeOnline) {
      response.writeHead(503).end();
      return;
    }
    runtimeDownloads++;
  }
  if (!online && pathname === '/assets/notebook/blocks/syntax.min.js') {
    response.writeHead(503).end();
    return;
  }
  if (pathname === markdownPath) {
    if (!online) {
      response.writeHead(503).end();
      return;
    }
    downloads++;
    if (damageModule) {
      response.writeHead(200, { 'Content-Type': 'text/javascript' })
        .end('throw new Error("test: corrupted module executed");');
      return;
    }
  }
  if (pathname === '/seed') {
    response.end('<!doctype html><title>Fixture</title>');
    return;
  }
  if (pathname === '/profile' || pathname === '/other' ||
      pathname === '/prefs' || pathname.startsWith('/storage/')) {
    if (!online) {
      response.writeHead(503).end();
      return;
    }
    response.setHeader('Content-Type', 'text/turtle');
    if (pathname === '/profile' || pathname === '/other') {
      const preference = collections
        ? `<${href}#me> <http://www.w3.org/ns/pim/space#preferencesFile> <${origin}/prefs>.`
        : '';
      response.end(`${preference}<${href}#me> <http://www.w3.org/ns/pim/space#storage>
        <${pod || origin + '/storage/' }>.`);
      return;
    }
    if (pathname === '/storage/' || pathname === '/storage/Projects/') {
      const ldp = 'http://www.w3.org/ns/ldp#';
      const projects = origin + '/storage/Projects/';
      const folder = collections && pathname === '/storage/'
        ? `<${href}> <${ldp}contains> <${projects}>. <${projects}> a <${ldp}BasicContainer>.`
        : '';
      response.end(`<${href}> a <${ldp}BasicContainer>.\n` + folder +
        [...files.keys()].filter(file => new URL('./', file).href === href)
          .map(file =>
            `<${href}> <${ldp}contains> <${file}>. <${file}> a <${ldp}Resource>.`
          ).join('\n'));
      return;
    }
    const file = files.get(href);
    if (request.method === 'PUT') {
      if (pathname.startsWith('/storage/notebook-') && !pathname.includes('collection')) {
        notebookWrites.push({ href, time: performance.now() });
      }
      const allowed = file ? request.headers['if-match'] === file.etag
        : request.headers['if-none-match'] === '*';
      if (!allowed) {
        response.writeHead(412).end();
        return;
      }
      const chunks = [];
      for await (const chunk of request) {
        chunks.push(chunk);
      }
      const etag = '"' + ++writes + '"';
      files.set(href, { etag, body: Buffer.concat(chunks).toString() });
      response.writeHead(201, { ETag: etag }).end();
      return;
    }
    if (file) {
      response.writeHead(200, { ETag: file.etag }).end(file.body);
    }
    else {
      response.writeHead(404).end();
    }
    return;
  }
  try {
    const path = resolve(root, '.' + pathname +
      (pathname.endsWith('/') ? 'index.html' : ''));
    assert(path.startsWith(root + '/'));
    const bytes = await readFile(path);
    const compress = process.env.GZIP &&
      request.headers['accept-encoding']?.includes('gzip');
    if (compress) {
      response.setHeader('Content-Encoding', 'gzip');
    }
    response.writeHead(200, {
      'Content-Type': types[extname(path)] || 'application/octet-stream'
    }).end(compress ? gzipSync(bytes) : bytes);
  }
  catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome'
});
let page;
const errors = [];
const editor = () => page.getByRole('textbox', { name: 'Markdown source' });
const prose = () => page.getByRole('textbox', { name: 'Rich text block' });
const title = () => page.getByLabel('Notebook title');
const preview = () => page.getByRole('region', { name: 'Markdown preview' });
const button = name => page.getByRole('button', { name, exact: true });
async function insert(kind) {
  const marker = page.locator('li[data-active]:focus-within > .solid-cobalt-add');
  await marker.tap();
  const menu = page.locator('#solid-cobalt-insert:popover-open');
  await menu.waitFor();
  await menu.evaluate(el => Promise.all(el.getAnimations()
    .map(animation => animation.finished)));
  const trigger = await page.locator('li[data-active] > .solid-cobalt-add').boundingBox();
  const popup = await menu.boundingBox();
  assert(Math.min(Math.abs(popup.y - trigger.y - trigger.height),
    Math.abs(trigger.y - popup.y - popup.height)) < 3, 'menu beside active +');
  await page.screenshot({path: resolve(root, '../insert.png')});
  await button(kind).tap();
}
async function more(command) {
  if (!await page.locator('#solid-cobalt-more:popover-open').count()) {
    await button('More').tap();
  }
  await button(command).tap();
}
async function saveHere() {
  await button('Save to Pod').tap();
  await button('Save here').tap();
}
async function waitForDraft() {
  await page.waitForFunction(() => solidCobaltApp.runtime.documents?.dirty);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
}
async function waitForSave(address = '') {
  await page.waitForFunction(expected => {
    const { documents, busy, syncing } = solidCobaltApp.runtime;
    return !busy && !syncing && !documents.dirty && documents.url &&
      (!expected || documents.url === expected);
  }, address);
  assert.equal(await page.getByText('Saved on Pod').count(), 0);
}
async function checkHistoryBar(overlay) {
  const panel = page.getByRole('complementary', { name: 'History' });
  const actions = panel.getByRole('group', { name: 'History actions' });
  const bar = await actions.boundingBox();
  assert(Math.abs(bar.y + bar.height - page.viewportSize().height) < 1);
  assert(await actions.evaluate(el => {
    const style = getComputedStyle(el);
    return style.borderRightWidth === '1px' && style.borderRightColor === 'rgb(0, 0, 0)';
  }));
  const buttons = actions.getByRole('button');
  assert.deepEqual(await buttons.evaluateAll(items =>
    items.map(item => item.textContent.trim())), ['Undo', 'Redo', 'Keep', 'Compact']);
  assert(await buttons.evaluateAll(items => items.every(item => {
    const icon = item.querySelector('svg');
    return icon?.getBBox().width > 0 && item.offsetHeight >= 44 &&
      item.offsetWidth >= 44;
  })));
  const notebook = page.getByRole('navigation', { name: 'Notebook' });
  if (overlay) {
    assert(await notebook.evaluate(el => Boolean(el.closest('[inert]'))));
    const behind = await notebook.boundingBox();
    assert(bar.y < behind.y + behind.height && bar.x + bar.width < behind.width);
  }
  else {
    const main = await notebook.boundingBox();
    assert.equal(bar.y, main.y);
    assert.equal(bar.height, main.height);
    assert(Math.abs(main.x - bar.x - bar.width) < 2);
  }
}

async function historyPanel() {
  await button('History').tap();
  const sidebar = page.getByRole('complementary', { name: 'History' });
  await sidebar.waitFor();
  await sidebar.evaluate(el => Promise.all(el.getAnimations()
    .map(animation => animation.finished)));
}
async function keep(keyboard = false, description = '') {
  await historyPanel();
  const panel = page.getByRole('complementary', { name: 'History' });
  const pane = panel.locator('.solid-side-content');
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  const field = dialog.getByRole('textbox', { name: 'Description (optional)' });
  const trigger = panel.getByRole('button', { name: 'Keep revision' });
  const submit = dialog.getByRole('button', { name: 'Keep revision' });
  const offset = await pane.evaluate(el => {
    el.scrollTop = 34;
    return el.scrollTop;
  });
  if (description) {
    await trigger.tap();
    await field.fill('Cancelled note');
    await dialog.getByRole('button', { name: 'Cancel' }).tap();
    await dialog.waitFor({ state: 'hidden' });
    assert(await panel.isVisible());
    assert.equal(await panel.locator('[data-kept]').count(), 0);
  }
  if (keyboard) {
    await trigger.press('Enter');
  }
  else {
    await trigger.tap();
  }
  await field.waitFor();
  assert(await field.evaluate(el => el === document.activeElement));
  assert.equal(await field.inputValue(), '');
  if (description) {
    await field.fill(description);
    await dialog.evaluate(el => Promise.all(el.getAnimations()
      .map(animation => animation.finished)));
    await page.screenshot({ path: resolve(root, '../keep-dialog.png') });
  }
  if (keyboard) {
    await page.keyboard.press('Tab');
    assert(await submit.evaluate(el => el === document.activeElement));
    await page.keyboard.press('Enter');
  }
  else {
    await submit.tap();
  }
  await dialog.waitFor({ state: 'hidden' });
  await panel.locator('[aria-current=step][data-kept]').waitFor();
  await panel.locator('[data-simply-command=solidCobaltKeep]:focus').waitFor();
  assert.equal(await pane.evaluate(el => el.scrollTop), offset);
  if (description) {
    assert.equal(await panel.getByText(description, { exact: true }).count(), 1);
    await page.screenshot({ path: resolve(root, '../kept.png') });
  }
  await button('Close history').tap();
}
async function open(measure = false, start = true, hasTouch = true) {
  // A borrowed tab must outlive the one that opened it.
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 }, hasTouch
  });
  page = await context.newPage();
  page.on('pageerror', error => {
    errors.push(error.message);
    console.error(error.stack);
  });
  page.on('response', response => {
    if (response.ok() && response.request().method() === 'PUT' &&
        response.url().endsWith('/' + filename)) {
      saved = response.request().postData();
    }
  });
  page.setDefaultTimeout(7500);
  await page.goto(origin + '/seed');
  await page.evaluate(() => {
    localStorage.setItem('solid-apps.webId', location.origin + '/profile#me');
  });
  if (measure) {
    network = await page.context().newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150,
      downloadThroughput: 50 * 1024, uploadThroughput: 25 * 1024
    });
    page.setDefaultTimeout(60000);
  }
  await page.goto(origin + '/notebook/');
  if (start) {
    await newNotebook();
  }
}
async function newNotebook() {
  const create = page.getByRole('link', { name: 'New notebook' });
  await create.waitFor();
  await checkWidth();
  console.log('Collection ready', await page.evaluate(() => Math.round(performance.now())));
  await page.screenshot({path: resolve(root, '../overview.png')});
  await create.tap();
  await prose().first().waitFor();
}
async function checkWidth() {
  assert(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth));
}
async function evictMarkdown() {
  // A browser can evict an optional resource while retaining IndexedDB.
  const removed = await page.evaluate(async path => {
    for (const name of await caches.keys()) {
      if (await (await caches.open(name)).delete(path)) {
        return true;
      }
    }
    return false;
  }, markdownPath);
  assert(removed);
}

async function exerciseUnknownBlock() {
  const unknown = origin + '/unknown-editor.js';
  const file = files.get(origin + '/storage/' + filename);
  const body = file.body.replaceAll('cn:kind cn:markdown', 'cn:kind <' + unknown + '>');
  assert(body.includes(unknown));
  const other = 'unknown.ttl';
  files.set(origin + '/storage/' + other, { body, etag: '"unknown"' });
  await page.context().close();
  await open();
  const before = downloads;
  await more('Open…');
  const picker = page.frameLocator('.muze-solid-ui-capability-frame');
  await picker.locator('[data-simply-command=selectResource]')
    .filter({ hasText: other }).tap();
  const fallback = page.getByRole('region', { name: 'Read-only block' });
  await fallback.getByText('Unavailable block · ' + unknown).waitFor();
  await prose().first().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' updated');
  await saveHere();
  await waitForSave();
  await page.reload();
  await fallback.getByText('Unavailable block · ' + unknown).waitFor();
  assert.match(await prose().first().innerText(), /updated/);
  assert.equal(untrustedRequests, 0);
  assert.equal(downloads, before);
  console.log('Unregistered type retained without loading code');
}

async function exerciseModules() {
  await page.context().close();
  await open();
  const before = downloads;
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(downloads, before);
  await prose().tap();
  await page.keyboard.insertText('Before');
  await insert('Markdown');
  await editor().fill('## Stored');
  await keep();
  await page.getByText(/Current · Kept revision 1/).waitFor({ state: 'attached' });
  assert.equal(downloads, before + 1);
  await button('Remove Markdown block').tap();
  await editor().waitFor({ state: 'hidden' });
  await keep();
  await page.getByText(/Current · Kept revision 2/).waitFor({ state: 'attached' });
  await evictMarkdown();
  await page.reload();
  await prose().waitFor();
  await historyPanel();
  await page.locator('.solid-cobalt-map > li').filter({ hasText: 'Kept revision 1' })
    .getByRole('button', { name: 'Compare' }).tap();
  await page.getByRole('region', { name: 'Read-only version' })
    .getByText('## Stored', { exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Compare' }).waitFor();
  assert.equal(downloads, before + 1, 'old revisions do not need an editor');
  await button('Close comparison').tap();
  await historyPanel();
  await page.locator('.solid-cobalt-map > li').filter({ hasText: 'Kept revision 1' })
    .getByRole('button', { name: 'Continue' }).tap();
  await editor().waitFor();
  assert.equal(downloads, before + 2, 'continuing an old revision needs its editor');
  await evictMarkdown();
  online = false;
  await page.context().setOffline(true);
  await page.reload();
  const fallback = page.getByRole('region', { name: 'Read-only block' });
  await fallback.getByText('## Stored', { exact: true }).waitFor();
  await checkWidth();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' offline');
  await waitForDraft();
  await page.keyboard.press('ArrowRight');
  await page.locator('.solid-cobalt-unavailable:focus').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.solid-cobalt-prose:focus').waitFor();
  await keep();
  await page.getByText(/Current · Kept revision 3/).waitFor({ state: 'attached' });
  await page.context().setOffline(false);
  online = true;
  damageModule = true;
  await page.reload();
  await fallback.getByText('## Stored', { exact: true }).waitFor();
  assert.equal(await prose().innerText(), 'Before offline');
  damageModule = false;
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '## Stored');
  assert.equal(await prose().innerText(), 'Before offline');
  assert.equal(downloads, before + 4, 'failed integrity check is never cached');
  console.log('Deferred history, unavailable blocks, movement, recovery and retry passed');
  if (!pod) {
    await exerciseUnknownBlock();
  }
}

async function exerciseCollections() {
  const link = name => page.getByRole('link', { name, exact: true });
  const create = () => link('New notebook');
  const options = () => button('Options').tap();
  const close = () => page.getByRole('dialog').last().getByRole(
    'button', { name: 'Close dialog' }).click();
  const notebooks = () => button('Notebooks').tap();
  const member = () => page.locator('[data-muze-solid-collection-entry]')
    .filter({ hasText: 'Reading notes' });
  await open(Boolean(process.env.MEASURE), false);
  await create().waitFor();
  console.log('Default collection', await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    return { milliseconds: Math.round(performance.now()), requests: entries.length,
      bytes: entries.reduce((sum, item) => sum + item.transferSize, 0) };
  }));
  const collection = [...files.keys()].find(url => url.includes('notebook-collection-'));
  assert(collection);
  assert(files.get(origin + '/prefs').body.includes(new URL(collection).pathname.split('/').pop()));
  await page.locator('.solid-toast:visible').waitFor({state: 'hidden'});
  await page.screenshot({path: resolve(root, '../default.png')});
  if (network) {
    await create().tap();
    await title().tap();
    await page.keyboard.insertText('First edit');
    assert.equal(await title().innerText(), 'First edit');
    console.log('From cold default through first edit', await page.evaluate(
      () => Math.round(performance.now())));
    assert.deepEqual(errors, []);
    return;
  }
  await options();
  const header = page.getByRole('dialog').locator('.solid-dialog-header');
  await header.waitFor();
  await header.evaluate(el => Promise.all(el.closest('dialog').getAnimations()
    .map(animation => animation.finished)));
  assert((await header.locator('button').boundingBox()).height <= 45);
  await page.screenshot({path: resolve(root, '../options.png')});
  await close();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await button('Categories').tap();
  await page.locator('.solid-cobalt-categories button:focus').waitFor();
  const category = page.getByRole('dialog', { name: 'New category' });
  await button('New category').press('Enter');
  await category.locator('input:focus').waitFor();
  await page.keyboard.press('Escape');
  await category.waitFor({ state: 'hidden' });
  await page.locator('.solid-cobalt-categories button:focus').waitFor();
  await button('New category').tap();
  await category.getByLabel('Category name').fill('Study');
  await button('Add category').click();
  await category.waitFor({ state: 'hidden' });
  await page.locator('[data-muze-solid-collection-category]').filter({hasText:'Study'})
    .waitFor({state:'attached'});
  await page.locator('.solid-toast:visible').waitFor({state: 'hidden'});
  await page.screenshot({path: resolve(root, '../categories.png')});
  await link('Study').tap();
  await create().tap();
  await title().tap();
  await page.keyboard.insertText('Reading notes');
  assert.equal(await title().innerText(), 'Reading notes');
  await prose().tap();
  await page.keyboard.insertText('Useful passage');
  await insert('Markdown');
  await editor().fill('## Sources');
  await saveHere();
  await waitForSave();
  const memberUrl = page.url();
  const address = new URLSearchParams(new URL(memberUrl).hash.slice(1)).get('document');
  assert(address && files.has(address));
  assert(files.get(collection).body.includes('Reading notes'));
  assert(!files.get(collection).body.includes('Useful passage'));
  await notebooks();
  await member().waitFor();
  await button('Categories for Reading notes').tap();
  const membership = page.locator('.muze-solid-notebook-entry-dialog[open]');
  const check = name => membership.getByRole('checkbox', { name });
  await check('Study').waitFor();
  assert(await check('Study').isChecked());
  await membership.getByRole('button', { name: 'New category' }).tap();
  await category.getByLabel('Category name').fill('Travel');
  await category.getByLabel('Category name').press('Enter');
  await category.waitFor({ state: 'hidden' });
  await check('Travel').waitFor();
  await check('Travel').press('Space');
  await page.waitForFunction(() => !solidCobaltApp.runtime.collectionEdit);
  assert(await check('Travel').isChecked());
  await page.screenshot({path: resolve(root, '../checklist.png')});
  await membership.getByRole('button', { name: 'Close dialog' }).click();
  await membership.waitFor({state: 'hidden'});
  await page.context().setOffline(true);
  await page.reload();
  await member().tap();
  await more('Categories…');
  assert(await check('Study').isChecked());
  assert(await check('Travel').isChecked());
  await check('Travel').tap();
  await page.waitForFunction(() => !solidCobaltApp.runtime.collectionEdit);
  assert(!await check('Travel').isChecked());
  assert(await check('Study').isChecked());
  await page.keyboard.press('Escape');
  await membership.waitFor({state: 'hidden'});
  await page.context().setOffline(false);
  // Re-establish the test host's public session after the offline launch.
  await page.reload();
  await editor().waitFor();
  await notebooks();
  assert.equal(await page.locator('.muze-solid-collection-browser-heading')
    .innerText(), 'Study');
  await page.locator('.solid-toast:visible').waitFor({state: 'hidden'});
  await page.screenshot({path: resolve(root, '../study.png')});
  await options();
  await page.getByLabel('Find notebook').fill('missing');
  await member().waitFor({state:'hidden'});
  await page.getByLabel('Find notebook').fill('Reading');
  // Wait for both rows. SimplyFlow updates the reused creation row
  // and its new neighbour in separate bindings.
  await page.waitForFunction(() => {
    const rows = document.querySelectorAll('.muze-solid-collection-browser-link[data-muze-solid-collection-entry]');
    return rows.length === 2 && rows[0].innerText.includes('Reading notes') &&
      rows[1].innerText.includes('New notebook');
  });
  await member().waitFor();
  await close();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await member().press('Enter');
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '## Sources');
  await page.goBack();
  await member().waitFor();
  await page.goForward();
  await editor().waitFor();
  const original = files.get(address);
  await button('Save to Pod').tap();
  await page.getByRole('dialog', { name: 'Save to Pod' }).evaluate(dialog =>
    Promise.allSettled(dialog.getAnimations().map(item => item.finished)));
  await page.screenshot({path: resolve(root, '../save-choices.png')});
  await button('Choose name and folder…').tap();
  const save = page.frameLocator('.muze-solid-ui-capability-frame');
  const name = save.locator('#muze-solid-files-save input[name=name]');
  await name.waitFor();
  assert.equal(await name.inputValue(), 'Reading notes.ttl');
  await save.locator('[data-simply-command=selectResource]')
    .filter({ hasText: 'Projects' }).tap();
  await save.getByRole('navigation', { name: 'Folder location' })
    .getByText('Projects').waitFor();
  await name.fill('Study notes.ttl');
  await save.locator('button[form=muze-solid-files-save]').tap();
  const copy = origin + '/storage/Projects/Study%20notes.ttl';
  await waitForSave(copy);
  assert(files.has(copy));
  assert.equal(files.get(address), original);
  assert(!files.get(collection).body.includes('Study%20notes'));
  await notebooks();
  await member().tap();
  await waitForSave(address);
  await page.context().close();
  await open(false, false);
  await member().waitFor();
  // A fresh device with a cached list has no document text yet.
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await member().tap();
  await page.locator('.solid-toast:visible:has(.solid-progress[hidden])').waitFor();
  assert.equal(await editor().count(), 0);
  await page.context().setOffline(false);
  await member().tap();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '## Sources');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await editor().tap();
  await editor().fill('Local notes');
  await waitForDraft();
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Local notes');
  await page.context().setOffline(false);
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Local notes');
  const remote = files.get(address);
  remote.body = remote.body.replaceAll('## Sources', 'Remote notes');
  remote.etag = '"another-writer"';
  await saveHere();
  await page.locator('.solid-toast').getByText(/The Pod copy changed/).waitFor();
  assert(files.get(address).body.includes('Remote notes'));
  await notebooks();
  await options();
  await button('Actions for Reading notes').click();
  await button('Reload file (retain local drafts)').click();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Remote notes');
  await notebooks();
  await member().tap();
  const chooser = page.getByRole('dialog', { name: 'Working copies' });
  await chooser.waitFor();
  await chooser.evaluate(async dialog => {
    await Promise.allSettled(dialog.getAnimations().map(item => item.finished));
  });
  await chooser.getByRole('button', { name: /Local changes/ }).focus();
  await checkWidth();
  await page.locator('.solid-toast:visible').waitFor({state: 'hidden'});
  await page.screenshot({path: resolve(root, '../choice.png')});
  await chooser.getByRole('button', { name: /Local changes/ }).click();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Local notes');
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Local notes');
  await notebooks();
  await options();
  await button('Actions for Reading notes').click();
  await button('Remove from collection (keep file)').click();
  await member().waitFor({state:'hidden'});
  await button('Sync / retry').click();
  await page.getByText('Collection saved on the Pod.').first().waitFor();
  await close();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert(files.has(address));
  await page.context().close();
  await open(false, false);
  await create().waitFor();
  assert.equal(await member().count(), 0);
  await page.goto(origin + '/notebook/#resource=' + encodeURIComponent(address));
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Remote notes');
  await notebooks();
  await create().waitFor();
  assert.equal(await member().count(), 0);
  await options();
  await button('Add current notebook').click();
  await member().waitFor();
  await close();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.setViewportSize({width: 1080, height: 800});
  await page.emulateMedia({ colorScheme: 'dark' });
  await checkWidth();
  assert((await button('Categories').boundingBox()).x < 16);
  await button('Categories').click();
  await page.locator('.solid-cobalt-categories button:focus').waitFor();
  await page.screenshot({path: resolve(root, '../collection-desktop.png')});
  const originalDefault = files.get(origin + '/prefs').body;
  await options();
  await button('Create collection').click();
  const picker = page.frameLocator('.muze-solid-ui-capability-frame');
  await picker.locator('#muze-solid-files-save input[name=name]').fill('extra.ttl');
  await picker.locator('button[form=muze-solid-files-save]').click();
  await page.getByRole('dialog', { name: 'Collection options' }).waitFor({ state: 'hidden' });
  await member().waitFor({state:'hidden'});
  assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1))
    .get('resource'), origin + '/storage/extra.ttl');
  await options();
  await button('Sync / retry').click();
  await page.getByText('Collection saved on the Pod.').first().waitFor();
  await button('Open collection').click();
  await picker.locator('[data-simply-command=selectResource]').first().waitFor();
  const frameHost = page.locator('.muze-solid-ui-capability-dialog[open]');
  const frameTitle = frameHost.getByRole('heading', { name: 'Open collection' });
  assert.equal(await frameTitle.evaluate(el => getComputedStyle(el).fontSize), '20px');
  assert((await frameHost.locator('.solid-corner-button').boundingBox()).height <= 45);
  await frameHost.evaluate(el => Promise.all(el.getAnimations({subtree: true})
    .filter(animation => animation.effect.getTiming().iterations === 1)
    .map(animation => animation.finished.catch(() => {}))));
  await page.screenshot({ path: resolve(root, '../picker.png') });
  const basename = new URL(collection).pathname.split('/').pop();
  await picker.locator('[data-simply-command=selectResource]')
    .filter({ hasText: basename }).click();
  await page.getByRole('dialog', { name: 'Collection options' }).waitFor({ state: 'hidden' });
  await member().waitFor();
  assert.equal(files.get(origin + '/prefs').body, originalDefault);
  await page.goBack();
  await member().waitFor({state:'hidden'});
  await page.goForward();
  await member().waitFor();
  await page.setViewportSize({width: 320, height: 640});
  await checkWidth();
  await member().press('Enter');
  await editor().waitFor();
  await checkWidth();
  assert.equal(await editor().inputValue(), 'Remote notes');
  await page.setViewportSize({ width: 720, height: 1280 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.evaluate(() => {
    document.documentElement.style.zoom = '200%';
  });
  await checkWidth();
  const commands = page.getByRole('navigation', { name: 'Notebook', exact: true });
  const accessible = await commands.ariaSnapshot();
  assert.match(accessible, /button "Notebooks"/i);
  assert.match(accessible, /button "Save to Pod"/i);
  await button('Notebooks').press('Enter');
  await member().waitFor();
  await member().and(page.locator(':focus')).waitFor({ timeout: 2000 });
  await checkWidth();
  await page.screenshot({path: resolve(root, '../zoom.png')});
  console.log('200% CSS zoom, forced colours and keyboard return passed');
  console.log('Collection switching, Back, Forward and direct file re-entry passed');
  await page.context().close();
  const preference = files.get(origin + '/prefs');
  const current = files.get(collection);
  files.delete(collection);
  const before = writes;
  await open(false, false);
  await page.locator('.solid-toast:visible:has(.solid-progress[hidden])').waitFor();
  assert.equal(writes, before, 'do not replace an unavailable default');
  assert.equal(files.get(origin + '/prefs'), preference);
  files.set(collection, current);
  await page.reload();
  await create().waitFor();
  await page.locator('.solid-toast:visible').waitFor({ state: 'hidden' });
  console.log('Missing default preserved and recovered');
  assert.deepEqual(errors, []);
  console.log('Default, category, search, fresh device, conflict, choice and reference passed');
}

async function checkPivotReach() {
  // A locator tap would scroll the target into view and hide the bug.
  const strip = page.getByRole('tablist', { name: 'Inspect' });
  async function tapVisible(name) {
    const button = strip.getByRole('tab', { name, exact: true });
    const target = await button.evaluate(tab => {
      const row = tab.parentElement.getBoundingClientRect();
      const box = tab.getBoundingClientRect();
      const left = Math.max(row.left, box.left);
      const right = Math.min(row.right, box.right);
      return { x: (left + right) / 2, y: box.top + box.height / 2,
        width: right - left };
    });
    assert(target.width >= 44, name + ' needs a tappable area');
    await page.touchscreen.tap(target.x, target.y);
    await button.and(page.locator('[aria-selected=true]')).waitFor();
    await page.waitForFunction(name => {
      const selected = document.querySelector('.solid-cobalt-inspector [role=tab][aria-selected=true]');
      if (selected?.textContent !== name) {
        return false;
      }
      const strip = selected.parentElement.getBoundingClientRect();
      const box = selected.getBoundingClientRect();
      if (box.left < strip.left - 1 || box.right > strip.right + 1) {
        return false;
      }
      return [selected.previousElementSibling, selected.nextElementSibling]
        .filter(tab => tab?.matches('[role=tab]')).every(tab => {
          const rect = tab.getBoundingClientRect();
          return Math.min(strip.right, rect.right) - Math.max(strip.left, rect.left) >= 44;
        });
    }, name);
  }
  if (page.viewportSize().width < 640) {
    await tapVisible('Functions');
  }
  await tapVisible('Notebooks');
  await tapVisible('Computed');
  await tapVisible('Values');
  await tapVisible('Computed');
}

async function checkLongTitle() {
  const name = page.locator('.swb-account-name[data-simply-command="muzeSolidUiOwnProfile"]');
  const corner = page.locator('.swb-account.solid-app-corner');
  const text = 'Observations from a long field study of summer birds in the Netherlands';
  await title().click();
  await page.keyboard.insertText(text);
  await title().press('Home');
  await page.waitForFunction(() => document.activeElement.scrollLeft === 0);
  await title().press('End');
  await page.waitForFunction(() => document.activeElement.scrollLeft > 0);
  await page.keyboard.insertText(' 2026');
  await prose().click();
  for (const width of [320, 680, 850, 851, 1152, 360]) {
    await page.setViewportSize({width, height: 800});
    await page.waitForFunction(() => {
      const field = document.querySelector('.solid-cobalt-heading');
      const corner = document.querySelector('.swb-account.solid-app-corner');
      const right = field.getBoundingClientRect().right;
      const left = corner.getBoundingClientRect().left;
      return left >= right && left - right < 40;
    });
    assert.equal(await name.isVisible(), width > 850);
    assert(await corner.locator('.muze-solid-ui-account-status').isVisible());
    assert(await button('Account and preferences').isVisible());
    assert.equal(await title().innerText(), text + ' 2026');
    assert(await title().evaluate(el => {
      const style = getComputedStyle(el);
      return el.scrollLeft === 0 && el.clientHeight <= parseFloat(style.lineHeight) + 1 &&
        el.scrollWidth > el.clientWidth && style.textOverflow === 'ellipsis';
    }));
    if (width === 320 || width === 851) {
      await page.screenshot({path: resolve(root, '../design-title-' + width + '.png')});
    }
  }
  console.log('One-line title, keyboard editing and compact account corner passed');
}

async function exerciseMousePivots() {
  await open(false, false, false);
  await page.getByRole('link', { name: 'New notebook' }).click();
  await button('Inspect').click();
  const strip = page.getByRole('tablist', { name: 'Inspect' });
  const selected = name => strip.getByRole('tab', { name, selected: true });
  await selected('Computed').waitFor();
  const row = await strip.boundingBox();
  const y = row.y + row.height / 2;
  const left = row.x + 14;
  const right = row.x + row.width - 14;
  async function drag(from, to) {
    await page.mouse.move(from, y);
    await page.mouse.down();
    await page.mouse.move(to, y, {steps: 10});
    await page.mouse.up();
    assert(await selected('Computed').isVisible());
  }
  await drag(right, left);
  assert(await strip.evaluate(el => el.scrollLeft > 0));
  await drag(left, right);
  assert.equal(await strip.evaluate(el => el.scrollLeft), 0);
  await drag(right, left);
  await page.mouse.click(right, y);
  await selected('Notebooks').waitFor();
  await page.setViewportSize({ width: 680, height: 800 });
  const computed = strip.getByRole('tab', { name: 'Computed' });
  const tab = await computed.boundingBox();
  await page.mouse.click(tab.x + tab.width / 2, tab.y + tab.height / 2);
  await selected('Computed').waitFor();
  await page.waitForFunction(() => {
    const values = document.querySelector('[role=tab]');
    const row = values.parentElement.getBoundingClientRect();
    return values.getBoundingClientRect().right - row.left >= 44;
  });
  const box = await strip.boundingBox();
  await page.mouse.click(box.x + 20, box.y + box.height / 2);
  await selected('Values').waitFor();
  console.log('Mouse drag, release and click back through Computed to Values passed');

  await button('Close inspector').click();
  await page.setViewportSize({ width: 360, height: 800 });
  // At larger text sizes the real formatting row needs horizontal space.
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  await prose().click();
  await page.keyboard.insertText('Estimate');
  await page.keyboard.press('Control+a');
  await button('Text').click();
  await button('Bold').waitFor();
  const toolbar = page.getByRole('group', {name: 'Text formatting'});
  await page.waitForFunction(() => {
    const bar = document.querySelector('#solid-cobalt-text-tools');
    return bar.getBoundingClientRect().right <= innerWidth && bar.scrollWidth > bar.clientWidth;
  });
  const tools = await toolbar.boundingBox();
  const start = tools.x + tools.width - 18;
  const middle = tools.y + tools.height / 2;
  await page.mouse.move(start, middle);
  await page.mouse.down();
  await page.mouse.move(tools.x + 18, middle, { steps: 10 });
  await page.mouse.up();
  assert(await toolbar.evaluate(el => el.scrollLeft > 0));
  assert.equal(await page.evaluate(() => getSelection().toString()), 'Estimate');
  assert.equal(await prose().locator('strong, em, a').count(), 0);
  console.log('Dragging an overflowing formatting row kept the text selected');
  await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  await checkLongTitle();
}

async function exerciseDesign() {
  await open();
  const narrow = { width: 360, height: 800 };
  const wide = { width: 1152, height: 800 };
  const history = page.getByRole('complementary', { name: 'History' });
  const inspector = page.getByRole('complementary', { name: 'Inspector' });
  const moreMenu = page.locator('#solid-cobalt-more:popover-open');
  const bar = page.getByRole('navigation', { name: 'Notebook' });
  const toggle = button('Inspect');
  await title().tap();
  await page.keyboard.insertText('Estimate');
  await prose().tap();
  await page.keyboard.insertText('One day of work');
  await waitForDraft();
  const left = await button('History').boundingBox();
  const right = await toggle.boundingBox();
  const bottom = await bar.boundingBox();
  assert.equal(left.x, 0);
  assert.equal(right.x + right.width, narrow.width);
  for (const handle of [left, right]) {
    assert.equal(handle.width, 24);
    assert(handle.height >= 44 && handle.y + handle.height <= bottom.y);
  }
  const handles = page.locator('.solid-cobalt-panel-toggle');
  assert.equal(await handles.count(), 2);
  assert.equal(await handles.locator('span:visible').count(), 0);
  assert.equal(await handles.locator('svg:visible').count(), 2);
  const draft = await page.locator('.solid-cobalt-draft').boundingBox();
  assert.equal(draft.y + draft.height, bottom.y);
  await page.screenshot({path: resolve(root, '../design-phone.png')});
  await more('Undo');
  await button('Undo').and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Enter');
  await button('Redo').and(page.locator(':focus')).waitFor();
  assert(await button('Undo').isDisabled());
  await page.keyboard.press('Enter');
  await button('Redo').and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Enter');
  await button('Undo').and(page.locator(':focus')).waitFor();
  assert(await button('Redo').isDisabled());
  assert.equal(await prose().innerText(), 'One day of work');
  await page.keyboard.press('Escape');
  await moreMenu.waitFor({ state: 'hidden' });
  await historyPanel();
  await checkHistoryBar(true);
  assert.equal(await handles.filter({ visible: true }).count(), 0);
  const historyEdge = await history.evaluate(el => getComputedStyle(el).borderInlineEnd);
  assert.match(historyEdge, /^1px solid /);
  await page.screenshot({path: resolve(root, '../design-history.png')});
  await button('Close history').tap();
  await history.waitFor({state: 'hidden'});
  await button('History').and(page.locator(':focus')).waitFor();
  await toggle.tap();
  await inspector.waitFor();
  assert.equal(await handles.filter({ visible: true }).count(), 0);
  const actions = inspector.getByRole('group', {name: 'Inspector actions'});
  const inspectEdge = await inspector.evaluate(el => getComputedStyle(el).borderInlineStart);
  assert.equal(inspectEdge, historyEdge);
  const front = await actions.boundingBox();
  const behind = await bar.boundingBox();
  assert.equal(behind.y, bottom.y);
  assert.equal(front.y + front.height, narrow.height);
  assert(front.y < behind.y + behind.height && front.x > behind.x);
  assert.equal(front.x + front.width, narrow.width);
  assert(await actions.evaluate(el => {
    const style = getComputedStyle(el);
    return style.borderLeftWidth === '1px' && style.borderLeftColor === 'rgb(0, 0, 0)';
  }));
  assert(await bar.evaluate(el => el.inert));
  await page.screenshot({path: resolve(root, '../design-bars.png')});
  await button('Close inspector').tap();
  await inspector.waitFor({state: 'hidden'});
  await toggle.waitFor();
  await bar.getByRole('button', { name: 'More' }).press('Enter');
  await moreMenu.waitFor();
  await page.keyboard.press('Escape');
  await moreMenu.waitFor({state: 'hidden'});
  // History overlays the full-width draft up to the split threshold.
  await page.setViewportSize({width: 680, height: 800});
  await historyPanel();
  await checkHistoryBar(true);
  const canvas = page.locator('.solid-cobalt-draft');
  assert.equal((await canvas.boundingBox()).width, 680);
  assert.equal(await handles.filter({ visible: true }).count(), 0);
  await button('Close history').press('Enter');
  await button('History').and(page.locator(':focus')).waitFor();
  await page.setViewportSize(wide);
  assert.equal(await handles.locator('span:visible').count(), 2);
  await historyPanel();
  const bounds = await history.boundingBox();
  assert(bounds.x + bounds.width <= (await prose().boundingBox()).x);
  await checkHistoryBar(false);
  await toggle.click();
  await inspector.waitFor();
  await history.waitFor();
  const centre = await canvas.boundingBox();
  assert(centre.width >= 352 && centre.x >= bounds.width);
  assert((await inspector.boundingBox()).x >= centre.x + centre.width);
  await page.screenshot({path: resolve(root, '../design-both.png')});
  await page.getByRole('tab', {selected: true}).press('Escape');
  await inspector.waitFor({ state: 'hidden' });
  await history.waitFor();
  await toggle.click();
  await inspector.waitFor();
  await button('Close history').click();
  await history.waitFor({ state: 'hidden' });
  await inspector.waitFor();
  await historyPanel();
  await inspector.waitFor();
  await page.setViewportSize({width: 900, height: 800});
  await history.waitFor({ state: 'hidden' });
  await inspector.waitFor();
  assert((await canvas.boundingBox()).width >= 352);
  await page.setViewportSize(wide);
  await history.waitFor();
  await button('Close history').focus();
  await page.setViewportSize(narrow);
  await history.waitFor({ state: 'hidden' });
  await inspector.waitFor({ state: 'hidden' });
  await button('History').and(page.locator(':focus')).waitFor();
  await page.setViewportSize(wide);
  await history.waitFor();
  await inspector.waitFor();
  await button('Close history').click();
  await page.setViewportSize({width: 900, height: 800});
  await historyPanel();
  await inspector.waitFor({state: 'hidden'});
  await toggle.click();
  await inspector.waitFor();
  await history.waitFor({state: 'hidden'});
  await page.getByRole('tab', {selected: true}).and(page.locator(':focus')).waitFor();
  await page.setViewportSize(wide);
  await prose().click();
  await page.keyboard.press('Control+a');
  await button('Text').tap();
  await button('Bold').waitFor();
  await page.setViewportSize(narrow);
  await inspector.waitFor({state: 'hidden'});
  await toggle.tap();
  await inspector.waitFor();
  await button('Bold').waitFor({ state: 'hidden' });
  await checkPivotReach();
  await page.setViewportSize({ width: 320, height: 600 });
  await checkPivotReach();
  // At this width the beginning of Notebooks is visible from Computed.
  await page.setViewportSize({ width: 688, height: 800 });
  assert.equal((await canvas.boundingBox()).width, 688);
  assert(await canvas.evaluate(el => el.inert));
  const overlay = await inspector.boundingBox();
  assert(overlay.x > 0 && overlay.x + overlay.width === 688);
  await checkPivotReach();
  await page.screenshot({path: resolve(root, '../design-overlay.png')});
  await page.getByRole('tab', { selected: true }).press('End');
  const active = page.getByRole('tab', { name: /notebooks/i, selected: true });
  await active.waitFor();
  await page.setViewportSize({ width: 340, height: 600 });
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await checkWidth();
  await page.waitForFunction(() => {
    const active = document.querySelector('[role=tab][aria-selected=true]');
    const rect = active.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth;
  });
  await active.press('Escape');
  await inspector.waitFor({ state: 'hidden' });
  assert.equal(await prose().innerText(), 'One day of work');
  console.log('Panel sides, auto-hide, keyboard, selection and repeated history passed');
}

async function exerciseEditor() {
  await open(Boolean(process.env.MEASURE));
  await checkWidth();
  await title().tap();
  await page.keyboard.insertText('Field notes');
  assert.equal(await title().innerText(), 'Field notes');
  console.log('First edit', await page.evaluate(() => {
    const entries = [...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource')];
    const assets = {};
    for (const entry of entries) {
      const type = entry.name.split('/').pop().split('.').pop() || 'html';
      assets[type] = (assets[type] || 0) + entry.transferSize;
    }
    return { milliseconds: Math.round(performance.now()), assets,
      bytes: entries.reduce((sum, item) => sum + item.transferSize, 0),
      requests: entries.length,
      authoring: entries.some(item => item.name.includes('/authoring/')) };
  }));
  if (network) {
    await network.send('Network.emulateNetworkConditions', {
      offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1
    });
  }
  const scripts = await page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name).pathname).filter(path => path.endsWith('.js')));
  const sizes = await Promise.all(scripts.map(async path =>
    gzipSync(await readFile(root + path)).length));
  console.log('Page JS through first edit, gzip', sizes.reduce((a, b) => a + b));
  assert(!scripts.includes(markdownPath));
  assert(!scripts.includes('/assets/notebook/blocks/syntax.min.js'));
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(downloads, 0, 'shell installation must skip Markdown');
  assert.equal(await page.title(), 'Field notes · Notebook');
  assert.equal(await page.locator('.solid-cobalt-sheet h1').count(), 0);
  await page.keyboard.press('Enter');
  await page.locator('[data-kind=prose] [contenteditable]:focus').waitFor();
  await page.keyboard.press('Backspace');
  assert.equal(await title().innerText(), 'Field notes');
  await page.keyboard.insertText('First paragraph');
  await page.keyboard.press('Control+a');
  await button('Text').tap();
  await button('Bold').waitFor();
  await page.screenshot({path: resolve(root, '../format.png')});
  await button('Bold').tap();
  await prose().first().locator('strong').waitFor();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  await page.locator('[data-kind=prose] [contenteditable]:focus').waitFor();
  await page.keyboard.insertText('Last paragraph');
  await prose().first().tap();
  await insert('Markdown');
  await editor().waitFor();
  await page.locator('textarea:focus').waitFor();
  assert.equal(downloads, 1);
  await page.keyboard.insertText('## Birds');
  await page.keyboard.press('Enter');
  await page.keyboard.insertText('First **draft** <b>test</b>');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowRight');
  const caret = await editor().evaluate(el => el.selectionStart);
  await button('Preview').tap();
  await preview().getByRole('heading', { name: 'Birds' }).waitFor();
  const bold = preview().getByText('draft', { exact: true });
  assert.equal(await bold.evaluate(el => getComputedStyle(el).fontWeight), '700');
  assert.equal(await editor().isVisible(), false);
  assert.match(await preview().innerText(), /First draft <b>test<.b>/);
  assert.equal(await preview().locator('b').count(), 0);
  await button('Both').tap();
  assert.equal(await editor().evaluate(el => el.selectionStart), caret);
  await page.keyboard.insertText('A ');
  await preview().getByText('A First', { exact: false }).first().waitFor();
  assert((await editor().boundingBox()).x < (await preview().boundingBox()).x);
  await checkWidth();
  await page.screenshot({ path: resolve(root, '../mixed.png'), fullPage: true });
  await button('Edit').tap();
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]')?.value.includes('First'));
  assert.equal(await editor().inputValue(), '## Birds\nFirst **draft** <b>test</b>');
  await more('Redo');
  await button('Undo').and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Escape');
  await editor().focus();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]')?.value.includes('A First'));
  await page.keyboard.press('Control+End');
  await page.keyboard.press('ArrowRight');
  await page.locator('[data-kind=prose] [contenteditable]:focus').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('textarea:focus').waitFor();
  await editor().fill('First <b>draft</b>');
  await keep(true);
  await page.getByText(/Current · Kept revision 1/).waitFor({ state: 'attached' });
  assert(await button('History').evaluate(el => el === document.activeElement));
  await editor().fill('Second');
  await keep();
  await page.getByText(/Current · Kept revision 2/).waitFor({ state: 'attached' });
  assert(await button('History').evaluate(el => el === document.activeElement));
  await historyPanel();
  await page.locator('.solid-cobalt-map > li').filter({ hasText: 'Kept revision 1' })
    .getByRole('button', { name: 'Continue' }).tap();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]').value.startsWith('First'));
  await page.locator('[data-cobalt-app] [contenteditable]:focus').waitFor({ timeout: 1800 });
  await editor().fill('Another path');
  await keep();
  await page.locator('.solid-cobalt-map > li').filter({
    hasText: /Kept revision 3.*Another path/s
  }).waitFor({ state: 'attached' });
  assert(await button('History').evaluate(el => el === document.activeElement));
  await historyPanel();
  const sidebar = page.getByRole('complementary', { name: 'History' });
  const actions = sidebar.getByRole('group', { name: 'History actions' });
  await checkHistoryBar(true);
  const commands = await actions.boundingBox();
  const panel = await sidebar.boundingBox();
  assert(Math.abs(commands.y + commands.height - panel.y - panel.height) < 2);
  await sidebar.locator('.solid-side-content').evaluate(el => {
    el.scrollTop = el.scrollHeight;
  });
  assert.deepEqual(await actions.boundingBox(), commands);
  assert.equal(await sidebar.getByRole('list').count(), 1);
  await page.screenshot({path: resolve(root, '../history.png')});
  await page.locator('.solid-cobalt-map > li').filter({ hasText: 'Kept revision 2' })
    .getByRole('button', { name: 'Compare' }).press('Enter');
  const fixed = page.getByRole('region', { name: 'Read-only version' });
  await fixed.locator('[data-change=removed]').getByText('Second').waitFor();
  await page.screenshot({ path: resolve(root, '../phone.png'), fullPage: true });
  await button('Editing').tap();
  await page.locator('[data-change=added] textarea[aria-label="Markdown source"]').waitFor();
  await page.screenshot({ path: resolve(root, '../draft-change.png') });
  assert.equal(await editor().inputValue(), 'Another path');
  await button('Read-only').tap();
  await fixed.getByText('Second', { exact: true }).waitFor();
  await button('Close comparison').press('Enter');
  await button('Save to Pod').tap();
  const picker = () => page.frameLocator('.muze-solid-ui-capability-frame');
  await picker().locator('#muze-solid-files-save input[name=name]').fill(filename);
  await picker().locator('button[form=muze-solid-files-save]').tap();
  const url = (pod || origin + '/storage/') + filename;
  await waitForSave(url);
  assert.match(saved, /Another path/);
  assert.doesNotMatch(saved, /urn:muze:cobalt:device:/);
  assert.equal(downloads, 1);
  await page.context().close();
  await open();
  await more('Open…');
  await picker().locator('[data-simply-command=selectResource]')
    .filter({ hasText: filename }).tap();
  await waitForSave(url);
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Another path');
  assert.equal(await title().innerText(), 'Field notes');
  assert.equal(await prose().first().locator('strong').innerText(), 'First paragraph');
  assert.equal(await prose().last().innerText(), 'Last paragraph');
  await historyPanel();
  const revisions = page.getByRole('checkbox', { name: 'Only show revisions' });
  await revisions.tap();
  await page.getByText(/Current · Kept revision 3/).waitFor();
  assert.equal(await button('Borrow').count(), 3);
  assert.equal(await page.locator('.solid-cobalt-map > li').count(), 3);
  await checkTrackColours(page.locator('.solid-cobalt-map'));
  await button('Close history').tap();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  online = false;
  await page.context().setOffline(true);
  await editor().fill('Working offline');
  await waitForDraft();
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Working offline');
  assert.equal(downloads, 2, 'one module per fresh browser context');
  await historyPanel();
  assert.equal(await button('Borrow').count(), 3);
  await page.context().setOffline(false);
  online = true;
  await page.reload();
  await editor().waitFor();
  await saveHere();
  await waitForSave();
  assert.match(saved, /Working offline/);
  await keep();
  await historyPanel();
  const source = page;
  const before = source.url();
  const borrow = page.locator('.solid-cobalt-map > li')
    .filter({ hasText: 'Kept revision 1' }).getByRole('button', { name: 'Borrow' });
  await page.evaluate(() => {
    const open = window.open;
    window.open = () => {
      window.open = open;
      return null;
    };
  });
  const copies = () => source.evaluate(() =>
    solidCobaltApp.runtime.documents.entries().length);
  const count = await copies();
  await borrow.tap();
  await page.getByText('Allow new tabs to borrow this revision.').first().waitFor();
  assert.equal(await copies(), count);
  const next = source.context().waitForEvent('page', { timeout: 5000 });
  await borrow.tap();
  page = await next;
  page.setDefaultTimeout(7500);
  page.on('pageerror', error => errors.push(error.message));
  await checkOrigin(page);
  assert.equal(await page.evaluate(() => window.opener), null);
  assert.match(page.url(), /draft=urn/);
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]')?.value === 'First <b>draft</b>');
  assert.equal(await editor().inputValue(), 'First <b>draft</b>');
  assert.equal(await copies(), count + 1);
  assert.equal(source.url(), before);
  await source.locator('[data-simply-command=solidCobaltBorrow]:focus').waitFor();
  assert.equal(await source.getByRole('button', { name: 'Borrow' }).count(), 4);
  assert.equal(await source.locator('[data-kind=markdown] textarea[aria-label="Markdown source"]').inputValue(),
    'Working offline');
  await more('Local copies');
  const original = page.locator('li').filter({ hasText: url })
    .filter({ has: button('Cite') });
  await original.getByRole('button', { name: 'Cite' }).tap();
  await page.getByText('Citation', { exact: true }).waitFor();
  await more('Local copies');
  await original.getByRole('button', { name: 'Link' }).tap();
  await page.getByText('Live link', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Field notes · ' + url }).first().tap();
  await page.getByRole('heading', { name: 'Compare' }).waitFor();
  await page.setViewportSize({ width: 320, height: 720 });
  await checkWidth();
  await page.setViewportSize({ width: 1152, height: 800 });
  await historyPanel();
  const side = page.getByRole('complementary', { name: 'History' });
  const historyBounds = await side.boundingBox();
  assert(historyBounds.x + historyBounds.width <= (await editor().boundingBox()).x);
  await page.screenshot({ path: resolve(root, '../desktop.png'), fullPage: true });
  await button('Close history').click();
  await page.evaluate(() => {
    localStorage.setItem('solid-apps.webId', location.origin + '/other#me');
  });
  await page.goto(origin + '/notebook/');
  await newNotebook();
  assert.equal(await editor().count(), 0);
  assert.equal(await prose().textContent(), '');
  await historyPanel();
  assert.equal(await button('Borrow').count(), 0);
  await page.keyboard.press('Escape');
  await page.locator('[aria-controls=solid-cobalt-history]:focus').waitFor();
  await checkWidth();
  // Start without any history on this account. Exercise structural undo,
  // keyboard formatting across rich paragraphs and document-wide undo.
  await prose().click();
  await page.keyboard.type('North');
  await page.keyboard.press('Control+Space');
  await button('Dock block toolbar').waitFor();
  await button('Dock block toolbar').click();
  await button('Float block toolbar').waitFor();
  await button('Float block toolbar').click();
  await prose().click();
  const first = await page.locator('[data-kind=prose]').getAttribute('data-block-id');
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  assert.equal(await page.locator('[data-kind=prose]').nth(1)
    .getAttribute('data-block-id'), first);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => document.querySelectorAll('[data-kind=prose]').length === 1);
  assert.equal(await prose().innerText(), 'North');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  await page.keyboard.type('South');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Control+i');
  await prose().first().locator('em').waitFor();
  await prose().last().locator('em').waitFor();
  await more('Undo');
  await page.locator('.solid-cobalt-prose em').first().waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.solid-cobalt-prose em').count(), 0);
  await more('Redo');
  await prose().first().locator('em').waitFor();
  await prose().last().locator('em').waitFor();
  await prose().last().click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+k');
  await page.getByLabel('Link address').fill('https://example.test/guide');
  await button('Apply link').click();
  await prose().last().locator('a').waitFor();
  await insert('Markdown');
  await editor().fill('## Local');
  await prose().first().click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' pole');
  await editor().click();
  await historyPanel();
  const editing = page.getByRole('list', { name: 'Editing steps' });
  await editing.getByText('Current', { exact: true }).waitFor();
  await button('Undo').click();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').innerText === 'North');
  assert.equal(await editor().inputValue(), '## Local');
  await button('Undo').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]')?.value === '');
  await waitForDraft();
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '');
  await historyPanel();
  assert.equal(await editing.getByText('Redo', {exact: true}).count(), 2);
  const previous = editing.getByRole('button', { name: /Redo.*Markdown edited.*Local/ });
  await previous.focus();
  assert.equal(await page.locator('[data-kind=markdown] textarea[aria-label="Markdown source"]').inputValue(), '');
  await page.keyboard.press('Enter');
  await editing.locator('[aria-current=step]:focus').filter({ hasText: 'Local' }).waitFor();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea[aria-label="Markdown source"]')?.value === '## Local');
  await page.keyboard.press('Escape');
  await button('Close history').waitFor({ state: 'hidden' });
  await more('Redo');
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').innerText === 'North pole');
  await editor().click();
  await page.locator('li[data-active]:focus-within > .solid-cobalt-add').press('Enter');
  await button('Text').and(page.locator('#solid-cobalt-insert :focus')).waitFor();
  await page.keyboard.press('Enter');
  await prose().nth(2).waitFor();
  await page.keyboard.type('After');
  await button('Remove Markdown block').click();
  await editor().waitFor({ state: 'hidden' });
  await more('Undo');
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '## Local');
  assert.equal(await prose().last().innerText(), 'After');
  await button('Both').click();
  await preview().getByRole('heading', { name: 'Local' }).waitFor();
  await insert('Markdown');
  await editor().nth(1).waitFor();
  await editor().nth(1).fill('### Second block');
  await button('Preview').nth(1).click();
  await preview().nth(1).getByRole('heading', { name: 'Second block' }).waitFor();
  assert.equal(await editor().count(), 1);
  assert.equal(await editor().inputValue(), '## Local');
  await page.screenshot({ path: resolve(root, '../writing.png'), fullPage: true });
  assert.equal(downloads, 2, 'two Markdown blocks reuse one cached module');
  // The host parses rich clipboard fragments. The mixed editor must own
  // the resulting paragraph change and undo without disturbing Markdown.
  await prose().last().click();
  await page.keyboard.press('End');
  await prose().last().evaluate(field => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('application/x-cobalt-notebook-fragments+json',
      JSON.stringify({ fragments: [
        { text: ' paste', annotations: [] },
        { text: 'Next', annotations: [] }
      ] }));
    field.dispatchEvent(new ClipboardEvent('paste',
      { clipboardData, bubbles: true, cancelable: true }));
  });
  await prose().nth(3).waitFor();
  assert.equal(await prose().nth(2).innerText(), 'After paste');
  assert.equal(await prose().last().innerText(), 'Next');
  await more('Undo');
  await prose().nth(3).waitFor({ state: 'hidden' });
  assert.equal(await prose().last().innerText(), 'After');
  assert.equal(await editor().inputValue(), '## Local');
  await exerciseModules();
  assert.deepEqual(errors, []);
  console.log('Phone, picker, fresh read, offline reload and save passed', url);
}
async function exerciseSync() {
  assert(collections && !pod);
  await open();
  // Model a signed-in account on this loopback fixture. The original
  // document session still performs the conditional network requests.
  await page.evaluate(() => {
    const host = window.solidCobaltApp.runtime.host;
    const session = host.session;
    Object.defineProperty(host, 'session', { value: {
      webId: session.webId, hasUsableAccessToken: true,
      client: session.client, perform: work => session.perform(work)
    } });
  });
  if (process.env.SUSTAINED) {
    await prose().tap();
    const start = performance.now();
    for (let i = 0; i < 32 && !notebookWrites.length; i++) {
      await page.keyboard.insertText('a');
      await page.waitForTimeout(1000);
    }
    assert.equal(notebookWrites.length, 1);
    const elapsed = notebookWrites[0].time - start;
    assert(elapsed >= 29500 && elapsed < 32000);
    console.log('Continuous editing first Pod write (ms)', Math.round(elapsed));
    assert.deepEqual(errors, []);
    return;
  }
  await title().tap();
  await page.keyboard.insertText('Connected notes');
  await prose().tap();
  await page.keyboard.type('Earlier wording');
  await page.keyboard.press('Control+a');
  await page.keyboard.insertText('Current draft');
  const end = performance.now();
  assert.equal(notebookWrites.length, 0);
  await waitForSave();
  assert.equal(notebookWrites.length, 1);
  const { time, href } = notebookWrites[0];
  assert(time - end > 2700 && time - end < 6000);
  assert.match(files.get(href).body, /Current draft/);
  assert.doesNotMatch(files.get(href).body, /Earlier wording|urn:muze:cobalt:device:/);
  const collection = [...files.keys()].find(url => url.includes('notebook-collection-'));
  if (!files.get(collection).body.includes('Connected notes')) {
    await page.waitForResponse(response => response.url() === collection &&
      response.request().method() === 'PUT');
  }
  assert.match(files.get(collection).body, /Connected notes/);
  assert(!files.get(collection).body.includes('Current draft'));
  assert(await prose().evaluate(el => el === document.activeElement));
  console.log('Reserved draft synced after pause (ms)', Math.round(time - end));
  // Switch before the next timer fires. Neither the queued draft nor
  // the reopened step should be published while browsing history.
  await historyPanel();
  await button('Close history').tap();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' queued');
  await historyPanel();
  const map = page.getByRole('list', { name: 'Editing steps' });
  await map.getByRole('button', { name: /Title edited.*Connected notes/ }).tap();
  await map.locator('[aria-current=step]:focus').waitFor();
  await waitForDraft();
  await page.context().setOffline(true);
  await page.context().setOffline(false);
  await page.waitForTimeout(3300);
  assert.equal(notebookWrites.length, 1);
  assert.match(files.get(href).body, /Current draft/);
  await button('Close history').tap();
  assert.equal(await prose().innerText(), '');
  await prose().tap();
  await page.keyboard.insertText('Current draft');
  await waitForSave();
  assert.equal(notebookWrites.length, 2);
  assert.doesNotMatch(files.get(href).body, /queued/);
  console.log('Reopen paused queued sync through reconnect until the next edit');
  await keep(false, 'Ready for review');
  await waitForDraft();
  await waitForSave();
  assert.match(files.get(href).body, /Ready for review/);
  assert.doesNotMatch(files.get(href).body, /Cancelled note/);
  assert.equal(notebookWrites.length, 3);
  await page.context().setOffline(true);
  await prose().click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' offline');
  await waitForDraft();
  await page.waitForTimeout(3300);
  assert.equal(notebookWrites.length, 3);
  await page.context().setOffline(false);
  await waitForSave();
  assert.match(files.get(href).body, /Current draft offline/);
  assert.equal(notebookWrites.length, 4);
  const other = files.get(href);
  other.body = other.body.replace('Current draft offline', 'Updated draft offline');
  other.etag = '"independent"';
  await page.keyboard.insertText(' together');
  await waitForSave();
  assert.equal(notebookWrites.length, 6);
  assert.match(files.get(href).body, /Updated draft offline together/);
  assert.doesNotMatch(files.get(href).body, /mergedFrom|urn:muze:cobalt:device:/);
  assert.equal(await prose().innerText(), 'Updated draft offline together');
  await historyPanel();
  await page.getByText('Merged Pod changes', { exact: true }).waitFor();
  await button('Undo').tap();
  assert.equal(await prose().innerText(), 'Current draft offline together');
  await button('Redo').tap();
  await button('Dismiss notification').tap();
  await button('Close history').tap();
  await prose().tap();
  await page.keyboard.press('End');
  files.get(href).body = files.get(href).body.replace(
    'Updated draft offline together', 'Updated draft offline together elsewhere');
  files.get(href).etag = '"competing"';
  await page.keyboard.insertText(' conflict');
  await page.getByText(/Automatic sync paused/).waitFor();
  assert.equal(notebookWrites.length, 7);
  await page.keyboard.insertText(' still typing');
  await page.waitForTimeout(3300);
  assert.equal(notebookWrites.length, 7);
  assert.doesNotMatch(files.get(href).body, /conflict/);
  await page.reload();
  await prose().waitFor();
  assert.match(await prose().innerText(), /conflict still typing/);
  await page.getByText(/Automatic sync paused/).waitFor();
  assert.deepEqual(errors, []);
  console.log('Keep, reconnect, conflicting writer, stopped retry and local reload passed');
}
async function exerciseLineBreaks() {
  await open(false, false, false);
  await page.setViewportSize({ width: 1080, height: 800 });
  await page.getByRole('link', { name: 'New notebook' }).click();
  await title().click();
  await page.keyboard.type('Observations');
  await page.keyboard.press('Shift+Enter');
  assert(await title().evaluate(el => el === document.activeElement));
  await page.keyboard.press('Control+z');
  await page.locator('.solid-cobalt-heading:focus').waitFor();
  assert.equal(await title().innerText(), 'Observations');
  await page.keyboard.press('Enter');
  await page.locator('.solid-cobalt-prose:focus').waitFor();
  await page.locator('li[data-active] .solid-cobalt-prose:focus').waitFor();
  const outline = () => prose().evaluate(el => getComputedStyle(el).outlineStyle);
  assert.equal(await outline(), 'none');
  await page.emulateMedia({ forcedColors: 'active' });
  assert.notEqual(await outline(), 'none');
  await page.emulateMedia({ forcedColors: 'none' });
  const identity = await prose().evaluate(el => el.parentElement.dataset.blockId);
  async function checkParagraph(text) {
    await page.waitForFunction(({ text, identity }) => {
      const blocks = document.querySelectorAll('.solid-cobalt-blocks > li');
      const field = blocks[0]?.querySelector('.solid-cobalt-prose');
      return blocks.length === 1 && blocks[0].dataset.blockId === identity &&
        field.textContent.replaceAll('\u200b', '') === text;
    }, { text, identity });
  }
  await page.keyboard.type('First line');
  await page.keyboard.press('Shift+Enter');
  await checkParagraph('First line\n');
  await page.keyboard.press('Control+z');
  await checkParagraph('First line');
  await page.keyboard.press('Control+y');
  await checkParagraph('First line\n');
  await page.keyboard.type('Second line');
  await checkParagraph('First line\nSecond line');
  // Exercise an extra paragraph event before Enter is released.
  await page.keyboard.down('Shift');
  await page.keyboard.down('Enter');
  await prose().evaluate(el => el.dispatchEvent(new InputEvent('beforeinput',
    { inputType: 'insertParagraph', bubbles: true, cancelable: true })));
  await page.keyboard.up('Enter');
  await page.keyboard.up('Shift');
  await checkParagraph('First line\nSecond line\n');
  await page.keyboard.type('Third');
  await checkParagraph('First line\nSecond line\nThird');
  assert(await prose().evaluate(el => {
    const row = el.parentElement;
    const add = row.querySelector('.solid-cobalt-add').getBoundingClientRect();
    const marker = row.getBoundingClientRect().left +
      parseFloat(getComputedStyle(row, '::before').left);
    return add.right <= marker && marker < el.getBoundingClientRect().left;
  }));
  await page.screenshot({path: resolve(root, '../break.png')});
  await waitForDraft();
  await page.reload();
  await checkParagraph('First line\nSecond line\nThird');
  await prose().click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  assert.equal(await prose().count(), 2);
  assert.deepEqual(errors, []);
  console.log('Shift+Enter, undo, redo, duplicate paragraph input, reload and Enter passed');
}

async function exercisePointer() {
  await open(false, false, false);
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.getByRole('link', { name: 'New notebook' }).click();
  await prose().click();
  await page.keyboard.insertText('First wording');
  await button('History').click();
  const map = page.getByRole('list', { name: 'Editing steps' });
  const start = map.getByRole('button', { name: /Opening state/ });
  const row = start.locator('..');
  const compare = row.getByRole('button', { name: 'Compare' });
  const visible = () => compare.evaluate(el =>
    getComputedStyle(el).opacity === '1');
  await start.waitFor();
  assert.equal(await visible(), false);
  const position = await start.boundingBox();
  await start.hover();
  assert.equal(await visible(), true);
  assert.deepEqual(await start.boundingBox(), position);
  assert.equal(await start.getAttribute('aria-expanded'), null);
  await page.screenshot({path: resolve(root, '../hover.png')});
  await compare.click();
  const fixed = page.getByRole('region', { name: 'Read-only version' });
  await fixed.waitFor();
  assert.equal(await prose().innerText(), 'First wording');
  await page.mouse.move(0, 0);
  assert.equal(await visible(), false);
  await start.focus();
  assert.equal(await visible(), true);
  await page.keyboard.press('Tab');
  assert(await compare.evaluate(el => el === document.activeElement));
  assert.equal(await visible(), true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await prose().innerText(), 'First wording');
  await page.keyboard.press('Enter');
  await page.getByText('No differences').waitFor();
  await map.locator('[aria-current=step]:focus').waitFor();
  assert.equal(await prose().innerText(), '');
  assert.deepEqual(errors, []);
  console.log('Desktop row hover and keyboard actions without expanding the step passed');
}

// In each fixture the first child goes straight ahead. When the side
// branch is active, blue should follow its elbow back to the opening.
async function checkTrackColours(map) {
  const rails = await map.locator('.solid-cobalt-rail').evaluateAll(elements =>
    elements.map(el => {
      const style = getComputedStyle(el);
      const row = el.parentElement;
      const status = row.querySelector('.solid-cobalt-step-state');
      const alternative = status ? status.textContent.trim().startsWith('Alternative')
        : row.querySelector('strong').textContent.startsWith('Revision 2 ');
      return { alternative, colour: style.color, through: style.boxShadow };
    }));
  const main = rails.filter(rail => !rail.alternative);
  const branches = rails.filter(rail => rail.alternative);
  assert(main.length >= 2 && branches.length > 0);
  assert.equal(new Set(main.map(rail => rail.colour)).size, 1);
  assert.equal(new Set(branches.map(rail => rail.colour)).size, 1);
  assert.notEqual(branches[0].colour, main[0].colour);
  for (const rail of rails.filter(item => item.through !== 'none')) {
    assert(rail.through.includes(rails[0].colour), 'straight rail behind elbow');
  }
  return main[0].colour;
}

async function exerciseCompact() {
  await open();
  await title().tap();
  await page.keyboard.insertText('Birdwatching');
  await prose().tap();
  await page.keyboard.insertText('Saw');
  await keep();
  const map = page.getByRole('list', { name: 'Editing steps' });
  const steps = map.getByRole('listitem');
  const current = map.locator('[aria-current=step]');
  const append = async text => {
    await prose().tap();
    await page.keyboard.press('End');
    await page.keyboard.insertText(text);
    await historyPanel();
  };
  await append(' two');
  await button('Close history').tap();
  await append(' birds');
  await button('Close history').tap();
  await append(' here');
  await button('Undo').tap();
  await button('Close history').tap();
  await append(' there');
  await current.filter({ hasText: 'there' }).waitFor();
  await map.getByText('Earlier · Local fork revision').waitFor();
  assert.equal(await steps.count(), 7);
  const filter = page.getByRole('checkbox', { name: 'Only show revisions' });
  await filter.tap();
  await steps.nth(5).waitFor({ state: 'hidden' });
  assert.equal(await steps.count(), 5);
  await map.getByText('Opening state').waitFor();
  await map.getByText(/Kept revision 1/).waitFor();
  await map.getByText(/Local fork revision/).waitFor();
  await current.filter({ hasText: 'there' }).waitFor();
  await checkTrackColours(map);
  await page.screenshot({path: resolve(root, '../only-revisions.png')});
  await map.getByRole('button', { name: /Alternative.*here/ }).tap();
  await current.filter({ hasText: 'here' }).waitFor();
  await button('Undo').tap();
  await button('Undo').tap();
  await current.filter({ hasText: 'two' }).waitFor();
  assert.equal(await steps.count(), 6, 'undo reveals the current step');
  await map.getByRole('button', { name: /Alternative.*there/ }).tap();
  await current.filter({ hasText: 'there' }).waitFor();
  await filter.press('Space');
  await steps.nth(6).waitFor();
  assert.equal(await steps.count(), 7);
  const compact = button('Compact history');
  const dialog = page.getByRole('alertdialog');
  const accept = dialog.getByRole('button', { name: 'Compact', exact: true });
  await compact.tap();
  await dialog.getByText(/remove 2 steps.*5 steps will remain/).waitFor();
  assert(await button('Cancel').evaluate(el => el === document.activeElement));
  await dialog.evaluate(el => Promise.all(el.getAnimations()
    .map(animation => animation.finished)));
  await page.screenshot({path: resolve(root, '../compact.png')});
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await steps.count(), 7);
  await page.context().setOffline(true);
  await compact.press('Enter');
  await accept.press('Enter');
  await dialog.waitFor({state: 'hidden'});
  await steps.nth(5).waitFor({state: 'hidden'});
  assert.equal(await steps.count(), 5);
  await page.screenshot({path: resolve(root, '../compacted.png')});
  await button('Undo').tap();
  await current.filter({ hasText: 'Local fork revision' }).waitFor();
  await button('Close history').tap();
  assert.equal(await prose().innerText(), 'Saw two birds');
  await waitForDraft();
  await page.reload();
  await prose().waitFor();
  await historyPanel();
  await button('Redo').tap();
  await current.filter({ hasText: 'there' }).waitFor();
  await map.getByRole('button', { name: /Alternative.*here/ }).tap();
  await current.filter({ hasText: 'here' }).waitFor();
  await button('Close history').tap();
  assert.equal(await prose().innerText(), 'Saw two birds here');
  await append(' again');
  assert.equal(await steps.count(), 6);
  await map.getByText(/Kept revision 1/).waitFor();
  await map.getByText(/Local fork revision/).waitFor();
  await map.getByRole('button', { name: /Alternative.*there/ }).tap();
  await current.filter({ hasText: 'there' }).waitFor();
  const remove = map.getByRole('button', { name: 'Remove branch' });
  assert.equal(await remove.count(), 1);
  await page.screenshot({path: resolve(root, '../branch-actions.png')});
  await remove.tap();
  await dialog.getByText(/remove 2 steps.*again/).waitFor();
  assert(await button('Cancel').evaluate(el => el === document.activeElement));
  await dialog.evaluate(el => Promise.all(el.getAnimations()
    .map(animation => animation.finished)));
  await page.screenshot({path: resolve(root, '../remove-branch.png')});
  await button('Cancel').tap();
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await steps.count(), 6);
  await remove.tap();
  await dialog.getByRole('button', { name: 'Remove branch' }).tap();
  await dialog.waitFor({state: 'hidden'});
  await steps.nth(4).waitFor({state: 'hidden'});
  assert.equal(await steps.count(), 4);
  assert.equal(await remove.count(), 0);
  await page.reload();
  await prose().waitFor();
  assert.equal(await prose().innerText(), 'Saw two birds there');
  await historyPanel();
  await map.getByText(/Local fork revision/).waitFor();
  assert.equal(await steps.count(), 4);
  await button('Undo').tap();
  await current.filter({ hasText: 'Local fork revision' }).waitFor();
  assert.equal(await remove.count(), 0, 'redo path is protected');
  console.log('Cancel, remove only the alternative ending and recover the fork passed');
  assert.deepEqual(errors, []);
  console.log('Compact confirmation, cancel, offline reload and both branches passed');
}

async function checkOrigin(tab) {
  await tab.getByLabel('Notebook title', { exact: true }).waitFor();
  const draft = tab.locator('.solid-cobalt-draft');
  assert.equal(await draft.getByText('Origin', { exact: true }).count(), 0);
  await tab.getByRole('button', { name: 'History', exact: true }).tap();
  const history = tab.getByRole('complementary', { name: 'History' });
  await history.getByText('Origin', { exact: true }).press('Enter');
  const source = await tab.evaluate(() => solidCobaltApp.runtime.documents.book.source);
  await history.getByText(source.target, { exact: true }).waitFor();
  await history.getByText(source.at, { exact: true }).waitFor();
  await history.getByRole('button', { name: 'Close history' }).tap();
}

async function exerciseBorrowTabs() {
  await open();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await title().tap();
  await page.keyboard.insertText('Original');
  await prose().tap();
  await page.keyboard.insertText('First wording');
  await keep();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' plus edits');
  await keep();
  await historyPanel();
  await page.context().setOffline(true);
  const original = page;
  const first = original.locator('.solid-cobalt-map > li')
    .filter({ hasText: 'Kept revision 1' });
  await first.locator('[data-step]').tap();
  await first.locator('[aria-current=step]').waitFor();
  await button('Close history').tap();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' another way');
  await keep(true);
  await page.reload();
  await prose().waitFor();
  assert.equal(await prose().innerText(), 'First wording another way');
  const [opening, second, third] = await page.evaluate(() =>
    [...solidCobaltApp.runtime.documents.book.revisions.values()]);
  assert.equal(second.parent, opening.id);
  assert.equal(third.parent, opening.id);
  await historyPanel();
  const opened = original.context().waitForEvent('page', { timeout: 5000 });
  await first.getByRole('button', { name: 'Borrow' }).press('Enter');
  const copy = await opened;
  copy.setDefaultTimeout(7500);
  await checkOrigin(copy);
  assert.equal(await copy.locator('.solid-cobalt-prose').innerText(), 'First wording');
  assert.equal(await button('Borrow').count(), 3);
  await button('Close history').tap();
  const rename = async (tab, text) => {
    await tab.getByLabel('Notebook title').fill(text);
    await tab.evaluate(() => solidCobaltApp.runtime.documents.pending);
  };
  await Promise.all([rename(original, 'Source updated'), rename(copy, 'Copy updated')]);
  await Promise.all([original.reload(), copy.reload()]);
  for (const [tab, name] of [[original, 'Source updated'], [copy, 'Copy updated']]) {
    await tab.getByLabel('Notebook title').waitFor();
    assert.equal(await tab.getByLabel('Notebook title').innerText(), name);
    await tab.getByRole('button', { name: 'More', exact: true }).tap();
    await tab.getByRole('button', { name: 'Local copies', exact: true }).tap();
    const list = tab.locator('#solid-cobalt-local');
    await list.getByText(/Source updated/).waitFor();
    await list.getByText(/Copy updated/).waitFor();
  }
  console.log('Offline Borrow and simultaneous edits survived reload in both tabs');
  page = copy;
  await button('Close local copies').tap();
  await keep();
  await historyPanel();
  const expected = await copy.evaluate(() => {
    const { book } = solidCobaltApp.runtime.documents;
    return [{ target: book.id, at: book.current.id, author: book.current.author },
      ...book.provenance];
  });
  assert.equal(expected.length, 2);
  const next = copy.context().waitForEvent('page', { timeout: 5000 });
  await copy.locator('[aria-current=step]').locator('..')
    .getByRole('button', { name: 'Borrow' }).tap();
  page = await next;
  page.setDefaultTimeout(7500);
  await checkOrigin(page);
  await original.close();
  await copy.close();
  await page.reload();
  await title().waitFor();
  assert.equal(await title().innerText(), 'Copy updated');
  assert.deepEqual(await page.evaluate(() =>
    solidCobaltApp.runtime.documents.book.provenance), expected);
  await historyPanel();
  assert.equal(await page.locator('[data-step]').count(), 1);
  console.log('Both origins survived a second Borrow and an offline reload');
}

async function exerciseMap() {
  await open();
  await title().tap();
  await page.keyboard.insertText('Morning bird count');
  await prose().tap();
  await page.keyboard.insertText('Herons landed.');
  await keep(false, 'First count <draft>');
  await prose().tap();
  await page.keyboard.press('Home');
  await page.keyboard.insertText('Thirteen ');
  await historyPanel();
  await button('Undo').tap();
  await button('Close history').tap();
  await prose().tap();
  await page.keyboard.press('Home');
  await page.keyboard.insertText('Four ');
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await prose().waitFor();
  await historyPanel();
  const map = page.getByRole('list', { name: 'Editing steps' });
  const draft = page.locator('.solid-cobalt-prose');
  await map.getByText('First count <draft>').waitFor();
  // With the duplicate list gone, use a short viewport to exercise
  // a partially visible row even on this five-step history.
  await page.setViewportSize({ width: 360, height: 560 });
  const other = map.getByRole('button', { name: /Alternative.*Thirteen/ });
  const four = map.getByRole('button', { name: /Alternative.*Four/ });
  const here = map.locator('[aria-current=step]:focus');
  const action = (step, name) => step.locator('..')
    .getByRole('button', { name, exact: true });
  const compare = step => action(step, 'Compare');
  await other.waitFor();
  const layout = () => map.locator('[data-step]').evaluateAll(buttons =>
    buttons.map(button => [
      button.dataset.step, button.offsetLeft, button.parentElement.offsetTop
    ]));
  const steps = await map.getByRole('listitem').count();
  assert.equal(await map.getByRole('button', { name: 'Compare' }).count(), steps);
  const remove = map.getByRole('button', { name: 'Remove branch' });
  assert.equal(await remove.count(), 1);
  assert.equal(await button('Borrow').count(), 1);
  assert.equal(await button('Continue').count(), 1);
  assert(await remove.evaluate(el => el.offsetWidth >= 44 && el.offsetHeight >= 44));
  assert(await map.getByRole('button', { name: 'Compare' }).evaluateAll(buttons =>
    buttons.every(button => getComputedStyle(button).opacity === '1' &&
      button.offsetWidth >= 44 && button.offsetHeight >= 44 &&
      button.getAttribute('aria-describedby') === button.previousElementSibling.id)));
  assert.equal(await draft.innerText(), 'Four Herons landed.');
  assert.equal(await map.locator('[data-fork]').count(), 1);
  assert.equal(await map.locator('[data-end=fork]').count(), 1);
  const fork = map.locator('[data-end=fork] .solid-cobalt-rail');
  assert(await fork.evaluate(rail => {
    const elbow = getComputedStyle(rail, '::before');
    const station = getComputedStyle(rail, '::after');
    return rail.offsetWidth > 0 && rail.offsetHeight > 40 &&
      getComputedStyle(rail).boxShadow !== 'none' &&
      parseFloat(elbow.borderBottomWidth) > 0 &&
      parseFloat(station.width) > 0;
  }), 'branch, station and continuing track are drawn');
  const activeColour = await checkTrackColours(map);
  await page.screenshot({ path: resolve(root, '../fork.png') });
  await checkHistoryBar(true);
  const original = await layout();
  const colour = step => step.locator('..').locator('.solid-cobalt-rail')
    .evaluate(el => getComputedStyle(el).color);
  const inactiveColour = await colour(other);
  const scroll = page.getByRole('complementary', { name: 'History' })
    .locator('.solid-side-content');
  // Leave the top of the selected row outside the scroll pane. Use a
  // direct tap so browser automation does not scroll the row first.
  await other.evaluate(el => {
    const pane = el.closest('.solid-side-content');
    pane.scrollTop += el.getBoundingClientRect().top -
      pane.getBoundingClientRect().top + 20;
  });
  const offset = await scroll.evaluate(el => el.scrollTop);
  const box = await other.boundingBox();
  const pane = await scroll.boundingBox();
  assert(box.y < pane.y && box.y + box.height > pane.y + 20);
  await page.touchscreen.tap(box.x + 28, pane.y + 20);
  await here.filter({ hasText: 'Thirteen' }).waitFor();
  assert.equal(await scroll.evaluate(el => el.scrollTop), offset);
  assert.equal(await colour(four), inactiveColour);
  assert.equal(await draft.innerText(), 'Thirteen Herons landed.');
  assert.deepEqual(await layout(), original);
  assert.equal(await checkTrackColours(map), activeColour);
  await four.tap();
  await here.filter({ hasText: 'Four' }).waitFor();
  await here.tap();
  assert.equal(await draft.innerText(), 'Four Herons landed.');
  assert.deepEqual(await layout(), original);
  await compare(other).tap();
  const fixed = page.getByRole('region', { name: 'Read-only version' });
  await fixed.getByText('Thirteen', { exact: true }).waitFor();
  await button('Editing').tap();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' At dawn.');
  await button('Read-only').tap();
  assert.doesNotMatch(await fixed.innerText(), /dawn/);
  await page.setViewportSize({ width: 1300, height: 800 });
  await prose().waitFor();
  assert((await prose().boundingBox()).x < (await fixed.boundingBox()).x);
  await page.waitForFunction(() => CSS.highlights.get('solid-cobalt-draft')?.size > 0);
  await button('History').click();
  await map.getByText('Alternative · Reference').waitFor();
  await checkHistoryBar(false);
  const source = map.getByRole('button', { name: /Earlier.*Kept revision 1/ });
  const opacity = step => compare(step).evaluate(button =>
    getComputedStyle(button).opacity);
  assert.equal(await opacity(source), '1', 'touch icons stay visible at desktop width');
  await page.screenshot({ path: resolve(root, '../together.png') });
  await compare(source).click();
  await fixed.getByText('Herons landed.', { exact: true }).waitFor();
  assert.equal(await prose().innerText(), 'Four Herons landed. At dawn.');
  await page.mouse.move(0, 0);
  await other.focus();
  assert.equal(await opacity(other), '1');
  await page.keyboard.press('Tab');
  assert(await compare(other).evaluate(el => el === document.activeElement));
  await page.keyboard.press('Enter');
  await fixed.getByText('Thirteen', { exact: true }).waitFor();
  await button('Undo').click();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').innerText === 'Four Herons landed.');
  await fixed.getByText('Thirteen', { exact: true }).waitFor();
  await button('Redo').click();
  await other.hover();
  await other.click();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').innerText === 'Thirteen Herons landed.');
  await page.getByText('No differences').waitFor();
  await here.filter({ hasText: 'Thirteen' }).waitFor();
  await four.focus();
  assert.equal(await prose().innerText(), 'Thirteen Herons landed.');
  await page.keyboard.press('Enter');
  await here.filter({ hasText: 'Four' }).waitFor();
  assert.equal(await checkTrackColours(map), activeColour);
  await fixed.getByText('Thirteen', { exact: true }).waitFor();
  await other.hover();
  await other.click();
  await page.getByText('No differences').waitFor();
  await prose().click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' Again.');
  await fixed.getByText('Thirteen Herons landed.', { exact: true }).waitFor();
  await page.getByText('1 of 1 · Edited').waitFor();
  await title().click();
  assert(await title().evaluate(el => el === document.activeElement));
  await page.keyboard.press('End');
  await page.keyboard.insertText(' today');
  await page.getByText('2 of 2 · Edited').waitFor();
  await button('Next change').click();
  await page.getByText('1 of 2 · Edited').waitFor();
  assert.equal(await page.getByText('Change details').count(), 0);
  await button('Close comparison').click();
  await fixed.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => CSS.highlights.has('solid-cobalt-draft')), false);
  assert.deepEqual(errors, []);
  // Both branches received independent edits. Reopen either tip after
  // offline recovery, compare the two and check for phantom edits.
  await waitForDraft();
  await page.reload();
  await prose().waitFor();
  await historyPanel();
  const dawn = map.getByRole('button', { name: /Alternative.*At dawn/ });
  await dawn.waitFor();
  const both = await layout();
  assert.equal(both.length, steps + 3);
  const latest = map.locator('[aria-current=step]');
  await compare(latest).click();
  await dawn.click();
  await here.filter({ hasText: 'At dawn' }).waitFor();
  assert.equal(await prose().innerText(), 'Four Herons landed. At dawn.');
  assert.match(await fixed.innerText(), /Thirteen Herons landed. Again./);
  assert.equal((await layout()).length, both.length);
  // The earlier title is about to disappear. Warn before removing
  // a pinned step. Keep a surviving reference attached to its own edit.
  const compact = button('Compact history');
  const dialog = page.getByRole('alertdialog');
  const originalTitle = map.getByRole('button', { name: /Earlier.*Morning bird count/ });
  await compare(originalTitle).click();
  await compact.click();
  await dialog.getByText(/Compare will close/).waitFor();
  await button('Cancel').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal((await layout()).length, both.length);
  const updatedTitle = map.getByRole('button', { name: /Alternative.*today/ });
  await compare(updatedTitle).click();
  await compact.click();
  await dialog.getByRole('button', { name: 'Compact', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  await originalTitle.waitFor({ state: 'hidden' });
  assert.equal((await layout()).length, both.length - 1);
  assert.match(await updatedTitle.innerText(), /Reference/);
  assert.match(await fixed.innerText(), /Thirteen Herons landed. Again./);
  assert.equal(await prose().innerText(), 'Four Herons landed. At dawn.');
  await updatedTitle.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  assert(await remove.evaluate(el => el === document.activeElement));
  await page.keyboard.press('Enter');
  await dialog.getByText(/Compare will close/).waitFor();
  await dialog.getByRole('button', { name: 'Remove branch' }).press('Enter');
  await fixed.waitFor({ state: 'hidden' });
  await here.filter({ hasText: 'At dawn' }).waitFor();
  assert.equal(await remove.count(), 0);
  assert.equal(await prose().innerText(), 'Four Herons landed. At dawn.');
  assert.deepEqual(errors, []);
  console.log('Offline fork, independent edits, comparison and stable reopen passed');
  await page.context().close();
  await exercisePointer();
}

try {
  if (process.env.DESIGN) {
    await exerciseDesign();
    await page.context().close();
    await exerciseMousePivots();
    assert.deepEqual(errors, []);
  }
  else if (process.env.DEFINITIONS) {
    await open();
    const { trial, standalone, types } = await import('./definitions-browser.mjs');
    await types({ page, button, prose, insert, checkWidth, waitForDraft,
      historyPanel, root });
    await page.context().close();
    await open();
    await standalone({ page, button, prose, insert, checkWidth, waitForDraft,
      historyPanel, root });
    await page.context().close();
    await open();
    await trial({ page, button, prose, insert, checkWidth, waitForDraft,
      historyPanel, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.BROKEN_DRAFT) {
    await open();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await waitForDraft();
    // In this isolated browser profile, leave an index entry whose
    // selected draft cannot open. Other notebooks must remain usable.
    const broken = await page.evaluate(async () => {
      const docs = solidCobaltApp.runtime.documents;
      await docs.store(docs.id).save('');
      return docs.id;
    });
    await page.context().setOffline(true);
    await page.reload();
    await page.getByText(/Missing draft/).first().waitFor();
    const create = page.getByRole('link', { name: 'New notebook' });
    await create.press('Enter');
    await prose().first().waitFor();
    await prose().first().tap();
    await page.keyboard.type('Still working');
    await waitForDraft();
    assert.notEqual(await page.evaluate(() => solidCobaltApp.runtime.documents.id), broken);
    await page.reload();
    await prose().first().filter({ hasText: 'Still working' }).waitFor();
    assert.deepEqual(errors, []);
    console.log('Unreadable draft leaves New notebook and offline editing usable');
  }
  else if (process.env.FLICKER) {
    await open();
    const { trial } = await import('./flicker-browser.mjs');
    await trial({ page, button, insert, waitForDraft });
    assert.deepEqual(errors, []);
  }
  else if (process.env.REPEAT_TABLE) {
    await open();
    const { repeatTable } = await import('./tables-browser.mjs');
    await repeatTable({ page, button, insert, waitForDraft });
    assert.deepEqual(errors, []);
  }
  else if (process.env.INSPECT_TABLE) {
    await open();
    const { inspectTable } = await import('./tables-browser.mjs');
    await inspectTable({ page, button, insert, more, checkWidth, root, waitForDraft });
    assert.deepEqual(errors, []);
  }
  else if (process.env.HEADINGS) {
    await open();
    const { headings } = await import('./tables-browser.mjs');
    await headings({ page, button, prose, insert, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.TABLES) {
    await open();
    const { trial } = await import('./tables-browser.mjs');
    await trial({ page, button, insert, more, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.PAGES) {
    await open();
    const { trial } = await import('./pages-browser.mjs');
    await trial({ page, button, insert, more, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.WRITING) {
    await open();
    const { trial } = await import('./writing-browser.mjs');
    await trial({ page, button, prose, insert, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.USES) {
    await open();
    const { trial } = await import('./uses-browser.mjs');
    await trial({ page, button, prose, insert, more, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.INSPECT) {
    await open();
    const { trial } = await import('./inspector-browser.mjs');
    await trial({ page, button, prose, insert, more, checkWidth, waitForDraft,
      root, setOnline: value => { online = value; } });
    assert.deepEqual(errors, []);
  }
  else if (process.env.VALUES) {
    await open();
    const { trial } = await import('./values-browser.mjs');
    await trial({ page, button, prose, insert, more, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.IMPORTS) {
    await open();
    const { trial } = await import("./imports-browser.mjs");
    await trial({ page, button, prose, insert, more, checkWidth, waitForDraft, root });
    assert.deepEqual(errors, []);
  }
  else if (process.env.CALCULATE) {
    await open(Boolean(process.env.MEASURE));
    const { trial } = await import('./reactive-browser.mjs');
    await trial({ page, button, prose, insert, keep, checkWidth, waitForDraft,
      root, setRuntimeOnline: value => { runtimeOnline = value; },
      downloads: () => runtimeDownloads });
    assert.deepEqual(errors, []);
  }
  else if (process.env.BORROW) {
    await exerciseBorrowTabs();
  }
  else if (process.env.COMPACT) {
    await exerciseCompact();
  }
  else if (process.env.BREAKS) {
    await exerciseLineBreaks();
  }
  else if (process.env.MAP) {
    await exerciseMap();
  }
  else if (process.env.AUTO_SYNC) {
    await exerciseSync();
  }
  else if (collections) {
    await exerciseCollections();
  }
  else {
    await exerciseEditor();
    await page.context().close();
    await exerciseMap();
    await page.context().close();
    await exerciseLineBreaks();
    await page.context().close();
    await exerciseCompact();
    await page.context().close();
    await exerciseBorrowTabs();
  }
}
catch (error) {
  console.error(error);
  console.error('Focus', await page.evaluate(() => document.activeElement?.outerHTML.slice(0,320)));
  await page.screenshot({path: resolve(root, '../failure.png'), fullPage:true});
  console.error(errors, await page.locator('body').innerText());
  for (const frame of page.frames().slice(1)) {
    console.error(await frame.locator('body').innerText());
  }
  throw error;
}
finally {
  await browser.close();
  server.close();
}
