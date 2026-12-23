import { readFile, writeFile } from 'node:fs/promises';

// Register the app-owned view in the disposable, pinned Preferences build.
export async function notebookSettings(root) {
  const base = root + '/apps/preferences/src/';
  async function change(file, before, after) {
    const source = await readFile(base + file, 'utf8');
    if (!source.includes(before)) {
      throw new Error('notebook-settings: Review the host integration in ' + file);
    }
    await writeFile(base + file, source.replaceAll(before, after));
  }
  await change('components/sections.mjs', 'const common = [',
    "import { settingsSections as notebook } from '../../../notebook/src/settings-sections.mjs';\n\nconst common = [");
  await change('components/sections.mjs', 'notebook: [],', 'notebook,');
  await change('components/sections.mjs', "label: 'Notebook', note: 'Rich notes'",
    "label: 'Cobalt Notebook', note: 'Code editors'");
  await change('features.mjs', 'export { swbProfileSettings }',
    "export { solidCobaltSettings } from '../../notebook/src/settings-sections.mjs';\nexport { swbProfileSettings }");
  await change('index.mjs', 'swbProfileSettings', 'solidCobaltSettings, swbProfileSettings');
  await change('index.html', '{{view:swb-profile-settings:',
    '{{view:solid-cobalt-settings:../../notebook/src/settings.html}}\n        {{view:swb-profile-settings:');
}
