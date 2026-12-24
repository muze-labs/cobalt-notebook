import {
  choiceCommands, dismissSuggestions, refreshChoices, suggest, suggestionKey
} from './choices.mjs';
import { columnCommands, inspectStep, editLabel } from './computed.mjs';
import { inspectorTools, updateInspectorTools } from './toolbar.mjs';
import { inInspector, tableId, tableView, tableItem, tableEditor,
  sameTable, replaceTable } from './context.mjs';
import { columnHeading, setHeading } from './data.mjs';
import { addColumn, addRow, setMarks, cellValue, convertColumn, tableValue }
  from './data.mjs';
import { openPicker, chooseSize, pickerEvent } from './picker.mjs';
import { pointAt, selectionMode, toggleTarget, removeTargets, pickCell, rangeKey, sweep }
  from './selection.mjs';
import { editSelection } from './ranges.mjs';

function grow(app, id, axis, element) {
  const state = app.runtime;
  const item = tableItem(state, id);
  const value = structuredClone(item.value);
  const { name, columns, rows } = value;
  if (axis === 'row') {
    addRow(value);
  }
  else {
    addColumn(value);
  }
  const grown = tableValue(name, columns, rows, value.automaticName, value.caption);
  state.tableFocus = {
    id, inspector: inInspector(element), row: axis === 'row' ? rows.length - 1 : 0,
    column: axis === 'column' ? columns.length - 1 : 0
  };
  replaceTable(app, item, grown);
}

function checkName(app, name, previous) {
  if (name === previous) {
    return;
  }
  const plan = app.api.planFor(app.runtime.items);
  const used = [...plan.inputs, ...plan.rules, ...plan.members];
  if (!app.api.validName(name) ||
      used.some(entry => entry.name === name || entry.alias === name)) {
    throw new Error('Choose an unused name starting with a letter or underscore.');
  }
}

function update(app, item, part, raw, i, j, marks) {
  const value = structuredClone(item.value);
  const { columns, rows } = value;
  const column = columns[j];
  if (part === 'cell') {
    setMarks(rows[i], column.id, marks);
    rows[i].cells[j] = cellValue(column.type, raw);
  }
  if (part === 'row') {
    if (raw) {
      checkName(app, raw, rows[i].name);
      rows[i].name = raw;
    }
    else {
      delete rows[i].name;
    }
  }
  if (part === 'column') {
    setHeading(columns, j, raw, marks);
  }
  return tableValue(value.name, columns, rows, value.automaticName, value.caption);
}

function keydown(app, event, item, part, i, j) {
  if (event.isComposing) {
    return;
  }
  const field = event.target;
  const key = event.key;
  if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(key.toLowerCase())) {
    event.preventDefault();
    app.runtime.tableFocus = {
      id: tableId(field), inspector: inInspector(field), part, row: i, column: j
    };
    const redo = event.shiftKey || key.toLowerCase() === 'y';
    app.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
    return;
  }
  if (part === 'table' && key === 'Enter') {
    if (!event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) {
        return app.actions.solidCobaltInsert('prose');
      }
    }
    return;
  }
  if (key === 'Enter' && part === 'row') {
    event.preventDefault();
    field.blur();
    field.focus();
    return;
  }
  const captionArrow = part === 'table' && (key === 'ArrowUp' || key === 'ArrowDown');
  if (part !== 'cell' && part !== 'column' && !captionArrow) {
    return;
  }
  if (key.startsWith('Arrow') && !event.shiftKey && !event.ctrlKey &&
      !event.metaKey && !event.altKey) {
    if (inInspector(field)) {
      const { navigation } = app.runtime.inspectedTable.editor;
      if (navigation.move(key, navigation.caretX()) === 'moved') {
        event.preventDefault();
      }
      return;
    }
    return app.actions.solidCobaltMove(event, item.id, false);
  }
  if (captionArrow) {
    return;
  }
  app.runtime.desiredX = undefined;
  const navigation = tableEditor(app.runtime, item.id, field).navigation;
  const lastCell = part === 'cell' && i === item.value.rows.length - 1 &&
    j === item.value.columns.length - 1;
  if (lastCell && navigation.isEditing(field) && key === 'Enter' &&
      !event.shiftKey && !event.ctrlKey &&
      !event.metaKey && !event.altKey) {
    event.preventDefault();
    if (!event.repeat && field.reportValidity?.() !== false) {
      navigation.finish(field);
      grow(app, tableId(field), 'row', field);
    }
    return;
  }
  navigation.keydown(event);
}

