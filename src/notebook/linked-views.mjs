import { loadDocument } from '@muze-labs/solid-app-data';

// The demo opts in to two installed presentations. Never use a document
// URL as a frame source or look for content on somebody else's Pod.
const examples = {
  guide: {
    id: 'urn:uuid:08a65d64-30a8-4949-8133-a23eecc434b5',
    seed: 'urn:uuid:622f9d90-ba11-40e2-abf1-cf45164223c5',
    file: 'guide-cobalt.ttl'
  },
  weekend: {
    id: 'urn:uuid:db87615c-e0a0-4d1e-96ce-b813650044b1',
    seed: 'urn:uuid:a61e9a78-e765-4540-9dec-da4c88b445fd',
    file: 'weekend-cobalt.ttl'
  }
};

const buttons = {
  buttons: {
    id: 'urn:uuid:35986a5b-3adb-4211-b7ba-b441ed3cd23a',
    seed: 'urn:uuid:956dc470-be23-4098-81cd-42b72ad890b2',
    file: 'buttons.ttl'
  },
  club: {
    id: 'urn:uuid:c88cfb2c-5a73-41bf-b7e4-ef0e48daac91',
    seed: 'urn:uuid:87b843a9-1ad0-47c2-af19-a14f5b0e5948',
    file: 'film-club.ttl'
  }
};

export async function openPair(app, selected, example) {
  const pairedReader = example === 'linked';
  const sources = pairedReader ? examples : buttons;
  const { documents, host } = app.runtime;
  const copies = {};
  for (const [name, { id, seed, file }] of Object.entries(sources)) {
    const matches = [];
    for (const entry of documents.entries()) {
      if (entry.notebook === id && !entry.url && !entry.target) {
        const record = await documents.read(entry.id);
        if (record.book?.revisions.has(seed)) {
          matches.push(entry);
        }
      }
    }
    if (matches.length > 1) {
      throw new Error('linked-views: Multiple local copies. Open one from Local copies.');
    }
    if (!matches.length) {
      const session = host.session;
      const address = new URL(file, location.href).href;
      const source = await session.perform(() =>
        loadDocument(session.client, address, { redirect: 'error' }));
      const copy = documents.localShelf();
      await copy.refreshIndex();
      await copy.start(source.source);
      if (copy.book.id !== id || !copy.book.revisions.has(seed)) {
        throw new Error('linked-views: Unexpected example notebook.');
      }
      await documents.refreshIndex();
      copies[name] = copy.id;
    }
    else {
      copies[name] = matches[0].id;
    }
  }
  const first = pairedReader ? copies.weekend : copies[example];
  await documents.select(Object.values(copies).includes(selected) ? selected : first);
  app.runtime.linkedCopies = pairedReader ? copies : null;
  app.actions.solidCobaltShowEditor();
}

export function projectPair(app, read) {
  const { linkedCopies, documents } = app.runtime;
  const pair = linkedCopies && Object.values(linkedCopies).includes(documents?.id);
  app.data.solidCobaltLinkedView = pair && read
    ? { hidden: null, src: './views.html#studio' }
    : { hidden: '', src: null };
}
