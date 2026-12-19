import { muzeSolidNotebookBlockTools as host } from '../block-tools.mjs';

// Keep the host's selection and docking lifecycle. Both layouts use
// Notebook's grouped controls, including Block and the heading buttons.
export const solidCobaltFormatting = {
  ...host,
  api: {
    ...host.api,
    positionBlockTools: host.actions.muzeSolidNotebookPositionTools,
    refreshBlockTools: host.actions.muzeSolidNotebookRefreshTools
  },
  events: {
    ...host.events,
    solidCobaltToolKeys: {
      target() {
        return this.container;
      },
      type: 'keydown', action: 'solidCobaltToolKey'
    }
  },
  commands: {
    ...host.commands,
    solidCobaltToggleTools(button, group) {
      this.actions.solidCobaltShowTools(
        this.runtime.openTools === group ? null : group);
    }
  },
  actions: {
    ...host.actions,
    solidCobaltToolKey(event) {
      const button = event.target;
      const row = button.closest?.('.solid-cobalt-tool-row');
      if (!row || !button.matches('button') || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      const key = event.key;
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        event.preventDefault();
        const buttons = [...row.querySelectorAll('button:enabled:not([hidden])')];
        const step = key === 'ArrowRight' ? 1 : -1;
        buttons[buttons.indexOf(button) + step]?.focus();
        return;
      }
      const toolbar = row.parentElement;
      const docked = this.runtime.toolsDocked;
      const enterGroup = docked ? 'ArrowUp' : 'ArrowDown';
      const leaveGroup = docked ? 'ArrowDown' : 'ArrowUp';
      if (key === enterGroup && button.hasAttribute('aria-controls')) {
        event.preventDefault();
        const group = button.dataset.simplyValue;
        const panel = toolbar.querySelector('#' + button.getAttribute('aria-controls'));
        this.actions.solidCobaltShowTools(group);
        // Binding can take more than one frame. As in the host toolbar,
        // wait for visibility and respect focus moving away in the meantime.
        const enter = () => {
          if (!button.matches(':focus') || this.runtime.openTools !== group) {
            return;
          }
          if (panel.hidden) {
            requestAnimationFrame(enter);
            return;
          }
          panel.querySelector('button:enabled')?.focus();
        };
        enter();
      }
      if (key === leaveGroup && this.runtime.openTools) {
        event.preventDefault();
        toolbar.querySelector('[aria-expanded="true"]')?.focus();
        this.actions.solidCobaltShowTools(null);
      }
    },
    solidCobaltShowTools(group) {
      this.runtime.openTools = group;
      for (const name of ['Text', 'Values']) {
        const open = name === group;
        this.data['solidCobalt' + name + 'Toggle'] = {
          'aria-expanded': String(open)
        };
        this.data['solidCobalt' + name + 'Group'] = { hidden: open ? null : '' };
      }
    },
    muzeSolidNotebookPositionTools() {
      const state = this.runtime;
      if (!state.toolsDocked || !state.toolsContext) {
        this.api.positionBlockTools.call(this);
        this.data.solidCobaltToolbar = {
          ...this.data.muzeSolidNotebookBlockToolbar, 'data-docked': null
        };
        return;
      }
      // The host hides its floating bar on every docked refresh.
      // Binding that transient inert state would drop keyboard focus.
      this.data.solidCobaltToolbar = {
        ...this.data.muzeSolidNotebookBlockToolbar,
        'data-docked': '', style: 'visibility:visible;',
        inert: null, 'aria-hidden': null
      };
      if (state.toolsFocusRequested) {
        state.toolsFocusRequested = false;
        this.binding.whenIdle().then(() => {
          this.container.querySelector('[data-docked] button:enabled')?.focus();
        });
      }
    },
    muzeSolidNotebookRefreshTools() {
      const state = this.runtime;
      const previous = state.toolsRows;
      const docked = state.toolsWasDocked;
      const wasVisible = state.toolsVisible;
      this.api.refreshBlockTools.call(this);
      if (previous !== state.toolsRows || docked !== state.toolsWasDocked) {
        // Notebook owns its bottom bar. Avoid a second flat set of
        // commands in the Workbench shell when docking.
        if (state.toolsDocked) {
          state.host.view.data.muzeSolidUiAppTools = state.documentTools;
        }
        const tools = this.data.muzeSolidNotebookBlockTools;
        const controls = [];
        const text = [];
        const values = [];
        // Keep the full accessible names and tooltips supplied by the host.
        const valueLabels = {
          NameValue: 'Name', InspectNumber: 'Inspect', InsertValue: 'Insert'
        };
        for (const row of tools) {
          if (row.id === 'Close' && state.toolsDocked) {
            continue;
          }
          if (row.id === 'Dock' || row.id === 'Close') {
            controls.push(row);
          }
          else if (Object.hasOwn(valueLabels, row.id)) {
            values.push({ ...row, label: valueLabels[row.id] });
          }
          else {
            text.push(row);
          }
        }
        this.data.solidCobaltWindowTools = controls;
        this.data.solidCobaltTextTools = text;
        this.data.solidCobaltValuesTools = values;
      }
      if (previous !== state.toolsRows || (wasVisible && !state.toolsVisible)) {
        this.actions.solidCobaltShowTools(null);
      }
    }
  }
};
