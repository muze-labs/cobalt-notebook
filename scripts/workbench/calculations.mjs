import { build } from 'esbuild';
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// The worker has a separate JS realm. Bundle its own SimplyFlow state
// and keep the Wasm binary next to the loader, outside the page graph.
export async function buildCalculations(root) {
  const worker = new URL('../../src/calculation/worker.mjs', import.meta.url);
  const output = root + '/www/notebook/';
  await build({
    entryPoints: [fileURLToPath(worker)], bundle: true, minify: true,
    format: 'esm', platform: 'browser', outfile: output + 'calculate.js'
  });
  const require = createRequire(import.meta.url);
  await copyFile(require.resolve('@jitl/quickjs-wasmfile-release-sync/wasm'),
    output + 'emscripten-module.wasm');
}
