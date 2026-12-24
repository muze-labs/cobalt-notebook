import { readFile, writeFile } from 'node:fs/promises';

// The installed editor runs with application privileges. Only accept the
// reviewed local files, byte for byte. Never interpret a document path.
export async function installComponent(root, cwd) {
  const app = cwd + '/apps/notebook/src';
  const { openNotebook } = await import(app + '/notebook/document.mjs');
  const { blockFormat } = await import(app + '/blocks/blocks.mjs');
  const { provider } = await import(app + '/blocks/block-types.mjs');
  const source = await readFile(root + '/demos/styleguide.ttl', 'utf8');
  const book = openNotebook(source, blockFormat);
  if (book.id !== provider.target || book.current.id !== provider.at) {
    throw new Error('component: Review the Style Guide revision before installation.');
  }
  const { notebookTables } = await import(app + '/tables/choice-sources.mjs');
  const available = notebookTables(book.current.blocks);
  const definition = book.current.blocks[0].componentDefinition;
  const table = available.find(item => (item.definition ?? item.id) === definition);
  if (!table) {
    throw new Error('component: Missing Component table.');
  }
  // Pinned consumers can inspect components without opening the guide.
  const { columns, rows } = table.value;
  const tables = available.filter(item =>
    item.value.columns.some(field => columns.some(c => c.choicesFrom === field.id)));
  await writeFile(app + '/blocks/component-defaults.mjs',
    'export const installed = ' + JSON.stringify({ columns, rows, tables }) + ';\n');
  const modules = book.current.blocks[0].sourceFiles;
  const files = ['design-editor.mjs', 'design.html', 'component-inspector.html',
    'component-css.html', 'component-html.html', 'style-link.html'];
  for (const file of files) {
    const matches = modules.filter(item => item.name === file);
    const approved = await readFile(root + '/demos/styleguide/' + file, 'utf8');
    const text = matches[0]?.text;
    if (matches.length !== 1 || text !== approved) {
      throw new Error('component: Unreviewed Style Guide source for ' + file);
    }
    await writeFile(app + '/blocks/' + file, text);
  }
}
