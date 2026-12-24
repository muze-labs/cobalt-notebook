import { sameValue } from '../history/edits.mjs';

function cell(value, column, i, j, editable) {
  const type = editable || value === null ? column.type : typeof value;
  const checkbox = type === 'boolean';
  const position = {
    'data-part': 'cell', 'data-row': String(i), 'data-column': String(j),
    'aria-label': column.key + ' · row ' + i
  };
  return {
    pickLabel: editable ? String(value ?? (checkbox ? '—' : '')) : '',
    pick: { 'aria-label': 'Select ' + position['aria-label'], 'aria-pressed': 'false' },
    display: checkbox ? '' : String(value ?? ''),
    alignment: { 'data-numeric': checkbox || type === 'number' ? '' : null },
    rich: editable && type === 'text' ? { ...position, role: 'textbox', hidden: null } : { hidden: '' },
    textField: editable && type === 'number' ? {
      ...position, hidden: null, readonly: '', value: String(value ?? ''),
      inputmode: type === 'number' ? 'decimal' : null
    } : { hidden: '' },
    field: checkbox ? {
      ...position, hidden: null, type: 'checkbox',
      checked: value === true ? '' : null,
      unknown: value === null,
      title: value === null ? 'Unknown' : String(value),
      disabled: editable ? null : ''
    } : { hidden: '' }
  };
}

// Both sources share the same grid. Only authored data gets input fields.
export function grid(name, columns, rows, editable = false) {
  const hidden = editable ? null : '';
  const headers = columns.map(({ key, type }, index) => {
    return {
      key, type, label: key,
      pickIndex: String(index), pickLabel: editable ? key : '',
      pick: { 'aria-label': 'Select column ' + key, 'aria-pressed': 'false' },
      heading: { hidden, 'data-column': String(index), 'data-placeholder': key,
        'data-part': editable ? 'column' : null,
        'aria-label': 'Column ' + (index + 1) + ' name' },
    };
  });
  if (editable) {
    headers.unshift({ label: '', heading: { hidden: '' } });
  }
  return {
    gridState: { hidden: null, 'aria-label': name + (editable ? '' : ' · Read only') },
    gridName: editable ? '' : name,
    captionField: { hidden, 'data-placeholder': name },
    gridColumns: headers,
    gridRows: rows.map((row, i) => {
      const cells = row.cells.map((value, j) => cell(value, columns[j], i, j, editable));
      if (editable) {
        cells.unshift({ display: '', rich: { hidden: '' }, textField: { hidden: '' },
          pickIndex: String(i), pickLabel: row.name ?? String(i),
          pick: { 'aria-label': 'Select row ' + i, 'aria-pressed': 'false' },
          field: {
            'data-part': 'row', 'data-row': String(i), 'aria-label': 'Name row ' + i,
            value: row.name ?? '', placeholder: String(i),
            title: 'Name this row for use in calculations'
          }
        });
      }
      return { cells };
    }),
    addRow: { disabled: columns.length ? null : '' },
    targetRows: [], targetColumns: [], selecting: false,
    selectionVersion: 0, region: null,
    selectionActions: { hidden: '', disabled: '' },
    selectMode: { 'aria-pressed': 'false' },
    shrinkRow: { disabled: '', 'aria-label': 'Remove row' },
    shrinkColumn: { disabled: '', 'aria-label': 'Remove column' }
  };
}

function resultColumns(result, items) {
  const { columns, cells } = result.table;
  // A filter can leave only nulls. Use an unambiguous source with
  // matching keys as a display hint, without coercing the result.
  const sources = [...items, ...(items[0]?.retained ?? [])].filter(item =>
    item.kind === 'table' && result.local?.includes(item.value.name) &&
    item.value.columns.length === columns.length &&
    item.value.columns.every(column => columns.includes(column.key)));
  const source = sources.length === 1 ? sources[0].value : null;
  return columns.map((key, j) => {
    const sample = cells.find(row => row[j] !== null);
    const type = sample ? typeof sample[j]
      : source?.columns.find(column => column.key === key)?.type;
    return { key, type };
  });
}

function resultView(name, selected, result, items) {
  const table = result?.table;
  const show = selected && table;
  const projection = show
    ? grid(name, resultColumns(result, items), table.cells.map(cells => ({ cells })))
    : { gridState: { hidden: '' }, gridRows: [], gridColumns: [] };
  return {
    viewChoice: { hidden: selected || table ? null : '' },
    viewLabel: selected ? 'Show as text' : 'Show as table',
    ...projection
  };
}

// Replacing a bound list remounts its rows. Leave existing cells in place
// when only values change, including results of unrelated calculations.
export function updateResultView(row, name, selected, result, items) {
  const view = resultView(name, selected, result, items);
  const { gridRows, gridColumns, ...settings } = view;
  Object.assign(row, settings);
  if (!sameValue(row.gridColumns, gridColumns)) {
    row.gridColumns = gridColumns;
    row.gridRows = gridRows;
    return;
  }
  if (row.gridRows.length !== gridRows.length) {
    row.gridRows = gridRows;
    return;
  }
  for (const [i, next] of gridRows.entries()) {
    const current = row.gridRows[i].cells;
    for (const [j, value] of next.cells.entries()) {
      if (!sameValue(current[j], value)) {
        Object.assign(current[j], value);
      }
    }
  }
}
