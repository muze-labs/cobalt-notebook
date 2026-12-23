import { localSource } from './records.mjs';
import { numeric } from './values.mjs';

function numbers(app) {
  return app.api.definitions(app.runtime.items).filter(entry => entry.kind === 'number');
}

function showChoice(app, fields, suggestDestination = true) {
  const edit = app.runtime.buttonEdit;
  const action = edit.actions.find(row => row.name === fields.operation.value);
  app.data.solidCobaltActionDescription = action
    ? [edit.revision, action.text].filter(Boolean).join('\n') : '';
  if (suggestDestination && !edit.item && action) {
    const index = edit.numbers.findIndex(entry => entry.value.name === action.slot);
    if (index >= 0) {
      fields.destination.selectedIndex = index;
    }
  }
  app.data.solidCobaltArgumentField = {
    hidden: fields.argument.selectedIndex === 1 ? null : ''
  };
  app.data.solidCobaltFixedAmount = {
    hidden: fields.argument.selectedIndex > 1 ? '' : null
  };
}

async function loadActions(app, fields, original) {
  const state = app.runtime;
  const edit = state.buttonEdit;
  const source = edit.sources[fields.provider.selectedIndex];
  const request = ++edit.request;
  edit.actions = [];
  edit.revision = null;
  app.data.solidCobaltActionChoices = [];
  app.data.solidCobaltActionDescription = '';
  app.data.solidCobaltButtonError = '';
  if (!source) {
    return;
  }
  let actions = edit.items[0].actions;
  if (!source.target) {
    state.host.clearProgress();
  }
  if (source.target) {
    state.host.notify('Reading kept actions…', { progress: true });
    try {
      const link = { target: source.target };
      if (original?.revision) {
        link.at = original.revision;
      }
      const { book, step } = await localSource(state.documents, link);
      if (edit !== state.buttonEdit || request !== edit.request) {
        return;
      }
      const kept = step.id === book.working ? book.revisions.get(step.parent) : step;
      if (!kept) {
        throw new Error('button: Keep a revision of the source notebook first.');
      }
      edit.revision = kept.id;
      actions = kept.blocks?.[0].actions;
    }
    catch (error) {
      if (edit === state.buttonEdit && request === edit.request) {
        app.data.solidCobaltButtonError = error.message;
      }
      return;
    }
    finally {
      if (request === edit.request) {
        state.host.clearProgress();
      }
    }
  }
  edit.actions = actions ?? [];
  app.data.solidCobaltActionChoices = edit.actions.map(action => ({ label: action.name }));
  await app.binding.whenIdle();
  if (edit !== state.buttonEdit || request !== edit.request) {
    return;
  }
  // A new list already selects its first option. A later assignment can
  // overwrite a choice made while the remaining bindings were finishing.
  if (original) {
    fields.operation.selectedIndex = edit.actions.findIndex(row => row.id === original.actionId);
  }
  if (original && fields.operation.selectedIndex < 0) {
    app.data.solidCobaltButtonError = 'The saved action is missing. Choose a replacement.';
  }
  else if (!edit.actions.length) {
    app.data.solidCobaltButtonError = source.target
      ? 'No actions in this kept revision.'
      : 'Choose another notebook or use Console → Define action.';
  }
  showChoice(app, fields);
}

