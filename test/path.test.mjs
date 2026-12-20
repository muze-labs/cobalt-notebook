import test from 'node:test';
import assert from 'node:assert/strict';
import { remember, arrange, showPath, chooseStep } from '../src/calculation/path.mjs';
import { follow } from '../src/calculation/trail.mjs';
import { analyse } from '../src/calculation/syntax.mjs';
import { sameValue } from '../src/history/edits.mjs';

test('a cycle returns to the first definition and preserves the original example', () => {
  const root = { id: 'value', column: { rowId: 'friday' } };
  const caller = { id: 'total', reverse: true };
  const view = { steps: [root, caller, { id: 'value', path: 'value' }] };
  remember(view, view.steps);
  const rows = arrange(view);
  assert.deepEqual(rows.map(row => row.id), ['total', 'value']);
  assert.deepEqual(rows[1].steps, [root]);
});

test('sibling inputs share a line and remain below their caller', () => {
  const parent = { id: 'total' };
  const view = {};
  for (const id of ['hours', 'rate', 'hours']) {
    view.steps = [parent, { id }];
    remember(view, view.steps);
  }
  const rows = arrange(view);
  assert.equal(rows[0].id, 'total');
  assert.deepEqual(rows.map(row => row.rails[0].line['data-joint']),
    ['start', 'branch', 'end']);
  assert.equal(new Set(rows.map(row => row.rails[0].line.style)).size, 1);
});

test('a previously visited linked function loses its code on revocation', () => {
  const items = [{ kind: 'title', retained: [
    { id: 'a', kind: 'calculation', value: { name: 'total', text: 'return $.Rates.cost()' } },
    { id: 'b', kind: 'import', value: { role: 'function', name: 'Rates.cost' } }
  ] }];
  const approved = new Map([['b', { isFunction: true, text: '() => 12345' }]]);
  const calculations = { outcomes: new Map(), inspection: { approved, traces: new Map() } };
  const inspector = { steps: [{ id: 'a' }, { id: 'b', path: 'Rates.cost' }] };
  const app = { runtime: { items, calculations, inspector, analyse },
    data: {}, api: { follow, sameValue } };
  function render() {
    const panes = follow(items, inspector.steps, calculations, analyse);
    inspector.current = panes.at(-1);
    showPath(app, panes);
    return app.data.solidCobaltBelow.flatMap(row => row.tokens)
      .map(token => token.text).join('');
  }
  render();
  inspector.steps.pop();
  assert.match(render(), /12345/);
  approved.clear();
  assert.doesNotMatch(render(), /12345/);
});

test('folds only hide inputs and restore nested folds', () => {
  const view = { steps: [
    { id: 'value' }, { id: 'total', reverse: true },
    { id: 'cost' }, { id: 'rate' }
  ] };
  view.current = view.steps.at(-1);
  remember(view, view.steps);
  const names = () => arrange(view).map(row => row.id);
  const fold = id => chooseStep(view, view.visits.get(id), 'fold');
  assert.deepEqual(names(), ['total', 'cost', 'rate', 'value']);
  fold('cost');
  assert.equal(view.steps.at(-1).id, 'cost');
  view.current = view.steps.at(-1);
  fold('value');
  assert.deepEqual(names(), ['total', 'cost', 'value']);
  fold('total');
  assert.deepEqual(names(), ['total']);
  fold('total');
  view.current = view.steps.at(-1);
  fold('value');
  assert.deepEqual(names(), ['total', 'cost', 'value']);
  chooseStep(view, view.visits.get('rate'));
  assert.deepEqual(names(), ['total', 'cost', 'rate', 'value']);
  chooseStep(view, view.visits.get('total'), 'start');
  assert.deepEqual(view.steps.map(step => step.id), ['total']);
  assert.equal(view.steps[0].reverse, undefined);
});

