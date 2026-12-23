import { localSource } from './records.mjs';
import { numeric } from './values.mjs';

async function resolveAction(state, value) {
  let title = state.items[0];
  if (value.provider) {
    try {
      const { step } = await localSource(state.documents, {
        target: value.provider, at: value.revision
      });
      title = step.blocks?.[0];
    }
    catch {
      throw new Error('button: Open the linked notebook with the saved revision on this device, then try again.');
    }
  }
  const action = title?.actions?.find(row => row.id === value.actionId);
  if (!action) {
    throw new Error('button: Action unavailable. Check the button and its source.');
  }
  return action;
}

function numberAt(entries, state, id) {
  const entry = entries.find(item => item.kind === 'number' && item.id === id);
  if (!entry || state.unfinishedNumbers.has(id.slice(9)) ||
      !Number.isFinite(numeric(entry.value.text))) {
    throw new Error('button: Check the named number before running this action.');
  }
  return entry.value;
}

export const solidCobaltButtons = {
  commands: {
    solidCobaltInvoke(form) {
      const id = form.closest('[data-block-id]').dataset.blockId;
      return this.actions.solidCobaltInvokeAction(id, form.elements.amount.value);
    }
  },
  actions: {
    async solidCobaltInvokeAction(id, input) {
      const state = this.runtime;
      const { items, reader, calculations } = state;
      const item = items.find(row => row.id === id);
      if (item?.kind !== 'command' || state.busy || state.mounting || state.invoking) {
        return;
      }
      const target = this.data.solidCobaltBody.find(row => row.id === id).buttons[0];
      if (!calculations?.canTry()) {
        target.message = 'Wait for local calculations or enable them in Inspector.';
        return;
      }
      const current = calculations.review();
      const value = item.value;
      target.message = '';
      state.invoking = true;
      state.host.notify('Running action…', { progress: true });
      try {
        const entries = this.api.definitions(items);
        const destination = numberAt(entries, state, value.destination);
        const before = destination.text;
        const argument = value.argumentId
          ? numberAt(entries, state, value.argumentId).text
          : value.prompt ? input : value.initial;
        const amount = numeric(argument);
        if (!Number.isFinite(amount)) {
          target.message = 'Enter a number.';
          return;
        }
        const { text, slot } = await resolveAction(state, value);
        if (!current() || state.items !== items) {
          return;
        }
        const result = await calculations.tryAction({
          text, slot, before: numeric(before), amount
        });
        if (!current() || !result || state.items !== items || state.reader !== reader ||
            state.busy || state.mounting ||
            state.unfinishedNumbers.has(value.destination.slice(9)) ||
            (value.argumentId && state.unfinishedNumbers.has(value.argumentId.slice(9)))) {
          target.message = 'The notebook changed. Try again.';
          return;
        }
        if (result.error) {
          target.message = result.error;
          return;
        }
        if (!Number.isFinite(result.number)) {
          target.message = 'The action did not return a number.';
          return;
        }
        if (result.number !== numeric(before)) {
          state.timeline.finish();
          this.actions.solidCobaltChangeNumber({
            id: value.destination.slice(9), before, text: String(result.number), block: id
          });
          state.timeline.finish();
        }
        state.host.notify(destination.name + ' · ' + result.number);
      }
      catch (error) {
        target.message = error.message;
      }
      finally {
        state.invoking = false;
        if (!state.busy && !state.syncing) {
          state.host.clearProgress();
        }
      }
    }
  }
};
