import assert from 'node:assert/strict';

export async function trial({ page, button, prose, insert, more, checkWidth,
  waitForDraft, root }) {
  const code = page.getByLabel('JavaScript calculation', { exact: true });
  const result = page.locator('[data-kind=calculation] .solid-cobalt-equation output').first();
  const inline = page.locator('[data-solid-cobalt-result]');
  const dialog = page.getByRole('dialog');
  async function show(expression, text) {
    await code.fill(expression);
    await page.waitForFunction(expected => {
      const row = document.querySelector('[data-kind=calculation] .solid-cobalt-equation output');
      const inline = document.querySelector('[data-solid-cobalt-result]');
      // A repeated evaluation can be pending between two browser reads.
      const label = 'total · Result · ' + expected + ' · Read-only result';
      return row?.textContent.trim() === expected &&
        inline?.getAttribute('data-result') === expected &&
        row.getAttribute('aria-label') === label &&
        inline.getAttribute('aria-label') === label;
    }, text);
  }

  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await prose().tap();
  await page.keyboard.insertText('Estimate ');
  await insert('Calculation');
  await dialog.getByLabel('Name', { exact: true }).fill('total');
  await button('Use name').press('Enter');
  await code.fill('return "ready"');
  await waitForDraft();
  await prose().tap();
  await page.keyboard.press('End');
  await insert('Insert value');
  await dialog.getByLabel('Value name').fill('total');
  await button('Insert').press('Enter');
  await inline.waitFor();
  await button('More options for total').tap();
  await button('Enable calculations').tap();
  await result.getByText('ready', { exact: true }).waitFor();
  await show('return false', 'false');
  await show('return null', 'null');
  await show('return [2, 4, 6]', '2,4,6');
  await show('return { total: 3 }', '[object Object]');
  await show('return "Off"', 'Off');
  await show('return "Review linked notebooks"', 'Review linked notebooks');
  assert.equal(await button('Review linked notebooks').count(), 0);
  assert.equal(await inline.getAttribute('role'), 'button');
  assert.equal(await inline.getAttribute('data-simply-command'), 'solidCobaltInspect');
  await show('return ""', '');
  await code.fill('let x = 1');
  await result.getByText('No result').waitFor();
  assert.equal(await inline.getAttribute('data-result'), '');
  await show('return "x".repeat(160)', 'x'.repeat(160));
  await checkWidth();
  const panel = page.getByRole('complementary', { name: 'Inspector' });
  await more('Show all calculations');
  await panel.getByText('= ' + 'x'.repeat(160), { exact: true }).waitFor();
  await checkWidth();
  await panel.getByRole('button', { name: /^total/ }).tap();
  await panel.getByText('Result · ' + 'x'.repeat(160), { exact: true }).waitFor();
  await checkWidth();
  await button('Close inspector').tap();
  const literal = '<b>Ready</b> & "safe"';
  await show('return ' + JSON.stringify(literal), literal);
  assert.equal(await result.locator('b').count(), 0);
  await page.screenshot({path: root + '/../string.png'});
  await more('Show all calculations');
  await panel.getByText('= ' + literal, { exact: true }).waitFor();
  assert.equal(await panel.locator('b').count(), 0);
  await button('Close inspector').tap();
  await waitForDraft();
  await page.context().setOffline(true);
  await page.reload();
  await result.getByText(literal, { exact: true }).waitFor();
  assert.equal(await inline.getAttribute('data-result'), literal);
  assert.match(await inline.getAttribute('aria-label'), /Result/);
  console.log('Plain results, inline text, list, keyboard, phone width and offline reload passed');
}
