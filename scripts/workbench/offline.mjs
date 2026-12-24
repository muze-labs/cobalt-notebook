import { notebookFonts } from '../../experiments/views/build.mjs';
import { buildCalculations } from './calculations.mjs';
// Package only this trial's public, static assets. Verify bytes on install
// so a partially updated distribution cannot mix two builds.
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(process.argv[2], 'www');
await buildCalculations(resolve(process.argv[2]));
const { apps } = JSON.parse(await readFile(root + '/size-report.json'));
await writeFile(root + '/demo-reader.ttl',
  '<#me> <http://www.w3.org/ns/pim/space#storage> <./> .\n', { flag: 'wx' })
  .catch(error => {
    if (error.code !== 'EEXIST') {
      throw error;
    }
  });
const examples = ['guide-cobalt', 'weekend-cobalt', 'buttons', 'film-club',
  'studio', 'muze', 'styleguide', 'invoice'];
for (const name of examples) {
  await copyFile(new URL('../../demos/' + name + '.ttl', import.meta.url),
    root + '/notebook/' + name + '.ttl');
}
for (const name of ['linked', 'buttons', 'film-club', 'studio', 'muze', 'styleguide', 'invoice']) {
  await copyFile(new URL('../../demos/' + name + '.html', import.meta.url),
    root + '/' + name + '.html');
}
await copyFile(new URL('../../dist/views.html', import.meta.url), root + '/notebook/views.html');
// The page and its opaque-origin specimens share the same licensed faces.
await writeFile(root + '/notebook/fonts.js',
  'export default ' + JSON.stringify(await notebookFonts()) + ';\n');
const files = [
  'notebook/fonts.js',
  'notebook/views.html',
  'notebook/calculate.js', 'notebook/emscripten-module.wasm',
  'notebook/index.html', 'assets/theds.css', 'assets/solid-design.css',
  'assets/feather-icons.svg', 'notebook/favicon.ico',
  ...apps.notebook.scripts.filter(path => !path.endsWith('/redirect.min.js'))
    .map(path => path.slice('www/'.length))
];
const assets = {};
for (const path of files) {
  const bytes = await readFile(resolve(root, path));
  const key = path === 'notebook/index.html' ? './' : '../' + path;
  assets[key] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
}
const manifest = JSON.stringify(assets, null, 2);
const modules = Object.keys(assets).filter(path =>
  path.startsWith('../assets/notebook/blocks/') ||
  path.endsWith('/fonts.js') || path.endsWith('/views.html') ||
  path.endsWith('/calculate.js') || path.endsWith('.wasm'));
if (!modules.includes('../assets/notebook/blocks/markdown.min.js')) {
  throw new Error('offline: Expected a separate Markdown module.');
}
const version = createHash('sha256').update(manifest).digest('hex');
const worker = await readFile(new URL('../../src/shell.js', import.meta.url), 'utf8');
await writeFile(root + '/notebook/shell.js',
  "const version = '" + version + "';\nconst assets = " + manifest + ';\n' +
  'const modules = ' + JSON.stringify(modules) + ';\n' + worker);
