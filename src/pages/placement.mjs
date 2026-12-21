import { resultBinding, resultMarker } from '../calculation/values.mjs';
import { marginCells } from './counters.mjs';
import { runningFields } from './running-text.mjs';

function cellFunctions(cell) {
  const names = new Set();
  if (cell.fields) {
    for (const [field] of cell.text.matchAll(runningFields)) {
      if (field.startsWith('{=')) {
        names.add(field.slice(2, -1));
      }
    }
  }
  return names;
}

export function marginFunctions(title, side) {
  const names = new Set();
  for (const cell of marginCells(title, side)) {
    for (const name of cellFunctions(cell)) {
      names.add(name);
    }
  }
  return names;
}

// Inspect authored uses even when calculations have stopped. Repeated
// tables have distinct blocks, but all sheets share the same running cells.
export function placementUses(items, pane, paged) {
  const title = items[0];
  const rows = [];
  if (!pane.fn || pane.linked || title.templateTarget) {
    return rows;
  }
  if (title.tableLabel === pane.path) {
    for (const item of items) {
      if (item.kind === 'table') {
        const name = item.value.name ? ' · ' + item.value.name : '';
        rows.push({ id: 'table/' + item.id, block: item.id, role: 'table',
          text: 'Table ' + (rows.length + 1) + name });
      }
    }
  }
  if (paged) {
    for (const role of ['header', 'footer']) {
      const cells = marginCells(title, role);
      const label = role === 'header' ? 'Header' : 'Footer';
      for (const [column, cell] of cells.entries()) {
        if (cellFunctions(cell).has(pane.path)) {
          const part = cells.length > 1 ? ' cell ' + (column + 1) : '';
          rows.push({ id: role + '/' + column, role, column,
            text: label + part + ' · All pages' });
        }
      }
    }
  }
  return rows;
}

export function needsPlacements(items) {
  const title = items[0];
  return Boolean((title.tableLabel && items.some(item => item.kind === 'table')) ||
    marginFunctions(title, 'header').size || marginFunctions(title, 'footer').size);
}

function headingText(value, inline) {
  return value.text.replaceAll(resultMarker, (marker, offset) => {
    const mark = value.annotations.find(item => item.range[0] === offset &&
      resultBinding(item.tag));
    if (!mark) {
      return '';
    }
    const result = resultBinding(mark.tag);
    return inline['r' + result.id]?.['data-result'] ?? '';
  });
}

// Read the section at each edge after the body has been laid out. A heading
// that starts a new sheet cannot change the preceding sheet's footer.
export function placementPlan(items, numbers, inline) {
  const title = items[0];
  const pages = [];
  const calls = [];
  let sectionId = null;
  let sectionTitle = '';
  for (const [index, item] of items.slice(1).entries()) {
    if (item.kind === 'heading') {
      sectionId = item.id;
      sectionTitle = headingText(item.value, inline);
    }
    const blockId = item.id;
    if (item.kind === 'table' && title.tableLabel) {
      const here = { blockId, sectionId, role: 'table',
        definitionId: item.definition ?? item.id };
      calls.push({ key: blockId, name: title.tableLabel, here });
    }
    const pageNr = numbers[index];
    if (pageNr) {
      const edge = { blockId, sectionId, sectionTitle, pageNr,
        pageCount: numbers.at(-1) };
      const sheet = pages[pageNr - 1] ??= {};
      sheet.header ??= { ...edge, role: 'header' };
      sheet.footer = { ...edge, role: 'footer' };
    }
  }
  for (const side of ['header', 'footer']) {
    const names = marginFunctions(title, side);
    for (const page of pages) {
      const here = page[side];
      for (const name of names) {
        calls.push({ key: side + here.pageNr + ':' + name, name, here });
      }
    }
  }
  return { pages, calls };
}
