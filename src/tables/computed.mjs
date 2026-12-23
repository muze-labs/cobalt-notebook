import { grid } from './view.mjs';
import { tableId } from './context.mjs';
import { projection, describeRows, formatValue } from './projection.mjs';

function heading(items, block, fallback) {
  const prior = items.slice(0, items.indexOf(block));
  return prior.findLast(item => item.kind === 'heading')?.value.text || fallback;
}

// A notebook may supply explicit input paths alongside its result.
// Both projections must use the same parent and keep its row order.
function recorded(output, plan, outputs, items) {
  const parent = /^return \$\.(\w+)\.map\((\w+) => \2\.values\)$/.exec(output.text);
  if (!parent) {
    return;
  }
  const definition = plan.rules.find(item => item.name === parent[1]);
  const index = plan.rules.findIndex(rule => {
    const pair = /^return \$\.(\w+)\.flatMap\(\((\w+), resultRow\) =>\s*\2\.steps\.map\(step => \(\{\.\.\.step, resultRow\}\)\)\)$/.exec(rule.text);
    return pair && pair[1] === parent[1];
  });
  if (!definition || index < 0) {
    return;
  }
  const table = outputs[index]?.table;
  const reads = outputs[plan.rules.indexOf(definition)]?.local;
  const sources = items.filter(item => item.kind === 'table' &&
    (!reads || reads.includes(item.value.name)));
  if (sources.length !== 1) {
    return;
  }
  const source = sources[0].value.name;
  const entries = [];
  if (table?.columns.join() === 'sourceRow,key,rule,worked,inputs,resultRow') {
    for (const [i, key, rule, worked, paths, j] of table.cells) {
      const inputs = typeof paths === 'string' ? paths.split(' ').map(path =>
        path.startsWith(source + '.') ? 'source.' + path.slice(source.length + 1) : path) : [];
      entries.push({ i, j, key, rule, worked, inputs });
    }
  }
  return { definition: definition.id, source, entries };
}

export function showComputedTables(app, plan, outputs, off) {
  const state = app.runtime;
  for (const table of state.computedTables?.values() ?? []) {
    clear(table);
  }
  state.computedTables = new Map();
  const resultFor = name => outputs[plan.rules.findIndex(rule => rule.name === name)]?.table;
  for (const block of state.items) {
    if (block.kind !== 'calculation' || block.view !== 'table') {
      continue;
    }
    const output = plan.rules.find(rule => rule.id === (block.definition ?? block.id));
    if (!output) {
      continue;
    }
    const view = app.data.solidCobaltBody;
    const result = view.find(item => item.id === block.id);
    if (!result) {
      continue;
    }
    const mapping = projection(output, plan.rules) ?? recorded(output, plan, outputs, state.items);
    const input = mapping && state.items.find(item =>
      item.kind === 'table' && item.value.name === mapping.source);
    result.columnRun = { hidden: off && input ? null : '' };
    if (!input || result.gridState.hidden !== null) {
      continue;
    }
    const source = view.find(item => item.id === input.id);
    const outcome = outputs[plan.rules.indexOf(output)];
    const data = outcome?.table;
    if (!source || !data) {
      continue;
    }
    const { columns } = mapping;
    const settings = resultFor(output.name + 'View');
    const entries = columns
      ? describeRows(columns, input.value, data, settings, resultFor, outcome.explanations)
      : mapping.entries;
    const empty = columns && !data.cells.length && !input.value.rows.length;
    if (empty) {
      result.gridColumns = grid(output.name, columns, []).gridColumns;
    }
    else if (!entries.length) {
      continue;
    }
    const table = {
      input, source, result, columns, settings, steps: [], marked: [], links: [],
      sourceTitle: heading(state.items, input, mapping.source),
      title: heading(state.items, block, output.name),
      definition: mapping.definition ?? output.id
    };
    state.computedTables.set(result.id, table);
    bindTable(app, table, entries);
  }
  markReturnCell(app);
}

