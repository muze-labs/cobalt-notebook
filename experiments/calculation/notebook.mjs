import { app } from '@muze-labs/simplyflow/app';
import { batch, effect, untracked } from '@muze-labs/simplyflow/state';
import {
  brief, capture, draft, evaluate, format, initial, opening, proposal,
  exchange, interpret, prepareRequest, upgrade
} from './calculation.mjs';

import { observedChange, paused, recordChange } from './passages.mjs';

const key = 'cobalt-notebook.calculation-study.1';
const page = document.body;
const note = page.querySelector('#cn-text');
const dialog = name => page.querySelector('#cn-' + name);
const show = visible => ({ hidden: visible ? null : '' });
const copy = value => JSON.parse(JSON.stringify(value));
let selection;
let context;
let request;
let confirmation;
let lastSaved;
let saveBlocked = false;

function load() {
  try {
    lastSaved = localStorage.getItem(key);
    if (lastSaved) {
      const state = JSON.parse(lastSaved);
      if (typeof state.text !== 'string' || !Array.isArray(state.cases) ||
          !Array.isArray(state.plan.inputs)) {
        throw new Error('Notebook: Unreadable draft.');
      }
      upgrade(state.plan);
      upgrade(state.accepted);
      for (const trial of state.cases) {
        upgrade(trial.plan);
      }
      return state;
    }
  }
  catch {
    saveBlocked = true;
  }
  return initial();
}

function persist(json) {
  try {
    if (saveBlocked || localStorage.getItem(key) !== lastSaved) {
      saveBlocked = true;
      return 'Saving paused. Check other tabs or browser storage.';
    }
    if (lastSaved !== json) {
      localStorage.setItem(key, json);
      lastSaved = json;
    }
    return 'Saved on this device';
  }
  catch {
    return 'Not saved. Browser storage unavailable.';
  }
}

function signature(plan) {
  return JSON.stringify([plan.inputs.map(i => i.name), plan.formula,
    plan.unit, plan.assumption]);
}

function display({ text, plan, cases }) {
  const active = plan.inputs.length > 0;
  const stale = paused(plan, text);
  const trying = plan.inputs.some(i => i.trial !== '');
  const kept = plan.kept === signature(plan);
  let answer = '—';
  let original = '—';
  let warning = '';
  let valid = false;
  if (active && !stale) {
    try {
      const { result, unused } = evaluate(plan);
      original = format(result, plan.unit);
      answer = format(evaluate(plan, true).result, plan.unit);
      if (unused.length) {
        warning = 'Outside the rule: ' + unused.join(', ') + '.';
      }
      valid = true;
    }
    catch (error) {
      warning = error.message;
    }
  }
  let intro = 'Check the names and rule. Select a blue number to find it in the note.';
  if (!active) {
    intro = 'Select text and ask an AI or build a rule by hand.';
  }
  else if (stale) {
    intro = plan.changes === null
      ? 'This edit could not be tracked. Review and reassign the input names.'
      : 'Review the edited note before using this rule.';
  }
  else if (kept) {
    intro = 'Try different values without changing the note. Edit the rule to revise it.';
  }
  const missing = (plan.missing ?? []).filter(name =>
    !plan.inputs.some(input => input.name === name));
  const repair = missing.length && !stale && !kept
    ? 'No confirmed passage for ' + missing.join(', ') +
      '. Rename the right input, give a selection a value or revise the rule.'
    : '';
  return {
    repair, canInterpret: show(active && !stale),
    stale: show(stale), trying: show(trying), panel: show(active),
    blank: show(!active && text === opening), intro, warning,
    empty: cases.length ? '' : 'Keep a calculation to save and compare different assumptions.',
    origin: !active ? 'No rule' : stale ? 'Paused' : kept ? 'Kept' : plan.origin,
    answerLabel: stale ? 'Paused' : trying ? 'What if?' : kept ? 'Result' : 'Preview',
    original, answer,
    keepState: { ...show(!kept), disabled: valid ? null : '' },
    saveState: { ...show(kept), disabled: valid ? null : '' },
    canSaveTrial: kept && valid,
    removeLabel: kept ? 'Remove calculation' : 'Discard draft'
  };
}

function selected() {
  const { selectionStart: start, selectionEnd: end, value } = note;
  return start === end ? capture(value) : capture(value, start, end);
}

async function prepare(view, action, read = selected) {
  view.data.captureError = '';
  try {
    await action(read());
  }
  catch (error) {
    view.data.captureError = error.message;
    note.focus();
  }
}

