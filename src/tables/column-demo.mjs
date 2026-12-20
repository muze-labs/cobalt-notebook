import { grid } from './view.mjs';
import { weekendColumns, computedSteps } from './computed-weekend.mjs';

// Two weekend examples share the same grid and Inspector. The first
// records its reads. The second binds a named function to each column.
export function showColumnDemo(app, plan, outputs, off) {
  const view = app.data.solidCobaltBody;
  const state = app.runtime;
  const previous = state.columnDemo;
  if (previous) {
    clear(previous);
    state.columnDemo = null;
  }
  const index = plan.rules.findIndex(rule => rule.name === 'cellSteps');
  const steps = outputs[index]?.table;
  const definition = plan.rules.find(rule => rule.name === 'byNight');
  const sales = state.items.find(item =>
    item.kind === 'table' && item.value.name === 'sales');
  const output = plan.rules.find(rule => rule.name === 'payingVisitors');
  const columns = weekendColumns(output, plan.rules);
  const result = output && view.find(item => item.definition === output.id);
  // Only these two projections share a row order. If either is replaced
  // with an unrelated expression, leave the regular table in place.
  const paired = output?.text === 'return $.byNight.map(night => night.values)' &&
    plan.rules[index]?.text === 'return $.byNight.flatMap((night, resultRow) =>\n' +
      '  night.steps.map(step => ({...step, resultRow})))';
  if (result) {
    const offer = off && sales && (columns || (definition && paired));
    result.columnRun = { hidden: offer ? null : '' };
  }
  if (!sales || !result || result.gridState.hidden !== null) {
    return;
  }
  // An empty selection carries no keys. The three known functions
  // still describe the headings, even when every sale needs attention.
  const table = outputs[plan.rules.indexOf(output)]?.table;
  const empty = columns && table?.cells.length === 0;
  let entries;
  if (empty) {
    const keys = columns.map(fn => ({ key: fn.name }));
    result.gridColumns = grid(output.name, keys, []).gridColumns;
    entries = [];
  }
  else if (columns) {
    const check = plan.rules.findIndex(rule => rule.name === 'checks');
    entries = computedSteps(columns, table, output, outputs[check]?.table,
      sales.value.rows.length, plan.rules.find(rule =>
        rule.name === 'valid' && rule.isFunction));
  }
  else if (paired && definition &&
      steps?.columns.join() === 'sourceRow,key,rule,worked,inputs,resultRow') {
    entries = steps.cells.map(([i, key, rule, worked, inputs, j]) => ({
      i, j, key, rule, worked, inputs: typeof inputs === 'string' ? inputs.split(' ') : []
    }));
  }
  if (!empty && !entries?.length) {
    return;
  }
  const source = view.find(item => item.id === sales.id);
  if (!source) {
    return;
  }
  const demo = {
    sales, source, result, columns, steps: [], marked: [],
    definition: columns ? output.id : definition.id
  };
  state.columnDemo = demo;
  if (columns) {
    state.calculations.outcomes.set(output.id,
      'From Ticket sales · ' + result.gridRows.length + ' rows');
    result.gridState['data-computed'] = '';
    result.gridName = '';
    result.captionField = { hidden: null, 'data-placeholder': 'Table caption' };
    const [day] = result.gridColumns;
    day.pickLabel = 'ƒx';
    day.pick = { 'aria-label': 'Inspect rows from Ticket sales' };
    demo.labels = new Map();
    for (const header of result.gridColumns) {
      header.heading = {
        hidden: null, 'data-part': 'computed-label',
        'data-column': header.pickIndex, 'data-placeholder': header.key,
        'aria-label': 'Heading for ' + header.key
      };
    }
    mountLabels(app, demo);
  }
  for (const entry of entries) {
    const { i, j, key, rule, worked } = entry;
    const row = sales.value.rows[i];
    const column = result.gridColumns.findIndex(item => item.key === key);
    const cells = result.gridRows[j]?.cells;
    if (!Number.isInteger(i) || !Number.isInteger(j) || !row || !cells?.[column] ||
        typeof rule !== 'string' || typeof worked !== 'string') {
      continue;
    }
    const cell = cells[column];
    const day = cells[0].display || 'Unnamed day';
    const step = { ...entry, column, cell, day, rowId: row.id };
    demo.steps.push(step);
    cell.alignment['data-step'] = '';
    cell.pickLabel = cell.display;
    cell.pick.title = 'Press Enter to inspect this calculation.';
    cell.pick['aria-description'] = cell.pick.title;
    cell.pick['aria-label'] = 'Explain ' + day + ' ' + key + ' · ' + cell.display;
  }
  markReturnCell(app);
  if (empty || demo.steps.length) {
    result.gridState['data-columns'] = '';
    source.gridState['data-sales'] = '';
  }
}

