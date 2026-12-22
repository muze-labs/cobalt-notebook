import { copyFile, readFile, writeFile } from 'node:fs/promises';

// The pinned host fills appMenu only for Launcher. Compose a local copy
// for Notebook so its shell and editable template share the same menu.
export async function notebookCorner(root) {
  const ui = root + '/packages/solid-app-ui/src/';
  const header = await readFile(ui + 'account.html', 'utf8');
  const corner = await readFile(ui + 'account-corner.html', 'utf8');
  const include = '{{include:./account-corner.html}}';
  if (!header.includes(include) || !corner.includes('{{appMenu}}')) {
    throw new Error('notebook-corner: Review the Workbench account template.');
  }
  const menu = corner.replace('{{appMenu}}', '{{include:./notebook/corner.html}}')
    .replace('title="Account and preferences"', `title="Notebook, account and preferences"
      aria-description="Notebook reading and editing options"
      data-simply-field="solidCobaltCornerHint" data-simply-transform="attributes"
      data-simply-attributes="aria-description title"`);
  await writeFile(root + '/apps/notebook/src/account-view.html',
    header.replace(include, menu));

  // Files already has a shell that includes the app's account-view.html.
  // Select the same layout for Notebook in View Source in this archive.
  await copyFile(root + '/apps/files/src/shell.html', root + '/apps/notebook/src/shell.html');
  const buildPath = root + '/scripts/build.mjs';
  const build = await readFile(buildPath, 'utf8');
  const files = "name === 'files'\n          ? 'apps/files/src/shell.html'";
  if (!build.includes(files)) {
    throw new Error('notebook-corner: Review the Workbench shell selection.');
  }
  await writeFile(buildPath, build.replace(files,
    "['files', 'notebook'].includes(name)\n          ? 'apps/' + name + '/src/shell.html'"));
}
