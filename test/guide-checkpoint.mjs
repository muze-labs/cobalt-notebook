import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Run against the same installed storage codecs as the disposable app.
const source = resolve(process.argv[2], 'apps/notebook/src');
const { openNotebook, revise } = await import(source + '/notebook/document.mjs');
const { blockFormat } = await import(source + '/blocks/blocks.mjs');
const { withoutWorking } = await import(source + '/notebook/checkpoint.mjs');
const format = { ...blockFormat, withoutWorking };

for (const name of ['styleguide', 'studio', 'muze', 'invoice']) {
  let text = await readFile(new URL('../demos/' + name + '.ttl', import.meta.url), 'utf8');
  const initial = openNotebook(text, format).current;
  for (const working of [true, true, false]) {
    const { blocks, author, links } = openNotebook(text, format).current;
    blocks[0].value.text += ' edit';
    if (name === 'styleguide') {
      const table = blocks.find(item => item.id === blocks[0].componentDefinition);
      const row = table.value.rows.find(row => row.cells[1] === 'Text');
      blocks[1].value.fields = [{ id: row.id, text: blocks[0].value.text }];
    }
    text = await revise(text, author, { blocks, links, working }, undefined, format);
    const book = openNotebook(text, format);
    assert.deepEqual(book.current.blocks, blocks);
    assert.deepEqual(book.revisions.get(initial.id).blocks, initial.blocks);
    assert.equal(book.revisions.size, 2);
    if (working && name === 'styleguide') {
      // Try both revisions because the serializer can reorder subjects.
      const ids = [...text.matchAll(/cn:sourceFile <([^>]+)>/g)].map(match => match[1]);
      const withExtra = ids.map(id => '<' + id + '> <urn:unknown> "preserve" .');
      const shared = ids.map(id => '<urn:other> <urn:uses> <' + id + '> .');
      assert.throws(() => withoutWorking(text + '\n' + withExtra.join('\n'), book),
        /additional data/);
      assert.throws(() => withoutWorking(text + '\n' + shared.join('\n'), book),
        /references this draft/);
    }
  }
  console.log(name, 'two working writes and a kept revision');
}
