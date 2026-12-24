import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { openNotebook } from '../src/notebook/document.mjs';
import { stylesheet } from '../experiments/views/source.mjs';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4652/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  page.context().setDefaultTimeout(10000);
  page.context().on('request', request => {
    if (!request.url().startsWith(base.origin + '/')) {
      errors.push(request.url());
    }
  });
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const samples = '.solid-cobalt-blocks .solid-cobalt-specimen';
  const actions = button('Select Project actions');
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const css = panel.getByLabel('CSS source', { exact: true });
  const start = Date.now();
  await page.goto(new URL('studio.html', base).href);
  await actions.press('Enter');
  await css.waitFor();
  console.log('Phone, first editable specimen in ms', Date.now() - start);
  assert.equal(await page.locator(samples).count(), 27);
  assert.deepEqual(await page.evaluate(() =>
    window.solidCobaltApp.data.solidCobaltBody.filter(row => row.issue)), []);
  const html = panel.getByLabel('HTML source', { exact: true });
  const markup = await html.inputValue();
  const feedback = panel.locator('.solid-cobalt-design-error');
  await html.fill('<input type="file" disabled>');
  await feedback.getByText(/disabled text input/).waitFor();
  await html.fill('<nav><button>Home</button></nav>');
  await panel.frameLocator('iframe').first().getByRole('navigation').waitFor();
  await html.fill(markup);
  const source = await css.inputValue();
  assert.match(source, /--ds-button-radius: 2px/);
  const updated = source.replace('--ds-button-radius: 2px', '--ds-button-radius: 19px');
  const download = button('Download all CSS');
  await css.fill(updated + '\n.bad {');
  await page.locator('[data-simply-field="solidCobaltDownload"]:disabled')
    .waitFor({ state: 'attached' });
  await css.fill(updated);
  const primary = panel.frameLocator('iframe').first().locator('.ds-button-primary');
  await primary.waitFor();
  await primary.evaluate(el => {
    if (getComputedStyle(el).borderRadius !== '19px') {
      throw new Error('studio: Wrong preview radius');
    }
  });
  await css.focus();
  await css.press('Escape');
  await actions.and(page.locator(':focus')).waitFor();
  await button('More').click();
  const single = page.waitForEvent('download');
  await button('Download buttons.css').click();
  const sourceFile = await single;
  assert.equal(sourceFile.suggestedFilename(), 'buttons.css');
  assert.equal(await readFile(await sourceFile.path(), 'utf8'),
    updated.slice('/* buttons.css */\n'.length));
  await button('More').click();
  const event = page.waitForEvent('download');
  await download.click();
  const file = await event;
  const exported = await readFile(await file.path(), 'utf8');
  assert(exported.includes(updated));
  const guide = await readFile(new URL('../demos/the-ds.ttl', import.meta.url), 'utf8');
  const original = stylesheet(openNotebook(guide).current.markdown);
  const shipped = original.replace('--ds-button-radius: 2px', '--ds-button-radius: 19px');
  const normalise = text => text.replace(/\s+$/gm, '').trim();
  assert.match(exported, /@font-face/);
  assert(!exported.includes('.guide-cover'));
  assert(!exported.includes('--guide-'));
  const sheet = exported.split('/* MIT License')[0];
  assert.equal(normalise(sheet.slice(sheet.indexOf('/* layers.css */'))),
    normalise(shipped));
  assert(!exported.includes('<button'));
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  const palette = page.frameLocator(samples).nth(4).locator('.guide-swatches strong');
  await palette.first().waitFor();
  const sample = page.frameLocator(samples).nth(4).locator('.guide-primary');
  assert(await sample.evaluate(node => {
    const styles = getComputedStyle(node);
    const primary = styles.getPropertyValue('--ds-primary').trim();
    return primary && primary === styles.getPropertyValue('--guide-primary').trim();
  }));
  assert.deepEqual(await palette.allTextContents(),
    ['Primary', 'Support', 'Mist', 'Silver', 'Slate', 'Ink']);
  await page.waitForFunction(() => document.fonts.size >= 3);
  for (const root of [page.locator('.solid-cobalt-blocks'),
    page.frameLocator(samples).nth(3).locator('.guide-fonts')]) {
    const loaded = await root.evaluate(async node => {
      const fonts = node.ownerDocument.fonts;
      return Promise.all(['Alegreya Sans', 'Quicksand'].map(async name =>
        (await fonts.load('bold 24px "' + name + '"')).length > 0));
    });
    assert.deepEqual(loaded, [true, true]);
  }
  const notice = button('Select Notice');
  await notice.evaluate(node => node.scrollIntoView({ block: 'center' }));
  await notice.click();
  const beforeInspect = await notice.boundingBox();
  await page.getByRole('group', { name: 'Component tools' })
    .getByRole('button', { name: 'Inspect', exact: true }).click();
  await css.waitFor();
  assert.match(await css.inputValue(), /alert.css/);
  const position = await notice.boundingBox();
  assert(Math.abs(position.y - beforeInspect.y) < 2);
  await css.press('Escape');
  await notice.and(page.locator(':focus')).waitFor();
  await actions.press('Enter');
  await css.waitFor();
  assert.equal(await css.inputValue(), updated);
  const invite = page.frameLocator(samples).nth(17).locator('.ds-button-primary');
  assert.equal(await invite.textContent(), 'Invite');
  assert.equal(await invite.evaluate(el => getComputedStyle(el).borderRadius), '19px');
  await panel.getByRole('button', { name: 'Show context', exact: true }).click();
  const names = panel.locator('.solid-cobalt-path-head strong');
  await panel.locator('.solid-cobalt-path-head').getByText('colors.css', { exact: true }).first().waitFor();
  const headings = await names.allTextContents();
  assert(headings.includes('buttons.css'));
  assert(!headings.some(name => /^Block |^Project actions$|^guide\.css$/.test(name)));
  assert.equal(await panel.getByText('Download all CSS').count(), 0);
  await page.context().setOffline(false);
  await css.first().press('Escape');
  await button('History').click();
  await button('Keep revision').click();
  const dialog = page.getByRole('dialog', { name: 'Keep revision' });
  await dialog.getByRole('button', { name: 'Keep revision' }).click();
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => !window.solidCobaltApp.runtime.busy);
  await page.goto(new URL('muze.html', base).href);
  await button('Select Muze signature').waitFor();
  await button('History').click();
  const entry = page.locator('.solid-cobalt-map > li')
    .filter({ has: page.locator('[aria-current=step]') });
  const opening = page.context().waitForEvent('page');
  await entry.getByRole('button', { name: 'Use as template' }).press('Enter');
  const proposal = await opening;
  proposal.on('pageerror', error => errors.push(error.message));
  const signature = proposal.getByRole('button', { name: 'Select Muze signature' });
  await signature.waitFor();
  await proposal.waitForFunction(() => !window.solidCobaltApp.runtime.mounting);
  await signature.press('Enter');
  const insert = proposal.getByRole('button', { name: 'Insert copy · Project actions' });
  await insert.waitFor();
  const snapshot = () => proposal.evaluate(() => {
    const { items, documents } = window.solidCobaltApp.runtime;
    return {
      id: documents.book.id, template: items[0].templateTarget,
      formats: items[0].formats.length, link: documents.book.current.links[0]
    };
  });
  const before = await snapshot();
  assert.equal(before.template, 'urn:uuid:8ebb3e00-4876-449b-b69d-f273f70b4f56');
  assert.notEqual(before.id, before.template);
  assert.equal(before.formats, 2);
  assert.equal(before.link.at, 'urn:uuid:7141bd8a-939e-42fd-bf44-56f30eba9934');
  await proposal.getByRole('button', { name: 'Use latest kept styles' }).click();
  await proposal.waitForFunction(() => !window.solidCobaltApp.runtime.busy);
  const after = await snapshot();
  assert.equal(before.link.target, after.link.target);
  assert.notEqual(before.link.at, after.link.at);
  await proposal.waitForFunction(() => !window.solidCobaltApp.runtime.mounting);
  const close = proposal.getByRole('button', { name: 'Close inspector' });
  if (await close.isVisible()) {
    await close.click();
  }
  await proposal.getByRole('button', { name: 'More', exact: true }).click();
  const branded = proposal.waitForEvent('download');
  await proposal.getByRole('button', { name: 'Download all CSS' }).click();
  const combined = await readFile(await (await branded).path(), 'utf8');
  assert(combined.includes('--ds-button-radius: 19px'));
  assert(combined.includes('--ds-button-radius: 6px'));
  assert(!combined.includes('@import'));
  assert(!combined.includes('.guide-cover'));
  await signature.press('Enter');
  await insert.click();
  const copied = proposal.frameLocator(samples).nth(1).locator('.ds-button-primary');
  await copied.waitFor();
  assert.equal(await copied.textContent(), 'New project');
  assert.deepEqual(await copied.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.borderRadius];
  }), ['rgb(190, 30, 45)', '6px']);
  assert.deepEqual(errors, []);
  console.log('The DS → Muze → independent proposal passed');
}
finally {
  await browser.close();
}
