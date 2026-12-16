import { test } from 'node:test';
import assert from 'node:assert/strict';
import { turtleParser } from '@muze-labs/oldm-turtle';
import { ada, ben } from '../experiments/field-note/authors.mjs';
import {
  createNotebook, deriveNotebook, follow, openNotebook, revise
} from '../src/notebook/document.mjs';

const start = markdown => createNotebook({ author: ada, markdown });
const missing = 'urn:uuid:' + crypto.randomUUID();

test('borrow an earlier state without past, future or abandoned text', async () => {
  const original = await start('private draft');
  const target = openNotebook(await start('another notebook'));
  const link = { target: target.id, at: target.current.id };
  const reviewed = await revise(original, ada, {
    markdown: '# Check\n\n“Reopen” 🐦 \\ "saved" file', links: [link]
  });
  const selected = openNotebook(reviewed);
  const abandoned = await revise(reviewed, ada, { markdown: 'abandoned' });
  const latest = await revise(abandoned, ada, {
    markdown: 'future text', links: []
  }, selected.current.id);
  const copy = await deriveNotebook(latest, selected.current.id, ben);
  const local = openNotebook(copy);
  assert.notEqual(local.id, selected.id);
  assert.notEqual(local.current.id, selected.current.id);
  assert.equal(local.revisions.size, 1);
  assert.equal(local.founder, ben);
  assert.equal(local.current.author, ada);
  assert.equal(local.current.parent, null);
  assert.deepEqual(local.current.links, [link]);
  assert.equal(local.current.markdown, '# Check\n\n“Reopen” 🐦 \\ "saved" file');
  assert.doesNotMatch(copy, /private draft|abandoned|future text/);
  const updated = openNotebook(await revise(copy, ben, { markdown: 'offline' }));
  assert.deepEqual(updated.source, { target: selected.id, at: selected.current.id });
  assert.deepEqual(updated.revisions.get(updated.current.parent), local.current);
  assert.equal(updated.current.author, ben);
  assert.deepEqual(updated.current.links, [link]);
  assert.deepEqual(follow(updated.source, openNotebook(latest)), selected.current);
  assert.throws(() => deriveNotebook(latest, missing, ben), /unavailable/);
});

test('same file moved, wrong file at old address, competing copies and pins', async () => {
  const first = await start('before');
  const source = openNotebook(first);
  const live = { target: source.id, location: 'https://example.org/old.ttl' };
  const pinned = { ...live, at: source.current.id };
  const index = await createNotebook({
    author: ben, markdown: 'https://example.org/this-is-text', links: [live, pinned]
  });
  const links = openNotebook(index).current.links;
  const followLatest = links.find(link => !link.at);
  const citation = links.find(link => link.at);
  assert.deepEqual(followLatest, live);
  assert.deepEqual(citation, pinned);
  assert.equal(openNotebook(index).current.markdown, 'https://example.org/this-is-text');
  for (const markdown of ['first copy', 'second copy']) {
    const candidate = openNotebook(await revise(first, ben, { markdown }));
    assert.equal(follow(followLatest, candidate).markdown, markdown);
    assert.deepEqual(follow(citation, candidate), source.current);
    const later = { target: candidate.id, at: candidate.current.id };
    assert.throws(() => follow(later, source), /Cited revision unavailable/);
  }
  const replacement = openNotebook(await start('before'));
  assert.throws(() => follow(citation, replacement), /Different notebook/);
  assert.throws(() => follow(followLatest, replacement), /Different notebook/);
  const cleared = openNotebook(await revise(index, ben, { links: [] }));
  assert.deepEqual(cleared.current.links, []);
  assert.deepEqual(cleared.revisions.get(cleared.current.parent).links, links);
});

test('membership and ancestry work across reordered Turtle and renamed prefixes', async () => {
  const root = await start('A');
  const base = openNotebook(root).current.id;
  const left = await revise(root, ben, { markdown: 'B' });
  const both = await revise(left, ada, { markdown: 'C' }, base);
  const expected = openNotebook(both);
  const [directives, ...subjects] = both.trim().split('\n\n');
  const shuffled = [directives, ...subjects.reverse()].join('\n\n')
    .replaceAll('cn:', 'trial:');
  const copy = openNotebook(shuffled);
  assert.deepEqual(copy, expected);
  assert.equal(copy.current.markdown, 'C');
  assert.equal(copy.current.parent, base);
  assert.equal(copy.revisions.get(openNotebook(left).current.id).markdown, 'B');
  assert.equal(copy.revisions.size, 3);
});