async function mountLabels(app, demo) {
  await app.binding.whenIdle();
  const state = app.runtime;
  const module = state.modules.get('table');
  if (state.columnDemo !== demo || !module) {
    return;
  }
  const fields = app.container.querySelectorAll(
    '.solid-cobalt-blocks [data-computed] :is([data-part=computed-label], caption [data-part])');
  const definitions = app.api.definitions(state.items);
  for (const field of fields) {
    const fn = demo.columns[field.dataset.column];
    const id = fn?.id ?? demo.definition;
    const property = fn ? 'columnLabel' : 'caption';
    const entry = definitions.find(item => item.id === id);
    const fragment = entry.value[property] ?? { text: fn?.name ?? '', annotations: [] };
    const editor = module.editTableText(field, fragment);
    demo.labels.set(field, { id, property, editor });
  }
  if (fields.length) {
    demo.navigation = module.navigation(fields[0].closest('[data-computed]'),
      state, field => demo.labels.get(field)?.editor);
  }
}

export function editLabel(app, field, fragment) {
  const state = app.runtime;
  const demo = state.columnDemo;
  if (!demo?.labels?.has(field) || state.documents.owner !== state.host.selectedWebId) {
    return;
  }
  const { id, property } = demo.labels.get(field);
  const changed = [];
  const label = app.api.validateFragment(fragment);
  for (const item of state.items) {
    const entry = (item.definition ?? item.id) === id ? item
      : item.retained?.find(rule => rule.id === id);
    if (entry && !app.api.sameValue(entry.value[property], label)) {
      entry.value = { ...entry.value, [property]: label };
      changed.push(item);
    }
  }
  if (!changed.length) {
    return;
  }
  // Heading and caption edits are presentation only. Leave the calculation plan
  // and the live Cobalt selection alone while the author types.
  const typing = demo.lastLabel === field;
  demo.lastLabel = field;
  if (changed.length === 1) {
    state.timeline.record(changed[0].id, changed[0], typing);
  }
  else {
    state.timeline.recordDocument(app.api.snapshot(state.items), demo.result.id, typing);
  }
  app.actions.solidCobaltUndoState();
  app.actions.solidCobaltStore();
}

function unmark(demo) {
  for (const cell of demo.marked) {
    cell.alignment['data-input'] = null;
  }
  demo.marked = [];
  if (demo.selected) {
    demo.selected.cell.pick['aria-pressed'] = 'false';
  }
  demo.selected = null;
  demo.links = [];
}

export function clearColumnSelection(app) {
  const demo = app.runtime.columnDemo;
  if (demo?.selected) {
    unmark(demo);
  }
  if (app.data.solidCobaltColumnDetail.length) {
    app.data.solidCobaltColumnDetail = [];
  }
}

export function releaseLabels(demo) {
  for (const { editor } of demo?.labels?.values() ?? []) {
    editor.destroy();
  }
  demo?.labels?.clear();
}

function clear(demo) {
  releaseLabels(demo);
  unmark(demo);
  if (demo.returnCell) {
    demo.returnCell.alignment['data-return'] = null;
  }
  demo.source.gridState['data-sales'] = null;
  demo.result.gridState['data-columns'] = null;
  demo.result.gridState['data-computed'] = null;
  if (demo.columns) {
    demo.result.captionField = { hidden: '' };
  }
  for (const step of demo.steps) {
    step.cell.alignment['data-step'] = null;
  }
}

