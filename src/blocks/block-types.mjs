import { command } from './command.mjs';
import { control } from './control.mjs';
import { table } from '../tables/storage.mjs';
import { calculation, readProse, writeProse } from '../calculation/storage.mjs';
import { cobalt } from '@muze-labs/solid-app-data/cobalt-fragment.mjs';
import { readSample, writeSample } from './sample-source.mjs';
import { validId } from '../notebook/identity.mjs';
import { named, literal, rdf } from '@muze-labs/solid-app-data/state-rdf.mjs';

// The registry is installed with the app. A document can name a type,
// never a script URL. Keep each small RDF codec available to read history
// and save a draft even when the editor itself is unavailable.
const rich = {
  load: () => import('./rich-editor.mjs'),
  create: text => ({ text, annotations: [] }),
  read(graph, item) {
    graph.one(item, rdf + 'value', 'string', true);
    return readProse(graph, item);
  },
  write(graph, item, value) {
    writeProse(graph, item, value);
  }
};

const markdown = {
  load: () => import('./markdown-editor.mjs'),
  create: text => ({ text }),
  read(graph, item) {
    if (graph.values(item, cobalt + 'annotations').length) {
      throw new Error('blocks: Cannot edit annotated source.');
    }
    return { text: graph.one(item, rdf + 'value', 'string', true).value };
  },
  write(graph, item, value) {
    graph.set(item, rdf + 'value', literal(value.text));
  }
};

const cn = 'urn:muze:cobalt:trial:';
export const provider = { target: 'urn:uuid:3805ec51-0987-42a0-adff-5e5a428105e1', at: 'urn:uuid:e4be7e9a-32e4-40ce-a799-b7c0cefa3192' };
const design = {
  load: () => import('./design-editor.mjs'),
  create(text) {
    return { text, css: '' };
  },
  read(graph, item) {
    const { text } = markdown.read(graph, item);
    const value = design.create(text);
    value.css = graph.one(item, cn + 'css', 'string')?.value ?? '';
    const fields = new Map();
    for (const field of graph.values(item, cn + 'componentField')) {
      const id = graph.one(field, cn + 'fieldDefinition', 'iri', true).id;
      if (!id.startsWith('urn:uuid:') || !validId(id.slice(9)) || fields.has(id)) {
        throw new Error('blocks: Invalid component field identity.');
      }
      fields.set(id, graph.one(field, rdf + 'value', 'string', true).value);
    }
    if (fields.size) {
      value.fields = Array.from(fields, ([id, text]) => ({ id, text }))
        .sort((a, b) => a.id.localeCompare(b.id));
    }
    const data = readSample(graph, item);
    if (data) {
      value.data = data;
    }
    return value;
  },
  write(graph, item, value) {
    markdown.write(graph, item, value);
    graph.set(item, cn + 'css', literal(value.css));
    for (const field of value.fields ?? []) {
      const node = named('urn:uuid:' + crypto.randomUUID());
      graph.add(item, cn + 'componentField', node);
      graph.set(node, cn + 'fieldDefinition', named(field.id));
      graph.set(node, rdf + 'value', literal(field.text));
    }
    if (value.data) {
      writeSample(graph, item, value.data);
    }
  }
};

export const types = new Map([
  ['title', rich], ['prose', rich], ['heading', rich], ['markdown', markdown],
  ['design', design],
  ['control', control], ['command', command],
  ['calculation', calculation], ['table', table]
]);

// Optional imports wait for the offline worker to control the first page.
// Browsers without worker support can still use the online editor.
export async function installShell() {
  if (!('serviceWorker' in navigator)) {
    return false;
  }
  try {
    const workers = navigator.serviceWorker;
    const registration = workers.register('./shell.js');
    if (workers.controller) {
      // The active worker also works while disconnected. Checking for
      // updates must not delay an already cached block.
      registration.catch(() => {});
      return true;
    }
    await registration;
    if (!workers.controller) {
      await new Promise(resolve => {
        function done() {
          clearTimeout(timer);
          workers.removeEventListener('controllerchange', done);
          resolve();
        }
        const timer = setTimeout(done, 8000);
        workers.addEventListener('controllerchange', done);
      });
    }
    return Boolean(workers.controller);
  }
  catch {
    return false;
  }
}

export function editorModules(shell) {
  let component = true;
  const modules = new Map();
  const pending = new Map();

  async function load(type) {
    if (type !== rich) {
      await shell;
    }
    const module = await type.load();
    modules.set(type, module);
    return module;
  }

  return {
    get component() {
      return component;
    },
    selectProvider(title) {
      // Unpinned legacy drafts keep their original installed editor.
      const pinned = title.componentTarget || title.componentRevision;
      component = title.componentEnabled !== false && (!pinned ||
        (title.componentTarget === provider.target &&
         title.componentRevision === provider.at));
    },
    get(kind) {
      if (kind === 'design' && !component) {
        return;
      }
      return modules.get(types.get(kind));
    },
    require(kind) {
      const type = types.get(kind);
      if (type === design && !component) {
        throw new Error('block-types: Component provider unavailable.');
      }
      if (!type) {
        throw new Error('block-types: Unknown block.');
      }
      if (modules.has(type)) {
        return Promise.resolve(modules.get(type));
      }
      if (!pending.has(type)) {
        pending.set(type, load(type).finally(() => pending.delete(type)));
      }
      return pending.get(type);
    }
  };
}