function confirmAction(view, title, text, label, action) {
  Object.assign(view.data, { confirmTitle: title, confirmText: text,
    confirmLabel: label });
  confirmation = action;
  dialog('confirm').showModal();
}

function focusRule() {
  page.querySelector('#cn-heading').focus();
}

const state = load();
const notebook = app({
  container: page,
  data: {
    ...state, ...display(state), captureError: '', storage: '',
    canRemoveValue: show(false), quote: '', inputName: '', inputValue: '', reason: '', meaningError: '',
    choices: [], hasChoices: show(false),
    reply: '', prompt: '', replyError: '', copyStatus: '', description: '',
    confirmTitle: '', confirmText: '', confirmLabel: ''
  },
  actions: {
    review(plan) {
      this.data.plan = plan;
      this.data.captureError = '';
      focusRule();
    }
  },
  commands: {
    guide() {
      dialog('guide').showModal();
    },
    close(button) {
      button.closest('dialog').close();
    },
    confirm() {
      dialog('confirm').close();
      confirmation();
    },
    async reset() {
      await this.binding.whenIdle();
      confirmAction(this, 'Reset this study?',
        'Replace this note and clear all saved trials on this device.',
        'Reset study', () => {
          batch(() => Object.assign(this.data, initial(), { captureError: '' }));
          note.focus();
        });
    },
    sample() {
      this.actions.review(initial().plan);
    },
    async ask() {
      await this.binding.whenIdle();
      return prepare(this, async source => {
        context = exchange(source, copy(this.data.plan));
        this.data.reply = '';
        this.data.hasChoices = show(context.choices.length);
        this.data.choices = copy(context.choices);
        // Never show a previous selection while the new brief is rendering.
        await this.binding.whenIdle();
        if (!dialog('ai').open) {
          dialog('ai').showModal();
        }
      });
    },
    async copy() {
      await this.binding.whenIdle();
      try {
        this.data.copyStatus = 'Copying…';
        await navigator.clipboard.writeText(this.data.prompt);
        this.data.copyStatus = 'Copied';
      }
      catch {
        dialog('ai').querySelector('[readonly]').select();
        this.data.copyStatus = 'Copy the selected brief manually.';
      }
    },
    async preview() {
      await this.binding.whenIdle();
      if (!dialog('ai').open) {
        return;
      }
      try {
        const plan = proposal(this.data.reply, request, this.data.text);
        dialog('ai').close();
        this.actions.review(plan);
      }
      catch (error) {
        this.data.replyError = error.message;
      }
    },
    async meaning() {
      await this.binding.whenIdle();
      const { plan } = this.data;
      const { selectionStart: start, selectionEnd: end } = note;
      const quote = note.value.slice(start, end);
      if (paused(plan, note.value) || !plan.inputs.length) {
        this.data.captureError = 'Build or review the calculation first.';
        note.focus();
        return;
      }
      if (!quote.trim() || quote.length > 80 ||
          start < plan.source.start || end > plan.source.end) {
        this.data.captureError =
          'Select a word or phrase in the calculation passage (up to 80 characters).';
        note.focus();
        return;
      }
      const existing = plan.inputs.find(input => input.meaning &&
        input.target.range[0] === start && input.target.range[1] === end);
      selection = { start, end, id: existing?.id };
      Object.assign(this.data, {
        captureError: '', quote, meaningError: '',
        canRemoveValue: show(existing),
        inputName: existing?.name ?? '', inputValue: existing?.raw ?? '',
        reason: existing?.meaning.reason ?? ''
      });
      await this.binding.whenIdle();
      dialog('meaning').showModal();
    },
    async interpret() {
      await this.binding.whenIdle();
      const { plan, inputName, inputValue, reason } = this.data;
      try {
        const updated = interpret(plan, selection.start, selection.end,
          inputName.trim(), inputValue.trim(), reason.trim());
        dialog('meaning').close();
        this.actions.review(updated);
      }
      catch (error) {
        this.data.meaningError = error.message;
      }
    },
    removeValue() {
      const { plan } = this.data;
      const inputs = plan.inputs.filter(input => input.id !== selection.id);
      dialog('meaning').close();
      this.actions.review({ ...plan, inputs, kept: false, origin: 'By hand' });
    },
    async manual() {
      await this.binding.whenIdle();
      return prepare(this, source => this.actions.review(draft(source)));
    },
    async rebind() {
      await this.binding.whenIdle();
      const { source } = this.data.plan;
      const usedExcerpt = source.start > 0 || source.end < source.text.length;
      if (usedExcerpt && note.selectionStart === note.selectionEnd) {
        this.data.captureError = 'Select the updated passage to review it.';
        note.focus();
        return;
      }
      // Undo or selecting a word can leave a selection in a whole-note rule.
      const read = usedExcerpt ? selected : () => capture(note.value);
      return prepare(this, next => {
        this.actions.review(draft(next, this.data.plan));
      }, read);
    },
    locate(button, id) {
      const { plan, text } = this.data;
      if (paused(plan, text)) {
        page.querySelector('[data-simply-command="rebind"]').focus();
        return;
      }
      const input = plan.inputs.find(i => i.id === id);
      note.focus();
      note.setSelectionRange(...input.target.range);
    },
    async keep() {
      await this.binding.whenIdle();
      const { plan } = this.data;
      if (this.data.keepState.disabled !== null) {
        return;
      }
      plan.missing = [];
      plan.kept = signature(plan);
      this.data.accepted = copy(plan);
      focusRule();
    },
    async clearTrial() {
      await this.binding.whenIdle();
      batch(() => {
        for (const input of this.data.plan.inputs) {
          input.trial = '';
        }
      });
      focusRule();
    },
    async remove() {
      await this.binding.whenIdle();
      const d = this.data;
      if (d.accepted && signature(d.plan) !== d.plan.kept) {
        this.actions.review(copy(d.accepted));
        return;
      }
      confirmAction(this, 'Remove calculation?',
        'Your note and saved trials will stay available.', 'Remove', () => {
          d.accepted = null;
          d.plan = { inputs: [], formula: '', unit: '', assumption: '' };
          note.focus();
        });
    },
    async saveTrial() {
      await this.binding.whenIdle();
      if (!this.data.canSaveTrial) {
        return;
      }
      this.data.description = '';
      dialog('save').showModal();
    },
    async record() {
      await this.binding.whenIdle();
      const { title, text, plan, description, answer } = this.data;
      const inputs = plan.inputs.map(i => {
        const quote = i.meaning ? ' (“' + i.meaning.quote + '”)' : '';
        return i.name + quote + ' = ' + (i.trial || i.raw);
      });
      if (!this.data.canSaveTrial || !dialog('save').open) {
        return;
      }
      this.data.cases.unshift({
        id: crypto.randomUUID(), title, text, plan: copy(plan), result: answer,
        label: description.trim() || title || 'Untitled trial',
        summary: [inputs.join(', '), plan.formula, plan.assumption].join(' · ')
      });
      dialog('save').close();
      page.querySelector('.cn-history h2').focus();
    },
    async restore(button, id) {
      await this.binding.whenIdle();
      const saved = this.data.cases.find(entry => entry.id === id);
      confirmAction(this, 'Reopen this trial?',
        'Replace the working note and calculation with this saved trial.',
        'Reopen trial', () => {
          batch(() => Object.assign(this.data, {
            title: saved.title, text: saved.text, plan: copy(saved.plan),
            accepted: copy(saved.plan), captureError: ''
          }));
          focusRule();
        });
    }
  }
});

