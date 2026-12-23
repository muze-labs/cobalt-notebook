import { projectPair } from './linked-views.mjs';
import { displayFragment } from '../pages/explanations.mjs';
import { binding, numeric } from '../calculation/values.mjs';
import { isPassage } from '../blocks/sections.mjs';
import styles from './reader.css' with { type: 'text' };

// Only an opted-in paragraph supplies controls. Other occurrences still
// follow the same value identity, even when their labels differ.
function controls(item, unfinished) {
  const fields = new Map();
  if ((item.readerInputs || item.readerInput) && isPassage(item.kind)) {
    for (const mark of item.value.annotations) {
      const field = binding(mark.tag);
      if (field && (item.readerInputs || item.readerInput === 'urn:uuid:' + field.id)) {
        const value = item.value.text.slice(...mark.range);
        // A correction in prose or Inspector also resolves this entry.
        // Changes to other numbers leave the unfinished text alone.
        if (unfinished?.has(field.id) && unfinished.get(field.id).before !== value) {
          unfinished.delete(field.id);
        }
        const pending = unfinished?.get(field.id);
        const label = field.name.replace(/([a-z])([A-Z])/g, '$1 $2');
        fields.set(field.id, {
          label, control: {
            'data-reader-value': field.id, 'aria-label': label,
            'aria-invalid': pending ? 'true' : null,
            value: pending?.text ?? value
          }
        });
      }
    }
  }
  return [...fields.values()];
}

function fieldValue(state, input) {
  const block = input.closest('[data-block-id]')?.dataset.blockId;
  const item = state.items.find(entry => entry.id === block);
  const fields = item && controls(item);
  return fields?.find(({ control }) =>
    control['data-reader-value'] === input.dataset.readerValue)?.control.value;
}

function updateNumber(app, id, text) {
  const state = app.runtime;
  const changed = app.api.editDefinition(state.items, 'urn:uuid:' + id, text);
  state.structuring = true;
  try {
    for (const item of changed) {
      if (isPassage(item.kind)) {
        state.editors.get(item.id)?.setValue?.(displayFragment(item, state));
      }
    }
  }
  finally {
    state.structuring = false;
  }
  app.actions.solidCobaltRefreshResults({ ifChanged: true });
}

function readerState(app) {
  const reader = app.runtime.reader;
  const hidden = reader?.hasInputs ? null : '';
  app.data.solidCobaltReaderUndo = { hidden, disabled: reader?.past.length ? null : '' };
  app.data.solidCobaltReaderRedo = { hidden, disabled: reader?.future.length ? null : '' };
  const menu = app.runtime.host.view.data;
  menu.solidCobaltCornerMode = { hidden: null };
  const label = reader ? 'Edit' : 'Read';
  menu.solidCobaltCornerLabel = label;
  menu.solidCobaltCornerHint = {
    title: label + ' notebook, account and preferences',
    'aria-description': label + ' notebook'
  };
  menu.solidCobaltCornerHistory = { hidden };
  menu.solidCobaltReaderUndo = { disabled: app.data.solidCobaltReaderUndo.disabled };
  menu.solidCobaltReaderRedo = { disabled: app.data.solidCobaltReaderRedo.disabled };
}

function move(app, undo) {
  const reader = app.runtime.reader;
  if (!reader || app.runtime.mounting || app.runtime.busy) {
    return;
  }
  const step = (undo ? reader.past : reader.future).pop();
  if (step) {
    reader.typing = null;
    (undo ? reader.future : reader.past).push(step);
    const value = undo ? step.before : step.after;
    app.runtime.unfinishedNumbers.delete(step.id);
    updateNumber(app, step.id, value);
    readerState(app);
  }
}

