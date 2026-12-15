import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';


const root = resolve(process.argv[2], 'www');
const files = new Map();
const pod = process.env.TRIAL_POD;
if (pod) {
  assert.match(pod, /^http:\/\/127\.0\.0\.1:\d+\/$/);
}
const filename = 'budget-' + crypto.randomUUID().slice(-8) + '.ttl';
let saved;
let network;
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.ttl': 'text/turtle', '.svg': 'image/svg+xml'
};
let origin;
let online = true;
let writes = 0;
const markdownPath = '/assets/notebook/blocks/markdown.min.js';
let downloads = 0;
let damageModule = false;
let untrustedRequests = 0;
const server = createServer(async (request, response) => {
  const { pathname, href } = new URL(request.url, origin);
  response.setHeader('Cache-Control', 'no-store');
  // Count both normal browser and offline worker requests.
  if (pathname === '/unknown-editor.js') {
    untrustedRequests++;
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
      pathname.startsWith('/storage/')) {
    if (!online) {
      response.writeHead(503).end();
      return;
    }
    response.setHeader('Content-Type', 'text/turtle');
    if (pathname === '/profile' || pathname === '/other') {
      response.end(`<${href}#me> <http://www.w3.org/ns/pim/space#storage>
        <${pod || origin + '/storage/' }>.`);
      return;
    }
    if (pathname === '/storage/') {
      const ldp = 'http://www.w3.org/ns/ldp#';
      response.end(`<${href}> a <${ldp}BasicContainer>.\n` +
        [...files.keys()].map(file =>
          `<${href}> <${ldp}contains> <${file}>. <${file}> a <${ldp}Resource>.`
        ).join('\n'));
      return;
    }
    const file = files.get(href);
    if (request.method === 'PUT') {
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
const onDevice = () => page.locator('summary', { hasText: 'On this device' });
async function open(measure = false) {
  page = await browser.newPage({
    viewport: { width: 360, height: 800 }, hasTouch: true
  });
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
  await button('Open…').tap();
  const picker = page.frameLocator('.muze-solid-ui-capability-frame');
  await picker.locator('[data-simply-command=selectResource]')
    .filter({ hasText: other }).tap();
  const fallback = page.getByRole('region', { name: 'Read-only block' });
  await fallback.getByText('Unavailable block · ' + unknown).waitFor();
  await prose().first().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' updated');
  await button('Save to Pod').tap();
  await page.getByText('Saved on Pod', { exact: true }).waitFor();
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
  await button('+ Markdown').tap();
  await editor().fill('## Stored');
  await button('Keep revision').tap();
  await page.getByText('Revision 1 · Editing').waitFor();
  assert.equal(downloads, before + 1);
  await button('Remove Markdown block').tap();
  await editor().waitFor({ state: 'hidden' });
  await button('Keep revision').tap();
  await page.getByText('Revision 2 from 1 · Editing').waitFor();
  await evictMarkdown();
  await page.reload();
  await prose().waitFor();
  await button('Compare').first().tap();
  await page.getByRole('heading', { name: 'Reference → draft' }).waitFor();
  assert.equal(downloads, before + 1, 'old revisions do not need an editor');
  await button('Close comparison').tap();
  await button('Continue').first().tap();
  await editor().waitFor();
  assert.equal(downloads, before + 2, 'continuing an old revision needs its editor');
  await evictMarkdown();
  online = false;
  await page.context().setOffline(true);
  await page.reload();
  const fallback = page.getByRole('region', { name: 'Read-only block' });
  await fallback.getByText('## Stored').waitFor();
  await checkWidth();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' offline');
  await page.getByText('Draft on this device', { exact: true }).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('.solid-cobalt-unavailable:focus').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.solid-cobalt-prose:focus').waitFor();
  await button('Keep revision').tap();
  await page.getByText('Revision 3 from 1 · Editing').waitFor();
  await page.context().setOffline(false);
  online = true;
  damageModule = true;
  await page.reload();
  await fallback.getByText('## Stored').waitFor();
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

try {
  await open(Boolean(process.env.MEASURE));
  await checkWidth();
  await title().tap();
  await page.keyboard.insertText('Field notes');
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
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  assert.equal(downloads, 0, 'shell installation must skip Markdown');
  await prose().first().tap();
  await page.keyboard.insertText('First paragraph');
  await page.keyboard.press('Control+a');
  await button('Bold').tap();
  await prose().first().locator('strong').waitFor();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  await page.locator('[data-kind=prose] [contenteditable]:focus').waitFor();
  await page.keyboard.insertText('Last paragraph');
  await prose().first().tap();
  await button('+ Markdown').tap();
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
    document.querySelector('[data-kind=markdown] textarea')?.value.includes('First'));
  assert.equal(await editor().inputValue(), '## Birds\nFirst **draft** <b>test</b>');
  await button('Redo').tap();
  await editor().waitFor();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea')?.value.includes('A First'));
  await page.keyboard.press('Control+End');
  await page.keyboard.press('ArrowRight');
  await page.locator('[data-kind=prose] [contenteditable]:focus').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('textarea:focus').waitFor();
  await editor().fill('First <b>draft</b>');
  await button('Keep revision').press('Enter');
  await page.getByText('Revision 1 · Editing').waitFor();
  await page.locator('[data-cobalt-app] textarea:focus').waitFor({ timeout: 1800 });
  await editor().fill('Second');
  await button('Keep revision').tap();
  await page.getByText('Revision 2 from 1 · Editing').waitFor();
  await page.locator('[data-cobalt-app] textarea:focus').waitFor({ timeout: 1800 });
  await button('Continue').first().tap();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea').value.startsWith('First'));
  await page.locator('[data-cobalt-app] [contenteditable]:focus').waitFor({ timeout: 1800 });
  await editor().fill('Another path');
  await button('Keep revision').tap();
  await page.locator('li.solid-cobalt-row').filter({
    hasText: /Revision 3 from 1 · Editing.*Another path/s
  }).waitFor();
  await page.locator('[data-cobalt-app] textarea:focus').waitFor({ timeout: 1800 });
  await page.locator('li.solid-cobalt-row').filter({ hasText: 'Second' })
    .getByRole('button', { name: 'Compare' }).press('Enter');
  await page.locator('[data-change=added]').first().waitFor();
  assert.equal(await editor().inputValue(), 'Another path');
  await page.locator('[data-change=removed]').first().waitFor();
  for (const [kind, line] of [['added', 'underline'], ['removed', 'line-through']]) {
    const change = page.locator('[data-change=' + kind + ']').first();
    assert.equal(await change.evaluate(el =>
      getComputedStyle(el).textDecorationLine), line);
  }
  await page.screenshot({ path: resolve(root, '../phone.png'), fullPage: true });
  await button('Close comparison').press('Enter');
  await button('Save to Pod').tap();
  const picker = () => page.frameLocator('.muze-solid-ui-capability-frame');
  await picker().locator('#muze-solid-files-save input[name=name]').fill(filename);
  await picker().locator('button[form=muze-solid-files-save]').tap();
  const url = (pod || origin + '/storage/') + filename;
  await page.getByText(url, { exact: true }).first().waitFor();
  assert.match(saved, /Another path/);
  assert.doesNotMatch(saved, /urn:muze:cobalt:device:/);
  assert.equal(downloads, 1);
  await page.context().close();
  await open();
  await button('Open…').tap();
  await picker().locator('[data-simply-command=selectResource]')
    .filter({ hasText: filename }).tap();
  await page.getByText(url, { exact: true }).first().waitFor();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Another path');
  assert.equal(await title().innerText(), 'Field notes');
  assert.equal(await prose().first().locator('strong').innerText(), 'First paragraph');
  assert.equal(await prose().last().innerText(), 'Last paragraph');
  await page.getByText('Revision 3 from 1 · Editing').waitFor();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  online = false;
  await page.context().setOffline(true);
  await editor().fill('Working offline');
  await page.getByText('Draft on this device', { exact: true }).waitFor();
  await page.reload();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), 'Working offline');
  assert.equal(downloads, 2, 'one module per fresh browser context');
  assert.equal(await button('Borrow').count(), 3);
  await page.context().setOffline(false);
  online = true;
  await page.reload();
  await editor().waitFor();
  await button('Save to Pod').tap();
  await page.getByText('Saved on Pod', { exact: true }).waitFor();
  assert.match(saved, /Working offline/);
  await button('Borrow').first().tap();
  await page.getByText('Origin', { exact: true }).waitFor();
  assert.equal(await editor().inputValue(), 'First <b>draft</b>');
  await onDevice().tap();
  const original = page.locator('li').filter({ hasText: url })
    .filter({ has: button('Cite') });
  await original.getByRole('button', { name: 'Cite' }).tap();
  await page.getByText('Citation', { exact: true }).waitFor();
  await original.getByRole('button', { name: 'Link' }).tap();
  await page.getByText('Live link', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Field notes · ' + url }).first().tap();
  await page.getByRole('heading', { name: 'Reference → draft' }).waitFor();
  await page.setViewportSize({ width: 320, height: 720 });
  await checkWidth();
  await page.setViewportSize({ width: 1152, height: 800 });
  await page.screenshot({ path: resolve(root, '../desktop.png'), fullPage: true });
  await page.evaluate(() => {
    localStorage.setItem('solid-apps.webId', location.origin + '/other#me');
  });
  await page.reload();
  await prose().waitFor();
  assert.equal(await editor().count(), 0);
  assert.equal(await prose().textContent(), '');
  assert.equal(await button('Borrow').count(), 0);
  await checkWidth();
  // Start without any history on this account. Exercise structural undo,
  // keyboard formatting across rich paragraphs and independent block undo.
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
  await button('Undo').click();
  await page.locator('.solid-cobalt-prose em').first().waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.solid-cobalt-prose em').count(), 0);
  await button('Redo').click();
  await prose().first().locator('em').waitFor();
  await prose().last().locator('em').waitFor();
  await prose().last().click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+k');
  await page.getByLabel('Link address').fill('https://example.test/guide');
  await button('Apply link').click();
  await prose().last().locator('a').waitFor();
  await button('+ Markdown').click();
  await editor().fill('## Local');
  await prose().first().click();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' pole');
  await editor().click();
  await button('Undo in block').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea')?.value === '');
  assert.equal(await prose().first().innerText(), 'North pole');
  await button('Undo').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-kind=markdown] textarea')?.value === '## Local');
  await button('+ Text').click();
  await prose().nth(2).waitFor();
  await page.keyboard.type('After');
  await button('Remove Markdown block').click();
  await editor().waitFor({ state: 'hidden' });
  await button('Undo').click();
  await editor().waitFor();
  assert.equal(await editor().inputValue(), '## Local');
  assert.equal(await prose().last().innerText(), 'After');
  await button('Both').click();
  await preview().getByRole('heading', { name: 'Local' }).waitFor();
  await button('+ Markdown').click();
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
  await button('Undo').click();
  await prose().nth(3).waitFor({ state: 'hidden' });
  assert.equal(await prose().last().innerText(), 'After');
  assert.equal(await editor().inputValue(), '## Local');
  await exerciseModules();
  assert.deepEqual(errors, []);
  console.log('Phone, picker, fresh read, offline reload and save passed', url);
}
catch (error) {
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
