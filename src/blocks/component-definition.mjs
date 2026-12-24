import { componentEditors } from './component-editors.mjs';
import { choiceSources, notebookTables } from '../tables/choice-sources.mjs';

function typeEditors(source) {
  const editors = new Map();
  if (source?.item) {
    const table = source.item.value;
    const editor = table.columns.findIndex(column =>
      column.key === 'Editor' && column.type === 'text');
    for (const row of table.rows) {
      const key = row.cells[source.index];
      editors.set(key, editors.has(key) ? null : row.cells[editor]?.trim());
    }
  }
  else if (source === componentEditors) {
    for (const name of source.names) {
      editors.set(name, name);
    }
  }
  return editors;
}

// The table chooses which editors to offer. Hiding an editor never
// removes that part of a component or changes how its preview renders.
export function componentDefinition(items, installed) {
  const id = items[0].componentDefinition;
  const local = notebookTables(items).find(item =>
    (item.definition ?? item.id) === id);
  const table = id ? local?.value : installed;
  const sources = new Map();
  const notes = [];
  const problems = [];
  const names = new Set();
  const index = key => table?.columns.findIndex(column =>
    column.key === key && column.type === 'text') ?? -1;
  const nameIndex = index('Name');
  const typeIndex = index('Type');
  if (nameIndex < 0 || typeIndex < 0) {
    problems.push('Component needs Name and Type text columns.');
  }
  else {
    const from = table.columns[typeIndex].choicesFrom;
    const source = from && choiceSources(local ? items : installed.tables).get(from);
    const editors = typeEditors(source);
    for (const row of table.rows) {
      const name = row.cells[nameIndex].trim();
      const key = row.cells[typeIndex];
      const type = from ? editors.get(key) : key;
      if (!name && !key) {
        continue;
      }
      if (!name || names.has(name)) {
        problems.push('Give each field a distinct name.');
        continue;
      }
      if (from && !editors.has(key)) {
        const column = source?.label ?? 'a linked column';
        problems.push(key ? 'Could not find type “' + key + '” in ' + column + '.'
          : name + ' needs a type from ' + column + '.');
        continue;
      }
      if (type === null) {
        problems.push('More than one type is named ' + key + '.');
        continue;
      }
      if (type === 'Text') {
        notes.push({ id: row.id, name });
      }
      else if (!componentEditors.names.includes(type)) {
        problems.push(type
          ? 'Could not find editor “' + type + '” for the ' + name + ' field.'
          : (key || name) + ' needs an editor. Choose ' + componentEditors.names.join(', ') + '.');
        continue;
      }
      else if (sources.has(type)) {
        problems.push('Only one ' + type + ' editor is available.');
        continue;
      }
      else {
        sources.set(type, name);
      }
      names.add(name);
    }
  }
  if (!sources.size && !notes.length && table !== installed) {
    const fallback = componentDefinition([{}], installed);
    fallback.warning = [...problems, 'Showing the installed fields.'].join(' ');
    return fallback;
  }
  return { sources, notes, warning: problems.join(' ') };
}

export function changeNote(value, id, text) {
  const fields = (value.fields ?? []).filter(field => field.id !== id);
  if (text) {
    fields.push({ id, text });
  }
  const next = { ...value };
  if (fields.length) {
    next.fields = fields.sort((a, b) => a.id.localeCompare(b.id));
  }
  else {
    delete next.fields;
  }
  return next;
}
