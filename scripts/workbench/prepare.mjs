import { installComponent } from './component.mjs';
import { notebookSettings } from './notebook-settings.mjs';
import { notebookCorner } from './notebook-corner.mjs';
import { selectCollectionTemplate } from './collection-template.mjs';
// Build against a disposable, known Workbench. Never edit the host checkout.
import { checkSource, appSource } from '../check-source.mjs';
import { selectRichInteractions } from './rich-interactions.mjs';
import { splitModules } from './split-modules.mjs';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const host = resolve(process.argv[2] || '../solid-workbench');
const revision = '62cf90c558f097eb224e0616b35eddcba4b488a7';
await checkSource(appSource);
const cwd = await mkdtemp(resolve(tmpdir(), 'cobalt-workbench-'));
console.log('Trial directory', cwd);
function run(command, ...args) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

run('git', '-C', host, 'archive', revision, '-o', cwd + '/host.tar');
run('tar', '-xf', 'host.tar');
const manifest = JSON.parse(await readFile(cwd + '/package.json'));
delete manifest.overrides['@muze-labs/oldm-shape@0.4.1'];
const study = JSON.parse(await readFile(root + '/package.json'));
for (const name of ['@lezer/javascript', '@lezer/highlight', '@lezer/css', '@lezer/html']) {
  manifest.devDependencies[name] = study.dependencies[name];
}
manifest.devDependencies['@muze-labs/simplyflow'] =
  study.dependencies['@muze-labs/simplyflow'];
manifest.devDependencies.diff = study.dependencies.diff;
manifest.devDependencies.marked = '18.4.2';
manifest.devDependencies['@muze-labs/cobalt-code-note'] =
  study.dependencies['@muze-labs/cobalt-code-note'];
await writeFile(cwd + '/package.json', JSON.stringify(manifest, null, 2));
run('npm', 'install', '--no-audit', '--no-fund', '--ignore-scripts',
  '-w', '@muze-labs/solid-app-data',
  '@muze-nl/oldm-core@0.8.4', '@muze-nl/oldm@0.8.4',
  '@muze-nl/metro-oldm@0.5.2', '@muze-labs/oldm-turtle@0.4.7',
  '@muze-labs/solid-workspace@0.2.4');
run('npm', 'update', '--ignore-scripts', '--no-audit', '--no-fund',
  '@muze-labs/oldm-shape', '@muze-nl/oldm-n3', 'diff', 'marked',
  '@muze-labs/cobalt-code-note', '@lezer/javascript', '@lezer/highlight',
  '@lezer/css', '@lezer/html');

await cp(appSource, cwd + '/apps/notebook/src', { recursive: true });
await installComponent(root, cwd);
await cp(cwd + '/packages/solid-design/src/confirm.html',
  cwd + '/apps/notebook/src/confirm.html');
await cp(root + '/test/workbench', cwd + '/test', { recursive: true });
await selectRichInteractions(cwd);
await selectCollectionTemplate(cwd);
await notebookCorner(cwd);
await notebookSettings(cwd);
await splitModules(cwd);
run('npm', 'run', 'build');
execFileSync(process.execPath, ['build.mjs'], { cwd: root, stdio: 'inherit' });
run(process.execPath, here + '/offline.mjs', cwd);
console.log('Run the trial with: cd ' + cwd + ' && node scripts/serve.mjs');
