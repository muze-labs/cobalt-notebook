import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { calculations } from '../src/calculation/engine.mjs';
import { splitFragment } from '@muze-labs/cobalt-rich-text-note';
import { tablePosition } from '../src/tables/placement.mjs';
import { valueTag } from '../src/calculation/values.mjs';
import { restore } from '../src/calculation/catalogue.mjs';
import { insertable, planFor } from '../src/calculation/plan.mjs';
import { tableValue, cellValue, location, setHeading, records, freshTable, addColumn, nextTableName, convertColumn } from '../src/tables/data.mjs';

test('a typed default heading is explicit until cleared and keys stay unique', () => {
  const value = freshTable('Table1', 2, 1);
  const original = records(value);
  setHeading(value.columns, 0, 'A');
  assert(!value.columns[0].automatic);
  assert.deepEqual(records(value), original);
  setHeading(value.columns, 0, 'Task');
  setHeading(value.columns, 1, 'A');
  setHeading(value.columns, 0, '');
  assert(value.columns[0].automatic);
  assert.equal(value.columns[0].key, 'B');
});

test('a table is offered once across placements and preserves identity and references', () => {
  const table = { id: 't', kind: 'table', value: freshTable('stock', 2, 1) };
  table.value.rows[0].name = 'summer';
  const paragraph = { id: 'p', kind: 'prose', value: { text: 'Start', annotations: [] } };
  const end = { ...paragraph, id: 'end' };
  const draft = [{ id: 'title', kind: 'title', retained: [table] }, paragraph, end];
  assert.deepEqual(insertable(draft), []);
  assert.deepEqual(insertable(draft, { tables: true }), [table]);
  const next = restore(draft, table, null, 2);
  assert.deepEqual(next.slice(1), [paragraph, table, end]);
  assert.deepEqual(planFor(next), planFor(draft));
  assert.deepEqual(insertable(next, { tables: true }), [table]);
  const again = restore(next, table, null, 1);
  assert.notEqual(again[1].id, table.id);
  assert.equal(again[1].definition, table.id);
  assert.deepEqual(location(again[1], 0, 0), location(table, 0, 0));
  assert.deepEqual(insertable(again, { tables: true }), [table]);
  assert.deepEqual(planFor(again), planFor(draft));
  assert.deepEqual(draft[0].retained, [table]);
});

test('table placement splits rich headings into heading and prose, preserving names', () => {
  const name = valueTag(crypto.randomUUID(), 'price');
  const value = { text: 'Price12', annotations: [
    { tag: '<strong>', range: [0, 7], order: 0 },
    { tag: name, range: [5, 7], order: 1 }
  ] };
  const item = { id: 'h', kind: 'heading', level: 2, value, pageBreak: true };
  const items = [{ kind: 'title' }, item];
  const api = { fragmentEdit: { splitFragment }, block: kind => ({ kind, id: 'new' }) };
  assert.equal(tablePosition(items, { item, start: 0 }, api), 1);
  assert.equal(tablePosition(items, { item, start: 7 }, api), 2);
  assert.equal(items.length, 2);
  const original = planFor(items);
  assert.equal(tablePosition(items, { item, start: 5 }, api), 2);
  assert.equal(items[1].value.text, 'Price');
  assert.equal(items[1].level, 2);
  assert.equal(items[1].id, 'h');
  assert.equal(items[2].kind, 'prose');
  assert(!items[2].pageBreak);
  assert.equal(items[2].value.text, '12');
  assert.deepEqual(items[2].value.annotations[0].range, [0, 2]);
  assert.deepEqual(planFor(items), original);
  assert.equal(item.value.text, 'Price12');
});

const engine = await newQuickJSWASMModuleFromVariant(variant);

