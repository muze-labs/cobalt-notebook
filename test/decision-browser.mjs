import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const url = 'http://127.0.0.1:4174/decision.html';
const source = await readFile(new URL('../demos/decision.ttl', import.meta.url));
const question = 'What should a reader see when a step is missing?';
const extra = ' Could even a gap reveal who contributed?';
const description = 'Ask what a gap can disclose';
const browser = await chromium.launch({ channel: 'chrome' });

function passage(page, text) {
  return page.getByRole('textbox', { name: 'Rich text block' })
    .filter({ hasText: text });
}

async function ready(page) {
  await page.getByRole('heading', { name: 'Decision', exact: true }).waitFor();
  await page.waitForFunction(() => {
    const state = solidCobaltApp.runtime;
    return navigator.serviceWorker.controller && !state.busy && !state.mounting;
  });
}

async function openCopy() {
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 }, hasTouch: true
  });
  page.setDefaultTimeout(6000);
  const start = performance.now();
  await page.goto(url);
  await ready(page);
  console.log('Decision ready in ms', Math.round(performance.now() - start));
  const response = await page.request.get(new URL('decision.ttl', url).href);
  assert.deepEqual(await response.body(), source);
  await page.context().setOffline(true);
  return page;
}

async function read(page) {
  return page.evaluate(() => {
    const state = solidCobaltApp.runtime;
    const docs = state.documents;
    const book = docs.book;
    return {
      draft: docs.id, book: book.id, version: docs.revision,
      step: state.timeline.current().id, items: state.items,
      head: book.current,
      revisions: [...book.revisions.values()].sort((a, b) =>
        a.sequence - b.sequence)
    };
  });
}

async function settled(page, text) {
  await page.waitForFunction(text => {
    const state = solidCobaltApp.runtime;
    return !state.busy && !state.mounting &&
      state.items.some(item => item.value.text === text);
  }, text);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await passage(page, text).waitFor();
  return read(page);
}

async function type(page, suffix) {
  const field = passage(page, question);
  await field.tap();
  await field.press('Control+End');
  assert(await field.evaluate(node => node === document.activeElement));
  await page.keyboard.insertText(suffix);
}

// The caller owns this check. Bypass it only in disposable stale-write probes.
async function append(page, snapshot, probe = false) {
  return page.evaluate(({ snapshot, question, extra, probe }) => {
    const app = solidCobaltApp;
    const state = app.runtime;
    const docs = state.documents;
    if (!probe && (docs.id !== snapshot.draft || docs.book.id !== snapshot.book ||
        docs.revision !== snapshot.version ||
        state.timeline.current().id !== snapshot.step)) {
      return 'changed';
    }
    const items = snapshot.items;
    const item = items.find(block => block.value.text === question);
    const offset = item.value.text.length;
    app.api.fragmentEdit.insertText(item.value, offset, extra,
      { growAtEnd: false });
    app.actions.solidCobaltStructure(items, item.id, offset + extra.length, offset);
    return 'submitted';
  }, { snapshot, question, extra, probe });
}

async function keep(page, direct) {
  if (direct) {
    await page.evaluate(description => {
      const app = solidCobaltApp;
      const step = app.runtime.timeline.current();
      return app.actions.solidCobaltRun(docs => {
        if (step !== app.runtime.timeline.current()) {
          throw new Error('decision: The draft changed.');
        }
        return docs.keep({ description });
      }, 'Keeping revision…');
    }, description);
  }
  else {
    const button = name => page.getByRole('button', { name, exact: true });
    await button('History').tap();
    await button('Keep revision').press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Keep revision' });
    await dialog.getByRole('textbox').fill(description);
    await dialog.getByRole('button', { name: 'Keep revision' }).press('Enter');
    await dialog.waitFor({ state: 'hidden' });
    await button('Close history').tap();
  }
  await page.waitForFunction(value => {
    return solidCobaltApp.runtime.documents.book.current.description === value;
  }, description);
  await ready(page);
  await page.evaluate(() => solidCobaltApp.runtime.documents.pending);
}