function switchMode(app, read) {
  const state = app.runtime;
  if (state.busy || state.mounting || state.composing || state.overview ||
      read === Boolean(state.reader)) {
    return;
  }
  const scroll = app.container.querySelector('.solid-cobalt-draft');
  const atStart = scroll.scrollTop === 0;
  const top = scroll.getBoundingClientRect().top;
  const row = [...scroll.querySelectorAll('li[data-block-id]')].find(element =>
    element.getClientRects().length && element.getBoundingClientRect().bottom > top);
  const position = row?.getBoundingClientRect().top;
  if (!read && state.inspector?.component) {
    app.actions.solidCobaltClearInspector();
  }
  if (read) {
    app.actions.solidCobaltHideComparison();
    app.actions.solidCobaltPanel(null);
    app.actions.solidCobaltClearInspector();
  }
  const changed = !read && !app.api.sameValue(state.items, state.reader.original);
  const last = state.reader?.active;
  const visible = last && state.editors.get(last)?.element.getClientRects().length;
  const active = visible ? last : row?.dataset.blockId ?? state.active;
  state.timeline.finish();
  app.actions.solidCobaltReaderMode(read);
  if (changed) {
    state.timeline.append({ document: app.api.snapshot(state.items),
      caret: { before: active, after: active } });
    app.actions.solidCobaltStore();
  }
  app.actions.solidCobaltDraw();
  if (!state.host.standalone) {
    const url = app.api.writeFragmentRoute(location.href, { view: read ? 'read' : '' });
    history.replaceState(history.state, '', url);
  }
  app.binding.whenIdle().then(() => {
    const anchor = row && state.editors.get(row.dataset.blockId)?.element
      .closest('li[data-block-id]');
    if (atStart) {
      scroll.scrollTop = 0;
    }
    else if (anchor?.getClientRects().length) {
      scroll.scrollTop += anchor.getBoundingClientRect().top - position;
    }
    if (read) {
      scroll.focus({ preventScroll: true });
    }
    else if (active && state.editors.has(active)) {
      app.actions.solidCobaltPlace(active, 0);
    }
  });
}