// Follow only the reads of this expression. The reader can follow a
// calculated input in turn to see which cells that expression used.
function directInputs(demo, step) {
  const links = [];
  for (const path of step.inputs) {
    const [table, key] = path.split('.');
    if (table === 'row') {
      const prior = demo.steps.find(other =>
        other.j === step.j && other.key === key);
      if (prior) {
        links.push({ table: 'Paying visitors', key, step: prior, cell: prior.cell });
      }
    }
    if (table === 'sales') {
      const column = demo.sales.value.columns.findIndex(item => item.key === key);
      const cell = demo.source.gridRows[step.i]?.cells[column + 1];
      if (column >= 0 && cell) {
        links.push({ table: 'Ticket sales', key, column, cell });
      }
    }
  }
  return links;
}

// The demo records reads in evaluation order. Only link the two known
// arithmetic rules when the recorded expression agrees with those reads.
// Equal numbers can refer to different cells, even within one equation.
function equation(step, links) {
  if (step.invalid) {
    return { equation: step.worked, operands: [] };
  }
  if (step.fn && step.key !== 'day' && links.length &&
      links.length === step.inputs.length) {
    const unit = step.key === 'amount' ? '€' : '';
    const operands = links.map((link, index) => ({
      ...link, after: index === 0 && step.operator
        ? ' ' + step.operator + ' ' : ' = ' + unit + step.worked
    }));
    return { equation: '', operands };
  }
  const paths = step.inputs.join(' ');
  let operator;
  if (step.rule === 'sale.visits - sale.free' &&
      paths === 'sales.visits sales.free') {
    operator = ' − ';
  }
  if (step.rule === 'Math.round(row.paid * sale.price * 100) / 100' &&
      paths === 'row.paid sales.price') {
    operator = ' × ';
  }
  if (operator && links.length === 2) {
    const [left, right] = links;
    const prefix = left.value + operator + right.value;
    if (step.worked.startsWith(prefix + ' = ')) {
      return {
        equation: '',
        operands: [
          { ...left, after: operator },
          { ...right, after: step.worked.slice(prefix.length) }
        ]
      };
    }
  }
  return { equation: step.worked, operands: [] };
}

function columnDetail(demo, step, depth) {
  const current = step === demo.selected;
  const links = directInputs(demo, step).map(link => {
    const { table, key, cell } = link;
    if (current) {
      demo.marked.push(cell);
      cell.alignment['data-input'] = '';
    }
    const value = key === 'price' ? '€' + cell.display : cell.display;
    const index = String(demo.links.length);
    demo.links.push({ ...link, depth, sourceRow: step.i });
    return {
      label: table + ' · ' + key, value, index,
      attributes: { 'aria-label': value + ' · ' + table + ' · ' + key }
    };
  });
  return {
    title: step.day + ' · ' + step.key,
    ...equation(step, links),
    body: { hidden: current && !step.fn ? null : '' },
    rule: step.fn ? '' : step.rule, links, definition: demo.definition
  };
}

// The third example adds row context to the regular function editor.
// Leave it mounted when a partial edit temporarily has no result.
export function presentColumn(app, view) {
  const demo = app.runtime.columnDemo;
  const chain = view.steps.map(({ column }) => demo?.steps.find(item =>
    item.rowId === column.rowId && item.key === column.key));
  if (chain.some(step => !step)) {
    clearColumnSelection(app);
    if (view.steps.at(-1).column.fn) {
      return [];
    }
    app.data.solidCobaltTrail = [];
    app.data.solidCobaltColumnDetail = [{
      title: 'No calculation available for this cell', rule: '', equation: '',
      operands: [], links: [], body: { hidden: '' }
    }];
    return;
  }
  unmark(demo);
  demo.selected = chain.at(-1);
  demo.selected.cell.pick['aria-pressed'] = 'true';
  const details = chain.map((step, depth) =>
    columnDetail(demo, step, depth));
  app.data.solidCobaltColumnDetail = details;
  if (!demo.columns) {
    app.data.solidCobaltTrail = chain.slice(0, -1).map((step, index) =>
      ({ id: String(index), name: details[index].title }));
    return;
  }
  return details.at(-1).links.map(({ index, value }) => {
    const link = demo.links[index];
    const kind = link.step ? 'Column calculation' : link.table;
    return { path: link.key, operand: index, use: kind + ' · ' + value };
  });
}