test('editable data, isolated JS snapshots and a live read-only projection', () => {
  const columns = ['task name', 'hours', 'done', '__proto__'].map((key, i) =>
    ({ key, id: 'key' + i, type: ['text', 'number', 'boolean', 'text'][i] }));
  const rows = [
    { id: 'design', cells: ['Design', 21, false, 'safe'] },
    { id: 'print', cells: ['', 0, true, ''] }
  ];
  const table = { id: 't', kind: 'table', value: tableValue('quotation', columns, rows) };
  const rule = (name, text) => ({ id: name, kind: 'calculation', value: { name, text } });
  const items = [table, rule('selected', 'return $.quotation.filter(r => r.hours > 20)'),
    rule('total', 'return $.selected.reduce((sum, r) => sum + r.hours, 0)'),
    rule('copy', 'const rows = $.quotation; rows[1].hours++; return rows'),
    rule('original', 'return read("quotation")[1].hours')];
  const run = calculations(engine);
  const [selected, total, copy, original] = run(planFor(items));
  assert.deepEqual(selected.table, { columns: columns.map(column => column.key),
    cells: [['Design', 21, false, 'safe']] });
  assert.equal(total.number, 21);
  assert.equal(copy.table.cells[1][1], 1);
  assert.equal(original.number, 0);
  const initial = location(table, 0, 1);
  rows.reverse();
  assert.equal(initial.id, location(table, 1, 1).id);
  rows[1].cells[1] = 4;
  const [empty, updated] = run(planFor(items));
  assert.deepEqual(empty.table, { columns: [], cells: [] });
  assert.equal(updated.number, 0);
});

test('projection handles sparse properties, unsupported results and limits', () => {
  const run = calculations(engine);
  const rules = ['[{a:0},{b:false,a:null},{b:""}]', '[1,2]', 'Array(501).fill({a:1})',
    '[{a:{b:1}}]', '[{toString:"test"}]'].map((source, i) => ({ name: 'v' + i, id: 'v' + i, text: 'return ' + source }));
  const [mixed, scalar, large, nested, shadowed] = run({ inputs: [], rules });
  assert.deepEqual(mixed.table.cells, [[0, '—'], [null, false], ['—', '""']]);
  assert.equal(scalar.table, undefined);
  assert.deepEqual(shadowed.table.cells, [['test']]);
  assert.equal(large.table, undefined);
  assert.equal(nested.table.cells[0][0], '[Object]');
  assert.equal(cellValue('text', ''), '');
  assert.equal(cellValue('number', ''), null);
  assert.equal(cellValue('number', '0'), 0);
  assert.equal(cellValue('boolean', 'false'), false);
  assert.throws(() => cellValue('boolean', 'yes'));
  assert.throws(() => cellValue('number', '1e500'));
});

test('automatic names skip occupied names and extend past Z', () => {
  const plan = { inputs: [{name: 'Table1'}], rules: [{name: 'Table2'}],
    members: [{alias: 'Table3'}] };
  assert.equal(nextTableName(plan), 'Table4');
  const value = freshTable('Table4', 26, 2);
  assert.equal(value.columns.at(-1).key, 'Z');
  value.columns[0].key = 'AA';
  addColumn(value);
  assert.equal(value.columns.at(-1).key, 'AB');
  assert.equal(value.rows[0].cells.length, 27);
});

test('a named row shares identity inside one run and follows its owner on reorder', () => {
  const table = { id: 'table', kind: 'table', value: freshTable('Table1', 2, 2) };
  const [first, second] = table.value.rows;
  first.name = 'saturday';
  first.cells[0] = 'first';
  second.cells[0] = 'second';
  const rule = { id: 'rule', kind: 'calculation', value: { name: 'check',
    text: 'return $.Table1.indexOf($.saturday) + ":" + $.saturday.A' } };
  const run = calculations(engine);
  const check = () => run(planFor([table, rule]))[0];
  assert.equal(check().text, '0:first');
  table.value.rows.reverse();
  assert.equal(check().text, '1:first');
  first.cells[0] = 'new';
  assert.equal(check().text, '1:new');
  delete first.name;
  assert.match(check().error, /Missing value saturday/);
});

test('only readers of the changed table rerun after worker input cloning', () => {
  const first = { id: 'one', kind: 'table', value: freshTable('Table1', 1, 1) };
  first.value.rows[0].name = 'saturday';
  const second = { id: 'two', kind: 'table', value: freshTable('Table2', 1, 1) };
  const rules = ['$.Table1[0].A', '$.saturday.A', '$.Table2[0].A', '42']
    .map((expression, i) => ({ id: 'rule' + i, kind: 'calculation',
      value: { name: 'result' + i, text: 'return ' + expression } }));
  const run = calculations(engine);
  const counts = () => run(structuredClone(planFor([...rules, first, second])))
    .map(output => output.runs);
  assert.deepEqual(counts(), [1, 1, 1, 1]);
  second.value.rows[0].cells[0] = 'other';
  assert.deepEqual(counts(), [1, 1, 2, 1]);
  first.value.rows[0].cells[0] = 'updated';
  assert.deepEqual(counts(), [2, 2, 2, 1]);
});

