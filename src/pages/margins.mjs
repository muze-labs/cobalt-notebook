import { edit as editText, deleteRange, insertText } from '@muze-labs/cobalt-rich-text-note';
import { cellFragment, runningFields } from './running-text.mjs';
import { marginCells, cellWidths } from './counters.mjs';

const editor = '.solid-cobalt-margin-editor';
const tools = '.muze-solid-notebook-block-tools';
export const marginId = 'solid-cobalt-running-text';

function syncCell(app, edit, cell) {
  const value = cellFragment(cell);
  if (!app.api.sameValue(edit.text.getValue(), value)) {
    edit.syncing = true;
    try {
      edit.text.setValue(value);
    }
    finally {
      edit.syncing = false;
    }
  }
}

export function positionMargin(app, pages) {
  const edit = app.runtime.marginEdit;
  if (!edit || !pages.length) {
    return;
  }
  edit.index = Math.min(edit.index, pages.length - 1);
  const page = pages[edit.index];
  const footer = edit.side === 'footer';
  const cells = marginCells(app.runtime.items[0], edit.side);
  edit.column = Math.min(edit.column, cells.length - 1);
  const { start, width } = cellWidths(cells)[edit.column];
  const cell = cells[edit.column];
  syncCell(app, edit, cell);
  app.data.solidCobaltMargin = {
    hidden: null, 'data-side': edit.side,
    style: 'top:' + (footer ? page.bottom : page.top) + 'px;' +
      '--solid-cell-start:' + start + '%;--solid-cell-width:' + width + '%;' +
      'text-align:' + cell.align
  };
  const label = footer ? 'Footer' : 'Header';
  app.data.solidCobaltMarginLabel = { 'aria-label': label + ' · All pages' };
  app.actions.muzeSolidNotebookScheduleTools();
  for (const name of ['Left', 'Center', 'Right']) {
    app.data['solidCobaltMargin' + name] = {
      'aria-pressed': String(cell.align === name.toLowerCase())
    };
  }
  const others = cells.filter(part => part !== cell);
  const canShrink = cell.weight > 1 || others.every(part => part.weight < 100);
  app.data.solidCobaltMarginGrow = {
    disabled: others.length && cell.weight < 100 ? null : ''
  };
  app.data.solidCobaltMarginShrink = {
    disabled: others.length && canShrink ? null : ''
  };
  app.data.solidCobaltMarginRemove = { disabled: cells.length === 1 ? '' : null };
}

function focusCell(app, offset) {
  const edit = app.runtime.marginEdit;
  const text = edit.text;
  const input = text.element;
  const end = offset ?? text.getLength();
  input.focus({ preventScroll: true });
  text.focus(end);
  edit.range = { start: end, end };
}

function canEdit(state) {
  return state.items && !state.items[0].templateTarget && !state.busy &&
    !state.mounting && !state.composing;
}

export const marginEvents = {
  solidCobaltMarginFocus: {
    target() {
      return this.container;
    },
    type: 'focusin', action: 'solidCobaltMarginFocus'
  }
};

export const marginCommands = {
  async solidCobaltEditMargin(button) {
    const state = this.runtime;
    if (!canEdit(state) || !this.data.solidCobaltSheets.length) {
      return;
    }
    const edit = {
      side: button.dataset.side, index: Number(button.dataset.index ?? 0),
      column: Number(button.dataset.column ?? 0),
      returnTo: button.closest('.solid-cobalt-setup') && button
    };
    this.actions.solidCobaltEndMargin();
    const input = this.container.querySelector('.solid-cobalt-cell-text');
    const cell = marginCells(state.items[0], edit.side)[edit.column];
    edit.text = editText(input, cellFragment(cell));
    edit.previous = state.active;
    state.editors.set(marginId, edit.text);
    state.marginEdit = edit;
    positionMargin(this, this.data.solidCobaltSheets);
    await this.binding.whenIdle();
    if (state.marginEdit !== edit) {
      return;
    }
    focusCell(this);
    this.actions.muzeSolidNotebookRefreshTools();
    // Only an explicit Page setup command can target an offscreen line.
    if (edit.returnTo) {
      input.scrollIntoView({ block: 'nearest' });
    }
  },
  solidCobaltAlignCell(button) {
    this.actions.solidCobaltChangeCells((cells, edit) => {
      cells[edit.column].align = button.dataset.align;
    });
  },
  solidCobaltResizeCell(button) {
    const step = Number(button.dataset.step);
    this.actions.solidCobaltChangeCells((cells, edit) => {
      const current = cells[edit.column];
      const others = cells.filter(cell => cell !== current);
      if (!others.length || (step > 0 && current.weight === 100) ||
          (step < 0 && current.weight === 1 && others.some(cell => cell.weight === 100))) {
        return;
      }
      // One is the smallest share. Shrink it by giving the neighbours
      // an extra share each. Grow reverses this while they have room.
      if (current.weight === 1 && (step < 0 || others.every(cell => cell.weight > 1))) {
        for (const cell of others) {
          cell.weight -= step;
        }
      }
      else {
        current.weight += step;
      }
    });
  },
  solidCobaltAddCell() {
    this.actions.solidCobaltChangeCells((cells, edit) => {
      edit.column++;
      cells.splice(edit.column, 0,
        { align: 'left', weight: 1, text: '', fields: false });
    });
  },
  solidCobaltRemoveCell() {
    this.actions.solidCobaltChangeCells((cells, edit) => {
      if (cells.length > 1) {
        cells.splice(edit.column, 1);
        edit.column = Math.min(edit.column, cells.length - 1);
      }
    });
  },
  async solidCobaltFinishMargin() {
    const edit = this.runtime.marginEdit;
    if (!edit) {
      return;
    }
    const selector = '.solid-cobalt-running[data-side="' + edit.side +
      '"][data-index="' + edit.index + '"][data-column="' + edit.column + '"]';
    this.actions.solidCobaltEndMargin();
    await this.binding.whenIdle();
    const active = this.container.ownerDocument.activeElement;
    const moved = active !== this.container.ownerDocument.body &&
      !active?.closest(editor + ', ' + tools);
    if (this.runtime.marginEdit || moved) {
      return;
    }
    const target = edit.returnTo ?? this.container.querySelector(selector);
    target?.focus({ preventScroll: true });
  }
};

