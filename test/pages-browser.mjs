import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

export async function trial({ page, button, insert, more, checkWidth, waitForDraft, root }) {
  const shot = name => page.screenshot({ path: resolve(root, '../' + name + '.png') });
  const prose = () => page.locator('.solid-cobalt-prose:visible');
  const dialog = page.getByRole('complementary', { name: 'Document settings' });
  const settings = page.getByRole('dialog', { name: 'Block settings' });
  const block = async level => {
    await insert('Block settings');
    await settings.waitFor();
    await settings.getByLabel('Block type and level').selectOption({ index: level });
  };
  const applyBlock = async () => {
    await button('Apply block').press('Enter');
    await settings.waitFor({ state: 'hidden' });
    await waitForDraft();
  };
  const label = name => dialog.getByLabel(name);
  const setup = async () => {
    await more('Document settings');
    await dialog.waitFor();
  };
  const apply = async () => {
    await button('Apply').press('Enter');
    await dialog.waitFor({ state: 'hidden' });
    await prose().first().waitFor();
    await waitForDraft();
  };
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.getByLabel('Notebook title', { exact: true }).fill('Private project notes');
  const write = async text => {
    await prose().last().focus();
    await page.keyboard.insertText(text);
  };
  await page.emulateMedia({ colorScheme: 'dark' });
  const appearance = () => prose().first().evaluate(editor => {
    const sheet = getComputedStyle(editor.closest('.solid-cobalt-sheet'));
    return {
      scheme: sheet.colorScheme,
      background: sheet.backgroundColor,
      ink: getComputedStyle(editor).color
    };
  });
  await write('Project quotation');
  const continuousTheme = await appearance();
  assert.equal(continuousTheme.scheme, 'dark');
  await block(1);
  await applyBlock();
  await page.getByRole('heading', { name: 'Project quotation', level: 1 }).waitFor();
  assert.deepEqual(await appearance(), continuousTheme);
  const up = button('Up a level');
  const down = button('Down a level');
  await prose().first().press('Control+Space');
  await up.waitFor();
  assert(await up.isDisabled());
  assert(await down.isDisabled());
  await button('Text').press('Escape');
  await setup();
  await label('Size (pt)').fill('27');
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').style.fontSize === '27pt');
  await page.waitForFunction(() => !document.querySelector('#solid-cobalt-more:popover-open'));
  await shot('phone-preview');
  await dialog.getByRole('tab', { name: 'Page setup' }).click();
  const pages = page.locator('.solid-cobalt-paper');
  const paper = label('Page size');
  assert.equal(await paper.inputValue(), 'auto');
  assert.equal(await pages.count(), 0);
  assert(!await label('Margins (mm)').isVisible());
  await paper.selectOption('A5');
  await pages.first().waitFor();
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.solid-cobalt-sheet');
    return sheet.getBoundingClientRect().width <= sheet.parentElement.clientWidth + 1;
  });
  // The preview may replace a sheet between lookup and measurement.
  const portrait = await pages.first().evaluate(el =>
    el.getBoundingClientRect().toJSON());
  assert(Math.abs(portrait.height / portrait.width - 210 / 148) < .02);
  assert.equal((await appearance()).scheme, 'light');
  await label('Fit page width').uncheck();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-paper').getBoundingClientRect().width > 550);
  await label('Fit page width').check();
  await label('Orientation').selectOption('landscape');
  await page.waitForFunction(() => {
    const page = document.querySelector('.solid-cobalt-paper');
    return page && page.offsetWidth > page.offsetHeight;
  });
  await label('Orientation').selectOption('portrait');
  await label('Margins (mm)').fill('15');
  await label('Header').fill('Studio West');
  await label('Footer').fill('Quotation 021');
  await label('Page numbers').check();
  await checkWidth();
  await pages.first().getByText('Studio West').waitFor();
  await shot('phone-setup');
  await dialog.getByRole('tab', { name: 'CSS' }).click();
  const source = label('Document CSS');
  const sheet = await source.inputValue();
  assert.match(sheet, /27pt/);
  await source.fill(sheet.replace('27pt', '26pt').replace('#202733', '#154476'));
  await dialog.getByRole('tab', { name: 'Typography' }).click();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-setup [name=font-size]').value === '26');
  assert.equal(await label('Size (pt)').inputValue(), '26');
  await apply();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').style.fontSize === '26pt');
  await checkWidth();
  const add = await page.locator('li[data-active] .solid-cobalt-add').boundingBox();
  assert(add.width >= 40 && add.x >= 0);
  await shot('phone-document');
  const estimate = 'We estimate 56 hours of work for your application. ' +
    'This includes design, development and testing.';
  const terms = 'This quotation is valid for 30 days.';
  for (const text of ['Dear Anna,', estimate, 'Terms', terms]) {
    await prose().last().press('End');
    const count = await prose().count();
    await page.keyboard.press('Enter');
    await prose().nth(count).waitFor();
    await write(text);
  }
  await prose().nth(3).tap();
  await block(2);
  await applyBlock();
  await page.getByRole('heading', { name: 'Terms', level: 2 }).waitFor();
  const termsHeading = level => page.getByRole('heading', { name: 'Terms', level });
  await termsHeading(2).press('Control+Space');
  await up.waitFor();
  await shot('phone-heading-tools');
  const row = up.locator('..');
  assert(await row.evaluate(el => el.scrollWidth <= el.clientWidth));
  for (const control of [up, down]) {
    const target = await control.boundingBox();
    assert(target.width >= 44 && target.height >= 44);
  }
  assert(await down.isDisabled());
  await up.tap();
  await termsHeading(1).waitFor();
  await termsHeading(1).press('Control+Space');
  await down.waitFor();
  assert(await up.isDisabled());
  await down.tap();
  await termsHeading(2).waitFor();
  await prose().nth(3).tap();
  await block(2);
  await settings.getByLabel('Start this block on a new page').check();
  await applyBlock();
  await page.waitForFunction(() => document.querySelector('[data-page-break]'));
  await page.setViewportSize({ width: 1160, height: 980 });
  await page.waitForFunction(() =>
    Math.abs(document.querySelector('.solid-cobalt-paper').getBoundingClientRect().width -
      148 * 96 / 25.4) < 1);
  await pages.nth(1).waitFor();
  assert.equal(await pages.count(), 2);
  await shot('quotation');
  await setup();
  await dialog.getByRole('tab', { name: 'Page setup' }).click();
  await label('Header').fill('Live preview');
  await pages.nth(1).getByText('Live preview').waitFor();
  await shot('page-preview');
  await label('Header').press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await pages.nth(1).getByText('Studio West').waitFor();
  const print = async name => {
    const path = resolve(root, '../' + name + '.pdf');
    await page.pdf({ path, preferCSSPageSize: true });
    const info = execFileSync('pdfinfo', [path], { encoding: 'utf8' });
    assert.match(info, /^Title:\s+Notebook$/m);
    assert.doesNotMatch(info, /Private project/);
    const dimensions = info.match(/^Page size:\s+([\d.]+) x ([\d.]+) pts/m);
    assert(Math.abs(Number(dimensions[1]) - 148 * 72 / 25.4) < 1);
    assert(Math.abs(Number(dimensions[2]) - 210 * 72 / 25.4) < 1);
    const text = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' });
    assert.doesNotMatch(text, /Private project|Save to Pod|localhost|127\.0\.0\.1/);
    return text.split('\f').filter(part => part.trim());
  };
  const output = await print('quotation');
  assert.equal(output.length, 2);
  assert.match(output[0], /Project quotation/);
  assert.doesNotMatch(output[0], /Terms/);
  assert.match(output[1], /Terms/);
  for (const [index, sheet] of output.entries()) {
    assert.match(sheet, /Studio West/);
    assert(sheet.trim().endsWith(String(index + 1)));
  }
  assert.match(await page.title(), /Private project/);

  // Reflow while editing should not detach the active editor.
  await prose().nth(2).press('Control+End');
  // 25 lines plus the heading and greeting exceed the 180 mm text area.
  await page.keyboard.insertText('\nDesign and delivery.'.repeat(23));
  await pages.nth(2).waitFor();
  assert(await prose().nth(2).evaluate(el => el === document.activeElement));
  await page.locator('li[data-page-start]').nth(1).waitFor();
  const flow = await print('reflow');
  assert.equal(flow.length, 3);
  assert.match(flow[1], /Design and delivery/);
  assert.match(flow[2], /Terms/);
  await more('Undo');
  await pages.nth(2).waitFor({ state: 'detached' });
  assert.equal(await prose().nth(2).innerText(), estimate);
  if (await page.locator('#solid-cobalt-more:popover-open').count()) {
    await page.keyboard.press('Escape');
  }
  await setup();
  await dialog.getByRole('tab', { name: 'Page setup' }).click();
  assert.equal(await paper.inputValue(), 'A5');
  await paper.selectOption('auto');
  await pages.first().waitFor({ state: 'detached' });
  assert.equal(await page.locator('[data-page-start]').count(), 0);
  await apply();
  await more('Undo');
  await pages.nth(1).waitFor();
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await prose().nth(4).waitFor();
  await pages.nth(1).waitFor();
  assert.equal(await prose().first().innerText(), 'Project quotation');
  assert.equal(await prose().first().evaluate(el => el.style.fontSize), '26pt');
  await more('Undo');
  await page.locator('[data-page-break]').waitFor({ state: 'detached' });
  await more('Redo');
  await page.locator('[data-page-break]').waitFor();
  await setup();
  if (!await source.isVisible()) {
    await dialog.getByRole('tab', { name: 'CSS' }).click();
  }
  await source.fill('.body { background: url(https://example.invalid/); }');
  await button('Apply').click();
  await dialog.getByText(/Check body/).waitFor();
  await button('Cancel').click();
  await dialog.waitFor({ state: 'hidden' });
  await button('History').tap();
  const history = page.getByRole('complementary', { name: 'History' });
  await history.getByText('Added page break', { exact: true }).waitFor();
  await history.getByText('Paragraph → Heading 2', { exact: true }).waitFor();
  await history.getByText('Heading up from 2 to 1', { exact: true }).waitFor();
  await history.getByText('Heading down from 1 to 2', { exact: true }).waitFor();
  await shot('heading-history');
  const step = history.locator('li').filter({ hasText: 'Opening state' }).first();
  await step.getByRole('button', { name: 'Compare', exact: true }).tap();
  await page.locator('[data-change-id="layout"]').waitFor({ state: 'attached' });
  await button('Close history').tap();
  await button('Close comparison').tap();
  await page.context().setOffline(false);
  await prose().nth(2).tap();
  await prose().nth(2).press('Control+End');
  await page.keyboard.insertText(' At €100 per hour the fee is €');
  await prose().nth(2).filter({ hasText: /fee is/ }).waitFor();
  await button('Inspect').tap();
  await button('Inline calculation').tap();
  await page.getByRole('dialog').getByLabel('Name', { exact: true }).fill('total');
  await button('Use name').press('Enter');
  const code = page.getByRole('textbox', { name: 'Code for total' });
  await code.fill('return 56 * 100');
  await button('Run calculations').tap();
  await page.getByText('Review the code', { exact: false }).first().waitFor();
  await button('Run calculations').tap();
  await page.locator('[data-result="5600"]').waitFor();
  const live = await print('live-quotation');
  assert.match(live[0], /5600/);
  assert.doesNotMatch(live.join(''), /return 56|Inspect|Use name|Run calculations/);
  await setup();
  await dialog.getByRole('tab', { name: 'Page setup' }).click();
  await paper.selectOption('auto');
  await apply();
  await pages.first().waitFor({ state: 'detached' });

  assert.deepEqual(await appearance(), continuousTheme);
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal((await appearance()).scheme, 'light');

  // The actual page remains editable during a preview.
  await prose().first().tap();
  await setup();
  const typography = dialog.getByRole('tab', { name: 'Typography' });
  await typography.press('ArrowRight');
  await paper.waitFor();
  assert.equal(await paper.inputValue(), 'auto');
  await dialog.getByRole('tab', { name: 'Page setup' }).press('End');
  const continuous = await source.inputValue();
  assert.match(continuous, /size: auto/);
  await source.fill(continuous.replace('size: auto', 'size: letter landscape'));
  await pages.first().waitFor();
  await page.waitForFunction(() => {
    const sheet = document.querySelector('.solid-cobalt-paper');
    return Math.abs(sheet.offsetWidth - 11 * 96) < 1 &&
      Math.abs(sheet.offsetHeight - 8.5 * 96) < 1;
  });
  assert.equal(await paper.inputValue(), 'letter');
  await source.fill(continuous);
  await pages.first().waitFor({ state: 'detached' });
  await dialog.getByRole('tab', { name: 'CSS' }).press('Home');
  await label('Size (pt)').fill('33');
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').style.fontSize === '33pt');
  await shot('desktop-preview');
  await prose().first().press('Control+End');
  await page.keyboard.insertText(' revised');
  await button('Cancel').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await prose().first().innerText(), 'Project quotation revised');
  assert.equal(await prose().first().evaluate(el => el.style.fontSize), '26pt');

  await setup();
  await dialog.getByText('New style from this style').click();
  await label('Style name').fill('Display');
  await button('Create style').click();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-setup select').value.includes('Display'));
  await label('Size (pt)').fill('31');
  await apply();
  await prose().first().press('Control+Space');
  await button('Text').press('ArrowRight');
  await button('Values').press('ArrowRight');
  await button('Block').press('Enter');
  await settings.waitFor();
  await settings.getByLabel('Block style').selectOption({ label: 'Display' });
  await applyBlock();
  await page.waitForFunction(() =>
    document.querySelector('.solid-cobalt-prose').style.fontSize === '31pt');
  await prose().nth(4).tap();
  const count = await prose().count();
  await insert('Heading');
  await prose().nth(count).waitFor();
  await write('Details');
  const details = level => page.getByRole('heading', { name: 'Details', level });
  await details(2).waitFor();
  await details(2).press('Alt+Shift+ArrowRight');
  await details(3).waitFor();

  await termsHeading(2).press('Control+Space');
  await button('Text').press('ArrowRight');
  await button('Values').press('ArrowRight');
  await button('Block').press('ArrowRight');
  await up.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Enter');
  await details(2).waitFor();
  await page.getByRole('heading', { name: 'Terms', level: 1 }).waitFor();
  await more('Undo');
  await details(3).waitFor();
  await prose().nth(3).tap();
  await block(2);
  await button('Outdent').click();
  await applyBlock();
  await details(2).waitFor();
  // Focusing a calculation reveals insertion without moving the name.
  await prose().last().focus();
  await insert('Calculation');
  const field = page.getByRole('dialog').getByLabel('Name', { exact: true });
  await field.fill('quotationTotal');
  await field.press('Enter');
  const calculation = page.locator('li[data-kind="calculation"]');
  const name = calculation.locator('.solid-cobalt-rule-name');
  await name.waitFor();
  await prose().first().focus();
  await setup();
  await dialog.getByRole('tab', { name: 'Page setup' }).click();
  await paper.selectOption('A4');
  await pages.first().waitFor();
  await apply();
  const codeIcon = calculation.locator('use[href$="#code"]');
  assert.equal(await codeIcon.count(), 0);
  // Focus can scroll the page. Measure the name relative to the sheet.
  const position = () => name.evaluate(element => {
    const sheet = element.closest('.solid-cobalt-sheet').getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return { x: box.x - sheet.x, y: box.y - sheet.y };
  });
  const before = await position();
  await button('Collapse calculation quotationTotal').focus();
  const insertBelow = calculation.getByRole('button', {
    name: 'Insert block below'
  });
  await insertBelow.waitFor();
  const plus = await insertBelow.boundingBox();
  const text = await name.boundingBox();
  assert(plus.x + plus.width <= text.x + 1, 'Insertion clears the name');
  const after = await position();
  assert(Math.abs(after.x - before.x) < 1 && Math.abs(after.y - before.y) < 1,
    `Calculation moved from ${JSON.stringify(before)} to ${JSON.stringify(after)}`);
  console.log('Typography and pages passed');
}
