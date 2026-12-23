import test from 'node:test';
import assert from 'node:assert/strict';
import { local } from '@muze-labs/solid-workspace';
import { StateGraph, sameGraph, named } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { Books } from '../apps/notebook/src/notebook/books.mjs';
import {
  createNotebook, openNotebook
} from '../apps/notebook/src/notebook/document.mjs';

const owner = 'https://writer.example/profile#me';
const url = 'https://writer.example/books/notes.ttl';

function device() {
  const sources = new Map();
  return key => {
    if (!sources.has(key)) {
      sources.set(key, local.memory(key));
    }
    return sources.get(key);
  };
}

function pod() {
  const files = new Map();
  const session = {
    webId: owner,
    perform: operation => operation(),
    client: {
      async get(url) {
        const file = files.get(url);
        return file ? new Response(file.body, { headers: file.headers })
          : new Response('', { status: 404 });
      },
      async put(url, { headers, body }) {
        const current = files.get(url);
        const allowed = current ? headers['If-Match'] === current.headers.ETag
          : headers['If-None-Match'] === '*';
        if (!allowed) {
          return new Response('', { status: 412 });
        }
        const file = { headers: { ETag: '"' + crypto.randomUUID() + '"' }, body };
        files.set(url, file);
        return new Response('', { headers: file.headers });
      }
    }
  };
  return { files, session };
}

test('open relative RDF, branch, save and reopen independent copies', async () => {
  const { files, session } = pod();
  const foreign = `
    [] <urn:tag> "anonymous"@en ; <urn:list> ("one" "two") .
    <#other> <urn:tag> _:b1, [ <urn:inner> "two" ] .
    _:b1 <urn:inner> "one" .
    _:a <urn:next> _:b . _:b <urn:next> _:a .
    <urn:guide> <urn:title> "twee"@nl, "two"@en .
  `;
  const original = await createNotebook({ author: owner, markdown: 'First' });
  files.set(url, { headers: { ETag: '"v1"' },
    body: original + '\n@base <' + url + '> .\n' + foreign });
  const reader = await new Books(owner, device()).open();
  await reader.load(session, url);
  const first = reader.parent;
  await reader.edit('Next');
  await assert.rejects(reader.branch(first), /Keep your draft/);
  assert.equal(reader.draft, 'Next');
  await reader.keep();
  await reader.branch(first);
  await reader.edit('Other');
  await reader.keep();
  await reader.save(session, url);
  const second = url + '.copy';
  await reader.save(session, second, true);
  for (const address of [url, second]) {
    const { body } = files.get(address);
    assert.doesNotMatch(body, /urn:muze:cobalt:device:/);
    const graph = new StateGraph(body, address);
    graph.quads = graph.quads.filter(q => !q.subject.id.startsWith('urn:uuid:'));
    assert(sameGraph(foreign, graph.write(), url));
    const fresh = await new Books(owner, device()).open();
    await fresh.load(session, address);
    assert.deepEqual(fresh.book, reader.book);
    assert.equal(fresh.book.revisions.size, 3);
    assert.equal(fresh.book.current.parent, first);
  }
  await assert.rejects(reader.save(session, url, true), /already exists/);
});

test('expired session and conflict leave the draft and Pod separately usable', async () => {
  const { files, session } = pod();
  const store = device();
  const writer = await new Books(owner, store).open();
  await writer.edit('First');
  await writer.keep();
  await writer.save(session, url, true);
  await writer.edit('Offline');
  const back = await new Books(owner, store).open();
  assert.equal(back.draft, 'Offline');
  assert.equal(back.book.current.markdown, 'First');
  await back.keep();
  await assert.rejects(back.save({ ...session, webId: url }, url), /account/);
  const expired = { ...session, perform: async () => {
    throw new Error('test: expired');
  } };
  await assert.rejects(back.save(expired, url), /expired/);
  await writer.edit('Remote');
  await writer.keep();
  await writer.save(session, url);
  await assert.rejects(back.save(session, url), { status: 412 });
  assert.equal(back.dirty, true);
  assert.equal(openNotebook(files.get(url).body).current.markdown, 'Remote');
  const saved = await new Books(owner, store).open();
  assert.equal(saved.draft, 'Offline');
  const id = saved.id;
  await saved.load(session, url);
  assert.equal(saved.draft, 'Remote');
  const copies = saved.matches(url);
  assert.equal(copies.length, 2);
  assert.equal(new Set(copies.map(copy => copy.notebook)).size, 1);
  assert.equal(copies.find(copy => copy.dirty).id, id);
  assert.equal(copies.find(copy => !copy.dirty).id, saved.id);
  await saved.select(id);
  assert.equal(saved.draft, 'Offline');
  await saved.save(session, url + '.new', true);
  assert.equal(openNotebook(files.get(url + '.new').body).current.markdown,
    'Offline');
});

test('borrow an old step, follow exact and live links without fetching hints', async () => {
  const { files, session } = pod();
  const books = await new Books(owner, device()).open();
  await books.edit('Borrow this');
  await books.keep();
  const source = books.id;
  const step = books.parent;
  await books.edit('Later');
  await books.keep();
  await books.save(session, url, true);
  await books.borrow(step);
  const copy = books.id;
  assert.equal(books.draft, 'Borrow this');
  await books.link(source, false);
  await books.link(source, true);
  await books.save(session, url + '.copy', true);
  assert.doesNotMatch(files.get(url + '.copy').body, /Later/);
  await books.select(source);
  await books.edit('Newest');
  await books.keep();
  await books.save(session, url);
  await books.select(copy);
  const fresh = await new Books(owner, device()).open();
  await fresh.load(session, url + '.copy');
  const { current, source: origin } = fresh.book;
  const citation = current.links.find(link => link.at);
  const live = current.links.find(link => !link.at);
  assert.equal(origin.at, step);
  await assert.rejects(fresh.resolve(origin, source), /unavailable/);
  await assert.rejects(fresh.resolve(origin, fresh.id), /Different/);
  await fresh.load(session, url);
  assert.equal((await fresh.resolve(origin, fresh.id)).markdown, 'Borrow this');
  assert.equal((await fresh.resolve(citation, fresh.id)).markdown, 'Later');
  assert.equal((await fresh.resolve(live, fresh.id)).markdown, 'Newest');
});

test('refuse unsafe writes, malformed files and failed recovery changes', async () => {
  const { files, session } = pod();
  const store = device();
  const books = await new Books(owner, store).open();
  files.set(url, { headers: {}, body:
    await createNotebook({ author: owner, markdown: 'First' }) });
  await books.load(session, url);
  await books.edit('Draft');
  await books.keep();
  await assert.rejects(books.save(session, url), { code: 'validator_missing' });
  files.set(url, { headers: {}, body: '<urn:other> <urn:p> 2 .' });
  await assert.rejects(books.load(session, url), /Expected one notebook/);
  await assert.rejects(books.load(session, url + '.missing'), { status: 404 });
  const before = books.id;
  const original = books.store;
  books.store = key => key === 'index' ? {
    load: () => original(key).load(),
    save() {
      throw new Error('test: quota');
    }
  } : original(key);
  await assert.rejects(books.start(), /quota/);
  assert.equal(books.id, before);
  assert.equal(books.draft, 'Draft');
  assert.equal((await new Books(owner, store).open()).draft, 'Draft');
});

