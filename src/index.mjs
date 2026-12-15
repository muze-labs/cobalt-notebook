import '@muze-labs/solid-app-data/simply-runtime.mjs';
import { shell } from '@muze-labs/solid-app-ui';
import { prepareDefinition, exposeDefinition }
  from '@muze-labs/solid-app-data/definition.mjs';
import { WorkspaceBroker } from '@muze-labs/solid-app-data/workspace-broker.mjs';
import { browseCapability, selectionUrl }
  from '@muze-labs/solid-app-data/capabilities.mjs';
import { launchUrl } from '@muze-labs/solid-app-data/launch.mjs';
import { muzeSolidNotebookCollections } from './collections.mjs';
import account from './account-view.html?template' with { type: 'text' };
import { editorModules, installShell } from './blocks/block-types.mjs';
import typesSource from './blocks/block-types.mjs?source';
import markdownSource from './blocks/markdown-editor.mjs?source';
import richSource from './blocks/rich-editor.mjs?source';
import { Books } from './notebook/books.mjs';
import * as components from './features.mjs';
import sources from './features.mjs?entries';
import blocksSource from './blocks/blocks.mjs?source';
import previewSource from './blocks/preview.mjs?source';
import booksSource from './notebook/books.mjs?source';
import notebookSource from './notebook/document.mjs?source';

const host = shell({ acceptLaunch: true, templates: { account } });
const shellReady = installShell();
const ui = simply.app(prepareDefinition({
  container: host.main.querySelector('[data-cobalt-app]'),
  components,
  // Reuse the host's provider selection, dialog and account checks.
  actions: {
    muzeSolidNotebookChooseResource:
      muzeSolidNotebookCollections.actions.muzeSolidNotebookChooseResource
  },
  api: { Books, WorkspaceBroker, browseCapability, launchUrl, selectionUrl },
  runtime: { host, modules: editorModules(shellReady) },
  data: {
    solidCobaltTitle: {}, solidCobaltReadTitle: '', solidCobaltBody: [],
    solidCobaltUndoState: {}, solidCobaltRedoState: {}, solidCobaltHereState: {},
    muzeSolidNotebookStatus: '', muzeSolidNotebookBusy: { disabled: null },
    muzeSolidNotebookLinkDraft: { value: '' },
    muzeSolidNotebookBlockTools: [],
    muzeSolidNotebookBlockToolbar: {
      style: 'visibility:hidden;', inert: '', 'aria-hidden': 'true'
    },
    solidCobaltLocation: '', solidCobaltStatus: '',
    solidCobaltProblem: '', solidCobaltPrompt: { hidden: null },
    solidCobaltPage: { hidden: '' }, solidCobaltLock: { inert: null },
    solidCobaltHistory: [], solidCobaltCopies: [], solidCobaltLinks: [],
    solidCobaltReference: '', solidCobaltDetails: '', solidCobaltPieces: [],
    solidCobaltComparison: { hidden: '' }
  }
}));
exposeDefinition(ui, sources);
ui.definition.modules = {
  types: { sourceUrl: typesSource,
    origin: 'apps/notebook/src/blocks/block-types.mjs' },
  markdown: { sourceUrl: markdownSource,
    origin: 'apps/notebook/src/blocks/markdown-editor.mjs' },
  rich: { sourceUrl: richSource,
    origin: 'apps/notebook/src/blocks/rich-editor.mjs' },
  blocks: { sourceUrl: blocksSource,
    origin: 'apps/notebook/src/blocks/blocks.mjs' },
  preview: { sourceUrl: previewSource,
    origin: 'apps/notebook/src/blocks/preview.mjs' },
  books: { sourceUrl: booksSource,
    origin: 'apps/notebook/src/notebook/books.mjs' },
  notebook: { sourceUrl: notebookSource,
    origin: 'apps/notebook/src/notebook/document.mjs' }
};
host.inspectApp = ui;
host.view.data.muzeSolidUiTitle = 'Notebook';
simply.installEvents(ui);
globalThis.solidCobaltApp = ui;
await ui.actions.solidCobaltStart();

if (!await shellReady) {
  host.notify('Offline reopening is unavailable on this device.');
}
