import { componentEditors } from '../src/blocks/component-editors.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { choiceSources } from '../src/tables/choice-sources.mjs';
import { showChoices } from '../src/tables/choices.mjs';
import { convertColumn } from '../src/tables/data.mjs';
import { grid } from '../src/tables/view.mjs';

const products = {
  kind: 'table', id: 'products', value: {
    name: 'Products',
    columns: [{ id: 'part', key: 'Part', type: 'text' },
      { id: 'price', key: 'Price', type: 'number' }],
    rows: [{ cells: ['Screw', 1] }, { cells: ['Bolt', 2] }]
  }
};

test('a choice column follows its identity across placements and label edits', () => {
  const copy = { ...products, definition: products.id, id: 'second' };
  const items = [products, copy];
  const sources = choiceSources(items);
  assert.equal(sources.size, 1);
  assert.equal(sources.get('part').label, 'Products.Part');
  const value = {
    name: 'Orders',
    columns: [{ key: 'Item', type: 'text', choicesFrom: 'part' }],
    rows: [{ cells: ['Bolt'] }, { cells: ['Nut'] }]
  };
  const view = grid(value.name, value.columns, value.rows, true);
  showChoices(view, value, items);
  const choice = i => view.gridRows[i].cells[1];
  assert.equal(view.gridColumns[1].choiceLabel, 'Products.Part');
  assert.match(choice(1).rich['aria-description'], /Unlisted value/);
  const renamed = structuredClone(products);
  renamed.value.columns[0].key = 'Name';
  renamed.value.rows.push({ cells: ['Nut', 3] });
  showChoices(view, value, [renamed]);
  assert.equal(view.gridColumns[1].choiceLabel, 'Products.Name');
  showChoices(view, value, []);
  assert.match(choice(1).rich['aria-description'], /unavailable/);
  assert.equal(value.rows[1].cells[0], 'Nut');
  assert.equal(convertColumn(value, 0, 'number').value.columns[0].choicesFrom, undefined);
});

test('only nonblank unknown installed editors get a warning', () => {
  const value = {
    name: 'Types',
    columns: [{ key: 'Editor', type: 'text', choicesFrom: componentEditors.id }],
    rows: ['text', 'Text', ' CSS ', '', 'html'].map(text => ({ cells: [text] }))
  };
  const view = grid(value.name, value.columns, value.rows, true);
  const items = [{ componentDefinition: 'fields' }];
  showChoices(view, value, items);
  const fields = view.gridRows.map(row => row.cells[1].rich);
  assert.deepEqual(fields.map(field => field['aria-invalid']),
    ['true', null, null, null, 'true']);
  assert.match(fields[0].title, /Unknown editor “text”/);
  value.rows[0].cells[0] = 'HTM';
  showChoices(view, value, items);
  assert.match(fields[0].title, /Unknown editor “HTM”/);
  assert.match(fields[0]['aria-description'], /Unknown editor “HTM”/);
  value.rows[0].cells[0] = 'JSON';
  showChoices(view, value, items);
  assert.equal(fields[0]['aria-invalid'], null);
  assert.equal(fields[0].title, null);
});