export const solidCobaltReader = {
  styles: { 'solid-cobalt-reader': styles },
  api: { readerControls: controls },
  transformers: {
    solidCobaltNumber(context, next) {
      const result = next(context);
      const { element, value } = context;
      if (value) {
        // Native inputs stop following the value attribute after typing.
        if (element.value !== value.value) {
          element.value = value.value;
        }
        element.setCustomValidity(value['aria-invalid'] ? 'Enter a number.' : '');
      }
      return result;
    }
  },
  commands: {
    solidCobaltReaderField() {
      const state = this.runtime;
      const mark = this.api.numberAt(state, state.range);
      const field = mark && this.api.binding(mark.tag);
      const index = state.items.findIndex(item => item.id === state.active);
      if (!field || index < 1 || !isPassage(state.items[index].kind)) {
        return;
      }
      const items = state.items.slice();
      const item = { ...items[index] };
      delete item.readerInputs;
      const id = 'urn:uuid:' + field.id;
      if (item.readerInput === id) {
        delete item.readerInput;
      }
      else {
        item.readerInput = id;
      }
      items[index] = item;
      this.actions.solidCobaltStructure(items, item.id, mark.range[0]);
    },
    solidCobaltRead() {
      switchMode(this, true);
    },
    solidCobaltEditNotebook() {
      switchMode(this, false);
    },
    solidCobaltUndoTrial() {
      move(this, true);
    },
    solidCobaltRedoTrial() {
      move(this, false);
    }
  },
  events: {
    solidCobaltReaderInput: {
      target() {
        return this.container;
      },
      type: 'input', action: 'solidCobaltReaderInput'
    },
    solidCobaltReaderBlur: {
      target() {
        return this.container;
      },
      type: 'focusout', action: 'solidCobaltReaderBlur'
    }
  },
  actions: {
    solidCobaltCloseCorner() {
      const menu = this.runtime.host.view.data;
      menu.solidCobaltCornerHint = {
        title: 'Account and preferences', 'aria-description': null
      };
      menu.solidCobaltCornerMode = { hidden: '' };
      menu.solidCobaltCornerHistory = { hidden: '' };
    },
    solidCobaltCorner(command) {
      const state = this.runtime;
      if (state.overview || !state.documents || state.busy) {
        return;
      }
      state.host.view.container.querySelector('#muze-solid-ui-account-menu')?.hidePopover();
      if (command === 'mode') {
        switchMode(this, !state.reader);
      }
      else if (command === 'undo' || command === 'redo') {
        move(this, command === 'undo');
      }
    },
    solidCobaltReaderMode(read) {
      projectPair(this, read);
      const state = this.runtime;
      if (read) {
        state.editorModes = state.modes;
        state.modes = new Map(state.items.map(item => {
          const code = ['calculation', 'design'].includes(item.kind);
          return [item.id, code ? 'edit' : 'preview'];
        }));
        state.reader = { original: structuredClone(state.items),
          past: [], future: [], hasInputs: state.items.some(item =>
            item.kind === 'command' || controls(item).length) };
      }
      else {
        if (state.reader) {
          state.modes = state.editorModes;
        }
        state.reader = null;
      }
      this.data.solidCobaltEditing = { hidden: null, 'data-reader': read ? '' : null };
      // An embedded Workbench frame has no account corner.
      this.data.solidCobaltReaderBar = { hidden: read && state.host.embedded ? null : '' };
      readerState(this);
    },
    solidCobaltRefreshInputs() {
      const state = this.runtime;
      for (const [index, item] of state.items.entries()) {
        if ((!item.readerInputs && !item.readerInput) || !state.modules.get(item.kind)) {
          continue;
        }
        const row = this.data.solidCobaltBody[index - 1];
        const fields = controls(item, state.unfinishedNumbers);
        // Keep the focused native input mounted while its value changes.
        if (fields.length !== row.readerFields.length || fields.some(({ control }, i) =>
          control['data-reader-value'] !== row.readerFields[i].control['data-reader-value'] ||
          control['aria-label'] !== row.readerFields[i].control['aria-label'])) {
          row.readerFields = fields;
          continue;
        }
        for (const [i, field] of fields.entries()) {
          if (!this.api.sameValue(row.readerFields[i].control, field.control)) {
            row.readerFields[i].control = field.control;
          }
        }
      }
    },
    solidCobaltReaderBlur(event) {
      const state = this.runtime;
      const input = event.target;
      if (!input.matches('[data-reader-value]')) {
        return;
      }
      if (state.reader) {
        state.reader.typing = null;
      }
      else {
        state.timeline.finish();
      }
    },
    solidCobaltReaderInput(event) {
      const input = event.target;
      const state = this.runtime;
      const id = input.dataset.readerValue;
      if (!id || state.busy || state.mounting || state.structuring ||
          state.documents?.owner !== state.host.selectedWebId) {
        return;
      }
      const before = fieldValue(state, input);
      if (before === undefined) {
        return;
      }
      const text = input.value;
      // Preserve unfinished text across focus and mode changes. It has no
      // numeric meaning yet, so keep it outside history and Pod revisions.
      if (!Number.isFinite(numeric(text))) {
        state.unfinishedNumbers.set(id, { text, before });
        this.actions.solidCobaltRefreshInputs();
        return;
      }
      state.unfinishedNumbers.delete(id);
      if (text === before) {
        this.actions.solidCobaltRefreshInputs();
        return;
      }
      const block = input.closest('[data-block-id]').dataset.blockId;
      this.actions.solidCobaltChangeNumber({ id, text, before, block, input });
    },
    solidCobaltChangeNumber({ id, text, before, block, input }) {
      const state = this.runtime;
      const reader = state.reader;
      if (!reader) {
        updateNumber(this, id, text);
        state.timeline.recordDocument(this.api.snapshot(state.items), block, true);
        this.actions.solidCobaltUndoState();
        this.actions.solidCobaltStore();
        return;
      }
      if (!input || reader.typing !== input) {
        reader.past.push({ id, before, after: text });
        reader.typing = input;
      }
      else {
        reader.past.at(-1).after = text;
      }
      reader.future = [];
      reader.active = block;
      updateNumber(this, id, text);
      readerState(this);
    }
  }
};
