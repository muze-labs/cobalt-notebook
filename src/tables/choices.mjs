import { addRow, setMarks, tableValue } from './data.mjs';
import { tableId, tableItem, tableView, inInspector, replaceTable } from './context.mjs';
import { choiceSources } from './choice-sources.mjs';

function values(source) {
  if (source.names) {
    return new Set(source.names);
  }
  return new Set(source.item.value.rows.map(row => row.cells[source.index])
    .filter(text => text.trim()));
}

export function showChoices(view, value, items) {
  if (!view?.gridRows || !value.columns.some(column => column.choicesFrom)) {
    return;
  }
  const sources = choiceSources(items);
  for (const [j, column] of value.columns.entries()) {
    if (!column.choicesFrom) {
      continue;
    }
    const source = sources.get(column.choicesFrom);
    const names = source && values(source);
    const header = view.gridColumns[j + 1];
    header.choicesFrom = column.choicesFrom;
    header.choiceLabel = source?.label ?? 'Unavailable';
    for (const [i, row] of value.rows.entries()) {
      const cell = view.gridRows[i]?.cells[j + 1];
      if (!cell) {
        continue;
      }
      // Installed editor names use the same trimming as type resolution.
      // An unmatched name in an editable table can be a new entry.
      const text = source?.names ? row.cells[j].trim() : row.cells[j];
      const missing = text.trim() && !names?.has(text);
      const warning = missing && source?.names
        ? 'Unknown editor “' + text + '”. Choose ' + source.names.join(', ') + '.'
        : null;
      const message = !source ? 'Choice column unavailable' :
        (missing ? 'Unlisted value · ' : '') + source.label;
      cell.rich['aria-invalid'] = warning ? 'true' : null;
      cell.rich.title = warning;
      cell.rich['aria-description'] = (warning ?? message) + ' · Alt+Down for choices';
      cell.rich.role = 'combobox';
      cell.rich.spellcheck = 'false';
      cell.rich['aria-expanded'] ??= 'false';
      cell.rich['aria-autocomplete'] = 'list';
      cell.rich['aria-controls'] = 'solid-cobalt-suggestions';
      cell.rich['aria-haspopup'] = 'listbox';
    }
  }
}

export function refreshChoices(app) {
  const state = app.runtime;
  for (const item of state.items) {
    if (item.kind === 'table') {
      showChoices(tableView(app, item.id), item.value, state.items);
    }
  }
  if (state.inspectedTable) {
    showChoices(app.data.solidCobaltPane[0], state.inspectedTable.value, state.items);
  }
}

function writable(state) {
  return !state.reader && !state.busy && !state.mounting &&
    state.documents?.owner === state.host.selectedWebId;
}

function applyChoice(app, choice, index) {
  const state = app.runtime;
  if (!choice || !writable(state) || tableItem(state, choice.item.id) !== choice.item) {
    return;
  }
  const option = choice.options[index];
  if (!option) {
    return;
  }
  const { source } = option;
  const item = source?.item ?? choice.item;
  const { name, rows, columns, automaticName, caption } = structuredClone(item.value);
  let { row, column, inspector } = choice;
  if (choice.configure) {
    if (option.from) {
      columns[column].choicesFrom = option.from;
    }
    else {
      delete columns[column].choicesFrom;
    }
  }
  else if (source) {
    const text = choice.item.value.rows[row].cells[column];
    if (values(source).has(text)) {
      return;
    }
    addRow({ columns, rows });
    row = rows.length - 1;
    rows[row].cells[source.index] = text;
    column = (source.index + 1) % columns.length;
    inspector = Boolean(state.items[0].retained?.includes(item));
  }
  else {
    if (rows[row].cells[column] === option.name) {
      return;
    }
    rows[row].cells[column] = option.name;
    setMarks(rows[row], columns[column].id);
  }
  state.tableFocus = { id: item.id, row, column, inspector };
  replaceTable(app, item, tableValue(name, columns, rows, automaticName, caption));
  if (source && inspector) {
    refreshChoices(app);
    app.actions.solidCobaltExplore(item.id, choice.field);
  }
}

export function dismissSuggestions(app) {
  const active = app.runtime.cellSuggestions;
  if (!active) {
    return;
  }
  app.runtime.cellSuggestions = null;
  active.rich['aria-activedescendant'] = null;
  active.rich['aria-expanded'] = 'false';
  active.popup.hidePopover();
  active.model.destroy();
  app.data.solidCobaltSuggestions = [];
}

function highlight(app, index) {
  const active = app.runtime.cellSuggestions;
  const rows = app.data.solidCobaltSuggestions;
  active.index = index;
  for (const [i, row] of rows.entries()) {
    row.attributes['aria-selected'] = String(i === index);
  }
  active.rich['aria-activedescendant'] = rows[index]?.attributes.id ?? null;
  app.binding.whenIdle().then(() => {
    if (active === app.runtime.cellSuggestions) {
      active.popup.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
    }
  });
}

