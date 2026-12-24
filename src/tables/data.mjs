import { render } from '@muze-labs/cobalt-rich-text-note';

export const identity = () => 'urn:uuid:' + crypto.randomUUID();

export function cellValue(type, raw) {
  if (type === 'text') {
    return raw;
  }
  if (!raw.trim()) {
    return null;
  }
  if (type === 'boolean' && ['true', 'false'].includes(raw.trim())) {
    return raw.trim() === 'true';
  }
  raw = raw.replace(',', '.');
  if (type === 'number' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim()) &&
      Number.isFinite(Number(raw))) {
    return Number(raw);
  }
  throw new Error(type === 'number' ? 'Enter a finite number.' : 'Enter true or false.');
}

// Column keys are data, including names like "__proto__". Keep identities
// and source order outside the records supplied to JavaScript.
export function records({ columns, rows }) {
  return rows.map(row => Object.fromEntries(columns.map(({ key, id, type }, i) => {
    const text = row.cells[i];
    if (type !== 'text') {
      return [key, text];
    }
    const annotations = row.marks?.[id] ?? [];
    const html = render({ text, annotations })
      .replace(/<span data-cobalt-sentinel="true">.*<\/span>$/, '');
    return [key, { cobaltText: text, cobaltHTML: html }];
  })));
}

export function location(table, rowIndex, columnIndex) {
  const row = table.value.rows[rowIndex];
  const column = table.value.columns[columnIndex];
  const id = table.definition ?? table.id;
  return { table: id, row: row.id, column: column.id,
    rowIndex, columnIndex, id: [id, row.id, column.id].join('/') };
}

export function tableValue(name, columns = [], rows = [], automaticName = false,
    caption = { text: '', annotations: [] }) {
  const header = columns.map(column => column.key + ' (' + column.type + ')');
  const lines = rows.map(row => (row.name ? row.name + ' · ' : '') +
    row.cells.map(cell =>
    cell === null ? '—' : cell === '' ? '""' : String(cell)).join('\t'));
  const text = [name, header.join('\t'), ...lines].join('\n');
  const result = { name, columns, rows, text, caption };
  if (automaticName) {
    result.automaticName = true;
  }
  return result;
}

export function nextTableName(plan) {
  const used = new Set();
  for (const entry of [...plan.inputs, ...plan.rules, ...plan.members]) {
    used.add(entry.name);
    used.add(entry.alias);
  }
  let n = 1;
  while (used.has('Table' + n)) {
    n++;
  }
  return 'Table' + n;
}

// Only formatted text needs a side entry. Key by stable column identity
// so removing a neighbouring column never moves a style to another cell.
export function setMarks(row, id, marks) {
  if (marks?.length) {
    row.marks ??= {};
    row.marks[id] = marks;
  }
  else if (row.marks) {
    delete row.marks[id];
    if (!Object.keys(row.marks).length) {
      delete row.marks;
    }
  }
}

export function columnLetter(index) {
  let key = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    key = String.fromCharCode(65 + (n - 1) % 26) + key;
  }
  return key;
}

export function columnHeading(column) {
  return { text: column.automatic ? '' : column.key, annotations: column.marks ?? [] };
}

export function setHeading(columns, index, text, marks = []) {
  const column = columns[index];
  const used = new Set(columns.filter(other => other !== column).map(other => other.key));
  if (text.trim()) {
    if (used.has(text)) {
      throw new Error('Choose a unique column name.');
    }
    column.key = text;
    delete column.automatic;
  }
  else {
    let candidate = index;
    while (used.has(columnLetter(candidate))) {
      candidate++;
    }
    column.key = columnLetter(candidate);
    column.automatic = true;
  }
  if (marks.length && !column.automatic) {
    column.marks = marks;
  }
  else {
    delete column.marks;
  }
}

export function addColumn({ columns, rows }) {
  columns.push({ id: identity(), type: 'text' });
  setHeading(columns, columns.length - 1, '');
  for (const row of rows) {
    row.cells.push('');
  }
}

export function addRow({ columns, rows }) {
  const cells = columns.map(column => column.type === 'text' ? '' : null);
  rows.push({ id: identity(), cells });
}

export function freshTable(name, width, height) {
  const table = { columns: [], rows: [] };
  while (table.columns.length < width) {
    addColumn(table);
  }
  while (table.rows.length < height) {
    addRow(table);
  }
  return tableValue(name, table.columns, table.rows, true);
}

function convertCell(value, type) {
  if (type === 'text') {
    return String(value ?? '');
  }
  if (value === null || value === '') {
    return null;
  }
  if (type === 'number' && typeof value === 'boolean') {
    return Number(value);
  }
  if (type === 'boolean') {
    const text = String(value).trim().toLowerCase();
    if (text === '1' || text === '0') {
      return text === '1';
    }
    return cellValue(type, text);
  }
  return cellValue(type, String(value));
}

// Build a single history step so Undo restores every original value.
export function convertColumn(table, index, type) {
  if (!['text', 'number', 'boolean'].includes(type)) {
    throw new Error('tables: Unknown column type.');
  }
  const { columns, rows } = structuredClone(table);
  const incompatible = [];
  columns[index].type = type;
  delete columns[index].choicesFrom;
  for (const [i, row] of rows.entries()) {
    if (type !== 'text') {
      setMarks(row, columns[index].id);
    }
    try {
      row.cells[index] = convertCell(row.cells[index], type);
    }
    catch {
      incompatible.push(i);
      row.cells[index] = null;
    }
  }
  return {
    value: tableValue(table.name, columns, rows, table.automaticName, table.caption),
    incompatible
  };
}
