import { build } from 'esbuild';
import { copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// The query library runs inside QuickJS with the notebook code.
// Bundle it as source so no guest callbacks cross into browser JS.
export async function buildQuerySource() {
  const queries = await build({
    entryPoints: [require.resolve('@muze-nl/jaqt')],
    bundle: true, minify: true,
    format: 'iife', globalName: 'jaqt', write: false
  });
  return queries.outputFiles[0].text + '\nconst { from, _, sum } = jaqt;';
}

// The worker has a separate JS realm. Bundle its own SimplyFlow state
// and keep the Wasm binary next to the loader, outside the page graph.
export async function buildCalculations(root) {
  const license = await readFile(require.resolve('@muze-nl/jaqt/LICENSE'), 'utf8');
  const querySource = await buildQuerySource();
  const worker = new URL('../../src/calculation/worker.mjs', import.meta.url);
  const output = root + '/www/notebook/';
  await build({
    entryPoints: [fileURLToPath(worker)], bundle: true, minify: true,
    banner: { js: '/* @muze-nl/jaqt\n' + license + '*/' },
    define: { JAQT_SOURCE: JSON.stringify(querySource) },
    format: 'esm', platform: 'browser', outfile: output + 'calculate.js'
  });
  await copyFile(require.resolve('@jitl/quickjs-wasmfile-release-sync/wasm'),
    output + 'emscripten-module.wasm');
}