function updateGrid(state, view, change, peer) {
  const { part, i, j, value, checkbox, fragment } = change;
  if (checkbox) {
    const current = value.rows[i].cells[j];
    const target = view.gridRows[i].cells[j + 1].field;
    target.checked = current === true ? '' : null;
    target.unknown = current === null;
    target.title = current === null ? 'Unknown' : String(current);
  }
  if (part === 'cell') {
    view.gridRows[i].cells[j + 1].pickLabel =
      String(value.rows[i].cells[j] ?? (checkbox ? '—' : ''));
  }
  if (part === 'cell' && !checkbox) {
    const cell = view.gridRows[i].cells[j + 1];
    cell.display = String(value.rows[i].cells[j] ?? '');
    if (peer && !fragment) {
      cell.textField = { ...cell.textField, value: cell.display };
    }
  }
  if (part === 'row') {
    const marker = view.gridRows[i].cells[0];
    if (peer) {
      marker.field = { ...marker.field, value: value.rows[i].name ?? '' };
    }
    marker.pickLabel = value.rows[i].name ?? String(i);
  }
  if (part === 'column') {
    const projected = state.modules.get('table').project(value);
    // Keep native controls mounted while Tab moves into the next field.
    Object.assign(view.gridColumns[j + 1], projected.gridColumns[j + 1]);
    for (const [index, row] of view.gridRows.entries()) {
      Object.assign(row.cells[j + 1], projected.gridRows[index].cells[j + 1]);
    }
    if (!peer) {
      pointAt(view, part, i, j);
    }
    else {
      updateInspectorTools(view);
    }
  }
  if (peer && fragment) {
    // Cobalt also emits a change for programmatic replacements.
    state.structuring = true;
    try {
      peer.syncFragment(part, i, j, fragment);
    }
    finally {
      state.structuring = false;
    }
  }
}

export const tableEvents = {
  solidCobaltGridInput: {
    subscribe(notify) {
      const types = ['mousedown', 'input', 'change', 'keydown', 'focusin', 'focusout',
        'click', 'pointerdown',
        'pointermove', 'pointerup', 'pointercancel'];
      const handle = event => {
        if (event.type === 'mousedown') {
          if (event.target.closest?.('#solid-cobalt-suggestions')) {
            event.preventDefault();
          }
          return;
        }
        if (event.type === 'pointermove' && !event.buttons &&
            !event.target.closest?.('.solid-cobalt-size-grid')) {
          return;
        }
        const controls = '.solid-cobalt-size-grid, [data-kind=table] [data-part], ' +
          '[data-table-id] [data-part], [data-part=computed-label], .solid-cobalt-pick';
        if (event.target.closest?.(controls)) {
          notify(event);
        }
      };
      for (const type of types) {
        // Handle navigation before Cobalt interprets Enter as a line break.
        this.container.addEventListener(type, handle, type === 'keydown');
      }
      return () => {
        for (const type of types) {
          this.container.removeEventListener(type, handle, type === 'keydown');
        }
      };
    },
    action: 'solidCobaltGridInput'
  }
};

