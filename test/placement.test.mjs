import test from 'node:test';
import assert from 'node:assert/strict';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { buildQuerySource } from '../scripts/workbench/calculations.mjs';
import { calculations } from '../src/calculation/engine.mjs';
import { documentView } from '../src/calculation/reflection.mjs';
import { analyse } from '../src/calculation/syntax.mjs';
import { resultMarker, resultTag } from '../src/calculation/values.mjs';
import { placementPlan, needsPlacements, placementUses } from '../src/pages/placement.mjs';
import { runningContent } from '../src/pages/running-text.mjs';

const wasm = await newQuickJSWASMModuleFromVariant(variant);
const engine = {
  newContext: () => wasm.newContext(), querySource: await buildQuerySource()
};
const title = { kind: 'title', tableLabel: 'label' };
const table = { id: 'one', kind: 'table', value: { name: 'prices', rows: [] } };
const again = { ...table, id: 'two', definition: 'one' };
const heading = (id, text) => ({
  id, kind: 'heading', level: 1, value: { text, annotations: [] }
});
const fn = (name, text) => ({ id: name, name, text, isFunction: true });

test('table labels follow each occurrence through move, removal and repeat evaluation', () => {
  const calculate = calculations(engine);
  const label = fn('label', `function(here) {
    const ids = from(notebook.placements).where({ role: 'table' }).select(_.blockId)
    return here.blockId + ' · ' + (ids.indexOf(here.blockId) + 1)
  }`);
  calculate({ inputs: [], rules: [label] });
  function labels(...blocks) {
    const items = [title, ...blocks];
    const { calls } = placementPlan(items, [], {});
    for (const { here } of calls) {
      assert.equal(here.definitionId, 'one');
      assert(!('pageNr' in here));
    }
    const documentData = JSON.stringify(documentView(items, analyse));
    return calculate({ placements: { calls, documentData } }).map(row => row.text);
  }
  assert.deepEqual(labels(table, again), ['one · 1', 'two · 2']);
  assert.deepEqual(labels(again, table), ['two · 1', 'one · 2']);
  assert.deepEqual(labels(again), ['two · 1']);
  assert.deepEqual(labels(again), ['two · 1']);
});

test('Used by follows authored placements without a run or a template lookalike', () => {
  const field = { text: '{=label} {=label}', fields: true };
  const design = { ...title, headerCells: [field], footerCells: [
    { text: '{{=label}}', fields: true }, field, { ...field, fields: false }
  ] };
  const items = [design, table, again];
  const pane = { path: 'label', fn: true };
  const uses = placementUses(items, pane, true);
  assert.deepEqual(uses.map(row => row.text), [
    'Table 1 · prices', 'Table 2 · prices', 'Header · All pages',
    'Footer cell 2 · All pages'
  ]);
  assert.deepEqual(placementUses(items, pane, false), uses.slice(0, 2));
  const [remaining] = placementUses([design, again], pane, false);
  assert.equal(remaining.id, uses[1].id);
  assert.equal(remaining.text, 'Table 1 · prices');
  assert.deepEqual(placementUses(items, { ...pane, linked: true }, true), []);
  assert.deepEqual(placementUses(items, { ...pane, path: 'other' }, true), []);
  const copy = { ...design, templateTarget: 'original' };
  assert.deepEqual(placementUses([copy, table], pane, true), []);
});

test('each page gets its own two edges, even after the last heading moves', () => {
  const id = crypto.randomUUID();
  const first = heading('walk', 'For ' + resultMarker);
  first.value.annotations.push({
    range: [4, 5], tag: resultTag(id, crypto.randomUUID())
  });
  const last = { ...heading('end', 'Delivery'), level: 2 };
  const items = [{ kind: 'title', footerCells: [{ text: '{=footer}', fields: true }] },
    { id: 'intro' }, first, { id: 'continued' }, last, { id: 'more' }];
  const inline = { ['r' + id]: { 'data-result': 'The trust' } };
  const plan = placementPlan(items, [1, 1, 2, 2, 3], inline);
  assert.equal(plan.pages[0].header.sectionId, null);
  assert.equal(plan.pages[1].header.sectionTitle, 'For The trust');
  assert.equal(plan.pages[1].footer.sectionTitle, 'Delivery');
  assert.equal(plan.pages[2].header.sectionId, 'end');
  assert.deepEqual(plan.calls[1].here, { pageNr: 2, pageCount: 3, role: 'footer',
    sectionTitle: 'Delivery', sectionId: 'end', blockId: 'end' });
  const moved = placementPlan(items, [1, 1, 2, 3, 3], inline);
  assert.equal(moved.pages[1].footer.sectionId, 'walk');
  assert.equal(moved.pages[2].header.sectionId, 'end');
  assert.deepEqual(placementPlan(items, [], inline).calls, []);
});

test('literal fields stay inert and generated text inherits Cobalt formatting safely', () => {
  const cell = { text: '{section} {{=label}} {page}/{pages}', fields: true };
  assert.equal(needsPlacements([{ footerCells: [cell] }]), false);
  assert.equal(runningContent(cell, 9, 10, 'Intro').text, 'Intro {=label} 9/10');
  const label = { fields: true, text: '{=label}!',
    annotations: [{ tag: '<strong>', range: [0, 8], order: 0 }] };
  const content = runningContent(label, 1, 1, '', () => '<i>Ten</i>');
  assert.equal(content.text, '<i>Ten</i>!');
  assert.doesNotMatch(content.html, /<i>/);
  assert.match(content.html, /<strong>.*Ten.*<\/strong>!/);
  assert.equal(runningContent({ ...label, fields: false }, 1, 1).text, '{=label}!');
});

test('pinned code uses the host inputs and results and cannot write via a helper', () => {
  const calculate = calculations(engine);
  const plan = { inputs: [{ name: 'rate', number: 15 }], rules: [
    fn('label', '() => "old copy"'), { id: 'fee', name: 'fee', text: 'return $.rate * 2' }
  ] };
  const before = calculate(plan);
  const functions = [
    fn('label', 'p => $.describe(p)'),
    fn('describe', 'p => p.sectionTitle + " " + $.rate + " / " + $.fee'),
    fn('bad', '() => $.write()'), fn('write', '() => { $.rate = 1 }'),
    fn('slow', '() => { while (true) {} }')
  ];
  const calls = ['bad', 'slow', 'label'].map(name =>
    ({ name, here: { sectionTitle: 'Rate' } }));
  const placements = { functions, calls, documentData: '{}' };
  const [bad, slow, good] = calculate({ placements });
  assert.match(bad.error, /cannot propose changes/);
  assert.match(slow.error, /Time limit/);
  assert.equal(good.text, 'Rate 15 / 30');
  assert.deepEqual(calculate(plan), before);
  const missing = calculate({ placements: { ...placements, functions: [] } });
  assert.equal(missing[2].text, '[label]');
  assert(missing[2].error);
  calculate({ ...plan, members: [{ name: 'link', kind: 'import', id: 'other' }] });
  assert.throws(() => calculate({ placements }), /local document/);
});
