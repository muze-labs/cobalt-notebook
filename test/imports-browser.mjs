import assert from 'node:assert/strict';

export async function trial({ page, button, prose, insert, more, checkWidth,
  waitForDraft, root }) {
  const dialog = page.getByRole('dialog');
  const confirm = page.getByRole('alertdialog');
  const result = text => page.locator('output').getByText(text, { exact: true }).waitFor();
  const linked = () => more('Linked notebooks');
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const list = panel.getByRole('region', { name: 'Review code' });
  async function close() {
    await panel.getByRole('button', { name: 'Close inspector' }).tap();
    await list.waitFor({ state: 'hidden' });
  }
  async function name(variable) {
    await dialog.getByLabel('Name', { exact: true }).fill(variable);
    await button('Use name').tap();
    await dialog.waitFor({ state: 'hidden' });
  }
  async function rate(tab, text) {
    await tab.getByRole('textbox', { name: 'Rich text block' }).tap();
    await tab.keyboard.insertText(text);
    await tab.keyboard.press('Control+a');
    await tab.getByRole('button', { name: 'Values', exact: true }).tap();
    await tab.getByRole('button', { name: 'Name value' }).tap();
    await tab.getByRole('dialog').getByLabel('Name', { exact: true }).fill('rate');
    await tab.getByText('Use name', { exact: true }).tap();
    await tab.locator('[data-solid-cobalt-value]').waitFor();
  }
  async function rule(label, body) {
    await insert('Calculation');
    await name(label);
    await button('More options for ' + label).waitFor();
    await page.getByLabel('JavaScript calculation', { exact: true }).last().fill(body);
    await waitForDraft();
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await rate(page, '150');
  await rule('there', 'return $.foo.bar(2)');
  await rule('here', '$.bar = $.foo.bar; return $.bar(2)');
  await rule('setup', '$.hours = 10');
  const source = await page.context().newPage();
  source.setDefaultTimeout(7500);
  await source.goto(new URL('/notebook/', page.url()).href);
  await source.getByRole('link', { name: 'New notebook' }).tap();
  await source.waitForFunction(() => !solidCobaltApp.runtime.mounting &&
    !solidCobaltApp.runtime.overview && !solidCobaltApp.runtime.busy);
  await source.getByLabel('Notebook title').tap();
  await source.keyboard.insertText('Rates');
  await rate(source, '100');
  await source.locator('li[data-active] > .solid-cobalt-add').tap();
  await source.getByRole('button', { name: 'Function', exact: true }).tap();
  const form = source.getByRole('dialog');
  const nameField = form.getByLabel('Name', { exact: true });
  await nameField.waitFor();
  await form.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  assert.equal(await form.getByRole('textbox').count(), 1);
  assert(await nameField.evaluate(el => el === document.activeElement));
  const corner = form.getByRole('button', { name: 'Close dialog' });
  assert(await corner.evaluate(el => {
    const box = el.getBoundingClientRect();
    const header = el.closest('header').getBoundingClientRect();
    return box.width >= 44 && box.height >= 44 && Math.abs(box.top - header.top) < 2 &&
      Math.abs(box.right - header.right) < 2 && el.querySelector('svg').getBBox().width > 0;
  }));
  await source.screenshot({path: root + '/../name.png'});
  await nameField.fill('bar');
  await nameField.press('Enter');
  await form.waitFor({ state: 'hidden' });
  const body = source.getByLabel('JavaScript function', { exact: true });
  await body.waitFor();
  assert.equal(await body.inputValue(), 'function() {\n  \n}');
  assert(await body.evaluate(el => el === document.activeElement &&
    el.selectionStart === 'function('.length));
  await source.keyboard.insertText('hours');
  await source.keyboard.press('ArrowDown');
  await source.keyboard.press('End');
  await source.keyboard.insertText('return hours * $.rate');
  const code = 'function(hours) {\n  return hours * $.rate\n}';
  assert.equal(await body.inputValue(), code);
  await source.getByRole('button', { name: 'More options for bar' }).tap();
  await source.getByRole('button', { name: 'Rename function' }).tap();
  assert.equal(await nameField.inputValue(), 'bar');
  await nameField.fill('cancelled');
  await corner.press('Enter');
  await form.waitFor({ state: 'hidden' });
  await source.getByRole('button', { name: 'Collapse function bar' }).waitFor();
  assert.equal(await body.inputValue(), code);
  await source.screenshot({path: root + '/../function.png'});
  await source.locator('li[data-active] > .solid-cobalt-add').tap();
  await source.getByRole('button', { name: 'Calculation', exact: true }).tap();
  await nameField.fill('example');
  await nameField.press('Enter');
  await source.getByLabel('JavaScript calculation', { exact: true }).fill('return $.bar(3)');
  console.log('Name-only dialog, close, caret and full function editing passed');
  await source.evaluate(async () => {
    const docs = solidCobaltApp.runtime.documents;
    await docs.pending;
    await docs.keep();
  });
  // Included functions should be open at their full height on reload.
  await source.reload();
  const showBar = source.getByRole('button', { name: 'Show function bar' });
  async function checkFunctionHeight() {
    await body.waitFor();
    // Disclosure measures after SimplyFlow finishes revealing the pane.
    await source.evaluate(() => solidCobaltApp.binding.whenIdle());
    assert.equal(await body.inputValue(), code);
    const { visible, full } = await body.evaluate(field => ({
      visible: field.clientHeight, full: field.scrollHeight
    }));
    assert(visible >= full - 1, `Function shows ${visible} of ${full}px before typing`);
  }
  await checkFunctionHeight();
  const collapse = source.getByRole('button', { name: 'Collapse function bar' });
  await collapse.tap();
  await body.waitFor({ state: 'hidden' });
  await showBar.press('Enter');
  await checkFunctionHeight();
  assert(await collapse.evaluate(button => button === document.activeElement));
  console.log('Saved function fits by default and after keyboard disclosure');
  await page.bringToFront();
  await linked();
  await list.getByRole('heading', { name: 'Review code' })
    .and(page.locator(':focus')).waitFor();
  await panel.getByRole('tab', { name: /notebooks/i, selected: true }).waitFor();
  assert.equal(await dialog.count(), 0);
  await button('Link notebook').tap();
  await dialog.getByRole('radio').first().check();
  await dialog.getByLabel('Local name').fill('foo');
  await button('Choose names').press('Enter');
  await dialog.getByLabel(/foo.rate/).check();
  await dialog.getByLabel(/foo.bar/).check();
  await checkWidth();
  await page.screenshot({path: root + '/../members.png'});
  await button('Link selected').tap();
  const provider = list.locator('summary').filter({ hasText: '$.foo' }).first();
  const actions = panel.getByRole('group', { name: 'Inspector actions' });
  const allowAll = actions.getByRole('button', { name: 'Allow all code' });
  await provider.waitFor();
  await list.locator('summary').filter({ hasText: 'This notebook' }).first().press('Enter');
  await list.getByText('calculation here', { exact: true }).waitFor();
  await provider.press('Enter');
  await list.getByText('function bar', { exact: true }).press('Enter');
  const reviewSource = list.getByRole('link', { name: 'Open $.foo' });
  await reviewSource.waitFor();
  const sourceHref = await reviewSource.getAttribute('href');
  assert.equal(await reviewSource.getAttribute('target'), '_blank');
  assert.equal(await reviewSource.getAttribute('rel'), 'noopener');
  await list.getByText('calculation example', { exact: true }).waitFor();
  assert((await list.innerText()).includes(code));
  await page.waitForFunction(() => [...CSS.highlights.get('solid-cobalt-keywords')]
    .some(range => range.toString() === 'return' &&
      range.startContainer.parentElement.closest('code')));
  await checkWidth();
  await page.screenshot({path: root + '/../review.png'});
  const phone = page.viewportSize();
  await panel.getByRole('tab', { name: /computed/i }).tap();
  await list.waitFor({ state: 'hidden' });
  assert(await allowAll.isHidden());
  await panel.getByRole('tab', { name: /notebooks/i }).tap();
  await panel.getByRole('button', { name: 'Review linked notebooks' }).tap();
  await list.getByText('Inactive').waitFor();
  await page.setViewportSize({ width: 1360, height: 880 });
  const first = page.getByLabel('JavaScript calculation', { exact: true }).first();
  const originalCode = await first.inputValue();
  await first.fill('return 77');
  await allowAll.press('Enter');
  await list.getByText(/This notebook changed/).waitFor();
  await list.getByText('Calculations off').waitFor();
  await list.locator('summary').filter({ hasText: 'This notebook' }).press('Enter');
  await list.getByText('calculation there', { exact: true }).press('Enter');
  await list.getByText('return 77', { exact: true }).waitFor();
  await page.screenshot({path: root + '/../review-wide.png'});
  await first.fill(originalCode);
  await page.setViewportSize(phone);
  await panel.waitFor({ state: 'hidden' });
  await button('Inspect').tap();
  await list.waitFor();
  await close();
  console.log('Pivot navigation and side-by-side draft changes left code off');
  await page.getByText('Off', { exact: true }).first().waitFor();
  await button('More options for there').tap();
  await button('Enable calculations').tap();
  await list.waitFor();
  const start = Date.now();
  await allowAll.press('Enter');
  await list.waitFor({ state: 'hidden' });
  await result('Changes ready');
  console.log('Allow all code to first proposal ms', Date.now() - start);
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' at ');
  await insert('Insert value');
  await dialog.getByLabel('Value name').fill('foo.rate');
  await button('Insert').press('Enter');
  const inline = page.locator('[data-solid-cobalt-result]');
  await inline.waitFor();
  await button('Review changes').tap();
  await button('Allow changes').tap();
  await result('No changes');
  await more('Undo');
  await result('Changes ready');
  await button('Redo').tap();
  await page.keyboard.press('Escape');
  await result('No changes');
  console.log('Local assignment, Undo and Redo passed');
  await result('200');
  const denied = page.locator('output').filter({ hasText: /foo needs caller access/ });
  await denied.waitFor();
  const review = button('Review linked notebooks');
  await review.press('Enter');
  await list.getByText('Runs in its own notebook').waitFor();
  await checkWidth();
  await list.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await page.screenshot({path: root + '/../access.png'});
  await provider.tap();
  await button('Allow caller access').tap();
  await confirm.getByText(/local name can also read/).waitFor();
  const firstCall = Date.now();
  await button('Allow access').press('Enter');
  await list.getByText('Can also use this notebook').waitFor();
  await close();
  await result('200');
  await result('300');
  await review.waitFor({ state: 'hidden' });
  assert.doesNotMatch(await inline.getAttribute('aria-label'), /Private/);
  console.log('Approval to both results including closing inspector ms', Date.now() - firstCall);
  assert.equal(await inline.getAttribute('data-result'), '100');
  await button('Review changes').tap();
  await button('Allow changes').tap();
  await result('300');
  await confirm.waitFor({ state: 'hidden' });
  await button('Review changes').waitFor({ state: 'hidden' });
  await checkWidth();
  await page.screenshot({path: root + '/../rates.png'});
  console.log('Both receivers and reviewed assignment passed');
  const open = panel.getByRole('link', { name: 'Open $.foo', exact: true });
  async function openSource(link = open) {
    const original = page.url();
    const popup = page.waitForEvent('popup');
    await link.press('Enter');
    const opened = await popup;
    opened.setDefaultTimeout(7500);
    await opened.getByRole('button', { name: 'Collapse function bar' }).waitFor();
    const sourceId = await source.evaluate(() => solidCobaltApp.runtime.documents.id);
    assert.equal(await opened.evaluate(() => solidCobaltApp.runtime.documents.id), sourceId);
    assert.equal(await opened.evaluate(() => window.opener), null);
    await opened.close();
    await page.bringToFront();
    assert.equal(page.url(), original);
  }
  for (const [rule, fn, name, expected] of [
    ['there', 'foo.bar', 'foo.rate', '100'], ['here', 'bar', 'rate', '150']
  ]) {
    await button('More options for ' + rule).tap();
    await page.locator('.solid-cobalt-options:popover-open').getByText('Inspect').tap();
    await panel.getByRole('button', { name: fn + ' Used in this run' }).tap();
    const code = panel.getByRole('textbox', { name: 'Code for ' + fn });
    await panel.getByRole('button', { name: name + ' Used in this run' }).waitFor();
    assert.equal(await code.isEditable(), false);
    assert.match(await code.inputValue(), /hours \* \$\.rate/);
    await open.waitFor();
    const besideCode = panel.getByRole('link', { name: '$.foo', exact: true });
    await besideCode.waitFor();
    assert.equal(await besideCode.getAttribute('href'), sourceHref);
    assert.equal(await open.getAttribute('href'), sourceHref);
    assert(await panel.getByRole('button', { name: /Check syntax/ }).isHidden());
    if (fn === 'foo.bar') {
      assert.match(await open.getAttribute('aria-description'), /new tab/);
      await checkWidth();
      const caller = panel.locator('.solid-cobalt-example');
      const start = field => field.evaluate(element =>
        element.getBoundingClientRect().left + parseFloat(getComputedStyle(element).paddingLeft));
      assert.equal(await start(caller), await start(code));
      await page.screenshot({path: root + '/../inspector-source.png'});
      await openSource(besideCode);
      await code.waitFor();
      await panel.getByRole('button', { name: 'Review linked notebooks' }).press('Enter');
      await list.getByText('Can also use this notebook').waitFor();
      assert.equal(await dialog.count(), 0);
      await panel.getByRole('navigation').getByText(fn).press('Enter');
      await code.waitFor();
      await panel.getByRole('navigation').getByText(rule).waitFor();
      console.log('Opened the linked notebook in a new tab and kept the trail');
    }
    await panel.getByRole('button', { name: name + ' Used in this run' }).tap();
    const value = panel.getByRole('textbox', { name: 'Value of ' + name });
    await page.waitForFunction(text =>
      document.querySelector('.solid-cobalt-detail input')?.value === text, expected);
    assert.equal(await value.isEditable(), name === 'rate');
    assert.equal(await open.isVisible(), name === 'foo.rate');
    assert(await besideCode.isHidden());
    if (name === 'rate') {
      await value.fill('160');
      await page.waitForFunction(() =>
        [...document.querySelectorAll('output')].some(el => el.textContent === '320'));
      assert(await value.evaluate(el => document.activeElement === el));
      await value.fill('150');
      await page.waitForFunction(() =>
        [...document.querySelectorAll('output')].some(el => el.textContent === '300'));
    }
    const readers = panel.locator('.solid-cobalt-detail')
      .getByRole('group', {name: 'Used by'});
    const other = fn === 'bar' ? 'foo.bar' : 'bar';
    const caller = path => readers.getByRole('button',
      {name: path + ' Function · Used in this run', exact: true});
    await caller(fn).waitFor();
    assert.equal(await caller(other).count(), 0);
    await caller(fn).press('Enter');
    await code.waitFor();
    await button('Close inspector').tap();
    await panel.waitFor({ state: 'hidden' });
  }
  console.log('Followed both receivers to the correct editable and read-only rates');
  await button('More options for there').tap();
  await page.locator('.solid-cobalt-options:popover-open').getByText('Inspect').tap();
  const update = panel.getByRole('button', { name: 'Review $.foo update' });
  assert(await update.isHidden());
  await source.bringToFront();
  await body.fill('function(hours) { return hours * $.rate + 5 }');
  await source.getByLabel('JavaScript calculation', { exact: true }).fill('return $.bar(4)');
  await source.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.bringToFront();
  await update.waitFor();
  await panel.getByRole('button', { name: 'foo.bar Used in this run' }).tap();
  const preview = panel.getByRole('textbox', { name: 'Code for foo.bar' });
  assert.doesNotMatch(await preview.inputValue(), /[+] 5/);
  await update.waitFor();
  await checkWidth();
  await page.screenshot({path: root + '/../inspector-update.png'});
  await update.press('Enter');
  await list.getByText(/Update available/).waitFor();
  await list.locator('.solid-cobalt-code-review[open] > summary:focus').waitFor();
  await list.getByText('calculation example · changed').tap();
  assert((await list.innerText()).includes('return $.bar(4)'));
  assert((await list.innerText()).includes('return $.bar(3)'));
  await panel.getByRole('navigation').getByText('foo.bar').tap();
  await preview.waitFor();
  await update.waitFor();
  await page.setViewportSize({ width: 1360, height: 880 });
  await result('200');
  const follow = list.getByRole('button', { name: 'Follow edits this session' });
  const following = panel.getByRole('button', { name: 'Following $.foo edits' });
  await update.tap();
  await follow.waitFor();
  await checkWidth();
  await page.screenshot({path: root + '/../follow-edits.png'});
  await follow.press('Enter');
  await preview.waitFor();
  await following.waitFor();
  await result('205');
  await result('305');
  await page.context().setOffline(true);
  async function changeSource(amount) {
    await source.bringToFront();
    await body.fill('function(hours) { return hours * $.rate + ' + amount + ' }');
    await source.evaluate(() => solidCobaltApp.runtime.documents.pending);
    await page.bringToFront();
    await result(String(200 + amount));
    await result(String(300 + amount));
    await following.waitFor();
    assert((await preview.inputValue()).includes('+ ' + amount));
  }
  await changeSource(7);
  await changeSource(8);
  await source.bringToFront();
  await body.press('Control+End');
  await body.press('ArrowLeft');
  await body.pressSequentially('+12');
  await source.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.bringToFront();
  await result('220');
  await result('320');
  await following.waitFor();
  // Watch every bound change, including intermediate checking states.
  const steady = await preview.evaluateHandle(editor => {
    const panel = editor.closest('aside');
    const before = editor.value;
    const changes = [];
    const observer = new MutationObserver(() => {
      if (!editor.isConnected || editor.value !== before ||
          !panel.innerText.includes('used in this run')) {
        changes.push(panel.innerText);
      }
    });
    observer.observe(panel, { childList: true, subtree: true, attributes: true });
    return { changes, observer };
  });
  async function addParagraph(tab) {
    await tab.bringToFront();
    const text = tab.getByRole('textbox', { name: 'Rich text block' });
    await text.first().tap();
    await tab.keyboard.press('End');
    await tab.keyboard.press('Enter');
    await text.nth(1).and(tab.locator(':focus')).waitFor();
    await tab.keyboard.insertText('An unrelated paragraph.');
    await tab.evaluate(() => solidCobaltApp.runtime.documents.pending);
  }
  await addParagraph(source);
  await addParagraph(page);
  await result('220');
  await result('320');
  assert.deepEqual(await steady.evaluate(({ changes, observer }) => {
    observer.disconnect();
    return changes;
  }), []);
  await steady.dispose();
  console.log('The open preview stayed steady through paragraph edits in both tabs');
  await following.tap();
  await list.getByRole('button', { name: 'Stop following edits' }).tap();
  await preview.waitFor();
  await update.waitFor();
  await result('200');
  await result('300');
  await update.tap();
  await follow.tap();
  await changeSource(5);
  await page.context().setOffline(false);
  await close();
  await result('205');
  await page.setViewportSize(phone);
  console.log('Live edits, both receivers, offline changes and stopping passed');
  await waitForDraft();
  await page.reload();
  await result('200');
  await result('300');
  await linked();
  await allowAll.tap();
  await list.waitFor({ state: 'hidden' });
  await result('205');
  await result('305');
  await source.bringToFront();
  await body.fill('function(hours) { $.rate = 125; return $.rate * hours }');
  await source.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.bringToFront();
  await linked();
  await list.getByText(/Update available/).waitFor();
  await allowAll.tap();
  await list.waitFor({ state: 'hidden' });
  await button('Review changes').first().tap();
  await button('Send for review').tap();
  await source.bringToFront();
  const consent = source.getByRole('alertdialog');
  await consent.getByText(/100 → 125/).waitFor();
  await consent.getByRole('button', { name: 'Allow changes' }).tap();
  await source.getByText('125', { exact: true }).waitFor();
  await source.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.bringToFront();
  await page.locator('[data-result="125"]').waitFor();
  assert.equal(await page.locator('[data-solid-cobalt-value]').innerText(), '150');
  console.log('Both tabs reviewed the linked write, only the source changed');
  await linked();
  await provider.tap();
  await button('Remove caller access').tap();
  await list.getByText('Runs in its own notebook').waitFor();
  await close();
  await denied.waitFor();
  await prose().first().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' gives ');
  await insert('Insert value');
  await dialog.getByLabel('Value name').fill('there');
  await button('Insert').press('Enter');
  const figure = page.locator('[data-result="250"]');
  await figure.waitFor();
  await waitForDraft();
  const text = await prose().first().textContent();
  await linked();
  await provider.tap();
  await button('Revoke').tap();
  await list.getByText('Inactive').waitFor();
  await close();
  await review.first().waitFor();
  await page.locator('[data-result="[foo.rate]"]').waitFor();
  const inText = page.getByRole('button', { name: 'Review linked notebooks · there' });
  await inText.waitFor();
  await checkWidth();
  await page.screenshot({path: root + '/../blocked.png'});
  await inText.tap();
  await list.getByText('Inactive').waitFor();
  await close();
  await inText.focus();
  assert(await inText.evaluate(el => el === document.activeElement));
  await page.keyboard.press('Space');
  await list.getByText('Inactive').waitFor();
  await close();
  assert.equal(await prose().first().textContent(), text);
  await review.first().tap();
  await list.getByText('Inactive').waitFor();
  await close();
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await inText.press('Enter');
  await list.getByText('Inactive').waitFor();
  await allowAll.press('Enter');
  await list.waitFor({ state: 'hidden' });
  await page.locator('[data-result="125"]').waitFor();
  await figure.waitFor();
  assert.equal(await figure.getAttribute('role'), 'button');
  assert.equal(await figure.getAttribute('data-simply-command'), 'solidCobaltInspect');
  assert.equal(await figure.getAttribute('tabindex'), '0');
  assert.equal(await prose().first().textContent(), text);
  console.log('Inline review, keyboard, dismiss, drafts and plain values passed');
  const reopen = Date.now();
  await page.reload();
  await button('Collapse calculation there').waitFor();
  await page.locator('[data-result="125"]').waitFor();
  await denied.waitFor();
  console.log('Offline reopen with enabled calculations ms', Date.now() - reopen);
  await button('More options for there').tap();
  await button('Stop calculations').tap();
  await page.locator('output').filter({ hasText: 'Off' }).first().waitFor();
  await page.reload();
  await page.locator('output').filter({ hasText: 'Off' }).first().waitFor();
  await page.locator('[data-result="125"]').waitFor();
  await more('Show all calculations');
  await panel.getByText('Code on page', { exact: true }).first().waitFor();
  await panel.getByRole('tab', { name: /values/i }).tap();
  await panel.getByText('hours', { exact: true }).waitFor();
  await panel.getByRole('tab', { name: /notebooks/i }).tap();
  const notebook = panel.locator('summary').filter({ hasText: '$.foo' });
  await notebook.waitFor();
  assert.doesNotMatch(await notebook.innerText(), /linked notebook/i);
  await actions.getByRole('button', { name: 'Link notebook' }).waitFor();
  await actions.getByRole('button', { name: 'Review linked notebooks' }).waitFor();
  assert.equal(await panel.locator('.solid-cobalt-providers summary').count(), 1);
  const imported = panel.getByText('foo.bar', { exact: true });
  assert.equal(await imported.isVisible(), false);
  assert.equal(await panel.getByText('bar', { exact: true }).isVisible(), false);
  await notebook.scrollIntoViewIfNeeded();
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(animation => Number.isFinite(animation.effect.getComputedTiming().endTime))
    .map(animation => animation.finished.catch(() => {}))));
  await page.screenshot({path: root + '/../inspector-providers.png'});
  await notebook.press('Enter');
  await panel.getByText('bar', { exact: true }).waitFor();
  await imported.tap();
  await panel.getByRole('tab', { name: /notebooks/i, selected: true }).waitFor();
  await panel.getByRole('tab', { name: /notebooks/i }).tap();
  await panel.getByRole('button', { name: /^foo\.bar/ }).and(page.locator(':focus')).waitFor();
  await imported.tap();
  await openSource();
  await button('Close inspector').tap();
  await page.locator('output').filter({ hasText: 'Off' }).first().waitFor();
  console.log('Opened the source offline with calculations still off');
  console.log('Pending, denied, approved, revoked and offline reload passed');
}