test('mixed revision, recovery, branches, borrowing and annotated RDF', async () => {
  const { block, blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { session, files } = pod();
  const store = device();
  const books = await new Books(owner, store).open();
  const draft = [block('title', 'Ideas'), block('prose', 'Two'),
    block('markdown', '## Read\n\n**carefully**'), block('prose', 'Done')];
  await books.edit(draft);
  await books.keep();
  const first = books.parent;
  const changed = structuredClone(draft);
  changed[1].value.annotations.push({ range: [0, 3], tag: '<strong>', order: 0 });
  await books.edit(changed);
  const fresh = await new Books(owner, store).open();
  assert.deepEqual(fresh.draft, changed);
  assert.deepEqual(fresh.book.current.blocks, draft);
  await fresh.keep();
  const second = fresh.parent;
  await fresh.branch(first);
  const other = structuredClone(draft);
  other[2].value.text = 'Another **way**';
  await fresh.edit(other);
  await fresh.keep();
  await fresh.save(session, url, true);
  const source = files.get(url).body;
  assert.doesNotMatch(source, /urn:muze:cobalt:device:/);
  assert.throws(() => openNotebook(source), /block reader/);
  const book = openNotebook(source, blockFormat);
  assert.deepEqual(book.revisions.get(second).blocks, changed);
  assert.deepEqual(book.revisions.get(first).blocks, draft);
  assert.deepEqual(book.current.blocks, other);
  assert.deepEqual([...book.revisions.values()].map(step => step.sequence),
    [1, 2, 3]);
  const reversed = new StateGraph(source);
  const root = named(book.id);
  const membership = 'urn:muze:cobalt:trial:revision';
  reversed.set(root, membership, undefined);
  for (const id of [...book.revisions.keys()].reverse()) {
    reversed.add(root, membership, named(id));
  }
  assert.deepEqual([...openNotebook(reversed.write(), blockFormat).revisions.keys()],
    [first, second, fresh.parent]);
  const reader = await new Books(owner, device()).open();
  await reader.load(session, url);
  await reader.borrow(second);
  assert.deepEqual(reader.draft, changed);
  assert.equal(reader.book.revisions.size, 1);
  assert.equal(reader.book.source.at, second);
  assert.throws(() => openNotebook(source.replaceAll(draft[1].id, draft[2].id),
    blockFormat), /identity/);
  assert.throws(() => openNotebook(source.replaceAll('<strong>', '<object>'),
    blockFormat), /Unsupported formatting/);
});

test('earlier Markdown draft becomes one source block, retaining original revision', async () => {
  const { asBlocks, block } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const store = device();
  const writer = await new Books(owner, store).open();
  const text = '# Title\n\n> quote\n\n**bold** and <em>literal</em>\n';
  await writer.edit(text);
  await writer.keep();
  const first = writer.parent;
  await writer.edit(text + 'more');
  const reader = await new Books(owner, store).open();
  const items = asBlocks(reader.draft);
  assert.deepEqual(items.map(item => item.kind), ['title', 'markdown']);
  assert.equal(items[1].value.text, text + 'more');
  await reader.edit([...items, block('prose', 'After')]);
  await reader.keep();
  const next = await new Books(owner, store).open();
  assert.equal(next.book.revisions.get(first).markdown, text);
  assert.equal(next.draft[1].value.text, text + 'more');
  assert.equal(next.book.current.parent, first);
  await next.branch(first);
  assert.equal(next.draft, text);
});

test('unknown block stays opaque through reordering, recovery and saving', async () => {
  const { block, blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const cn = 'urn:muze:cobalt:trial:';
  const type = 'https://other.example/extension.js';
  const { files, session } = pod();
  const items = [block('title', 'Ideas'), block('markdown', 'unused')];
  const source = await createNotebook({ author: owner, blocks: items }, blockFormat);
  const graph = new StateGraph(source);
  const original = graph.quads.find(q => q.object.id === cn + 'markdown').subject;
  graph.set(original, cn + 'kind', named(type));
  graph.set(original, 'http://www.w3.org/1999/02/22-rdf-syntax-ns#value', undefined);
  const extra = '<' + original.id + '> <urn:chart> [ <urn:point> 3, 5 ] .';
  files.set(url, { body: graph.write() + extra, headers: { ETag: '"v1"' } });
  const store = device();
  const writer = await new Books(owner, store).open();
  await writer.load(session, url);
  assert.equal(writer.draft[1].kind, 'unavailable');
  const [title, chart] = writer.draft;
  await writer.edit([title, block('prose', 'Inserted'), chart]);
  const reopened = await new Books(owner, store).open();
  assert.equal(reopened.draft[2].id, items[1].id);
  await reopened.keep();
  await reopened.save(session, url);
  const output = files.get(url).body;
  assert.doesNotMatch(output, /urn:muze:cobalt:device:/);
  const book = openNotebook(output, blockFormat);
  const result = new StateGraph(output);
  for (const step of book.revisions.values()) {
    assert.equal(step.blocks.at(-1).value.type, type);
    const occurrence = result.values(named(step.id), cn + 'block').find(item =>
      result.one(item, cn + 'kind', 'iri').id === type);
    const data = result.one(occurrence, 'urn:chart', 'node', true);
    assert.deepEqual(result.values(data, 'urn:point').map(v => v.value).sort(),
      ['3', '5']);
  }
  await assert.rejects(reopened.borrow(book.current.id), /unknown block/);
  assert.equal(reopened.book.current.id, book.current.id);
});

test('collection destination survives reload without becoming a Pod claim', async () => {
  const { files, session } = pod();
  const store = device();
  const books = await new Books(owner, store).open({ start: false });
  await books.persist();
  assert.deepEqual(books.entries(), []);
  await books.start('', '', null, url);
  const draft = structuredClone(books.draft);
  draft[1].value.text = 'Private text';
  await books.edit(draft);
  assert.equal(books.title, 'Untitled notebook');
  draft[0].value.text = 'Reading notes';
  await books.edit(draft);
  const back = await new Books(owner, store).open();
  assert.equal(back.target, url);
  assert.equal(back.url, '');
  assert.equal(back.matches(url)[0].title, 'Reading notes');
  assert.equal(back.matches(url)[0].dirty, true);
  await back.keep();
  files.set(url, { body: '<urn:file> <urn:title> "occupied" .', headers: { ETag: '"v1"' } });
  await assert.rejects(back.save(session, url, true), /already exists/);
  assert.equal(files.get(url).body, '<urn:file> <urn:title> "occupied" .');
  assert.equal(back.target, url);
  const other = url + '.copy';
  await back.saveCopy(session, other);
  const reopened = await new Books(owner, store).open();
  assert.equal(reopened.matches(url).length, 1);
  assert.equal(reopened.matches(url)[0].target, url);
  assert.equal(reopened.matches(url)[0].dirty, true);
  assert.equal(reopened.matches(other)[0].dirty, false);
  assert.equal(reopened.target, '');
  assert.doesNotMatch(files.get(other).body, /urn:muze:cobalt:device:/);
});

test('one local history, current draft only, marks and fresh readers', async () => {
  const { blocksAt, workingHistory } = await import('../apps/notebook/src/history/working.mjs');
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  const address = docs.target;
  const history = workingHistory(docs.draft);
  function type(text) {
    const item = structuredClone(docs.draft[1]);
    item.value.text = text;
    history.record(item.id, item);
    return docs.edit(blocksAt(history), history);
  }
  await type('private earlier wording');
  await type('One');
  await docs.syncDraft(session);
  assert(!docs.dirty);
  assert.equal(docs.url, address);
  await type('Two');
  await docs.syncDraft(session);
  assert.doesNotMatch(files.get(address).body, /earlier wording|One|urn:muze:cobalt:device:/);
  const fresh = await new Books(owner, device()).open();
  await fresh.load(session, address);
  assert.equal(fresh.draft[1].value.text, 'Two');
  assert.equal(fresh.timeline, null);
  assert.equal(fresh.book.revisions.size, 1);
  assert.equal(fresh.book.working, fresh.parent);
  await docs.keep({ description: '  Recorded <two>  ' });
  const mark = docs.parent;
  assert.equal(mark, fresh.parent, 'keeping the working revision preserves its ID');
  assert.equal(history.current().revision, mark);
  await type('Three');
  await docs.syncDraft(session);
  await type('Four');
  history.undo();
  await docs.edit(blocksAt(history), history);
  const recovered = await new Books(owner, store).open();
  assert.equal(recovered.draft[1].value.text, 'Three');
  assert.equal(recovered.timeline.data.entries[3].revision, mark);
  assert.equal(recovered.book.revisions.get(mark).description, 'Recorded <two>');
  recovered.timeline.redo();
  await recovered.edit(blocksAt(recovered.timeline), recovered.timeline);
  await recovered.syncDraft(session);
  assert.doesNotMatch(files.get(address).body, /earlier wording|Three|One|urn:muze:cobalt:device:/);
  await fresh.load(session, address);
  assert.equal(fresh.book.revisions.size, 2);
  assert.equal(fresh.book.current.parent, mark);
  assert.equal(fresh.book.revisions.get(mark).description, 'Recorded <two>');
  assert.equal(fresh.book.current.description, undefined);
  assert.equal(fresh.draft[1].value.text, 'Four');
  await fresh.keep();
  assert(!fresh.book.working);
  assert.equal(fresh.book.revisions.size, 2);
});

test('typing during a Pod write stays dirty until a later receipt', async () => {
  const { session, files } = pod();
  const docs = await new Books(owner, device()).open();
  await docs.newMember('https://writer.example/books/');
  const first = structuredClone(docs.draft);
  first[1].value.text = 'Sent';
  await docs.edit(first);
  const send = session.client.put;
  session.client.put = async (...args) => {
    const next = structuredClone(first);
    next[1].value.text = 'Typed during save';
    await docs.edit(next);
    return send(...args);
  };
  await docs.syncDraft(session);
  assert.equal(docs.dirty, true);
  assert.equal(docs.requested, false);
  assert.equal(docs.draft[1].value.text, 'Typed during save');
  assert.doesNotMatch(files.get(docs.url).body, /Typed during save/);
  session.client.put = send;
  await docs.syncDraft(session);
  assert.equal(docs.dirty, false);
  assert.match(files.get(docs.url).body, /Typed during save/);
});

test('an earlier receipt and reload respect local history navigation', async () => {
  const { blocksAt, workingHistory } = await import('../apps/notebook/src/history/working.mjs');
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  const timeline = workingHistory(docs.draft);
  for (const text of ['Local', 'Sent']) {
    const item = structuredClone(docs.draft[1]);
    item.value.text = text;
    timeline.record(item.id, item);
    await docs.edit(blocksAt(timeline), timeline);
  }
  const send = session.client.put;
  session.client.put = async (...args) => {
    timeline.reopen(2);
    await docs.edit(blocksAt(timeline), timeline, { historyMove: 'reopen' });
    return send(...args);
  };
  await docs.syncDraft(session);
  session.client.put = send;
  assert.match(files.get(docs.url).body, /Sent/);
  assert.doesNotMatch(files.get(docs.url).body, /Local/);
  const back = await new Books(owner, store).open();
  assert.equal(back.draft[1].value.text, 'Local');
  assert.equal(back.dirty, true);
  assert.equal(back.requested, false);
  for (const historyMove of ['undo', 'redo']) {
    back.timeline[historyMove]();
    await back.edit(blocksAt(back.timeline), back.timeline, { historyMove });
    assert.equal(back.requested, false);
  }
  await back.syncDraft(session);
  assert.match(files.get(docs.url).body, /Local/);
  assert(!back.dirty);
  back.timeline.undo();
  await back.edit(blocksAt(back.timeline), back.timeline, { historyMove: 'undo' });
  assert(!back.requested);
});

test('compact only local history and recover each branch without a Pod write', async () => {
  const { blocksAt, workingHistory } = await import('../apps/notebook/src/history/working.mjs');
  const { planCompaction } = await import('../apps/notebook/src/history/compact.mjs');
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  const timeline = workingHistory(docs.draft);
  async function type(index, text) {
    const item = structuredClone(blocksAt(timeline)[index]);
    item.value.text = text;
    timeline.record(item.id, item);
    await docs.edit(blocksAt(timeline), timeline);
  }
  await type(0, 'Notes');
  await type(1, 'Kept');
  await docs.keep();
  await type(0, 'A different heading');
  await type(1, 'Private fork');
  const fork = timeline.current().id;
  await type(1, 'First ending');
  timeline.undo();
  await type(1, 'Other ending');
  await docs.syncDraft(session);
  const remote = files.get(docs.url);
  assert.doesNotMatch(remote.body, /Private fork|First ending/);
  timeline.reopen(fork);
  await docs.edit(blocksAt(timeline), timeline, { historyMove: 'reopen' });
  const { keep, removed } = planCompaction(timeline);
  assert.equal(removed, 2);

  const original = docs.store;
  const before = await store(docs.id).load();
  docs.store = () => ({
    load: async () => before,
    save: async () => { throw new Error('device: full'); }
  });
  await assert.rejects(docs.compact(keep), /device: full/);
  assert.equal(docs.timeline, timeline);
  assert.equal(await store(docs.id).load(), before);
  docs.store = original;
  await store(docs.id).save(before + '\n# changed by another tab');
  await assert.rejects(docs.compact(keep), /local copy changed/);
  assert.match(await store(docs.id).load(), /changed by another tab/);
  await store(docs.id).save(before);
  await docs.compact(keep);
  const back = await new Books(owner, store).open();
  assert.equal(back.timeline.data.entries.length, 5);
  assert.equal(back.requested, false);
  assert.equal(back.draft[1].value.text, 'Private fork');
  assert.equal(back.title, 'A different heading');
  assert.equal(files.get(docs.url), remote);
  assert.equal(back.book.revisions.size, 2);
  back.timeline.redo();
  assert.equal(blocksAt(back.timeline)[1].value.text, 'Other ending');
  back.timeline.undo();
  back.timeline.undo();
  assert.equal(blocksAt(back.timeline)[1].value.text, 'Kept');
  assert.equal(blocksAt(back.timeline)[0].value.text, 'Notes');
  assert(back.book.revisions.has(back.timeline.current().revision));
  back.timeline.redo();
  await back.edit(blocksAt(back.timeline), back.timeline, { historyMove: 'redo' });
  await back.keep();
  await back.syncDraft(session);
  assert.match(files.get(docs.url).body, /Private fork/);
  assert.doesNotMatch(files.get(docs.url).body, /First ending|urn:muze:cobalt:device:/);
});

test('automatic sync has a deadline and requires the authorized owner', async () => {
  const { canSync, syncDelay } = await import('../apps/notebook/src/notebook/sync.mjs');
  assert.equal(syncDelay(5000, 5000), 3000);
  assert.equal(syncDelay(5000, 34000), 1000);
  assert.equal(syncDelay(5000, 35000), 0);
  const docs = { requested: true, owner, target: url };
  const host = { selectedWebId: owner, connection: { permitsPodRequests: true },
    session: { webId: owner } };
  assert(!canSync(host, docs));
  host.session.hasStoredAuthorization = true;
  assert(canSync(host, docs));
  assert(!canSync(host, { ...docs, target: '' }));
  assert(!canSync(host, { ...docs, owner: 'https://other.example/#me' }));
  assert(!canSync(host, { ...docs, blocked: 'conflict' }));
  host.session.disconnected = true;
  assert(!canSync(host, docs));
});

test('draft replacement preserves formatting, kept data and unrelated RDF', async () => {
  const { session, files } = pod();
  const books = await new Books(owner, device()).open();
  await books.newMember('https://writer.example/books/');
  const items = structuredClone(books.draft);
  items[1].value.text = 'Kept text';
  await books.edit(structuredClone(items));
  await books.keep();
  const mark = books.parent;
  items[1].value.text = 'Changed';
  items[1].value.annotations = [{ range: [0, 7], tag: '<strong>', order: 0 }];
  await books.edit(structuredClone(items));
  await books.syncDraft(session);
  const remote = files.get(books.url);
  remote.body += '\n<urn:another> <urn:tag> "additional" .';
  const reader = await new Books(owner, device()).open();
  await reader.load(session, books.url);
  assert.deepEqual(reader.draft, items);
  items[1].value.text = 'Another';
  await reader.edit(items);
  await reader.syncDraft(session);
  const source = files.get(reader.url).body;
  assert.match(source, /additional/);
  assert.doesNotMatch(source, /Changed/);
  await books.load(session, reader.url);
  assert.deepEqual(books.draft, items);
  assert.equal(books.book.revisions.get(mark).blocks[1].value.text, 'Kept text');
  const other = files.get(reader.url);
  other.body += '\n<' + books.parent + '> <urn:unfamiliar> "preserve" .';
  await books.load(session, reader.url);
  const changed = structuredClone(items);
  changed[1].value.text = 'Unknown';
  await books.edit(changed);
  await assert.rejects(books.syncDraft(session), /additional data/);
  assert.match(files.get(reader.url).body, /preserve/);
  assert.equal(books.dirty, true);
});

test('authorization failure leaves the unsent draft and its undo path recoverable', async () => {
  const { workingHistory, blocksAt } = await import('../apps/notebook/src/history/working.mjs');
  const store = device();
  const books = await new Books(owner, store).open();
  await books.newMember('https://writer.example/books/');
  const timeline = workingHistory(books.draft);
  const next = structuredClone(books.draft[1]);
  next.value.text = 'Unsent';
  timeline.record(next.id, next);
  await books.edit(blocksAt(timeline), timeline);
  const expired = { webId: owner, perform() { throw new Error('test: expired'); } };
  await assert.rejects(books.syncDraft(expired), /expired/);
  const back = await new Books(owner, store).open();
  assert.equal(back.draft[1].value.text, 'Unsent');
  assert(!back.requested && back.dirty);
  back.timeline.undo();
  assert.equal(blocksAt(back.timeline)[1].value.text, '');
  back.timeline.redo();
  const { session, files } = pod();
  await back.syncDraft(session);
  assert.match(files.get(back.url).body, /Unsent/);
});

async function divergentDrafts() {
  const { session, files } = pod();
  const store = device();
  const local = await new Books(owner, store).open();
  const other = await new Books(owner, device()).open();
  async function change(docs, text, part = 1) {
    const draft = structuredClone(docs.draft);
    draft[part].value.text = text;
    await docs.edit(draft);
  }
  await change(local, 'Two birds arrived');
  await local.syncDraft(session, url);
  await other.load(session, url);
  await change(local, 'Four birds arrived');
  await change(other, 'Two birds left');
  await other.syncDraft(session);
  return { session, files, store, local, other, change };
}

test('reconcile two working leaves once, with local Undo across reload', async () => {
  const { blocksAt } = await import('../apps/notebook/src/history/working.mjs');
  const { session, files, store, local, other } = await divergentDrafts();
  const result = await local.syncDraft(session);
  assert(result.merged);
  assert.match(files.get(url).body, /Four birds left/);
  assert.doesNotMatch(files.get(url).body, /mergedFrom|Four birds arrived/);
  const reopened = await new Books(owner, store).open();
  assert.equal(reopened.timeline.current().mergedFrom, other.parent);
  reopened.timeline.undo();
  assert.equal(blocksAt(reopened.timeline)[1].value.text, 'Four birds arrived');
  reopened.timeline.redo();
  assert.equal(blocksAt(reopened.timeline)[1].value.text, 'Four birds left');
});

test('overlap, changed metadata and an unverified validator stay separate', async () => {
  for (const reason of ['overlap', 'metadata', 'weak', 'identity', 'history']) {
    const { session, files, local, other, change } = await divergentDrafts();
    if (reason === 'overlap') {
      await change(other, 'Six birds arrived');
      await other.syncDraft(session);
    }
    if (reason === 'metadata') {
      files.get(url).body += '\n<urn:other> <urn:text> "Unrelated" .';
    }
    if (reason === 'weak') {
      files.get(url).headers.ETag = 'W/"weak"';
    }
    if (reason === 'identity') {
      files.get(url).body = files.get(url).body.replaceAll(other.book.id,
        'urn:uuid:' + crypto.randomUUID());
    }
    if (reason === 'history') {
      await other.keep();
      await other.syncDraft(session);
    }
    const before = files.get(url);
    await assert.rejects(local.syncDraft(session), { status: 412 });
    assert.equal(files.get(url), before, reason);
    assert.equal(local.draft[1].value.text, 'Four birds arrived');
    assert(local.dirty);
  }
});

test('a second writer wins the retry without a third write', async () => {
  const { session, files, store, local } = await divergentDrafts();
  const put = session.client.put;
  let writes = 0;
  session.client.put = async (...args) => {
    if (++writes === 2) {
      files.get(url).headers.ETag = '"raced"';
    }
    return put(...args);
  };
  await assert.rejects(local.syncDraft(session), { status: 412 });
  assert.equal(writes, 2);
  assert.match(files.get(url).body, /Two birds left/);
  const reopened = await new Books(owner, store).open();
  assert.equal(reopened.draft[1].value.text, 'Four birds left');
  assert(reopened.dirty);
});

test('saving elsewhere keeps both working copies and their baselines', async () => {
  const { session, files, local, store } = await divergentDrafts();
  const original = local.id;
  const before = files.get(url);
  const baseline = await local.baselineFor().load();
  await local.checkpoint(true);
  await assert.rejects(local.saveCopy(session, url), /already exists/);
  assert.equal(local.id, original);
  assert.equal(local.entries().length, 1);
  const copy = url + '.copy';
  await local.saveCopy(session, copy);
  assert.equal(files.get(url), before);
  const back = await new Books(owner, store).open();
  assert.equal(back.url, copy);
  assert.notEqual(back.id, original);
  assert.equal(await back.baselineFor().load(), files.get(copy).body);
  await back.select(original);
  assert.equal(back.url, url);
  assert.equal(back.draft[1].value.text, 'Four birds arrived');
  assert.equal(await back.baselineFor().load(), baseline);
});

test('remove an ending locally and retain the fork through reload and compact', async () => {
  const { blocksAt, workingHistory } = await import('../apps/notebook/src/history/working.mjs');
  const { planBranchRemoval, planCompaction } = await import('../apps/notebook/src/history/compact.mjs');
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  const timeline = workingHistory(docs.draft);
  async function type(text) {
    const item = structuredClone(blocksAt(timeline)[1]);
    item.value.text = text;
    timeline.record(item.id, item);
    await docs.edit(blocksAt(timeline), timeline);
  }
  await type('before fork');
  await type('shared wording');
  await type('private branch');
  await type('first ending');
  timeline.reopen(3);
  await type('other ending');
  await docs.syncDraft(session);
  const remote = files.get(docs.url);
  const plan = planBranchRemoval(timeline, 5);
  assert.equal(plan.removed, 2);
  assert.equal(planBranchRemoval(timeline, 6), undefined);
  await docs.compact(plan.keep);
  assert.doesNotMatch(await store(docs.id).load(), /private branch|first ending/);
  const back = await new Books(owner, store).open();
  assert.equal(back.timeline.data.entries.length, 4);
  assert.equal(back.draft[1].value.text, 'other ending');
  assert.equal(back.requested, false);
  assert(!back.dirty);
  const compact = planCompaction(back.timeline);
  assert.equal(compact.removed, 1);
  await back.compact(compact.keep);
  const final = await new Books(owner, store).open();
  final.timeline.undo();
  assert.equal(blocksAt(final.timeline)[1].value.text, 'shared wording');
  assert(final.timeline.current().localFork);
  assert.equal(files.get(docs.url), remote);
  assert.doesNotMatch(remote.body, /shared wording|urn:muze:cobalt:device:/);
});

test('descriptions belong to individual kept revisions', async () => {
  const { session } = pod();
  const store = device();
  const books = await new Books(owner, store).open();
  await books.newMember('https://writer.example/books/');
  const note = 'Count "A" & <B>\nChecked twice';
  await books.keep({ description: note });
  const first = books.parent;
  await books.keep({ description: '   ' });
  await books.keep({ description: note });
  assert.equal(books.book.revisions.size, 1);
  await books.keep({ description: 'Corrected count' });
  assert.notEqual(books.parent, first);
  await books.syncDraft(session);
  const reader = await new Books(owner, device()).open();
  await reader.load(session, books.url);
  assert.equal(reader.book.revisions.get(first).description, note);
  assert.equal(reader.book.current.description, 'Corrected count');
  await reader.borrow(first);
  assert.equal(reader.book.current.description, undefined);
  assert(!reader.source.includes('Checked twice'));
});

test('two tabs can edit the source and borrowed notebook independently', async () => {
  const store = device();
  const original = await new Books(owner, store).open();
  await original.edit('First');
  await original.keep();
  const first = original.parent;
  await original.edit('Second');
  await original.keep();
  const copy = await new Books(owner, store).open({ start: false });
  await original.borrow(first, copy);
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.book.source.at, first);
  assert.equal(copy.draft, 'First');
  assert.equal(original.draft, 'Second');
  assert.equal(original.book.revisions.size, 2);
  assert.equal(copy.book.revisions.size, 1);
  await Promise.all([original.edit('Mine'), copy.edit('Borrowed')]);
  const fresh = await new Books(owner, store).open({ start: false });
  assert.equal(fresh.entries().length, 2);
  assert.equal((await fresh.read(original.id)).draft, 'Mine');
  assert.equal((await fresh.read(copy.id)).draft, 'Borrowed');
});

test('a borrowed mixed notebook carries its chain through recovery and a fresh Pod read', async () => {
  const store = device();
  const { files, session } = pod();
  const books = await new Books(owner, store).open();
  await books.newMember('https://writer.example/books/');
  const draft = structuredClone(books.draft);
  draft[1].value.text = 'Starting practice';
  await books.edit(draft);
  await books.keep();
  const first = books.book;
  await books.borrow(first.current.id);
  const adapted = structuredClone(books.draft);
  adapted[1].value.text = 'Adaptation';
  await books.edit(adapted);
  await books.keep();
  const second = books.book;
  await books.borrow(second.current.id);
  const chain = [second, first].map(book => ({
    target: book.id, at: book.current.id, author: owner
  }));
  const back = await new Books(owner, store).open();
  assert.deepEqual(back.book.provenance, chain);
  assert.equal(back.book.revisions.size, 1);
  assert.equal(files.size, 0);
  await back.syncDraft(session, url);
  assert.doesNotMatch(files.get(url).body, /Starting practice|urn:muze:cobalt:device:/);
  const reader = await new Books(owner, device()).open({ start: false });
  await reader.load(session, url);
  assert.deepEqual(reader.book.provenance, chain);
  assert.equal(reader.entries().length, 1);
  assert.equal(reader.draft[1].value.text, 'Adaptation');
});

test('Keep and Borrow inherit citations only from the reopened path', async () => {
  const { blocksAt, workingHistory } =
    await import('../apps/notebook/src/history/working.mjs');
  const store = device();
  const { session } = pod();
  const docs = await new Books(owner, store).open();
  await docs.edit('Only B cites this');
  await docs.keep();
  const cited = docs.id;
  await docs.newMember('https://writer.example/books/');
  const timeline = workingHistory(docs.draft);
  async function type(text) {
    const item = structuredClone(docs.draft[1]);
    item.value.text = text;
    timeline.record(item.id, item);
    await docs.edit(blocksAt(timeline), timeline);
  }
  await type('A');
  await docs.keep();
  const first = docs.parent;
  const opening = timeline.current().id;
  await type('B');
  await docs.link(cited, true);
  const second = docs.parent;
  const citation = docs.book.current.links[0];
  timeline.reopen(opening);
  await docs.edit(blocksAt(timeline), timeline, { historyMove: 'reopen' });
  assert.equal(docs.keptForSync, second);
  await type('C');
  await docs.keep();
  const third = docs.parent;
  await docs.syncDraft(session);

  const reader = await new Books(owner, device()).open();
  await reader.load(session, docs.url);
  assert.equal(reader.book.revisions.get(second).parent, first);
  assert.deepEqual(reader.book.revisions.get(second).links, [citation]);
  assert.equal(reader.book.current.id, third);
  assert.equal(reader.book.current.parent, first);
  assert.deepEqual(reader.book.current.links, []);
  await reader.borrow(third);
  assert.equal(reader.book.source.at, third);
  assert.deepEqual(reader.book.current.links, []);
});

test('a private fork syncs under its kept ancestor after reload', async () => {
  const { blocksAt, workingHistory } =
    await import('../apps/notebook/src/history/working.mjs');
  const store = device();
  const { files, session } = pod();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  docs.timeline = workingHistory(docs.draft);
  async function type(writer, text) {
    const item = structuredClone(writer.draft[1]);
    item.value.text = text;
    writer.timeline.record(item.id, item);
    await writer.edit(blocksAt(writer.timeline), writer.timeline);
  }
  await type(docs, 'Shared');
  await docs.keep();
  const first = docs.parent;
  await type(docs, 'Private wording');
  await type(docs, 'Other ending');
  await docs.keep();
  const other = docs.parent;
  await type(docs, 'Same body');
  await docs.syncDraft(session);
  const temporary = docs.parent;
  for (const historyMove of ['undo', 'undo', 'redo', 'undo']) {
    docs.timeline[historyMove]();
    await docs.edit(blocksAt(docs.timeline), docs.timeline, { historyMove });
  }
  const back = await new Books(owner, store).open();
  await type(back, 'Same body');
  await back.syncDraft(session);
  const reader = await new Books(owner, device()).open();
  await reader.load(session, back.url);
  assert.equal(reader.book.current.parent, first);
  assert.equal(reader.book.revisions.get(other).parent, first);
  assert(!reader.book.revisions.has(temporary));
  assert.doesNotMatch(files.get(back.url).body, /Private wording/);
  const working = reader.book.current.id;
  await back.keep();
  assert.equal(back.book.current.id, working);
  assert.equal(back.book.current.parent, first);
});

import { block } from '../apps/notebook/src/blocks/blocks.mjs';
import { valueTag, resultTag, resultMarker } from '../apps/notebook/src/calculation/values.mjs';
import { validateProse, readRetained, writeRetained } from '../apps/notebook/src/calculation/storage.mjs';
import { retainMissing, forget } from '../apps/notebook/src/calculation/catalogue.mjs';
import { planFor } from '../apps/notebook/src/calculation/plan.mjs';
import { calculationSession } from '../apps/notebook/src/calculation/session.mjs';
import { recorded, recordResults, resolveValue, sourceCopy }
  from '../apps/notebook/src/calculation/records.mjs';

function forecast() {
  const title = block('title', 'Forecast');
  const prose = block('prose', 'Expect 10 hours at 100.');
  const monthly = block('calculation');
  monthly.value.name = 'monthly';
  monthly.value.text = 'return read("hours") * read("rate")';
  prose.value.annotations.push(
    { range: [7, 9], tag: valueTag(crypto.randomUUID(), 'hours'), order: 0 },
    { range: [8, 15], tag: '<strong>', order: 1 },
    { range: [19, 22], tag: valueTag(crypto.randomUUID(), 'rate'), order: 2 }
  );
  return [title, prose, monthly];
}

test('a late or failed local lookup cannot keep or replace a new figure', async t => {
  const store = device();
  const documents = { owner, id: 'local', store };
  const items = forecast();
  const id = items[2].id;
  const data = { solidCobaltBody: [], solidCobaltValues: [] };
  const runtime = { documents, items, host: { selectedWebId: owner } };
  await execution(runtime.documents).save(false);
  const session = calculationSession({ runtime, data });
  const result = () => data.solidCobaltInline['r' + id.slice(9)]['data-result'];
  await recordResults(store, documents.id, planFor(items), [{ id, number: 1000 }]);
  await session.refresh();
  assert.equal(result(), '1000');

  t.mock.timers.enable({ apis: ['setTimeout'] });
  const lookup = Promise.withResolvers();
  documents.store = () => ({ load: () => lookup.promise });
  items[1].value.text = 'Expect 11 hours at 100.';
  const slow = session.refresh();
  assert.equal(result(), '1000');
  t.mock.timers.tick(150);
  assert.equal(result(), '…');

  documents.store = store;
  items[1].value.text = 'Expect 10 hours at 100.';
  await session.refresh();
  lookup.resolve('');
  await slow;
  t.mock.timers.tick(150);
  assert.equal(result(), '1000');

  documents.store = () => ({ load() { throw new Error('Offline'); } });
  items[1].value.text = 'Expect 12 hours at 100.';
  await session.refresh();
  assert.equal(result(), '[monthly]');
  session.close();
});

test('two markers round-trip, including formatting, working saves and hidden definitions', async () => {
  const store = device();
  const writer = await new Books(owner, store).open();
  const { session, files } = pod();
  const items = forecast();
  await writer.edit(items);
  await writer.keep();
  assert.match(writer.source, /Expect \uFFFC hours at \uFFFC\./);
  assert.deepEqual(writer.book.current.blocks, items);
  await writer.save(session, url, true);
  const hidden = [items[0], block('prose', 'Another paragraph')];
  retainMissing(items, hidden);
  await writer.edit(hidden);
  await writer.syncDraft(session);
  const back = await new Books(owner, store).open();
  assert.deepEqual(back.draft, hidden);
  assert.deepEqual(planFor(back.draft), planFor(items));
  const next = forget(hidden, items[2].id);
  await back.edit(next);
  await back.syncDraft(session);
  const fresh = await new Books(owner, device()).open();
  await fresh.load(session, url);
  assert.deepEqual(fresh.draft, next);
  assert.doesNotMatch(files.get(url).body, /urn:muze:cobalt:device:/);
  const bad = writer.source.replace('Expect \uFFFC', 'Expect X');
  await assert.rejects(writer.start(bad), /Invalid named value/);
});

test('local source identity, live edits, pinned revisions and private receipts', async () => {
  const store = device();
  const source = await new Books(owner, store).open();
  const items = forecast();
  await source.edit(items);
  await source.keep();
  const link = { name: 'hours', alias: 'last', target: source.book.id,
    at: '', location: '' };
  const consumer = new Books(owner, store);
  await consumer.open();
  await consumer.start();
  const read = request => resolveValue(consumer, request, source.id);
  assert.equal((await read(link)).number, 10);
  const pinned = { ...link, at: source.parent };
  const updated = structuredClone(items);
  updated[1].value.text = 'Expect 12 hours at 100.';
  await source.edit(updated);
  assert.equal((await read(link)).number, 12);
  assert.equal((await read(pinned)).number, 10);
  await assert.rejects(read({ ...pinned, at: 'urn:uuid:' + crypto.randomUUID() }),
    /revision unavailable/);
  const request = { ...pinned, name: 'monthly' };
  await assert.rejects(read(request), /run the source/);
  const plan = planFor(items);
  await recordResults(store, source.id, plan, [{ id: items[2].id, number: 1000 }]);
  assert.equal((await read(request)).number, 1000);
  assert.equal((await recorded(store, source.id, planFor(updated))).size, 0);
  const other = forecast();
  other[2].value.link = request;
  other[2].value.text = 'return read("monthly", "last")';
  const imported = planFor(other);
  imported.external = new Map([[other[2].id, 618327]]);
  await recordResults(store, consumer.id, imported, [{ id: other[2].id, number: 618327 }]);
  assert.equal((await recorded(store, consumer.id, imported)).size, 0);
  await consumer.edit(other);
  await consumer.keep();
  assert.doesNotMatch(consumer.source + consumer.savedRecovery, /618327/);
  const borrower = new Books(owner, store);
  await borrower.open();
  await consumer.borrow(consumer.parent, borrower);
  assert.deepEqual(borrower.draft, other);
  assert.doesNotMatch(borrower.source, /618327/);
  const entry = source.entries().find(row => row.id === source.id);
  assert.throws(() => sourceCopy([{ ...entry, url, notebook: 'changed' }],
    { ...link, location: url }), /identity/);
  await borrower.start(source.source);
  await assert.rejects(read(link), /Several copies/);
});

import * as fragmentEdit from '@muze-labs/cobalt-rich-text-note';
import { definitions, insertValue } from '../apps/notebook/src/calculation/catalogue.mjs';

test('inline results and repeated numbers survive draft replacement without output data', async () => {
  const writer = await new Books(owner, device()).open();
  const { session, files } = pod();
  const initial = forecast();
  const [hours, , rule] = definitions(initial);
  function append(items, entry) {
    const item = items[1];
    const end = item.value.text.length;
    return insertValue(items, { item, start: end, end }, entry, fragmentEdit).next;
  }
  const both = append(append(initial, hours), rule);
  await writer.edit(both);
  await writer.keep();
  assert.deepEqual(writer.book.current.blocks, both);
  assert.match(writer.source, /Expect \uFFFC hours at \uFFFC\.\uFFFC\uFFFC/);
  assert.doesNotMatch(writer.source, /data-simply|data-solid-cobalt/);
  await writer.save(session, url, true);
  const repeated = append(both, rule);
  await writer.edit(repeated);
  await writer.syncDraft(session);
  const hidden = repeated.slice(0, 2);
  retainMissing(repeated, hidden);
  await writer.edit(hidden);
  await writer.syncDraft(session);
  const fresh = await new Books(owner, device()).open();
  await fresh.load(session, url);
  assert.deepEqual(fresh.draft, hidden);
  assert.deepEqual(planFor(fresh.draft), planFor(initial));
  assert.doesNotMatch(files.get(url).body, /data-simply|data-solid-cobalt/);
});

import { decision, execution } from '../apps/notebook/src/calculation/decisions.mjs';
import { codeEdit, permissions } from '../apps/notebook/src/calculation/permissions.mjs';
import { comparisonFigures, resolveMember as memberValue, sourceVersion }
  from '../apps/notebook/src/calculation/records.mjs';

async function resolveMember(docs, link, copy) {
  const version = await sourceVersion(docs, link, copy);
  return memberValue(docs, link, version);
}

test('function review follows identity, keeps approved code and never exports a grant', async () => {
  const store = device();
  const provider = await new Books(owner, store).open();
  const items = forecast();
  const fn = items[2];
  fn.value = { name: 'bar', isFunction: true, link: null,
    text: 'function(n) { return n * $.rate }' };
  await provider.edit(items);
  await provider.keep();
  const { session, files } = pod();
  const consumer = await new Books(owner, store).open();
  await consumer.start();
  const id = 'urn:uuid:' + crypto.randomUUID();
  const link = { name: 'foo.bar', alias: 'foo', input: 'bar', role: 'function',
    target: provider.book.id, member: fn.id, at: '', location: '' };
  const draft = forecast();
  draft[0].retained = [
    { id, kind: 'import', value: link },
    { id: 'urn:uuid:' + crypto.randomUUID(), kind: 'reference',
      value: { name: 'bar', origin: id } }
  ];
  const plan = planFor(draft);
  const comparison = await comparisonFigures(consumer, draft);
  assert.match(comparison, /foo\.bar · function/);
  assert.match(comparison, /bar → foo\.bar/);
  assert.doesNotMatch(comparison, /return n/);
  assert.match(await comparisonFigures(provider, items), /bar · Function/);
  const review = permissions(consumer);
  const approved = await resolveMember(consumer, link, provider.id);
  assert.equal(approved.text, fn.value.text);
  const storeDecision = decision(consumer, link);
  const initial = await review.inspect(link, await storeDecision.read(), provider.id);
  await storeDecision.save({ ...initial, scope: 'own' });
  assert.equal(await execution(consumer).mode(), 'auto');
  await execution(consumer).save(true);
  assert.equal(await execution(consumer).mode(), 'run');
  assert.equal(await execution(provider).mode(), 'auto');
  await execution(consumer).save(false);
  assert.equal(await execution(consumer).mode(), 'stop');
  const pin = { ...link, at: provider.parent };
  const pinned = { ...initial, active: true, link: pin };
  await decision(consumer, pin).save({ ...initial, scope: 'own' });
  pinned.previous = await decision(consumer, pin).read();
  await assert.rejects(review.followEdits(pinned, () => true), /Review/);
  const changed = structuredClone(items);
  changed[2].value.text = 'function(n = 2) { return n * $.rate }';
  await provider.edit(changed);
  await review.load(plan, () => true);
  assert.equal(review.status.get(id).update, true);
  assert.equal(plan.approved.get(id).allowCaller, false);
  assert.equal(plan.approved.get(id).text, approved.text);
  assert.equal((await resolveMember(consumer, pin, provider.id)).text, approved.text);
  const next = await resolveMember(consumer, link, provider.id);
  assert.equal(next.text, changed[2].value.text);
  const update = await review.inspect(link, await storeDecision.read());
  await storeDecision.save({ ...update, scope: 'caller' });
  await review.load(plan, () => true);
  assert.equal(plan.approved.get(id).text, next.text);
  await recordResults(store, consumer.id, plan, [{ id: draft[2].id, number: 98145 }]);
  assert.equal((await recorded(store, consumer.id, plan)).size, 0);
  await consumer.edit(draft);
  await consumer.keep();
  await consumer.save(session, url, true);
  const revised = structuredClone(draft);
  revised[1].value.text = 'Expect 15 hours at 100.';
  await consumer.edit(revised);
  await consumer.syncDraft(session);
  await consumer.edit(draft);
  await consumer.syncDraft(session);
  const opened = await new Books(owner, device()).open();
  await opened.load(session, url);
  assert.deepEqual(opened.draft, draft);
  assert.doesNotMatch(files.get(url).body + consumer.savedRecovery,
    /return n|98145|Calls allowed|Update available/);
  await permissions(opened).load(plan, () => true);
  assert.equal(plan.approved.size, 0);
  await permissions(consumer).load(plan, () => true);
  assert.equal(plan.approved.get(id).allowCaller, true);
  assert.equal(plan.approved.get(id).text, next.text);
  await storeDecision.save({ scope: 'off' });
  await permissions(consumer).load(plan, () => true);
  assert.equal(plan.approved.size, 0);
  changed[2].id = 'urn:uuid:' + crypto.randomUUID();
  await provider.edit(changed);
  await assert.rejects(resolveMember(consumer, link, provider.id), /changed/);
});

import { calculation } from '../apps/notebook/src/calculation/storage.mjs';

test('split function drafts reopen as full expressions, even with no parameters', () => {
  for (const params of ['a, b', '']) {
    const node = named('urn:example:rule');
    const graph = new StateGraph(`
      @prefix cn: <urn:muze:cobalt:trial:> .
      <urn:example:rule> cn:parameters "${params}" ; cn:resultName "bar" ;
        <http://www.w3.org/1999/02/22-rdf-syntax-ns#value> "return $.rate" .
    `);
    const value = calculation.read(graph, node);
    assert.deepEqual(value, { name: 'bar', isFunction: true, link: null,
      text: 'function(' + params + ') {\nreturn $.rate\n}' });
    const output = new StateGraph();
    calculation.write(output, node, value);
    assert.doesNotMatch(output.write(), /parameters/);
    assert.deepEqual(calculation.read(new StateGraph(output.write()), node), value);
  }
});

test('unfinished function edits survive draft replacement and fresh load', async () => {
  const { session } = pod();
  const writer = await new Books(owner, device()).open();
  const draft = forecast();
  const fn = draft[2].value;
  fn.isFunction = true;
  fn.text = 'function(x, ...extra) { return x }';
  await writer.edit(draft);
  await writer.keep();
  await writer.save(session, url, true);
  for (const text of ['function(x,', 'function(x, y = 2) {\n  return x + y\n}']) {
    fn.text = text;
    await writer.edit(structuredClone(draft));
    await writer.syncDraft(session);
    const reader = await new Books(owner, device()).open();
    await reader.load(session, url);
    assert.deepEqual(reader.draft[2].value, fn);
  }
});

test('recorded text survives reload, stays local, and can supply a linked figure', async () => {
  const store = device();
  const provider = await new Books(owner, store).open();
  const items = forecast();
  const { id } = items[2];
  items[2].value.text = 'return [$.hours, $.rate]';
  await provider.edit(items);
  await provider.keep();
  const consumer = await new Books(owner, store).open();
  await consumer.start();
  const link = { name: 'foo.monthly', alias: 'foo', input: 'monthly', role: 'calculation',
    target: provider.book.id, member: id, at: '', location: '' };
  const plan = planFor(items);
  const data = { solidCobaltBody: [], solidCobaltValues: [] };
  const runtime = { documents: provider, items, host: { selectedWebId: owner } };
  await execution(runtime.documents).save(false);
  const session = calculationSession({ runtime, data });
  for (const text of ['10,100', '<b>literal</b> & "quotes"', '', 'Off', 'false']) {
    await recordResults(store, provider.id, plan, [{ id, text }]);
    assert.equal((await recorded(store, provider.id, plan)).get(id), text);
    await session.refresh();
    assert.equal(data.solidCobaltInline['r' + id.slice(9)]['data-result'], text);
    assert.equal((await resolveMember(consumer, link, provider.id)).text, text);
  }
  assert.match(await comparisonFigures(provider, items), /Recorded false/);
  plan.approved = new Map([['secret', { text: 'private' }]]);
  await recordResults(store, provider.id, plan, [{ id, text: 'private' }]);
  assert.equal((await recorded(store, provider.id, plan)).get(id), 'false');
  assert.doesNotMatch(provider.savedRecovery, /<b>literal|private/);
  session.close();
});

test('one review covers all functions, aliases and calculated values for a provider', async () => {
  const store = device();
  const provider = await new Books(owner, store).open();
  const items = forecast();
  const calc = items[2];
  const fn = block('calculation');
  fn.value = { name: 'bar', text: 'function() { return $.rate }',
    isFunction: true, link: null };
  items.push(fn);
  await provider.edit(items);
  await provider.keep();
  const consumer = await new Books(owner, store).open();
  await consumer.start();
  function link(alias, entry, role) {
    return { kind: 'import', id: 'urn:uuid:' + crypto.randomUUID(),
      target: provider.book.id, location: '', at: '', member: entry.id,
      alias, input: entry.value.name, name: alias + '.' + entry.value.name, role };
  }
  const first = link('a', fn, 'function');
  const second = link('b', fn, 'function');
  const amount = link('a', calc, 'calculation');
  const plan = { members: [first, second, amount] };
  const access = permissions(consumer);
  const preference = decision(consumer, first);
  const inspect = async () => access.inspect(first, await preference.read(), provider.id);
  const load = () => access.load(plan, () => true);
  await preference.save({ scope: 'off' });
  await load();
  assert.equal(plan.approved.size, 0);
  const initial = await inspect();
  assert.equal(initial.code.size, 2);
  assert.equal(initial.code.get(fn.id).role, 'function');
  assert.equal(initial.code.get(calc.id).role, 'calculation');
  await preference.save({ ...initial, scope: 'own' });
  const changed = structuredClone(items);
  changed[1].value.text = 'Expect 15 hours at 100.';
  await provider.edit(changed);
  await recordResults(store, provider.id, planFor(changed), [{ id: calc.id, number: 1500 }]);
  await load();
  assert.equal(access.status.get(first.id).update, false);
  assert.equal(plan.approved.get(amount.id).number, 1500);
  changed[2].value.text = 'return 3000';
  changed[3].value.text = 'function() { return 12 }';
  await provider.edit(changed);
  await recordResults(store, provider.id, planFor(changed), [{ id: calc.id, number: 3000 }]);
  await load();
  assert.equal(access.status.get(first.id).update, true);
  assert.equal(plan.approved.get(second.id).text, fn.value.text);
  assert.equal(plan.approved.has(amount.id), false);

  const shown = { ...await inspect(), link: first };
  await assert.rejects(access.followEdits(shown, () => false), /Review/);
  await access.followEdits(shown, () => true);
  await load();
  assert.equal(plan.approved.get(second.id).text, changed[3].value.text);
  assert.equal(plan.approved.get(second.id).allowCaller, false);
  assert.equal(plan.approved.get(amount.id).number, 3000);
  assert.equal((await preference.read()).code.get(fn.id).text, fn.value.text);
  const local = structuredClone(changed);
  local[3].value.text = 'function() { return 13 }';
  await provider.edit(local);
  const edit = await codeEdit(provider.id, changed, local);
  assert.doesNotMatch(JSON.stringify(edit), /return/);
  access.advance(edit);
  await load();
  assert.equal(plan.approved.get(second.id).text, local[3].value.text);
  assert.equal(access.status.get(second.id).live, true);
  const independent = permissions(consumer);
  await independent.load(plan, () => true);
  assert.equal(plan.approved.get(second.id).text, fn.value.text);
  await assert.rejects(access.followEdits(shown, () => true), /Review/);
  // A shelf write without the matching editor notification needs review.
  await provider.edit(changed);
  await load();
  assert.equal(plan.approved.get(second.id).text, fn.value.text);
  assert.equal(access.status.get(second.id).update, true);
  assert.equal(plan.approved.has(amount.id), false);
  await preference.save({ ...await inspect(), scope: 'own' });
  await load();
  assert.equal(access.status.get(first.id).update, false);
  assert.equal(plan.approved.get(first.id).text, changed[3].value.text);
  assert.equal(plan.approved.get(second.id).text, changed[3].value.text);
  assert.equal(plan.approved.get(amount.id).number, 3000);
  const other = { ...first, id: 'other', target: 'urn:uuid:' + crypto.randomUUID() };
  plan.members.push(other);
  await load();
  assert.equal(plan.approved.size, 0);
  assert.match(access.status.get(first.id).error, /different name/);
});

test('one decision enables the report and two sources or changes none', async () => {
  const store = device();
  const report = await new Books(owner, store).open();
  await report.start();
  const items = forecast();
  items[0].retained = [];
  const sources = [];
  for (const alias of ['first', 'second']) {
    const book = await new Books(owner, store).open();
    await book.start();
    const draft = forecast();
    const fn = block('calculation');
    fn.value = { name: 'bar', text: 'function() { return 1 }',
      isFunction: true, link: null };
    draft.push(fn);
    await book.edit(draft);
    await book.keep();
    const link = { name: alias + '.bar', alias, target: book.book.id,
      member: fn.id, input: 'bar', role: 'function', location: '', at: '' };
    items[0].retained.push({
      id: 'urn:uuid:' + crypto.randomUUID(), kind: 'import', value: link
    });
    sources.push({ book, draft, fn, link });
  }
  const access = permissions(report);
  const review = () => access.reviewAll(items);
  const allow = snapshot => access.approveAll(snapshot, items, () => true);
  const first = decision(report, sources[0].link);
  const second = decision(report, sources[1].link);
  const shown = await review();
  assert.equal(shown.local.size, 1);
  assert.deepEqual(shown.sources.map(entry => entry.code.size), [2, 2]);
  sources[1].fn.value.text = 'function() { return 2 }';
  await sources[1].book.edit(sources[1].draft);
  await assert.rejects(allow(shown), /changed/);
  const updated = await review();
  items[2].value.text = 'return 99';
  await assert.rejects(allow(updated), /changed/);
  const current = await review();
  const initial = items[0].retained[1].value.target;
  items[0].retained[1].value.target = 'urn:uuid:' + crypto.randomUUID();
  await assert.rejects(allow(await review()), /changed/);
  items[0].retained[1].value.target = initial;
  report.store = key => ({
    load: () => store(key).load(),
    async save() {
      throw new Error('test: quota');
    }
  });
  try {
    await assert.rejects(allow(current), /quota/);
  }
  finally {
    report.store = store;
  }
  assert.equal(await execution(report).mode(), 'auto');
  assert.equal((await first.read()).scope, undefined);
  assert.equal((await second.read()).scope, undefined);
  await allow(current);
  assert.equal(await execution(report).mode(), 'run');
  assert.equal((await first.read()).scope, 'own');
  assert.equal((await second.read()).scope, 'own');
  for (const { book } of sources) {
    assert.equal(await execution(book).mode(), 'auto');
  }
  await first.save({ ...await first.read(), scope: 'caller' });
  await allow(await review());
  const plan = planFor(items);
  await access.load(plan, () => true);
  const [a, b] = plan.members;
  assert.equal(plan.approved.get(a.id).allowCaller, true);
  assert.equal(plan.approved.get(b.id).allowCaller, false);
  assert.equal(plan.approved.get(b.id).text, 'function() { return 2 }');

  // Follow one source, then accept the other's update. Only the second
  // source should get a new permanent approval.
  const source = sources[0];
  const before = structuredClone(source.draft);
  await access.followEdits((await review()).sources[0], () => true);
  source.fn.value.text = 'function() { return 3 }';
  await source.book.edit(source.draft);
  access.advance(await codeEdit(source.book.id, before, source.draft));
  sources[1].fn.value.text = 'function() { return 4 }';
  await sources[1].book.edit(sources[1].draft);
  await access.load(plan, () => true);
  assert.equal(plan.approved.get(a.id).text, source.fn.value.text);
  assert.equal(plan.approved.get(b.id).text, 'function() { return 2 }');
  await allow(await review());
  assert.equal((await first.read()).code.get(source.fn.id).text, 'function() { return 1 }');
  assert.equal((await second.read()).code.get(sources[1].fn.id).text, sources[1].fn.value.text);
  const other = sources[1];
  const approval = await second.read();
  await other.book.edit(other.draft.slice(0, -1));
  const missing = await review();
  const removed = missing.sources[1];
  assert.match(removed.error, /selected name or definition changed/);
  assert.equal(removed.update, true);
  assert(!removed.active);
  assert.equal(removed.previous.code.get(other.fn.id).text, other.fn.value.text);
  assert(!removed.code.has(other.fn.id));
  await assert.rejects(allow(missing), /changed/);
  await assert.rejects(access.followEdits(removed, () => true), /Review/);
  assert.deepEqual(await second.read(), approval);

  await first.save({ scope: 'off' });
  await access.load(plan, () => true);
  assert(!plan.approved.has(a.id));
  await assert.rejects(access.followEdits((await review()).sources[0], () => true), /Review/);
});

test('pasting an earlier result preserves the reference without accepting a foreign command', () => {
  const id = crypto.randomUUID();
  const occurrence = crypto.randomUUID();
  const tag = '<span data-solid-cobalt-result="' + id + '" data-solid-cobalt-instance="' +
    occurrence + '" role="img" data-simply-field="solidCobaltInline.r' + id +
    '" data-simply-transform="attributes" ' +
    'data-simply-attributes="data-result aria-label title data-caret-before">';
  const paste = tag => validateProse({
    text: resultMarker, annotations: [{ range: [0, 1], order: 0, tag }]
  });
  const canonical = resultTag(id, occurrence);
  assert.equal(paste(tag).annotations[0].tag, canonical);
  const former = tag.replace('">', ' role tabindex data-simply-command">');
  assert.equal(paste(former).annotations[0].tag, canonical);
  assert.throws(() => paste(tag.replace('>', ' data-simply-command="solidCobaltAllowAll">')));
});

import { pastePassages } from '../apps/notebook/src/calculation/clipboard.mjs';
import { validateFragment } from '@muze-labs/solid-app-data/cobalt-fragment.mjs';

test('live paste only reconnects existing results at distinct marker positions', () => {
  const id = crypto.randomUUID();
  const entry = { id: 'urn:uuid:' + id, kind: 'calculation' };
  const passage = {
    text: 'a' + resultMarker,
    annotations: [{ tag: '<em>', range: [0, 2], order: 4 }],
    results: [{ offset: 1, id }]
  };
  const paste = (change, entries = [entry]) => pastePassages(
    [{ ...passage, ...change }], entries, { validateFragment, fragmentEdit });
  const first = paste()[0].data;
  assert.deepEqual(first.annotations[0], passage.annotations[0]);
  assert.notEqual(first.annotations[1].tag, paste()[0].data.annotations[1].tag);
  assert.equal(paste({}, []), undefined);
  assert.equal(paste({}, [{ ...entry, kind: 'number' }]), undefined);
  assert.throws(() => paste({ results: [{ offset: 0, id }] }), /position/);
  assert.throws(() => paste({ results: passage.results.concat(passage.results) }), /position/);
  assert.throws(() => paste({ annotations: [
    { range: [0, 1], tag: '<span data-simply-command="solidCobaltAllowAll">', order: 1 }
  ] }), /Unsupported formatting/);
});

test('standalone text and booleans survive Turtle, fresh load and approved reads', async () => {
  const store = device();
  const provider = await new Books(owner, store).open();
  const retained = [
    { kind: 'text', value: { name: 'ticket', text: '0012' } },
    { kind: 'text', value: { name: 'notes', text: 'a\n<b> & "quotes" ' } },
    { kind: 'text', value: { name: 'empty', text: '' } },
    { kind: 'boolean', value: { name: 'paid', text: 'false' } },
    { kind: 'boolean', value: { name: 'sent', text: 'true' } }
  ].map(item => ({ ...item, id: 'urn:uuid:' + crypto.randomUUID() }));
  const items = [block('title', 'Tickets'), block('prose')];
  items[0].retained = retained;
  await provider.edit(items);
  await provider.keep();
  const { session, files } = pod();
  await provider.save(session, url, true);
  const graph = new StateGraph(files.get(url).body);
  const flags = graph.quads.filter(({ object }) =>
    object.datatype?.id === 'http://www.w3.org/2001/XMLSchema#boolean');
  assert.deepEqual(new Set(flags.map(row => row.object.value)), new Set(['true', 'false']));
  const reader = await new Books(owner, device()).open();
  await reader.load(session, url);
  assert.deepEqual(reader.draft[0].retained, retained);

  const consumer = await new Books(owner, store).open();
  await consumer.start();
  const draft = [block('title', 'Report'), block('prose')];
  draft[0].retained = retained.map(({ id, kind, value }) => ({
    id: 'urn:uuid:' + crypto.randomUUID(), kind: 'import',
    value: { name: 'source.' + value.name, input: value.name, role: kind,
      alias: 'source', member: id, target: provider.book.id, location: '', at: '' }
  }));
  await consumer.edit(draft);
  await consumer.keep();
  const plan = planFor(draft);
  const access = permissions(consumer);
  await access.load(plan, () => true);
  assert.equal(plan.approved.size, 0);
  const [link] = plan.members;
  const saved = decision(consumer, link);
  const review = await access.inspect(link, await saved.read(), provider.id);
  await saved.save({ ...review, scope: 'own' });
  await access.load(plan, () => true);
  assert.equal(plan.approved.size, retained.length);
  for (const member of plan.members) {
    const source = retained.find(item => item.id === member.member);
    const raw = source.value.text;
    const expected = source.kind === 'boolean' ? raw === 'true' : raw;
    assert.equal(plan.approved.get(member.id)[member.role], expected);
  }
  assert.equal(await execution(provider).mode(), 'auto');
});

test('boolean declarations accept both RDF spellings and reject ambiguous input', () => {
  const title = named('urn:book:title');
  const id = 'urn:uuid:' + crypto.randomUUID();
  const entry = { id, kind: 'boolean', value: { name: 'paid', text: 'true' } };
  const graph = new StateGraph();
  writeRetained(graph, title, [entry]);
  const term = graph.quads.find(({ object }) =>
    object.datatype?.id === 'http://www.w3.org/2001/XMLSchema#boolean').object;
  for (const [raw, text] of [['1', 'true'], ['0', 'false']]) {
    term.value = raw;
    assert.equal(readRetained(graph, title)[0].value.text, text);
  }
  term.value = 'yes';
  assert.throws(() => readRetained(graph, title), /Invalid named value/);
  term.value = 'false';
  term.datatype = named('http://www.w3.org/2001/XMLSchema#string');
  assert.throws(() => readRetained(graph, title), /Expected one boolean/);
});

test('page styles survive replacing a working leaf, borrowing and offline recovery', async () => {
  const { session, files } = pod();
  const writer = await new Books(owner, device()).open();
  const draft = structuredClone(writer.draft);
  draft[0].stylesheet = '@page { size: A5 landscape; margin: 15mm; }' +
    '.h-Terms { color: #334455 } .p-Lead { font-size: 15pt }';
  draft[0].formats = [draft[0].stylesheet,
    draft[0].stylesheet.replace('A5 landscape', 'letter portrait')];
  draft[0].header = 'Quotation "A" & B';
  draft[0].footer = 'Page {page} of {pages}';
  draft[0].footerFields = true;
  draft[0].numbered = true;
  draft[1].value.text = 'Terms';
  draft[1].kind = 'heading';
  draft[1].level = 1;
  draft[1].paragraph = 'h-Terms';
  draft.push({ ...block('heading', 'Scope'), level: 2 },
    { ...block('prose', 'Delivery'), paragraph: 'p-Lead' },
    { ...block('markdown', 'Conditions'), pageBreak: true });
  draft[1].pageBreak = true;
  await writer.edit(draft);
  await writer.syncDraft(session, url);
  const updated = structuredClone(draft);
  updated[0].header = 'New quotation';
  await writer.edit(updated);
  await writer.syncDraft(session);
  assert.doesNotMatch(files.get(url).body, /Quotation /);
  await writer.keep();
  await writer.syncDraft(session);
  const store = device();
  const reader = await new Books(owner, store).open();
  await reader.load(session, url);
  assert.deepEqual(reader.draft, updated);
  await reader.borrow(reader.parent);
  assert.deepEqual(reader.draft, updated);
  assert.deepEqual((await new Books(owner, store).open()).draft, updated);
});

test('a four-cell template survives checkpoints, borrowing and reload', async () => {
  const { session } = pod();
  const writer = await new Books(owner, device()).open();
  const draft = structuredClone(writer.draft);
  draft[0].stylesheet = '@page { size: A5 portrait; margin: 15mm; }';
  draft[0].formats = [draft[0].stylesheet];
  draft[0].headerCells = [
    { text: 'Book '.repeat(30), weight: 5, align: 'left', fields: false },
    { text: '', weight: 1, align: 'left', fields: false },
    { text: 'Section', weight: 2, align: 'center', fields: false,
      annotations: [{ range: [0, 7], tag: '<strong>', order: 1 }] },
    { text: '{page}', weight: 1, align: 'right', fields: true }
  ];
  await writer.edit(draft);
  await writer.syncDraft(session, url);
  const updated = structuredClone(draft);
  updated[0].headerCells[1].text = 'Volume';
  await writer.edit(updated);
  await writer.syncDraft(session);
  await writer.keep();
  await writer.syncDraft(session);
  const store = device();
  const reader = await new Books(owner, store).open();
  await reader.load(session, url);
  assert.deepEqual(reader.draft, updated);
  await reader.borrow(reader.parent, undefined, true);
  assert.deepEqual((await new Books(owner, store).open()).draft[0].headerCells,
    updated[0].headerCells);
});

test('different page edits on two devices preserve both drafts', async () => {
  const { session, files } = pod();
  const store = device();
  const local = await new Books(owner, store).open();
  const remote = await new Books(owner, device()).open();
  const draft = structuredClone(local.draft);
  draft[1].value.text = 'Quotation';
  await local.edit(draft);
  await local.syncDraft(session, url);
  await remote.load(session, url);
  for (const [book, margin] of [[local, 12], [remote, 25]]) {
    const changed = structuredClone(book.draft);
    changed[0].stylesheet = '@page { margin: ' + margin + 'mm; }';
    await book.edit(changed);
  }
  await remote.syncDraft(session);
  const before = files.get(url);
  await assert.rejects(local.syncDraft(session), { status: 412 });
  assert.equal(files.get(url), before);
  const recovered = await new Books(owner, store).open();
  assert.match(recovered.draft[0].stylesheet, /12mm/);
  assert.match(before.body, /25mm/);
});

test('table keys, typed cells, identities and result view survive device and Pod', async () => {
  const { block, blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { identity, tableValue, freshTable } = await import('../apps/notebook/src/tables/data.mjs');
  const { session, files } = pod();
  const store = device();
  const writer = await new Books(owner, store).open();
  const columns = ['text', 'number', 'boolean'].map((type, i) =>
    ({ id: identity(), type, key: ['Task name', 'hours', 'done'][i] }));
  const table = block('table', 'quotation');
  const rows = [{ id: identity(), cells: ['', 0, false] },
    { id: identity(), name: 'saturday', cells: ['Review', null, null] }];
  table.value = tableValue('quotation', columns, rows);
  const formula = block('calculation');
  formula.value.name = 'summary';
  formula.value.text = 'return $.quotation';
  formula.view = 'table';
  const unnamed = block('table');
  unnamed.value = freshTable('Table1', 1, 1);
  const items = [block('title', 'Quote'), table, formula, unnamed];
  await writer.edit(items);
  const reopened = await new Books(owner, store).open();
  assert.deepEqual(reopened.draft, items);
  await reopened.keep();
  await reopened.save(session, url, true);
  const source = files.get(url).body;
  assert.deepEqual(openNotebook(source, blockFormat).current.blocks, items);
  const { readFragment } = await import('@muze-labs/solid-app-data/cobalt-fragment.mjs');
  const graph = new StateGraph(source);
  const fragments = graph.quads.filter(quad => quad.predicate.id === columns[0].id);
  assert.deepEqual(fragments.map(({ object }) => {
    assert.equal(object.termType, 'NamedNode');
    return readFragment(graph, object.id).text;
  }).sort(), ['', 'Review']);
  assert.match(source, /double/);
  assert.match(source, /boolean/);
  assert.doesNotMatch(source, /rdf:JSON|\[object Object\]/);
  assert.throws(() => openNotebook(source.replace('"hours"', '"done"'), blockFormat),
    /Invalid table/);
});

test('installed insert choices can depend on the block and its location', async () => {
  const { choices, insertMenu } = await import('../apps/notebook/src/blocks/insert-menu.mjs');
  const extra = { kind: 'chart', label: 'Chart', icon: 'bar-chart',
    when: ({ block, index }) => index > 0 && block.kind === 'table' };
  const entries = [...insertMenu, extra];
  const labels = (kind, index, editable) => choices(entries, {
    block: { kind }, index, editable
  }).map(item => item.label);
  const common = ['Text', 'Heading', 'Markdown', 'Table',
    'Button or form', 'Calculation', 'Function'];
  const design = ['Component'];
  assert.deepEqual(labels('title', 0, false), [...common, ...design]);
  assert.deepEqual(labels('prose', 1, true), [...common, 'Insert value', ...design, 'Block settings']);
  assert.deepEqual(labels('table', 2, false), [...common, ...design, 'Chart']);
});

test('table placements share rows only within their own revision', async () => {
  const { writeBlocks, readBlocks } =
    await import('../apps/notebook/src/blocks/blocks.mjs');
  const { restore } = await import('../apps/notebook/src/calculation/catalogue.mjs');
  const { freshTable } = await import('../apps/notebook/src/tables/data.mjs');
  const table = block('table');
  table.value = freshTable('Table1', 2, 1);
  const items = restore([block('title'), table], table, block, 1);
  const graph = new StateGraph();
  const first = named('urn:book:first');
  const second = named('urn:book:second');
  const cn = 'urn:muze:cobalt:trial:';
  const statements = key => graph.quads.filter(q => q.predicate.id === cn + key);
  writeBlocks(graph, first, items);
  assert.equal(statements('row').length, 1);
  assert.equal(statements('tableSource').length, 1);
  writeBlocks(graph, second, items);
  assert.equal(statements('row').length, 2);
  const [original, next] = statements('tableSource');
  graph.set(next.subject, cn + 'tableSource', original.object);
  assert.throws(() => readBlocks(graph, second), /table source/);
  assert.equal(readBlocks(graph, first).length, 3);
});

test('hiding a table retains its data, references and identities across working saves', async () => {
  const { freshTable, tableValue, setHeading } = await import('../apps/notebook/src/tables/data.mjs');
  const catalogue = await import('../apps/notebook/src/calculation/catalogue.mjs');
  const value = freshTable('Table1', 2, 1);
  setHeading(value.columns, 0, 'A', [{ tag: '<em>', range: [0, 1], order: 0 }]);
  value.rows[0].name = 'saturday';
  value.rows[0].cells = ['Print', true];
  value.rows[0].marks = {
    [value.columns[0].id]: [{ tag: '<strong>', range: [0, 5], order: 0 }]
  };
  value.columns[1].type = 'boolean';
  const table = block('table');
  table.value = tableValue(value.name, value.columns, value.rows, true);
  table.value.caption = {
    text: 'Work this week',
    annotations: [{ tag: '<em>', range: [0, 4], order: 0 }]
  };
  const items = [block('title', 'Report'), block('prose', 'Sales'), table];
  const store = device();
  const writer = await new Books(owner, store).open();
  const { session } = pod();
  await writer.edit(items);
  await writer.keep();
  await writer.save(session, url, true);
  const hidden = items.slice(0, 2);
  assert(retainMissing(items, hidden));
  await writer.edit(hidden);
  await writer.syncDraft(session);
  const back = await new Books(owner, store).open();
  assert.deepEqual(back.draft, hidden);
  const fresh = await new Books(owner, device()).open();
  await fresh.load(session, url);
  assert.deepEqual(planFor(fresh.draft), planFor(items));
  const restored = catalogue.restore(back.draft, back.draft[0].retained[0], block);
  assert.deepEqual(restored, items);
  const repeated = catalogue.restore(restored, table, block, 1);
  await back.edit(repeated);
  await back.syncDraft(session);
  const remote = await new Books(owner, device()).open();
  await remote.load(session, url);
  assert.deepEqual(remote.draft, repeated);
  assert.deepEqual(planFor(remote.draft), planFor(restored));
  await back.edit(restored);
  await back.syncDraft(session);
  await back.edit(hidden);
  await back.syncDraft(session);
  const updated = await new Books(owner, device()).open();
  await updated.load(session, url);
  assert.deepEqual(updated.draft, hidden);
});

test('earlier text cells open in history and new revisions use fragments', async () => {
  const { literal } = await import('@muze-labs/solid-app-data/state-rdf.mjs');
  const { revise } = await import('../apps/notebook/src/notebook/document.mjs');
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { freshTable, tableValue } = await import('../apps/notebook/src/tables/data.mjs');
  const { columns, rows } = freshTable('Table1', 1, 2);
  rows[0].cells[0] = 'Earlier <text>';
  const grid = block('table');
  grid.value = tableValue('Table1', columns, rows, true);
  const blocks = [block('title', 'Report'), grid];
  const graph = new StateGraph(await createNotebook({ author: owner, blocks }, blockFormat));
  const key = columns[0].id;
  const cells = graph.quads.filter(quad => quad.predicate.id === key);
  for (const { subject, object } of cells) {
    const text = graph.one(object, 'http://www.w3.org/1999/02/22-rdf-syntax-ns#value', 'string', true);
    graph.set(subject, key, text);
  }
  const earlier = graph.write();
  const first = openNotebook(earlier, blockFormat).current;
  assert.deepEqual(first.blocks, blocks);
  const updated = await revise(earlier, owner, { blocks }, first.id, blockFormat);
  const book = openNotebook(updated, blockFormat);
  assert.deepEqual(book.revisions.get(first.id).blocks, blocks);
  assert.deepEqual(book.current.blocks, blocks);
  const kinds = new StateGraph(updated).quads.filter(quad => quad.predicate.id === key)
    .map(quad => quad.object.termType).sort();
  assert.deepEqual(kinds, ['Literal', 'Literal', 'NamedNode', 'NamedNode']);
  graph.add(cells[0].subject, key, literal('duplicate'));
  assert.throws(() => openNotebook(graph.write(), blockFormat), /Expected one/);
});

test('computed headings and captions survive checkpoint replacement', async () => {
  const { block } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const books = await new Books(owner, device()).open();
  const paid = block('calculation');
  Object.assign(paid.value, {
    name: 'paid', text: 'sale => sale.visits - sale.free', isFunction: true,
    columnLabel: { text: 'Tickets', annotations: [] }
  });
  const title = block('title', 'Report');
  title.retained = [paid];
  const table = block('calculation');
  table.view = 'table';
  Object.assign(table.value, {
    name: 'visitors', text: 'return []',
    columnLabel: { text: 'Original day', annotations: [] },
    caption: { text: 'Early caption', annotations: [] }
  });
  const draft = [title, table];
  await books.edit(draft);
  await books.checkpoint(true);
  const next = structuredClone(draft);
  next[0].retained[0].value.columnLabel = {
    text: 'Paid tickets', annotations: [{ tag: '<strong>', order: 0, range: [0, 4] }]
  };
  next[1].value.columnLabel = { text: 'Night', annotations: [] };
  next[1].value.caption = {
    text: 'Weekend takings', annotations: [{ tag: '<em>', order: 0, range: [0, 7] }]
  };
  await books.edit(next);
  await books.checkpoint(true);
  assert(!books.source.includes('"Tickets"'));
  assert(!books.source.includes('Early caption'));
  assert(!books.source.includes('Original day'));
  const fresh = await new Books(owner, device()).open();
  await fresh.start(books.source);
  assert.deepEqual(fresh.draft, next);
});

test('the offline basic template gives each writer fresh blocks', async () => {
  const writer = await new Books(owner, device()).open();
  const original = writer.draft;
  await writer.start();
  assert.deepEqual(writer.draft.map(item => item.kind), ['title', 'prose']);
  for (const [index, item] of writer.draft.entries()) {
    assert.equal(item.value.text, '');
    assert.notEqual(item.id, original[index].id);
  }
});

test('reject invalid designs even when the displayed format is safe', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const writer = await new Books(owner, device()).open();
  await writer.keep();
  const graph = new StateGraph(writer.source);
  const cn = 'urn:muze:cobalt:trial:';
  const title = graph.quads.find(quad => quad.object.id === cn + 'title').subject;
  const key = cn + 'pageDesign';
  graph.add(title, key, named('https://example.org/format'));
  assert.throws(() => openNotebook(graph.write(), blockFormat), /page design/);
  const { literal } = await import('@muze-labs/solid-app-data/state-rdf.mjs');
  graph.set(title, key, literal('@page { size: A4 portrait } .body { color: url(x) }'));
  assert.throws(() => openNotebook(graph.write(), blockFormat), /Check body/);
});

test('one template pin survives borrowing, local recovery and a missing source', async () => {
  const { localSource } = await import('../apps/notebook/src/calculation/records.mjs');
  const storage = device();
  const designer = await new Books(owner, storage).open();
  const sheet = '@page { size: A4 portrait; margin: 20mm }';
  const draft = structuredClone(designer.draft);
  draft[0].stylesheet = sheet;
  draft[0].formats = [sheet];
  await designer.edit(draft);
  await designer.keep();
  const link = { target: designer.book.id, at: designer.parent };
  const writer = await new Books(owner, storage).open();
  await designer.borrow(link.at, writer, true);
  assert.equal(designer.draft[0].templateTarget, undefined);
  assert.equal(writer.draft[0].templateTarget, link.target);
  assert.equal(writer.draft[0].templateRevision, link.at);
  const client = writer.book.id;
  await writer.borrow(writer.parent);
  const reader = await new Books(owner, storage).open();
  assert.equal(reader.book.source.target, client);
  assert.equal(reader.draft[0].templateTarget, link.target);
  assert.equal(reader.draft[0].templateRevision, link.at);
  assert.equal((await localSource(reader, link)).copy.id, designer.id);
  const isolated = await new Books(owner, device()).open();
  await isolated.start(reader.source);
  await assert.rejects(localSource(isolated, link), /local copy/);
  assert.deepEqual(isolated.draft, reader.draft);
  await reader.start(designer.source);
  await assert.rejects(localSource(writer, link), /Several copies/);
});

test('template updates follow kept descendants and skip working leaves and siblings', async () => {
  const { newerDesign } = await import('../apps/notebook/src/pages/template.mjs');
  const designer = await new Books(owner, device()).open();
  await designer.keep();
  const opening = designer.parent;
  await designer.keep({ description: 'First design' });
  const first = designer.parent;
  await designer.keep({ description: 'Second design' });
  const second = designer.parent;
  assert.equal(newerDesign(designer.book, opening).id, second);
  assert.equal(newerDesign(designer.book, second), undefined);
  const changed = structuredClone(designer.draft);
  changed[1].value.text = 'Pending';
  await designer.edit(changed);
  await designer.checkpoint(true);
  assert.equal(newerDesign(designer.book, first).id, second);
  assert.equal(newerDesign(designer.book, second), undefined);
  await designer.keep();
  await designer.branch(opening);
  await designer.keep({ description: 'Another design' });
  assert.equal(newerDesign(designer.book, first), undefined);
});

test('page references survive reload beside an ordinary value of the same name', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const title = block('title', 'Page references');
  title.stylesheet = '@page { size: A5 portrait; margin: 15mm; }';
  const prose = block('prose', '7 ' + resultMarker + ' / ' + resultMarker);
  prose.value.annotations.push(
    { range: [0, 1], tag: valueTag(crypto.randomUUID(), 'pageNr'), order: 0 },
    { range: [2, 3], tag: resultTag('pageNr', crypto.randomUUID()), order: 1 },
    { range: [6, 7], tag: resultTag('pagesTotal', crypto.randomUUID()), order: 2 }
  );
  const blocks = [title, prose];
  const source = await createNotebook({ author: owner, blocks }, blockFormat);
  assert.deepEqual(openNotebook(source, blockFormat).current.blocks, blocks);
  assert.throws(() => resultTag('unknown', crypto.randomUUID()), /Invalid result/);
});

