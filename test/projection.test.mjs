import assert from 'node:assert/strict';
import test from 'node:test';
import { projection, describeRows, formatValue } from '../src/tables/projection.mjs';

const rules = [
  { id: 'a', name: 'left', text: 'r => r.stock - r.sold', isFunction: true },
  { id: 'b', name: 'cost', text: 'r => $.left(r) * r.price', isFunction: true },
  { id: 'c', name: 'ok', text: 'r => r.stock >= r.sold', isFunction: true }
];
const source = {
  columns: ['item', 'stock', 'sold', 'price'].map(key => ({ key })),
  rows: [{ id: 'one' }, { id: 'two' }]
};
const table = {
  columns: ['item', 'count', 'value'], cells: [['Book', 2, 6], ['Pen', 3, 6]]
};
const query = 'return from($.goods).select({item: _, count: $.left, value: x => $.cost(x)})';
const mapping = (text = query) => projection({ id: 'totals', text }, rules);

test('row identity survives equal values and different function and column names', () => {
  const { columns, source: name } = mapping();
  assert.equal(name, 'goods');
  const steps = describeRows(columns, source, table);
  const values = steps.filter(step => step.key === 'value');
  assert.deepEqual(values.map(step => [step.i, step.j]), [[0, 0], [1, 1]]);
  assert.deepEqual(values[1].inputs, ['row.count', 'source.price']);
  assert.equal(values[1].operator, '×');
  assert.deepEqual(steps.find(step => step.key === 'count').inputs,
    ['source.stock', 'source.sold']);
});

test('filtering, reordering and ambiguous labels cannot borrow row links', () => {
  for (const text of [
    query.replace('.select', '.where($.ok).select'),
    query + '.reverse()', query.replace('$.cost(x)', '$.left(x)'),
    query.replace('value:', 'count:'), query.replace('$.cost(x)', '$.cost(y)')
  ]) {
    assert.equal(mapping(text), undefined);
  }
  const { columns } = mapping();
  assert.deepEqual(describeRows(columns, source, { ...table, cells: [] }), []);
  assert.deepEqual(describeRows(columns, source, {
    ...table, columns: ['item', 'value', 'count']
  }), []);
});

test('unsupported functions retain their results without invented operands', () => {
  const { columns } = mapping();
  columns[1].text = 'r => Math.round(r.stock + r.sold * 100) / 100';
  const steps = describeRows(columns, source, table);
  for (const step of steps.filter(step => step.key !== 'item')) {
    assert.deepEqual(step.inputs, []);
    assert.ok(step.worked);
  }
});

test('the notebook supplies its own condition, message, fields and unit', () => {
  const { columns } = mapping(query.replace('$.left', 'r => $.ok(r) ? $.left(r) : "Check"'));
  const settings = { columns: ['condition', 'issues', 'field', 'suffix'],
    cells: [['ok', 'problems', 'count', ' books']] };
  const issues = { columns: ['valid', 'message', 'fields'],
    cells: [[true, '', ''], [false, 'Oversold', 'stock sold unknown']] };
  const rows = { ...table, cells: [table.cells[0], ['Pen', 'Check', 6]] };
  const steps = describeRows(columns, source, rows, settings,
    name => name === 'problems' && issues);
  const failure = steps.find(step => step.invalid);
  assert.equal(failure.fn.name, 'ok');
  assert.equal(failure.worked, 'Oversold');
  assert.deepEqual(failure.inputs, ['source.stock', 'source.sold']);
  assert.equal(formatValue(settings, 'count', '2'), '2 books');
  assert.equal(formatValue(settings, 'value', '6'), '6');
});
