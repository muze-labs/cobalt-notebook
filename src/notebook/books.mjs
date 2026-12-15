import { local } from '@muze-labs/solid-workspace';
import { DocumentSession } from '@muze-labs/solid-app-data/document-session.mjs';
import { loadDocument } from '@muze-labs/solid-app-data';
import {
  StateGraph, literal, named, sameGraph, stateRoot
} from '@muze-labs/solid-app-data/state-rdf.mjs';
import {
  createNotebook, deriveNotebook, follow, openNotebook, revise
} from './document.mjs';

import {
  asBlocks, blockFormat, plainText, readBlocks, writeBlocks
} from '../blocks/blocks.mjs';
import { sameValue } from '../history/edits.mjs';

function body(step) {
  return step?.blocks ?? step?.markdown ?? '';
}

const cache = 'urn:muze:cobalt:device:';
const shelf = named(cache + 'shelf');

function title(text) {
  return text.trim().split('\n')[0].replace(/^#+\s*/, '').slice(0, 72)
    || 'Untitled notebook';
}

// One account can have several independent working copies of the same
// notebook, including the remote version alongside a conflicting draft.
export class Books extends DocumentSession {
  constructor(owner, store) {
    super({ owner, requestOptions: { redirect: 'error' },
      keepBaselineWithETag: true });
    this.store = store ?? (key => local.indexedDB('cobalt-workbench', {
      key: owner + '\n' + key
    }));
  }

  async open() {
    this.index = new StateGraph(await this.store('index').load());
    const selected = this.index.one(shelf, cache + 'selected', 'iri');
    if (selected) {
      await this.select(selected.id);
    }
    else {
      await this.start();
    }
    return this;
  }

  entries() {
    return this.index.values(shelf, cache + 'copy').map(copy => ({
      id: copy.id,
      shortId: copy.id.slice(-6),
      notebook: this.index.one(copy, cache + 'book', 'iri')?.id,
      title: this.index.one(copy, cache + 'title', 'string', true).value,
      url: this.index.one(copy, cache + 'url', 'string')?.value
    }));
  }

  // Local fields have their own randomly assigned subject, stored atomically
  // with the working copy. A Pod document never supplies a local copy ID.
  async read(id) {
    if (!this.entries().some(entry => entry.id === id)) {
      throw new Error('books: This copy is unavailable on this device.');
    }
    const graph = new StateGraph(await this.store(id).load());
    const copy = named(id);
    const value = key => graph.one(copy, cache + key, 'string')?.value;
    const owned = new Set(graph.values(copy, cache + 'owns').map(term => term.id));
    const draft = owned.size ? readBlocks(graph, copy) : value('draft');
    if (draft === undefined) {
      throw new Error('books: Missing draft. The current copy is retained.');
    }
    const record = {
      id, draft, url: value('url'), etag: value('etag') || null,
      dirty: value('dirty') === 'true', parent: value('parent')
    };
    graph.quads = graph.quads.filter(q =>
      q.subject.id !== id && !owned.has(q.subject.id));
    record.source = graph.quads.length ? graph.write() : '';
    record.book = record.source ? openNotebook(record.source, blockFormat) : null;
    if (record.parent && !record.book?.revisions.has(record.parent)) {
      throw new Error('books: Missing draft parent.');
    }
    return record;
  }

  async select(id) {
    await this.activate(await this.read(id));
  }

  async start(source = '', url = '', etag = null) {
    const id = 'urn:uuid:' + crypto.randomUUID();
    const book = source ? openNotebook(source, blockFormat) : null;
    if (url) {
      await this.store('baseline:' + id).save(source);
    }
    await this.activate({
      id, source, book, url, etag, dirty: !url,
      parent: book?.current.id ?? '', draft: book ? body(book.current) : asBlocks('')
    });
  }

  async activate(record) {
    const previous = { ...this, index: this.index.clone() };
    Object.assign(this, record);
    this.revision++;
    try {
      await this.persist();
    }
    catch (error) {
      Object.assign(this, previous);
      throw error;
    }
  }

  content() {
    return new StateGraph(this.source);
  }

  persist() {
    const graph = this.content();
    const copy = named(this.id);
    if (Array.isArray(this.draft)) {
      // Only remove these locally allocated subjects on recovery. A block
      // identity can also occur in saved revisions and must stay there.
      const working = new StateGraph();
      writeBlocks(working, copy, this.draft, true);
      const subjects = new Set(working.quads.map(q => q.subject.id));
      subjects.delete(copy.id);
      for (const id of subjects) {
        graph.add(copy, cache + 'owns', named(id));
      }
      graph.quads.push(...working.quads);
    }
    else {
      graph.set(copy, cache + 'draft', literal(this.draft));
    }
    for (const key of ['url', 'etag', 'dirty', 'parent']) {
      graph.set(copy, cache + key, literal(this[key] ?? ''));
    }
    this.index.add(shelf, cache + 'copy', copy);
    this.index.set(shelf, cache + 'selected', copy);
    this.index.set(copy, cache + 'title', literal(title(plainText(this.draft))));
    this.index.set(copy, cache + 'url', literal(this.url));
    this.index.set(copy, cache + 'book', this.book ? named(this.book.id) : undefined);
    const data = graph.write();
    const index = this.index.write();
    return this.enqueueRecoveryWrite(async () => {
      await this.store(copy.id).save(data);
      await this.store('index').save(index);
    });
  }

  baselineFor() {
    return this.store('baseline:' + this.id);
  }

  creationFor(url) {
    return this.store('pending:' + this.id + ':' + url);
  }

  async load(session, url) {
    this.requireAccount(session);
    const revision = this.revision;
    const file = await session.perform(() =>
      loadDocument(session.client, url, this.requestOptions));
    // Resolve document-relative references before the graph leaves the Pod.
    const graph = new StateGraph(file.source, file.url);
    graph.base = stateRoot;
    const source = graph.write();
    if (!sameGraph(source, file.source, file.url)) {
      throw new Error('books: Cannot preserve all statements in this file.');
    }
    if (revision !== this.revision) {
      throw new Error('books: The draft changed. Open the file again.');
    }
    await this.start(source, file.url, file.etag);
  }

  edit(draft) {
    this.draft = draft;
    this.changed();
    return this.persist();
  }

  async keep(link) {
    const parent = this.book?.revisions.get(this.parent);
    if (!link && parent && parent === this.book.current &&
        sameValue(this.draft, body(parent))) {
      return this.persist();
    }
    if (!this.owner) {
      throw new Error('books: Select a WebID to attribute the revision.');
    }
    const changes = Array.isArray(this.draft)
      ? { blocks: this.draft } : { markdown: this.draft };
    if (link) {
      changes.addLink = link;
    }
    const source = this.book
      ? await revise(this.source, this.owner, changes, this.parent, blockFormat)
      : await createNotebook({ author: this.owner, ...changes }, blockFormat);
    const book = openNotebook(source, blockFormat);
    if (!sameValue(body(book.current), this.draft)) {
      throw new Error('books: Could not preserve the draft text.');
    }
    this.source = source;
    this.book = book;
    this.parent = book.current.id;
    this.changed();
    await this.persist();
  }

  async branch(id) {
    const from = this.book.revisions.get(id);
    if (!sameValue(this.draft, body(this.book.revisions.get(this.parent)))) {
      throw new Error('books: Keep your draft before continuing another revision.');
    }
    this.parent = from.id;
    await this.edit(body(from));
  }

  async borrow(id) {
    const source = await deriveNotebook(this.source, id, this.owner, blockFormat);
    await this.start(source);
  }

  async link(id, exact) {
    const { book } = await this.read(id);
    if (!book) {
      throw new Error('books: Keep a revision of that notebook first.');
    }
    await this.keep(exact ? { target: book.id, at: book.current.id }
      : { target: book.id });
  }

  async resolve(link, id) {
    const { book } = await this.read(id);
    if (!book) {
      throw new Error('books: This copy has no revisions.');
    }
    return follow(link, book);
  }
}
