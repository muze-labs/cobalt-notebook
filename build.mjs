import { designSheet } from './experiments/views/build.mjs';
import { checkSource, appSource } from './scripts/check-source.mjs';
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

await checkSource(appSource);
await mkdir('dist', { recursive: true });
await bundle('experiments/calculation/notebook', 'index');
await bundle('experiments/field-note/navigation', 'navigation');
await bundle('experiments/borrow/borrow', 'borrow');
await bundle('experiments/centre/centre', 'centre');
await bundle('experiments/views/views', 'views');

async function bundle(source, name) {
  const { outputFiles } = await build({
    entryPoints: [source + '.mjs'],
    loader: { '.ttl': 'text', '.html': 'text' },
    bundle: true, minify: true, write: false, format: 'iife'
  });
  const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
  const sheet = name === 'views' ? await designSheet() : '';
  const css = sheet + await readFile(source + '.css', 'utf8');
  const illustration = name === 'navigation'
    ? (await readFile('experiments/field-note/alder-lake.svg')).toString('base64')
    : '';
  let notice = '';
  if (name === 'navigation' || name === 'borrow') {
    notice += '<!-- diff\n' + await readFile('node_modules/diff/LICENSE', 'utf8') +
      '-->\n';
  }
  if (name === 'borrow' || name === 'centre' || name === 'views') {
    notice += '<!-- oldm-core and oldm-turtle\n' +
      await readFile('node_modules/@muze-labs/oldm-turtle/LICENSE', 'utf8') + '-->\n';
  }
  const viewTemplate = file => name === 'views'
    ? readFile('experiments/views/' + file + '.html', 'utf8') : '';
  const header = await viewTemplate('paired-header');
  const editor = await viewTemplate('css-editor');
  if (name === 'views') {
    for (const pkg of ['css', 'highlight', 'common', 'lr']) {
      const licence = await readFile('node_modules/@lezer/' + pkg + '/LICENSE', 'utf8');
      notice += '<!-- @lezer/' + pkg + '\n' + licence + '-->\n';
    }
  }
  const table = await viewTemplate('table');
  const ticket = await viewTemplate('ticket');
  const html = (await readFile(source + '.html', 'utf8'))
    .replace('PAIRED_HEADER', () => header)
    .replaceAll(/CSS_EDITOR\((\w+), ([^)]+)\)/g, (_, key, label) =>
      editor.replaceAll('EDITOR_KEY', key).replaceAll('EDITOR_LABEL', label))
    .replace('TICKET_TEMPLATE', () => ticket)
    .replaceAll('TABLE_TEMPLATE', () => table)
    .replaceAll('ILLUSTRATION', illustration)
    .replace('</head>', () => notice + '</head>')
    .replace('/* styles */', () => css)
    .replace('/* script */', () => script);
  await writeFile('dist/' + name + '.html', html);
  console.log(name, 'HTML bytes', Buffer.byteLength(html), 'gzip',
    gzipSync(html).length, 'JS gzip', gzipSync(script).length);
}