test('reject broken ancestry on hidden branches and ambiguous claims', async () => {
  const original = await start('A');
  const root = openNotebook(original);
  const first = await revise(original, ben, { markdown: 'B' });
  const hidden = openNotebook(first).current;
  const both = await revise(first, ada, { markdown: 'C' }, root.current.id);
  const parent = 'cn:parent <' + root.current.id + '>';
  for (const broken of [
    both.replace(parent, 'cn:parent <' + hidden.id + '>'),
    both.replace(parent, 'cn:parent <' + missing + '>'),
    both.replace('cn:current ', 'cn:current <' + root.current.id + '>, '),
    both.replace('cn:markdown "B"', 'cn:markdown "B", "X"'),
    both.replace('cn:markdown "B"', 'cn:markdown <https://example.org/>'),
    both.replace('cn:markdown "B"', 'cn:markdown "B"@nl'),
    both.replace('cn:current ', 'cn:current "' + missing + '" ; cn:other '),
    both + '\n<' + missing + '> a cn:Notebook .'
  ]) {
    assert.throws(() => openNotebook(broken), /notebook:/);
    assert.throws(() => revise(broken, ben, { markdown: 'D' }), /notebook:/);
  }
  assert.equal(openNotebook(both).current.markdown, 'C');
});

test('extend the native graph without dropping unrelated terms or languages', async () => {
  const text = await start('');
  const { id } = openNotebook(text);
  const other = 'https://example.org/elsewhere';
  const extra = text + '\n<' + id + '> <urn:tag> "one"@en, "twee"@nl .\n' +
    '<' + other + '> <urn:uses> <' + id + '> .';
  const saved = await revise(extra, ben, { markdown: 'new' });
  const { quads } = turtleParser(saved, 'https://example.org/moved.ttl', 'text/turtle');
  const tags = quads.filter(q => q.subject.id === id && q.predicate.id === 'urn:tag');
  assert.deepEqual(tags.map(q => [q.object.value, q.object.language]).sort(),
    [['one', 'en'], ['twee', 'nl']]);
  assert.ok(quads.some(q => q.subject.id === other &&
    q.predicate.id === 'urn:uses' && q.object.id === id));
});

test('an origin always names an exact revision in a different notebook', async () => {
  const original = await start('first draft');
  const source = openNotebook(original);
  const copy = await deriveNotebook(original, source.current.id, ben);
  const local = openNotebook(copy);
  const wrong = copy.replace(source.id, local.id);
  assert.throws(() => openNotebook(wrong), /exact external origin/);
  const unpinned = copy.replace('cn:at ', 'cn:anotherField ');
  assert.throws(() => openNotebook(unpinned), /exact external origin/);
  const ambiguous = copy.replace('cn:at ', 'cn:at <' + missing + '>, ');
  assert.throws(() => openNotebook(ambiguous), /UUID/);
});

test('a text edit preserves additional statements on the actual link', async () => {
  const target = openNotebook(await start('guide'));
  const index = await createNotebook({
    author: ben, markdown: 'old', links: [{ target: target.id }]
  });
  const marked = index.replace('cn:target', '<urn:reason> "reviewed" ; cn:target');
  const updated = await revise(marked, ben, { markdown: 'revised' });
  const { current } = openNotebook(updated);
  const { quads } = turtleParser(updated, 'https://example.org/index');
  const link = quads.find(q => q.subject.id === current.id &&
    q.predicate.id === 'urn:muze:cobalt:trial:link');
  assert.ok(quads.some(q => q.subject.id === link.object.id &&
    q.predicate.id === 'urn:reason' && q.object.value === 'reviewed'));
});

test('adding a citation reuses a live link with external annotations', async () => {
  const book = openNotebook(await start('guide'));
  const index = await createNotebook({
    author: ada, markdown: 'Index', links: [{ target: book.id }]
  });
  const marked = index.replace('cn:target', '<urn:reason> "why" ; cn:target');
  const saved = await revise(marked, ben, {
    addLink: { target: book.id, at: book.current.id }
  });
  const { current, revisions } = openNotebook(saved);
  assert.equal(current.links.length, 2);
  assert.equal(revisions.get(current.parent).links.length, 1);
  const { quads } = turtleParser(saved, 'https://example.org/');
  const annotated = quads.find(q => q.predicate.id === 'urn:reason').subject;
  assert.ok(quads.some(q => q.subject.id === current.id &&
    q.object.id === annotated.id));
});

