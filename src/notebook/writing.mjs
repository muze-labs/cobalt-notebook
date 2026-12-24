import { dismissSuggestions } from '../tables/choices.mjs';
import { codePreferences, codeStyle, saveCodePreference, wrapKey, paletteKey }
  from '../code-preferences.mjs';
import syntaxStyles from '../syntax.css' with { type: 'text' };
import { attributes } from '@muze-labs/simplyflow/bind/transformers';
import { figureResult, preserveExplanations, showFigureTools } from '../pages/explanations.mjs';
import { marginId } from '../pages/margins.mjs';
import { readFragmentFromClipboard } from '@muze-labs/cobalt-rich-text-note';
import { signature } from '../blocks/placement.mjs';
import { insertMenu, choices } from '../blocks/insert-menu.mjs';
import { tablePosition } from '../tables/placement.mjs';
import { freshTable, nextTableName } from '../tables/data.mjs';
import { tableCommands, tableEvents, tableActions } from '../tables/commands.mjs';
import gridStyles from '../tables/grid.css' with { type: 'text' };
import { isPassage, previousLevel, closeGaps, setLevel } from '../blocks/sections.mjs';
import { resultClipboard } from '../calculation/clipboard.mjs';
import { validateProse } from '../calculation/storage.mjs';
import { retainValues, binding, trimResults, resultMarker }
  from '../calculation/values.mjs';
import template from './writing.html?template' with { type: 'text' };
import styles from './writing.css' with { type: 'text' };
import markdownStyles from '../blocks/markdown.css' with { type: 'text' };
import { solidDialog } from '@muze-labs/solid-design';
import { NotebookController } from '@muze-labs/cobalt-notebook';
import { validateFragment } from '@muze-labs/solid-app-data/cobalt-fragment.mjs';
import { muzeSolidNotebook } from '../component.mjs';
import { muzeSolidNotebookInteractions } from '../interactions.mjs';
import { workingHistory, blocksAt, snapshot }
  from '../history/working.mjs';
import { sameValue } from '../history/edits.mjs';
import { textView, readOnlyView } from '../navigation/movement.mjs';
import { block, asBlocks, plainText } from '../blocks/blocks.mjs';
import { types } from '../blocks/block-types.mjs';

function unavailableEditor(row) {
  const element = row.querySelector('.solid-cobalt-unavailable');
  return {
    element, readOnly: true,
    getType: () => 'unavailable',
    getSelection: () => null,
    isComposing: () => false,
    focus: () => element.focus(),
    destroy() {}
  };
}

