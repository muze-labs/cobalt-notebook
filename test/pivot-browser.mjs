import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4667/');
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 1350]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 }, colorScheme: 'dark'
    });
    page.setDefaultTimeout(9000);
    const tab = name => page.getByRole('tab', { name, exact: true });
    const button = name => page.getByRole('button', { name, exact: true });
    await page.goto(new URL('styleguide.html', base).href);
    await button('Select guide.css').press('Enter');
    const field = page.getByLabel('HTML source', { exact: true });
    await field.waitFor();
    await page.frameLocator('.solid-cobalt-blocks iframe').first().locator('h1').waitFor();
    for (const expanded of [false, true]) {
      if (expanded) {
        await button('Expand component').click();
      }
      await tab('Sources').click();
      await page.getByText('design-editor.mjs', { exact: true }).waitFor();
      await page.evaluate(() => {
        const panel = document.querySelector('.solid-cobalt-inspector');
        const draft = document.querySelector('.solid-cobalt-draft');
        const width = draft.offsetWidth;
        const changes = [];
        const observer = new MutationObserver(() => changes.push('visibility changed'));
        observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
        const load = event => {
          if (event.target.tagName === 'IFRAME') {
            changes.push('specimen reloaded');
          }
        };
        draft.addEventListener('load', load, true);
        let frame;
        function check() {
          if (draft.offsetWidth !== width) {
            changes.push(draft.offsetWidth);
          }
          frame = requestAnimationFrame(check);
        }
        check();
        window.stopWatchingPivot = () => {
          observer.disconnect();
          draft.removeEventListener('load', load, true);
          cancelAnimationFrame(frame);
          return changes;
        };
      });
      await tab('Component').click();
      await field.waitFor();
      await tab('Component').click();
      await page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      assert.deepEqual(await page.evaluate(() => window.stopWatchingPivot()), []);
      assert(await button(expanded ? 'Restore component' : 'Expand component').isVisible());
      console.log(width, expanded, 'no flash');
    }
    await button('Restore component').click();
    await button('Expand component').waitFor();
    await button('Close inspector').click();
    await tab('Component').waitFor({ state: 'hidden' });
    await page.close();
  }
}
finally {
  await browser.close();
}