test('copy and clear preserve the region shape, value types and row identities', async () => {
  const { clipboardText, clearCells } = await import('../src/tables/ranges.mjs');
  const columns = ['text', 'number', 'boolean'].map(type => ({ key: type, type }));
  const rows = [
    { id: 'one', name: 'first', cells: ['a\tb', 0, false] },
    { id: 'two', cells: ['unchanged', 9, null] },
    { id: 'three', cells: ['"c"\nd', 1, true] }
  ];
  const value = tableValue('Table1', columns, rows, true);
  assert.equal(clipboardText(value, [0, 2], [0, 1, 2]),
    '"a\tb"\t0\tfalse\n"""c""\nd"\t1\ttrue');
  const cleared = clearCells(value, [0, 2], [0, 2]);
  assert.deepEqual(cleared.rows[0], { id: 'one', name: 'first', cells: ['', 0, null] });
  assert.deepEqual(cleared.rows[1], rows[1]);
  assert.deepEqual(cleared.rows[2].cells, ['', 1, null]);
  assert.equal(cleared.automaticName, true);
  assert.equal(value.rows[2].cells[2], true);
});

test('conversion stages incompatible rows and maps booleans in both directions', () => {
  const table = freshTable('Table1', 2, 6);
  const original = ['1', '0', 'true', 'FALSE', '', 'other'];
  table.rows.forEach((row, i) => { row.cells[0] = original[i]; });
  const first = table => table.rows.map(row => row.cells[0]);
  const flags = convertColumn(table, 0, 'boolean');
  assert.deepEqual(flags.incompatible, [5]);
  assert.deepEqual(first(flags.value), [true, false, true, false, null, null]);
  assert.deepEqual(first(table), original);
  const numbers = convertColumn(flags.value, 0, 'number');
  assert.deepEqual(numbers.incompatible, []);
  assert.deepEqual(first(numbers.value), [1, 0, 1, 0, null, null]);
  assert.deepEqual(convertColumn(numbers.value, 0, 'boolean').value, flags.value);
  assert.deepEqual(first(convertColumn(flags.value, 0, 'text').value),
    ['true', 'false', 'true', 'false', '', '']);
  assert.deepEqual(convertColumn(table, 0, 'number').incompatible, [2, 3, 5]);
  assert.deepEqual(numbers.value.rows.map(row => row.id), table.rows.map(row => row.id));
});

test('rich text cells retain conversion methods through a filtered result', () => {
  const value = freshTable('Table1', 1, 1);
  value.rows[0].cells[0] = '<A>';
  value.rows[0].marks = {
    [value.columns[0].id]: [{ tag: '<strong>', order: 0, range: [0, 3] }]
  };
  const rules = ['return $.Table1.filter(row => row.A.includes("A"))',
    'const a = $.r0[0].A; return [typeof a, a, a.toString(), a.toHTML(), a.toLowerCase(), a.length].join("|")']
    .map((text, i) => ({ id: 'r' + i, kind: 'calculation', value: { name: 'r' + i, text } }));
  const result = calculations(engine)(planFor([{ id: 't', kind: 'table', value }, ...rules]));
  assert.equal(result[1].text, 'object|<A>|<A>|<strong>&lt;A&gt;</strong>|<a>|3');
});

test('JAQT rows cross QuickJS contexts without an explicit toArray', async () => {
  const { buildQuerySource } = await import('../scripts/workbench/calculations.mjs');
  const run = calculations({
    newContext: () => engine.newContext(),
    querySource: await buildQuerySource()
  });
  const query = `const sales = [{paid: 0}, {paid: 48}]
    return from(sales)
      .where(sale => sale.paid > 0)
      .select({paid: _})`;
  const rules = [
    { id: 'a', name: 'selected', text: query },
    { id: 'b', name: 'explicit', text: query + '.toArray()' },
    { id: 'c', name: 'total', text: 'return $.selected[0].paid * 5' },
    { id: 'd', name: 'plain', text: 'return [{paid: 0}]' }
  ];
  const [selected, explicit, total, plain] = run({ inputs: [], rules });
  assert.deepEqual(selected.table, { columns: ['paid'], cells: [[48]] });
  assert.deepEqual(selected.table, explicit.table);
  assert.equal(total.number, 240);
  assert.deepEqual(plain.table.cells, [[0]]);
});