// Use a one-way SimplyFlow field here. A delayed second write of the text
// can restore a pre-reset note without its edits.
// Let native editing handle selection, undo and composition. Pair events
// in the same task only, so a cancelled beforeinput cannot explain a later
// change. Save the edit evidence and its resulting text together.
let pending;
note.addEventListener('beforeinput', event => {
  const before = {
    text: note.value, start: note.selectionStart, end: note.selectionEnd,
    inputType: event.inputType, data: event.data, composing: event.isComposing
  };
  pending = before;
  setTimeout(() => {
    if (pending === before) {
      pending = null;
    }
  }, 0);
});
note.addEventListener('input', event => {
  const before = pending;
  pending = null;
  const { plan, accepted, text } = notebook.data;
  const change = before?.text === text && !event.isComposing
    ? observedChange(before, note.value, event.inputType) : null;
  batch(() => {
    recordChange(plan, text, change);
    recordChange(accepted, text, change);
    notebook.data.text = note.value;
  });
}, { capture: true });

// A change of disclosure invalidates any reply to the previous brief.
effect(() => {
  const choices = notebook.data.choices;
  if (context) {
    request = prepareRequest(context, choices);
    untracked(() => {
      Object.assign(notebook.data, {
        prompt: brief(request), replyError: '', copyStatus: ''
      });
    });
  }
});

// Keep the exchange transient. Only the note, calculation and trials persist.
effect(() => {
  const { title, text, plan, accepted, cases } = notebook.data;
  const state = { title, text, plan, accepted, cases };
  const json = JSON.stringify(state);
  const projection = display(state);
  untracked(() => {
    Object.assign(notebook.data, projection, { storage: persist(json) });
  });
});
