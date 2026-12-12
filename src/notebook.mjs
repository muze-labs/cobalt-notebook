import { app } from '@muze-labs/simplyflow/app';
import { batch, effect, untracked } from '@muze-labs/simplyflow/state';
import {
  brief, capture, draft, evaluate, format, initial, opening, proposal
} from './calculation.mjs';

const key = 'cobalt-notebook.calculation-study.1';
const page = document.body;
const note = page.querySelector('#cn-text');
const dialog = name => page.querySelector('#cn-' + name);
const show = visible => ({ hidden: visible ? null : '' });
const copy = value => JSON.parse(JSON.stringify(value));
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
  const stale = active && plan.source.text !== text;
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
    intro = 'Review the edited note before using this rule.';
  }
  else if (kept) {
    intro = 'Try different values without changing the note. Edit the rule to revise it.';
  }
  return {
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

async function prepare(view, action) {
  view.data.captureError = '';
  try {
    await action(selected());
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
    reset() {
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
        const token = crypto.randomUUID();
        request = { source, token };
        Object.assign(this.data, {
          prompt: brief(source, token), reply: '', replyError: '', copyStatus: ''
        });
        // Never show a previous selection while the new brief is rendering.
        await this.binding.whenIdle();
        if (!dialog('ai').open) {
          dialog('ai').showModal();
        }
      });
    },
    async copy() {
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
        const plan = proposal(this.data.reply, request.token,
          request.source, this.data.text);
        dialog('ai').close();
        this.actions.review(plan);
      }
      catch (error) {
        this.data.replyError = error.message;
      }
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
      return prepare(this, source => this.actions.review(draft(source, this.data.plan)));
    },
    locate(button, id) {
      const { plan, text } = this.data;
      if (plan.source.text !== text) {
        page.querySelector('[data-simply-command="rebind"]').focus();
        return;
      }
      const input = plan.inputs.find(i => i.id === id);
      note.focus();
      note.setSelectionRange(Number(id), Number(id) + input.raw.length);
    },
    async keep() {
      await this.binding.whenIdle();
      const { plan } = this.data;
      if (this.data.keepState.disabled !== null) {
        return;
      }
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
      const inputs = plan.inputs.map(i => i.name + ' = ' + (i.trial || i.raw));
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
    restore(button, id) {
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
