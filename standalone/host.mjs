import { prepareDefinition } from '@muze-labs/solid-app-data/definition.mjs';
import { local } from '@muze-labs/solid-workspace';
import { solidDialog, solidToast, solidDropdown } from '@muze-labs/solid-design';
import { suiteAppearance }
  from '../../../packages/solid-app-ui/src/components/suite-appearance.mjs';
import { muzeSolidUiAppToolbar }
  from '../../../packages/solid-app-ui/src/components/app-toolbar.mjs';
import account from '../../../packages/solid-app-ui/src/components/account.css'
  with { type: 'text' };
import { createNotebook } from '../src/notebook/document.mjs';
import { blockFormat } from '../src/blocks/blocks.mjs';

function memoryStore() {
  const sources = new Map();
  return key => {
    if (!sources.has(key)) {
      sources.set(key, local.memory(key));
    }
    return sources.get(key);
  };
}

async function snapshot(app, history, blocks) {
  const { documents, unfinishedNumbers, busy, composing } = app.runtime;
  if (busy || composing || unfinishedNumbers.size) {
    throw new Error('Finish the current edit and correct any invalid numbers first.');
  }
  if (!history) {
    return createNotebook({ author: documents.owner, blocks }, blockFormat);
  }
  // Checkpoint a separate draft so exporting a reader trial never changes
  // the open notebook, including its undo stack and revision ancestry.
  const copy = new app.api.Books(documents.owner, memoryStore());
  await copy.refreshIndex();
  await copy.start(documents.source);
  copy.parent = documents.parent;
  copy.timeline = documents.timeline;
  copy.draft = blocks;
  await copy.checkpoint(true);
  return copy.source;
}

function encode(source) {
  const bytes = new TextEncoder().encode(source);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decode(text) {
  return Uint8Array.from(atob(text), c => c.charCodeAt(0));
}

async function makePage(code, source) {
  const packed = new Blob([decode(COBALT_SHELL)]);
  const stream = packed.stream().pipeThrough(new DecompressionStream('gzip'));
  const template = await new Response(stream).text();
  return template.replace('@@DATA@@', () => encode(source))
    .replace('@@SCRIPT@@', () => code);
}

export function shell() {
  const code = document.querySelector('#solid-portable-code').textContent;
  const data = document.querySelector('#solid-portable-data').textContent;
  const dialog = document.querySelector('#solid-portable-save');
  const history = document.querySelector('#solid-portable-history');
  function show(element) {
    document.querySelector('#muze-solid-ui-account-menu').hidePopover();
    element.showModal();
  }
  const host = {
    main: document.querySelector('main'),
    selectedWebId: 'https://anonymous.invalid/#' + crypto.randomUUID(),
    standalone: {
      store: memoryStore(),
      source: new TextDecoder().decode(decode(data)),
      workerURL: URL.createObjectURL(new Blob([COBALT_WORKER], { type: 'text/javascript' })),
      save() {
        history.checked = false;
        show(dialog);
      }
    }
  };
  let downloaded;
  window.addEventListener('beforeunload', event => {
    const app = host.inspectApp;
    const state = app?.runtime;
    if (!state?.items || !state.documents) {
      return;
    }
    const source = downloaded?.source ?? host.standalone.source;
    const blocks = downloaded?.blocks ?? state.documents.book.current.blocks;
    if (state.unfinishedNumbers.size || state.documents.source !== source ||
        !app.api.sameValue(blocks, state.items)) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  const view = simply.app(prepareDefinition({
    container: document.querySelector('.swb-suite-account-owner'),
    components: { suiteAppearance, solidDialog, solidToast, solidDropdown, muzeSolidUiAppToolbar },
    runtime: { host },
    styles: { 'solid-portable-account': account },
    data: {
      muzeSolidUiAppTools: [], muzeSolidUiAppToolbar: { hidden: '' },
      solidNotice: { title: '', text: '', visibility: { hidden: '' },
        action: { hidden: '' }, actionLabel: '', progressDots: { hidden: '' },
        progressBar: { hidden: '', value: '0', max: '1' } }
    },
    commands: {
      solidPortableSave: host.standalone.save,
      solidPortableAbout() {
        show(document.querySelector('#solid-portable-about'));
      },
      solidPortableClose(element) {
        element.closest('dialog').close();
      },
      async solidPortableDownload(element, format) {
        element.closest('dialog').close();
        host.notify('Preparing copy…', { progress: true });
        try {
          const html = format === 'html';
          const { items, documents } = host.inspectApp.runtime;
          const blocks = structuredClone(items);
          const original = documents.source;
          const source = await snapshot(host.inspectApp, html && history.checked, blocks);
          const content = html ? await makePage(code, source) : source;
          const link = document.createElement('a');
          link.download = document.title.replace(/[^\p{L}\p{N} -]/gu, '_') + '.' + format;
          link.href = URL.createObjectURL(new Blob([content], {
            type: html ? 'text/html;charset=utf-8' : 'text/turtle;charset=utf-8'
          }));
          link.click();
          if (html) {
            // The browser reports the download request, not the disk write.
            downloaded = { blocks, source: original };
          }
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        }
        catch (error) {
          host.notify(error.message, { persistent: true });
        }
        finally {
          host.clearProgress();
        }
      }
    }
  }));
  host.view = view;
  simply.installEvents(view);
  host.notify = (...args) => view.actions.solidNotify(...args);
  host.clearProgress = () => view.actions.solidClearProgress();
  return host;
}
