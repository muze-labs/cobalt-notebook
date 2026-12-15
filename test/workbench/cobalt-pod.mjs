// Optional integration check for a disposable loopback root Pod only.
import assert from 'node:assert/strict';
import { createSolidMetroClient } from '@muze-labs/solid-app-data';
import { local } from '@muze-labs/solid-workspace';
import { Books } from '../apps/notebook/src/notebook/books.mjs';

const root = new URL(process.argv[2]);
assert.equal(root.hostname, '127.0.0.1');
const url = new URL(crypto.randomUUID() + '.ttl', root).href;
const owner = root.href + 'profile#me';
const session = {
  webId: owner,
  client: createSolidMetroClient(undefined, { oidc: false, oldm: false }),
  perform: operation => operation()
};
function fresh() {
  const sources = new Map();
  return new Books(owner, id => {
    if (!sources.has(id)) {
      sources.set(id, local.memory(id));
    }
    return sources.get(id);
  }).open();
}
const writer = await fresh();
await writer.edit('First');
await writer.keep();
const start = writer.parent;
await writer.edit('Second');
await writer.keep();
await writer.save(session, url, true);
const reader = await fresh();
await reader.load(session, url);
assert.deepEqual(reader.book, writer.book);
console.log('Reopened', url, reader.etag);
await reader.branch(start);
await reader.edit('Another path');
await reader.keep();
await reader.save(session, url);
const again = await fresh();
await again.load(session, url);
assert.deepEqual(again.book, reader.book);
assert.equal(again.book.revisions.size, 3);
assert.equal(again.book.current.parent, start);
console.log('Both paths retained', again.etag);
await writer.edit('Conflicting draft');
await writer.keep();
await assert.rejects(writer.save(session, url), error =>
  error.code === 'document_conflict' || error.status === 412);
assert.equal(writer.dirty, true);
const final = await fresh();
await final.load(session, url);
assert.deepEqual(final.book, reader.book);
console.log('Retained competing draft and remote selection.');
