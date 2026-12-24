import { batch } from '@muze-labs/simplyflow/state';
import { updateFigureTools } from '../pages/explanations.mjs';
import { marginId } from '../pages/margins.mjs';
import { tableToolbar, tableToolState } from '../tables/toolbar.mjs';
import { muzeSolidNotebookBlockTools as host } from '../block-tools.mjs';

const groups = ['Text', 'Align', 'Values', 'Cell', 'Table', 'Type'];
const writingGroups = ['Text', 'Values'];
const runningGroups = ['Text', 'Align', 'Values', 'Cell'];

function caretBox(editor, fallback) {
  const field = editor.element;
  const selection = field.ownerDocument.getSelection();
  if (selection?.rangeCount && field.contains(selection.focusNode)) {
    // The focus end can precede the anchor. Measure a separate range so
    // opening the toolbar leaves the actual selection untouched.
    const caret = field.ownerDocument.createRange();
    caret.setStart(selection.focusNode, selection.focusOffset);
    caret.collapse(true);
    const rect = caret.getBoundingClientRect();
    if (rect.height) {
      return rect;
    }
  }
  return fallback;
}

function toolbarTarget(editor, fallback, running) {
  const caret = caretBox(editor, fallback);
  if (!caret.height && !caret.width) {
    // An empty editable can have no range box.
    const box = editor.element.getBoundingClientRect();
    const align = getComputedStyle(editor.element).textAlign;
    const inset = align === 'center' ? box.width / 2 : align === 'right' ? box.width : 0;
    return { x: box.left + inset, line: box };
  }
  // Keep the entire running line clear, even on a scaled page.
  const line = running ? editor.element.getBoundingClientRect() : caret;
  const x = Math.max(line.left, Math.min(caret.left + caret.width / 2, line.right));
  return { x, line };
}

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
      // Pointer presses preserve editor selection. If keyboard focus is
      // inside the outgoing group, hiding it would also dismiss the bar.
      const toolbar = button.closest('.muze-solid-notebook-block-tools');
      if (toolbar.querySelector('.solid-cobalt-tool-row[role=group]:focus-within')) {
        button.focus({ preventScroll: true });
      }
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
      if (event.type === 'focusin' && event.target.matches('.solid-cobalt-prose')) {
        this.runtime.figureTools = null;
      }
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
        const buttons = [...row.querySelectorAll('button:enabled:not([hidden])')]
          .filter(control => control.getClientRects().length);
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
      for (const name of groups) {
        const open = name === group;
        this.data['solidCobalt' + name + 'Toggle'] = {
          ...this.data['solidCobalt' + name + 'Toggle'],
          'aria-expanded': String(open)
        };
        this.data['solidCobalt' + name + 'Group'] = { hidden: open ? null : '' };
      }
    },
    solidToolbarPlacement(toolbar, anchor) {
      const state = this.runtime;
      const editor = state.editors.get(state.active);
      const box = state.figureTools?.element.getBoundingClientRect();
      const { x, line } = box ? { x: box.left + box.width / 2, line: box }
        : toolbarTarget(editor, anchor, state.active === marginId);
      // Reserve space for a second row before opening a group. Keep the
      // main row next to the selection and expand away from it.
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? innerHeight);
      const dock = toolbar.closest('nav').getBoundingClientRect();
      const available = Math.min(bottom, dock.top) - line.bottom;
      const above = available < 2 * toolbar.offsetHeight + 16 &&
        line.top - top > available;
      state.toolsAbove = above;

      // The shared placement action takes a preferred left edge and
      // reserves 8px at each viewport edge. Move the marker by the
      // distance the bar had to shift, keeping its 14px base on the bar.
      const width = toolbar.getBoundingClientRect().width;
      const start = viewport?.offsetLeft ?? 0;
      const end = start + (viewport?.width ?? innerWidth);
      const left = Math.max(start + 8, Math.min(x - width / 2, end - width - 8));
      const arrow = Math.max(7, Math.min(x - left, width - 7));
      const placement = this.api.placeToolbar(toolbar, {
        left, top: Math.min(line.top, dock.top), bottom: above ? bottom : line.bottom
      });
      return placement + '--solid-arrow-x:' + arrow + 'px;';
    },
    muzeSolidNotebookDismissTools() {
      if (this.runtime.active === marginId) {
        return this.commands.call('solidCobaltFinishMargin');
      }
      return host.actions.muzeSolidNotebookDismissTools.call(this);
    },
    muzeSolidNotebookPositionTools() {
      const state = this.runtime;
      const figure = state.figureTools;
      const context = figure ? {
        'aria-label': figure.item.kind === 'design' ? 'Component tools' : 'Figure tools',
        'data-figure': ''
      } : { 'data-figure': null };
      if (!state.toolsDocked || !state.toolsContext) {
        this.api.positionBlockTools.call(this);
        this.data.solidCobaltToolbar = {
          ...this.data.muzeSolidNotebookBlockToolbar, ...context, 'data-docked': null,
          'data-solid-side': state.toolsAbove ? 'above' : null
        };
        return;
      }
      // The host hides its floating bar on every docked refresh.
      // Binding that transient inert state would drop keyboard focus.
      this.data.solidCobaltToolbar = {
        ...this.data.muzeSolidNotebookBlockToolbar, ...context,
        'data-solid-side': null, 'data-docked': '', style: 'visibility:visible;',
        inert: null, 'aria-hidden': null
      };
      if (state.toolsFocusRequested) {
        state.toolsFocusRequested = false;
        this.binding.whenIdle().then(() => {
          const root = this.container.querySelector('.muze-solid-notebook-block-tools');
          root.querySelector('button:enabled:not([hidden])')?.focus();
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
      const running = state.active === marginId && state.marginEdit;
      if (running) {
        state.toolsRequested = marginId + '\n' + running.text.getType();
      }
      updateFigureTools(this);
      // Publish only the notebook slot. The host normally mirrors docked
      // tools into its own header when the focused block changes.
      batch(() => {
        this.api.refreshBlockTools.call(this);
        if (state.toolsDocked) {
          state.host.view.data.muzeSolidUiAppTools = state.documentTools;
        }
      });
      if (table) {
        this.data.solidCobaltSelectToggle = { hidden: null, disabled: null, ...view.selectMode };
        const target = !view.selecting && view.targetColumns.length === 1;
        const header = target && view.gridColumns[view.targetColumns[0] + 1];
        const key = header?.label;
        this.data.solidCobaltColumnLabel = header?.choiceLabel ?? 'Type';
        this.data.solidCobaltTypeToggle = {
          hidden: null, disabled: target ? null : '',
          title: target ? 'Type of ' + key : 'Choose a column first',
          'aria-expanded': String(state.openTools === 'Type')
        };
      }
      if (previous !== state.toolsRows || docked !== state.toolsWasDocked) {
        const visible = table ? ['Table'] : running ? runningGroups : writingGroups;
        for (const name of groups) {
          if (name === 'Type') {
            continue;
          }
          const show = visible.includes(name);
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
          ReaderField: 'Interactive', NameValue: 'Name', InspectNumber: 'Inspect', InsertValue: 'Insert'
        };
        for (const row of tools) {
          if (row.id === 'Close' && state.toolsDocked) {
            continue;
          }
          if (row.id === 'Dock' || row.id === 'Close') {
            controls.push(row);
          }
          else if (table && tableToolbar.tools.some(tool => tool.id === row.id)) {
            const type = ['TextColumn', 'NumberColumn', 'BooleanColumn', 'ChoiceColumn'].includes(row.id);
            (type ? typeTools : tableTools).push(row);
          }
          else if (Object.hasOwn(valueLabels, row.id)) {
            if (!running || row.id === 'InsertValue') {
              values.push({ ...row, label: valueLabels[row.id] });
            }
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
