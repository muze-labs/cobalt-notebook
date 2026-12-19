import { inInspector, tableView, tableItem, replaceTable } from './context.mjs';
import { setMarks, tableValue } from './data.mjs';

function between(start, end) {
  const first = Math.min(start, end);
  return Array.from({ length: Math.abs(end - start) + 1 }, (_, i) => first + i);
}

// A rectangle has both axes. Whole-row or whole-column selections
// expand to include the other axis in document order.
export function positions(view) {
  if (view.region) {
    const { start, end } = view.region;
    return {
      rows: between(start.row, end.row),
      columns: between(start.column, end.column)
    };
  }
  return {
    rows: view.targetColumns.length ? view.gridRows.map((_, i) => i) : view.targetRows,
    columns: view.targetRows.length
      ? view.gridColumns.slice(1).map((_, j) => j) : view.targetColumns
  };
}

function quote(value) {
  const text = String(value ?? '');
  return /["\t\n\r]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function clipboardText(value, rows, columns) {
  return rows.map(i => columns.map(j => quote(value.rows[i].cells[j]))
    .join('\t')).join('\n');
}

export function clearCells(value, rows, columns) {
  const next = structuredClone(value.rows);
  for (const i of rows) {
    for (const j of columns) {
      setMarks(next[i], value.columns[j].id);
      next[i].cells[j] = value.columns[j].type === 'text' ? '' : null;
    }
  }
  return tableValue(value.name, value.columns, next, value.automaticName, value.caption);
}

export async function editSelection(app, id, operation, element) {
  const state = app.runtime;
  const items = state.items;
  const item = tableItem(state, id);
  const view = tableView(app, id, element);
  if (!view?.selecting || !item || state.busy || state.mounting ||
      state.documents?.owner !== state.host.selectedWebId) {
    return;
  }
  const { rows, columns } = positions(view);
  if (!rows.length || !columns.length) {
    return;
  }
  const value = item.value;
  if (operation !== 'clear') {
    const text = clipboardText(value, rows, columns);
    const selection = view.selectionVersion;
    try {
      await navigator.clipboard.writeText(text);
    }
    catch {
      state.host.notify('Could not copy to the clipboard. Cells unchanged.');
      return;
    }
    if (operation === 'copy') {
      state.host.notify('Copied ' + rows.length * columns.length + ' cells.');
      return;
    }
    // A clipboard permission prompt can outlive the selection or document.
    if (state.items !== items || item.value !== value || state.busy ||
        state.mounting || tableView(app, id, element) !== view || view.selectionVersion !== selection ||
        state.documents?.owner !== state.host.selectedWebId) {
      state.host.notify('Copied. The selection changed, so cells were kept.');
      return;
    }
  }
  const cleared = clearCells(value, rows, columns);
  if (app.api.sameValue(value, cleared)) {
    return;
  }
  state.tableFocus = { id, inspector: inInspector(element), row: rows[0], column: columns[0] };
  replaceTable(app, item, cleared);
}
