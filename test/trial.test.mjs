import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { buildQuerySource } from '../scripts/workbench/calculations.mjs';
import { calculations } from '../src/calculation/engine.mjs';

const wasm = await newQuickJSWASMModuleFromVariant(variant);
const engine = {
  newContext: () => wasm.newContext(), querySource: await buildQuerySource()
};
const plan = {
  inputs: [{ name: 'hours', number: 4 }, { name: 'rate', number: 95 }],
  rules: [
    { id: '1', name: 'quote', text: 'return $.rate * $.hours' },
    { id: '2', name: 'fee', isFunction: true, text: 'function(n) { return n * $.rate }' },
    { id: '3', name: 'edit', isFunction: true, text: 'function() { $.rate = 0 }' }
  ]
};

test('a private trial can compare a calculation and a function without rerunning the draft', () => {
  const calculate = calculations(engine);
  const original = structuredClone(calculate(plan));
  const run = text => calculate({ trial: { text } });
  assert.equal(run('return $.quote - $.fee(2)').number, 190);
  assert.throws(() => run('return $.missing'), /Missing value missing/);
  assert.throws(() => run('$.rate = 1'), /cannot propose changes/);
  assert.throws(() => run('$.edit()'), /cannot propose changes/);
  assert.throws(() => run('while (true) {}'), /Time limit/);
  assert.equal(run('globalThis.saved = 42; return $.rate').number, 95);
  assert.equal(run('return typeof saved').text, 'undefined');
  assert.equal(run('return $.quote').number, 380);
  assert.deepEqual(calculate(plan), original);
});

test('read the draft through jaqt and return only the table projection', () => {
  const calculate = calculations(engine);
  const documentData = JSON.stringify({ uses: [
    { name: 'hours', section: 'Estimate' }, { name: 'rate', section: 'Fee' }
  ] });
  calculate({ ...plan, documentData });
  const result = calculate({ trial: {
    documentData, text: 'return from(notebook.uses).where({name: "hours"}).select({section: _})'
  } });
  assert.deepEqual(result.table, { columns: ['section'], cells: [['Estimate']] });
  assert.equal(result.bytes, undefined);
  assert.equal(result.changes, undefined);
  calculate({ ...plan, external: new Map([['other', 3]]) });
  assert.throws(() => calculate({ trial: { text: 'return 1' } }), /local calculations/);
});

test('actions get one binding and amount without changing live values', () => {
  const calculate = calculations(engine);
  const original = structuredClone(calculate(plan));
  function run(text) {
    return calculate({ trial: { action: { text, slot: 'hours', before: 12, amount: 2 } } });
  }
  assert.deepEqual(run('$.hours += amount'), { number: 14 });
  assert.deepEqual(run('$.hours += 1; $.hours *= 2'), { number: 26 });
  assert.throws(() => run('$.hours = $.rate'), /only/);
  assert.throws(() => run('$.hours = 10; $.rate = 1'), /only/);
  assert.throws(() => run('$.hours = read("rate")'), /only/);
  assert.throws(() => run('$.hours = notebook.blocks.length'), /JavaScript/);
  assert.throws(() => run('$.hours = Infinity'), /finite/);
  assert.throws(() => run('$.hours + 1'), /Assign/);
  assert.deepEqual(calculate(plan), original);
});