export function suggest(app, field, item, row, column, all = false) {
  const state = app.runtime;
  const from = item.value.columns[column]?.choicesFrom;
  if (!from || !field.matches(':focus') || !writable(state)) {
    return;
  }
  let active = state.cellSuggestions;
  if (active?.field !== field) {
    dismissSuggestions(app);
    const source = choiceSources(state.items).get(from);
    if (!source) {
      return;
    }
    const names = values(source);
    const model = app.api.valueChoices(Array.from(names, name => ({ name })));
    const view = tableView(app, tableId(field), field);
    const rich = view.gridRows[row].cells[column + 1].rich;
    const popup = app.container.querySelector('#solid-cobalt-suggestions');
    active = { field, popup, item, source, row, column, rich, names, model,
      inspector: inInspector(field) };
    state.cellSuggestions = active;
  }
  const text = item.value.rows[row].cells[column];
  if (!all && active.names.has(text)) {
    dismissSuggestions(app);
    return;
  }
  active.model.state.options.query = all ? '' : text.trim().toLowerCase();
  if (!active.model.view.current.length && active.names.size <= 8) {
    active.model.state.options.query = '';
  }
  const matches = active.model.view.current;
  const options = matches.map(({ name }) => ({ label: name, name }));
  if (active.source.item && text.trim() && !active.names.has(text)) {
    options.push({ label: 'Add “' + text + '” to ' + active.source.item.value.name,
      source: active.source });
  }
  if (!options.length) {
    dismissSuggestions(app);
    return;
  }
  active.options = options;
  active.rich['aria-expanded'] = 'true';
  app.data.solidCobaltSuggestions = options.map(({ label }, i) => ({
    id: String(i), label,
    attributes: { id: 'solid-cobalt-option-' + i, 'aria-selected': 'false' }
  }));
  highlight(app, -1);
  if (!active.popup.matches(':popover-open')) {
    active.popup.showPopover();
  }
}

export function suggestionKey(app, event, field, item, row, column) {
  if (event.isComposing || event.shiftKey || event.ctrlKey || event.metaKey) {
    return false;
  }
  const key = event.key;
  const active = app.runtime.cellSuggestions;
  if (key === 'ArrowDown' &&
      (event.altKey || (!active && !field.hasAttribute('readonly')))) {
    suggest(app, field, item, row, column, true);
    if (!app.runtime.cellSuggestions) {
      return false;
    }
    highlight(app, 0);
  }
  else if (!active || active.field !== field) {
    return false;
  }
  else if (key === 'ArrowDown' || key === 'ArrowUp') {
    const count = active.options.length;
    const next = key === 'ArrowDown' ? active.index + 1 :
      active.index < 0 ? count - 1 : active.index - 1;
    highlight(app, (next + count) % count);
  }
  else if (key === 'Enter' && active.index >= 0) {
    dismissSuggestions(app);
    applyChoice(app, active, active.index);
  }
  else if (key === 'Escape') {
    dismissSuggestions(app);
  }
  else {
    return false;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  return true;
}

export const choiceCommands = {
  solidCobaltCompleteCell(element, index) {
    const active = this.runtime.cellSuggestions;
    dismissSuggestions(this);
    applyChoice(this, active, index);
  },
  solidCobaltChoiceSource(element) {
    const state = this.runtime;
    const inspector = inInspector(element);
    const id = inspector ? state.inspectedTable.id : state.active;
    const view = tableView(this, id, element);
    const item = tableItem(state, id);
    const row = view.targetRows[0] ?? 0;
    const column = view.targetColumns[0];
    const target = item?.value.columns[column];
    if (!target || target.type !== 'text' || !writable(state)) {
      return;
    }
    const options = [{ label: 'Free text' }];
    for (const source of choiceSources(state.items).values()) {
      if (source && (!source.item ||
          (source.item.definition ?? source.item.id) !== (item.definition ?? item.id))) {
        options.push({ label: source.label, from: source.id });
      }
    }
    state.timeline.finish();
    state.columnChoice = { item, row, column, inspector, configure: true, options };
    this.data.solidCobaltColumnChoiceTitle = 'Choices for ' + item.value.name + '.' + target.key;
    this.data.solidCobaltColumnChoices = options.map(({ label }, i) => ({ label, id: String(i) }));
    return this.actions.solidOpenDialog(this.container.querySelector('.solid-cobalt-column-choices'));
  },
  async solidCobaltUseChoice(element, index) {
    const state = this.runtime;
    const choice = state.columnChoice;
    await this.actions.solidCloseDialog(element.closest('dialog'));
    if (choice === state.columnChoice) {
      state.columnChoice = null;
      applyChoice(this, choice, index);
    }
  }
};