test('editing keeps independent anonymous subjects and distinct blank nodes', async () => {
  const original = await start('first') + `
    [] <urn:tag> "anonymous"@en .
    <urn:other> <urn:tag> _:b1, [ <urn:inner> "two" ] .
    _:b1 <urn:inner> "one" .
  `;
  const edited = await revise(original, ben, { markdown: 'second' });
  const { quads } = turtleParser(edited, 'https://example.org/book.ttl');
  const inner = quads.filter(q => q.predicate.id === 'urn:inner');
  assert.equal(new Set(inner.map(q => q.subject.id)).size, 2);
  assert.deepEqual(inner.map(q => q.object.value).sort(), ['one', 'two']);
  const tags = quads.filter(q => q.predicate.id === 'urn:tag');
  assert.equal(tags.length, 3);
  assert.ok(tags.some(q => q.subject.termType === 'BlankNode' &&
    q.object.value === 'anonymous' && q.object.language === 'en'));
  assert.equal(openNotebook(edited).revisions.size, 2);
});

test('borrow keeps exact origins and authors across edits and repeated borrowing', async () => {
  const cy = 'https://cy.example/profile#me';
  const first = await start('original wording');
  const a = openNotebook(first);
  assert.deepEqual(a.provenance, []);
  const second = await deriveNotebook(first, a.current.id, ben);
  const adapted = await revise(second, ben, {
    markdown: 'adapted', description: 'private explanation'
  });
  const b = openNotebook(adapted);
  const later = await revise(adapted, ben, { markdown: 'later change' });
  const third = await deriveNotebook(later, b.current.id, cy);
  const c = openNotebook(third);
  const prior = [
    { target: b.id, at: b.current.id, author: ben },
    { target: a.id, at: a.current.id, author: ada }
  ];
  assert.deepEqual(c.provenance, prior);
  assert.equal(c.revisions.size, 1);
  assert.equal(c.current.markdown, 'adapted');
  assert.doesNotMatch(third, /original wording|private explanation|later change/);
  assert.deepEqual(follow(c.source, openNotebook(later)), b.current);
  const edited = await revise(third, cy, { markdown: 'local wording' });
  const current = openNotebook(edited);
  const fourth = await deriveNotebook(edited, current.current.id, ada);
  const [header, ...subjects] = fourth.trim().split('\n\n');
  const reordered = [header, ...subjects.reverse()].join('\n\n');
  assert.deepEqual(openNotebook(reordered).provenance, [
    { target: c.id, at: current.current.id, author: cy }, ...prior
  ]);
});

test('older direct origins keep the original credit without passing on location hints', async () => {
  const first = await start('guide');
  const a = openNotebook(first);
  const second = await deriveNotebook(first, a.current.id, ben);
  const legacy = second.replace('cn:revisionAuthor <' + ada + '>',
    'cn:location <https://private.example/guide.ttl>');
  const adapted = await revise(legacy, ben, { markdown: 'tried it' });
  const b = openNotebook(adapted);
  assert.equal(b.source.location, 'https://private.example/guide.ttl');
  const third = await deriveNotebook(adapted, b.current.id, ben);
  assert.doesNotMatch(third, /private.example/);
  assert.deepEqual(openNotebook(third).provenance, [
    { target: b.id, at: b.current.id, author: ben },
    { target: a.id, at: a.current.id, author: ada }
  ]);
});

test('refuse cyclic, ambiguous or incomplete notebook ancestry', async () => {
  const first = await start('guide');
  const second = await deriveNotebook(first, openNotebook(first).current.id, ben);
  const third = await deriveNotebook(second, openNotebook(second).current.id, ada);
  const direct = third.match(/cn:origin <([^>]+)>/)[1];
  for (const broken of [
    third.replace(/cn:previousOrigin <[^>]+>/, 'cn:previousOrigin <' + direct + '>'),
    third.replace('cn:previousOrigin ', 'cn:previousOrigin <' + missing + '>, '),
    third.replace('cn:previousOrigin ', 'cn:previousOrigin <' + missing + '> ; cn:other '),
    third.replace('cn:revisionAuthor ', 'cn:revisionAuthor "unknown" ; cn:other ')
  ]) {
    assert.throws(() => openNotebook(broken), /notebook:/);
  }
});
