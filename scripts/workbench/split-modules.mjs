// The pinned host groups third-party dependencies in shared/data by default.
// Give each optional editor and its private dependencies one Rollup chunk.
// Apply the change only inside the disposable archive.
import { readFile, writeFile } from 'node:fs/promises';

export async function splitModules(root) {
  const path = root + '/scripts/bundle.mjs';
  const original = await readFile(path, 'utf8');
  const marker = 'function sharedChunk(id, { getModuleInfo }) {';
  if (!original.includes(marker)) {
    throw new Error('split-modules: Review the Workbench chunk rules.');
  }
  const rules = `
  if (id.endsWith('/apps/notebook/src/blocks/design-editor.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/style-links.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/component-definition.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/component-defaults.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/component-data.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/component-commands.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/css-syntax.mjs')) {
    return 'notebook/blocks/design';
  }
  if (id.endsWith('/apps/notebook/src/calculation/source-files.mjs') ||
      id.includes('/node_modules/@lezer/css/') ||
      id.includes('/node_modules/@lezer/html/')) {
    return 'notebook/blocks/source-files';
  }
  if (id.endsWith('/apps/notebook/src/calculation/syntax.mjs') ||
      id.includes('/node_modules/@lezer/')) {
    return 'notebook/blocks/syntax';
  }
  if (id.endsWith('/apps/notebook/src/blocks/markdown-editor.mjs') ||
      id.endsWith('/apps/notebook/src/blocks/preview.mjs') ||
      id.includes('/node_modules/marked/')) {
    return 'notebook/blocks/markdown';
  }
  if (id.endsWith('/apps/notebook/src/calculation/editor.mjs') ||
      id.includes('/node_modules/@muze-labs/cobalt-code-note/')) {
    return 'notebook/code-editor';
  }
  if (id.endsWith('/apps/notebook/src/blocks/rich-editor.mjs')) {
    return 'notebook/rich-editor';
  }`;
  await writeFile(path, original.replace(marker, marker + rules));
}