test('shared inputs come after both callers regardless of the starting point', () => {
  const amount = { id: 'amount', links: [{ id: 'paid' }] };
  const paid = { id: 'paid', links: [] };
  const table = { id: 'payingVisitors', links: [{ id: 'paid' }, { id: 'amount' }] };
  const resolved = new Map([amount, paid, table].map(pane => [pane.id, pane]));
  for (const steps of [
    [amount, paid, { ...table, reverse: true }],
    [table, amount, paid],
    [paid, { ...amount, reverse: true }, { ...table, reverse: true }]
  ]) {
    const view = { steps };
    remember(view, steps);
    const rows = arrange(view, resolved);
    assert.deepEqual(rows.map(row => row.id), ['payingVisitors', 'amount', 'paid']);
    assert.deepEqual(rows.map(row => row.level), [0, 1, 2]);
    for (const row of rows) {
      for (const { lane, line } of row.rails) {
        if (line['data-joint'] === 'start') {
          assert.equal(lane, row.level);
        }
        else {
          assert(lane < row.level);
        }
      }
    }
  }
});

test('long paths keep the last indent and circular links terminate', () => {
  const steps = Array.from({ length: 7 }, (_, i) => ({ id: 'step' + i }));
  const view = { steps };
  remember(view, steps);
  const links = new Map(steps.map(step => [step.id, step]));
  links.set('step6', { links: [steps[0]] });
  const rows = arrange(view, links);
  assert.deepEqual(rows.map(row => row.id), steps.map(step => step.id));
  assert.deepEqual(rows.map(row => row.level), [0, 1, 2, 3, 3, 3, 3]);
  assert.equal(rows.at(-1).rails[0].line['data-joint'], 'stop');
});

test('the same graph folds identically across routes and starting points', () => {
  const paid = { id: 'paid' };
  const amount = { id: 'amount', links: [paid] };
  const table = { id: 'payingVisitors', links: [amount, paid] };
  const resolved = new Map([paid, amount, table].map(pane => [pane.id, pane]));
  for (const routes of [
    [[table, amount, paid]],
    [[table, amount], [table, paid]],
    [[amount, paid, { ...table, reverse: true }], [amount, paid]]
  ]) {
    const view = { current: paid };
    for (const steps of routes) {
      view.steps = steps;
      remember(view, steps);
    }
    const names = () => arrange(view, resolved).map(row => row.id);
    const all = ['payingVisitors', 'amount', 'paid'];
    assert.deepEqual(names(), all);
    chooseStep(view, view.visits.get('amount'), 'fold');
    assert.deepEqual(names(), all);
    assert.equal(view.steps.at(-1).id, 'paid');
    chooseStep(view, view.visits.get('payingVisitors'), 'fold');
    assert.deepEqual(names(), ['payingVisitors']);
    assert.equal(view.steps.at(-1).id, 'payingVisitors');
    view.current = table;
    chooseStep(view, view.visits.get('payingVisitors'), 'fold');
    assert.deepEqual(names(), all);
    assert.equal(view.visits.get('amount').closed, true);
  }
});

test('a shared branch disappears only when its final open route closes', () => {
  const steps = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
  const [a, b, c, d, e] = steps;
  const view = { current: e };
  for (const path of [[a, c], [a, b, d, e]]) {
    view.steps = path;
    remember(view, path);
  }
  const graph = new Map(steps.map(step => [step.id, step]));
  graph.set('c', { links: [d] });
  graph.set('e', { links: [a] });
  const names = () => arrange(view, graph).map(row => row.id);
  assert.deepEqual(names(), ['a', 'b', 'c', 'd', 'e']);
  chooseStep(view, view.visits.get('b'), 'fold');
  assert.deepEqual(names(), ['a', 'b', 'c', 'd', 'e']);
  chooseStep(view, view.visits.get('e'));
  assert.equal(view.visits.get('b').closed, true);
  chooseStep(view, view.visits.get('c'), 'fold');
  assert.deepEqual(names(), ['a', 'b', 'c']);
  assert.equal(view.steps.at(-1).id, 'c');
});
