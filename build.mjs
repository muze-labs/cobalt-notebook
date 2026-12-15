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

async function bundle(source, name) {
  const { outputFiles } = await build({
    entryPoints: [source + '.mjs'],
    loader: { '.ttl': 'text' },
    bundle: true, minify: true, write: false, format: 'iife'
  });
  const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = await readFile(source + '.css', 'utf8');
  const illustration = name === 'navigation'
    ? (await readFile('experiments/field-note/alder-lake.svg')).toString('base64')
    : '';
  let notice = '';
  if (name === 'navigation' || name === 'borrow') {
    notice += '<!-- diff\n' + await readFile('node_modules/diff/LICENSE', 'utf8') +
      '-->\n';
  }
  if (name === 'borrow' || name === 'centre') {
    notice += '<!-- oldm-core and oldm-turtle\n' +
      await readFile('node_modules/@muze-labs/oldm-turtle/LICENSE', 'utf8') + '-->\n';
  }
  const html = (await readFile(source + '.html', 'utf8'))
    .replaceAll('ILLUSTRATION', illustration)
    .replace('</head>', () => notice + '</head>')
    .replace('/* styles */', () => css)
    .replace('/* script */', () => script);
  await writeFile('dist/' + name + '.html', html);
  console.log(name, 'HTML bytes', Buffer.byteLength(html), 'gzip',
    gzipSync(html).length, 'JS gzip', gzipSync(script).length);
}