import { runningContent } from '../apps/notebook/src/pages/running-text.mjs';

test('running fields remap formatting and escape literal markup on each page', () => {
  const cell = {
    text: '<i> {page} of {pages} {{page}}', fields: true,
    annotations: [
      { range: [4, 10], tag: '<strong>', order: 1 },
      { range: [11, 13], tag: '<em>', order: 2 },
      { range: [14, 21], tag: '<u>', order: 3 }
    ]
  };
  assert.equal(runningContent(cell, 9, 123).html,
    '&lt;i&gt; <strong>9</strong> <em>of</em> <u>123</u> {page}');
  assert.equal(runningContent(cell, 10, 123).html,
    '&lt;i&gt; <strong>10</strong> <em>of</em> <u>123</u> {page}');
  assert.equal(runningContent({ ...cell, fields: false }, 9, 123).text, cell.text);
});

test('older label cells stay literal and conflicting content fails closed', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { literal } = await import('@muze-labs/solid-app-data/state-rdf.mjs');
  const title = block('title', 'Running text');
  title.stylesheet = '@page { size: A5 portrait; margin: 15mm; }';
  title.footerCells = [{ align: 'left', weight: 1, text: '{page}', fields: false }];
  const blocks = [title, block('prose', 'Welcome')];
  const source = await createNotebook({ author: owner, blocks }, blockFormat);
  const graph = new StateGraph(source);
  const cn = 'urn:muze:cobalt:trial:';
  const cell = graph.quads.find(quad => quad.predicate.id === cn + 'footerCell').object;
  graph.set(cell, cn + 'text', literal('{page}'));
  assert.throws(() => openNotebook(graph.write(), blockFormat), /running text source/);
  graph.set(cell, cn + 'content', undefined);
  const restored = openNotebook(graph.write(), blockFormat).current.blocks;
  assert.deepEqual(restored, blocks);
  assert.equal(runningContent(restored[0].footerCells[0], 1, 2).text, '{page}');
});

