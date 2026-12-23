import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { buildQuerySource } from '../scripts/workbench/calculations.mjs';
import { calculations } from '../src/calculation/engine.mjs';
import { documentView } from '../src/calculation/reflection.mjs';
import { analyse } from '../src/calculation/syntax.mjs';
import { valueTag, resultTag, resultMarker } from '../src/calculation/values.mjs';

const wasm = await newQuickJSWASMModuleFromVariant(variant);
const engine = {
  newContext: () => wasm.newContext(), querySource: await buildQuerySource()
};
const title = { kind: 'title', value: { text: 'private title' } };
const heading = (id, text) => ({
  id, kind: 'heading', level: 1, value: { text, annotations: [] }
});
const rule = (name, text) => ({ id: name, name, text });

test('placements preserve repeated uses without exposing output or source', () => {
  const rate = crypto.randomUUID();
  const total = crypto.randomUUID();
  const first = crypto.randomUUID();
  const second = crypto.randomUUID();
  const line = {
    id: 'offer', kind: 'prose',
    value: {
      text: '95 ' + resultMarker + ' ' + resultMarker,
      annotations: [
        { tag: resultTag(total, second), range: [5, 6] },
        { tag: '<a href="private">', range: [0, 2] },
        { tag: valueTag(rate, 'rate'), range: [0, 2] },
        { tag: resultTag(total, first), range: [3, 4] }
      ]
    }
  };
  const table = {
    id: 'list', kind: 'table', value: { name: 'prices', rows: [{ name: 'basic' }] }
  };
  const retained = [
    { id: 'urn:uuid:' + total, kind: 'calculation',
      value: { name: 'total', text: 'return $.fee($.basic) // private' } },
    { id: 'helper', kind: 'calculation',
      value: { name: 'fee', isFunction: true, text: 'n => n * $.rate' } }
  ];
  const view = documentView([{ ...title, retained }, line, table,
    { ...table, id: 'later', definition: 'list' },
    { kind: 'markdown', id: 'note', value: { text: '**Note**' } }], analyse);
  assert.doesNotMatch(JSON.stringify(view), /private|n =>|href/);
  assert.equal(view.blocks[0].text, '95 [total] [total]');
  assert.equal(view.blocks.at(-1).text, '**Note**');
  assert.equal(view.definitions.length, 4);
  assert.equal(view.definitions.at(-1).kind, 'function');
  assert.deepEqual(view.placements.map(p => [p.blockId, p.definitionId, p.role]), [
    ['offer', 'urn:uuid:' + rate, 'input'],
    ['offer', retained[0].id, 'result'], ['offer', retained[0].id, 'result'],
    ['list', 'list', 'table'], ['later', 'list', 'table']
  ]);
  assert.deepEqual(view.placements.slice(1, 3).map(p => p.occurrenceId), [first, second]);
  assert.deepEqual(view.dependencies.map(e => e.toId), ['helper', 'list', 'urn:uuid:' + rate]);
});

test('static references retain uncertainty and track edited code', () => {
  const value = { name: 'offer', text: 'return $.rate || read("missing") || $[key]' };
  const items = [title, { id: 'rule', kind: 'calculation', value },
    ...['a', 'b'].map(id => ({ id, kind: 'table', value: { name: 'rate', rows: [] } }))];
  assert.deepEqual(documentView(items, analyse).dependencies, [
    { fromId: 'rule', name: null, toId: null, status: 'dynamic' },
    { fromId: 'rule', name: 'rate', toId: null, status: 'ambiguous' },
    { fromId: 'rule', name: 'missing', toId: null, status: 'missing' }
  ]);
  value.text = 'return read(prefix + suffix)';
  assert.equal(documentView(items, analyse).dependencies[0].status, 'dynamic');
  value.isFunction = true;
  value.text = 'function() { throw Error("never invoke") }';
  assert.deepEqual(documentView(items, analyse).dependencies, []);
  value.text = 'function(';
  assert.equal(documentView(items, analyse).dependencies[0].status, 'invalid');
  value.text = '() => 10';
  assert.deepEqual(documentView(items, analyse).dependencies, []);
});

