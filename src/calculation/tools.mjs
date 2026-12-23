import { needsPlacements } from '../pages/placement.mjs';
import { pageValues, pageField } from '../pages/counters.mjs';
import { replaceTable } from '../tables/context.mjs';
import { tableValue } from '../tables/data.mjs';
import { tableToolbar } from '../tables/toolbar.mjs';
import { isPassage } from '../blocks/sections.mjs';
import { muzeSolidNotebookRichTextTools as rich } from '../rich-text-tools.mjs';
import { solidDropdown } from '@muze-labs/solid-design';
import { insertValue } from './catalogue.mjs';
import { binding, numeric, valueTag } from './values.mjs';
import { planFor, validName, insertable, inputKinds } from './plan.mjs';
import { sourceCopy } from './records.mjs';
import { codeEdit } from './permissions.mjs';
import { calculationSession } from './session.mjs';
import styles from './tools.css' with { type: 'text' };

const toolbar = rich.api.muzeSolidNotebookToolbars['cobalt.rich-text'];

function valueChoices(data) {
  const model = simply.model({ data, options: { query: '' } });
  // Enter and ArrowDown need the current matches even on the last keystroke.
  model.addEffect(function (input) {
    return simply.effect(() => {
      const query = this.state.options.query;
      return query ? input.current.filter(row =>
        row.name.toLowerCase().includes(query)) : input.current;
    });
  });
  return model;
}

function insertionPoint(state, range) {
  const item = state.items?.find(row => row.id === state.active);
  if (state.controller.hasSelection()) {
    const { start, end } = state.controller.getOrderedSelection();
    if (start.noteIndex !== end.noteIndex || state.rows[start.noteIndex] !== item) {
      return;
    }
    range = { start: start.offset, end: end.offset };
  }
  if (!range || !isPassage(item?.kind)) {
    return;
  }
  const { start, end } = range;
  if (start < 0 || end < start || end > item.value.text.length) {
    return;
  }
  const cutsNumber = item.value.annotations.some(mark => {
    const [left, right] = mark.range;
    return binding(mark.tag) && ((left < start && start < right) ||
      (left < end && end < right));
  });
  if (!cutsNumber) {
    return { item, start, end, text: item.value.text.slice(start, end) };
  }
}

function selectedNumber(state, range) {
  const field = insertionPoint(state, range);
  if (!field || !Number.isFinite(numeric(field.text))) {
    return;
  }
  const { item, start, end, text } = field;
  const overlaps = item.value.annotations.some(mark =>
    binding(mark.tag) && mark.range[0] < end && mark.range[1] > start);
  if (!overlaps) {
    return { item, start, end, text };
  }
}

