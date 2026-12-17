import { muzeSolidNotebookBlockTools as host } from '../block-tools.mjs';

// Keep the host's selection lifecycle, command states and docking. Only
// the floating presentation divides its flat list into expandable rows.
export const solidCobaltFormatting = {
  ...host,
  api: {
    ...host.api,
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
        const buttons = [...row.querySelectorAll('button:enabled')];
        const step = key === 'ArrowRight' ? 1 : -1;
        buttons[buttons.indexOf(button) + step]?.focus();
        return;
      }
      const toolbar = row.parentElement;
      if (key === 'ArrowDown' && button.hasAttribute('aria-controls')) {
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
      if (key === 'ArrowUp' && this.runtime.openTools) {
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
    muzeSolidNotebookRefreshTools() {
      const state = this.runtime;
      const previous = state.toolsRows;
      const docked = state.toolsWasDocked;
      const wasVisible = state.toolsVisible;
      this.api.refreshBlockTools.call(this);
      if (previous !== state.toolsRows || docked !== state.toolsWasDocked) {
        const tools = this.data.muzeSolidNotebookBlockTools;
        const controls = [];
        const text = [];
        const values = [];
        for (const row of tools) {
          if (row.id === 'Dock' || row.id === 'Close') {
            controls.push(row);
          }
          else if (['NameValue', 'InspectNumber', 'InsertValue'].includes(row.id)) {
            values.push(row);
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