test('draft reads cannot publish or restore calculation receipts', async () => {
  function store() {
    assert.fail('Document results must never reach receipt storage');
  }
  const rules = [
    { id: 'urn:direct', name: 'first', text: 'return notebook.blocks[0].text' },
    { id: 'urn:indirect', name: 'copy', text: 'return $.first' }
  ];
  const plan = { inputs: [], rules, documentData: '{"blocks":[{"text":"private"}]}' };
  const outputs = rules.map(({ id }) => ({ id, text: 'private' }));
  await recordResults(store, 'local', plan, outputs);
  assert.equal((await recorded(store, 'local', plan)).size, 0);
});

test('a late margin answer cannot replace a newer layout or a missing pin', async () => {
  const { labelSession } = await import('../apps/notebook/src/calculation/label-session.mjs');
  const sent = [];
  const worker = { postMessage: message => sent.push(message) };
  const title = block('title', 'Guide');
  let updates = 0;
  const app = {
    runtime: { items: [title] },
    actions: { solidCobaltLabels() { updates++; } }
  };
  const documents = { localShelf: () => ({ refreshIndex: async () => [] }) };
  const labels = labelSession(app, documents, () => true);
  const show = pageCount => labels.show([
    { name: 'footer', key: 'first', here: { pageCount } }
  ], worker, 1, '{}');
  const settle = () => new Promise(resolve => setImmediate(resolve));
  show(9);
  await settle();
  show(10);
  await settle();
  labels.finish(sent[1].batch, [{ text: '1 of 10' }]);
  labels.finish(sent[0].batch, [{ text: '1 of 9' }]);
  assert.equal(show(10).results.get('first').text, '1 of 10');
  assert.equal(updates, 1);
  labels.clear();
  title.templateTarget = 'urn:uuid:' + crypto.randomUUID();
  title.templateRevision = 'urn:uuid:' + crypto.randomUUID();
  show(10);
  await settle();
  assert.equal(sent.length, 2);
  assert.equal(show(10).results.get('first').text, '[footer]');
  assert.equal(updates, 2);
});