export const solidCobaltCalculations = {
  components: { solidDropdown },
  styles: { 'solid-cobalt-calculations': styles },
  api: {
    insertable, valueChoices, calculationSession, codeEdit, insertionPoint, insertValue,
    selectedNumber, numeric, valueTag, planFor, validName,
    sourceCopy, richToolState: rich.actions.muzeSolidNotebookRichTextToolState,
    muzeSolidNotebookToolbars: {
      design: { label: 'Component tools', tools: [] },
      table: { ...tableToolbar, tools: [...tableToolbar.tools, ...toolbar.tools] },
      'cobalt.rich-text': {
        ...toolbar, tools: [...toolbar.tools, {
          id: 'NameValue', label: 'Name value', icon: 'hash',
          command: 'solidCobaltNameValue'
        }, {
          id: 'InspectNumber', label: 'Inspect number', icon: 'search',
          command: 'solidCobaltInspectNumber'
        }, {
          id: 'ReaderField', label: 'Make interactive', icon: 'sliders',
          command: 'solidCobaltReaderField'
        }, {
          id: 'InsertValue', label: 'Insert value', icon: 'plus-square',
          command: 'solidCobaltInsertValue'
        }]
      }
    }
  },
  events: {
    solidCobaltChoiceKeys: {
      target() {
        return this.container;
      },
      type: 'keydown', action: 'solidCobaltChoiceKey'
    },
    solidCobaltSourceChanged: {
      subscribe(notify) {
        if (!globalThis.BroadcastChannel) {
          return () => {};
        }
        const channel = new BroadcastChannel('solid-cobalt-changes');
        this.runtime.channel = channel;
        channel.onmessage = notify;
        return () => channel.close();
      },
      action: 'solidCobaltSourceChanged'
    }
  },
  commands: {
    ...rich.commands,
    solidCobaltNameValue() {
      const field = this.api.selectedNumber(this.runtime, this.runtime.range);
      if (field) {
        return this.actions.solidCobaltAskName('Name value', field);
      }
    },
    async solidCobaltInsertValue() {
      const state = this.runtime;
      const margin = state.marginEdit?.text === state.editors.get(state.active)
        ? state.marginEdit : null;
      if (margin) {
        margin.range = margin.text.getSelection() ?? margin.range;
      }
      const field = margin ? null : this.api.insertionPoint(state, state.range);
      if (!margin && !field) {
        state.host.notify('Place the cursor in text, outside a named number.');
        return;
      }
      const entries = margin ? [] : this.api.insertable(state.items, { tables: true });
      const choices = entries.map(({ id, kind, value }) => ({
        id, name: value.name, description: kind === 'number'
          ? 'Number · ' + (value.text || 'Empty')
          : kind === 'text' ? 'Text · ' + (value.text || '""')
          : kind === 'boolean' ? 'True/false · ' + value.text
          : kind === 'table' ? 'Table · ' + value.rows.length +
            (value.rows.length === 1 ? ' row' : ' rows')
          : kind === 'import' ? 'Linked value' : 'Calculation result'
      }));
      if (margin || this.data.solidCobaltPaper['data-pages'] === '') {
        choices.push(...pageValues);
      }
      if (margin) {
        choices.push({ id: 'section', name: 'Current section',
          description: 'Heading at this edge of the page', token: '{section}' });
        for (const rule of planFor(state.items).rules) {
          if (rule.isFunction && validName(rule.name)) {
            choices.push({ id: rule.id, name: rule.name,
              description: 'Function · ' + rule.name + '(here)',
              token: '{=' + rule.name + '}' });
          }
        }
      }
      state.insertion?.model.destroy();
      state.insertion = { field, margin, items: state.items, original: field?.item.value,
        model: this.api.valueChoices(choices) };
      this.actions.solidCobaltFilterChoices('');
      const dialog = this.container.querySelector('.solid-cobalt-insert-value');
      dialog.querySelector('form').reset();
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(dialog);
    },
    async solidCobaltChooseValue(element, id) {
      const state = this.runtime;
      const { items, field, margin, original, model } = state.insertion;
      const dialog = element.closest('dialog');
      const name = dialog.querySelector('input').value.trim();
      const choices = model.view.current;
      if (!element.matches('button')) {
        const exact = choices.find(row => row.name === name);
        id = exact?.id ?? (name && choices.length === 1 ? choices[0].id : null);
      }
      const page = margin ? choices.find(row => row.id === id) : pageField(id);
      const entry = page ?? this.api.insertable(items, { tables: true })
        .find(row => row.id === id);
      if (!entry || !choices.some(row => row.id === id)) {
        this.data.solidCobaltInsertError = choices.length > 1
          ? 'Choose a match or keep typing.' : 'Choose a name from this notebook.';
        return;
      }
      if (entry.kind === 'number' && !entry.value.text) {
        this.data.solidCobaltInsertError = 'Fill in the original number first.';
        return;
      }
      await this.actions.solidCloseDialog(dialog);
      if (state.items !== items || field?.item.value !== original || state.busy ||
          state.documents?.owner !== state.host.selectedWebId) {
        return;
      }
      if (margin) {
        if (state.marginEdit === margin && page) {
          this.actions.solidCobaltInsertCounter(page.token);
        }
        return;
      }
      if (entry.kind === 'table') {
        return this.actions.solidCobaltInsert('table', '', false, { field, entry });
      }
      const result = this.api.insertValue(items, field, entry, this.api.fragmentEdit);
      if (result.retained) {
        state.host.notify('Kept in More → Show all calculations.');
      }
      this.actions.solidCobaltStructure(result.next, field.item.id, result.offset);
    },
    solidCobaltFunction() {
      return this.actions.solidCobaltAskName('Name function', { createFunction: true });
    },
    solidCobaltCalculation() {
      return this.actions.solidCobaltAskName('Name calculation');
    },
    solidCobaltRename(element, id) {
      const item = this.runtime.items.find(row => row.id === id);
      if (item.kind === 'design') {
        return this.actions.solidCobaltAskName(item.templateName ? 'Rename HTML template' :
          'Name HTML template', { design: true, item });
      }
      const title = item.value.isFunction ? 'Rename function' : 'Rename calculation';
      return this.actions.solidCobaltAskName(title, {
        id, definition: item.definition ?? id, value: item.value
      });
    },
    async solidCobaltConfirmName(form) {
      const state = this.runtime;
      const { field, items } = state.naming;
      const name = form.elements.variable.value.trim();
      if (field?.design) {
        await this.actions.solidCloseDialog(form.closest('dialog'));
        if (state.reader || state.busy || state.items !== items) {
          return;
        }
        if (name === (field.item.templateName ?? '')) {
          return;
        }
        const updated = { ...field.item };
        if (name) {
          updated.templateName = name;
        }
        else {
          delete updated.templateName;
        }
        const next = items.map(item => item === field.item ? updated : item);
        return this.actions.solidCobaltStructure(next, updated.id);
      }
      const plan = this.api.planFor(items);
      if (!this.api.validName(name) ||
          [...plan.inputs, ...plan.rules, ...plan.members].some(item =>
            (item.name === name && (!field?.definition || (item.id ?? item.identity) !== field.definition)) ||
            item.alias === name)) {
        this.data.solidCobaltNameError =
          'Choose an unused name. Start with a letter or underscore.';
        form.elements.variable.focus();
        return;
      }
      let initial;
      if (field?.createValue) {
        const kind = form.elements.valueType.value;
        if (!inputKinds.includes(kind)) {
          return;
        }
        let text = form.elements[kind].value;
        if (kind === 'number') {
          text = text.trim();
          if (!Number.isFinite(this.api.numeric(text))) {
            this.data.solidCobaltNameError = 'Enter a number, for example 12.5 or 12,5.';
            form.elements.number.focus();
            return;
          }
        }
        initial = { kind, value: { name, text } };
      }
      await this.actions.solidCloseDialog(form.closest('dialog'));
      if (items !== state.items || state.busy) {
        return;
      }
      if (initial) {
        return this.actions.solidCobaltCreateValue(initial);
      }
      if (field?.table) {
        const { table } = field;
        if (table.value.name !== name) {
          const { columns, rows, caption } = table.value;
          const value = tableValue(name, columns, rows, false, caption);
          replaceTable(this, table, value);
        }
        return;
      }
      if (field?.inline) {
        const point = field.inline;
        if (point.item.value !== field.original || state.mounting || state.composing ||
            state.documents?.owner !== state.host.selectedWebId) {
          return;
        }
        const entry = this.api.block('calculation');
        entry.value.name = name;
        const { next, offset } = this.api.insertValue(items, point, entry, this.api.fragmentEdit);
        next[0] = { ...next[0], retained: [...(next[0].retained ?? []), entry] };
        this.actions.solidCobaltStructure(next, point.item.id, offset, point.start);
        await this.binding.whenIdle();
        if (state.items === next) {
          return this.actions.solidCobaltExplore(entry.id, null, { id: point.item.id, offset });
        }
        return;
      }
      if (!field || field.createFunction) {
        return this.actions.solidCobaltInsert('calculation', name, field?.createFunction);
      }
      if (field.id) {
        return this.actions.solidCobaltChangeRule(field.id, { name });
      }
      const { item, start, end, text } = field;
      if (item.value.text.slice(start, end) !== text) {
        state.host.notify('Select the number again.');
        return;
      }
      const next = structuredClone(items);
      const value = next.find(row => row.id === item.id).value;
      const tag = this.api.valueTag(crypto.randomUUID(), name);
      value.annotations.push({ range: [start, end], tag, order: value.annotations.length });
      this.actions.solidCobaltStructure(next, item.id, end);
    },
    solidCobaltToggleCalculation(element, id) {
      const modes = this.runtime.modes;
      modes.set(id, modes.get(id) === 'edit' ? 'collapsed' : 'edit');
      this.actions.solidCobaltDisclosure();
    },
    async solidCobaltToggleRun(element) {
      const { calculations, items, modes, inspector } = this.runtime;
      if (calculations?.running()) {
        return calculations.toggle();
      }
      if (this.api.planFor(items).members.some(item => item.kind === 'import')) {
        return this.commands.call('solidCobaltLinked', element);
      }
      const hidden = items[0].retained?.some(item => item.kind === 'calculation') ||
        items.some(item => item.kind === 'calculation' && modes.get(item.id) !== 'edit');
      const reviewed = inspector?.review && element.closest('.solid-cobalt-inspector-bar');
      if (hidden && !reviewed) {
        return this.actions.solidCobaltCatalogue({ review: true });
      }
      const returning = inspector?.review && inspector.returning;
      const enabled = calculations?.toggle();
      if (returning) {
        this.actions.solidCobaltReturnFromReview();
      }
      else if (inspector?.review) {
        this.actions.solidCobaltCatalogue();
      }
      return enabled;
    },
    async solidCobaltLinkValue(element, id) {
      const state = this.runtime;
      const docs = state.documents;
      const dialog = this.container.querySelector(id
        ? '.solid-cobalt-link-value' : '.solid-cobalt-provider');
      this.data.solidCobaltImportError = '';
      dialog.querySelector('form').reset();
      state.linking = { id, items: state.items };
      this.data.solidCobaltLinkError = '';
      const shelf = docs.localShelf();
      state.host.notify('Checking local notebooks…', { progress: true });
      try {
        await shelf.refreshIndex();
      }
      catch {
        state.host.notify('Cannot read the local notebook list.');
        return;
      }
      finally {
        state.host.clearProgress();
      }
      if (state.documents !== docs || state.linking?.items !== state.items) {
        return;
      }
      state.linking.shelf = shelf;
      const entries = shelf.entries().filter(entry =>
        entry.notebook && entry.notebook !== docs.book?.id);
      if (!entries.length) {
        state.linking = null;
        return this.actions.solidOpenDialog(
          this.container.querySelector('.solid-cobalt-no-sources'));
      }
      this.data.solidCobaltSources = entries.map(entry => ({
        choice: { value: entry.id },
        label: entry.title + ' · ' + (entry.url || entry.shortId)
      }));
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(dialog);
    },
    async solidCobaltConfirmLink(form) {
      const state = this.runtime;
      const { id, items, shelf } = state.linking;
      const fields = form.elements;
      const name = fields.variable.value.trim();
      const alias = fields.alias.value.trim();
      if (!this.api.validName(name) || (alias && !this.api.validName(alias))) {
        this.data.solidCobaltLinkError = 'Check the value name and alias.';
        return;
      }
      state.host.notify('Checking the local copy…', { progress: true });
      try {
        const { book, url } = await shelf.read(fields.copy.value);
        if (!book || (fields.pin.checked && book.working)) {
          throw new Error('Open the other notebook and choose History → Keep → Keep revision.');
        }
        const link = { name, alias, target: book.id,
          at: fields.pin.checked ? book.current.id : '', location: url || '' };
        this.api.sourceCopy(shelf.entries(), link);
        await this.actions.solidCloseDialog(form.closest('dialog'));
        if (state.items === items) {
          this.actions.solidCobaltChangeRule(id, { link });
        }
      }
      catch (error) {
        this.data.solidCobaltLinkError = error.message;
      }
      finally {
        state.host.clearProgress();
      }
    },
    solidCobaltUnlinkValue(element, id) {
      this.actions.solidCobaltChangeRule(id, { link: null });
    },
    solidCobaltDeny(element, id) {
      const item = this.runtime.items.find(row => row.id === id);
      return this.runtime.calculations.decide(item.definition ?? id, null);
    },
    async solidCobaltAllow(element, id) {
      const { items, documents, calculations, host } = this.runtime;
      const item = items.find(row => row.id === id);
      const key = item.definition ?? id;
      if (calculations.granted(key)) {
        return calculations.decide(key, null);
      }
      const { name, link, text } = item.value;
      try {
        host.notify('Checking the requested source…', { progress: true });
        const entries = await documents.localShelf().refreshIndex()
          .finally(() => host.clearProgress());
        if (this.runtime.calculations !== calculations || items !== this.runtime.items) {
          return;
        }
        const copy = this.api.sourceCopy(entries, link);
        const accepted = await this.actions.solidConfirm({
          title: 'Allow this read?',
          message: name + ' requests ' + link.name + ' from ' + copy.title +
            ' · ' + copy.shortId + ' · ' + (link.location || link.target) +
            ' · ' + (link.at || 'Live draft'),
          detail: 'Other calculations can read the result. Access ends when you stop, ' +
            'change code or leave this notebook.\n' + text,
          confirmLabel: 'Allow read', cancelLabel: 'Deny', focus: 'cancel'
        });
        if (this.runtime.calculations === calculations && items === this.runtime.items &&
            items.find(row => row.id === id)?.value.text === text) {
          return calculations.decide(key, accepted ? copy.id : null);
        }
      }
      catch (error) {
        host.notify(error.message);
      }
    }
  },
  actions: {
    solidCobaltFilterChoices(text) {
      const { model } = this.runtime.insertion;
      const query = text.trim().toLowerCase();
      model.state.options.query = query;
      const rows = model.view.current;
      this.data.solidCobaltInsertChoices = rows;
      this.data.solidCobaltInsertError = '';
      let message = rows.length === 1 ? '1 value' : rows.length + ' values';
      if (!model.state.data.length) {
        message = 'Add a value in Inspector or create a calculation first.';
      }
      else if (!rows.length) {
        message = 'No matches. Clear the name to see all values.';
      }
      else if (query && rows.length === 1) {
        message = 'Press Enter to insert ' + rows[0].name + '.';
      }
      this.data.solidCobaltInsertHelp = message;
    },
    async solidCobaltChoiceKey(event) {
      const field = event.target;
      const dialog = field.closest?.('.solid-cobalt-insert-value');
      if (!dialog || event.isComposing || event.altKey || event.ctrlKey ||
          event.metaKey || event.shiftKey ||
          !['ArrowDown', 'ArrowUp'].includes(event.key) ||
          !field.matches('input, .solid-cobalt-insert-choice')) {
        return;
      }
      event.preventDefault();
      await this.binding.whenIdle();
      const fields = [...dialog.querySelectorAll('input, .solid-cobalt-insert-choice')];
      const index = fields.indexOf(field);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (index >= 0 && dialog.open) {
        fields[(index + step + fields.length) % fields.length].focus();
      }
    },
    muzeSolidNotebookRichTextToolState(tool, editor, range) {
      if (this.runtime.marginEdit?.text === editor && tool.id === 'EditLink') {
        return { disabled: range?.end > range?.start ? null : '' };
      }
      if (tool.id === 'InspectNumber' || tool.id === 'ReaderField') {
        return { disabled: this.api.numberAt(this.runtime, range) ? null : '' };
      }
      if (tool.id === 'InsertValue') {
        const margin = this.runtime.marginEdit?.text === editor;
        const allowed = margin || this.api.insertionPoint(this.runtime, range);
        return { disabled: allowed ? null : '' };
      }
      if (tool.id === 'NameValue') {
        return { disabled: this.api.selectedNumber(this.runtime, range) ? null : '' };
      }
      return this.api.richToolState.call(this, tool, editor, range);
    },
    async solidCobaltDisclosure() {
      const { items, modes, editors } = this.runtime;
      const opening = [];
      for (const [index, item] of items.entries()) {
        if (item.kind !== 'calculation') {
          continue;
        }
        const row = this.data.solidCobaltBody[index - 1];
        if (!modes.has(item.id)) {
          modes.set(item.id, 'edit');
        }
        const open = modes.get(item.id) === 'edit';
        const editor = editors.get(item.id);
        if (open && editor?.disclosure?.getAttribute('aria-expanded') === 'false') {
          opening.push(editor);
        }
        const name = item.value.name;
        const kind = item.value.isFunction ? 'function' : 'calculation';
        const label = (open ? 'Collapse ' : 'Show ') + kind + ' ' + name;
        const id = 'solid-cobalt-options-' + item.id.slice(9);
        const more = 'More options for ' + (name || kind);
        row.optionsButton = { popovertarget: id, 'aria-label': more, title: more };
        row.optionsMenu = { id, 'aria-label': more };
        row.disclosure = {
          'aria-expanded': String(open), 'aria-label': label, title: label
        };
      }
      this.actions.solidCobaltColour();
      if (opening.length) {
        // The panes are hidden until SimplyFlow applies aria-expanded.
        await this.binding.whenIdle();
        for (const editor of opening) {
          editor.fit();
        }
      }
    },
    solidCobaltAskName(title, field) {
      const dialog = this.container.querySelector('.solid-cobalt-name');
      const form = dialog.querySelector('form');
      form.reset();
      if (field?.value) {
        form.elements.variable.value = field.value.name;
      }
      if (field?.design) {
        form.elements.variable.value = field.item?.templateName ?? '';
      }
      this.data.solidCobaltNameInput = { required: field?.design ? null : '' };
      this.runtime.naming = { field, items: this.runtime.items };
      this.data.solidCobaltNameError = '';
      this.data.solidCobaltNameTitle = title;
      this.data.solidCobaltInitialValue = { hidden: field?.createValue ? null : '' };
      if (field?.createValue) {
        this.actions.solidCobaltInitialType(form.elements.valueType.value);
      }
      this.data.solidCobaltNameSubmit = field?.createValue ? 'Add value' : 'Use name';
      if (field?.design) {
        this.data.solidCobaltNameSubmit = field.item ? 'Save' : 'Add';
        this.data.solidCobaltNameHint =
          'Optional. Give this component a name to make its HTML reusable.';
      }
      else {
        const example = field?.createFunction || field?.value?.isFunction
          ? 'For example, name it cost and call it with $.cost(2).'
          : 'For example, read hours with $.hours.';
        this.data.solidCobaltNameHint = 'Use letters A–Z, digits and underscores. ' + example;
      }
      this.data.solidCobaltNumber = field?.text
        ? 'Selected number · ' + this.api.numeric(field.text) : '';
      return this.actions.solidOpenDialog(dialog);
    },
    solidCobaltChangeRule(id, changes) {
      const items = structuredClone(this.runtime.items);
      const rule = items.find(item => item.id === id && item.kind === 'calculation');
      if (rule) {
        Object.assign(rule.value, changes);
        this.api.synchronize(items, rule);
        this.actions.solidCobaltStructure(items, id, rule.value.text.length);
      }
    },
    solidCobaltSourceChanged(event) {
      if (event.data?.type === 'kept') {
        const layout = this.runtime.layoutEdit;
        if (layout?.link && (!layout.copy || event.data.copy === layout.copy)) {
          return this.actions.solidCobaltCheckTemplate();
        }
        return;
      }
      if (event.data?.type === 'review') {
        return this.actions.solidCobaltReceiveChanges(event.data);
      }
      this.runtime.calculations?.changed(event.data);
    },
    solidCobaltStopCalculations() {
      this.actions.solidCobaltClearInspector();
      this.runtime.calculations?.close();
      this.runtime.calculations = null;
      this.runtime.naming = null;
      this.runtime.linking = null;
      this.runtime.importing = null;
      this.runtime.insertion?.model.destroy();
      this.runtime.insertion = null;
      this.runtime.beforeResult = null;
      this.data.solidCobaltInsertChoices = [];
      this.data.solidCobaltHasRules = { hidden: '' };
      this.data.solidCobaltInline = {};
      this.data.solidCobaltValues = [];
      this.data.solidCobaltProviders = [];
      this.data.solidCobaltSources = [];
      this.data.solidCobaltMembers = [];
      this.runtime.importing = null;
    },
    solidCobaltRefreshResults(options) {
      if (options?.ifChanged) {
        this.actions.solidCobaltRefreshInputs();
      }
      const state = this.runtime;
      const plan = this.api.planFor(state.items);
      if (!state.calculations && (plan.rules.length || plan.members.length ||
          plan.inputs.length || state.items[0].actions?.length ||
          state.items.some(item => item.kind === 'command') || needsPlacements(state.items))) {
        state.calculations = this.api.calculationSession(this);
      }
      if (state.calculations) {
        state.calculations.refresh(options);
      }
      else {
        this.actions.solidCobaltLabels();
      }
      this.actions.solidCobaltColour();
      this.actions.solidCobaltInspectRefresh();
    }
  }
};