function bindTable(app, table, entries) {
  const { columns, source, result, input } = table;
  if (columns) {
    app.runtime.calculations.outcomes.set(table.definition,
      'From ' + table.sourceTitle + ' · ' + result.gridRows.length + ' rows');
    result.gridState['data-computed'] = '';
    result.gridName = '';
    result.captionField = { hidden: null, 'data-placeholder': 'Table caption' };
    const [first] = result.gridColumns;
    first.pickLabel = 'ƒx';
    first.pick = { 'aria-label': 'Inspect rows from ' + table.sourceTitle };
    table.labels = new Map();
    for (const header of result.gridColumns) {
      header.heading = {
        hidden: null, 'data-part': 'computed-label',
        'data-column': header.pickIndex, 'data-placeholder': header.key,
        'aria-label': 'Heading for ' + header.key
      };
    }
    mountLabels(app, table);
  }
  for (const entry of entries) {
    const { i, j, key, rule, worked } = entry;
    const row = input.value.rows[i];
    const column = result.gridColumns.findIndex(item => item.key === key);
    const cells = result.gridRows[j]?.cells;
    if (!Number.isInteger(i) || !Number.isInteger(j) || !row || !cells?.[column] ||
        typeof rule !== 'string' || typeof worked !== 'string') {
      continue;
    }
    const cell = cells[column];
    const label = cells[0].display || 'Row ' + (j + 1);
    table.steps.push({ ...entry, column, cell, label, rowId: row.id, block: result.id });
    cell.alignment['data-step'] = '';
    cell.pickLabel = cell.display;
    cell.pick.title = 'Press Enter to inspect this calculation.';
    cell.pick['aria-description'] = cell.pick.title;
    cell.pick['aria-label'] = 'Explain ' + label + ' ' + key + ' · ' + cell.display;
  }
  result.gridState['data-columns'] = '';
  source.gridState['data-input-table'] = '';
}

function gridBlock(app, id) {
  return app.container.querySelector('.solid-cobalt-blocks [data-block-id="' +
    CSS.escape(id) + '"]');
}

async function mountLabels(app, projectionView) {
  await app.binding.whenIdle();
  const state = app.runtime;
  const module = state.modules.get('table');
  if (state.computedTables.get(projectionView.result.id) !== projectionView || !module) {
    return;
  }
  const fields = gridBlock(app, projectionView.result.id)?.querySelectorAll(
    '[data-computed] :is([data-part=computed-label], caption [data-part])') ?? [];
  const definitions = app.api.definitions(state.items);
  for (const field of fields) {
    const fn = projectionView.columns[field.dataset.column];
    const id = fn?.id ?? projectionView.definition;
    const property = fn ? 'columnLabel' : 'caption';
    const entry = definitions.find(item => item.id === id);
    const fragment = entry.value[property] ?? { text: fn?.key ?? '', annotations: [] };
    const editor = module.editTableText(field, fragment, state.reader);
    projectionView.labels.set(field, { id, property, editor });
  }
  if (fields.length) {
    projectionView.navigation = module.navigation(fields[0].closest('[data-computed]'),
      state, field => projectionView.labels.get(field)?.editor);
  }
}

export function editLabel(app, field, fragment) {
  const state = app.runtime;
  const projectionView = state.computedTables?.get(tableId(field));
  if (!projectionView?.labels?.has(field) || state.documents.owner !== state.host.selectedWebId) {
    return;
  }
  const { id, property } = projectionView.labels.get(field);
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
  const typing = projectionView.lastLabel === field;
  projectionView.lastLabel = field;
  if (changed.length === 1) {
    state.timeline.record(changed[0].id, changed[0], typing);
  }
  else {
    state.timeline.recordDocument(app.api.snapshot(state.items), projectionView.result.id, typing);
  }
  app.actions.solidCobaltUndoState();
  app.actions.solidCobaltStore();
}

function unmark(projectionView) {
  for (const cell of projectionView.marked) {
    cell.alignment['data-input'] = null;
  }
  projectionView.marked = [];
  if (projectionView.selected) {
    projectionView.selected.cell.pick['aria-pressed'] = 'false';
  }
  projectionView.selected = null;
  projectionView.links = [];
}

export function clearColumnSelection(app) {
  for (const projectionView of app.runtime.computedTables?.values() ?? []) {
    if (projectionView.selected) {
      unmark(projectionView);
    }
  }
  if (app.data.solidCobaltColumnDetail.length) {
    app.data.solidCobaltColumnDetail = [];
  }
}

export function releaseLabels(projectionView) {
  for (const { editor } of projectionView?.labels?.values() ?? []) {
    editor.destroy();
  }
  projectionView?.labels?.clear();
}

