import { bySubject, recordOwnership } from '../blocks/subjects.mjs';
import { local } from '@muze-labs/solid-workspace';
import { DocumentSession } from '@muze-labs/solid-app-data/document-session.mjs';
import { loadDocument, strongETag } from '@muze-labs/solid-app-data';
import {
  StateGraph, literal, named, sameGraph, stateRoot
} from '@muze-labs/solid-app-data/state-rdf.mjs';
import {
  createNotebook, deriveNotebook, follow, openNotebook, revise
} from './document.mjs';

import {
  asBlocks, blockFormat, readBlocks, writeBlocks
} from '../blocks/blocks.mjs';
import { withoutWorking, retainWorking } from './checkpoint.mjs';
import { historyTurtle, readHistory, snapshot, workingHistory } from '../history/working.mjs';
import { compactHistory } from '../history/compact.mjs';
import { mergeDraft } from './merge.mjs';
import { sameValue } from '../history/edits.mjs';

function absoluteSource(file) {
  // Resolve document-relative references before the graph leaves the Pod.
  const graph = new StateGraph(file.source, file.url);
  graph.base = stateRoot;
  const source = graph.write();
  if (!sameGraph(source, file.source, file.url)) {
    throw new Error('books: Cannot preserve all statements in this file.');
  }
  return source;
}

function body(step) {
  return step?.blocks ?? step?.markdown ?? '';
}

