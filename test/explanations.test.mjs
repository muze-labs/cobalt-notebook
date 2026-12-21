import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { buildQuerySource } from '../scripts/workbench/calculations.mjs';
import { calculations } from '../src/calculation/engine.mjs';
import { describeRows, projection } from '../src/tables/projection.mjs';

const engine = await newQuickJSWASMModuleFromVariant(variant);
const run = calculations({
  newContext: () => engine.newContext(), querySource: await buildQuerySource()
});
const source = { columns: [{ key: 'width' }, { key: 'height' }], rows: [{ id: 'a' }] };
const inputs = [{ name: 'sizes', type: 'table',
  table: { records: [{ width: 3, height: 4 }], text: '1 row' } }];
const rules = [
  { id: '1', name: 'width', isFunction: true, text: 'r => r.width' },
  { id: '2', name: 'area', isFunction: true, text: 'r => $.width(r) * r.height' },
  { id: '3', name: 'sizesView', text: 'return 99' },
  { id: '4', name: 'areas',
    text: 'return from($.sizes).select({width: $.width, area: $.area})' },
  { id: '5', name: 'areasView',
    text: 'return [{field: "area", analyser: "product"}]' }
];

function inspect(text) {
  const product = { id: '6', name: 'product', isFunction: true, text };
  const output = run({ inputs, rules: [...rules, product] })[3];
  assert.deepEqual(output.table.cells, [[3, 12]]);
  const mapping = projection(rules[3], rules);
  const steps = describeRows(mapping.columns, source, output.table, undefined,
    undefined, output.explanations);
  return steps[1];
}

test('type receives a copy of the results, expression and observed calls', () => {
  const step = inspect(`({expression, calls, results}) => {
    if (expression !== "r => $.width(r) * r.height" || calls[0] !== "width" ||
        results[0] !== 12 || typeof $ !== "undefined") return []
    results[0] = 50
    return [{left:"row.width", operator:"times", right:"source.height"}]
  }`);
  assert.equal(step.operator, 'times');
  assert.deepEqual(step.inputs, ['row.width', 'source.height']);
  assert.equal(step.worked, '12');
});

test('missing paths, failed analysis and blocked reads preserve the result', () => {
  for (const code of [
    '() => [{left:"source.gone"}]',
    '() => [{left:"row.area"}]',
    '() => [{left:"source.width", right:"source.height"}]',
    '() => []',
    '() => { throw Error() }',
    '() => { read("sizesView"); return [{left:"source.width"}] }'
  ]) {
    const step = inspect(code);
    assert.deepEqual(step.inputs, []);
    assert.equal(step.type.id, '6');
  }
});

test('a different type explains a function outside automatic arithmetic', () => {
  const peak = { ...rules[1], text: 'r => Math.max(r.width, r.height)' };
  const settings = { ...rules[4],
    text: 'return [{field: "area", analyser: "largest"}]' };
  const largest = { id: '7', name: 'largest', isFunction: true,
    text: `({expression}) => {
      if (expression !== "r => Math.max(r.width, r.height)") return []
      return [{left:"source.width", operator:"or", right:"source.height"}]
    }` };
  const plan = [rules[0], peak, rules[3], settings, largest];
  const mapping = projection(rules[3], plan);
  const output = run({ inputs, rules: plan })[2];
  const steps = describeRows(mapping.columns, source, output.table, undefined,
    undefined, output.explanations);
  assert.equal(steps[1].worked, '4');
  assert.equal(steps[1].operator, 'or');
  assert.deepEqual(steps[1].inputs, ['source.width', 'source.height']);
  assert.equal(steps[1].type.name, 'largest');
  const missing = run({ inputs, rules: plan.slice(0, -1) })[2];
  assert.equal(missing.explanations[0].id, undefined);
  assert.equal(missing.explanations[0].formula, undefined);
  assert.deepEqual(missing.table.cells, output.table.cells);
});
