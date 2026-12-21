export const pageValues = [
  { id: 'pageNr', name: 'Page number', description: 'Layout field · {page}', token: '{page}' },
  { id: 'pagesTotal', name: 'Page count', description: 'Layout field · {pages}', token: '{pages}' }
];

export function pageField(id) {
  return pageValues.find(value => value.id === id);
}

export function isPageValue(id) {
  return Boolean(pageField(id));
}

// Existing labels are literal, even if they contain "{page}". Only
// labels with explicit fields use the two tokens. Double braces quote one.
export function runningText(title, side, page, pages, literal = text => text) {
  const text = title[side] ?? '';
  return expandFields(text, title[side + 'Fields'], page, pages, literal);
}

export function expandFields(text, fields, page, pages, literal = value => value) {
  if (!fields) {
    return literal(text);
  }
  const parts = text.split(/(\{\{pages?\}\}|\{pages?\})/);
  return parts.map((part, index) => {
    if (index % 2 === 0) {
      return literal(part);
    }
    if (part === '{page}') {
      return page;
    }
    if (part === '{pages}') {
      return pages;
    }
    return literal(part.slice(1, -1));
  }).join('');
}

// Older notebooks have a plain line and an optional bottom-right number.
// Project them as editable cells without rewriting the original on open.
export function marginCells(title, side) {
  const saved = title[side + 'Cells'];
  if (saved) {
    return saved;
  }
  const cells = [{
    align: 'left', weight: 1, text: title[side] ?? '',
    fields: Boolean(title[side + 'Fields'])
  }];
  if (side === 'footer' && title.numbered) {
    cells[0].weight = 4;
    cells.push({ align: 'right', weight: 1, text: '{page}', fields: true });
  }
  return cells;
}

export function cellWidths(cells) {
  const total = cells.reduce((sum, cell) => sum + cell.weight, 0);
  let offset = 0;
  return cells.map(cell => {
    const start = offset / total * 100;
    offset += cell.weight;
    return { start, width: cell.weight / total * 100 };
  });
}
