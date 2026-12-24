import test from 'node:test';
import assert from 'node:assert/strict';
import { invoice, placement, signature } from '../src/blocks/placement.mjs';

test('untrusted signatures never supply active markup or close the style element', () => {
  for (const [html, css] of [
    ['<script>alert(1)</script>', 'div{}'],
    ['<span onclick="run()">Click</span>', 'span{}'],
    ['<meta http-equiv="refresh" content="0">', 'div{}'],
    ['<strong>Company</strong>', '</style><script>run()</script>'],
    ['<div>Company</div>', '@import "other";']
  ]) {
    assert.throws(() => placement(html, css), /static signature/);
    const [fallback] = signature({ signatureHTML: html, signatureCSS: css });
    assert.equal(fallback.frame.srcdoc, '<p>Signature unavailable</p>');
  }
});

test('publish only the chosen text section and a local signature from the kept source', () => {
  const title = { signatureBlock: 'logo', invoiceStart: 'first', stylesheet: 'A4',
    componentTarget: 'private', componentRevision: 'tool' };
  const logo = { id: 'logo', kind: 'design', value: {
    text: '<strong>Studio</strong>', css: '@import "urn:uuid:abc";strong{color:red}'
  } };
  const first = { id: 'first', kind: 'prose', value: { text: 'Example' } };
  const source = [title, logo, first];
  const result = invoice(source, 'brand', 'kept');
  const [copy, line] = result.blocks;
  assert.equal(copy.signatureCSS, 'strong{color:red}');
  assert.equal(copy.templateRevision, 'kept');
  assert.equal(copy.componentEnabled, false);
  assert(!copy.componentTarget && !copy.componentRevision);
  assert.deepEqual(result.links, []);
  assert.deepEqual(line, first);
  assert.throws(() => invoice([title, first]), /invoice section/);
  assert.throws(() => invoice([...source, logo]), /invoice section/);
  assert.throws(() => invoice([title, logo]), /invoice section/);
});
