import { validName } from './plan.mjs';
import { numeric } from './values.mjs';

function loadDefinition(app, form) {
  const { items, source } = app.runtime.actionEditor;
  const fields = form.elements;
  const index = fields.definition.selectedIndex - 1;
  const action = items[0].actions?.[index];
  fields.actionName.value = action?.name ?? '';
  fields.code.value = action?.text ?? source;
  app.data.solidCobaltActionError = '';
}

async function testDefinition(app, form, save) {
  const state = app.runtime;
  const edit = state.actionEditor;
  if (!edit || edit.testing) {
    return;
  }
  const fields = form.elements;
  const text = fields.code.value;
  const name = fields.actionName.value.trim();
  const amount = numeric(fields.amount.value);
  const index = fields.definition.selectedIndex - 1;
  const actions = [...(edit.items[0].actions ?? [])];
  const id = actions[index]?.id ?? 'urn:uuid:' + crypto.randomUUID();
  if (save && (!validName(name) || actions.some(row => row.name === name && row.id !== id))) {
    app.data.solidCobaltActionError = 'Choose a unique action name using letters, digits and underscores.';
    return;
  }
  edit.testing = true;
  state.host.notify('Testing action…', { progress: true });
  try {
    const analyse = state.analyse ?? (await app.api.loadSyntax()).analyse;
    const { names, problem } = analyse(text);
    const [slot] = names;
    if (problem || names.size !== 1 || !validName(slot)) {
      throw new Error('action: Assign to one named number, for example $.hours += amount.');
    }
    const input = app.api.definitions(edit.items).find(entry =>
      entry.kind === 'number' && entry.value.name === slot);
    const before = input ? numeric(input.value.text) : 0;
    const result = await state.calculations?.tryAction({ text, slot, before, amount });
    if (!result || state.items !== edit.items || state.actionEditor !== edit ||
        !form.closest('dialog').open || fields.code.value !== text ||
        fields.actionName.value.trim() !== name || fields.definition.selectedIndex !== index + 1 ||
        numeric(fields.amount.value) !== amount) {
      app.data.solidCobaltActionError = 'Check the number and try again with local calculations running.';
      return;
    }
    if (result.error) {
      app.data.solidCobaltActionError = result.error;
      return;
    }
    app.data.solidCobaltActionError = slot + ' · ' + before + ' → ' + result.number +
      (input ? ' (private test)' : ' (test starting at zero)');
    if (!save) {
      return;
    }
    const action = { id, name, text, slot };
    actions[index < 0 ? actions.length : index] = action;
    await app.actions.solidCloseDialog(form.closest('dialog'));
    if (state.items !== edit.items || state.reader || state.busy ||
        state.timeline.current() !== edit.step) {
      state.host.notify('The notebook changed. Review the definition again.');
      return;
    }
    const items = state.items.slice();
    items[0] = { ...items[0], actions };
    app.actions.solidCobaltClearInspector();
    app.actions.solidCobaltStructure(items, state.active);
    state.host.notify('Action saved. Use + → Button or form to place it.');
  }
  catch (error) {
    app.data.solidCobaltActionError = error.message;
  }
  finally {
    edit.testing = false;
    state.host.clearProgress();
  }
}

export const solidCobaltActionEditor = {
  events: {
    solidCobaltChooseDefinition: {
      target() {
        return this.container.querySelector('.solid-cobalt-action-dialog select');
      },
      type: 'change', action: 'solidCobaltChooseDefinition'
    }
  },
  actions: {
    solidCobaltChooseDefinition(event) {
      loadDefinition(this, event.target.form);
    }
  },
  commands: {
    async solidCobaltDefineAction() {
      const state = this.runtime;
      if (state.reader || !state.trial || state.busy) {
        return;
      }
      const dialog = this.container.querySelector('.solid-cobalt-action-dialog');
      const form = dialog.querySelector('form');
      state.actionEditor = {
        items: state.items, source: state.trial.field.value, step: state.timeline.current()
      };
      this.data.solidCobaltActionNames = [{ label: 'New action' },
        ...(state.items[0].actions ?? []).map(action => ({ label: action.name }))];
      form.reset();
      await this.binding.whenIdle();
      form.elements.definition.selectedIndex = 0;
      loadDefinition(this, form);
      return this.actions.solidOpenDialog(dialog);
    },
    solidCobaltTestAction(button) {
      return testDefinition(this, button.form, false);
    },
    solidCobaltSaveAction(form) {
      return testDefinition(this, form, true);
    }
  }
};
