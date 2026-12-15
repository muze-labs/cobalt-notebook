import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkSource } from '../scripts/check-source.mjs';

test('a study cannot enter through a block, stylesheet or template', async t => {
  const root = await mkdtemp(join(tmpdir(), 'cobalt-source-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const src = join(root, 'src');
  const blocks = join(src, 'blocks');
  await mkdir(blocks, { recursive: true });
  await writeFile(join(src, 'index.mjs'), "import './blocks/rich.mjs';");
  await writeFile(join(blocks, 'rich.mjs'), "import 'editor';");
  await checkSource(src);

  // Check a separate block even when the main entry does not import it.
  for (const [file, text] of [
    ['note.mjs', "export * from '../../experiments/example.mjs';"],
    ['note.mjs', "const open = () => import('../../experiments/example.mjs');"],
    ['note.css', '@import "../../experiments/example.css";'],
    ['note.css', 'p { background: url(../../experiments/image.svg) }'],
    ['note.html', '{{view:example:../../experiments/example.html}}'],
    ['note.html', '{{include:../../experiments/example.html}}']
  ]) {
    const path = join(blocks, file);
    await writeFile(path, text);
    await assert.rejects(checkSource(src), /reaches outside src/, text);
    await rm(path);
  }
});
