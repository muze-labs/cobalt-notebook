import { pageFormat, replacePageSource } from './formats.mjs';

function label(sheet, title) {
  const active = sheet === title.stylesheet ? ' · Current' : '';
  const inherited = title.templateTarget ? ' · Inherited' : '';
  return pageFormat(sheet) + ' · Page CSS' + active + inherited;
}

export function pageSources(state) {
  const title = state.items[0];
  const sheets = [...(title.formats ?? [])];
  if (title.stylesheet && !sheets.includes(title.stylesheet)) {
    sheets.unshift(title.stylesheet);
  }
  return sheets.map(sheet => {
    const draft = state.pendingPageCSS?.get(sheet);
    return {
      name: label(sheet, title), sheet, text: draft?.text ?? sheet,
      error: draft?.error ?? '', readOnly: Boolean(title.templateTarget)
    };
  });
}

export function editPageSource(app, row, text) {
  const state = app.runtime;
  const previous = row.sheet;
  let title;
  try {
    title = replacePageSource(state.items, previous, text);
  }
  catch (error) {
    row.error = error.message + ' This edit is not saved. Showing the last valid layout.';
    row.field['aria-invalid'] = 'true';
    state.pendingPageCSS ??= new Map();
    state.pendingPageCSS.set(previous, { text, error: row.error });
    return;
  }
  state.pendingPageCSS?.delete(previous);
  row.error = '';
  row.field['aria-invalid'] = null;
  row.sheet = text;
  row.name = label(text, title);
  row.field['aria-label'] = row.name;
  app.actions.solidCobaltRecordLayout(title, state.inspector.editing === previous);
  state.inspector.editing = text;
}