function clear(projectionView) {
  releaseLabels(projectionView);
  unmark(projectionView);
  if (projectionView.returnCell) {
    projectionView.returnCell.alignment['data-return'] = null;
  }
  projectionView.source.gridState['data-input-table'] = null;
  projectionView.result.gridState['data-columns'] = null;
  projectionView.result.gridState['data-computed'] = null;
  if (projectionView.columns) {
    projectionView.result.captionField = { hidden: '' };
  }
  for (const step of projectionView.steps) {
    step.cell.alignment['data-step'] = null;
  }
}

// Follow only the reads of this expression. The reader can follow a
// calculated input in turn to see which cells that expression used.
function directInputs(projectionView, step) {
  const links = [];
  for (const path of step.inputs) {
    const [table, key] = path.split('.');
    if (table === 'row') {
      const prior = projectionView.steps.find(other =>
        other.j === step.j && other.key === key);
      if (prior) {
        links.push({ table: projectionView.title, key, step: prior, cell: prior.cell });
      }
    }
    if (table === 'source') {
      const column = projectionView.input.value.columns.findIndex(item => item.key === key);
      const cell = projectionView.source.gridRows[step.i]?.cells[column + 1];
      if (column >= 0 && cell) {
        links.push({ table: projectionView.sourceTitle, key, column, cell });
      }
    }
  }
  return links;
}

// Some notebooks supply the worked text with their ordered input paths.
// Only split it into clickable operands if both displayed values agree.
function equation(step, links, settings) {
  if (step.invalid || step.fn?.copied || !links.length ||
      links.length !== step.inputs.length) {
    return { equation: step.worked, operands: [] };
  }
  if (step.fn) {
    const result = formatValue(settings, step.key, step.worked);
    const operands = links.map((link, index) => ({
      ...link, after: index === 0 && step.operator
        ? ' ' + step.operator + ' ' : ' = ' + result
    }));
    return { equation: '', operands };
  }
  if (links.length === 2) {
    for (const operator of [' + ', ' − ', ' × ', ' ÷ ']) {
      const prefix = links[0].value + operator + links[1].value + ' = ';
      if (step.worked.startsWith(prefix)) {
        return { equation: '', operands: [
          { ...links[0], after: operator },
          { ...links[1], after: ' = ' + step.worked.slice(prefix.length) }
        ] };
      }
    }
  }
  return { equation: step.worked, operands: [] };
}

function columnDetail(projectionView, step, depth) {
  const current = step === projectionView.selected;
  const links = directInputs(projectionView, step).map(link => {
    const { table, key, cell } = link;
    if (current) {
      projectionView.marked.push(cell);
      cell.alignment['data-input'] = '';
    }
    const value = formatValue(projectionView.settings, key, cell.display);
    const index = String(projectionView.links.length);
    projectionView.links.push({ ...link, depth, sourceRow: step.i });
    return {
      label: table + ' · ' + key, value, index,
      attributes: { 'aria-label': value + ' · ' + table + ' · ' + key }
    };
  });
  return {
    title: step.label + ' · ' + step.key,
    ...equation(step, links, projectionView.settings),
    body: { hidden: current && !step.fn ? null : '' },
    rule: step.fn ? '' : step.rule, links, usesCount: links.length,
    definition: projectionView.definition
  };
}

// Add row context to the regular function editor.
// Leave it mounted when a partial edit temporarily has no result.
export function presentColumn(app, view) {
  const example = view.steps.at(-1).column;
  const projectionView = app.runtime.computedTables?.get(example.block);
  const chain = example.fn ? [exampleStep(projectionView, example)]
    : view.steps.map(({ column }) => exampleStep(projectionView, column));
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
  clearColumnSelection(app);
  projectionView.selected = chain.at(-1);
  projectionView.selected.cell.pick['aria-pressed'] = 'true';
  const details = chain.map((step, depth) =>
    columnDetail(projectionView, step, example.fn ? view.steps.length - 1 : depth));
  app.data.solidCobaltColumnDetail = details;
  if (!projectionView.columns) {
    app.data.solidCobaltTrail = chain.slice(0, -1).map((step, index) =>
      ({ id: String(index), name: details[index].title }));
    return;
  }
  return details.at(-1).links.map(({ index, value }) => {
    const link = projectionView.links[index];
    const kind = link.step ? 'Column calculation' : link.table;
    return {
      path: link.key, operand: index, definition: link.step?.fn?.id,
      use: kind + ' · ' + value
    };
  });
}

