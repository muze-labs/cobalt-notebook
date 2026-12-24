import { explanationOptions, figureResult, showFigureTools } from '../pages/explanations.mjs';
import { showPath, chooseStep, visited } from './path.mjs';
import {
  clearColumnSelection, presentColumn, exampleButton,
  explanationLinks, markReturnCell
} from '../tables/computed.mjs';
import { inspectorTools, updateInspectorTools } from '../tables/toolbar.mjs';
import { tableItem } from '../tables/context.mjs';
import { grid } from '../tables/view.mjs';
import { isPassage } from '../blocks/sections.mjs';
import { expandUses } from './context.mjs';
import { editDefinition, follow } from './trail.mjs';
import { binding, resultBinding } from './values.mjs';
import { indent } from './indent.mjs';
import { placementUses } from '../pages/placement.mjs';
import { passages } from './uses.mjs';
import styles from './inspector.css' with { type: 'text' };

function occurrences(app, pane) {
  const items = app.runtime.items;
  const paged = app.data.solidCobaltPaper['data-pages'] === '';
  return [...app.api.passages(items, pane), ...app.api.placementUses(items, pane, paged)];
}

function decorate(row, syntax) {
  row.tokens = syntax?.tokens ?? [];
  const problem = syntax?.problem;
  row.marker = problem
    ? { hidden: null, title: problem, 'aria-label': problem }
    : { hidden: '', title: null, 'aria-label': null };
}

function dependencyRows(links, selected) {
  return links.map(link => {
    const evidence = link.observed ? 'Used in this run' : 'In code';
    const kind = link.fn ? 'Function' : 'Computed';
    return {
      name: link.path,
      use: link.use ?? (link.reverse ? kind + ' · ' + evidence : evidence),
      attributes: { 'aria-current': link.path === selected?.path ? 'true' : null }
    };
  });
}

// Synchronize the native editor before a new label becomes visible.
// In particular, clear approved source immediately when access changes.
function syncField(panel, current) {
  if (current.kind === 'table') {
    return panel.querySelector('h2');
  }
  const selector = current.code ? '.solid-cobalt-source'
    : current.type === 'text' ? '.solid-cobalt-text-value'
    : current.type === 'boolean' ? 'select' : 'input';
  const field = panel.querySelector(selector);
  for (const other of panel.querySelectorAll('input, textarea, select')) {
    if (other !== field) {
      other.value = '';
    }
  }
  if (field.value !== current.text) {
    field.value = current.text;
  }
  return field;
}

function numberAt(state, range) {
  const item = state.items?.find(row => row.id === state.active);
  if (!range || !isPassage(item?.kind)) {
    return;
  }
  return item.value.annotations.find(mark =>
    mark.range[0] <= range.start && mark.range[1] >= range.end &&
    binding(mark.tag));
}

// Keep the place in the document across catalogue and trail changes.
// A number edited earlier in the sentence can move an inline result.
function inspectorPosition(state, element, point) {
  const prior = state.inspector;
  if (prior && !point && (!element || element.closest('.solid-cobalt-values'))) {
    const { block, offset, instance, edge } = prior;
    return { block, offset, instance, edge, element: prior.element, steps: [] };
  }
  const block = point?.id ?? state.active;
  const offset = point?.offset ?? state.range?.end ?? 0;
  const row = state.items.find(item => item.id === block);
  const position = { block, offset, element, steps: [] };
  if (isPassage(row?.kind)) {
    for (const mark of row.value.annotations) {
      const result = resultBinding(mark.tag);
      if (result && (element?.dataset.solidCobaltInstance === result.instance ||
          mark.range.includes(offset))) {
        position.instance = result.instance;
        position.edge = mark.range[0] === offset ? 0 : 1;
        break;
      }
    }
  }
  return position;
}

// A result is one character. A caret on either side or a selection
// of that character should take the writer straight to its definition.
function selectedDefinition(state) {
  const item = state.items.find(row => row.id === state.active);
  if (item?.kind === 'calculation' || item?.kind === 'table') {
    return item.definition ?? item.id;
  }
  if (!isPassage(item?.kind) || !state.range) {
    return;
  }
  const { start, end } = state.range;
  const number = numberAt(state, state.range);
  if (number) {
    return 'urn:uuid:' + binding(number.tag).id;
  }
  for (const mark of item.value.annotations) {
    const result = resultBinding(mark.tag);
    if (result && start >= mark.range[0] && end <= mark.range[1]) {
      return 'urn:uuid:' + result.id;
    }
  }
}

function rootSize(panel) {
  return parseFloat(getComputedStyle(panel.ownerDocument.documentElement).fontSize);
}

function watchDivider(selector) {
  return function subscribe(notify) {
    const inspector = this.container.querySelector('.solid-cobalt-inspector');
    const handle = inspector.querySelector(selector);
    const panel = handle.parentElement;
    const observer = new ResizeObserver(() => notify({ type: 'resize' }));
    observer.observe(panel);
    observer.observe(panel.parentElement);
    const listeners = new AbortController();
    for (const type of ['keydown', 'pointerdown', 'pointermove', 'pointerup',
      'pointercancel', 'lostpointercapture']) {
      handle.addEventListener(type, notify, { signal: listeners.signal });
    }
    return () => {
      observer.disconnect();
      listeners.abort();
    };
  };
}