async function exercise(page, direct, original) {
  const before = await read(page);
  assert.deepEqual(before.revisions, original.revisions);
  assert.deepEqual(before.items, original.items);
  const expected = structuredClone(before.items);
  expected.find(item => item.value.text === question).value.text += extra;
  if (direct) {
    assert.equal(await append(page, before), 'submitted');
  }
  else {
    await type(page, extra);
  }
  const edited = await settled(page, question + extra);
  assert.deepEqual(edited.items, expected);
  assert(await passage(page, question + extra).evaluate(node =>
    node === document.activeElement));
  console.log(direct ? 'Action' : 'Typing', await page.evaluate(() => ({
    step: Object.keys(solidCobaltApp.runtime.timeline.current()),
    focus: document.activeElement.getAttribute('aria-label')
  })));
  for (const direction of ['undo', 'redo']) {
    if (direct) {
      await page.evaluate(direction =>
        solidCobaltApp.actions.solidCobaltTravel(direction), direction);
    }
    else {
      await page.keyboard.press(direction === 'undo' ? 'Control+z' : 'Control+y');
    }
    const undo = direction === 'undo';
    const result = await settled(page, undo ? question : question + extra);
    assert.deepEqual(result.items, undo ? before.items : expected);
  }
  await page.reload();
  await ready(page);
  assert.deepEqual((await read(page)).items, expected);
  await keep(page, direct);
  const kept = await read(page);
  await page.reload();
  await ready(page);
  const after = await read(page);
  assert.equal(after.draft, before.draft);
  assert.equal(after.book, before.book);
  assert.deepEqual(after.items, expected);
  assert.deepEqual(after.head, kept.head);
  assert.deepEqual(after.revisions.slice(0, -1), before.revisions);
  assert.equal(after.head.parent, before.head.id);
  assert.equal(after.head.description, description);
  assert.equal(after.head.author, before.head.author);
  return after;
}

async function stale(page) {
  const old = await read(page);
  const newer = ' I just edited this.';
  await type(page, newer);
  const changed = await settled(page, question + newer);
  assert.equal(changed.head.id, old.head.id);
  assert.notEqual(changed.version, old.version);
  assert.equal(await append(page, old), 'changed');
  await append(page, old, true);
  await ready(page);
  const result = await read(page);
  if (result.step !== changed.step) {
    console.log('Stale edit retained newer text:',
      result.items.some(item => item.value.text.includes(newer)));
    await page.evaluate(() => solidCobaltApp.actions.solidCobaltTravel('undo'));
  }
  assert.deepEqual((await settled(page, question + newer)).items, changed.items);
}

async function switchNotebook(page) {
  const snapshot = await read(page);
  await page.getByRole('button', { name: 'Notebooks', exact: true }).tap();
  await page.getByRole('link', { name: 'New notebook' }).tap();
  await page.waitForFunction(id => {
    const state = solidCobaltApp.runtime;
    return !state.busy && !state.mounting && state.documents.id !== id &&
      state.items.length === 2;
  }, snapshot.draft);
  const items = () => page.evaluate(() => solidCobaltApp.runtime.items);
  const blank = await items();
  assert.equal(await append(page, snapshot), 'changed');
  assert.deepEqual(await items(), blank);
  await append(page, snapshot, true);
  const changed = (await items()).some(item =>
    item.value.text === question + extra);
  console.log('Old content entered the new notebook:', changed);
  if (changed) {
    await page.evaluate(() => solidCobaltApp.actions.solidCobaltTravel('undo'));
  }
  assert.deepEqual(await items(), blank);
}

try {
  const phone = await openCopy();
  const original = await read(phone);
  assert.equal(original.revisions.length, 4);
  await phone.getByRole('button', { name: 'History', exact: true }).tap();
  const earlier = phone.locator('.solid-cobalt-map > li')
    .filter({ hasText: 'Kept revision 2' });
  await earlier.getByRole('button', { name: 'Compare', exact: true }).tap();
  const preview = phone.getByRole('region', { name: 'Read-only version' });
  await preview.getByText('Noor kept her copy', { exact: true }).waitFor();
  await phone.getByRole('button', { name: 'Close comparison' }).tap();
  await ready(phone);
  const ui = await exercise(phone, false, original);
  const direct = await exercise(await openCopy(), true, original);
  assert.notEqual(ui.head.id, direct.head.id);
  assert.deepEqual(ui.items, direct.items);
  assert.deepEqual(ui.head.blocks, direct.head.blocks);
  assert.deepEqual(ui.head.links, direct.head.links);
  assert.deepEqual(ui.revisions, (await read(phone)).revisions);
  const third = await openCopy();
  assert.deepEqual((await read(third)).revisions, original.revisions);
  await stale(third);
  await switchNotebook(await openCopy());
  console.log('Independent edits, Undo, Redo and offline recovery passed');
}
finally {
  await browser.close();
}