test('the chosen table function persists without carrying any displayed labels', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { literal } = await import('@muze-labs/solid-app-data/state-rdf.mjs');
  const title = { ...block('title', 'Guide'), tableLabel: 'numberTable' };
  const blocks = [title, block('prose', 'Welcome')];
  const text = await createNotebook({ author: owner, blocks }, blockFormat);
  assert.deepEqual(openNotebook(text, blockFormat).current.blocks, blocks);
  const graph = new StateGraph(text);
  const field = 'urn:muze:cobalt:trial:tableLabel';
  const subject = graph.quads.find(quad => quad.predicate.id === field).subject;
  graph.set(subject, field, literal('foo()'));
  assert.throws(() => openNotebook(graph.write(), blockFormat), /Invalid table label/);
});

test('Keep offline sends only the kept content and title after more local edits', async () => {
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  const offer = structuredClone(docs.draft);
  offer[0].value.text = 'Workshop';
  offer[1].value.text = '€80';
  await docs.edit(offer);
  assert(!docs.requested);
  await docs.keep({ description: 'For review' });
  const point = docs.parent;
  const next = structuredClone(offer);
  next[0].value.text = 'Private heading';
  next[1].value.text = '€85';
  await docs.edit(next);
  const back = await new Books(owner, store).open();
  assert.equal(back.keptForSync, point);
  const expired = { webId: owner, perform() { throw new Error('test: expired'); } };
  await assert.rejects(back.syncKept(expired), /expired/);
  assert(back.requested);
  const sent = await back.syncKept(session);
  assert.equal(sent.title, 'Workshop');
  assert.doesNotMatch(files.get(sent.address).body, /Private heading|85 euros|€85/);
  const reader = await new Books(owner, device()).open();
  await reader.load(session, sent.address);
  assert.equal(reader.book.current.id, point);
  assert.equal(reader.draft[1].value.text, '€80');
  const writer = await new Books(owner, store).open();
  assert.deepEqual(writer.draft, next);
  assert(writer.dirty && !writer.requested);
  await assert.rejects(writer.syncKept(session), /No kept revision/);
});

