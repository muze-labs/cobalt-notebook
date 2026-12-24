import { componentEditors } from '../blocks/component-editors.mjs';

export function notebookTables(items) {
  const retained = items[0]?.retained ?? [];
  return [...items, ...retained].filter(item => item.kind === 'table');
}

// A placement may repeat a table. Offer each named column just once.
export function choiceSources(items) {
  const sources = new Map();
  if (items[0]?.componentDefinition) {
    sources.set(componentEditors.id, componentEditors);
  }
  const seen = new Set();
  for (const item of notebookTables(items)) {
    const id = item.definition ?? item.id;
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    for (const [index, column] of item.value.columns.entries()) {
      if (column.type === 'text') {
        const label = item.value.name + '.' + column.key;
        const source = { item, index, label, id: column.id };
        sources.set(column.id, sources.has(column.id) ? null : source);
      }
    }
  }
  return sources;
}
