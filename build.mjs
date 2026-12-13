import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

await mkdir('dist', { recursive: true });
await bundle('src/notebook', 'index');
await bundle('src/navigation/navigation', 'navigation');

async function bundle(source, name) {
  const { outputFiles } = await build({
    entryPoints: [source + '.mjs'],
    bundle: true, minify: true, write: false, format: 'iife'
  });
  const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = await readFile(source + '.css', 'utf8');
  const illustration = name === 'navigation'
    ? (await readFile('src/navigation/alder-lake.svg')).toString('base64')
    : '';
  const notice = name === 'navigation'
    ? await readFile('node_modules/diff/LICENSE', 'utf8') : '';
  const html = (await readFile(source + '.html', 'utf8'))
    .replaceAll('ILLUSTRATION', illustration)
    .replace('</head>', () => notice ? '<!-- diff\n' + notice + '-->\n</head>' : '</head>')
    .replace('/* styles */', () => css)
    .replace('/* script */', () => script);
  await writeFile('dist/' + name + '.html', html);
  console.log(name, 'HTML bytes', Buffer.byteLength(html), 'gzip',
    gzipSync(html).length, 'JS gzip', gzipSync(script).length);
}
