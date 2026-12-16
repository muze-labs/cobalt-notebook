import { readFile, writeFile } from 'node:fs/promises';

// The pinned host combines collection membership and physical file operations
// in one template. Keep its browser, discovery and membership dialogs only.
export async function selectCollectionTemplate(root) {
  const path = root + '/apps/notebook/src/collections.html';
  let html = await readFile(path, 'utf8');
  function omit(start, end) {
    const marker = html.indexOf(start);
    const from = html.lastIndexOf('<', marker);
    const to = html.indexOf(end, marker);
    if (marker < 0 || from < 0 || to < 0) {
      throw new Error('collection-template: Review host template at ' + start);
    }
    html = html.slice(0, from) + html.slice(to + end.length);
  }
  omit('data-simply-field="muzeSolidNotebookOperationVisibility"', '</section>');
  omit('data-simply-command="muzeSolidNotebookCollectionMove"', '</button>');
  omit('data-simply-command="muzeSolidNotebookCollectionDelete"', '</button>');
  // Compose a Notebook-only version of the shared list and reuse its
  // entry action for the category checklist.
  const source = '../../../packages/solid-app-ui/src/collection-browser.html';
  const base = await readFile(root + '/packages/solid-app-ui/src/collection-browser.html',
    'utf8');
  const group = 'data-simply-command="muzeSolidNotebookCollectionCreateGroup"';
  const start = html.lastIndexOf('<form', html.indexOf(group));
  const end = html.indexOf('</form>', start);
  if (start < 0 || end < 0 || !base.includes('</nav>') || !html.includes(source)) {
    throw new Error('collection-template: Review category pane and form.');
  }
  const form = html.slice(start, end + 7);
  const choices = await readFile(root + '/apps/notebook/src/category-choices.html', 'utf8');
  omit('data-simply-command="muzeSolidNotebookCollectionClearGroups"', '</button>');
  html = html.replace(form, '');
  const label = html.lastIndexOf('<label', html.indexOf('>Add to category'));
  const close = html.indexOf('</label>', label);
  if (label < 0 || close < 0 || !base.includes('#trash-2')) {
    throw new Error('collection-template: Review category controls.');
  }
  const reload = html.indexOf('data-simply-command="muzeSolidNotebookCollectionRefresh"');
  const remove = html.indexOf('data-simply-command="muzeSolidNotebookCollectionRemove"');
  const actions = html.slice(html.lastIndexOf('<button', reload),
    html.indexOf('</button>', remove) + 9);
  if (reload < 0 || remove < reload) {
    throw new Error('collection-template: Review membership actions.');
  }
  const create = `<button type="button" class="solid-tool"
    data-simply-command="solidCobaltNewCategory">
    <svg class="ds-icon ds-icon-feather" aria-hidden="true">
      <use href="../assets/feather-icons.svg#plus"></use>
    </svg>New category
  </button>`;
  html = html.slice(0, label) + choices + create + html.slice(close + 8);
  html = html.replace(actions, `<div data-simply-field="solidCobaltOverview"
    data-simply-transform="attributes" data-simply-attributes="hidden">
    ${actions}</div>`);
  const pane = base.replace('#trash-2', '#tag')
    .replace('muze-solid-collection-browser-delete', 'solid-cobalt-tag')
    .replace('</nav>', `
    <div class="solid-cobalt-categories">
      <p class="solid-cobalt-meta">Categories group notebooks in this collection.
        A notebook can be in several categories.</p>
      <div data-simply-field="muzeSolidNotebookCollectionVisibility"
        data-simply-transform="attributes" data-simply-attributes="hidden">
        ${create}
      </div>
    </div>
  </nav>`);
  await writeFile(root + '/apps/notebook/src/category-list.html', pane);
  html = html.replace(source, './category-list.html');
  // Keep the host form, including its required input and submit command.
  const dialog = await readFile(root + '/apps/notebook/src/category-dialog.html', 'utf8');
  html += dialog.replace('<!-- category form -->',
    form.replace('New category', 'Category name').replace('name="title"', 'name="title" autofocus'));
  // SimplyFlow templates require one root.
  await writeFile(path, '<div style="display:contents">' + html + '</div>');
  const build = root + '/scripts/build.mjs';
  const code = await readFile(build, 'utf8');
  const marker = 'const migratedDesignApps = Object.keys(designAppExamples);';
  if (!code.includes(marker)) {
    throw new Error('collection-template: Review host design selection.');
  }
  await writeFile(build, code.replace(marker,
    marker + "\nmigratedDesignApps.push('notebook');"));
}
