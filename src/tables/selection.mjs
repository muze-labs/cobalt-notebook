import { updateInspectorTools } from './toolbar.mjs';
import { inInspector, tableId, tableView, tableItem, replaceTable } from './context.mjs';
import { positions, editSelection } from './ranges.mjs';
import { setMarks, tableValue } from './data.mjs';

export function pointAt(view, part, row, column) {
  // Header and gutter controls only identify one axis.
  const rows = part === 'row' || part === 'cell' ? [row] : [];
  const columns = part === 'column' || part === 'cell' ? [column] : [];
  targets(view, rows, columns);
  updateInspectorTools(view);
}

function targets(view, rows, columns) {
  view.targetRows = rows;
  view.targetColumns = columns;
  const count = view.gridColumns.length - 1;
  const key = columns.length ? view.gridColumns[columns[0] + 1].label : '';
  const row = rows.length > 1 ? rows.length + ' rows'
    : rows.length ? 'row ' + rows[0] : 'row';
  const column = columns.length > 1 ? columns.length + ' columns'
    : columns.length ? 'column ' + key : 'column';
  view.shrinkRow = { disabled: rows.length ? null : '',
    'aria-label': 'Remove ' + row, title: 'Remove ' + row };
  view.shrinkColumn = { disabled: columns.length && columns.length < count ? null : '',
    'aria-label': 'Remove ' + column, title: 'Remove ' + column };
}

function select(view, rows, columns, region = null) {
  targets(view, rows, columns);
  view.region = region;
  view.selectionVersion++;
  const range = positions(view);
  const selectedRows = new Set(range.rows);
  const selectedColumns = new Set(range.columns);
  const count = selectedRows.size * selectedColumns.size;
  view.selectionActions = {
    hidden: view.selecting ? null : '', disabled: count ? null : ''
  };
  for (const [j, header] of view.gridColumns.entries()) {
    if (j) {
      header.pick['aria-pressed'] = String(columns.includes(j - 1));
    }
  }
  for (const [i, row] of view.gridRows.entries()) {
    row.cells[0].pick['aria-pressed'] = String(rows.includes(i));
    for (const [j, cell] of row.cells.entries()) {
      if (j) {
        const picked = selectedRows.has(i) && selectedColumns.has(j - 1);
        cell.pick['aria-pressed'] = String(picked);
        cell.alignment['data-picked'] = picked ? '' : null;
      }
    }
  }
  view.selectMode.title = count ? count + ' selected' : 'Select cells, rows or columns';
  updateInspectorTools(view);
}

function coordinate(field) {
  const td = field.closest('td');
  return { row: td.parentElement.sectionRowIndex, column: td.cellIndex - 1 };
}

export function pickCell(view, button) {
  const end = coordinate(button);
  const start = view.region?.pending ? view.region.start : end;
  select(view, [], [], { start, end, pending: !view.region?.pending });
}

// A mouse can sweep the grid. Touch keeps native scrolling and uses
// the two-corner buttons instead. Preserve text selection during editing.
export async function sweep(app, view, event) {
  if (event.pointerType !== 'mouse') {
    return;
  }
  if (event.type === 'pointerup' || event.type === 'pointercancel') {
    view.dragStart = null;
    return;
  }
  const field = event.target.closest('[data-part=cell], .solid-cobalt-pick');
  const cell = field?.closest('td:not(:first-of-type)');
  if (event.type === 'pointerdown') {
    const allowed = view.selecting || field?.hasAttribute('readonly') || field?.type === 'checkbox';
    view.dragging = false;
    view.dragStart = allowed && cell && event.button === 0 ? coordinate(field) : null;
    return;
  }
  const start = view.dragStart;
  if (!start || !cell || event.buttons !== 1) {
    return;
  }
  const end = coordinate(field);
  if (end.row === start.row && end.column === start.column && !view.dragging) {
    return;
  }
  view.dragging = true;
  if (!view.selecting) {
    selectionMode(view, true);
  }
  if (view.region?.end.row !== end.row || view.region.end.column !== end.column) {
    select(view, [], [], { start, end });
    await app.binding.whenIdle();
    cell.querySelector('.solid-cobalt-pick').focus({ preventScroll: true });
  }
}

