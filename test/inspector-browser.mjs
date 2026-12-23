import { openRelations } from './open-relations.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

export async function trial({ page, button, prose, insert, checkWidth,
  waitForDraft, root, setOnline }) {
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  const result = page.locator('[data-solid-cobalt-result]');
  const dialog = page.getByRole('dialog');
  const code = panel.getByRole('textbox', { name: 'Code for total' });
  async function close() {
    await button('Close inspector').tap();
    await panel.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.closest('[data-block-id]'));
  }
  async function name(text) {
    await dialog.getByLabel('Name', { exact: true }).fill(text);
    await button('Use name').press('Enter');
    await dialog.waitFor({ state: 'hidden' });
  }
  async function figure(expected) {
    await page.waitForFunction(text => document.querySelector('[data-solid-cobalt-result]')
      ?.dataset.result === text, expected);
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await prose().tap();
  await page.keyboard.insertText('150');
  await page.keyboard.press('Control+a');
  await button('Values').tap();
  await button('Name value').tap();
  await name('rate');
  await page.locator('[data-solid-cobalt-value]').waitFor();
  await prose().tap();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' per hour. Total amount.');
  await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < 'amount'.length; i++) {
    await page.keyboard.press('Shift+ArrowLeft');
  }
  await button('Values').tap();
  await button('Insert value').waitFor();
  await button('Inspect').tap();
  await panel.getByRole('tab', { name: /computed/i, selected: true }).waitFor();
  assert.equal(await page.locator('#solid-cobalt-insert')
    .getByText('Inline calculation').count(), 0);
  await checkWidth();
  const actions = panel.getByRole('group', { name: 'Inspector actions' });
  async function checkBar() {
    assert(await actions.evaluate(bar => {
      const shown = [...bar.querySelectorAll('.solid-command')]
        .filter(command => command.getClientRects().length);
      return shown.length > 0 && (innerWidth > 400 || shown.length <= 4) &&
        bar.scrollWidth <= bar.clientWidth &&
        shown.every(command => {
          const icon = command.querySelector('svg')?.getBoundingClientRect();
          return icon?.height > 0 &&
            icon.bottom < command.getBoundingClientRect().bottom - 10;
        });
    }));
  }
  await checkBar();
  await actions.getByRole('button', { name: 'Inline calculation' }).tap();
  await name('total');
  await code.and(page.locator(':focus')).waitFor();
  assert.equal(await page.locator('[data-kind=calculation]').count(), 0);
  async function checkEditor(field) {
    await field.focus();
    const editor = await field.evaluate(input => {
      const css = getComputedStyle(input);
      const pane = input.parentElement;
      const gutter = getComputedStyle(pane, '::before');
      return {
        border: css.borderTopWidth, outline: css.outlineStyle,
        gutter: parseFloat(gutter.width),
        background: getComputedStyle(pane).backgroundColor
      };
    });
    assert.equal(editor.border, '0px');
    assert.equal(editor.outline, 'none');
    assert(editor.gutter > 0);
    assert.notEqual(editor.background, 'rgba(0, 0, 0, 0)');
    assert.equal(await page.getByText('Editor help', { exact: true }).count(), 0);
  }
  async function checkPanes() {
    const prior = await panel.locator('.solid-cobalt-caller .solid-cobalt-example').boundingBox();
    const detail = await panel.locator('.solid-cobalt-detail').boundingBox();
    assert(prior.y + prior.height <= detail.y);
    assert(detail.x > prior.x && detail.x - prior.x <= 18);
    await checkWidth();
  }
  // Inspect syntax and possible reads while execution is stopped.
  await actions.getByRole('button', { name: 'Stop calculations' }).tap();
  await checkEditor(code);
  await code.fill('return $.');
  await panel.locator('[data-issue]').waitFor({ state: 'attached' });
  await page.screenshot({ path: resolve(root, '../inspector-issue.png') });
  const issue = panel.getByRole('button', { name: /Check syntax at line 1/ });
  await issue.tap();
  assert.equal(await code.evaluate(field => field.selectionStart), 9);
  await code.press('Home');
  await code.press('Escape');
  await page.keyboard.press('Tab');
  await issue.and(page.locator(':focus')).waitFor();
  await issue.press('Enter');
  assert.equal(await code.evaluate(field => field.selectionStart), 9);
  const formula = '// <b>example</b>\nreturn 2 * $.rate';
  await code.fill(formula);
  await code.press('Control+a');
  await code.press('Tab');
  assert.equal(await code.inputValue(), '  ' + formula.replace('\n', '\n  '));
  await code.press('Shift+Tab');
  assert.equal(await code.inputValue(), formula);
  await code.press('Escape');
  await page.keyboard.press('Shift+Tab');
  const readerGroup = panel.locator('.solid-cobalt-detail').getByRole('group',
    { name: 'Used by', exact: true });
  await readerGroup.locator('summary').and(page.locator(':focus')).waitFor();
  await openRelations(readerGroup);
  await page.keyboard.press('Tab');
  await readerGroup.getByRole('button', {name: /Total/})
    .and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Tab');
  await code.and(page.locator(':focus')).waitFor();
  await code.press('Escape');
  await page.keyboard.press('Tab');
  assert(await issue.isHidden());
  const showContext = panel.getByRole('button', { name: 'Show context' });
  await showContext.and(page.locator(':focus')).waitFor();
  await showContext.press('Enter');
  const below = panel.locator('[data-simply-list=solidCobaltBelow]');
  await below.locator('[data-joint=end]').waitFor();
  assert(await below.locator('.solid-cobalt-example').isHidden());
  assert.equal(await below.locator('.solid-cobalt-example').textContent(), '150');
  assert(await showContext.isHidden());
  assert.equal(await code.inputValue(), formula);
  assert.equal(await page.getByRole('dialog').count(), 0);
  const uses = panel.locator('.solid-cobalt-detail')
    .getByRole('group', { name: 'Uses', exact: true });
  const usesSummary = uses.locator('summary');
  await usesSummary.and(page.locator(':focus')).waitFor();
  assert.equal(await usesSummary.innerText(), 'Uses (1)');
  await usesSummary.press('Space');
  await usesSummary.getByText('(1)').waitFor({ state: 'hidden' });
  await page.keyboard.press('Tab');
  await panel.getByRole('button', { name: /rate.*In code/ })
    .and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Tab');
  for (const action of ['[data-action=fold]', 'button:not([data-action])', '[data-action=start]']) {
    await below.locator(action).and(page.locator(':focus')).waitFor();
    await page.keyboard.press('Tab');
  }
  await actions.getByRole('button', { name: 'Include code block' })
    .and(page.locator(':focus')).waitFor();
  const more = actions.getByRole('button', { name: 'More inspector actions' });
  await more.press('Enter');
  const help = actions.getByRole('button', { name: 'Help' });
  await help.press('Enter');
  const guide = page.getByRole('dialog', { name: 'Inspector help' });
  await guide.getByText(/Shift\+Tab/).waitFor();
  await page.keyboard.press('Escape');
  await guide.waitFor({ state: 'hidden' });
  await more.and(page.locator(':focus')).waitFor();
  await checkBar();
  const bar = await actions.boundingBox();
  const side = await panel.boundingBox();
  const notebook = page.getByRole('navigation', { name: 'Notebook', exact: true });
  const commands = await notebook.boundingBox();
  assert(Math.abs(commands.y + commands.height - page.viewportSize().height) < 1);
  assert(Math.abs(bar.y + bar.height - page.viewportSize().height) < 1);
  assert(bar.x > commands.x && bar.x < commands.x + commands.width);
  assert(await notebook.evaluate(el => el.inert));
  assert.equal(await panel.getByRole('tab', { selected: true }).textContent(), 'Computed');
  assert(Math.abs(bar.y + bar.height - side.y - side.height) < 1);
  await panel.locator('[data-token="tok-keyword"]').waitFor();
  assert.equal(await panel.locator('.solid-cobalt-definition-editor .solid-cobalt-ink').textContent(), formula);
  await panel.getByText('In code').waitFor();
  await page.emulateMedia({ forcedColors: 'active' });
  assert(await panel.locator('.solid-cobalt-definition-editor .solid-cobalt-ink').isHidden());
  assert.notEqual(await code.evaluate(el => getComputedStyle(el).color), 'rgba(0, 0, 0, 0)');
  await page.emulateMedia({ forcedColors: 'none' });
  await checkWidth();
  await page.screenshot({ path: resolve(root, '../inspector.png') });
  await actions.getByRole('button', { name: 'Run calculations' }).tap();
  await panel.getByText('Review the code', { exact: false }).waitFor();
  await panel.locator('code').filter({ hasText: /return 2/ }).waitFor();
  assert.equal(await dialog.count(), 0);
  await actions.getByRole('button', { name: 'Run calculations' }).tap();
  await figure('300');
  await openRelations(uses);
  await panel.getByRole('button', { name: /rate.*Used in this run/ }).tap();
  const number = panel.getByRole('textbox', { name: 'Value of rate' });
  assert.equal(await panel.getByText('Value', { exact: true }).count(), 0);
  await checkBar();
  await checkPanes();
  async function checkValue() {
    const name = await panel.getByRole('heading', { name: 'rate', exact: true }).boundingBox();
    const field = await number.boundingBox();
    assert(name.x + name.width < field.x);
    assert(name.y < field.y + field.height && field.y < name.y + name.height);
    assert(field.width < (await panel.boundingBox()).width / 2);
    assert(await number.evaluate(input => {
      const css = getComputedStyle(input);
      const parent = getComputedStyle(input.parentElement);
      return css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
        css.color === parent.color && css.colorScheme === parent.colorScheme;
    }));
  }
  await checkValue();
  const keyword = () => panel.locator('.solid-cobalt-caller [data-token~=tok-keyword]')
    .first().evaluate(element => getComputedStyle(element).color);
  const lightKeyword = await keyword();
  await page.screenshot({ path: resolve(root, '../inspector-stack.png') });
  await page.emulateMedia({ colorScheme: 'dark' });
  await number.and(page.locator(':focus')).waitFor();
  await checkValue();
  assert.equal(await number.evaluate(input => getComputedStyle(input).colorScheme), 'dark');
  assert.notEqual(await keyword(), lightKeyword);
  await page.screenshot({ path: resolve(root, '../inspector-value-dark.png') });
  await number.fill('125');
  await figure('250');
  await number.press('Control+z');
  await figure('300');
  await page.emulateMedia({ colorScheme: 'light' });
  await panel.getByRole('navigation').getByText('total').tap();
  const computed = panel.getByRole('tab', { name: /computed/i });
  await computed.and(page.locator('[aria-selected=true]')).waitFor();
  assert.equal(await panel.getByRole('navigation').count(), 0);
  await computed.press('Enter');
  const entry = panel.getByRole('button', { name: /^total/ });
  await entry.and(page.locator(':focus')).waitFor();
  await entry.getByText('= 300', { exact: true }).waitFor();
  assert.doesNotMatch(await entry.innerText(), /Calculation|Result/i);
  const stop = actions.getByRole('button', { name: 'Stop calculations' });
  assert.equal((await stop.textContent()).trim(), 'Stop');
  const values = panel.getByRole('tab', { name: /values/i });
  const functions = panel.getByRole('tab', { name: /functions/i });
  const notebooks = panel.getByRole('tab', { name: /notebooks/i });
  assert.equal(await computed.getAttribute('aria-selected'), 'true');
  assert(await computed.evaluate(tab => {
    const active = getComputedStyle(tab);
    const inactive = getComputedStyle(tab.previousElementSibling);
    return active.boxShadow === 'none' && active.color !== inactive.color &&
      getComputedStyle(tab.parentElement).borderBottomWidth === '0px';
  }));
  assert(await entry.evaluate(button =>
    getComputedStyle(button.closest('li')).borderTopWidth === '0px'));
  const first = await values.boundingBox();
  assert.equal((await notebooks.boundingBox()).y, first.y);
  await page.screenshot({ path: resolve(root, '../inspector-list.png') });
  const url = page.url();
  await computed.press('ArrowLeft');
  await values.and(page.locator(':focus')).waitFor();
  await panel.getByText('= 150', { exact: true }).waitFor();
  assert.equal(await entry.count(), 0);
  await values.press('End');
  await notebooks.and(page.locator(':focus')).waitFor();
  await notebooks.press('Home');
  await values.and(page.locator(':focus')).waitFor();
  await functions.tap();
  await panel.getByText(/choose Function/).waitFor();
  await computed.tap();
  assert.equal(page.url(), url);
  await entry.press('Enter');
  await code.and(page.locator(':focus')).waitFor();
  await close();
  assert.equal(await prose().textContent(), '150 per hour. Total \u200b.');
  await button('Inspect').tap();
  await code.and(page.locator(':focus')).waitFor();
  await button('Include code block').tap();
  await button('Hide code blocks').waitFor();
  await code.fill('return 3 * $.rate');
  await figure('450');
  await code.fill(formula);
  await figure('300');
  await close();
  const block = page.getByLabel('JavaScript calculation', { exact: true });
  assert.equal(await block.inputValue(), formula);
  await checkEditor(block);
  await block.press('Control+a');
  await block.press('Tab');
  assert.match(await block.inputValue(), /^  /);
  await block.press('Shift+Tab');
  await button('Inspect').tap();
  await code.and(page.locator(':focus')).waitFor();
  assert.equal(await code.inputValue(), formula);
  await close();
  await prose().tap();
  await page.keyboard.press('End');
  const inspectFigure = page.getByRole('group', { name: 'Figure tools' })
    .getByRole('button', { name: 'Inspect', exact: true });
  await result.focus();
  await page.keyboard.press('Space');
  await inspectFigure.press('Enter');
  await button('Hide code blocks').tap();
  await button('Include code block').waitFor();
  await close();
  assert.equal(await block.count(), 0);
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await figure('300');
  await result.tap();
  await inspectFigure.tap();
  await page.waitForFunction(() => document.querySelector('.solid-cobalt-detail textarea')?.value);
  assert.equal(await code.inputValue(), formula);
  await page.locator('[data-solid-cobalt-result][data-inspected]').waitFor({ state: 'attached' });
  await page.setViewportSize({ width: 1360, height: 880 });
  await button('Expand').waitFor();
  assert((await panel.boundingBox()).width > 680);
  await button('Expand').tap();
  await button('Side by side').waitFor();
  assert((await panel.boundingBox()).width > 1300);
  await button('Side by side').tap();
  await prose().waitFor();
  const beforeFollow = (await panel.boundingBox()).width;
  await openRelations(uses);
  await panel.getByRole('button', { name: /rate.*Used in this run/ }).tap();
  await number.waitFor();
  assert.equal((await panel.boundingBox()).width, beforeFollow);
  await checkPanes();
  await checkWidth();
  await page.waitForFunction(() => {
    const uses = [...CSS.highlights.get('solid-cobalt-uses')];
    const keyword = document.querySelector('.solid-cobalt-caller [data-token~=tok-keyword]');
    return uses.some(range => range.toString() === '$.rate') &&
      uses.some(range => range.toString() === '150') &&
      keyword?.textContent === 'return';
  });
  assert.equal(await result.getAttribute('data-inspected'), null);
  assert.equal(await values.getAttribute('aria-selected'), 'true');
  await page.screenshot({ path: resolve(root, '../inspector-wide.png') });
  const divider = panel.getByRole('separator', { name: 'Inspector width' });
  const grip = await divider.boundingBox();
  const start = (await panel.boundingBox()).width;
  const x = grip.x + grip.width / 2;
  await page.mouse.move(x, grip.y + 120);
  await page.mouse.down();
  await page.mouse.move(x + 100, grip.y + 120, { steps: 4 });
  await page.mouse.up();
  async function checkSplit(width) {
    await page.waitForFunction(expected => {
      const handle = document.querySelector('.solid-cobalt-inspector [role=separator]');
      return Math.abs(Number(handle.getAttribute('aria-valuenow')) - expected) < 2;
    }, width);
    const left = await notebook.boundingBox();
    const right = await actions.boundingBox();
    assert(Math.abs(right.y + right.height - page.viewportSize().height) < 1);
    assert(Math.abs(left.y - right.y) < 1);
    assert(Math.abs(left.x + left.width - right.x) <= 1);
    assert(Math.abs(right.width - width) < 2);
    await checkBar();
    await checkWidth();
  }
  await checkSplit(start - 100);
  await divider.press('ArrowLeft');
  await checkSplit(start - 84);
  await divider.press('Home');
  await checkSplit(Number(await divider.getAttribute('aria-valuemin')));
  await checkPanes();
  await checkValue();
  await divider.press('End');
  await checkSplit(Number(await divider.getAttribute('aria-valuemax')));
  await divider.press('Shift+ArrowRight');
  await checkSplit(Number(await divider.getAttribute('aria-valuemax')) - 64);
  await values.tap();
  await panel.getByRole('button', { name: /^rate/ }).and(page.locator(':focus')).waitFor();
  await panel.getByText('= 150', { exact: true }).waitFor();
  await close();
  await page.context().setOffline(false);
  await prose().tap();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Shift+ArrowRight');
  await button('Values').tap();
  await button('Inspect number').tap();
  await number.and(page.locator(':focus')).waitFor();
  assert.equal(await number.inputValue(), '150');
  await close();
  await prose().tap();
  await insert('Function');
  await name('cost');
  const fn = page.getByLabel('JavaScript function', { exact: true });
  await fn.fill('function(n) { return n * $.rate }');
  await button('Inspect').tap();
  await panel.getByRole('textbox', { name: 'Code for cost' })
    .and(page.locator(':focus')).waitFor();
  assert.equal(await functions.getAttribute('aria-selected'), 'true');
  await actions.getByRole('button', { name: 'Hide code blocks' }).waitFor();
  await functions.tap();
  const cost = panel.getByRole('button', { name: /^cost/ });
  await cost.and(page.locator(':focus')).waitFor();
  await cost.getByText('Code on page').waitFor();
  assert.doesNotMatch(await cost.innerText(), /function/i);
  await checkBar();
  await page.screenshot({ path: resolve(root, '../inspector-functions.png') });
  await close();
  await result.tap();
  await inspectFigure.tap();
  await code.and(page.locator(':focus')).waitFor();
  await code.fill('return $.cost(3) + $.rate');
  await figure('600');
  await page.setViewportSize({ width: 360, height: 800 });
  await panel.waitFor({ state: 'hidden' });
  await button('Inspect').press('Enter');
  await code.waitFor();
  assert.equal(await code.inputValue(), 'return $.cost(3) + $.rate');
  await openRelations(uses);
  await panel.getByRole('button', { name: /cost.*Used in this run/ }).tap();
  const parent = panel.getByRole('region', { name: 'Calling definition' });
  const sibling = name => parent.getByRole('button', { name: name + ' Used in this run' });
  const current = parent.locator('[aria-current=true]');
  const trail = panel.getByRole('navigation');
  await openRelations(parent.getByRole('group', { name: 'Uses', exact: true }));
  await current.getByText('cost', { exact: true }).waitFor();
  await checkPanes();
  const starts = await panel.locator('.solid-cobalt-caller .solid-cobalt-example, .solid-cobalt-detail textarea.solid-cobalt-source')
    .evaluateAll(fields => fields.map(field =>
      field.getBoundingClientRect().left + parseFloat(getComputedStyle(field).paddingLeft)));
  assert.equal(starts.length, 2);
  assert(starts[1] > starts[0] && starts[1] - starts[0] <= 18);
  await page.screenshot({ path: resolve(root, '../inspector-aligned.png') });
  await sibling('rate').tap();
  await number.and(page.locator(':focus')).waitFor();
  await openRelations(parent.getByRole('group', { name: 'Uses', exact: true }));
  await current.getByText('rate', { exact: true }).waitFor();
  assert.equal(await trail.getByRole('button').count(), 1);
  await page.screenshot({ path: resolve(root, '../inspector-siblings.png') });
  await page.setViewportSize({ width: 1360, height: 880 });
  await sibling('cost').press('Enter');
  await panel.getByRole('textbox', { name: 'Code for cost' })
    .and(page.locator(':focus')).waitFor();
  await checkPanes();
  await page.screenshot({ path: resolve(root, '../inspector-siblings-wide.png') });
  await panel.locator('.solid-cobalt-detail').getByRole('button',
    { name: 'rate Used in this run' }).press('Enter');
  await number.and(page.locator(':focus')).waitFor();
  assert.equal(await trail.getByRole('button').count(), 2);
  await trail.getByText('total').tap();
  await code.and(page.locator(':focus')).waitFor();
  assert.equal(await code.inputValue(), 'return $.cost(3) + $.rate');
  console.log('Sibling touch, keyboard, depth and direct return passed');
  await code.fill('return $.cost(3)');
  await figure('450');
  await openRelations(uses);
  await panel.getByRole('button', { name: /cost.*Used in this run/ }).tap();
  await page.waitForFunction(() => [...CSS.highlights.get('solid-cobalt-uses')]
    .some(range => range.toString() === '$.cost'));
  await checkPanes();
  const caller = panel.locator('.solid-cobalt-caller .solid-cobalt-example');
  const decoration = () => caller.evaluate(element =>
    getComputedStyle(element, '::highlight(solid-cobalt-uses)').textDecorationLine);
  assert.equal(await decoration(), 'none');
  await page.screenshot({ path: resolve(root, '../inspector-call.png') });
  await page.emulateMedia({ forcedColors: 'active' });
  assert.equal(await decoration(), 'underline');
  await page.emulateMedia({ forcedColors: 'none' });
  const implementation = panel.getByRole('textbox', { name: 'Code for cost' });
  await implementation.fill('function(n) { return n * $.rate + 1 }');
  await figure('451');
  assert.match(await fn.inputValue(), /[+] 1/);
  await openRelations(uses);
  await panel.getByRole('button', { name: /rate.*Used in this run/ }).tap();
  await page.waitForFunction(() => [...CSS.highlights.get('solid-cobalt-uses')]
    .filter(range => range.toString() === '$.rate').length === 2);
  await openRelations(readerGroup);
  await readerGroup
    .getByRole('button', {name: 'cost Function · Used in this run'}).waitFor();
  await number.fill('100');
  await figure('301');
  await panel.getByRole('navigation').getByText('total').tap();
  await code.and(page.locator(':focus')).waitFor();
  assert.equal(await code.inputValue(), 'return $.cost(3)');
  await close();
  await waitForDraft();
  await page.waitForFunction(() => CSS.highlights.get('solid-cobalt-uses').size === 0);
  const evicted = await page.evaluate(async () => {
    const path = '/assets/notebook/blocks/syntax.min.js';
    for (const name of await caches.keys()) {
      if (await (await caches.open(name)).delete(path)) {
        return true;
      }
    }
    return false;
  });
  assert(evicted);
  setOnline(false);
  await page.context().setOffline(true);
  await page.reload();
  await figure('301');
  await result.tap();
  await inspectFigure.tap();
  await code.and(page.locator(':focus')).waitFor();
  await code.fill('return $.cost(4)');
  await figure('401');
  assert.equal(await panel.locator('[data-token]').count(), 0);
  assert.notEqual(await code.evaluate(el => getComputedStyle(el).color), 'rgba(0, 0, 0, 0)');
  console.log('Editing offline after syntax module eviction passed');
  await stop.press('Enter');
  await panel.getByText('Recorded · 401', { exact: true }).waitFor();
  await computed.tap();
  await entry.getByText('Recorded', { exact: true }).waitFor();
  await entry.getByText('= 401', { exact: true }).waitFor();
  await actions.getByRole('button', { name: 'Run calculations' }).tap();
  await panel.getByText(/Review the code/).waitFor();
  assert.equal(await panel.getByRole('tab').count(), 0);
  await actions.getByRole('button', { name: 'Run calculations' }).tap();
  await stop.waitFor();
  await entry.getByText('Recorded', { exact: true }).waitFor({ state: 'hidden' });
  await entry.getByText('= 401', { exact: true }).waitFor();
  console.log('Split, keyboard sizing, permanent pivots and footer Stop and Run passed');
  console.log('Inline creation, syntax, indent, trail, edit, undo, placement and offline passed');
}