// Local steps are numbered from one, including after compaction. Only
// a kept revision on this path can supply a parent and its citations.
function selectedParent({ book, timeline, parent }) {
  if (!book || !timeline) {
    return parent;
  }
  const { entries } = timeline.data;
  let step = timeline.current();
  while (!step.revision && step.parent) {
    step = entries[step.parent - 1];
  }
  let saved = step.revision;
  if (!saved) {
    // The local opening can be a draft based on an earlier saved file.
    // Before the first local Keep, use its base or the file's sole root.
    const first = entries.find(entry => entry.revision);
    if (!first) {
      return parent;
    }
    saved = book.revisions.get(first.revision)?.parent ?? first.revision;
  }
  if (!book.revisions.has(saved)) {
    throw new Error('books: Missing revision on the selected branch.');
  }
  // Keep may promote an unchanged working leaf on this same branch.
  return book.working && book.current.parent === saved ? book.working : saved;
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

  // Read another tab's latest index without selecting or saving its draft.
  localShelf() {
    return new Books(this.owner, this.store);
  }

  async refreshIndex() {
    this.index = new StateGraph(await this.store('index').load());
    return this.entries();
  }

  async open({ start = true } = {}) {
    await this.refreshIndex();
    const selected = this.index.one(shelf, cache + 'selected', 'iri');
    if (selected) {
      await this.select(selected.id);
    }
    else if (start) {
      await this.start();
    }
    return this;
  }

  get title() {
    // The collection can have a wider audience than the notebook.
    // Never use the first line of private prose as its public label.
    const heading = this.draft?.[0];
    return title(heading?.kind === 'title' ? heading.value.text : '');
  }

  get requested() {
    return Boolean(this.keptForSync && !this.book?.working &&
      this.book?.current.id === this.keptForSync);
  }

  matches(address) {
    return this.entries().filter(entry =>
      entry.url === address || entry.target === address);
  }

  entries() {
    return this.index.values(shelf, cache + 'copy').map(copy => ({
      id: copy.id,
      shortId: copy.id.slice(-6),
      notebook: this.index.one(copy, cache + 'book', 'iri')?.id,
      title: this.index.one(copy, cache + 'title', 'string', true).value,
      target: this.index.one(copy, cache + 'target', 'string')?.value,
      dirty: this.index.one(copy, cache + 'dirty', 'string')?.value === 'true',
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
    const records = bySubject(graph);
    const value = key => records.one(copy, cache + key, 'string')?.value;
    const owned = new Set();
    for (const quad of graph.quads) {
      if (quad.subject.id === id && quad.predicate.id === cache + 'owns') {
        owned.add(quad.object.id);
      }
    }
    const draft = owned.size ? readBlocks(records, copy) : value('draft');
    if (draft === undefined) {
      throw new Error('books: Missing draft. The current copy is retained.');
    }
    const record = {
      timeline: readHistory(records, copy, draft),
      blocked: value('blocked') || '',
      // Legacy automatic draft requests do not authorise a revision.
      keptForSync: value('keptForSync') || '',
      id, draft, url: value('url'), etag: value('etag') || null,
      target: value('target') || '',
      dirty: value('dirty') === 'true', parent: value('parent')
    };
    graph.quads = graph.quads.filter(q =>
      q.subject.id !== id && !owned.has(q.subject.id));
    record.source = graph.quads.length ? graph.write() : '';
    record.book = record.source ? openNotebook(record.source, blockFormat) : null;
    if (record.parent && !record.book?.revisions.has(record.parent)) {
      throw new Error('books: Missing draft parent.');
    }
    record.parent = selectedParent(record);
    return record;
  }

  async select(id) {
    await this.activate(await this.read(id));
  }

  async newMember(destination) {
    const target = new URL('notebook-' + crypto.randomUUID() + '.ttl',
      destination).href;
    await this.start('', '', null, target);
  }

  async start(source = '', url = '', etag = null, target = '') {
    const id = 'urn:uuid:' + crypto.randomUUID();
    const book = source ? openNotebook(source, blockFormat) : null;
    if (url) {
      await this.store('baseline:' + id).save(source);
    }
    await this.activate({
      id, source, book, url, target, etag, dirty: !url,
      timeline: null, blocked: '', keptForSync: '',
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

  recoveryData(timeline) {
    const graph = this.content();
    const copy = named(this.id);
    if (Array.isArray(this.draft)) {
      // Only remove these locally allocated subjects on recovery. A block
      // identity can also occur in saved revisions and must stay there.
      const working = new StateGraph();
      writeBlocks(working, copy, this.draft, true);
      recordOwnership(graph, copy, working);
      graph.quads.push(...working.quads);
    }
    else {
      graph.set(copy, cache + 'draft', literal(this.draft));
    }
    const fields = ['url', 'target', 'etag', 'dirty', 'parent', 'blocked', 'keptForSync'];
    for (const key of fields) {
      graph.set(copy, cache + key, literal(this[key] ?? ''));
    }
    return graph.write() + '\n' + historyTurtle(copy, timeline);
  }

  persist(notice) {
    // Browsing an empty collection must not create an untitled draft.
    if (!this.id) {
      return Promise.resolve();
    }
    const copy = named(this.id);
    const data = this.recoveryData(this.timeline);
    const { owner, title, url, target, dirty, book } = this;
    return this.enqueueRecoveryWrite(async () => {
      await this.store(copy.id).save(data);
      this.savedRecovery = data;

      // Different drafts share a shelf. Read it under the same lock as
      // the write so a tab with an older list cannot erase newer copies.
      const update = async () => {
        const store = this.store('index');
        const index = new StateGraph(await store.load());
        index.add(shelf, cache + 'copy', copy);
        index.set(shelf, cache + 'selected', copy);
        index.set(copy, cache + 'title', literal(title));
        index.set(copy, cache + 'url', literal(url));
        index.set(copy, cache + 'target', literal(target));
        index.set(copy, cache + 'dirty', literal(String(dirty)));
        index.set(copy, cache + 'book', book ? named(book.id) : undefined);
        await store.save(index.write());
        this.index = index;
        this.onShelfChange?.(await notice ?? copy.id);
      };
      if (globalThis.navigator?.locks) {
        return navigator.locks.request('cobalt-notebook-index:' + owner, update);
      }
      return update();
    });
  }

  async compact(keep) {
    // Only the working history changes. Replace a single local record,
    // leaving the index, Pod baseline and automatic write request alone.
    await this.pending;
    const record = this.store(this.id);
    const { timeline, ids } = compactHistory(this.timeline, keep);
    const data = this.recoveryData(timeline);
    if (await record.load() !== this.savedRecovery) {
      throw new Error('books: The local copy changed. Reopen it to review history.');
    }
    await record.save(data);
    this.savedRecovery = data;
    this.timeline = timeline;
    return ids;
  }

  async saveCopy(session, address) {
    // Keep both the existing record and its baseline. Switch copies only
    // after the host has a receipt, so cancellation cannot create a draft.
    this.copyId = 'urn:uuid:' + crypto.randomUUID();
    try {
      return await this.save(session, address, true);
    }
    finally {
      this.copyId = null;
    }
  }

  async acknowledgeSave(saved, revision) {
    if (this.copyId) {
      this.id = this.copyId;
    }
    this.target = '';
    this.blocked = '';
    const sent = this.savingRevision ?? revision;
    if (this.sendingKept === this.keptForSync || sent === this.revision) {
      this.keptForSync = '';
    }
    return super.acknowledgeSave(saved, sent);
  }

  baselineFor() {
    return this.store('baseline:' + (this.copyId || this.id));
  }

  creationFor(url) {
    return this.store('pending:' + this.id + ':' + url);
  }

  async load(session, url) {
    this.requireAccount(session);
    const revision = this.revision;
    const file = await session.perform(() =>
      loadDocument(session.client, url, this.requestOptions));
    const source = absoluteSource(file);
    if (revision !== this.revision) {
      throw new Error('books: The draft changed. Open the file again.');
    }
    await this.start(source, file.url, file.etag);
  }

  edit(draft, timeline = null, { historyMove, notice } = {}) {
    this.timeline = timeline;
    if (historyMove) {
      this.parent = selectedParent(this);
    }
    // A private edit (including Undo) neither requests nor cancels
    // delivery of a previously kept revision.
    this.draft = draft;
    this.changed();
    return this.persist(notice);
  }

  async keep({ link, links, description = '' } = {}) {
    await this.checkpoint(false, { link, links, description: description.trim() });
    this.keptForSync = this.dirty && (this.url || this.target)
      ? this.book.current.id : '';
    if (this.timeline) {
      this.timeline.finish();
      this.timeline.current().revision = this.parent;
    }
    await this.persist();
    // Other tabs can check their pinned design once per kept revision,
    // without reading this notebook on every keystroke.
    this.onShelfChange?.({ type: 'kept', copy: this.id });
  }

  async checkpoint(working, { link, links, description } = {}) {
    const from = selectedParent(this);
    const parent = this.book?.revisions.get(from);
    const draft = this.draft;
    const unchanged = parent && parent === this.book.current &&
      sameValue(draft, body(parent));
    // A different description needs its own revision. Previously
    // kept snapshots may already be cited by other notebooks.
    const described = description && description !== parent?.description;
    if (!link && !links && unchanged && (working || (!this.book.working && !described))) {
      return;
    }
    if (!this.owner) {
      throw new Error('books: Select a WebID to attribute the revision.');
    }
    let source;
    if (unchanged && this.book.working && !link && !links) {
      source = retainWorking(this.source, this.book, description);
    }
    else {
      const changes = Array.isArray(draft) ? { blocks: draft } : { markdown: draft };
      changes.working = working;
      changes.addLink = link;
      changes.links = links;
      changes.description = description;
      source = this.book
        ? await revise(this.source, this.owner, changes, from,
          { ...blockFormat, withoutWorking })
        : await createNotebook({ author: this.owner, ...changes }, blockFormat);
    }
    const book = openNotebook(source, blockFormat);
    if (!sameValue(body(book.current), draft)) {
      throw new Error('books: Could not preserve the draft text.');
    }
    this.source = source;
    this.book = book;
    this.parent = book.current.id;
    this.changed();
  }

  // The graph contains the retained revisions. The newer draft and its
  // timeline exist only in recoveryData. Never checkpoint or auto-merge
  // that draft into a delayed Keep, even on a conditional write failure.
  async syncKept(session) {
    if (!this.requested || this.blocked) {
      throw new Error('books: No kept revision ready to sync.');
    }
    const address = this.url || this.target;
    const kept = body(this.book.current);
    const heading = kept?.[0];
    const label = title(heading?.kind === 'title' ? heading.value.text : '');
    const revision = sameValue(this.draft, kept) ? this.revision : -1;
    this.sendingKept = this.keptForSync;
    try {
      await this.sendDraft(session, address, revision);
      return { title: label, address };
    }
    finally {
      this.sendingKept = undefined;
    }
  }

  async syncDraft(session, address = this.url || this.target, hooks = {}) {
    const draft = this.draft;
    try {
      return await this.writeDraft(session, address);
    }
    catch (error) {
      const conflict = error.status === 412 || error.code === 'document_conflict';
      if (!conflict || address !== this.url || draft !== this.draft ||
          !Array.isArray(draft)) {
        throw error;
      }
      // A failure to prove a safe merge keeps the original conflict.
      let candidate;
      try {
        candidate = await this.reconcile(session, address);
      }
      catch {
        throw error;
      }
      if (!candidate || draft !== this.draft || address !== this.url ||
          hooks.canApply?.() === false) {
        throw error;
      }
      const { blocks, from, source, book, etag, baseline } = candidate;
      const changed = !sameValue(blocks, this.draft);
      if (changed) {
        this.timeline ??= workingHistory(this.draft);
        this.timeline.append({ document: snapshot(blocks), mergedFrom: from });
        this.draft = blocks;
      }
      this.source = source;
      this.book = book;
      this.parent = book.current.id;
      this.etag = etag;
      this.changed();
      const revision = this.revision;
      const title = this.title;
      if (changed) {
        hooks.applied?.();
      }
      // Keep the retry tied to this exact merge even if typing resumes.
      await this.baselineFor().save(baseline);
      await this.sendDraft(session, address, revision);
      return { title, address, merged: changed };
    }
  }

  async reconcile(session, address) {
    this.requireAccount(session);
    const previous = await this.baselineFor().load();
    if (!previous) {
      return;
    }
    const file = await session.perform(() => loadDocument(session.client,
      address, { ...this.requestOptions, cache: 'no-store' }));
    if (!strongETag(file.etag) || file.url !== address) {
      return;
    }
    const baseline = absoluteSource(file);
    const result = mergeDraft(previous, this.source, baseline);
    if (!result) {
      return;
    }
    const source = await revise(baseline, this.owner, {
      blocks: result.blocks, working: true
    }, result.from, { ...blockFormat, withoutWorking });
    const book = openNotebook(source, blockFormat);
    if (sameValue(book.current.blocks, result.blocks)) {
      return { ...result, baseline, source, book, etag: file.etag };
    }
  }

  // The host normally samples revision after local persistence. Typing
  // can continue during that wait, so bind the receipt to this snapshot.
  async writeDraft(session, address) {
    this.requireAccount(session);
    if (!address) {
      throw new Error('books: Choose a destination first.');
    }
    const captured = this.draft;
    const title = this.title;
    await this.checkpoint(true);
    const revision = captured === this.draft ? this.revision : -1;
    await this.sendDraft(session, address, revision);
    return { title, address };
  }

  async sendDraft(session, address, revision) {
    this.savingRevision = revision;
    try {
      await this.save(session, address, !this.url);
    }
    finally {
      this.savingRevision = undefined;
    }
  }

  async branch(id) {
    const from = this.book.revisions.get(id);
    if (!sameValue(this.draft, body(this.book.revisions.get(this.parent)))) {
      throw new Error('books: Keep your draft before continuing another revision.');
    }
    this.parent = from.id;
    const next = body(from);
    if (this.timeline && Array.isArray(next)) {
      this.timeline.append({ document: snapshot(next), revision: id });
      await this.edit(next, this.timeline);
    }
    else {
      await this.edit(next);
    }
  }

  async borrow(id, destination = this, asTemplate = false) {
    const source = await deriveNotebook(this.source, id, this.owner,
      blockFormat, asTemplate);
    await destination.start(source);
    this.index = destination.index;
  }

  async link(id, exact) {
    const { book } = await this.read(id);
    if (!book) {
      throw new Error('books: Keep a revision of that notebook first.');
    }
    if (exact && book.working) {
      throw new Error('books: Keep a revision of that notebook before citing it.');
    }
    const link = exact ? { target: book.id, at: book.current.id }
      : { target: book.id };
    await this.keep({ link });
  }

  async resolve(link, id) {
    const { book } = await this.read(id);
    if (!book) {
      throw new Error('books: This copy has no revisions.');
    }
    return follow(link, book);
  }
}
