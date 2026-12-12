import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const { outputFiles } = await build({
  entryPoints: ['src/notebook.mjs'],
  bundle: true, minify: true, write: false, format: 'iife'
});
const script = outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = await readFile('src/notebook.css', 'utf8');
const html = (await readFile('src/notebook.html', 'utf8'))
  .replace('/* styles */', () => css)
  .replace('/* script */', () => script);
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('Complete HTML bytes', Buffer.byteLength(html), 'gzip',
  gzipSync(html).length, 'JS gzip', gzipSync(script).length);
