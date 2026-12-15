import { build } from 'esbuild';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Workbench supplies some local modules and templates in the assembled
// tree. Parse each of our files independently, including optional editors,
// so the check can run before the host or its dependencies are installed.
export async function checkSource(root) {
  const files = await readdir(root, { recursive: true, withFileTypes: true });
  const entries = [];
  function check(from, specifier) {
    const path = specifier.split(/[?#]/)[0];
    const target = resolve(dirname(from), path);
    if (!target.startsWith(root + sep)) {
      throw new Error('check-source: ' + relative(root, from) +
        ' reaches outside src through ' + specifier);
    }
  }

  for (const file of files) {
    const path = resolve(file.parentPath, file.name);
    if (file.isSymbolicLink()) {
      throw new Error('check-source: Unexpected link in src ' + path);
    }
    if (/\.(m?js|css)$/.test(file.name)) {
      entries.push(path);
    }
    if (file.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      for (const view of html.matchAll(/\{\{(?:include|view:[^:}]+):([^}]+)\}\}/g)) {
        check(path, view[1]);
      }
    }
  }

  await build({
    entryPoints: entries, bundle: true, write: false, format: 'esm',
    outdir: 'dist', logLevel: 'silent',
    plugins: [{
      name: 'application-source',
      setup(builder) {
        builder.onResolve({ filter: /.*/ }, args => {
          if (args.kind === 'entry-point') {
            return;
          }
          check(args.importer, args.path);
          return { external: true };
        });
      }
    }]
  });
}

export const appSource = fileURLToPath(new URL('../src', import.meta.url));