export const marginActions = {
  solidCobaltInsertCounter(token) {
    const { items, marginEdit } = this.runtime;
    if (!marginEdit) {
      return;
    }
    const cell = marginCells(items[0], marginEdit.side)[marginEdit.column];
    const value = cellFragment(cell);
    const { start, end } = marginEdit.range;
    deleteRange(value, start, end);
    let offset = start;
    // Keep literal tokens in labels written before insertable fields.
    if (!cell.fields) {
      const matches = [...value.text.matchAll(runningFields)];
      for (const match of matches.reverse()) {
        insertText(value, match.index + match[0].length, '}');
        insertText(value, match.index, '{');
        if (match.index < start) {
          offset += 2;
        }
      }
    }
    insertText(value, offset, token);
    this.actions.solidCobaltWriteMargin(value, true);
    focusCell(this, offset + token.length);
  },
  solidCobaltMarginFocus(event) {
    const state = this.runtime;
    const edit = state.marginEdit;
    if (!edit) {
      return;
    }
    if (edit.group !== event.target) {
      edit.group = null;
    }
    if (event.target === edit.text.element) {
      state.controller.clearSelection();
      if (state.active !== marginId) {
        edit.previous = state.active;
      }
      state.active = marginId;
      this.data.solidCobaltBlockMenu = { hidden: '' };
      this.data.solidCobaltAddExplanation = { hidden: '' };
      this.data.solidCobaltLinkExplanation = { hidden: '' };
      this.data.solidCobaltRemoveExplanation = { hidden: '' };
      this.data.solidCobaltHeadingUp = { hidden: '', disabled: '' };
      this.data.solidCobaltHeadingDown = { hidden: '', disabled: '' };
      return;
    }
    if (event.target.closest(tools + ', .solid-cobalt-insert-value, ' +
        '.muze-solid-notebook-link-dialog')) {
      return;
    }
    this.actions.solidCobaltEndMargin();
  },
  solidCobaltEndMargin() {
    const state = this.runtime;
    const edit = state.marginEdit;
    if (!edit) {
      return;
    }
    state.marginEdit = null;
    state.editors.delete(marginId);
    edit.text.destroy();
    if (state.active === marginId) {
      const prior = state.items.find(item => item.id === edit.previous);
      this.actions.solidCobaltActive(prior?.id ?? state.items[0].id);
    }
    this.data.solidCobaltMargin = { hidden: '' };
    state.toolsRequested = false;
    state.toolsFocusRequested = false;
    this.actions.muzeSolidNotebookScheduleTools();
  },
  solidCobaltWriteMargin(value, insert = false) {
    const edit = this.runtime.marginEdit;
    if (!edit || edit.syncing) {
      return;
    }
    const before = marginCells(this.runtime.items[0], edit.side)[edit.column];
    const formatting = before.text === value.text;
    this.actions.solidCobaltChangeCells(cells => {
      const cell = cells[edit.column];
      cell.text = value.text;
      if (value.annotations.length) {
        cell.annotations = value.annotations;
      }
      else {
        delete cell.annotations;
      }
      cell.fields = insert || (cell.fields && cell.text.match(runningFields) !== null);
    }, true, insert || formatting);
  },
  solidCobaltChangeCells(change, writing = false, separate = false) {
    const state = this.runtime;
    const edit = state.marginEdit;
    if (!edit || !canEdit(state)) {
      return;
    }
    const title = { ...state.items[0] };
    const side = edit.side;
    const cells = structuredClone(marginCells(title, side));
    change(cells, edit);
    title[side + 'Cells'] = cells;
    delete title[side];
    delete title[side + 'Fields'];
    if (side === 'footer') {
      delete title.numbered;
      this.data.solidCobaltNumberOption = { hidden: '' };
    }
    const group = writing && !separate ? edit.text.element : null;
    const combine = Boolean(group && group === edit.group);
    this.actions.solidCobaltRecordLayout(title, combine, true);
    edit.group = group;
    if (!writing) {
      focusCell(this);
    }
  }
};