export const tableActions = {
  solidCobaltGridInput(event) {
    if (this.runtime.reader) {
      return;
    }
    const field = event.target.closest('[contenteditable][data-part]') ?? event.target;
    const picker = field.closest('.solid-cobalt-size-grid');
    if (picker) {
      return pickerEvent(this, event, picker);
    }
    const state = this.runtime;
    if (state.busy || state.mounting || !state.items ||
        state.documents?.owner !== state.host.selectedWebId) {
      return;
    }
    const part = field.dataset.part;
    if (field.closest('[data-computed]')) {
      if (event.detail?.fragment) {
        editLabel(this, field, event.detail.fragment);
      }
      const navigation = state.computedTables?.get(tableId(field))?.navigation;
      if (part === 'computed-label' && navigation) {
        if (event.type === 'click') {
          navigation.edit(field);
        }
        if (event.type === 'focusout') {
          navigation.finish(field);
        }
        if (event.type === 'keydown') {
          navigation.keydown(event);
          if (event.defaultPrevented) {
            event.stopPropagation();
          }
        }
      }
      return;
    }
    const id = tableId(field);
    const item = tableItem(state, id);
    const gridEditor = tableEditor(state, id, field);
    if (!item || !gridEditor) {
      return;
    }
    const i = Number(field.dataset.row ?? 0);
    const j = Number(field.dataset.column ?? 0);
    const view = tableView(this, id, field);
    if (event.type === 'focusin') {
      if (inInspector(field)) {
        state.timeline.finish();
      }
      gridEditor.lastField = field;
    }
    if (event.type.startsWith('pointer')) {
      return sweep(this, view, event);
    }
    if (event.type === 'keydown' && !part) {
      return rangeKey(this, view, event);
    }
    if (!part) {
      return;
    }
    if (event.type === 'keydown' && event.shiftKey && event.key.startsWith('Arrow') &&
        part === 'cell' && (field.hasAttribute('readonly') || field.type === 'checkbox')) {
      return rangeKey(this, view, event);
    }
    const navigation = gridEditor.navigation;
    if (event.type === 'focusin') {
      if (view.selecting) {
        selectionMode(view, false);
      }
      pointAt(view, part, i, j);
    }
    if (event.type === 'click' && field.isContentEditable &&
        !field.contains(document.getSelection()?.anchorNode)) {
      // A tap on an empty placeholder can leave the caret in the previous cell.
      const editor = gridEditor.cell;
      if (editor?.element === field) {
        editor.focus(editor.getLength());
      }
    }
    if ((part === 'cell' || part === 'column') && event.type === 'click') {
      navigation?.edit(field);
      if (part === 'cell' && !item.value.rows[i].cells[j]) {
        suggest(this, field, item, i, j, true);
      }
      return;
    }
    if (event.type === 'focusout') {
      dismissSuggestions(this);
      if (part === 'column') {
        const editor = gridEditor.cell;
        const saved = columnHeading(item.value.columns[j]);
        if (editor?.element === field && editor.getText() !== saved.text) {
          state.host.notify('Choose a unique column name.');
          editor.setValue(structuredClone(saved));
        }
      }
      return navigation?.finish(field);
    }
    if (event.type === 'keydown') {
      if (part === 'cell' && suggestionKey(this, event, field, item, i, j)) {
        return;
      }
      keydown(this, event, item, part, i, j);
      if (event.defaultPrevented && field.matches('[contenteditable][data-part]')) {
        event.stopPropagation();
      }
      return;
    }
    const checkbox = field.type === 'checkbox';
    const fragment = event.detail?.fragment;
    if (field.matches('[contenteditable][data-part]') && !fragment) {
      return;
    }
    if (!fragment && event.type !== 'change' && !(event.type === 'input' && part === 'cell' && !checkbox)) {
      return;
    }
    let value;
    try {
      let raw = fragment?.text ?? field.value;
      if (fragment) {
        this.api.validateFragment(fragment);
      }
      if (checkbox) {
        const previous = item.value.rows[i].cells[j];
        raw = previous === null ? 'true' : previous ? 'false' : '';
      }
      value = part === 'table' ? { ...item.value, caption: fragment }
        : update(this, item, part, raw, i, j, fragment?.annotations);
      field.setCustomValidity?.('');
    }
    catch (error) {
      if (fragment) {
        // A partial heading may match a neighbour while the user is typing.
        // Leave the last valid key in place until the heading is unique.
        if (part === 'column') {
          return;
        }
        state.host.notify(error.message);
        if (part === 'table') {
          gridEditor.cell?.setValue(item.value.caption);
          return;
        }
        const { rows, columns } = item.value;
        const row = rows[i];
        const annotations = structuredClone(row.marks?.[columns[j].id] ?? []);
        gridEditor.cell?.setValue({ text: row.cells[j], annotations });
        return;
      }
      if (!field.validity.customError) {
        state.host.notify(error.message);
      }
      field.setCustomValidity(error.message);
      if (event.type === 'change') {
        // Keep the last accepted value when the user leaves an invalid field.
        const { columns, rows } = item.value;
        const previous = { row: rows[i]?.name, column: columns[j]?.key,
          type: columns[j]?.type, cell: rows[i]?.cells[j] };
        field.value = previous[part] ?? '';
        field.setCustomValidity('');
      }
      return;
    }
    if (this.api.sameValue(item.value, value)) {
      return;
    }
    const typing = part === 'table' ? item.value.caption.text !== fragment.text
      : part === 'column' ? columnHeading(item.value.columns[j]).text !== fragment.text
      : part === 'cell' && !checkbox &&
      item.value.rows[i].cells[j] !== value.rows[i].cells[j];
    item.value = value;
    const change = { part, i, j, value, checkbox, fragment };
    updateGrid(state, view, change);
    const inspected = state.inspectedTable;
    if (inspected?.id === (item.definition ?? item.id)) {
      inspected.value = value;
      if (part !== 'table' && inspected.editor && gridEditor !== inspected.editor) {
        updateGrid(state, this.data.solidCobaltPane[0], change, inspected.editor);
      }
    }
    let placements = 0;
    for (const block of state.items) {
      if (!sameTable(block, item)) {
        continue;
      }
      placements++;
      block.value = value;
      const peer = state.editors.get(block.id);
      if (peer?.syncFragment && peer !== gridEditor) {
        updateGrid(state, tableView(this, block.id), change, peer);
      }
    }
    refreshChoices(this);
    if (part === 'cell' && fragment && !gridEditor.isComposing()) {
      suggest(this, field, item, i, j);
    }
    state.inspector?.tableChanged?.(item.definition ?? item.id);
    if (placements > 1) {
      state.timeline.recordDocument(this.api.snapshot(state.items), item.id, typing);
    }
    else {
      const owner = placements ? item : state.items[0];
      state.timeline.record(owner.id, owner, typing);
    }
    if (part !== 'table') {
      this.actions.solidCobaltRefreshResults({ ifChanged: true });
    }
    this.actions.solidCobaltUndoState();
    this.actions.solidCobaltStore();
  }
};