function columnPosition(step) {
  return { rowId: step.rowId, key: step.key, fn: Boolean(step.fn) };
}

// Editing a function can replace every button. Use sale identity
// and column key to find the original example after recalculation.
export function exampleButton(app, column) {
  const step = app.runtime.columnDemo?.steps.find(item =>
    item.rowId === column.rowId && item.key === column.key);
  if (step) {
    const body = app.container.querySelector('.solid-cobalt-blocks [data-columns] tbody');
    return body?.rows[step.j]?.cells[step.column]?.querySelector('button');
  }
}

function cellStep(demo, td) {
  return demo?.steps.find(item =>
    item.j === td.parentElement.sectionRowIndex && item.column === td.cellIndex);
}

export function markReturnCell(app, field) {
  const { columnDemo: demo, inspector } = app.runtime;
  if (!demo) {
    return;
  }
  if (demo.returnCell) {
    demo.returnCell.alignment['data-return'] = null;
    demo.returnCell = null;
  }
  if (!inspector) {
    return;
  }
  if (field) {
    const td = field.closest('td[data-step]');
    const step = td && cellStep(demo, td);
    inspector.pageColumn = step && columnPosition(step);
  }
  const column = inspector.pageColumn;
  if (column) {
    const step = demo.steps.find(item =>
      item.rowId === column.rowId && item.key === column.key);
    demo.returnCell = step?.cell;
  }
  else if (inspector.pageFocus?.matches('[data-sales] [data-part=cell]')) {
    const td = inspector.pageFocus.closest('td');
    demo.returnCell = demo.source.gridRows[td.parentElement.sectionRowIndex]?.cells[td.cellIndex];
  }
  if (demo.returnCell) {
    demo.returnCell.alignment['data-return'] = '';
  }
}

export function inspectStep(app, td) {
  const demo = app.runtime.columnDemo;
  const step = cellStep(demo, td);
  if (step) {
    const id = step.fn?.id ?? demo.definition;
    const button = td.querySelector('button');
    if (!app.runtime.narrow && demo.columns) {
      button.focus({ preventScroll: true });
    }
    return app.actions.solidCobaltExplore(id, button, {
      id: demo.result.id, column: columnPosition(step)
    });
  }
}

export const columnCommands = {
  async solidCobaltFollowInput(element, index) {
    const demo = this.runtime.columnDemo;
    const link = demo?.links?.[index];
    const view = this.runtime.inspector;
    if (!link || !demo.selected || !view?.steps[0]?.column) {
      return;
    }
    if (link.step) {
      this.runtime.timeline.finish();
      const id = link.step.fn?.id ?? demo.definition;
      view.steps.length = link.depth + 1;
      view.steps.push({ id, column: columnPosition(link.step) });
      await this.actions.solidCobaltInspectRefresh(true);
      if (!this.runtime.narrow && this.runtime.inspector === view) {
        const selected = this.container.querySelector(
          '.solid-cobalt-grid[data-columns] td[data-step] [aria-pressed=true]');
        selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      return;
    }
    const block = this.container.querySelector(
      '.solid-cobalt-blocks [data-block-id="' + CSS.escape(demo.source.id) + '"]');
    const cell = block?.querySelector('tbody')?.rows[link.sourceRow]
      ?.cells[link.column + 1];
    if (this.runtime.narrow) {
      await this.actions.solidCobaltFold('inspector');
    }
    else if (this.data.solidCobaltSide['data-expanded'] === '') {
      this.commands.call('solidCobaltExpandInspector');
      await this.binding.whenIdle();
    }
    const field = cell?.querySelector('[data-part=cell]:not([hidden])');
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center', inline: 'nearest' });
  },
  solidCobaltTableRule(element) {
    const demo = this.runtime.columnDemo;
    if (demo?.columns) {
      return this.actions.solidCobaltExplore(demo.definition, element);
    }
  },
  solidCobaltColumnRules(element, id) {
    return this.actions.solidCobaltExplore(id);
  }
};
