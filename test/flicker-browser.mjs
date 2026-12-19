import assert from 'node:assert/strict';

export async function trial({ page, button, insert, waitForDraft }) {
  page.setDefaultTimeout(7500);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.evaluate(() => {
    window.runs = [];
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (data.outputs) {
            runs.push(data.outputs.map(output => output.runs));
          }
        });
      }
    };
  });
  const prose = page.locator('.solid-cobalt-prose:visible').first();
  await prose.tap();
  await insert('Calculation');
  await page.getByRole('dialog').getByLabel('Name', { exact: true }).fill('constant');
  await button('Use name').press('Enter');
  const code = page.getByLabel('JavaScript calculation', { exact: true });
  await code.fill('return [{task: "Write"}]');
  const menu = button('More options for constant');
  await menu.tap();
  await button('Enable calculations').tap();
  const output = page.locator('output:visible');
  await output.getByText('[object Object]').waitFor();
  await menu.tap();
  await button('Show as table').tap();
  const result = page.locator('[data-kind=calculation] table:visible');
  await result.getByText('Write').waitFor();
  await code.focus();
  await insert('Table');
  await button('2 columns × 2 rows').tap();
  const input = page.locator('[data-kind=table]').getByLabel('A · row 0', { exact: true });
  await input.focus();
  await waitForDraft();
  await page.waitForFunction(() => runs.length >= 2);
  await page.evaluate(async () => {
    await solidCobaltApp.binding.whenIdle();
    const block = document.querySelector('[data-kind=calculation]');
    window.mutations = [];
    const observer = new MutationObserver(list => {
      for (const record of list) {
        const { target, type, attributeName } = record;
        mutations.push([target.nodeName, target.className, type, attributeName]);
      }
    });
    observer.observe(block, { attributes: true, childList: true, subtree: true, characterData: true });
    runs.length = 0;
  });
  await input.pressSequentially('abcd', {delay: 80});
  await waitForDraft();
  await page.waitForFunction(() => runs.length >= 4);
  const stats = await page.evaluate(async () => {
    await solidCobaltApp.binding.whenIdle();
    return {runs, count: mutations.length, mutations: mutations.slice(0, 15)};
  });
  assert.equal(stats.count, 0, JSON.stringify(stats.mutations));
  assert.deepEqual(stats.runs, [[1], [1], [1], [1]]);
  assert.equal(await input.textContent(), 'abcd');
  console.log('Unrelated result stayed mounted with no mutations or reruns');
}