async function openButton(app, id) {
  const state = app.runtime;
  if (state.reader || state.busy || state.mounting) {
    return;
  }
  const item = id && state.items.find(entry => entry.id === id);
  const value = item?.value;
  const dialog = app.container.querySelector('.solid-cobalt-button-dialog');
  const fields = dialog.querySelector('form').elements;
  const edit = {
    item, items: state.items, after: state.active, step: state.timeline.current(),
    numbers: numbers(app), actions: [], request: 0,
    sources: [{ label: 'This notebook' }]
  };
  if (!edit.numbers.length) {
    state.host.notify('Name a number in the notebook first.');
    return;
  }
  state.buttonEdit = edit;
  state.host.notify('Finding actions…', { progress: true });
  try {
    await state.modules.require('command');
    const shelf = state.documents.localShelf();
    for (const copy of await shelf.refreshIndex()) {
      if (copy.notebook && copy.notebook !== state.documents.book?.id &&
          copy.id !== state.documents.id) {
        edit.sources.push({ label: copy.title + ' · ' + copy.shortId, target: copy.notebook });
      }
    }
  }
  catch {
    state.host.notify('Could not load the local library. Try this notebook’s actions.');
  }
  finally {
    state.host.clearProgress();
  }
  if (edit !== state.buttonEdit || state.items !== edit.items) {
    return;
  }
  if (value?.provider && !edit.sources.some(row => row.target === value.provider)) {
    edit.sources.push({ label: 'Missing linked notebook', target: value.provider });
  }
  const labels = edit.numbers.map(entry => ({ label: entry.value.name }));
  app.data.solidCobaltDestinations = labels;
  app.data.solidCobaltArguments = [
    { label: 'Fixed number' }, { label: 'Reader fills in a field' }, ...labels
  ];
  app.data.solidCobaltActionSources = edit.sources.map(({ label }) => ({ label }));
  fields.caption.value = value?.text ?? '';
  fields.initial.value = value?.initial ?? '1';
  fields.prompt.value = value?.prompt || 'Amount';
  await app.binding.whenIdle();
  fields.provider.selectedIndex = edit.sources.findIndex(row => row.target === value?.provider);
  fields.destination.selectedIndex = value
    ? edit.numbers.findIndex(row => row.id === value.destination) : 0;
  fields.argument.selectedIndex = value?.prompt ? 1 : 0;
  if (value?.argumentId) {
    const index = edit.numbers.findIndex(row => row.id === value.argumentId);
    fields.argument.selectedIndex = index < 0 ? -1 : index + 2;
  }
  await loadActions(app, fields, value);
  if (edit === state.buttonEdit && state.items === edit.items) {
    return app.actions.solidOpenDialog(dialog);
  }
}

export const solidCobaltButtonEditor = {
  events: {
    solidCobaltButtonChoice: {
      target() {
        return this.container.querySelector('.solid-cobalt-button-dialog');
      },
      type: 'change', action: 'solidCobaltButtonChoice'
    }
  },
  actions: {
    solidCobaltButtonChoice(event) {
      const field = event.target;
      if (field.name === 'provider') {
        return loadActions(this, field.form.elements);
      }
      if (field.name === 'operation' || field.name === 'argument') {
        showChoice(this, field.form.elements, field.name === 'operation');
      }
    }
  },
  commands: {
    solidCobaltAddButton() {
      return openButton(this);
    },
    solidCobaltEditButton(button, id) {
      return openButton(this, id);
    },
    async solidCobaltSaveButton(form) {
      const state = this.runtime;
      const edit = state.buttonEdit;
      const fields = form.elements;
      const action = edit.actions.find(row => row.name === fields.operation.value);
      const destination = edit.numbers[fields.destination.selectedIndex];
      const source = edit.sources[fields.provider.selectedIndex];
      const argument = fields.argument.selectedIndex;
      const prompt = argument === 1 ? fields.prompt.value.trim() : '';
      const initial = argument > 1 ? '1' : fields.initial.value.trim();
      const text = fields.caption.value.trim();
      if (!text || !destination || !action || !source || argument < 0 ||
          Boolean(source.target) !== Boolean(edit.revision) ||
          (argument === 1 && !prompt) || !Number.isFinite(numeric(initial))) {
        this.data.solidCobaltButtonError = 'Check the action, label, target and amount.';
        return;
      }
      const value = { text, prompt, initial, actionId: action.id, destination: destination.id };
      if (source.target) {
        value.provider = source.target;
        value.revision = edit.revision;
      }
      if (argument > 1) {
        value.argumentId = edit.numbers[argument - 2].id;
      }
      await this.actions.solidCloseDialog(form.closest('dialog'));
      if (state.items !== edit.items || state.reader || state.busy ||
          state.timeline.current() !== edit.step) {
        state.host.notify('The notebook changed. Review the button again.');
        return;
      }
      const items = state.items.slice();
      const item = edit.item ?? this.api.block('command');
      const index = items.findIndex(row => row.id === (edit.item?.id ?? edit.after));
      if (index >= 0) {
        items.splice(edit.item ? index : index + 1, edit.item ? 1 : 0, { ...item, value });
        this.actions.solidCobaltStructure(items, item.id);
      }
    }
  }
};