function resizeDivider(app, event, handle, options) {
  const { min, max, current, vertical, direction = 1, field, drag } = options;
  const state = app.runtime;
  const start = state[drag];
  if (!handle.getClientRects().length) {
    state[drag] = null;
    return;
  }
  const position = vertical ? event.clientY : event.clientX;
  let next;
  if (event.type === 'keydown') {
    const step = (event.shiftKey ? 64 : 16) * direction;
    next = {
      [vertical ? 'ArrowUp' : 'ArrowLeft']: current + step,
      [vertical ? 'ArrowDown' : 'ArrowRight']: current - step,
      Home: min, End: max
    }[event.key];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
  }
  else if (event.type === 'pointerdown' && event.button === 0 && !start) {
    handle.setPointerCapture(event.pointerId);
    state[drag] = { id: event.pointerId, position, current };
  }
  else if (start && start.id === event.pointerId) {
    if (event.type === 'pointermove') {
      next = start.current + (start.position - position) * direction;
    }
    else {
      state[drag] = null;
    }
  }
  else if (event.type !== 'resize') {
    return;
  }
  if (next !== undefined) {
    return Math.max(min, Math.min(max, Math.round(next)));
  }
  app.data[field] = {
    'aria-valuemin': min, 'aria-valuemax': max,
    'aria-valuenow': current, 'aria-valuetext': current + ' pixels',
    'data-solid-dragging': state[drag] ? '' : null
  };
}

