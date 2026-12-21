import assert from 'node:assert/strict';

export async function trial({ page, button, prose, insert, keep, checkWidth,
  waitForDraft, root, setRuntimeOnline, downloads }) {
  const code = page.getByLabel('JavaScript calculation', { exact: true });
  const more = page.getByRole('button', { name: /^More options for / });
  const menu = page.locator('.solid-cobalt-options:popover-open');
  async function option(label, index = 0) {
    await more.nth(index).tap();
    await menu.getByRole('button', { name: label, exact: true }).tap();
    await menu.waitFor({ state: 'hidden' });
  }
  const result = text => page.locator('.solid-cobalt-rule-head')
    .getByText(text, { exact: true }).waitFor();
  async function recordedResult(number) {
    await result(number);
    const output = page.locator('.solid-cobalt-equation output')
      .filter({ hasText: new RegExp('^' + number + '$') });
    // On reopen the text can be visible before the accessible status binds.
    await output.and(page.getByLabel('Recorded · ' + number)).waitFor();
    const label = await output.getAttribute('aria-label');
    assert(label.includes('Recorded · ' + number));
    assert.equal(await output.getAttribute('title'), label);
    assert.equal(await output.evaluate(node =>
      getComputedStyle(node, '::before').content), '"= "');
  }
  const marker = page.locator('[data-solid-cobalt-value]');
  async function select(start, end) {
    await prose().first().focus();
    await page.keyboard.press('Control+Home');
    for (let i = 0; i < start; i++) {
      await page.keyboard.press('ArrowRight');
    }
    for (let i = start; i < end; i++) {
      await page.keyboard.press('Shift+ArrowRight');
    }
  }
  async function name(value) {
    const field = page.getByRole('dialog').getByLabel('Name', { exact: true });
    await field.fill(value);
    await field.press('Enter');
    await field.waitFor({ state: 'hidden' });
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await prose().tap();
  await page.keyboard.insertText('We expect 10 hours per month.');
  await select(0, 9);
  await button('Text').tap();
  await button('Bold').tap();
  await select(10, 12);
  await button('Values').tap();
  await button('Name value').tap();
  await name('hours');
  await marker.waitFor();
  assert.equal(await marker.innerText(), '10');
  const identity = await marker.getAttribute('data-solid-cobalt-value');
  // The first automatic attempt has no available interpreter.
  assert.equal(downloads(), 0);
  setRuntimeOnline(false);
  await insert('Calculation');
  await name('monthlyRevenue');
  await code.fill('return read("hours") * 100');
  await insert('Calculation');
  await name('annualRevenue');
  await code.last().fill('return read("monthlyRevenue") * 12');
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await code.first().waitFor();
  await code.last().waitFor();
  await button('Collapse calculation annualRevenue').tap();
  await code.last().waitFor({ state: 'hidden' });
  assert(await code.first().isVisible());
  await button('Show calculation annualRevenue').press('Enter');
  await code.last().waitFor();
  assert.equal(await code.first().inputValue(), 'return read("hours") * 100');
  assert.equal(downloads(), 0);
  assert.equal(await marker.getAttribute('data-solid-cobalt-value'), identity);
  await page.getByText(/Runtime unavailable/).first().waitFor();
  setRuntimeOnline(true);
  await page.context().setOffline(false);
  const started = performance.now();
  await option('Enable calculations');
  await result('12000');
  console.log('First run ms', Math.round(performance.now() - started));
  assert.equal(downloads(), 2);
  const inline = page.locator('[data-solid-cobalt-result]');
  async function resultFrames(work) {
    const frames = await page.evaluateHandle(() => {
      const seen = new Set();
      function read() {
        const node = document.querySelector('[data-solid-cobalt-result]');
        seen.add(node?.dataset.result + '/' + node?.getBoundingClientRect().width);
        frame = requestAnimationFrame(read);
      }
      let frame;
      read();
      return () => {
        cancelAnimationFrame(frame);
        return [...seen];
      };
    });
    await work();
    const results = await frames.evaluate(async stop => {
      await new Promise(requestAnimationFrame);
      return stop();
    });
    await frames.dispose();
    return results;
  }
  async function changeNumber(work, expected) {
    const frames = await resultFrames(async () => {
      await work();
      await page.locator('[data-result="' + expected + '"]').waitFor();
    });
    assert(frames.every(frame => /^\d+\//.test(frame)),
      'Unexpected inline result while editing an input ' + frames.join(', '));
  }
  async function crossResult() {
    await select(36, 36);
    // One space, a formatted result with several digits, then another space.
    for (const [key, offsets] of [['ArrowRight', [37, 38, 39]],
      ['ArrowLeft', [38, 37, 36]]]) {
      for (const expected of offsets) {
        await page.keyboard.press(key);
        const { offset, gap } = await inline.evaluate((span, expected) => {
          const caret = getSelection().getRangeAt(0);
          const prefix = caret.cloneRange();
          prefix.setStart(span.closest('[contenteditable]'), 0);
          const box = span.getBoundingClientRect();
          const edge = expected === 37 ? box.left : box.right;
          return { offset: prefix.toString().length,
            gap: caret.getBoundingClientRect().x - edge };
        }, expected);
        assert.equal(offset, expected, key + ' should advance once');
        if (expected === 37 || expected === 38) {
          assert(Math.abs(gap) < 2, key + ' missed the result edge by ' + gap);
        }
      }
    }
  }
  async function undoResultDeletion(key, offset, end = offset) {
    await select(offset, end);
    const original = await prose().first().textContent();
    async function checkCaret(expected) {
      // Undo can restore the inline marker before the editor regains focus.
      await prose().first().and(page.locator(':focus')).waitFor({ timeout: 2000 });
      const actual = await prose().first().evaluate(field => {
        const range = getSelection().getRangeAt(0).cloneRange();
        range.setStart(field, 0);
        return range.toString().length;
      });
      assert.equal(actual, expected, key + ' caret after history travel');
    }
    await page.keyboard.press(key);
    await inline.waitFor({ state: 'detached' });
    await page.keyboard.press('Control+z');
    await inline.waitFor();
    assert.equal(await prose().first().textContent(), original);
    await checkCaret(offset);
    await page.keyboard.press('Control+y');
    await inline.waitFor({ state: 'detached' });
    await checkCaret(37);
    await page.keyboard.press('Control+z');
    await inline.waitFor();
    await checkCaret(offset);
  }
  async function typeAfterResult(text) {
    const caret = await inline.evaluate(span => {
      const rect = getSelection().getRangeAt(0).getBoundingClientRect();
      return { height: rect.height, gap: rect.x - span.getBoundingClientRect().right };
    });
    assert(caret.height > 8 && Math.abs(caret.gap) < 2,
      'Visible caret after result ' + JSON.stringify(caret));
    const results = await resultFrames(() => page.keyboard.type(text, { delay: 42 }));
    assert.equal(results.length, 1, 'Result changed during typing: ' + results.join(', '));
  }
  const chooser = page.getByRole('dialog', { name: 'Insert value' });
  await select(29, 29);
  await page.keyboard.insertText(' Total: amount');
  await select(37, 43);
  await button('Text').tap();
  await button('Bold').tap();
  await select(37, 43);
  await button('Values').tap();
  await button('Insert value').tap();
  const variable = chooser.getByLabel('Value name');
  await chooser.evaluate(dialog => Promise.all(dialog.getAnimations().map(a => a.finished)));
  await page.screenshot({path: root + '/../choose-value.png'});
  const matches = chooser.getByRole('list', { name: 'Values' }).getByRole('button');
  assert.equal(await matches.count(), 3);
  await variable.fill('REVen');
  await chooser.getByRole('status').getByText('2 values').waitFor();
  assert.equal(await matches.count(), 2);
  await variable.press('Enter');
  await chooser.getByText('Choose a match or keep typing.').waitFor();
  await variable.press('ArrowDown');
  await matches.first().and(page.locator(':focus')).waitFor();
  await page.keyboard.press('ArrowDown');
  await matches.last().and(page.locator(':focus')).waitFor();
  await page.keyboard.press('ArrowDown');
  await variable.and(page.locator(':focus')).waitFor();
  await variable.fill('unknown');
  await chooser.getByText(/No matches/).waitFor();
  assert.equal(await matches.count(), 0);
  await variable.press('Enter');
  await chooser.getByText('Choose a name from this notebook.').waitFor();
  await variable.fill('');
  await chooser.getByText('3 values').waitFor();
  await variable.fill('ANNU');
  await variable.press('ArrowDown');
  await matches.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Enter');
  await inline.waitFor();
  await page.locator('[data-result="12000"]').waitFor();
  const textColor = await prose().first().evaluate(field => getComputedStyle(field).color);
  assert.deepEqual(await inline.evaluate(span => {
    const style = getComputedStyle(span, '::before');
    return [style.color, style.fontWeight, style.borderBottomStyle];
  }), [textColor, '700', 'solid']);
  assert.deepEqual(await marker.evaluate(span => {
    const style = getComputedStyle(span);
    return [style.color, style.borderBottomStyle];
  }), [textColor, 'dotted']);
  await page.keyboard.press('Backspace');
  await inline.waitFor({ state: 'detached' });
  await result('12000');
  await page.keyboard.press('Control+z');
  await page.locator('[data-result="12000"]').waitFor();
  await typeAfterResult(' for ');
  await undoResultDeletion('Delete', 37);
  await undoResultDeletion('Backspace', 38);
  await crossResult();
  await select(43, 43);
  await insert('Insert value');
  await checkWidth();
  await chooser.getByRole('button', { name: /hours/ }).tap();
  await marker.nth(1).waitFor();
  await page.keyboard.type(' hours.');
  assert.deepEqual(await marker.allInnerTexts(), ['10', '10']);
  await select(43, 45);
  await changeNumber(() => page.keyboard.type('123'), '147600');
  await result('147600');
  assert.deepEqual(await marker.allInnerTexts(), ['123', '123']);
  await page.locator('[data-result="147600"]').waitFor();
  await select(10, 13);
  const edited = performance.now();
  await page.keyboard.type('12');
  await result('14400');
  console.log('Edit ms', Math.round(performance.now() - edited));
  await checkWidth();
  assert.deepEqual(await marker.allInnerTexts(), ['12', '12']);
  await page.locator('[data-result="14400"]').waitFor();
  assert.equal(await marker.first().getAttribute('data-solid-cobalt-value'), identity);
  await select(37, 38);
  await button('Text').tap();
  await button('Italic').tap();
  await select(37, 38);
  await button('Text').tap();
  await button('Underline').tap();
  await select(38, 38);
  await page.screenshot({path: root + '/../calculations.png'});
  const trigger = more.last();
  await trigger.press('ArrowDown');
  await menu.waitFor({ timeout: 3000 });
  await menu.getByText('monthlyRevenue = 1200').waitFor({ timeout: 3000 });
  await menu.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await page.screenshot({path: root + '/../calculation-menu.png'});
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert(await trigger.evaluate(node => node === document.activeElement));
  await button('Collapse calculation monthlyRevenue').tap();
  await button('Collapse calculation annualRevenue').tap();
  await code.first().waitFor({ state: 'hidden' });
  await result('14400');
  await page.waitForFunction(() => !document.getAnimations().some(a =>
    a.playState === 'running' && a.effect.getTiming().iterations !== Infinity));
  await page.screenshot({path: root + '/../collapsed.png'});
  await option('Stop calculations');
  await recordedResult('14400');
  await waitForDraft();
  setRuntimeOnline(false);
  await page.context().setOffline(true);
  await page.reload();
  await recordedResult('14400');
  await code.first().waitFor();
  await page.getByText('Opening notebooks…').waitFor({ state: 'hidden' });
  await page.screenshot({path: root + '/../compact-result.png'});
  const proseBox = await prose().first().boundingBox();
  const nameBox = await page.locator('.solid-cobalt-rule-name:visible').first().boundingBox();
  assert(Math.abs(nameBox.x - proseBox.x) < 1, 'Calculation starts at the prose margin');
  const calculations = page.locator('li[data-kind="calculation"]');
  assert.equal(await calculations.locator('use[href$="#code"]').count(), 0);
  const readFrom = 'Read from another notebook…';
  const dialog = page.getByRole('dialog', { name: 'Read from another notebook' });
  await option(readFrom);
  await dialog.getByText('No other notebook is ready on this device yet.').waitFor();
  await dialog.getByText('History → Keep', { exact: true }).waitFor();
  await dialog.getByText('read("hours")', { exact: true }).waitFor();
  assert.equal(await dialog.getByRole('button', { name: 'Add request' }).count(), 0);
  await dialog.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await page.screenshot({path: root + '/../no-sources.png'});
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await dialog.waitFor({ state: 'hidden' });
  await page.locator('[data-result="14400"]').waitFor();
  assert.match(await inline.getAttribute('title'), /Recorded · 14400/);
  assert.match(await inline.getAttribute('aria-label'), /Recorded · 14400/);
  assert.deepEqual(await marker.allInnerTexts(), ['12', '12']);
  await select(38, 38);
  assert.deepEqual(await inline.evaluate(span => {
    const style = getComputedStyle(span, '::before');
    return [style.fontWeight, style.fontStyle, style.textDecorationLine];
  }), ['700', 'italic', 'underline']);
  await crossResult();
  await undoResultDeletion('Delete', 37, 38);
  await select(38, 38);
  await typeAfterResult('!');
  await page.keyboard.press('Backspace');
  await select(10, 12);
  await changeNumber(() => page.keyboard.insertText('123'), '147600');
  await recordedResult('147600');
  await select(10, 13);
  await changeNumber(() => page.keyboard.insertText('12'), '14400');
  await recordedResult('14400');
  await select(43, 45);
  await page.keyboard.press('Delete');
  await marker.nth(1).waitFor({ state: 'detached' });
  await option('Enable calculations');
  await result('14400');
  // Execution is a choice for this open copy, including when visiting
  // a step before its first calculation. Toggling adds no edit.
  const steps = page.getByRole('list', { name: 'Editing steps' });
  const selected = steps.locator('[aria-current=step]');
  await button('History').tap();
  await selected.waitFor();
  const here = await selected.getAttribute('data-step');
  const count = await steps.locator('[data-step]').count();
  const returnHere = steps.locator('[data-step="' + here + '"]');
  async function visitEarlier() {
    await steps.getByText('Opening state', { exact: true }).tap();
    await selected.filter({ hasText: 'Opening state' }).waitFor();
    await returnHere.press('Enter');
    await selected.and(returnHere).waitFor();
    await button('Close history').tap();
  }
  await visitEarlier();
  await result('14400');
  await option('Stop calculations');
  await recordedResult('14400');
  await button('History').tap();
  await selected.and(returnHere).waitFor();
  assert.equal(await steps.locator('[data-step]').count(), count);
  await visitEarlier();
  await recordedResult('14400');
  await option('Enable calculations');
  await result('14400');
  await code.last().fill('while (true) {}');
  await page.getByText(/Time limit reached/).waitFor();
  await code.last().press('Control+z');
  await result('14400');
  await select(13, 13);
  await page.keyboard.press('Enter');
  await prose().nth(1).waitFor();
  await result('14400');
  await keep();
  await option('Stop calculations');
  await recordedResult('14400');
  await page.reload();
  await marker.waitFor();
  assert.equal(await marker.innerText(), '12');
  assert.equal(await prose().first().locator('strong').innerText(), 'We expect');
  await recordedResult('14400');
  await button('History').tap();
  const kept = page.locator('.solid-cobalt-map > li').filter({ hasText: 'Kept revision 1' });
  await kept.getByRole('button', { name: 'Compare' }).press('Enter');
  const fixed = page.getByRole('region', { name: 'Read-only version' });
  await fixed.getByText(/annualRevenue · Recorded 14400/).waitFor();
  await page.waitForFunction(() => [...CSS.highlights.get('solid-cobalt-keywords')]
    .some(range => range.toString() === 'return' &&
      range.startContainer.parentElement.closest('.solid-cobalt-reading')));
  await fixed.getByText(/\[annualRevenue\]/).first().waitFor();
  await button('Close comparison').tap();
  await code.first().waitFor();
  await more.first().waitFor();
  setRuntimeOnline(true);
  await page.context().setOffline(false);
  await option('Enable calculations');
  await result('14400');
  const list = page.getByRole('complementary', { name: 'Inspector' });
  async function catalogue() {
    await button('More').tap();
    await button('Show all calculations').tap();
    await list.getByRole('tab', { name: /computed/i, selected: true }).waitFor();
    await checkWidth();
  }
  async function inspect(name) {
    const category = name === 'hours' ? /values/i : /computed/i;
    await list.getByRole('tab', { name: category }).tap();
    await list.getByRole('button', { name: new RegExp('^' + name) }).tap();
    await list.getByRole('heading', { name, exact: true }).waitFor();
  }
  const confirm = page.getByRole('alertdialog');
  await select(10, 12);
  await page.keyboard.press('Delete');
  await marker.waitFor({ state: 'detached' });
  await result('14400');
  await option('Hide calculation');
  await result('14400');
  await option('Stop calculations');
  await recordedResult('14400');
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await code.first().waitFor();
  await catalogue();
  await list.getByRole('tab', { name: /values/i }).tap();
  await list.getByText('= 12', { exact: true }).waitFor();
  await page.screenshot({path: root + '/../catalogue.png'});
  await inspect('monthlyRevenue');
  const formula = list.getByRole('textbox', { name: 'Code for monthlyRevenue' });
  await formula.and(page.locator(':focus')).waitFor();
  assert.match(await formula.inputValue(), /return read/);
  await list.getByText('Include code block').tap();
  await list.getByText('Hide code blocks').waitFor();
  await button('Close inspector').tap();
  await code.nth(1).waitFor();
  await catalogue();
  await inspect('hours');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Put back in notebook').tap();
  await marker.waitFor();
  assert.equal(await marker.getAttribute('data-solid-cobalt-value'), identity);
  await option('Enable calculations');
  await result('14400');
  await catalogue();
  await inspect('hours');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Remove named value').press('Enter');
  await confirm.getByText(/monthlyRevenue/).waitFor();
  await confirm.getByText('Cancel').press('Enter');
  await confirm.waitFor({state: 'hidden'});
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Remove named value').tap();
  await confirm.getByText('Remove named value', { exact: true }).tap();
  await list.waitFor({ state: 'hidden' });
  await marker.waitFor({ state: 'detached' });
  await page.locator('output').filter({ hasText: /Missing value hours/ }).first().waitFor();
  assert.equal(await prose().last().innerText(), '12');
  await button('More').tap();
  await button('Undo').tap();
  await page.keyboard.press('Escape');
  await result('14400');
  await marker.waitFor();
  await page.context().setOffline(false);
  await catalogue();
  await inspect('annualRevenue');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Remove calculation').tap();
  await confirm.getByText(/Inline results/).waitFor();
  await confirm.getByRole('button', { name: 'Remove calculation' }).tap();
  await inline.waitFor({ state: 'detached' });
  assert.match(await prose().nth(1).innerText(), /\[annualRevenue\]/);
  await button('More').tap();
  await button('Undo').tap();
  await page.keyboard.press('Escape');
  await page.locator('[data-result="14400"]').waitFor();
  await catalogue();
  await inspect('monthlyRevenue');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Remove calculation').tap();
  await confirm.getByText(/annualRevenue/).waitFor();
  await confirm.getByRole('button', { name: 'Remove calculation' }).tap();
  await list.waitFor({ state: 'hidden' });
  await page.locator('output').filter({ hasText: /Missing value monthlyRevenue/ }).waitFor();
  await button('More').tap();
  await button('Undo').tap();
  await page.keyboard.press('Escape');
  await result('14400');
  await catalogue();
  await inspect('hours');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Show again').tap();
  await marker.nth(1).waitFor();
  await prose().last().press('Control+a');
  await page.keyboard.insertText('17');
  await result('20400');
  assert.deepEqual(await marker.allInnerTexts(), ['17', '17']);
  await catalogue();
  await inspect('monthlyRevenue');
  await list.getByRole('button', { name: 'More inspector actions' }).tap();
  await list.getByText('Show again').tap();
  await code.nth(2).waitFor();
  await code.last().fill('return read("hours") * 20');
  await result('4080');
  assert.equal(await code.nth(1).inputValue(), await code.last().inputValue());
  await option('Hide calculation', 1);
  await page.locator('[data-kind=calculation]').nth(2).waitFor({ state: 'detached' });
  await result('4080');
  await option('Stop calculations');
  await recordedResult('4080');
  await waitForDraft();
  await page.reload();
  await recordedResult('4080');
  await code.first().waitFor();
  assert.deepEqual(await marker.allInnerTexts(), ['17', '17']);
  await option('Enable calculations');
  await result('4080');
  await page.getByLabel('Notebook title').tap();
  await page.keyboard.insertText('Current forecast');
  await waitForDraft();
  const previous = await page.context().newPage();
  await previous.goto(new URL('/notebook/', page.url()).href);
  await previous.getByRole('link', {name: 'New notebook'}).tap();
  await previous.waitForFunction(() => !solidCobaltApp.runtime.mounting &&
    !solidCobaltApp.runtime.overview && !solidCobaltApp.runtime.busy);
  await previous.getByLabel('Notebook title').tap();
  await previous.keyboard.insertText('Previous year');
  assert.equal(await previous.getByLabel('Notebook title').innerText(), 'Previous year');
  const source = previous.getByRole('textbox', { name: 'Rich text block' });
  await source.tap();
  // Longer than any run of digits in a UUID in the recovery graph.
  await previous.keyboard.insertText('8234512345678');
  await previous.keyboard.press('Control+a');
  await previous.getByRole('button', { name: 'Values', exact: true }).tap();
  await previous.getByRole('button', { name: 'Name value' }).tap();
  await previous.getByRole('dialog').getByLabel('Name', {exact:true}).fill('annual');
  await previous.getByText('Use name').tap();
  await previous.locator('[data-solid-cobalt-value]').waitFor();
  await previous.evaluate(async () => {
    const docs = solidCobaltApp.runtime.documents;
    await docs.pending;
    await docs.keep();
  });
  await page.bringToFront();
  await code.first().fill('return read("annual", "last")');
  await waitForDraft();
  await option(readFrom);
  await dialog.getByText('read("total", "lastYear")', { exact: true }).waitFor();
  await dialog.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await page.screenshot({path: root + '/../read-from.png'});
  await dialog.getByRole('radio').first().check();
  await dialog.getByLabel('Value to read').fill('annual');
  await dialog.getByLabel('Local alias').fill('last');
  await dialog.getByText('Add request').tap();
  await option('Deny');
  await page.getByText('Access denied').waitFor();
  await option('Allow read');
  await confirm.getByText(/Previous year/).waitFor();
  await confirm.getByText('Allow read').tap();
  await result('8234512345678');
  await previous.bringToFront();
  await source.press('Control+a');
  await previous.keyboard.insertText('8265412345678');
  await previous.evaluate(() => solidCobaltApp.runtime.documents.pending);
  await page.bringToFront();
  await result('8265412345678');
  await page.locator('[data-result="8265412345678"]').waitFor();
  await option('Revoke access');
  await result('340');
  assert.doesNotMatch(await inline.getAttribute('data-result'), /8265412345678/);
  await page.locator('output').filter({ hasText: /External value unavailable/ }).waitFor();
  await waitForDraft();
  const recovery = await page.evaluate(() =>
    solidCobaltApp.runtime.documents.savedRecovery);
  assert.deepEqual(recovery.match(/.{0,60}(?:8234512345678|8265412345678).{0,60}/g), null);
  await previous.close();
  await page.reload();
  await code.first().waitFor();
  await more.first().tap();
  await button('Allow read').waitFor();
  assert.doesNotMatch(await page.locator('body').innerText(), /8234512345678|8265412345678/);
  console.log('Named values, repeats, removal, history, offline, live reads and revocation passed');
}