test('a conflicting Keep cannot merge a newer private draft into the Pod', async () => {
  const { session, files } = pod();
  const first = await new Books(owner, device()).open();
  await first.newMember('https://writer.example/books/');
  await first.keep();
  await first.syncKept(session);
  const second = await new Books(owner, device()).open();
  await second.load(session, first.url);
  await first.keep({ description: 'Local' });
  const draft = structuredClone(first.draft);
  draft[1].value.text = 'Do not share';
  await first.edit(draft);
  await second.keep({ description: 'Remote' });
  await second.syncKept(session);
  await assert.rejects(first.syncKept(session), { status: 412 });
  assert(first.requested);
  assert.equal(first.draft[1].value.text, 'Do not share');
  assert.doesNotMatch(files.get(first.url).body, /Do not share|Local/);
});

test('typing during a kept revision write stays local and dirty', async () => {
  const { session, files } = pod();
  const store = device();
  const docs = await new Books(owner, store).open();
  await docs.newMember('https://writer.example/books/');
  await docs.keep({ description: 'First offer' });
  const put = session.client.put;
  const started = Promise.withResolvers();
  const resume = Promise.withResolvers();
  session.client.put = async (...args) => {
    started.resolve();
    await resume.promise;
    return put(...args);
  };
  const writing = docs.syncKept(session);
  await started.promise;
  const draft = structuredClone(docs.draft);
  draft[1].value.text = 'Private alternative';
  await docs.edit(draft);
  resume.resolve();
  await writing;
  assert.doesNotMatch(files.get(docs.url).body, /Private alternative/);
  const back = await new Books(owner, store).open();
  assert.deepEqual(back.draft, draft);
  assert(back.dirty && !back.requested);
});

