import { tableToolbar, tableToolState } from '../tables/toolbar.mjs';
import { muzeSolidNotebookBlockTools as host } from '../block-tools.mjs';

// Keep the host's selection and docking lifecycle. Both layouts use
// Notebook's grouped controls, including Block and the heading buttons.
export const solidCobaltFormatting = {
  ...host,
  api: {
    ...host.api,
    placeToolbar: host.components.solidToolbar.actions.solidToolbarPlacement,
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
    solidCobaltTableToolState: tableToolState,
    solidCobaltRequestTableTools(id) {
      const state = this.runtime;
      state.toolsRequested = id + '\ntable';
      state.toolsFocusRequested = true;
      state.toolsDismissed = '';
      this.actions.muzeSolidNotebookRefreshTools();
      this.actions.solidCobaltShowTools('Table');
    },
    muzeSolidNotebookToolsEvent(event) {
      const grid = event.target.closest?.('[data-kind=table] .solid-cobalt-grid');
      if (grid && event.type === 'keydown' && !event.isComposing &&
          event.ctrlKey && event.code === 'Space') {
        event.preventDefault();
        event.stopImmediatePropagation();
        return this.actions.solidCobaltRequestTableTools(
          grid.closest('[data-block-id]').dataset.blockId);
      }
      host.actions.muzeSolidNotebookToolsEvent.call(this, event);
      // A late focus change between pick buttons must not dismiss the
      // tools just requested by a touch, drag or keyboard selection.
      if (grid && event.type === 'focusin' && event.target.matches('.solid-cobalt-pick')) {
        const id = grid.closest('[data-block-id]').dataset.blockId;
        this.runtime.toolsRequested = id + '\ntable';
      }
    },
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
          panel.querySelector('button:enabled:not([hidden])')?.focus();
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
      for (const name of ['Text', 'Values', 'Table', 'Type']) {
        const open = name === group;
        this.data['solidCobalt' + name + 'Toggle'] = {
          ...this.data['solidCobalt' + name + 'Toggle'],
          'aria-expanded': String(open)
        };
        this.data['solidCobalt' + name + 'Group'] = { hidden: open ? null : '' };
      }
    },
    solidToolbarPlacement(toolbar, anchor) {
      // An empty paragraph can give the browser a range with no box.
      // A regular collapsed caret still has height, so keep its position.
      if (!anchor.width && !anchor.height) {
        const editor = this.runtime.editors.get(this.runtime.active);
        anchor = editor.element.getBoundingClientRect();
      }
      return this.api.placeToolbar(toolbar, anchor);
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
          this.container.querySelector('[data-docked] button:enabled:not([hidden])')?.focus();
        });
      }
    },
    muzeSolidNotebookRefreshTools() {
      const state = this.runtime;
      const previous = state.toolsRows;
      const docked = state.toolsWasDocked;
      const wasVisible = state.toolsVisible;
      const table = state.editors?.get(state.active)?.getType() === 'table';
      const view = table && this.data.solidCobaltBody.find(entry => entry.id === state.active);
      const selection = view?.selecting && view.selectionVersion;
      const changed = selection && state.tableSelection !== selection;
      state.tableSelection = selection;
      if (changed) {
        state.toolsRequested = state.active + '\ntable';
      }
      this.api.refreshBlockTools.call(this);
      if (table) {
        this.data.solidCobaltSelectToggle = { hidden: null, disabled: null, ...view.selectMode };
        const target = !view.selecting && view.targetColumns.length === 1;
        const key = target && view.gridColumns[view.targetColumns[0] + 1].label;
        this.data.solidCobaltTypeToggle = {
          hidden: null, disabled: target ? null : '',
          title: target ? 'Type of ' + key : 'Choose a column first',
          'aria-expanded': String(state.openTools === 'Type')
        };
      }
      if (previous !== state.toolsRows || docked !== state.toolsWasDocked) {
        // Notebook owns its bottom bar. Avoid a second flat set of
        // commands in the Workbench shell when docking.
        if (state.toolsDocked) {
          state.host.view.data.muzeSolidUiAppTools = state.documentTools;
        }
        for (const name of ['Text', 'Values', 'Table']) {
          const show = name === 'Table' ? table : !table;
          this.data['solidCobalt' + name + 'Toggle'] = {
            hidden: show ? null : '', disabled: show ? null : '',
            'aria-expanded': 'false'
          };
        }
        if (!table) {
          this.data.solidCobaltSelectToggle = { hidden: '', disabled: '' };
          this.data.solidCobaltTypeToggle = { hidden: '', disabled: '' };
        }
        const tools = this.data.muzeSolidNotebookBlockTools;
        const tableTools = [];
        const typeTools = [];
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
          else if (table && tableToolbar.tools.some(tool => tool.id === row.id)) {
            const type = ['TextColumn', 'NumberColumn', 'BooleanColumn'].includes(row.id);
            (type ? typeTools : tableTools).push(row);
          }
          else if (Object.hasOwn(valueLabels, row.id)) {
            values.push({ ...row, label: valueLabels[row.id] });
          }
          else {
            text.push(row);
          }
        }
        this.data.solidCobaltTableTools = tableTools;
        this.data.solidCobaltTypeTools = typeTools;
        this.data.solidCobaltWindowTools = controls;
        this.data.solidCobaltTextTools = text;
        this.data.solidCobaltValuesTools = values;
      }
      if (table) {
        const rich = state.editors.get(state.active).cell && !view.selecting;
        const toggle = this.data.solidCobaltTextToggle;
        toggle.hidden = rich ? null : '';
        toggle.disabled = rich ? null : '';
        if (!rich && state.openTools === 'Text') {
          this.actions.solidCobaltShowTools(null);
        }
      }
      if (changed) {
        this.actions.solidCobaltShowTools('Table');
      }
      else if (previous !== state.toolsRows || (wasVisible && !state.toolsVisible)) {
        this.actions.solidCobaltShowTools(null);
      }
    }
  }
};