export const solidCobaltInspector = {
  styles: { 'solid-cobalt-inspector': styles },
  api: {
    syncField, follow, editDefinition, indent, decorate, numberAt, dependencyRows,
    inspectorPosition, selectedDefinition, passages, placementUses,
    loadSyntax: () => import('./syntax.mjs') },
  events: {
    solidCobaltDivider: {
      subscribe: watchDivider('.solid-side-handle'),
      action: 'solidCobaltResizeInspector'
    },
    solidCobaltConsoleDivider: {
      subscribe: watchDivider('.solid-cobalt-console-handle'),
      action: 'solidCobaltResizeConsole'
    },
    solidCobaltSideInput: {
      target() {
        return this.container;
      },
      type: 'input', action: 'solidCobaltSideInput'
    }
  },
  commands: {
    async solidCobaltContext() {
      const state = this.runtime;
      const view = state.inspector;
      if (!view?.component && !view?.current) {
        return;
      }
      if (!state.analyse) {
        try {
          const syntax = await this.api.loadSyntax();
          state.analyse = syntax.analyse;
          state.paintCode = syntax.paintCode;
        }
        catch {
          state.host.notify('Syntax help unavailable. Some dependencies may be missing.');
        }
        if (state.inspector !== view) {
          return;
        }
      }
      if (view.component) {
        await state.modules.get('design').expandComponent(this);
      }
      else {
        expandUses(state, view.visits, [{ steps: view.steps }]);
        await this.actions.solidCobaltInspectRefresh();
      }
      await this.binding.whenIdle();
      if (state.inspector === view) {
        const panel = view.component ? view.panes.get(view.block).element :
          this.container.querySelector('.solid-cobalt-detail');
        const next = [...panel.querySelectorAll('.solid-cobalt-relations > summary')]
          .find(node => node.getClientRects().length && node.parentElement.ariaLabel.includes('Uses'));
        next?.focus({ preventScroll: true });
      }
    },
    solidCobaltInspectorHelp(element) {
      const menu = element.closest(':popover-open');
      if (menu) {
        menu.hidePopover();
        menu.parentElement.querySelector('.solid-menu-trigger').focus();
      }
      return this.actions.solidOpenDialog(
        this.container.querySelector('.solid-cobalt-inspector-help'));
    },
    solidCobaltExpandInspector() {
      const side = this.data.solidCobaltSide;
      const view = this.runtime.inspector;
      // Before its sources mount, Component calls this command to restore
      // its saved width. A return from another pivot can already be full.
      const restoring = view?.component && !view.sources && view.place?.expanded;
      const expand = restoring || side['data-expanded'] !== '';
      side['data-expanded'] = expand ? '' : null;
      this.data.solidCobaltExpandLabel = expand ? 'Side by side' : 'Expand';
      if (this.runtime.inspector?.component) {
        this.runtime.inspector.place.expanded = expand;
        const title = expand ? 'Restore component' : 'Expand component';
        this.data.solidCobaltComponentSize = {
          title, 'aria-label': title, 'aria-expanded': String(expand)
        };
      }
    },
    async solidCobaltInspectSelection() {
      const state = this.runtime;
      const item = state.items.find(row => row.id === state.active);
      if (item?.kind === 'design' && state.modules.get('design')) {
        return state.modules.get('design').inspect(this, item, state.editors.get(item.id).element);
      }
      if (this.runtime.inspectorFolded) {
        await this.actions.solidCobaltRestoreInspector();
        this.actions.solidCobaltFocusInspector();
        return;
      }
      const id = this.api.selectedDefinition(state);
      if (id) {
        return this.actions.solidCobaltExplore(id);
      }
      return this.actions.solidCobaltCatalogue();
    },
    solidCobaltAddValue() {
      return this.actions.solidCobaltAskName('Add value', { createValue: true });
    },
    solidCobaltInlineCalculation() {
      const state = this.runtime;
      const field = this.api.insertionPoint(state, state.range);
      if (!field) {
        this.commands.call('solidCobaltDismissInspector');
        state.host.notify('Place the cursor in a paragraph, then choose Inspect.');
        return;
      }
      return this.actions.solidCobaltAskName('Name calculation', {
        inline: field, original: field.item.value
      });
    },
    solidCobaltInspectNumber() {
      const mark = this.api.numberAt(this.runtime, this.runtime.range);
      const field = mark && this.api.binding(mark.tag);
      if (field) {
        return this.actions.solidCobaltExplore('urn:uuid:' + field.id);
      }
    },
    solidCobaltInspect(element, id) {
      const result = element.dataset.solidCobaltResult;
      const block = element.closest('li[data-block-id]')?.dataset.blockId;
      const state = this.runtime;
      if (state.reader) {
        if (result && state.explanations?.has(block)) {
          return this.commands.call('solidCobaltExplain', element, block);
        }
        return;
      }
      if (result && block) {
        const item = state.items.find(row => row.id === block);
        const id = 'urn:uuid:' + result;
        if (figureResult(item) === id && (state.explanations.has(block) ||
            this.api.definitions(state.items).some(row =>
              row.id === id && row.kind === 'calculation'))) {
          return showFigureTools(this, item, element);
        }
      }
      return this.actions.solidCobaltExplore(result ? 'urn:uuid:' + result : id, element);
    },
    async solidCobaltPathStep(element, index) {
      const view = this.runtime.inspector;
      if (view.component) {
        return this.runtime.modules.get('design').componentStep(this, element, index);
      }
      const visit = view.routes?.[index];
      if (!visit) {
        return;
      }
      const action = element.dataset.action;
      chooseStep(view, visit, action);
      this.runtime.timeline.finish();
      await this.actions.solidCobaltInspectRefresh(action !== 'fold');
      if (action === 'fold' && view === this.runtime.inspector) {
        const position = view.routes.indexOf(visit);
        const toggles = this.container.querySelectorAll('.solid-cobalt-path [data-action=fold]');
        toggles[position]?.focus();
      }
    },
    solidCobaltBack(element, index) {
      if (index === 'return') {
        return this.actions.solidCobaltReturnFromReview();
      }
      const view = this.runtime.inspector;
      view.steps.length = Number(index) + 1;
      this.runtime.timeline.finish();
      return this.actions.solidCobaltInspectRefresh(true);
    },
    solidCobaltDependency(element, path) {
      const view = this.runtime.inspector;
      const fromCaller = element.closest('.solid-cobalt-caller');
      const parent = fromCaller ? view.previous : view.current;
      const reverse = element.closest('.solid-cobalt-readers');
      const explanation = element.closest('.solid-cobalt-explanations');
      const links = explanation ? parent?.explanations
        : reverse ? parent?.callers : parent?.links;
      const link = links?.find(item => item.path === path);
      if (!link) {
        return;
      }
      const visit = visited(view, link);
      if (visit) {
        chooseStep(view, visit);
        if (!reverse && !explanation && link.operand === undefined) {
          // Keep the caller's sibling links in reach. A table can
          // itself use the column where this inspection started.
          const caller = visited(view, parent);
          const returning = caller.steps.some(step => step.id === link.id);
          const tables = this.runtime.computedTables?.values() ?? [];
          const columnList = [...tables].some(table =>
            table.columns && parent.id === table.definition);
          if (!returning || columnList) {
            view.steps = [...caller.steps, visit.steps.at(-1)];
          }
        }
      }
      else if (link.operand !== undefined) {
        return this.commands.call('solidCobaltFollowInput', element, link.operand);
      }
      else {
        if (fromCaller) {
          view.steps.pop();
        }
        view.steps.push(explanation ? { ...link, explanation: true } : link);
      }
      this.runtime.timeline.finish();
      return this.actions.solidCobaltInspectRefresh(true);
    },
    async solidCobaltRevealPassage(element, id) {
      const state = this.runtime;
      const view = state.inspector;
      if (!view?.current || state.busy || state.mounting) {
        return;
      }
      const pane = element.closest('.solid-cobalt-caller') ? view.previous : view.current;
      if (!pane) {
        return;
      }
      view.focusFrom = null;
      if (state.narrow) {
        await this.actions.solidCobaltFold('inspector');
      }
      else if (this.data.solidCobaltSide['data-expanded'] === '') {
        this.commands.call('solidCobaltExpandInspector');
      }
      await this.binding.whenIdle();
      if (state.inspector !== view || !view.current) {
        return;
      }
      const match = occurrences(this, pane).find(row => row.id === id);
      const editor = match && state.editors.get(match.block);
      if (match?.role) {
        const target = match.role === 'table'
          ? editor?.element.querySelector('.solid-cobalt-grid-scroll')
          : this.container.querySelector('.solid-cobalt-running[data-index="0"]' +
            '[data-side="' + match.role + '"][data-column="' + match.column + '"]');
        if (!target) {
          state.host.notify('This placement is no longer available.');
          return;
        }
        view.block = match.block;
        view.element = target;
        view.instance = undefined;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'center', inline: 'nearest' });
        return;
      }
      if (!editor || editor.readOnly) {
        state.host.notify('This passage is no longer available.');
        return;
      }
      const { start, end, instance, result } = match;
      const selector = instance ? '[data-solid-cobalt-instance="' + instance + '"]'
        : '[data-solid-cobalt-value="' + pane.id.slice(9) + '"]';
      const target = editor.element.querySelector(selector);
      view.block = match.block;
      view.offset = start;
      view.instance = result ? instance : undefined;
      view.edge = 0;
      view.element = target;
      if (result && target) {
        target.focus({ preventScroll: true });
      }
      else {
        editor.focus(start, end);
      }
      (target ?? editor.element).scrollIntoView({ block: 'center', inline: 'nearest' });
    },
    async solidCobaltDismissInspector() {
      const state = this.runtime;
      const view = state.inspector;
      const items = state.items;
      // An undo behind the overlay can queue a different draft caret.
      // Dismissal restores the inspected result when the draft unlocks.
      state.pendingCaret = null;
      if (view?.component) {
        state.timeline.finish();
        await this.actions.solidCobaltFold('inspector');
        const active = this.container.ownerDocument.activeElement;
        if (state.inspector === view && state.inspectorFolded && state.items === items &&
            (active === this.container.ownerDocument.body ||
              active?.closest('#solid-cobalt-inspector, .solid-cobalt-inspect-toggle'))) {
          this.actions.solidCobaltReturnToNotebook(view);
        }
        return;
      }
      this.actions.solidCobaltClearInspector();
      await this.binding.whenIdle();
      const active = this.container.ownerDocument.activeElement;
      // A newer edit or Undo owns focus if it replaced the draft
      // while the inspector was closing.
      if (state.items !== items || state.inspector || active?.closest('[data-block-id]')) {
        return;
      }
      this.actions.solidCobaltReturnToNotebook(view);
    },
    async solidCobaltPlacement() {
      const state = this.runtime;
      const { items, inspector } = state;
      const { id, visible, code, linked } = inspector.current;
      if (linked || !code || state.busy || state.mounting) {
        return;
      }
      const entry = this.api.definitions(items).find(item => item.id === id);
      let next;
      if (visible) {
        next = items.filter(item => (item.definition ?? item.id) !== id);
        this.api.retainMissing(items, next);
      }
      else {
        if (!state.modules.get('calculation')) {
          state.host.notify('Loading block editor…', { progress: true });
          try {
            await this.actions.solidCobaltPrepare([entry]);
          }
          finally {
            state.host.clearProgress();
          }
        }
        if (state.items !== items || state.inspector !== inspector ||
            state.documents?.owner !== state.host.selectedWebId) {
          return;
        }
        if (!state.modules.get('calculation')) {
          state.host.notify('Reconnect to load the code block editor.');
          return;
        }
        next = this.api.restore(items, entry, this.api.block);
        state.modes.set(next.at(-1).id, 'edit');
      }
      const anchor = next.find(row => row.id === inspector.block) ?? next.at(-1);
      this.actions.solidCobaltStructure(next, anchor.id, inspector.offset);
      await this.binding.whenIdle();
      return this.actions.solidCobaltInspectRefresh(true);
    },
    solidCobaltLocate(element) {
      const field = element.closest('.solid-cobalt-panes').querySelector('textarea');
      const block = field.closest('[data-block-id]');
      const fn = block
        ? this.runtime.items.find(row => row.id === block.dataset.blockId).value.isFunction
        : this.runtime.inspector.current.fn;
      const { offset } = this.runtime.analyse(field.value, fn);
      field.focus();
      field.setSelectionRange(offset, offset);
    }
  },
  actions: {
    solidCobaltResizeInspector(event) {
      if (event.type === 'resize') {
        this.actions.solidCobaltRevealPivot();
      }
      const panel = this.container.querySelector('.solid-cobalt-inspector');
      const handle = panel.querySelector('.solid-side-handle');
      const min = Math.round(22 * rootSize(panel));
      const max = panel.parentElement.clientWidth - min;
      const direction = getComputedStyle(panel).direction === 'rtl' ? -1 : 1;
      const size = resizeDivider(this, event, handle, {
        min, max, current: panel.offsetWidth, direction,
        field: 'solidCobaltDivider', drag: 'inspectorDrag'
      });
      if (size !== undefined) {
        this.data.solidCobaltSide.style = '--solid-cobalt-inspector-size: ' + size + 'px';
      }
    },
    solidCobaltResizeConsole(event) {
      const panel = this.container.querySelector('.solid-cobalt-console');
      const handle = panel.querySelector('.solid-cobalt-console-handle');
      // Match the flex limits in trial.css, including short viewports.
      const height = panel.parentElement.clientHeight;
      const rem = rootSize(panel);
      const size = resizeDivider(this, event, handle, {
        min: Math.round(Math.min(12 * rem, height * .45)),
        max: Math.round(Math.max(height * .6, height - 7 * rem)),
        current: panel.offsetHeight, vertical: true,
        field: 'solidCobaltConsoleDivider', drag: 'consoleDrag'
      });
      if (size !== undefined) {
        this.data.solidCobaltConsolePanel.style =
          '--solid-cobalt-console-size: ' + size + 'px';
      }
    },
    solidCobaltReturnToNotebook(view) {
      const state = this.runtime;
      const column = view?.steps[0]?.column;
      const example = column && exampleButton(this, column);
      if (example) {
        example.focus();
      }
      else if (view?.element?.isConnected && view.element.matches('[data-computed] th button')) {
        view.element.closest('th').querySelector('[data-part=computed-label]').focus();
      }
      else if (view?.element?.isConnected && view.element.matches(
          '[data-solid-cobalt-result], .solid-cobalt-grid-scroll, .solid-cobalt-running, ' +
          '.solid-cobalt-explanation button, td[data-step] .solid-cobalt-pick')) {
        view.element.focus();
      }
      else if (view && state.editors.has(view.block)) {
        const item = state.items.find(row => row.id === view.block);
        const mark = view.instance && item?.value.annotations?.find(annotation =>
          resultBinding(annotation.tag)?.instance === view.instance);
        const offset = mark ? mark.range[view.edge] : view.offset;
        this.actions.solidCobaltPlace(view.block, offset);
      }
      else if (state.active) {
        this.actions.solidCobaltPlace(state.active, 0);
      }
    },
    async solidCobaltSwitchInspector(field) {
      const state = this.runtime;
      const view = state.inspector;
      const panel = this.container.querySelector('.solid-cobalt-inspector');
      if (panel.contains(field)) {
        view.panelFocus = field;
        if (state.narrow) {
          await this.actions.solidCobaltFold('inspector');
        }
        else if (this.data.solidCobaltSide['data-expanded'] === '') {
          this.commands.call('solidCobaltExpandInspector');
        }
        // A live edit can replace the result buttons in the same frame.
        await this.binding.whenIdle();
        if (state.inspector !== view) {
          return;
        }
        const target = view.pageColumn
          ? exampleButton(this, view.pageColumn) : view.pageFocus;
        if (target?.isConnected) {
          target.focus();
        }
        else {
          this.actions.solidCobaltReturnToNotebook(view);
        }
        return;
      }
      view.pageFocus = field;
      markReturnCell(this, field);
      if (state.inspectorFolded) {
        await this.actions.solidCobaltRestoreInspector();
      }
      if (view.panelFocus?.getClientRects().length) {
        view.panelFocus.focus();
        return;
      }
      this.actions.solidCobaltFocusInspector();
    },
    solidCobaltFocusInspector() {
      if (this.runtime.inspector?.component) {
        this.runtime.inspector.sources?.focus();
        return;
      }
      const panel = this.container.querySelector('.solid-cobalt-inspector');
      const target = panel.querySelector('[data-current][data-closed] [data-action=fold]') ??
        panel.querySelector('.solid-cobalt-step section:last-child h2') ??
        panel.querySelector('.solid-cobalt-detail h2') ??
        panel.querySelector('[aria-selected="true"]');
      (target ?? panel.querySelector('.solid-side-close')).focus();
    },
    async solidCobaltRestoreInspector() {
      this.actions.solidCobaltInspectorVisible(true);
      await this.binding.whenIdle();
      this.actions.solidCobaltRevealPivot();
    },
    solidCobaltDraftAccess() {
      const overlay = this.runtime.narrow && this.data.solidCobaltSide.hidden === null;
      this.data.solidCobaltUnderInspector = { inert: overlay ? '' : null };
    },
    solidCobaltInspectorVisible(open) {
      const component = this.runtime.inspector?.component;
      this.data.solidCobaltSide['data-component'] = component ? '' : null;
      if (component && open) {
        this.actions.solidCobaltOrient('Component');
      }
      if (!component && this.data.solidCobaltComponent.length) {
        this.runtime.componentSources?.destroy();
        this.runtime.componentSources = null;
        this.data.solidCobaltComponent = [];
      }
      if (!this.runtime.inspector?.current || open && !this.runtime.inspectorFolded) {
        showPath(this);
      }
      markReturnCell(this);
      if (open && this.runtime.layoutEdit) {
        this.actions.solidCobaltCloseLayout();
      }
      const state = this.runtime;
      if (!state.inspector?.steps[0]?.column) {
        clearColumnSelection(this);
      }
      const paired = state.panel === 'history' && state.roomForBoth;
      if (open && state.panel && !paired) {
        this.actions.solidCobaltPanel(null);
      }
      state.inspectorFolded = false;
      this.data.solidCobaltSide.hidden = open ? null : '';
      this.actions.solidCobaltDraftAccess();
      this.data.solidCobaltInspectToggle = { 'aria-expanded': String(open) };
    },
    solidCobaltReleaseTable() {
      this.runtime.inspectedTable?.editor?.destroy();
      this.runtime.inspectedTable = null;
    },
    solidCobaltClearInspector() {
      const switchingPivot = this.runtime.inspector?.switchingPivot;
      // Only replacing the Inspector requires a bookmark.
      if (!this.runtime.inspectorFolded) {
        this.runtime.componentSources?.remember();
      }
      this.actions.solidCobaltReleaseTable();
      this.actions.solidCobaltEndLinkReview();
      this.runtime.inspector = null;
      this.runtime.historyFolded = false;
      this.actions.solidCobaltSourceLink(null);
      this.actions.solidCobaltHighlight();
      if (!switchingPivot) {
        this.actions.solidCobaltInspectorVisible(false);
        this.data.solidCobaltSide['data-expanded'] = null;
        this.data.solidCobaltExpandLabel = 'Expand';
      }
      this.data.solidCobaltCatalogue = { hidden: '' };
      this.data.solidCobaltValues = [];
      this.actions.solidCobaltReleaseFiles();
      this.data.solidCobaltFiles = [];
      this.data.solidCobaltDesignSources = [];
      this.data.solidCobaltProviders = [];
      this.data.solidCobaltPane = [];
      this.data.solidCobaltTrail = [];
    },
    async solidCobaltExplore(id, element, point) {
      const state = this.runtime;
      state.timeline.finish();
      this.actions.solidCobaltEndLinkReview();
      state.inspector = this.api.inspectorPosition(state, element, point);
      state.inspector.steps.push({ id, column: point?.column });
      this.actions.solidCobaltInspectorVisible(true);
      this.data.solidCobaltCatalogue = { hidden: '' };
      this.data.solidCobaltValues = [];
      this.data.solidCobaltProviders = [];
      this.actions.solidCobaltReleaseTable();
      const standalone = point?.column && !point.column.fn;
      this.data.solidCobaltPane = standalone ? [] : [{}];
      if (standalone) {
        this.actions.solidCobaltSourceLink(null);
        this.actions.solidCobaltHighlight();
        this.actions.solidCobaltOrient('Computed');
      }
      const opening = this.actions.solidCobaltInspectRefresh(true);
      this.actions.solidCobaltColour();
      return opening;
    },
    async solidCobaltHighlight() {
      const state = this.runtime;
      const selected = state.inspector?.current?.id;
      const inline = this.data.solidCobaltInline;
      const active = selected ? 'r' + selected.slice(9) : '';
      if (state.markedResult && inline[state.markedResult] && state.markedResult !== active) {
        inline[state.markedResult]['data-inspected'] = null;
      }
      if (inline[active]) {
        inline[active]['data-inspected'] = '';
      }
      state.markedResult = active;
      if (!state.paintCode || state.paintPending) {
        return;
      }
      state.paintPending = true;
      await this.binding.whenIdle();
      state.paintPending = false;
      state.paintCode(this.container, state, this.api.addRanges);
    },
    solidCobaltColour(review = false) {
      const state = this.runtime;
      const open = (state.items ?? []).filter(row => row.kind === 'calculation' &&
        state.modes.get(row.id) === 'edit');
      if (!state.analyse) {
        const needed = review || state.inspector?.current || open.length;
        if (needed && !state.syntaxLoading) {
          state.syntaxLoading = true;
          this.api.loadSyntax().then(module => {
            state.analyse = module.analyse;
            state.paintCode = module.paintCode;
            if (state.items && state.documents) {
              this.actions.solidCobaltColour();
              this.actions.solidCobaltColourPrompt();
              this.actions.solidCobaltInspectRefresh();
            }
          }).catch(() => {
            state.host.notify('Syntax help unavailable. Text editing still works.');
          });
        }
        return;
      }
      for (const item of open) {
        const row = this.data.solidCobaltBody.find(row => row.id === item.id);
        if (row && row.inkSource !== item.value.text) {
          row.inkSource = item.value.text;
          this.api.decorate(row, state.analyse(item.value.text, item.value.isFunction));
        }
      }
      this.actions.solidCobaltHighlight();
    },
    solidCobaltSourceAddress(link, copy) {
      const { documents, host } = this.runtime;
      if (!copy || !documents || documents.owner !== host.selectedWebId ||
          copy === documents.id || link.target === documents.book?.id) {
        return { hidden: '', href: null };
      }
      const address = new URL(location.pathname, location.origin);
      const href = this.api.writeFragmentRoute(address.href, {
        webid: documents.owner, draft: copy
      });
      const title = link.at ? 'Open the current draft in a new tab. The link stays pinned.'
        : 'Open the source notebook in a new tab';
      return { hidden: null, href, title, 'aria-description': title };
    },
    async solidCobaltSourceLink(current) {
      const state = this.runtime;
      const { documents, calculations } = state;
      const provider = current?.provider;
      const row = this.data.solidCobaltPane[0];
      if (row) {
        row.sourceLink = { hidden: '', href: null };
      }
      if (!provider || documents.owner !== state.host.selectedWebId ||
          provider.value.target === documents.book?.id) {
        this.data.solidCobaltOpenSource = { hidden: '', href: null };
        return;
      }
      const link = provider.value;
      let copy = calculations?.access.grants.get(provider.id)?.copy;
      if (!copy) {
        // A reader can open a local notebook before allowing its code.
        // Another tab may have created it since this editor opened.
        this.data.solidCobaltOpenSource = { hidden: '', href: null };
        try {
          const entries = await documents.localShelf().refreshIndex();
          copy = this.api.sourceCopy(entries, link).id;
        }
        catch {
          // No unique local source. Leave link review available.
          return;
        }
      }
      if (state.inspector?.current !== current || documents !== state.documents) {
        return;
      }
      const address = this.actions.solidCobaltSourceAddress(link, copy);
      this.data.solidCobaltSourceLabel = 'Open $.' + link.alias;
      this.data.solidCobaltOpenSource = address;
      if (current.fn) {
        row.sourceName = '$.' + link.alias;
        row.sourceLink = { ...address };
      }
    },
    solidCobaltToolbar(tab, current) {
      const view = this.runtime.inspector;
      const notebooks = tab === 'Notebooks' && view.list;
      const review = notebooks || current?.linked ||
        current?.outcome === 'Review linked notebooks';
      const visible = show => ({ hidden: show ? null : '' });
      const manage = current && current.kind !== 'import';
      const data = this.data;
      data.solidCobaltAddNumber = visible(tab === 'Values' && view.list);
      data.solidCobaltAddRule = visible(tab === 'Computed' && view.list);
      data.solidCobaltAddLink = visible(notebooks || view.linkReview);
      data.solidCobaltReviewLinks = visible(review);
      data.solidCobaltPlacementButton = visible(current?.code && !current.linked);
      data.solidCobaltPlacementLabel = current?.visible ? 'Hide code blocks' : 'Include code block';
      data.solidCobaltMoreButton = visible(manage);
      data.solidCobaltHelpButton = visible(!manage);
      if (!manage) {
        data.solidCobaltManagement = [];
        return;
      }
      const { id, linked, code, fn } = current;
      const placed = !this.runtime.items[0].retained?.some(entry => entry.id === id);
      const menu = {
        id,
        show: visible(!linked && (!code || placed)),
        repeat: visible(placed && !linked),
        action: placed ? 'Go to block' : ['text', 'boolean'].includes(current.kind)
          ? 'Show in notebook' : 'Put back in notebook',
        remove: current.kind === 'table' ? 'Remove table data'
          : fn ? 'Remove function' : code ? 'Remove calculation' : 'Remove named value'
      };
      if (!this.api.sameValue(data.solidCobaltManagement[0], menu)) {
        data.solidCobaltManagement = [menu];
      }
    },
    async solidCobaltInspectRefresh(focus = false) {
      const state = this.runtime;
      const view = state.inspector;
      if (view?.component) {
        state.modules.get('design').refreshReferences(this);
        return;
      }
      if (!view || view.linkReview) {
        return;
      }
      if (!view.steps.length) {
        this.actions.solidCobaltListRefresh();
        return;
      }
      const example = view.steps.at(-1).column;
      let inputs;
      if (example) {
        inputs = presentColumn(this, view);
        if (!example.fn) {
          if (focus) {
            const doc = this.container.ownerDocument;
            const origin = doc.activeElement;
            await this.binding.whenIdle();
            // The reader may already have followed an input to its cell.
            if (state.inspector === view && (doc.activeElement === origin ||
                doc.activeElement === doc.body)) {
              this.container.querySelector('.solid-cobalt-step section:last-child h2')?.focus();
            }
          }
          return;
        }
      }
      else {
        clearColumnSelection(this);
      }
      const panes = this.api.follow(state.items, view.steps, state.calculations, state.analyse);
      const current = panes.at(-1);
      if (!current) {
        this.actions.solidCobaltClearInspector();
        return;
      }
      if (example) {
        // An operand already opens the column with this row's example.
        const names = new Set(inputs.map(input => input.path));
        current.links = [...inputs, ...current.links.filter(link => !names.has(link.path))];
      }
      const tables = [...(state.computedTables?.values() ?? [])];
      const isColumn = (table, id) => table.columns?.some(fn => !fn.copied && fn.id === id);
      for (const link of [...current.links, ...(panes.at(-2)?.links ?? [])]) {
        const owner = tables.find(table => isColumn(table, link.id));
        const source = tables.find(table =>
          (table.input.definition ?? table.input.id) === link.id);
        if (owner) {
          link.use = 'Column calculation · ' + owner.title;
        }
        else if (source) {
          link.use = 'Source table · ' + source.sourceTitle;
        }
      }
      view.steps.length = panes.length;
      const old = view.current;
      view.current = current;
      const row = this.data.solidCobaltPane[0];
      const { id, text, path, linked, code, outcome } = current;
      const changed = old?.id !== id || old.path !== path;
      if (focus || changed) {
        view.focusFrom = this.container.ownerDocument.activeElement;
      }
      const mounted = this.container.querySelector('.solid-cobalt-definition-editor');
      if (mounted) {
        this.api.syncField(mounted, current);
      }
      if (changed || old.text !== text || Boolean(old.syntax) !== Boolean(current.syntax)) {
        this.api.decorate(row, current.syntax);
      }
      if (changed || focus) {
        const tab = linked ? 'Notebooks' : current.fn ? 'Functions'
          : code ? 'Computed' : 'Values';
        this.actions.solidCobaltOrient(tab);
        this.data.solidCobaltTrail = panes.slice(0, -1).map((pane, index) =>
          ({ id: String(index), name: pane.path }));
      }
      const passageRows = pane => occurrences(this, pane)
        .map(({ id, text, role, block, result }, index) => ({
          id, text, disclosure: explanationOptions(state, block, result),
          attributes: { 'aria-label': role ? text : 'Passage ' + (index + 1) + '. ' + text }
        }));
      const prior = example && view.steps.at(-2)?.column ? undefined : panes.at(-2);
      current.explanations = explanationLinks(this, example);
      if (prior) {
        prior.explanations = explanationLinks(this, view.steps.at(-2)?.column);
      }
      view.previous = prior;
      const previous = prior ? [{
        explanations: this.api.dependencyRows(prior.explanations, current),
        links: current.reading ? [] : this.api.dependencyRows(prior.links, current),
        callers: current.reading ? this.api.dependencyRows(prior.callers, current) : [],
        passages: current.reading ? passageRows(prior) : [],
        updates: [...prior.updates.values()].filter(item => !current.updates.has(item.id))
      }] : [];
      for (const pane of previous) {
        pane.usesCount = pane.links.length;
        pane.readersCount = pane.callers.length + pane.passages.length;
      }
      showPath(this, panes, previous);
      this.actions.solidCobaltToolbar(null, current);
      row.id = id;
      row.name = path;
      const column = tables.find(table => isColumn(table, id));
      row.origin = { hidden: current.command || linked || column ? null : '' };
      row.detail = current.command ? 'Command' : column ? 'Column calculation · All rows in ' + column.title
        : current.detail;
      this.actions.solidCobaltSourceLink(current);
      row.outcome = outcome;
      const table = current.kind === 'table';
      const source = table && tableItem(state, id);
      const inspected = state.inspectedTable;
      if (changed || inspected && inspected.value !== source?.value) {
        this.actions.solidCobaltReleaseTable();
        row.tableTools = [];
        row.editSource = { hidden: '' };
      }
      if (table && !state.inspectedTable) {
        const entry = source ?? this.api.definitions(state.items).find(item => item.id === id);
        const { name, columns, rows } = entry.value;
        const index = rows.findIndex(item => item.name === path);
        if (source && index < 0 && !state.modules.get('table')) {
          await this.actions.solidCobaltPrepare([entry]);
          if (view.current !== current || state.inspector !== view) {
            return;
          }
        }
        const module = source && index < 0 && state.modules.get('table');
        if (module) {
          const projection = module.project(entry.value, null, id, state.reader, state.items);
          projection.gridState['data-table-id'] = id;
          projection.captionField.hidden = '';
          projection.tableTools = structuredClone(inspectorTools);
          updateInspectorTools(projection);
          Object.assign(row, projection);
          state.inspectedTable = { id, value: entry.value };
        }
        else if (changed || old.text !== text || inspected) {
          row.editSource = { hidden: source && index >= 0 ? null : '' };
          Object.assign(row, index < 0 ? grid(name, columns, rows)
            : grid(name + '[' + index + ']', columns, [rows[index]]));
        }
      }
      else if (!table && changed) {
        row.gridState = { hidden: '' };
        row.gridRows = [];
        row.gridColumns = [];
      }
      const trial = current.kind === 'calculation' && !current.fn &&
        state.calculations?.trialSource(id);
      row.trial = { hidden: trial ? null : '' };
      row.code = { hidden: code ? null : '' };
      const available = !code && (!linked || current.available);
      const plain = current.type === 'number' || current.type === 'calculation';
      row.number = { hidden: available && plain ? null : '' };
      row.textValue = { hidden: available && current.type === 'text' ? null : '' };
      row.booleanValue = { hidden: available && current.type === 'boolean' ? null : '' };
      row.field = {
        readonly: linked ? '' : null, disabled: linked ? '' : null,
        'aria-label': (code ? 'Code for ' : 'Value of ') + path,
        'aria-description': code && !linked
          ? 'Tab indents. Shift+Tab outdents. Press Escape then Tab or Shift+Tab to leave.' : null
      };
      const updates = [...current.updates.values()];
      if (!this.api.sameValue(row.updates, updates)) {
        row.updates = updates;
      }
      // Leave focused buttons mounted across unrelated edits and runs.
      const linksFor = links => this.api.dependencyRows(links).map((row, i) => {
        if (visited(view, links[i])) {
          row.attributes['data-return'] = '';
          row.attributes['aria-description'] = 'Return to this step';
        }
        return row;
      });
      const lists = {
        explanations: linksFor(current.explanations),
        links: linksFor(current.links),
        callers: linksFor(current.callers),
        componentUsers: current.command
          ? state.modules.get('design')?.commandUsers(state, path) ?? [] : [],
        passages: passageRows(current)
      };
      row.contextButton = { hidden: view.moreContext ? null : '' };
      row.usesCount = lists.links.length;
      row.readersCount = lists.callers.length + lists.componentUsers.length +
        lists.passages.length;
      for (const [name, rows] of Object.entries(lists)) {
        if (!this.api.sameValue(row[name], rows)) {
          row[name] = rows;
        }
      }
      await this.binding.whenIdle();
      if (view.current !== current || state.inspector !== view) {
        return;
      }
      this.actions.solidCobaltHighlight();
      const panel = this.container.querySelector('.solid-cobalt-definition-editor');
      const active = state.inspectedTable;
      if (active && !active.editor) {
        const module = state.modules.get('table');
        active.editor = module.mount(panel, source, state, this.binding);
        if (state.tableFocus?.inspector && state.tableFocus.id === id) {
          view.focusFrom = null;
          active.editor.focus();
        }
      }
      const field = this.api.syncField(panel, current);
      if (view.focusFrom) {
        const origin = view.focusFrom;
        view.focusFrom = null;
        // A newly displayed link may already have focus while the rest
        // of the pane is still binding. Leave the next key with the reader.
        const doc = this.container.ownerDocument;
        if (doc.activeElement !== origin && doc.activeElement !== doc.body) {
          return;
        }
        if (this.data.solidCobaltStation['data-closed'] === '') {
          this.actions.solidCobaltFocusInspector();
          return;
        }
        // Side by side, keep keyboard navigation in the result grid.
        if (example && !state.narrow &&
            view.element?.closest('[data-computed]')?.matches(':focus-within')) {
          return;
        }
        const target = linked || example && !prior ? panel.querySelector('h2') : field;
        target.focus();
      }
    },
    solidCobaltCodeKey(event) {
      const field = event.target;
      const state = this.runtime;
      if (event.isComposing || event.type !== 'keydown') {
        return;
      }
      if (field.closest('.solid-cobalt-detail') &&
          (event.ctrlKey || event.metaKey) &&
          ['z', 'y'].includes(event.key.toLowerCase())) {
        event.preventDefault();
        const redo = event.shiftKey || event.key.toLowerCase() === 'y';
        this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
        this.binding.whenIdle().then(() => this.actions.solidCobaltInspectRefresh(true));
        return true;
      }
      if (field.readOnly || !field.matches('textarea.solid-cobalt-source') ||
          event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === 'Escape') {
        if (!field.closest('.solid-cobalt-component-inspector')) {
          state.escapeTab = field;
        }
        return;
      }
      // Shift is part of Shift+Tab when leaving the editor backwards.
      if (event.key === 'Shift') {
        return;
      }
      const exit = state.escapeTab === field;
      state.escapeTab = null;
      if (event.key !== 'Tab' || exit) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const next = this.api.indent(field.value, field.selectionStart,
        field.selectionEnd, event.shiftKey);
      if (next.text !== field.value) {
        field.value = next.text;
        field.setSelectionRange(next.start, next.end);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return true;
    },
    solidCobaltInitialType(type) {
      const data = this.data;
      data.solidCobaltInitialNumber = { hidden: type === 'number' ? null : '' };
      data.solidCobaltInitialText = { hidden: type === 'text' ? null : '' };
      data.solidCobaltInitialBoolean = { hidden: type === 'boolean' ? null : '' };
    },
    solidCobaltCreateValue(initial) {
      const state = this.runtime;
      if (!state.inspector?.list || state.mounting || state.composing ||
          state.documents?.owner !== state.host.selectedWebId) {
        return;
      }
      const id = 'urn:uuid:' + crypto.randomUUID();
      const title = state.items[0];
      title.retained ??= [];
      title.retained.push({ id, ...initial });
      this.actions.solidCobaltRecordDefinition([title]);
      return this.actions.solidCobaltCatalogue({ tab: 'Values', id });
    },
    solidCobaltSideInput(event) {
      const field = event.target;
      if (field.matches('.solid-cobalt-insert-value input')) {
        return this.actions.solidCobaltFilterChoices(field.value);
      }
      if (field.closest('.solid-cobalt-name')) {
        this.data.solidCobaltNameError = '';
        if (field.name === 'valueType') {
          this.actions.solidCobaltInitialType(field.value);
        }
        return;
      }
      if (field.closest('.solid-cobalt-grid') ||
          !field.matches('.solid-cobalt-detail :is(input,textarea,select)')) {
        return;
      }
      const state = this.runtime;
      const view = state.inspector;
      if (!view || view.current.linked || state.busy || state.mounting ||
          state.documents?.owner !== state.host.selectedWebId ||
          field.value === view.current.text) {
        return;
      }
      const changed = this.api.editDefinition(state.items, view.current.id, field.value);
      if (!changed.length) {
        return;
      }
      state.structuring = true;
      try {
        for (const row of changed) {
          if (row.kind !== 'title' && !state.editors.get(row.id).readOnly) {
            state.editors.get(row.id).setValue(structuredClone(row.value));
          }
        }
      }
      finally {
        state.structuring = false;
      }
      this.actions.solidCobaltRecordDefinition(changed);
    },
    solidCobaltRecordDefinition(changed) {
      const state = this.runtime;
      const view = state.inspector;
      if (changed.length === 1) {
        const now = performance.now();
        const typing = Boolean(view && now - view.typedAt < 1200);
        state.timeline.record(changed[0].id, changed[0], typing);
        if (view) {
          view.typedAt = now;
        }
      }
      else {
        state.timeline.append({ document: this.api.snapshot(state.items),
          caret: { before: view.block, after: view.block } });
      }
      this.actions.solidCobaltRefreshResults({ ifChanged: true });
      this.actions.solidCobaltUndoState();
      this.actions.solidCobaltStore();
    }
  }
};
