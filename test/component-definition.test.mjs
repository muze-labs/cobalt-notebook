import test from 'node:test';
import assert from 'node:assert/strict';
import { changeNote, componentDefinition } from '../src/blocks/component-definition.mjs';

const installed = {
  columns: ['Name', 'Type'].map(key => ({ key, type: 'text' })),
  rows: [{ id: 'template', cells: ['Template', 'HTML'] }]
};

function inspect(rows) {
  return componentDefinition([
    { componentDefinition: 'fields' },
    { kind: 'table', id: 'unrelated', value: installed },
    { kind: 'table', id: 'fields', value: { ...installed, rows } }
  ], installed);
}

test('removing a text field and reusing its name leaves both values intact', () => {
  const first = changeNote({ text: '<p>Hello</p>' }, 'first', 'Keep');
  const row = { id: 'second', cells: ['Notes', 'Text'] };
  const definition = inspect([row]);
  assert.deepEqual(definition.notes, [{ id: 'second', name: 'Notes' }]);
  assert.equal(definition.sources.size, 0);
  const next = changeNote(first, row.id, 'New');
  assert.equal(next.fields.length, 2);
  assert.deepEqual(changeNote(next, row.id, ''), first);
});

test('unsupported and duplicate fields leave the usable editors available', () => {
  const definition = inspect([
    { cells: ['Example', 'HTML'] }, { cells: ['Other', 'HTML'] },
    { cells: ['Example', 'Text'] }, { cells: ['Action', 'JavaScript'] }
  ]);
  assert.equal(definition.sources.get('HTML'), 'Example');
  assert.match(definition.warning, /Only one HTML/);
  assert.match(definition.warning, /distinct name/);
  assert.match(definition.warning, /Could not find editor “JavaScript” for the Action field/);
  assert.equal(inspect([]).sources.get('HTML'), 'Template');
});

test('a type name chooses an installed editor through a linked column', () => {
  const component = {
    columns: [installed.columns[0], { ...installed.columns[1], choicesFrom: 'names' }],
    rows: [
      { id: 'template', cells: ['Markup', 'View'] },
      { id: 'notes', cells: ['Guidance', 'Instructions'] }
    ]
  };
  const types = {
    name: 'Types',
    columns: [{ id: 'editor', key: 'Editor', type: 'text' },
      { id: 'names', key: 'Name', type: 'text' }],
    rows: [{ cells: ['HTML', 'View'] }, { cells: ['', 'Instructions'] }]
  };
  const items = [{ componentDefinition: 'fields' },
    { kind: 'table', id: 'fields', value: component },
    { kind: 'table', id: 'types', value: types }];
  const definition = () => componentDefinition(items, installed);
  assert.match(definition().warning, /Instructions needs an editor/);
  types.rows[1].cells[0] = 'Text';
  assert.deepEqual(definition().notes, [{ id: 'notes', name: 'Guidance' }]);
  assert.equal(definition().sources.get('HTML'), 'Markup');
  types.rows[0].cells[0] = 'HTM';
  assert.match(definition().warning, /Could not find editor “HTM” for the Markup field/);
  types.rows[0].cells[0] = 'HTML';
  assert.equal(definition().warning, '');
  types.rows.push({ cells: ['CSS', 'Instructions'] });
  assert.match(definition().warning, /More than one type/);
  assert.deepEqual(definition().notes, []);
  items.pop();
  assert.match(definition().warning, /linked column/);
  assert.equal(component.rows[1].cells[1], 'Instructions');
});
