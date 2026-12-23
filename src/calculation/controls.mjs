import {
  controlCall, controlValue, callSource, choiceLines, parseChoices
} from './control.mjs';
import { answer } from './trial.mjs';

function selectedCall(state, id) {
  const item = state.items.find(entry => entry.id === id);
  const select = state.editors.get(id)?.element;
  const choice = item?.value.choices?.[select?.selectedIndex];
  if (choice) {
    return callSource(item.value.fn, choice.argument);
  }
}

function projection(app, id) {
  return app.data.solidCobaltBody?.find(row => row.id === id)?.controls?.[0];
}

export const solidCobaltControls = {
  api: { solidCobaltControlCall: controlCall },
  events: {
    solidCobaltChoiceChanged: {
      target() {
        return this.container;
      },
      type: 'change',
      action: 'solidCobaltChoiceChanged'
    }
  },
  commands: {
    solidCobaltMakeControl(button, index) {
      const row = this.runtime.trial?.entries[index];
      const call = row?.title === 'Result' && controlCall(row.source);
      if (!call) {
        return;
      }
      const { fn, argument } = call;
      const label = String(argument).includes('=') ? 'Choice 1' : String(argument);
      return this.actions.solidCobaltControlDialog({
        text: 'Which value should ' + fn + ' use?', fn,
        numeric: typeof argument === 'number', button: 'Run',
        choices: [{ label: label.charAt(0).toUpperCase() + label.slice(1), argument }],
        initial: 0
      });
    },
    solidCobaltEditControl(button, id) {
      const item = this.runtime.items.find(entry => entry.id === id);
      return this.actions.solidCobaltControlDialog(item.value, id);
    },
    async solidCobaltSaveControl(form) {
      const state = this.runtime;
      const edit = state.controlEdit;
      const fields = form.elements;
      let value;
      try {
        value = controlValue({
          ...edit.value, text: fields.question.value, button: fields.caption.value,
          choices: parseChoices(fields.choices.value, edit.value.numeric),
          initial: fields.initial.valueAsNumber - 1
        });
        await state.modules.require('control');
      }
      catch (error) {
        this.data.solidCobaltControlError = error.message;
        return;
      }
      const position = fields.position.selectedIndex + 1;
      await this.actions.solidCloseDialog(form.closest('dialog'));
      if (state.items !== edit.items || state.reader || state.busy ||
          state.mounting || edit.step !== state.timeline.current()) {
        state.host.notify('The notebook changed. Open the control again.');
        return;
      }
      const item = edit.id ? state.items.find(row => row.id === edit.id)
        : this.api.block('control');
      const items = state.items.filter(row => row.id !== item.id);
      items.splice(position, 0, { ...item, value });
      this.actions.solidCobaltClearInspector();
      this.actions.solidCobaltStructure(items, item.id);
    },
    async solidCobaltControlCode(button, id) {
      const state = this.runtime;
      const source = selectedCall(state, id);
      if (!state.calculations?.canTry()) {
        state.host.notify('Start local calculations to use the console.');
        return;
      }
      return this.commands.call('solidCobaltOpenConsole', button, source);
    },
    async solidCobaltRunControl(button, id) {
      const state = this.runtime;
      const source = selectedCall(state, id);
      const target = projection(this, id);
      if (!source || !target || state.controlRun || state.trial?.busy) {
        return;
      }
      state.controlAnswers ??= new Set();
      state.controlAnswers.add(target);
      if (!state.calculations?.canTry()) {
        target.answer = [answer('', source, {
          error: 'Local calculations are unavailable. Check Run in Inspector.'
        })];
        return;
      }
      const run = { id };
      state.controlRun = run;
      state.host.notify('Running calculation…', { progress: true });
      let result;
      try {
        result = await state.calculations.tryCalculation(source);
      }
      catch {
        result = { error: 'Could not load the local calculation tools.' };
      }
      finally {
        if (!state.busy && !state.syncing) {
          state.host.clearProgress();
        }
      }
      if (state.controlRun === run) {
        state.controlRun = null;
        target.answer = [answer('', source, result ??
          { error: 'Calculation changed. Run again.' })];
        await this.binding.whenIdle();
        this.actions.solidCobaltMeasure();
      }
    }
  },
  actions: {
    solidCobaltChoiceChanged(event) {
      if (event.target.matches('.solid-cobalt-question select')) {
        const id = event.target.closest('[data-block-id]').dataset.blockId;
        if (this.runtime.controlRun?.id === id) {
          this.runtime.controlRun = null;
        }
        projection(this, id).answer = [];
      }
    },
    async solidCobaltControlDialog(value, id) {
      const state = this.runtime;
      if (state.reader || state.busy || state.mounting) {
        return;
      }
      const dialog = this.container.querySelector('.solid-cobalt-control-dialog');
      const fields = dialog.querySelector('form').elements;
      const items = state.items.filter(item => item.id !== id);
      state.controlEdit = { value, id, items: state.items, step: state.timeline.current() };
      this.data.solidCobaltPositions = items.map((item, index) => ({
        label: (index + 1) + '. ' + (item.value.name ||
          item.value.text.slice(0, 50) || item.kind)
      }));
      this.data.solidCobaltControlError = '';
      this.data.solidCobaltExampleCall = callSource(value.fn, value.choices[value.initial].argument);
      fields.question.value = value.text;
      fields.choices.value = choiceLines(value.choices);
      fields.initial.value = value.initial + 1;
      fields.caption.value = value.button;
      await this.binding.whenIdle();
      fields.position.selectedIndex = id
        ? state.items.findIndex(item => item.id === id) - 1 : items.length - 1;
      return this.actions.solidOpenDialog(dialog);
    }
  }
};