test('explanations keep block identities through Turtle, local edits and repair', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const { explanations } = await import('../apps/notebook/src/pages/explanations.mjs');
  const [title, prose, calculation] = forecast();
  const figure = block('prose', resultMarker);
  figure.value.annotations.push({
    tag: resultTag(calculation.id.slice(9), crypto.randomUUID()), range: [0, 1], order: 0
  });
  const heading = { ...block('heading', 'How much?'), level: 1 };
  const sibling = { ...block('heading', 'Terms'), level: 1 };
  figure.explanationTarget = heading.id;
  const blocks = [title, prose, calculation, figure, sibling, heading];
  const source = await createNotebook({ author: owner, blocks }, blockFormat);
  const reopened = openNotebook(source, blockFormat).current.blocks;
  assert.equal(explanations(reopened).get(figure.id).heading.id, heading.id);
  const store = device();
  const docs = new Books(owner, store);
  await docs.refreshIndex();
  await docs.start(source);
  await docs.edit(blocks.slice(0, -1));
  const recovered = await new Books(owner, store).open();
  assert.equal(recovered.draft[3].explanationTarget, heading.id);
  assert.equal(explanations(recovered.draft).size, 0);
  await recovered.edit(blocks.map(item => item === figure
    ? { ...figure, explanationTarget: sibling.id } : item));
  await recovered.keep();
  assert.equal(explanations(recovered.book.current.blocks).get(figure.id).heading.id,
    sibling.id);
  const invalid = source.replace(/(explanationTarget>?) <urn:uuid:[^>]+>/,
    '$1 <https://invalid.example/section>');
  assert.notEqual(source, invalid);
  assert.throws(() => openNotebook(invalid, blockFormat), /UUID/);
});

