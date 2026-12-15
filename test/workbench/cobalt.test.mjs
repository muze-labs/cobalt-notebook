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
