import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readStyles, writeStyles, paperSize, printRule } from '../src/pages/styles.mjs';

test('named styles and page dimensions round-trip together', () => {
  const rules = readStyles(`
    .quote { font-style: italic; letter-spacing: 1.5pt; }
    @page { size: letter landscape; margin: 18mm; }
    .heading { font-size: 32pt; color: #2960af }
  `);
  assert.equal(rules.heading['font-size'], '32pt');
  assert.equal(rules.quote['letter-spacing'], '1.5pt');
  assert.equal(rules.body['font-size'], '12pt');
  assert.deepEqual(paperSize(rules['@page']),
    { width: 279.4, height: 215.9, margin: 18 });
  assert.deepEqual(readStyles(writeStyles(rules)), rules);
});

test('untrusted CSS cannot select the shell, hide controls or fetch resources', () => {
  for (const source of [
    '@import "other.css";', 'body { color: #112233; }',
    '.body { font-family: url(https://example.invalid); }',
    '.heading { position: fixed; }', '.body { display: none; }',
    '.body { font-size: 0pt; }', '.body {color: var(--secret)}',
    '@page { size: 2mm; }', '@page { margin: 41mm; }',
    '.body {font-size: 12pt', '.quote {} }', '.body {} .body {}'
  ]) {
    assert.throws(() => readStyles(source), /pages:/, source);
  }
  const header = '" } </style><img src="https://example.invalid">';
  const css = printRule(readStyles()['@page'], { header, numbered: true });
  assert.doesNotMatch(css, /[<>]|example.invalid/);
  assert.match(css, /counter\(page\)/);
});

test('continuous flow is the default, explicit paper survives a stylesheet edit', () => {
  for (const source of [undefined, '.body { font-size: 15pt }',
    '@page { size: auto; margin: 18mm }']) {
    const rules = readStyles(source);
    assert.equal(paperSize(rules['@page']), null);
    assert.match(printRule(rules['@page'], {}), /size: auto;/);
    assert.deepEqual(readStyles(writeStyles(rules)), rules);
  }
  const rules = readStyles('@page { size: A5 portrait; margin: 12mm }');
  rules.body.color = '#255599';
  assert.deepEqual(paperSize(readStyles(writeStyles(rules))['@page']),
    { width: 148, height: 210, margin: 12 });
  assert.throws(() => readStyles('@page { size: auto landscape }'), /pages:/);
});

test('only explicit running fields produce counters in print and on screen', async () => {
  const { runningText } = await import('../src/pages/counters.mjs');
  const page = readStyles('@page { size: A4 portrait }')['@page'];
  const title = { footer: 'Page {page} of {pages}' };
  assert.equal(runningText(title, 'footer', 2, 4), title.footer);
  assert.doesNotMatch(printRule(page, title), /counter\(/);
  title.footerFields = true;
  title.headerFields = true;
  title.header = 'Literal {{page}} </style> " counter(evil)';
  assert.equal(runningText(title, 'footer', 2, 4), 'Page 2 of 4');
  assert.equal(runningText(title, 'header', 2, 4), 'Literal {page} </style> " counter(evil)');
  const css = printRule(page, title);
  assert.match(css, /counter\(page\).*counter\(pages\)/);
  assert.doesNotMatch(css, /evil|<|>/);
});