test('jaqt and array contents keep distinct targets through a move and rename', () => {
  const run = calculations(engine);
  const a = heading('a', 'Same');
  const b = heading('b', 'Same');
  const rules = [
    rule('array', 'return notebook.blocks.filter(b => b.kind === "heading")' +
      '.map(b => ({title:b.text,level:b.level,target:b.id}))'),
    rule('query', 'return from(notebook.blocks).where({ kind: "heading" })' +
      '.select({ title: _.text, level: _, target: _.id })'),
    rule('ordinary', 'return 3')
  ];
  function contents(items) {
    const documentData = JSON.stringify(documentView(items, analyse));
    const [array, query, ordinary] = run({ inputs: [], rules, documentData });
    assert.equal(ordinary.runs, 1);
    assert.deepEqual(query.table, array.table);
    return query.table.cells;
  }
  assert.deepEqual(contents([title, a, b]), [['Same', 1, 'a'], ['Same', 1, 'b']]);
  assert.deepEqual(contents([title, b, a]), [['Same', 1, 'b'], ['Same', 1, 'a']]);
  a.value.text = 'New';
  assert.deepEqual(contents([title, b, a]), [['Same', 1, 'b'], ['New', 1, 'a']]);
});

test('local helpers request an isolated snapshot only when read', () => {
  const run = calculations(engine);
  const rules = [
    { ...rule('first', '() => notebook.blocks.shift().text'), isFunction: true },
    rule('summary', 'return $.first() + notebook.blocks.length'),
    rule('copy', 'return $.summary + "!"'),
    rule('writer', '$.x = 2'),
    rule('skip', 'return false ? notebook.blocks.length : 0')
  ];
  const plan = { inputs: [{ name: 'x', number: 1 }], rules };
  const first = run(plan);
  assert.equal(first[1].needsDocument, true);
  assert.equal(first[4].needsDocument, undefined);
  for (const text of ['Draft', 'Change']) {
    const documentData = JSON.stringify(documentView([title, heading('a', text)], analyse));
    const [, summary, copy, writer, skip] = run({ ...plan, documentData });
    assert.equal(summary.text, text + '1');
    assert.equal(copy.text, text + '1!');
    assert.match(writer.error, /cannot propose changes/);
    assert.equal(writer.changes, undefined);
    assert.equal(skip.runs, 1);
    assert.deepEqual(skip.reads, []);
  }
  const denied = run(plan);
  assert.equal(denied[1].needsDocument, true);
  assert.equal(denied[2].text, undefined);
  assert.ok(denied[2].error);
  assert.equal(denied[3].changes.length, 1);
  for (const extra of [
    { members: [{ kind: 'import' }] }, { approved: new Map([['a', {}]]) },
    { rules: [{ ...rules[1], link: {} }] }, { external: new Map([['a', 1]]) }
  ]) {
    assert.throws(() => run({ ...plan, documentData: '{}', ...extra }), /local code/);
  }
});

test('linked code cannot request the caller draft, even via a computed property', () => {
  const run = calculations(engine);
  const local = rule('name', 'return globalThis["note" + "book"].blocks.length');
  const [request] = run({ inputs: [], rules: [local] });
  assert.equal(request.needsDocument, true);
  const [linked] = run({ inputs: [], rules: [{ ...local, link: {} }] });
  assert.match(linked.error, /local code only/);
  assert.equal(linked.needsDocument, undefined);
});

test('the draft is available only under notebook', () => {
  const [result] = calculations(engine)({
    inputs: [], documentData: '{"blocks":[]}',
    rules: [rule('globals', 'return typeof document + ":" + notebook.blocks.length')]
  });
  assert.equal(result.text, 'undefined:0');
});