export function exampleStep(table, column) {
  return table?.steps.find(item =>
    item.rowId === column.rowId && item.key === column.key);
}

export function explanationLinks(app, column) {
  if (!column) {
    return [];
  }
  const table = app.runtime.computedTables?.get(column.block);
  const step = exampleStep(table, column);
  const type = step?.type;
  const links = [];
  if (type?.id) {
    const use = type.error ? 'Explanation failed · ' + type.error
      : step.inputs.length ? 'Explains this calculation'
      : 'No explanation for this expression';
    links.push({ path: type.name, id: type.id, use });
  }
  if (type?.view) {
    const use = type.id ? 'Calculation types and units' : 'Missing analyser · ' + type.name;
    links.push({ ...type.view, use });
  }
  return links;
}

function columnPosition(step) {
  return { block: step.block, rowId: step.rowId, key: step.key, fn: Boolean(step.fn) };
}

// Editing a function can replace every button. Use row identity
// and column key to find the original example after recalculation.
export function exampleButton(app, column) {
  const step = exampleStep(app.runtime.computedTables?.get(column.block), column);
  if (step) {
    const body = gridBlock(app, column.block)?.querySelector('[data-columns] tbody');
    return body?.rows[step.j]?.cells[step.column]?.querySelector('button');
  }
}

function cellStep(projectionView, td) {
  return projectionView?.steps.find(item =>
    item.j === td.parentElement.sectionRowIndex && item.column === td.cellIndex);
}

export function markReturnCell(app, field) {
  const { computedTables, inspector } = app.runtime;
  for (const table of computedTables?.values() ?? []) {
    if (table.returnCell) {
      table.returnCell.alignment['data-return'] = null;
      table.returnCell = null;
    }
  }
  const target = field ?? inspector?.pageFocus;
  if (!inspector || !target) {
    return;
  }
  const id = tableId(target);
  const projectionView = computedTables?.get(field ? id : inspector.pageColumn?.block ?? id)
    ?? [...(computedTables?.values() ?? [])].find(item => item.source.id === id);
  if (field) {
    inspector.pageColumn = null;
  }
  if (!projectionView) {
    return;
  }
  if (field) {
    const td = field.closest('td[data-step]');
    const step = td && cellStep(projectionView, td);
    inspector.pageColumn = step && columnPosition(step);
  }
  const column = inspector.pageColumn;
  if (column) {
    const step = projectionView.steps.find(item =>
      item.rowId === column.rowId && item.key === column.key);
    projectionView.returnCell = step?.cell;
  }
  else if (inspector.pageFocus?.matches('[data-input-table] [data-part=cell]')) {
    const td = inspector.pageFocus.closest('td');
    projectionView.returnCell = projectionView.source.gridRows[td.parentElement.sectionRowIndex]?.cells[td.cellIndex];
  }
  if (projectionView.returnCell) {
    projectionView.returnCell.alignment['data-return'] = '';
  }
}

export function inspectStep(app, td) {
  const projectionView = app.runtime.computedTables?.get(tableId(td));
  const step = cellStep(projectionView, td);
  if (step) {
    const id = step.fn?.id ?? projectionView.definition;
    const button = td.querySelector('button');
    if (projectionView.columns) {
      button.focus({ preventScroll: true });
    }
    return app.actions.solidCobaltExplore(id, button, {
      id: projectionView.result.id, column: columnPosition(step)
    });
  }
}

export const columnCommands = {
  async solidCobaltFollowInput(element, index) {
    const view = this.runtime.inspector;
    const projectionView = this.runtime.computedTables?.get(view?.steps.at(-1)?.column?.block);
    const link = projectionView?.links?.[index];
    if (!link || !projectionView.selected || !view?.steps.at(-1)?.column) {
      return;
    }
    if (link.step) {
      this.runtime.timeline.finish();
      const id = link.step.fn?.id ?? projectionView.definition;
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
    const block = gridBlock(this, projectionView.source.id);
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
    const projectionView = this.runtime.computedTables?.get(tableId(element));
    if (projectionView?.columns) {
      return this.actions.solidCobaltExplore(projectionView.definition, element);
    }
  },
  solidCobaltColumnRules(element, id) {
    return this.actions.solidCobaltExplore(id);
  }
};