export async function rangeKey(app, view, event) {
  const field = event.target;
  const key = event.key;
  if (event.isComposing || event.altKey) {
    return;
  }
  if (view.selecting) {
    const command = event.ctrlKey || event.metaKey;
    const letter = key.toLowerCase();
    if (command && (letter === 'c' || letter === 'x')) {
      event.preventDefault();
      return editSelection(app, view.id, letter === 'x' ? 'cut' : 'copy', field);
    }
    if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault();
      return editSelection(app, view.id, 'clear', field);
    }
    if (key === 'Escape') {
      event.preventDefault();
      const grid = field.closest('.solid-cobalt-grid');
      const end = view.region?.end;
      selectionMode(view, false);
      await app.binding.whenIdle();
      const target = end && grid.querySelector('tbody').rows[end.row]
        .cells[end.column + 1].querySelector('[data-part=cell]');
      const fallback = grid.dataset.tableId ? '[data-part=cell], [data-part=column]'
        : '.solid-cobalt-grid-trigger';
      (target || grid.querySelector(fallback)).focus();
      return;
    }
  }
  const steps = { ArrowUp: [-1, 0], ArrowDown: [1, 0],
    ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  if (!Object.hasOwn(steps, key) || !field.closest('td:not(:first-of-type)')) {
    return;
  }
  event.preventDefault();
  const current = coordinate(field);
  const [dy, dx] = steps[key];
  const row = current.row + dy;
  const column = current.column + dx;
  const table = field.closest('table');
  const next = table.tBodies[0].rows[row]?.cells[column + 1];
  if (!next || column < 0) {
    return;
  }
  if (event.shiftKey) {
    const start = view.region?.start ?? current;
    if (!view.selecting) {
      selectionMode(view, true);
    }
    select(view, [], [], { start, end: { row, column } });
    await app.binding.whenIdle();
  }
  next.querySelector('.solid-cobalt-pick').focus();
}

export function selectionMode(view, enabled) {
  view.selecting = enabled;
  view.gridState['data-selecting'] = enabled ? '' : null;
  view.selectMode = { 'aria-pressed': String(enabled) };
  select(view, [], []);
}

export function toggleTarget(app, button, axis, index) {
  const id = tableId(button);
  const view = tableView(app, id, button);
  if (!view?.selecting) {
    return;
  }
  const rows = axis === 'row';
  const chosen = new Set(rows ? view.targetRows : view.targetColumns);
  if (chosen.has(index)) {
    chosen.delete(index);
  }
  else {
    chosen.add(index);
  }
  if (!rows && chosen.size === view.gridColumns.length - 1) {
    app.runtime.host.notify('Keep at least one column or hide the table.');
  }
  const positions = [...chosen].sort((a, b) => a - b);
  select(view, rows ? positions : [], rows ? [] : positions);
}

export function removeTargets(app, id, axis, element) {
  const state = app.runtime;
  const item = tableItem(state, id);
  const view = tableView(app, id, element);
  const byRow = axis === 'row';
  const indices = [...(byRow ? view.targetRows : view.targetColumns)];
  const { name, rows, columns } = item.value;
  if (!indices.length || (!byRow && indices.length >= columns.length)) {
    return;
  }
  if (state.busy || state.mounting || state.documents?.owner !== state.host.selectedWebId) {
    return;
  }
  const removed = new Set(indices);
  const keep = (_, index) => !removed.has(index);
  const remaining = byRow ? rows.filter(keep)
    : structuredClone(rows);
  if (!byRow) {
    for (const row of remaining) {
      for (const index of removed) {
        setMarks(row, columns[index].id);
      }
      row.cells = row.cells.filter(keep);
    }
  }
  const value = tableValue(name, byRow ? columns : columns.filter(keep),
    remaining, item.value.automaticName, item.value.caption);
  state.tableFocus = {
    id, inspector: inInspector(element),
    row: Math.min(view.targetRows[0] ?? 0, remaining.length - 1),
    column: Math.min(view.targetColumns[0] ?? 0, value.columns.length - 1)
  };
  replaceTable(app, item, value);
}
