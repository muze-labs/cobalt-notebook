import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildQuerySource } from './workbench/calculations.mjs';

const require = createRequire(import.meta.url);
if (!process.argv[2]) {
  throw new Error('standalone: Supply the trial directory from scripts/workbench/prepare.mjs.');
}
const root = resolve(process.argv[2]);
const workbench = new URL(process.argv[3] || 'https://github.com/muze-labs/solid-workbench');
if (!['https:', 'http:'].includes(workbench.protocol)) {
  throw new Error('standalone: Expected a Workbench web address.');
}
const { composeTemplate, templateText } = await import(root + '/scripts/templates.mjs');
const app = root + '/apps/notebook';
const entry = app + '/src/index.mjs';
await cp('standalone', app + '/standalone', { recursive: true });

async function bundle(file, constants, plugins = []) {
  const define = Object.fromEntries(Object.entries(constants)
    .map(([key, value]) => [key, JSON.stringify(value)]));
  if (constants.COBALT_WASM) {
    // Emscripten constructs a URL even when supplied the bytes directly.
    // The local worker has a blob URL which cannot resolve relative paths.
    define['import.meta.url'] = JSON.stringify('file:///calculate.js');
  }
  const result = await build({
    entryPoints: [file], bundle: true, minify: true, write: false,
    format: 'esm', platform: 'browser', plugins,
    loader: { '.html': 'text', '.css': 'text', '.svg': 'text' },
    define
  });
  return result.outputFiles[0].text;
}

const wasm = require.resolve('@jitl/quickjs-wasmfile-release-sync/wasm');
const worker = await bundle('src/calculation/worker.mjs', {
  COBALT_WASM: await readFile(wasm, 'base64'),
  JAQT_SOURCE: await buildQuerySource()
});

function portableLabels(html) {
  return html.replaceAll('Save to Pod', 'Keep a copy')
    .replace(/Keeping a revision syncs it to the\s+assigned Pod[^<]+/g,
      'Kept in this tab. Choose Keep a copy and include kept revisions to save it.');
}

const shell = {
  name: 'standalone',
  setup(builder) {
    builder.onLoad({ filter: /\/(packages|apps)\/.*\.mjs$/ }, async args => ({
      contents: (await readFile(args.path, 'utf8'))
        .replace(/ with \{ type: ['"]text['"] \}/g, '')
    }));
    builder.onResolve({ filter: /^@muze-labs\/solid-app-ui$/ }, args => {
      if (args.importer === entry) {
        return { path: app + '/standalone/host.mjs' };
      }
    });
    builder.onResolve({ filter: /\?(template|entries|source)$/ }, args => ({
      path: resolve(dirname(args.importer), args.path), namespace: 'portable'
    }));
    builder.onLoad({ filter: /.*/, namespace: 'portable' }, async args => {
      const [path, type] = args.path.split('?');
      if (type === 'template') {
        return { contents: portableLabels(await templateText(path)), loader: 'text' };
      }
      // Optional source inspection addresses have no server here.
      return { contents: type === 'entries' ? 'export default {}' : 'export default ""' };
    });
  }
};
const license = await readFile(require.resolve('@muze-nl/jaqt/LICENSE'), 'utf8');
const assets = root + '/www/assets/';
const styles = await Promise.all(['theds', 'solid-design'].map(name =>
  readFile(assets + name + '.css', 'utf8')));
const icons = await readFile(assets + 'feather-icons.svg', 'utf8');
const page = await composeTemplate(app + '/standalone/page.html', { appName: 'notebook' });
const marker = '<svg width="0" height="0" aria-hidden="true" style="position:absolute" ';
const template = portableLabels(page).replace('@@STYLE@@', () => styles.join('\n'))
  .replace('@@ICONS@@', () => icons.replace('<svg ', marker))
  .replace('@@WORKBENCH@@', () => workbench.href.replaceAll('&', '&amp;'))
  .replaceAll('../assets/feather-icons.svg#', '#');
// Keep a clean shell for exports, independent of the live DOM. The large
// module itself travels once. Its text is reused verbatim on each export.
const script = (await bundle(entry, {
  COBALT_WORKER: '/* @muze-nl/jaqt\n' + license + '*/\n' +
    '(async () => {\n' + worker + '\n})();',
  COBALT_SHELL: gzipSync(template).toString('base64')
}, [shell])).replaceAll('../assets/feather-icons.svg#', '#');
const html = template.replace('@@SCRIPT@@', () => script);
await mkdir('dist', { recursive: true });
console.log('Compressed module bytes', gzipSync(script).length);
for (const name of ['north-quay', 'quotation']) {
  const data = await readFile('demos/read-' + name + '.ttl', 'base64');
  const file = html.replace('@@DATA@@', () => data);
  await writeFile('dist/' + name + '.html', file);
  console.log(name, Buffer.byteLength(file), 'bytes, compressed', gzipSync(file).length);
}
