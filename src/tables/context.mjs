// A retained table belongs to the title for history and persistence. Its
// Inspector editor must never become the active document block.
export function tableId(field) {
  return field.closest('[data-table-id]')?.dataset.tableId ??
    field.closest('[data-block-id]')?.dataset.blockId;
}

export function tableItem(state, id) {
  return state.items?.find(item => item.id === id) ??
    state.items?.find(item => item.kind === 'table' && item.definition === id) ??
    state.items?.[0]?.retained?.find(item => item.id === id);
}

export function inInspector(element) {
  return Boolean(element?.closest('[data-table-id], .solid-cobalt-data-tools'));
}

export function tableView(app, id, element) {
  return inInspector(element) ? app.data.solidCobaltPane[0]
    : app.data.solidCobaltBody.find(entry => entry.id === id);
}

export function tableEditor(state, id, element) {
  return inInspector(element) ? state.inspectedTable?.editor
    : state.editors.get(id);
}

export function sameTable(block, item) {
  return block.kind === 'table' &&
    (block.definition ?? block.id) === (item.definition ?? item.id);
}

export function replaceTable(app, item, value) {
  const state = app.runtime;
  if (state.items[0].retained?.includes(item)) {
    state.timeline.finish();
    item.value = value;
    app.actions.solidCobaltRecordDefinition([state.items[0]]);
    state.timeline.finish();
    return;
  }
  const next = state.items.map(block =>
    sameTable(block, item) ? { ...block, value } : block);
  app.actions.solidCobaltStructure(next, item.id);
}
