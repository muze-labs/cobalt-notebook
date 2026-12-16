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
    'solid-cobalt-writing': styles,
    'solid-cobalt-markdown': markdownStyles
  },
  components: { solidDialog },
  api: {
    NotebookController, validateFragment, types, unavailableEditor,
    workingHistory, blocksAt, snapshot, sameValue,
    textView, readOnlyView,
    block, asBlocks, plainText,
    richFormat: muzeSolidNotebook.actions.muzeSolidNotebookFormat,
    richEvent: muzeSolidNotebookInteractions.actions.muzeSolidNotebookInteraction
  },
  events: {
    muzeSolidNotebookLinkClose: muzeSolidNotebook.events.muzeSolidNotebookLinkClose,
    muzeSolidNotebookSelection: muzeSolidNotebook.events.muzeSolidNotebookSelection,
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
    muzeSolidNotebookEditLink: muzeSolidNotebook.commands.muzeSolidNotebookEditLink,
    muzeSolidNotebookLink: muzeSolidNotebook.commands.muzeSolidNotebookLink,
    solidCobaltText() {
      return this.actions.solidCobaltInsert('prose');
    },
    solidCobaltMarkdown() {
      return this.actions.solidCobaltInsert('markdown');
    },
    solidCobaltRemove(element, id) {
      const items = this.runtime.items.slice();
      const index = items.findIndex(item => item.id === id);
      if (index > 0 && items[index].kind === 'markdown' &&
          !this.runtime.editors.get(id)?.readOnly) {
        items.splice(index, 1);
        this.actions.solidCobaltStructure(items, items[index - 1].id);
      }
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
    solidCobaltUndo() {
      this.actions.solidCobaltTravel('undo');
    },
    solidCobaltRedo() {
      this.actions.solidCobaltTravel('redo');
    },
    solidCobaltReopen(element, id) {
      if (id.startsWith('urn:')) {
        return this.commands.call('solidCobaltCompare', element, id);
      }
      this.actions.solidCobaltTravel('reopen', Number(id));
    }
  },
  actions: {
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
    muzeSolidNotebookClipboard:
      muzeSolidNotebookInteractions.actions.muzeSolidNotebookClipboard,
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
    muzeSolidNotebookSelection: muzeSolidNotebook.actions.muzeSolidNotebookSelection,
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
        if (command.startsWith('block:')) {
          return this.commands.call('muzeSolidNotebookBlockCommand',
            null, command.slice(6));
        }
      };
      this.actions.muzeSolidNotebookInitializeTools();
    },
    solidCobaltClear() {
      const state = this.runtime;
      state.controller.clearSelection();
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
      const state = this.runtime;
      state.editColours = new Map();
      state.items = structuredClone(this.api.asBlocks(state.documents.draft));
      state.modes = new Map();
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
      this.data.solidCobaltReadTitle = rich ? '' : items[0].value.text;
      this.data.solidCobaltBody = items.slice(1).map(({ id, kind, value }) => {
        const editor = state.modules.get(kind);
        const display = editor ? kind : 'unavailable';
        const message = kind === 'unavailable'
          ? 'This block type is not installed. Its data is preserved.'
          : 'Editor unavailable. Reconnect and reload to edit this block.';
        return {
          id, attributes: { 'data-block-id': id, 'data-kind': display },
          fallback: editor ? '' : value.text,
          message: editor ? '' : message,
          ...editor?.project?.(value, state.modes.get(id))
        };
      });
      this.actions.solidCobaltHeading();
      state.nextFocus = { id: focus, offset, historyStep };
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
      const rows = [...this.container.querySelectorAll('[data-block-id]')];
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
        const editor = module ? module.mount(row, item, state)
          : this.api.unavailableEditor(row);
        state.editors.set(item.id, editor);
      }
      state.mounting = false;
      const fresh = !state.documents.book && !this.api.plainText(items).trim();
      const first = fresh ? items[0] : items[1] ?? items[0];
      const target = focus ?? first.id;
      this.actions.solidCobaltActive(target);
      if (historyStep && state.panel === 'history') {
        // Keep keyboard focus on the chosen step after updating the map.
        state.editors.get(target).element.scrollIntoView({ block: 'nearest' });
        this.actions.solidCobaltFocusStep(historyStep);
      }
      else if (focus || state.focusWriting) {
        state.focusWriting = false;
        this.actions.solidCobaltPlace(target, offset);
      }
    },
    solidCobaltPlace(id, offset) {
      const state = this.runtime;
      const editor = state.editors.get(id);
      if (!editor || editor.element.closest('[inert]')) {
        state.pendingCaret = { id, offset };
        return;
      }
      state.pendingCaret = null;
      if (editor.readOnly) {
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
    solidCobaltActive(id) {
      const state = this.runtime;
      state.active = id;
      const current = this.data.solidCobaltBody;
      const selected = id === state.items[0].id ? current[0]?.id : id;
      for (const row of current) {
        row.attributes['data-active'] = row.id === selected ? 'true' : null;
      }
      if (!state.rows.some(row => row.id === id)) {
        state.controller.clearSelection();
        const index = state.items.findIndex(item => item.id === id);
        let start = index;
        let end = state.items[index].kind === 'title' ? index + 1 : index;
        // The header has its own rich editor. Joining the first paragraph
        // into it could expose body text in the collection title.
        const isRich = item => item.kind === 'prose' &&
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
    solidCobaltGesture(event) {
      const state = this.runtime;
      if (event.type === 'keyup') {
        if (event.key === 'Enter') {
          state.softBreak = null;
        }
        return;
      }
      if (state.mounting || state.busy || !state.documents) {
        return;
      }
      const element = event.target;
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
      if (event.type === 'compositionstart') {
        state.composing = id;
      }
      if (event.type === 'compositionend') {
        state.composing = null;
      }
      if (['focusin', 'mousedown', 'touchstart'].includes(event.type)) {
        state.softBreak = null;
        this.actions.solidCobaltActive(id);
        state.timeline.finish();
      }
      if (event.type === 'mousedown' || event.type === 'beforeinput') {
        state.desiredX = undefined;
      }
      const editing = element === editor.element;
      const reading = element.matches?.('.solid-cobalt-rendered');
      if ((editing || reading) &&
          (event.type === 'beforeinput' || event.type === 'keydown') &&
          !event.isComposing && !editor.isComposing()) {
        // Cobalt inserts a newline on Shift+Enter. A paragraph input
        // during that keypress must not also split the notebook block.
        if (editing && element.isContentEditable) {
          if (event.type === 'keydown') {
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
        if (editor.readOnly) {
          return this.api.readOnlyView(editor.element);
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
        const target = state.items[index + (backwards ? -1 : 1)];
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
    async solidCobaltInsert(kind) {
      const state = this.runtime;
      if (state.busy || state.mounting || state.inserting || state.composing) {
        return;
      }
      const current = state.items;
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
      const inserted = this.api.block(kind);
      items.splice(index + 1, 0, inserted);
      this.actions.solidCobaltStructure(items, inserted.id);
    },
    muzeSolidNotebookEdit(work) {
      const state = this.runtime;
      if (state.busy || state.composing || state.mounting) {
        return;
      }
      state.structuring = true;
      try {
        const rows = state.rows;
        const result = work();
        if (!result) {
          return false;
        }
        const updated = rows.map(row => ({ ...row,
          value: this.api.validateFragment(state.editors.get(row.id).getValue())
        }));
        const change = result.replacement;
        if (change) {
          const start = change.noteIndex;
          const count = change.removeNoteIndex - start + 1;
          const fragments = change.fragments ?? [change.fragment];
          const original = rows[start];
          const replacements = fragments.map(fragment => ({
            ...this.api.block('prose'),
            value: this.api.validateFragment(fragment.data)
          }));
          // A title remains the title. Inserting a blank paragraph at
          // either edge leaves the old ID with the existing prose.
          if (original.kind === 'title') {
            replacements[0].kind = 'title';
            replacements[0].id = original.id;
          }
          else if (count === 1) {
            if (fragments.length === 1 || !replacements.at(-1).value.text) {
              replacements[0].id = original.id;
            }
            else if (!replacements[0].value.text) {
              replacements.at(-1).id = original.id;
            }
          }
          updated.splice(start, count, ...replacements);
        }
        const items = state.items.slice();
        items.splice(items.indexOf(rows[0]), rows.length, ...updated);
        const focus = updated[result.focus.noteIndex];
        this.actions.solidCobaltStructure(items, focus.id, result.focus.offset);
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
    solidCobaltStructure(items, id, offset = 0) {
      const state = this.runtime;
      if (state.mounting || state.busy || state.composing) {
        return;
      }
      state.timeline.append({ document: this.api.snapshot(items),
        caret: { before: state.active, after: id } });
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
    solidCobaltTravel(method, id) {
      const state = this.runtime;
      if (state.mounting || state.busy || state.composing) {
        return;
      }
      const step = state.timeline[method](id);
      if (!step) {
        return;
      }
      const items = this.api.blocksAt(state.timeline);
      const target = step.part ?? step.caret?.[method === 'undo' ? 'before' : 'after'];
      const item = items.find(row => row.id === target) ?? items.at(-1);
      const sidebar = state.panel === 'history';
      const reopen = method === 'reopen';
      if (reopen) {
        this.actions.solidCobaltReading('draft');
      }
      state.items = items;
      this.actions.solidCobaltDraw(sidebar && !reopen ? null : item.id,
        item.value.text.length, reopen ? id : null);
      this.actions.solidCobaltStore(method);
      // A reopened step may be the first to need the deferred editor.
      if (items.some(row => this.api.types.has(row.kind) &&
          !state.modules.get(row.kind))) {
        this.actions.solidCobaltPrepare(items).then(() => {
          if (state.items === items && !state.overview && !state.busy &&
              !state.composing && items.some(row => state.modules.get(row.kind) &&
                state.editors.get(row.id)?.readOnly)) {
            this.actions.solidCobaltDraw(state.panel ? null : item.id);
          }
        });
      }
    },
    solidCobaltInput(event) {
      const state = this.runtime;
      if (!state.documents || state.mounting || state.busy || state.structuring ||
          (event.type === 'input' && !event.target.matches('textarea'))) {
        return;
      }
      const id = event.target.closest('[data-block-id]')?.dataset.blockId;
      const item = state.items.find(entry => entry.id === id);
      if (!item) {
        return;
      }
      const value = state.editors.get(id).getValue();
      if (this.api.sameValue(item.value, value)) {
        return;
      }
      const soft = state.softBreak?.id === id;
      if (soft) {
        state.softBreak.inserted = true;
      }
      const typing = !soft && item.value.text !== value.text;
      item.value = value;
      if (item.kind === 'title') {
        this.actions.solidCobaltHeading();
      }
      const module = state.modules.get(item.kind);
      if (module?.update) {
        const row = this.data.solidCobaltBody.find(entry => entry.id === id);
        module.update(row, value, state.modes.get(id));
      }
      const now = performance.now();
      state.timeline.record(id, item, typing && now - state.typedAt < 1200);
      state.typedAt = typing ? now : undefined;
      this.actions.solidCobaltUndoState();
      this.actions.solidCobaltStore();
    },
    async solidCobaltStore(historyMove) {
      const { documents, items, host } = this.runtime;
      if (documents.owner !== host.selectedWebId) {
        return;
      }
      try {
        const previous = documents.parent;
        const saved = documents.edit(structuredClone(items),
          this.runtime.timeline, { historyMove });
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
