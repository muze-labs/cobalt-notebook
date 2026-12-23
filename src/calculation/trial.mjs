import styles from './trial.css' with { type: 'text' };

export function answer(title, source, result) {
  const { table, error, text, number } = result;
  const row = { title, source, value: '', tables: [] };
  if (table?.cells.length && table.columns.length) {
    row.tables.push({
      columns: table.columns.map(label => ({ label })),
      rows: table.cells.map(cells => ({
        cells: cells.map(value => ({ text: String(value) }))
      }))
    });
  }
  else if (table) {
    row.value = table.cells.length + ' rows';
  }
  else {
    const value = number ?? text;
    row.value = error ?? (value === '' ? '""' : String(value ?? 'No result'));
  }
  return row;
}

export const solidCobaltTrial = {
  styles: { 'solid-cobalt-trial': styles },
  behaviors: {
    solidCobaltMeasureCode(content) {
      // Count visual lines so a wrapped one-line expression can expand too.
      const observer = new ResizeObserver(() => {
        const code = content.parentElement;
        if (!code?.clientWidth || code.hasAttribute('data-expanded')) {
          return;
        }
        const row = this.data.solidCobaltTrialResults[code.dataset.entry];
        if (row) {
          row.more.hidden = content.scrollHeight > content.clientHeight ? null : '';
        }
      });
      observer.observe(content);
      return () => observer.disconnect();
    }
  },
  events: {
    solidCobaltConsoleInput: {
      target() {
        return this.container.querySelector('.solid-cobalt-console textarea');
      },
      type: 'input',
      action: 'solidCobaltColourPrompt'
    },
    solidCobaltConsoleKeys: {
      target() {
        return this.container.querySelector('.solid-cobalt-console');
      },
      type: 'keydown',
      action: 'solidCobaltConsoleKeys'
    }
  },
  commands: {
    solidCobaltToggleConsole(button) {
      if (this.data.solidCobaltConsolePanel.hidden === null) {
        this.actions.solidCobaltConsoleVisible(false);
        button.focus();
        return;
      }
      return this.actions.solidCobaltShowConsole(button);
    },
    async solidCobaltOpenConsole(button, source) {
      if (this.runtime.inspectorFolded) {
        await this.actions.solidCobaltRestoreInspector();
      }
      else if (!this.runtime.inspector) {
        await this.actions.solidCobaltCatalogue();
      }
      return this.actions.solidCobaltShowConsole(button, source);
    },
    solidCobaltTryThis(button) {
      const state = this.runtime;
      const pane = state.inspector?.current;
      if (!pane || !state.calculations?.trialSource(pane.id)) {
        return;
      }
      const body = pane.text.trim();
      const expression = /^return[ \t]+(.+)$/.exec(body);
      return this.actions.solidCobaltShowConsole(button, expression?.[1] ?? body);
    },
    solidCobaltHideConsole() {
      const trial = this.runtime.trial;
      this.actions.solidCobaltConsoleVisible(false);
      const opener = trial.opener;
      if (opener?.checkVisibility() && !opener.closest('[inert]')) {
        opener.focus();
      }
      else {
        this.container.querySelector(
          '.solid-cobalt-inspector [data-simply-command="solidCobaltToggleConsole"]')?.focus();
      }
    },
    solidCobaltClearConsole() {
      const { opener } = this.runtime.trial;
      this.actions.solidCobaltEndTrial();
      return this.actions.solidCobaltShowConsole(opener);
    },
    solidCobaltToggleCode(button, id) {
      const row = this.data.solidCobaltTrialResults[id];
      const expand = row.more['aria-expanded'] !== 'true';
      row.code['data-expanded'] = expand ? '' : null;
      row.more['aria-expanded'] = String(expand);
      row.label = expand ? 'Show less' : 'Show more';
    },
    solidCobaltRecall(button, id) {
      const trial = this.runtime.trial;
      const entry = trial.entries.find(row => row.id === id);
      if (entry) {
        this.actions.solidCobaltShowConsole(trial.opener, entry.source);
      }
    },
    async solidCobaltEvaluateTrial(form) {
      const state = this.runtime;
      const trial = state.trial;
      const field = form.elements.expression;
      const source = field.value;
      if (!trial || trial.busy || !source.trim()) {
        return;
      }
      trial.busy = true;
      state.host.notify('Running calculation…', { progress: true });
      let result;
      try {
        result = await state.calculations.tryCalculation(source);
      }
      catch {
        result = { error: 'Could not load the local calculation tools.' };
      }
      finally {
        trial.busy = false;
        if (!state.busy && !state.syncing) {
          state.host.clearProgress();
        }
      }
      if (state.trial !== trial) {
        return;
      }
      result ??= { error: 'Calculation changed. Run again.' };
      const row = answer(result.error ? 'Error' : 'Result', source, result);
      this.actions.solidCobaltLogTrial(row);
      const count = result.table?.cells.length;
      this.data.solidCobaltTrialMessage = count === undefined
        ? row.value : count + (count === 1 ? ' row' : ' rows');
      if (!result.error && field.value === source) {
        form.reset();
        this.actions.solidCobaltColourPrompt();
      }
      if (form.contains(document.activeElement)) {
        field.focus();
      }
    }
  },
  actions: {
    solidCobaltConsoleVisible(open) {
      this.data.solidCobaltConsolePanel.hidden = open ? null : '';
      this.data.solidCobaltConsoleAvailable['aria-expanded'] = String(open);
    },
    solidCobaltColourPrompt() {
      const { trial, analyse } = this.runtime;
      const source = trial?.field.value;
      this.data.solidCobaltConsoleTokens = source && analyse
        ? analyse(source).tokens : [];
    },
    async solidCobaltShowConsole(opener, source) {
      const state = this.runtime;
      if (!state.calculations?.canTry()) {
        return;
      }
      const panel = this.container.querySelector('.solid-cobalt-console');
      const field = panel.querySelector('textarea');
      const trial = state.trial ??= { entries: [], index: null, field, panel };
      trial.opener = opener;
      if (source !== undefined && field.value !== source) {
        this.actions.solidCobaltKeepPrompt();
        field.value = source;
        trial.index = null;
      }
      if (!state.analyse) {
        this.actions.solidCobaltColour(true);
      }
      this.actions.solidCobaltColourPrompt();
      this.actions.solidCobaltConsoleVisible(true);
      await this.binding.whenIdle();
      if (state.trial === trial) {
        field.focus();
      }
    },
    solidCobaltKeepPrompt() {
      const trial = this.runtime.trial;
      const source = trial.field.value;
      if (source.trim() && !trial.entries.some(row => row.source === source)) {
        this.actions.solidCobaltLogTrial({
          title: 'Unfinished', source, value: '', tables: []
        });
      }
    },
    solidCobaltLogTrial(row) {
      const trial = this.runtime.trial;
      row.make = { hidden: row.title === 'Result' &&
        this.api.solidCobaltControlCall(row.source) ? null : '' };
      row.id = String(trial.entries.length);
      row.code = { 'data-entry': row.id };
      row.more = { hidden: '', 'aria-expanded': 'false' };
      row.label = 'Show more';
      const tokens = this.runtime.analyse?.(row.source).tokens;
      row.tokens = tokens?.length ? tokens : [{ text: row.source, style: {} }];
      trial.entries.push(row);
      trial.index = null;
      this.data.solidCobaltTrialResults = [...trial.entries];
      trial.panel.querySelector('.solid-cobalt-console-log').scrollTop = 0;
    },
    solidCobaltConsoleKeys(event) {
      const trial = this.runtime.trial;
      if (!trial || event.isComposing || event.shiftKey || event.altKey) {
        return;
      }
      const field = trial.field;
      if (event.key === 'Escape') {
        event.preventDefault();
        this.commands.call('solidCobaltHideConsole');
      }
      else if (event.target === field && event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) {
          field.form.requestSubmit();
        }
      }
      else if (event.target === field && !event.ctrlKey && !event.metaKey &&
          field.selectionStart === field.selectionEnd) {
        const up = event.key === 'ArrowUp';
        const down = event.key === 'ArrowDown';
        const before = field.value.slice(0, field.selectionStart);
        const after = field.value.slice(field.selectionEnd);
        if (!(up && !before.includes('\n') || down && !after.includes('\n'))) {
          return;
        }
        if (trial.index === null) {
          if (!up || !trial.entries.length) {
            return;
          }
          // The draft sits just after the last run, even if keeping
          // unfinished input adds another entry to the transcript.
          trial.draft = field.value;
          trial.draftIndex = trial.entries.length;
          this.actions.solidCobaltKeepPrompt();
          trial.index = trial.draftIndex;
        }
        const index = trial.index + (up ? -1 : 1);
        if (index < 0) {
          return;
        }
        event.preventDefault();
        if (index === trial.draftIndex) {
          trial.index = null;
          field.value = trial.draft;
        }
        else {
          trial.index = index;
          field.value = trial.entries[index].source;
        }
        this.actions.solidCobaltColourPrompt();
        const caret = up && field.value.includes('\n') ? 0 : field.value.length;
        field.setSelectionRange(caret, caret);
      }
    },
    solidCobaltEarlierResults() {
      const trial = this.runtime.trial;
      if (!trial.entries.some(row => row.title === 'Result' || row.title === 'Error')) {
        return;
      }
      for (const row of trial.entries) {
        if (row.title === 'Result' || row.title === 'Error') {
          row.make = { hidden: '' };
          row.title = 'Earlier ' + row.title.toLowerCase();
        }
      }
      this.data.solidCobaltTrialResults = [...trial.entries];
    },
    solidCobaltEndTrial() {
      this.runtime.trial.field.form.reset();
      this.runtime.trial = null;
      this.data.solidCobaltConsoleTokens = [];
      this.actions.solidCobaltConsoleVisible(false);
      this.data.solidCobaltTrialResults = [];
      this.data.solidCobaltTrialMessage = '';
    }
  }
};