export const solidCobaltWriting = {
  templates: { 'solid-cobalt-writing': template },
  styles: {
    'solid-cobalt-syntax': syntaxStyles,
    'solid-cobalt-grid': gridStyles,
    'solid-cobalt-writing': styles,
    'solid-cobalt-markdown': markdownStyles
  },
  components: { solidDialog },
  transformers: {
    // Keep an empty heading truly empty for CSS and arrow navigation.
    // In Edit the rich text editor owns the contents of the same field.
    solidCobaltTableText(context, next) {
      attributes.render.call(this, context);
      if (context.value?.reading === undefined) {
        return context;
      }
      context.value = context.value.reading;
      return next(context);
    },
    solidCobaltCell(context, next) {
      const result = next(context);
      if (!context.value) {
        return result;
      }
      // The mixed state has no HTML attribute. Native clicks also
      // detach checked from its initial attribute.
      if (context.element.type === 'textarea' || context.element.dataset.part === 'row') {
        context.element.value = context.value.value ?? '';
      }
      else if (context.element.type === 'checkbox') {
        context.element.checked = context.value.checked === '';
        context.element.indeterminate = context.value.unknown;
      }
      return result;
    }
  },
  api: {
    NotebookController, validateFragment, types, unavailableEditor,
    insertMenu, choices,
    validateProse, retainValues, binding, trimResults,
    workingHistory, blocksAt, snapshot, sameValue,
    textView, readOnlyView,
    block, asBlocks, plainText,
    richFormat: muzeSolidNotebook.actions.muzeSolidNotebookFormat,
    richSelection: muzeSolidNotebook.actions.muzeSolidNotebookSelection,
    resultClipboard,
    richClipboard: muzeSolidNotebookInteractions.actions.muzeSolidNotebookClipboard,
    richEvent: muzeSolidNotebookInteractions.actions.muzeSolidNotebookInteraction
  },
  events: {
    ...tableEvents,
    muzeSolidNotebookLinkClose: muzeSolidNotebook.events.muzeSolidNotebookLinkClose,
    muzeSolidNotebookSelection: muzeSolidNotebook.events.muzeSolidNotebookSelection,
    solidCobaltWrapChanged: {
      subscribe(notify) {
        window.addEventListener('storage', notify);
        return () => window.removeEventListener('storage', notify);
      },
      action: 'solidCobaltWrapChanged'
    },
    solidCobaltGesture: {
      subscribe(notify) {
        const types = ['keydown', 'keyup', 'beforeinput', 'copy', 'cut', 'paste',
          'mousedown', 'mousemove', 'mouseup', 'touchstart', 'focusin',
          'compositionstart', 'compositionend'];
        for (const type of types) {
          window.addEventListener(type, notify, true);
        }
        return () => {
          for (const type of types) {
            window.removeEventListener(type, notify, true);
          }
        };
      },
      action: 'solidCobaltGesture'
    },
    solidCobaltChange: {
      target() {
        return this.container;
      },
      type: 'cobalt:change',
      action: 'solidCobaltInput'
    }
  },
  commands: {
    ...tableCommands,
    muzeSolidNotebookEditLink: muzeSolidNotebook.commands.muzeSolidNotebookEditLink,
    muzeSolidNotebookLink: muzeSolidNotebook.commands.muzeSolidNotebookLink,
    solidCobaltShiftHeading(button, step) {
      this.actions.solidCobaltChangeLevel(Number(step));
    },
    solidCobaltChooseBlock(element, id) {
      const entry = this.api.insertMenu.find(item => (item.command ?? item.kind) === id);
      if (!entry || !this.data.solidCobaltChoices.some(item => item.id === id)) {
        return;
      }
      if (entry.command) {
        return this.commands.call(entry.command, element);
      }
      // Inserting a block can replace the menu item before click bubbles.
      element.closest(':popover-open')?.hidePopover();
      return this.actions.solidCobaltInsert(entry.kind);
    },
    solidCobaltRemove(element, id) {
      const items = this.runtime.items.slice();
      const index = items.findIndex(item => item.id === id);
      if (index > 0 && (['command', 'control'].includes(items[index].kind) ||
          ['markdown', 'calculation', 'design']
            .includes(items[index].kind) &&
          !this.runtime.editors.get(id)?.readOnly)) {
        items.splice(index, 1);
        if (this.api.retainMissing(this.runtime.items, items)) {
          this.runtime.host.notify('Kept in More → Show all calculations.');
        }
        this.actions.solidCobaltStructure(items, items[index - 1].id);
      }
    },
    solidCobaltComponentTools(element, id) {
      const state = this.runtime;
      const item = state.items.find(entry => entry.id === id);
      if (item?.kind !== 'design' || state.busy || state.mounting) {
        return;
      }
      if (state.reader) {
        return state.modules.get('design').inspect(this, item, element);
      }
      return showFigureTools(this, item, element);
    },
    solidCobaltToggleWrap() {
      const wrap = this.data.solidCobaltWrap['aria-pressed'] !== 'true';
      if (!saveCodePreference(wrapKey, String(wrap))) {
        this.runtime.host.notify('Wrap changed for this session only.');
      }
      return this.actions.solidCobaltApplyCodeStyle({
        wrap, palette: this.data.solidCobaltWrap['data-palette']
      });
    },
    solidCobaltFoldSource(element) {
      return this.runtime.modules.get('design').foldSource(this, element);
    },
    solidCobaltResizeSource(element) {
      this.runtime.modules.get('design').resizeSource(this, element);
    },
    solidCobaltStyleLink(button, index) {
      return this.runtime.modules.get('design')?.followStyle(this, index);
    },
    solidCobaltComponentCommand(button, name) {
      return this.runtime.modules.get('design')?.openCommand(this, name);
    },
    solidCobaltCommandUser(button, id) {
      const state = this.runtime;
      const item = state.items.find(entry => entry.id === id);
      if (item?.kind === 'design' && state.editors.has(id)) {
        this.actions.solidCobaltActive(id);
        return state.modules.get('design').inspect(this, item, state.editors.get(id).element);
      }
    },
    solidCobaltGenerateData(button) {
      return this.runtime.modules.get('design').generateData(this, button);
    },
    solidCobaltCopyTemplate(element, id) {
      return this.runtime.modules.get('design')?.copyTemplate(this, id);
    },
    solidCobaltGuideScope() {
      const state = this.runtime;
      const item = state.items.find(entry => entry.id === state.active);
      if (item?.kind !== 'design' || state.reader) {
        return;
      }
      const changed = { ...item, presentation: !item.presentation };
      const items = state.items.map(entry => entry === item ? changed : entry);
      this.actions.solidCobaltStructure(items, item.id);
    },
    solidCobaltDownloadStyles(button) {
      const state = this.runtime;
      const single = button.hasAttribute('data-selected-source');
      const item = state.items.find(entry => entry.id === state.active);
      const fileSource = single && state.modules.get('design')?.selectedStyle(item);
      const css = single ? fileSource?.source : state.design?.stylesheet;
      if (!css?.trim()) {
        return;
      }
      const file = new Blob([css], { type: 'text/css;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = fileSource?.name || 'notebook.css';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    },
    solidCobaltAdoptStyles() {
      return this.runtime.modules.get('design')?.adopt(this);
    },
    solidCobaltEditView(element, id) {
      return this.runtime.modules.get('markdown')?.changeView(this, id, 'edit');
    },
    solidCobaltPreview(element, id) {
      return this.runtime.modules.get('markdown')?.changeView(this, id, 'preview');
    },
    solidCobaltBoth(element, id) {
      return this.runtime.modules.get('markdown')?.changeView(this, id, 'both');
    },
    solidCobaltUndo(element) {
      this.actions.solidCobaltTravel('undo', null, element);
    },
    solidCobaltRedo(element) {
      this.actions.solidCobaltTravel('redo', null, element);
    },
    solidCobaltReopen(element, id) {
      if (id.startsWith('urn:')) {
        return this.commands.call('solidCobaltCompare', element, id);
      }
      this.actions.solidCobaltTravel('reopen', Number(id));
    }
  },
  actions: {
    ...tableActions,
    // Use only rich editing here. The host's overview, document mutation
    // and click-below-the-page behaviour belong to its own editor.
    muzeSolidNotebookPoint:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookPoint,
    muzeSolidNotebookSelectionFeedback:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookSelectionFeedback,
    muzeSolidNotebookFragment:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookFragment,
    muzeSolidNotebookEditStructure:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookEditStructure,
    muzeSolidNotebookClipboardFragments:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookClipboardFragments,
    muzeSolidNotebookClipboard(event, point) {
      try {
        if (!this.api.resultClipboard.call(this, event, point)) {
          return this.api.richClipboard.call(this, event, point);
        }
      }
      catch (error) {
        this.actions.muzeSolidNotebookReport(error.message);
      }
      event.preventDefault();
      event.stopPropagation();
    },
    muzeSolidNotebookPointer:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookPointer,
    muzeSolidNotebookFormat(command, value) {
      const state = this.runtime;
      if (!state.controller.hasSelection()) {
        return this.api.richFormat.call(this, command, value);
      }
      // Cobalt sends one change per paragraph. Record a single formatting
      // gesture so one Undo restores the whole selection.
      state.structuring = true;
      try {
        const applied = this.api.richFormat.call(this, command, value);
        if (!applied) {
          this.actions.solidCobaltDraw(state.active);
          return false;
        }
        for (const item of state.rows) {
          item.value = state.editors.get(item.id).getValue();
        }
        state.timeline.append({ document: this.api.snapshot(state.items),
          caret: { before: state.active, after: state.active } });
        this.actions.solidCobaltUndoState();
        this.actions.solidCobaltStore();
        return true;
      }
      finally {
        state.structuring = false;
      }
    },
    muzeSolidNotebookSelection() {
      this.api.richSelection.call(this);
      if (this.runtime.active === marginId && this.runtime.marginEdit) {
        const edit = this.runtime.marginEdit;
        edit.range = edit.text.getSelection() ?? edit.range;
        return;
      }
      // Both ends of the character have the same x coordinate. When
      // the caret is at its start, put the figure after that caret.
      const selection = this.container.ownerDocument.getSelection();
      const span = selection?.anchorNode?.parentElement;
      const result = span?.dataset.solidCobaltResult;
      const key = result && selection.isCollapsed && selection.anchorOffset === 0 &&
        this.container.contains(span) ? 'r' + result : null;
      const previous = this.runtime.beforeResult;
      if (key === previous) {
        return;
      }
      const inline = this.data.solidCobaltInline;
      if (inline[previous]) {
        inline[previous]['data-caret-before'] = null;
      }
      if (inline[key]) {
        inline[key]['data-caret-before'] = '';
      }
      this.runtime.beforeResult = key;
    },
    muzeSolidNotebookRestoreLinkFocus:
      muzeSolidNotebook.actions.muzeSolidNotebookRestoreLinkFocus,
    muzeSolidNotebookReport(message, kind) {
      this.data.muzeSolidNotebookStatus = message;
      if (!kind && !this.container.querySelector('dialog[open]')) {
        this.runtime.host.notify(message);
      }
    },
    muzeSolidNotebookStatus() {
      this.data.muzeSolidNotebookStatus = '';
    },
    solidCobaltInitialize() {
      const host = this.runtime.host;
      this.runtime.editors = new Map();
      this.runtime.controller = new this.api.NotebookController();
      host.view.data.muzeSolidUiAppTools = [];
      host.view.data.muzeSolidUiAppToolbar = { hidden: null };
      host.onAppAction = command => {
        if (command.startsWith('notebook:')) {
          return this.actions.solidCobaltCorner(command.slice('notebook:'.length));
        }
        if (command.startsWith('block:')) {
          return this.commands.call('muzeSolidNotebookBlockCommand',
            null, command.slice(6));
        }
      };
      this.actions.muzeSolidNotebookInitializeTools();
    },
    solidCobaltClear() {
      dismissSuggestions(this);
      this.runtime.figureTools = null;
      this.actions.solidCobaltEndMargin();
      const state = this.runtime;
      state.controller.clearSelection();
      state.pageObserver?.disconnect();
      state.controller.setAdapters([]);
      for (const editor of state.editors.values()) {
        editor.destroy();
      }
      state.editors.clear();
      state.rows = [];
      state.range = null;
      state.active = null;
      state.mounting = true;
      state.linkTarget = null;
      state.pendingCaret = null;
      state.composing = null;
      state.desiredX = undefined;
      state.notebookPointer = false;
      this.actions.muzeSolidNotebookResetTools();
    },
    async solidCobaltPrepare(draft) {
      // Only the active draft needs editors. History and comparison use
      // the small storage codecs, even for blocks on another branch.
      const kinds = Array.isArray(draft)
        ? draft.map(item => item.kind) : ['title', draft ? 'markdown' : 'prose'];
      const modules = this.runtime.modules;
      if (draft?.[0]?.kind === 'title') {
        modules.selectProvider(draft[0]);
      }
      await Promise.all([...new Set(kinds)].map(async kind => {
        if (!this.api.types.has(kind) || modules.get(kind)) {
          return;
        }
        let editor;
        try {
          editor = await modules.require(kind);
        }
        catch {
          // A download failure leaves a read-only stop in the document.
          return;
        }
        if (editor.api) {
          Object.assign(this.api, editor.api);
        }
      }));
    },
    solidCobaltReset() {
      this.actions.solidCobaltEndMargin();
      const state = this.runtime;
      state.layoutEdit = null;
      state.blockEdit = null;
      this.data.solidCobaltStylePanel = { hidden: '' };
      this.actions.solidCobaltStopCalculations();
      state.editColours = new Map();
      state.items = structuredClone(this.api.asBlocks(state.documents.draft));
      if (state.workingCopy !== state.documents.id) {
        state.unfinishedNumbers = new Map();
      }
      state.pendingPageCSS = null;
      state.design = null;
      this.data.solidCobaltDownload = { hidden: '' };
      state.reader = null;
      state.modes = new Map();
      this.actions.solidCobaltReaderMode(Boolean(state.openReader));
      delete state.openReader;
      state.openExplanations = new Set();
      state.workingCopy = state.documents.id;
      const docs = state.documents;
      const parent = docs.book?.revisions.get(docs.parent);
      const marked = parent && !docs.book.working &&
        this.api.sameValue(parent.blocks ?? parent.markdown, docs.draft);
      state.timeline = docs.timeline ??
        this.api.workingHistory(state.items, marked ? parent.id : null);
      if (Array.isArray(docs.draft)) {
        docs.timeline = state.timeline;
      }
      this.actions.solidCobaltDraw();
    },
    solidCobaltHeading() {
      const state = this.runtime;
      const title = state.items[0].value.text || 'Untitled notebook';
      state.host.view.data.muzeSolidUiTitle = title;
      document.title = title + ' · Notebook';
    },
    solidCobaltDraw(focus, offset = 0, historyStep) {
      const state = this.runtime;
      this.actions.solidCobaltClear();
      const items = state.items;
      const rich = state.modules.get('title');
      this.data.solidCobaltTitle = {
        'data-block-id': items[0].id,
        'data-kind': rich ? 'title' : 'unavailable'
      };
      this.data.solidCobaltReadTitle = rich && !state.reader ? '' : items[0].value.text;
      this.data.solidCobaltBody = items.slice(1).map(item => {
        const { id, kind, value, definition } = item;
        const editor = state.modules.get(kind);
        const display = editor ? kind : 'unavailable';
        const message = kind === 'unavailable'
          ? 'This block type is not installed. Its data is preserved.'
          : 'Editor unavailable. Reconnect and reload to edit this block.';
        return {
          id, passage: isPassage(display),
          signature: item === items[1] ? signature(items[0]) : [],
          design: Boolean(editor?.renderDesign),
          definition: definition ?? id, controls: [], buttons: [],
          readerFields: editor ? this.api.readerControls(item, state.unfinishedNumbers) : [],
          attributes: { 'data-block-id': id, 'data-kind': display },
          codeLabel: { 'aria-label': kind === 'calculation'
            ? 'Calculation · ' + value.name : 'Markdown block' },
          fallback: editor ? '' : value.text,
          message: editor ? '' : message,
          ...editor?.project?.(value, state.modes.get(id), id, state.reader, items)
        };
      });
      state.modules.get('design')?.renderDesign(this);
      this.actions.solidCobaltLayout(focus);
      this.actions.solidCobaltDisclosure();
      this.actions.solidCobaltRefreshResults({ rebuild: true, reopen: Boolean(historyStep) });
      this.actions.solidCobaltHeading();
      state.nextFocus = { id: focus, offset, historyStep,
        inspector: state.tableFocus?.inspector && Boolean(state.inspectedTable) };
      this.binding.whenIdle().then(() => this.actions.solidCobaltMount());
    },
    solidCobaltMount() {
      const state = this.runtime;
      if (!state.mounting || !state.documents || !state.items) {
        return;
      }
      // Mount in the same mutation turn that the final row becomes ready.
      // Waiting for unrelated bindings can lose typing immediately after Enter.
      const items = state.items;
      const rows = [...this.container.querySelectorAll('[data-block-id][data-kind]')];
      if (rows.length !== items.length || rows.some((row, i) =>
        row.dataset.blockId !== items[i].id ||
        row.dataset.kind !== (state.modules.get(items[i].kind)
          ? items[i].kind : 'unavailable'))) {
        return;
      }
      const { id: focus, offset, historyStep } = state.nextFocus;
      for (const [index, row] of rows.entries()) {
        const item = items[index];
        const module = state.modules.get(item.kind);
        let editor;
        if (!module) {
          editor = this.api.unavailableEditor(row);
        }
        else if (state.reader && module.read) {
          editor = module.read(row, item, state, this.data.solidCobaltBody[index - 1]);
        }
        else {
          editor = module.mount(row, item, state, this.binding);
        }
        if (module && state.reader) {
          editor.readOnly = true;
        }
        state.editors.set(item.id, editor);
      }
      state.mounting = false;
      this.actions.solidCobaltMeasure();
      if (state.inspectNewComponent) {
        const item = items.find(row => row.id === state.inspectNewComponent);
        state.inspectNewComponent = null;
        if (item && !state.reader) {
          this.actions.solidCobaltActive(item.id);
          return state.modules.get('design').inspect(this, item, state.editors.get(item.id).element);
        }
      }
      if (!state.inspectorFolded && state.inspector?.component && focus === state.inspector.block) {
        this.actions.solidCobaltActive(focus);
        return;
      }
      const fresh = !state.documents.book && !this.api.plainText(items).trim();
      const first = fresh ? items[0] : items[1] ?? items[0];
      const target = focus ?? first.id;
      if (state.reader) {
        state.focusWriting = false;
        return;
      }
      this.actions.solidCobaltActive(target);
      if (historyStep && state.panel === 'history') {
        // Keep keyboard focus on the chosen step after updating the map.
        state.editors.get(target).element.scrollIntoView({ block: 'nearest' });
        this.actions.solidCobaltFocusStep(historyStep);
      }
      else if (state.repeatEdit) {
        const command = state.repeatEdit;
        state.repeatEdit = null;
        this.binding.whenIdle().then(() => {
          const menu = command.closest(':popover-open');
          if (menu) {
            const next = command.disabled
              ? menu.querySelector('[data-solid-cobalt-repeat]:enabled') : command;
            next?.focus();
          }
        });
      }
      else if (!state.nextFocus.inspector && (focus || state.focusWriting)) {
        state.focusWriting = false;
        this.actions.solidCobaltPlace(target, offset);
      }
    },
    solidCobaltPlace(id, offset) {
      const state = this.runtime;
      if (state.folded?.has(id)) {
        this.actions.solidCobaltExplanations(id);
        const items = state.items;
        return this.binding.whenIdle().then(() => {
          if (state.items === items) {
            this.actions.solidCobaltPlace(id, offset);
          }
        });
      }
      const editor = state.editors.get(id);
      if (!editor || editor.element.closest('[inert]')) {
        state.pendingCaret = { id, offset };
        return;
      }
      state.pendingCaret = null;
      if (editor.disclosure && (editor.noSource || state.modes.get(id) !== 'edit')) {
        editor.disclosure.focus();
      }
      else if (editor.readOnly) {
        editor.focus();
      }
      else if (state.modes.get(id) === 'preview') {
        editor.element.nextElementSibling.focus();
      }
      else {
        editor.focus(Math.min(editor.getLength(), offset));
      }
    },
    // The rich controller operates on one contiguous run. A rich paste or
    // join can never replace an intervening Markdown block.
    solidCobaltSourceFile(block) {
      const source = this.runtime.modules.get('design')?.selectedStyle(block);
      this.data.solidCobaltFileOption = { hidden: source?.source.trim() ? null : '' };
      this.data.solidCobaltFilename = source?.name || '';
      this.data.solidCobaltScopeOption = { hidden: block?.kind === 'design' ? null : '' };
      this.data.solidCobaltScopeLabel = block?.presentation
        ? 'Include in shared styles' : 'Use only in this guide';
    },
    solidCobaltActive(id) {
      const state = this.runtime;
      const index = state.items.findIndex(item => item.id === id);
      const block = state.items[index];
      if (state.active !== id) {
        const end = block?.value.text.length ?? 0;
        state.range = { start: end, end };
      }
      state.active = id;
      this.actions.solidCobaltSourceFile(block);
      const editable = index > 0 && !state.editors.get(id)?.readOnly;
      const figure = editable && figureResult(block);
      const linked = figure && (state.explanations?.has(id) || block.explanationTarget);
      const explain = figure && !linked;
      this.data.solidCobaltLinkExplanation = { hidden: figure ? null : '' };
      this.data.solidCobaltRemoveExplanation = { hidden: linked ? null : '' };
      const menu = this.api.choices(this.api.insertMenu, {
        block, index, editable, explain, component: state.modules.component
      });
      if (!this.api.sameValue(menu, this.data.solidCobaltChoices)) {
        this.data.solidCobaltChoices = menu;
      }
      this.data.solidCobaltBlockMenu = { hidden: editable ? null : '' };
      this.data.solidCobaltAddExplanation = { hidden: explain ? null : '' };
      const heading = editable && block.kind === 'heading';
      this.data.solidCobaltHeadingUp = {
        hidden: heading ? null : '',
        disabled: heading && block.level > 1 ? null : ''
      };
      this.data.solidCobaltHeadingDown = {
        hidden: heading ? null : '',
        disabled: heading && block.level <= previousLevel(state.items, index)
          ? null : ''
      };
      const current = this.data.solidCobaltBody;
      const selected = id === state.items[0].id ? current[0]?.id : id;
      for (const row of current) {
        row.attributes['data-active'] = row.id === selected ? 'true' : null;
      }
      if (!state.rows.some(row => row.id === id)) {
        state.controller.clearSelection();
        let start = index;
        let end = state.items[index].kind === 'title' ? index + 1 : index;
        // The header has its own rich editor. Joining the first paragraph
        // into it could expose body text in the collection title.
        const isRich = item => isPassage(item.kind) && !state.folded?.has(item.id) &&
          !state.editors.get(item.id)?.readOnly;
        if (isRich(state.items[index])) {
          while (start && isRich(state.items[start - 1])) {
            start--;
          }
          while (end < state.items.length && isRich(state.items[end])) {
            end++;
          }
        }
        state.rows = state.items.slice(start, end);
        state.controller.setAdapters(state.rows.map(row => state.editors.get(row.id)));
      }
      this.actions.solidCobaltUndoState();
    },
    muzeSolidNotebookRows() {
      return this.runtime.rows;
    },
    solidCobaltExtendLine(editor, key) {
      const { controller } = this.runtime;
      const selection = editor.element.ownerDocument.getSelection();
      const point = this.actions.muzeSolidNotebookPoint();
      const range = editor.getSelection();
      if (!point || !range || !selection?.modify ||
          (!controller.hasSelection() && !editor.fragment?.text.includes(resultMarker))) {
        return false;
      }
      const anchor = controller.getSelection()?.anchor ?? {
        ...point, offset: selection.direction === 'backward' ? range.end : range.start
      };
      const end = key === 'End';
      const result = selection.focusNode.parentElement?.closest('[data-solid-cobalt-result]');
      let offset;
      if (result) {
        // Inside an inline block the browser sees only the figure's own
        // line. Ask Cobalt for the edge of the surrounding line instead.
        const line = result.getBoundingClientRect();
        const box = editor.element.getBoundingClientRect();
        offset = editor.getOffsetAtPoint(end ? box.right : box.left,
          line.top + line.height / 2);
      }
      else {
        selection.modify('extend', end ? 'forward' : 'backward', 'lineboundary');
        const extended = editor.getSelection();
        if (!extended) {
          return false;
        }
        offset = selection.direction === 'backward' ? extended.start : extended.end;
      }
      // Native highlighting misses generated figures. Use the same
      // visible range and anchor as Shift+Arrow, including for cut.
      controller.selectRange(anchor, { ...point, offset });
      this.actions.muzeSolidNotebookSelectionFeedback();
      return true;
    },
    solidCobaltWrapChanged(event) {
      if ([wrapKey, paletteKey, null].includes(event.key)) {
        return this.actions.solidCobaltApplyCodeStyle(codePreferences());
      }
    },
    async solidCobaltApplyCodeStyle(preferences) {
      const settings = codeStyle(preferences);
      this.data.solidCobaltWrap = settings;
      const state = this.runtime;
      await this.binding.whenIdle();
      for (const editor of state.editors.values()) {
        editor.fit?.();
      }
      state.inspector?.sources?.fit();
    },
    solidCobaltGesture(event) {
      const state = this.runtime;
      if (state.reader && !state.overview) {
        if (event.type === 'keydown' && !event.isComposing &&
            this.container.contains(event.target)) {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
            event.preventDefault();
            this.commands.call(event.shiftKey ? 'solidCobaltRedoTrial' : 'solidCobaltUndoTrial');
          }
          if (['Enter', ' '].includes(event.key) &&
              event.target.matches('[data-solid-cobalt-result][role="button"]')) {
            event.preventDefault();
            event.target.click();
          }
        }
        return;
      }
      if (event.type === 'keyup') {
        if (event.key === 'Enter') {
          state.softBreak = null;
        }
        return;
      }
      if (state.mounting || state.busy || !state.documents) {
        return;
      }
      if (event.type === 'keydown' && event.key === 'Enter' &&
          (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
          !event.isComposing && !event.defaultPrevented &&
          this.container.contains(event.target) &&
          !this.container.querySelector('dialog[open], :popover-open')) {
        const field = event.target;
        const preview = field.matches('.solid-cobalt-select-component');
        const id = field.closest('[data-kind=design]')?.dataset.blockId;
        const open = preview && state.inspector?.block !== id;
        if (open || state.inspector) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (event.repeat) {
            return;
          }
          if (open) {
            const item = state.items.find(entry => entry.id === id);
            const button = state.editors.get(id).element;
            return state.modules.get('design').inspect(this, item, button);
          }
          return this.actions.solidCobaltSwitchInspector(field);
        }
      }
      // A focused button can send copy to the document body.
      const active = this.container.ownerDocument.activeElement;
      if (event.type === 'copy' && this.container.contains(active) &&
          active.matches('[data-computed] td .solid-cobalt-pick')) {
        event.clipboardData.setData('text/plain', active.querySelector('span').textContent);
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      const element = event.target;
      if (event.type === 'keydown' && !event.isComposing &&
          (element.closest?.('.solid-cobalt-setup, .solid-cobalt-margin-editor') ||
            (state.active === marginId && element.closest?.('.muze-solid-notebook-block-tools'))) &&
          this.container.contains(element)) {
        const margin = state.marginEdit && !element.closest('.solid-cobalt-setup');
        if (margin && event.key === 'Tab') {
          if (!event.shiftKey && element.matches('.solid-cobalt-cell-text')) {
            event.preventDefault();
            this.container.querySelector('[aria-controls=solid-cobalt-text-tools]').focus();
            return;
          }
          if (event.shiftKey && element.matches('[aria-controls=solid-cobalt-text-tools]')) {
            event.preventDefault();
            this.container.querySelector('.solid-cobalt-cell-text')
              .focus({ preventScroll: true });
            return;
          }
        }
        if (event.key === 'Escape' || (margin && event.key === 'Enter' &&
            element.matches('.solid-cobalt-cell-text'))) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.commands.call(margin ? 'solidCobaltFinishMargin' :
            'solidCobaltDismissLayout', element);
          return;
        }
        // Keep native Undo available for unfinished input.
        const key = event.key.toLowerCase();
        if ((event.ctrlKey || event.metaKey) && !event.altKey &&
            ['z', 'y'].includes(key) && element.name !== 'newStyle' &&
            !this.data.solidCobaltStyleError) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const redo = event.shiftKey || key === 'y';
          this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
          return;
        }
      }
      if (element.closest?.('.solid-cobalt-margin-editor')) {
        if (event.type === 'beforeinput' &&
            ['insertParagraph', 'insertLineBreak'].includes(event.inputType)) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.commands.call('solidCobaltFinishMargin', element);
          return;
        }
        // Cobalt owns single-fragment editing here. The body controller
        // must never join a running line to the adjacent paragraph.
        if (event.type === 'paste' && event.clipboardData) {
          try {
            this.api.validateFragment(readFragmentFromClipboard(event.clipboardData));
          }
          catch (error) {
            event.preventDefault();
            event.stopImmediatePropagation();
            state.host.notify(error.message);
          }
        }
        if (event.type === 'keydown' && (event.ctrlKey || event.metaKey) &&
            event.key.toLowerCase() === 'k' && !event.isComposing) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (state.range?.end > state.range?.start) {
            this.commands.call('muzeSolidNotebookEditLink', element);
          }
        }
        return;
      }
      if (event.type === 'keydown' && !event.isComposing && !event.altKey &&
          !event.shiftKey && this.container.contains(element)) {
        const preview = element.matches('.solid-cobalt-select-component');
        const plain = !event.ctrlKey && !event.metaKey;
        const tools = event.ctrlKey && event.code === 'Space';
        if (preview && (tools || (plain && event.key === 'Enter'))) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (!event.repeat) {
            const id = element.closest('[data-block-id]').dataset.blockId;
            if (tools) {
              this.commands.call('solidCobaltComponentTools', element, id);
            }
            else {
              const item = state.items.find(entry => entry.id === id);
              return state.modules.get('design').inspect(this, item, element);
            }
          }
          return;
        }
        if (plain && event.key.startsWith('Arrow') &&
            element.closest('.solid-cobalt-component-inspector') &&
            state.modules.get('design').moveSource(element, event.key)) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
      }
      if (this.container.contains(element) &&
          !element.closest?.('[data-table-id]') &&
          element.matches?.(':is([data-kind="calculation"], .solid-cobalt-design, .solid-cobalt-files) textarea, .solid-cobalt-detail :is(input,textarea)') &&
          !element.matches('[data-component-field]') &&
          this.actions.solidCobaltCodeKey(event)) {
        return;
      }
      if (element.closest?.('.solid-cobalt-component-inspector textarea')) {
        if (event.type === 'focusin') {
          state.timeline.finish();
        }
        if (event.type === 'keydown' && (event.ctrlKey || event.metaKey) &&
            ['z', 'y'].includes(event.key.toLowerCase())) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const redo = event.shiftKey || event.key.toLowerCase() === 'y';
          this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
        }
        return;
      }
      const row = element.closest?.('[data-block-id]');
      if (!row || !this.container.contains(row)) {
        if (state.notebookPointer && ['mousemove', 'mouseup'].includes(event.type)) {
          this.api.richEvent.call(this, event);
        }
        return;
      }
      const id = row.dataset.blockId;
      const editor = state.editors.get(id);
      if (!editor) {
        return;
      }
      // A form field owns its caret, selection and clipboard. Only history
      // shortcuts travel through the notebook while typing here.
      if (element.matches('[data-reader-value]') || element.closest('.solid-cobalt-question, .solid-cobalt-command')) {
        if (event.type === 'focusin') {
          state.timeline.finish();
          this.actions.solidCobaltActive(id);
        }
        if (event.type === 'keydown' && !event.isComposing && !event.altKey &&
            (event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const redo = event.shiftKey || event.key.toLowerCase() === 'y';
          this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
        }
        return;
      }
      if (event.type === 'compositionstart') {
        state.composing = id;
      }
      if (event.type === 'compositionend') {
        state.composing = null;
      }
      // A touchstart can precede the synthetic mouse event by a frame.
      // Revealing the header then would move it underneath the tap.
      if (row.dataset.kind === 'table' && event.type === 'touchstart') {
        return;
      }
      // Leaving a source table can collapse its empty caption under
      // the pointer. Let inspectStep move focus once the click arrives.
      if ((event.type === 'touchstart' || event.type === 'mousedown') &&
          element.closest('[data-computed] td[data-step]')) {
        if (event.type === 'mousedown') {
          event.preventDefault();
        }
        return;
      }
      if (['focusin', 'mousedown', 'touchstart'].includes(event.type)) {
        state.softBreak = null;
        this.actions.solidCobaltActive(id);
        state.timeline.finish();
      }
      if (event.type === 'mousedown' || event.type === 'beforeinput') {
        state.desiredX = undefined;
      }
      // Activate the button without editing the surrounding sentence.
      if (event.type === 'keydown' && !event.isComposing &&
          (event.key === 'Enter' || event.key === ' ') &&
          element.matches('[data-solid-cobalt-result][role="button"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) {
          const command = element.dataset.simplyCommand === 'solidCobaltInspect'
            ? 'solidCobaltInspect' : 'solidCobaltLinked';
          this.commands.call(command, element);
        }
        return;
      }
      if (element.closest('[data-computed]')) {
        if (event.type === 'keydown' && !event.isComposing) {
          const key = event.key.toLowerCase();
          if (key.startsWith('arrow') && !event.shiftKey && !event.metaKey &&
              !event.ctrlKey && !event.altKey) {
            state.timeline.finish();
            this.actions.solidCobaltMove(event, id, false);
            return;
          }
          state.desiredX = undefined;
          if (!element.matches('[data-part]')) {
            return;
          }
          if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(key)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            const redo = event.shiftKey || key === 'y';
            this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
          }
          else if (element.dataset.part === 'table' &&
              (key === 'enter' || key === 'escape')) {
            event.preventDefault();
            event.stopImmediatePropagation();
            element.blur();
          }
        }
        return;
      }
      const editing = element === editor.element && !editor.noSource;
      if (editing && row.dataset.kind === 'heading' && event.type === 'keydown' &&
          event.altKey && event.shiftKey && !event.isComposing &&
          ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.actions.solidCobaltChangeLevel(event.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (editing && event.type === 'beforeinput' && element.isContentEditable) {
        state.beforeInput = { id, range: editor.getSelection() };
      }
      const reading = element === editor.disclosure || element.matches?.('.solid-cobalt-rendered');
      if ((editing || reading) &&
          (event.type === 'beforeinput' || event.type === 'keydown') &&
          !event.isComposing && !editor.isComposing()) {
        // Cobalt inserts a newline on Shift+Enter. A paragraph input
        // during that keypress must not also split the notebook block.
        if (editing && element.isContentEditable) {
          if (event.type === 'keydown') {
            if (event.key === 'Home' || event.key === 'End') {
              state.desiredX = undefined;
              state.timeline.finish();
              if (!event.shiftKey) {
                state.controller.clearSelection();
              }
              else if (!event.ctrlKey && !event.altKey && !event.metaKey &&
                  this.actions.solidCobaltExtendLine(editor, event.key)) {
                event.preventDefault();
                event.stopImmediatePropagation();
                return;
              }
            }
            const soft = event.key === 'Enter' && event.shiftKey &&
              !event.ctrlKey && !event.altKey && !event.metaKey;
            state.softBreak = soft ? { id, inserted: false } : null;
            if (soft && !state.controller.hasSelection()) {
              return;
            }
          }
          else if (state.softBreak?.id === id &&
              ['insertParagraph', 'insertLineBreak'].includes(event.inputType)) {
            if (state.softBreak.inserted) {
              event.preventDefault();
              event.stopImmediatePropagation();
            }
            return;
          }
        }
        const shortcut = event.type === 'keydown' && (event.metaKey || event.ctrlKey)
          && !event.altKey && ['z', 'y'].includes(event.key.toLowerCase());
        if (shortcut || ['historyUndo', 'historyRedo'].includes(event.inputType)) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const redo = event.inputType === 'historyRedo' || event.shiftKey ||
            event.key?.toLowerCase() === 'y';
          this.actions.solidCobaltTravel(redo ? 'redo' : 'undo');
          return;
        }
      }
      if ((editing || reading) && event.type === 'keydown' &&
          !event.isComposing && !event.shiftKey && !event.metaKey &&
          !event.ctrlKey && !event.altKey && event.key.startsWith('Arrow')) {
        state.timeline.finish();
        state.controller.clearSelection();
        this.actions.solidCobaltMove(event, id, reading);
        return;
      }
      if (editing && id === state.items[0].id && state.items[1] &&
          !event.isComposing && (event.inputType === 'insertParagraph' ||
          (event.type === 'keydown' && event.key === 'Enter'))) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.actions.solidCobaltPlace(state.items[1].id, 0);
        return;
      }
      if (!editor.readOnly) {
        this.api.richEvent.call(this, event);
      }
    },
    solidCobaltMove(event, id, reading) {
      const state = this.runtime;
      const key = event.key;
      const view = (itemId, preview) => {
        const editor = state.editors.get(itemId);
        const computed = state.computedTables?.get(itemId);
        if (computed?.navigation) {
          return computed.navigation;
        }
        if (editor.navigation) {
          return editor.navigation;
        }
        if (editor.readOnly) {
          return this.api.readOnlyView(editor.element);
        }
        if (editor.disclosure && (editor.noSource || preview || state.modes.get(itemId) !== 'edit')) {
          return this.api.readOnlyView(editor.disclosure);
        }
        if (preview || state.modes.get(itemId) === 'preview') {
          return this.api.readOnlyView(editor.element.nextElementSibling);
        }
        return this.api.textView(editor.element, editor);
      };
      const source = view(id, reading);
      const index = state.items.findIndex(item => item.id === id);
      const module = state.modules.get(state.items[index].kind);
      if (!reading && module?.nativeMovement?.(source.element, key)) {
        return;
      }
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        state.desiredX ??= source.caretX();
      }
      else {
        state.desiredX = undefined;
      }
      const move = source.move(key, state.desiredX);
      if (move === 'exit') {
        const backwards = key === 'ArrowUp' || key === 'ArrowLeft';
        const step = backwards ? -1 : 1;
        let next = index + step;
        let target = state.items[next];
        while (target && state.folded?.has(target.id)) {
          next += step;
          target = state.items[next];
        }
        if (!target) {
          return;
        }
        view(target.id).enter(key, state.desiredX);
      }
      else if (move !== 'moved') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      document.activeElement.scrollIntoView({ block: 'nearest' });
    },
    async solidCobaltInsert(kind, name, isFunction = false, table) {
      const state = this.runtime;
      if (state.busy || state.mounting || state.inserting || state.composing) {
        return;
      }
      const current = state.items;
      const field = table?.field;
      const original = field?.item.value;
      const active = state.active;
      const after = active === current[0].id && current.length > 1
        ? current[1].id : active;
      if (!state.modules.get(kind)) {
        state.inserting = true;
        state.host.notify('Loading block editor…', { progress: true });
        try {
          const module = await state.modules.require(kind);
          if (module.api) {
            Object.assign(this.api, module.api);
          }
        }
        catch {
          if (state.items === current) {
            this.actions.solidCobaltWarn(
              'Block editor unavailable. Reconnect and reload to try again.');
          }
          return;
        }
        finally {
          state.inserting = false;
          if (!state.busy) {
            state.host.clearProgress();
          }
        }
      }
      // A late download cannot insert into another revision or account.
      if (state.items !== current || state.busy || state.composing ||
          state.documents?.owner !== state.host.selectedWebId) {
        return;
      }
      const items = state.items.slice();
      const index = items.findIndex(item => item.id === after);
      if (field && (!items.includes(field.item) || field.item.value !== original)) {
        return;
      }
      const position = field ? tablePosition(items, field, this.api) : index + 1;
      if (table?.entry) {
        const next = this.api.restore(items, table.entry, this.api.block, position);
        return this.actions.solidCobaltStructure(next, next[position].id, 0, field.start);
      }
      const inserted = this.api.block(kind);
      if (kind === 'design') {
        state.inspectNewComponent = inserted.id;
      }
      if (kind === 'table') {
        const tableName = nextTableName(this.api.planFor(items));
        inserted.value = freshTable(tableName, table.width, table.height);
      }
      if (kind === 'heading') {
        inserted.level = previousLevel(items, index + 1) || 1;
      }
      if (kind === 'calculation') {
        inserted.value.name = name;
        if (isFunction) {
          inserted.value.isFunction = true;
          inserted.value.text = 'function() {\n  \n}';
        }
        state.modes.set(inserted.id, 'edit');
      }
      items.splice(position, 0, inserted);
      const offset = inserted.value.isFunction ? 'function('.length : 0;
      this.actions.solidCobaltStructure(items, inserted.id, offset, field?.start);
    },
    muzeSolidNotebookEdit(work) {
      const state = this.runtime;
      if (state.busy || state.composing || state.mounting) {
        return;
      }
      state.structuring = true;
      try {
        const rows = state.rows;
        const selection = state.controller.getOrderedSelection();
        const result = work();
        if (!result) {
          return false;
        }
        const updated = rows.map(row => {
          const value = state.editors.get(row.id).getValue();
          this.api.trimResults(value);
          return { ...row, value: this.api.validateProse(value) };
        });
        const change = result.replacement;
        if (change) {
          const start = change.noteIndex;
          const count = change.removeNoteIndex - start + 1;
          const fragments = change.fragments ?? [change.fragment];
          const original = rows[start];
          const replacements = fragments.map(fragment => ({
            ...this.api.block('prose'),
            value: this.api.validateProse(fragment.data)
          }));
          // A title remains the title. Inserting a blank paragraph at
          // either edge leaves the old ID with the existing prose.
          if (original.kind === 'title') {
            replacements[0] = { ...original, value: replacements[0].value };
          }
          else if (count === 1) {
            if (fragments.length === 1 || !replacements.at(-1).value.text) {
              replacements[0].id = original.id;
            }
            else if (!replacements[0].value.text) {
              replacements.at(-1).id = original.id;
            }
          }
          if (isPassage(original.kind)) {
            const kept = replacements.find(row => row.id === original.id) ??
              replacements[0];
            if (original.kind === 'heading') {
              kept.kind = 'heading';
              kept.level = original.level;
              kept.id = original.id;
            }
            const result = figureResult(original);
            const linked = result && replacements.find(row => figureResult(row) === result);
            if (linked && original.explanationTarget) {
              linked.explanationTarget = original.explanationTarget;
            }
            if (linked && original.noExplanation) {
              linked.noExplanation = true;
            }
            if (original.paragraph) {
              kept.paragraph = original.paragraph;
            }
            if (original.pageBreak) {
              kept.pageBreak = true;
            }
          }
          updated.splice(start, count, ...replacements);
        }
        if (change && !selection && updated.length > rows.length) {
          const left = updated[change.noteIndex].value.annotations;
          const right = updated[change.noteIndex + 1].value.annotations;
          if (left.some(mark => this.api.binding(mark.tag) &&
              right.some(other => other.tag === mark.tag))) {
            throw new Error('writing: Split before or after a named number.');
          }
        }
        const single = selection && selection.start.noteIndex === selection.end.noteIndex &&
          updated.length === rows.length;
        if (single) {
          const index = selection.start.noteIndex;
          this.api.retainValues(rows[index].value, updated[index].value, {
            start: selection.start.offset, end: selection.end.offset
          });
        }
        const items = state.items.slice();
        items.splice(items.indexOf(rows[0]), rows.length, ...updated);
        closeGaps(items);
        for (const row of updated) {
          const tags = new Set();
          for (const mark of row.value.annotations) {
            const field = this.api.binding(mark.tag);
            if (field && tags.has(mark.tag)) {
              throw new Error('writing: Use Insert value to repeat this number.');
            }
            if (field) {
              tags.add(mark.tag);
            }
          }
        }
        if (single) {
          const index = selection.start.noteIndex;
          this.api.synchronize(items, updated[index], rows[index], result.focus);
        }
        if (this.api.retainMissing(state.items, items)) {
          state.host.notify('Kept in More → Show all calculations.');
        }
        const focus = updated[result.focus.noteIndex];
        this.actions.solidCobaltStructure(items, focus.id, result.focus.offset,
          single ? selection.start.offset : undefined);
        return true;
      }
      catch (error) {
        this.actions.muzeSolidNotebookReport(error.message);
        this.actions.solidCobaltDraw(state.active);
        return false;
      }
      finally {
        state.structuring = false;
      }
    },
    solidCobaltChangeLevel(step) {
      const state = this.runtime;
      const id = state.active;
      const editor = state.editors.get(id);
      const index = state.items.findIndex(item => item.id === id);
      const item = state.items[index];
      if (!editor || editor.readOnly || item?.kind !== 'heading') {
        return;
      }
      const level = item.level + step;
      if (level < 1 || level > previousLevel(state.items, index) + 1) {
        state.host.notify('No further heading level available here.');
        return;
      }
      const offset = editor.getSelection()?.end ?? state.range?.end ?? 0;
      const items = setLevel(state.items, index, level);
      this.actions.solidCobaltStructure(items, id, offset, offset);
    },
    solidCobaltStructure(items, id, offset = 0, beforeOffset) {
      const state = this.runtime;
      if (state.reader || state.mounting || state.busy || state.composing) {
        return;
      }
      items = preserveExplanations(state.items, items);
      state.timeline.append({ document: this.api.snapshot(items),
        caret: { before: state.active, after: id, beforeOffset, afterOffset: offset } });
      state.items = items;
      this.actions.solidCobaltDraw(id, offset);
      this.actions.solidCobaltStore();
    },
    solidCobaltUndoState() {
      const { timeline, panel } = this.runtime;
      this.data.solidCobaltUndoState = {
        disabled: timeline.current().parent ? null : ''
      };
      this.data.solidCobaltRedoState = {
        disabled: timeline.data.redo.length ? null : ''
      };
      if (panel === 'history') {
        this.actions.solidCobaltMap();
      }
    },
    solidCobaltTravel(method, id, trigger) {
      const state = this.runtime;
      if (state.reader || state.mounting || state.busy || state.composing) {
        return;
      }
      const step = state.timeline[method](id);
      if (!step) {
        state.tableFocus = null;
        return;
      }
      if (state.layoutEdit) {
        this.actions.solidCobaltCloseLayout();
      }
      state.repeatEdit = trigger?.closest('[data-solid-cobalt-repeat]');
      const items = this.api.blocksAt(state.timeline);
      const side = method === 'undo' ? 'before' : 'after';
      // A single-block edit knows its block and records just the offsets.
      // Structural edits also identify the blocks on either side.
      // Layout lives on the title, but changing it should leave the
      // writer at the paragraph whose style they were adjusting.
      const layout = method !== 'reopen' && step.part === items[0].id &&
        this.api.sameValue(items[0].value, state.items[0].value);
      const active = state.active === marginId ? state.marginEdit.previous : state.active;
      const target = layout ? active : step.part ?? step.caret?.[side];
      const item = items.find(row => row.id === target) ?? items.at(-1);
      const position = step.part ? step.caret?.[side] : step.caret?.[side + 'Offset'];
      const offset = (layout ? state.range?.end : position) ?? item.value.text.length;
      const sidebar = state.panel === 'history';
      const reopen = method === 'reopen';
      if (reopen) {
        this.actions.solidCobaltReading('draft');
        state.beforeResult = null;
      }
      state.items = items;
      this.actions.solidCobaltDraw(sidebar && !reopen ? null : item.id,
        offset, reopen ? id : null);
      this.actions.solidCobaltStore(method);
      // A reopened step may be the first to need the deferred editor.
      if (items.some(row => this.api.types.has(row.kind) &&
          !state.modules.get(row.kind))) {
        this.actions.solidCobaltPrepare(items).then(() => {
          if (state.items === items && !state.overview && !state.busy &&
              !state.composing && items.some(row => state.modules.get(row.kind) &&
                state.editors.get(row.id)?.readOnly)) {
            this.actions.solidCobaltDraw(state.panel ? null : item.id, offset);
          }
        });
      }
    },
    solidCobaltInput(event) {
      const state = this.runtime;
      if (state.reader || !state.documents || state.mounting || state.busy || state.structuring ||
          (event.type === 'input' && !event.target.matches(
            'textarea.solid-cobalt-source, textarea[data-component-field]'))) {
        return;
      }
      if (event.target.matches('.solid-cobalt-cell-text')) {
        this.actions.solidCobaltWriteMargin(event.detail.fragment);
        return;
      }
      if (event.target.closest('[data-table-id], [data-computed] [data-part]')) {
        return this.actions.solidCobaltGridInput(event);
      }
      const component = event.target.closest('.solid-cobalt-component-inspector');
      const id = component ? state.inspector?.block :
        event.target.closest('[data-block-id]')?.dataset.blockId;
      const item = state.items.find(entry => entry.id === id);
      if (!item) {
        return;
      }
      if (item.kind === 'table') {
        return this.actions.solidCobaltGridInput(event);
      }
      const editor = component ? state.inspector?.sources : state.editors.get(id);
      if (!editor || (component && item.kind !== 'design')) {
        return;
      }
      const value = component ? editor.getValue(event.target) : editor.getValue();
      if (this.api.sameValue(item.value, value)) {
        return;
      }
      const range = state.beforeInput?.id === id ? state.beforeInput.range : null;
      state.beforeInput = null;
      if (isPassage(item.kind)) {
        const trimmed = this.api.trimResults(value);
        if (this.api.retainValues(item.value, value, range) || trimmed) {
          state.structuring = true;
          try {
            state.editors.get(id).setValue(value);
          }
          finally {
            state.structuring = false;
          }
        }
      }
      const soft = state.softBreak?.id === id;
      if (soft) {
        state.softBreak.inserted = true;
      }
      const after = editor.getSelection()?.end;
      const removed = item.value.text.length - value.text.length;
      const deletedResult = isPassage(item.kind) && removed > 0 &&
        item.value.text.slice(after, after + removed).includes(resultMarker);
      const typing = !soft && !deletedResult &&
        (item.value.text !== value.text || item.value.css !== value.css ||
          item.value.data !== value.data);
      if (item.kind === 'calculation' || (isPassage(item.kind) &&
          item.value.annotations.some(a => this.api.binding(a.tag)))) {
        const next = state.items.map(row => row === item ? { ...row, value } : row);
        const caret = { offset: after };
        const peers = this.api.synchronize(next, { ...item, value }, item, caret);
        if (this.api.retainMissing(state.items, next)) {
          state.host.notify('Kept in More → Show all calculations.');
          this.actions.solidCobaltStructure(next, id, caret.offset, range?.start);
          return;
        }
        if (peers.length) {
          item.value = value;
          state.structuring = true;
          try {
            for (const peer of peers) {
              state.items.find(row => row.id === peer.id).value = peer.value;
              state.editors.get(peer.id).setValue(structuredClone(peer.value));
            }
          }
          finally {
            state.structuring = false;
          }
          if (peers.some(peer => peer.id === id)) {
            this.actions.solidCobaltPlace(id, caret.offset);
          }
          state.timeline.append({ document: this.api.snapshot(state.items),
            caret: { before: id, after: id, beforeOffset: range?.start,
              afterOffset: caret.offset } });
          this.actions.solidCobaltRefreshResults({ ifChanged: true });
          this.actions.solidCobaltUndoState();
          this.actions.solidCobaltStore();
          return;
        }
      }
      item.value = value;
      const style = state.items[0].explanationStyle;
      if (item.kind === 'heading' || item.explanationTarget ||
          (style && item.paragraph === style)) {
        this.actions.solidCobaltExplanations(id);
      }
      if (item.kind === 'title') {
        this.actions.solidCobaltHeading();
      }
      const module = state.modules.get(item.kind);
      if (module?.renderDesign) {
        module.renderDesign(this, id);
        if (id === state.active) {
          this.actions.solidCobaltSourceFile(item);
        }
      }
      if (module?.update) {
        const row = this.data.solidCobaltBody.find(entry => entry.id === id);
        module.update(row, value, state.modes.get(id));
      }
      this.actions.solidCobaltRefreshResults({ ifChanged: true });
      const now = performance.now();
      const caret = range ? { before: range.start, after } : undefined;
      state.timeline.record(id, item, typing && now - state.typedAt < 1200, caret);
      if (deletedResult) {
        state.timeline.finish();
      }
      state.typedAt = typing ? now : undefined;
      this.actions.solidCobaltUndoState();
      this.actions.solidCobaltStore();
    },
    async solidCobaltStore(historyMove) {
      if (this.runtime.reader) {
        return;
      }
      const { documents, items, host } = this.runtime;
      if (documents.owner !== host.selectedWebId) {
        return;
      }
      try {
        const previous = documents.parent;
        // Only editor writes can advance a live coding session. A sync,
        // shelf refresh or history reopen still sends the ordinary copy ID.
        const draft = structuredClone(items);
        let notice;
        if (this.runtime.channel && this.runtime.calculations &&
            documents.book && historyMove !== 'reopen') {
          notice = this.api.codeEdit(documents.id, documents.draft, draft)
            .catch(() => undefined);
        }
        const saved = documents.edit(draft, this.runtime.timeline, { historyMove, notice });
        if (previous !== documents.parent) {
          this.actions.solidCobaltProjectLinks(documents.entries());
        }
        this.actions.solidCobaltSchedule();
        this.actions.solidCobaltRefreshComparison();
        await saved;
      }
      catch (error) {
        this.actions.solidCobaltWarn('Draft not saved on device. ' + error.message);
      }
    }
  }
};