export const tableCommands = {
  ...choiceCommands,
  ...columnCommands,
  solidCobaltInspectorTool(element, key) {
    const state = this.runtime;
    const tool = inspectorTools.find(entry => entry.id === key);
    if (!tool || !state.inspectedTable?.editor || state.busy || state.mounting ||
        state.documents?.owner !== state.host.selectedWebId) {
      return;
    }
    const id = state.inspectedTable.id;
    return this.commands.call(tool.command, element, tool.value ?? id);
  },
  solidCobaltEditSourceTable(element, id) {
    return this.actions.solidCobaltExplore(id, element);
  },
  solidCobaltNameTable(element, id = this.runtime.active) {
    const table = tableItem(this.runtime, id);
    if (table?.kind === 'table') {
      return this.actions.solidCobaltAskName('Name table', {
        table, definition: table.definition ?? table.id, value: table.value
      });
    }
  },
  solidCobaltHideTable() {
    const state = this.runtime;
    const items = state.items;
    const index = items.findIndex(item => item.id === state.active);
    if (index < 1 || items[index].kind !== 'table' || state.busy || state.mounting ||
        state.documents?.owner !== state.host.selectedWebId) {
      return;
    }
    const next = items.slice();
    const [table] = next.splice(index, 1);
    this.api.retainMissing(items, next);
    if (next.length === 1) {
      next.push(this.api.block('prose'));
    }
    this.actions.solidCobaltStructure(next, next[Math.min(index, next.length - 1)].id);
    if (!next.some(block => sameTable(block, table))) {
      state.host.notify('Kept “' + table.value.name + '” in Inspector → Values.');
    }
  },
  solidCobaltColumnType(element, type) {
    const state = this.runtime;
    const id = inInspector(element)
      ? state.inspectedTable.id : state.active;
    const view = tableView(this, id, element);
    const item = tableItem(state, id);
    if (!item || view?.selecting || view?.targetColumns?.length !== 1 ||
        state.mounting || state.busy || state.documents?.owner !== state.host.selectedWebId) {
      return;
    }
    const column = view.targetColumns[0];
    const row = view.targetRows[0] ?? 0;
    if (item.value.columns[column].type === type && !item.value.columns[column].choicesFrom) {
      return;
    }
    const { value, incompatible } = convertColumn(item.value, column, type);
    state.tableFocus = { id, inspector: inInspector(element), row, column };
    replaceTable(this, item, value);
    if (incompatible.length) {
      const count = incompatible.length;
      const label = count === 1 ? 'value' : 'values';
      state.host.notify('Cleared ' + count + ' incompatible ' + label +
        ' in “' + value.columns[column].key + '”. Undo restores the column.');
    }
  },
  solidCobaltTable: openPicker,
  solidCobaltChooseSize: chooseSize,
  solidCobaltOpenTableTools(element, id) {
    element.focus();
    this.actions.solidCobaltRequestTableTools(id);
  },
  async solidCobaltSelectCells(element) {
    const id = inInspector(element)
      ? this.runtime.inspectedTable.id : this.runtime.active;
    const editor = tableEditor(this.runtime, id, element);
    const view = tableView(this, id, element);
    if (!editor?.navigation) {
      return;
    }
    selectionMode(view, !view.selecting);
    if (!inInspector(element)) {
      this.actions.solidCobaltShowTools('Table');
      this.actions.muzeSolidNotebookScheduleTools();
    }
    if (view.selecting) {
      this.runtime.host.notify('Choose two corners, row numbers or column headings.');
      await this.binding.whenIdle();
      editor.element.querySelector(
        'th:not(:first-of-type) .solid-cobalt-pick')?.focus();
    }
    else {
      editor.focus();
    }
  },
  solidCobaltPickBody(element) {
    const cell = element.closest('td');
    if (cell.hasAttribute('data-step')) {
      return inspectStep(this, cell);
    }
    if (!cell.cellIndex) {
      return toggleTarget(this, element, 'row', cell.parentElement.sectionRowIndex);
    }
    const id = tableId(element);
    const view = tableView(this, id, element);
    if (view?.selecting) {
      pickCell(view, element);
    }
  },
  solidCobaltCopyCells(element, id = this.runtime.active) {
    return editSelection(this, id, 'copy', element);
  },
  solidCobaltCutCells(element, id = this.runtime.active) {
    return editSelection(this, id, 'cut', element);
  },
  solidCobaltClearCells(element, id = this.runtime.active) {
    return editSelection(this, id, 'clear', element);
  },
  solidCobaltPickColumn(element, index) {
    if (element.closest('[data-computed]')) {
      return this.commands.call('solidCobaltTableRule', element);
    }
    toggleTarget(this, element, 'column', Number(index));
  },
  solidCobaltAddColumn(element, id = this.runtime.active) {
    return grow(this, id, 'column', element);
  },
  solidCobaltAddRow(element, id = this.runtime.active) {
    return grow(this, id, 'row', element);
  },
  solidCobaltShrinkColumn(element, id = this.runtime.active) {
    return removeTargets(this, id, 'column', element);
  },
  solidCobaltShrinkRow(element, id = this.runtime.active) {
    return removeTargets(this, id, 'row', element);
  },
  solidCobaltResultView(element, id) {
    const next = this.runtime.items.slice();
    const index = next.findIndex(item => item.id === id);
    const block = { ...next[index] };
    if (block.view) {
      delete block.view;
    }
    else {
      block.view = 'table';
    }
    next[index] = block;
    this.actions.solidCobaltStructure(next, id);
  }
};