test('interactive choices preserve order, type and default through Turtle', async () => {
  const { block, blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const items = [block('title', 'Report'), block('control')];
  items[1].value = {
    text: 'Which fee?', fn: 'fee', button: 'Calculate', numeric: true,
    choices: [{ label: 'Two hours', argument: 2 }, { label: 'One hour', argument: 1 }],
    initial: 1
  };
  const source = await createNotebook({ author: owner, blocks: items }, blockFormat);
  assert.deepEqual(openNotebook(source, blockFormat).current.blocks, items);
  assert.throws(() => openNotebook(source.replace('Two hours', 'One hour'), blockFormat),
    /different label/);
});

test('button bindings and action definitions survive a revision independently', async () => {
  const { block, blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const id = () => 'urn:uuid:' + crypto.randomUUID();
  const action = { id: id(), name: 'addHours', text: '$.hours += amount', slot: 'hours' };
  const title = { ...block('title', 'Actions'), actions: [action] };
  const line = { ...block('prose', 'Missing target'), readerInput: id() };
  const button = { ...block('command'), value: {
    text: 'Add', actionId: action.id, destination: line.readerInput,
    prompt: '', initial: '1', argumentId: id()
  } };
  const linked = { ...block('command'), value: {
    text: 'Remove', actionId: id(), destination: line.readerInput,
    provider: id(), revision: id(), prompt: 'How many?', initial: '2'
  } };
  const blocks = [title, line, button, linked];
  const source = await createNotebook({ author: owner, blocks }, blockFormat);
  assert.deepEqual(openNotebook(source, blockFormat).current.blocks, blocks);
  assert.throws(() => openNotebook(source.replace('cn:revision <' + linked.value.revision,
    'cn:missing <' + linked.value.revision), blockFormat), /Invalid button/);
  assert.throws(() => openNotebook(source.replace('"addHours"', '"bad name"'), blockFormat),
    /Invalid action/);
});

test('design history preserves formatted sample data and incomplete drafts', async () => {
  const { blockFormat } = await import('../apps/notebook/src/blocks/blocks.mjs');
  const docs = new Books(owner, device());
  await docs.refreshIndex();
  const button = block('design', '<button>Continue</button>');
  button.value.css = 'button { color: red }';
  button.value.data = JSON.stringify({
    label: 'Click "Continue"', prices: [4, 1.5, null], enabled: false
  }, null, 2);
  button.templateName = 'Primary button';
  const items = [block('title', 'Buttons'), button];
  await docs.start(await createNotebook({ author: owner, blocks: items }, blockFormat));
  const first = docs.parent;
  const draft = structuredClone(items);
  delete draft[1].templateName;
  draft[1].value.data = '{"label":"Continue", "price":';
  await docs.edit(draft);
  await docs.keep();
  const saved = await docs.read(docs.id);
  assert.deepEqual(saved.book.revisions.get(first).blocks, items);
  assert.deepEqual(saved.book.current.blocks, draft);
});
