import { pageSources, editPageSource } from '../pages/page-sources.mjs';
import { exampleSource } from '../notebook/linked-views.mjs';
import { localSource } from './records.mjs';
import { isPassage } from '../blocks/sections.mjs';
import { definitions, readers, forget, restore, synchronize, retainMissing, referenceCount } from './catalogue.mjs';
import { inputKinds, linkLabel } from './plan.mjs';
import { binding } from './values.mjs';
import { providers } from './permissions.mjs';

function tabsFor(state) {
  const title = state.items[0];
  return title?.sourceFiles || title?.stylesheet ? ['Sources', ...tabs] : tabs;
}

const tabs = ['Values', 'Computed', 'Functions', 'Notebooks'];

function catalogueModel() {
  const list = simply.model({ data: [], options: { tab: 'Computed' } });
  list.addEffect(function (input) {
    return simply.effect(() => {
      const tab = this.state.options.tab;
      // Approval review must include all types, even hidden definitions.
      return tab === 'Review' ? input.current : input.current.filter(row => row.tab === tab);
    });
  });
  return list;
}

function definitionRows(items, calculations, review) {
  const hidden = new Set(items[0].retained?.map(entry => entry.id));
  const entries = definitions(items);
  const imports = entries.filter(row => row.kind === 'import')
    .map(({ id, kind, value }) => ({ id, kind, ...value }));
  const notebooks = [];
  const byOrigin = new Map();
  for (const group of providers(imports)) {
    const aliases = new Set(group.map(link => '$.' + link.alias));
    const notebook = { name: [...aliases].join(', '), members: [] };
    notebooks.push(notebook);
    for (const link of group) {
      byOrigin.set(link.id, notebook);
    }
  }
  const local = [];
  for (const { id, kind, value } of entries) {
    const linked = kind === 'import' || kind === 'reference';
    const fn = value.isFunction || kind === 'reference' || value.role === 'function';
    const role = value.role ?? kind;
    const input = kind === 'table' || inputKinds.includes(role);
    const type = value.isCommand ? 'Command' : kind === 'table' ? 'Table' : fn ? 'Function' : role === 'text' ? 'Text'
      : role === 'boolean' ? 'True/false' : input ? 'Number' : 'Calculation';
    const figure = calculations?.figures.get(id);
    const result = kind === 'table' ? value.rows.length + ' rows'
      : inputKinds.includes(kind) ? value.text : figure?.value;
    const outcome = fn ? '' : calculations?.outcomes.get(id) ?? '';
    const notes = [];
    if (linked || review || input) {
      notes.push(type);
    }
    if (!linked && !input && !hidden.has(id)) {
      notes.push('Code on page');
    }
    if (kind === 'table' && hidden.has(id)) {
      notes.push('Hidden');
    }
    if (figure?.recorded) {
      notes.push('Recorded');
    }
    const preview = review && kind === 'calculation';
    const notebook = byOrigin.get(kind === 'reference' ? value.origin : id);
    const rows = notebook ? notebook.members : local;
    rows.push({
      id, name: value.name, tab: input ? 'Values' : fn ? 'Functions' : 'Computed',
      description: notes.join(' · '),
      outcome: result === undefined ? outcome : '= ' + (result === '' ? '""' : result),
      review: { hidden: preview ? null : '' },
      code: preview ? value.text || '(empty)' : '',
      request: preview ? linkLabel(value.link) : ''
    });
  }
  return { local, notebooks };
}

function occurrence(items, id) {
  for (const item of items) {
    if (['table', 'calculation'].includes(item.kind) && (item.definition ?? item.id) === id) {
      return { id: item.id, offset: 0 };
    }
    if (isPassage(item.kind)) {
      const mark = item.value.annotations.find(a => binding(a.tag)?.id === id.slice(9));
      if (mark) {
        return { id: item.id, offset: mark.range[0] };
      }
    }
  }
}

export const solidCobaltValueList = {
  api: {
    definitions, readers, forget, restore, synchronize, retainMissing, referenceCount,
    definitionRows, occurrence, catalogueModel
  },
  transformers: {
    solidCobaltSourceText(context, next) {
      const result = next(context);
      const { element, value } = context;
      if (value && element.value !== value.text) {
        element.value = value.text;
      }
      return result;
    }
  },
  events: {
    solidCobaltSourceInput: {
      target() {
        return this.container;
      },
      type: 'input', action: 'solidCobaltSourceInput'
    },
    solidCobaltPivotKeys: {
      target() {
        return this.container;
      },
      type: 'keydown', action: 'solidCobaltPivotKey'
    }
  },
  commands: {
    solidCobaltChoosePivot(element, tab) {
      this.actions.solidCobaltPivot(tab);
    },
    solidCobaltListValues() {
      return this.actions.solidCobaltCatalogue();
    },
    solidCobaltRepeat(element, id) {
      return this.actions.solidCobaltShowEntry(element, id, true);
    },
    solidCobaltShowDefinition(element, id) {
      return this.actions.solidCobaltShowEntry(element, id, false);
    },
    solidCobaltForget(element, id) {
      return this.actions.solidCobaltRemoveEntry(element, id);
    }
  },
  actions: {
    solidCobaltSourceInput(event) {
      const field = event.target;
      const state = this.runtime;
      const view = state.inspector;
      if (!field.matches?.('textarea[data-source-file]') || state.reader ||
          state.busy || state.mounting || view?.list?.state.options.tab !== 'Sources') {
        return;
      }
      const title = state.items[0];
      const row = this.data.solidCobaltFiles[Number(field.dataset.sourceFile)];
      const text = field.value;
      if (!row || field.readOnly || row.field.text === text ||
          (row.sheet !== undefined && title.templateTarget)) {
        return;
      }
      // Validation updates the same binding as the textarea. Publish
      // the edit first so changes to aria-invalid cannot restore old text.
      row.field.text = text;
      if (row.sheet !== undefined) {
        editPageSource(this, row, text);
      }
      else {
        const name = row.name;
        const sourceFiles = title.sourceFiles.map(file => file.name === name
          ? { name, text } : file);
        this.actions.solidCobaltRecordLayout({ ...title, sourceFiles }, view.editing === name);
        view.editing = name;
      }
      if (state.fileEditors && field.classList.contains('solid-cobalt-source')) {
        row.mirror = text;
        this.binding.whenIdle().then(() => state.fileEditors?.paint());
      }
    },
    solidCobaltPivotKey(event) {
      const button = event.target;
      if (!button.matches?.(':is(.solid-cobalt-inspector, .solid-cobalt-setup) [role=tab]') ||
          event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const buttons = [...button.parentElement.querySelectorAll('[role=tab]')];
      const index = buttons.indexOf(button);
      const next = {
        Home: 0, End: buttons.length - 1,
        ArrowLeft: (index + buttons.length - 1) % buttons.length,
        ArrowRight: (index + 1) % buttons.length
      }[event.key];
      if (next !== undefined) {
        event.preventDefault();
        buttons[next].click();
        buttons[next].focus();
      }
    },
    solidCobaltPivot(tab) {
      const view = this.runtime.inspector;
      if (tab === 'Component' && view && !view.review) {
        const state = this.runtime;
        const item = state.items.find(row => row.id === view.block);
        const editor = state.modules.get('design');
        if (item?.kind === 'design' && !view.component && editor) {
          // The editor clears the previous view before mounting its own.
          // Keep the side column reserved throughout that handover.
          view.switchingPivot = true;
          return editor.inspect(this, item, view.element);
        }
        return;
      }
      if (!view || view.review || !tabsFor(this.runtime).includes(tab)) {
        return;
      }
      if (!view.list) {
        if (view.component) {
          this.runtime.componentSources?.remember();
        }
        const id = view.current?.id ?? view.returning?.current?.id;
        return this.actions.solidCobaltCatalogue({ tab, id });
      }
      view.list.state.options.tab = tab;
      this.actions.solidCobaltOrient(tab);
      this.actions.solidCobaltListRefresh();
    },
    solidCobaltRevealPivot() {
      const active = this.container.querySelector(
        '.solid-cobalt-inspector [role=tab][aria-selected=true]');
      if (!active) {
        return;
      }
      // Even a fully visible tab can leave its neighbour out of reach.
      // Centre it in the strip. The browser clamps the first and last tabs.
      const strip = active.parentElement;
      const bounds = strip.getBoundingClientRect();
      const tab = active.getBoundingClientRect();
      const centre = tab.left + tab.width / 2;
      strip.scrollLeft += centre - (bounds.left + bounds.width / 2);
    },
    solidCobaltOrient(tab) {
      const state = this.runtime;
      const view = state.inspector;
      if (!view.current && !view.component) {
        this.actions.solidCobaltToolbar(tab);
      }
      if (tab === 'Review') {
        this.data.solidCobaltTabs = [];
        this.data.solidCobaltTabPanel = { role: null, 'aria-labelledby': null };
        return;
      }
      const component = view.component || (state.modules.get('design') &&
        state.items.some(item => item.id === view.block && item.kind === 'design'));
      const available = tabsFor(state);
      const names = component ? ['Component', ...available] : available;
      if (this.data.solidCobaltTabs.length !== names.length) {
        this.data.solidCobaltTabs = names.map(name => ({
          name, attributes: {
            id: 'solid-cobalt-tab-' + name,
            'aria-controls': name === 'Component'
              ? 'solid-cobalt-component-panel' : 'solid-cobalt-tab-panel'
          }
        }));
      }
      for (const header of this.data.solidCobaltTabs) {
        const active = header.name === tab;
        header.attributes['aria-selected'] = String(active);
        header.attributes.tabindex = active ? '0' : '-1';
      }
      this.binding.whenIdle().then(() => this.actions.solidCobaltRevealPivot());
      this.data.solidCobaltTabPanel = {
        role: 'tabpanel', 'aria-labelledby': 'solid-cobalt-tab-' + tab
      };
    },
    async solidCobaltCatalogue({ review = false, tab = 'Computed', id } = {}) {
      const state = this.runtime;
      const previous = state.inspector;
      this.actions.solidCobaltEndLinkReview();
      const view = this.api.inspectorPosition(state);
      view.review = review;
      view.list = this.api.catalogueModel();
      view.list.state.options.tab = tab;
      if (review && previous?.current) {
        view.returning = previous;
      }
      state.timeline.finish();
      state.inspector = view;
      this.actions.solidCobaltSourceLink(null);
      this.data.solidCobaltCatalogue = { hidden: null };
      this.actions.solidCobaltInspectorVisible(true);
      this.actions.solidCobaltReleaseTable();
      this.data.solidCobaltPane = [];
      this.data.solidCobaltTrail = [];
      this.actions.solidCobaltOrient(review ? 'Review' : tab);
      this.actions.solidCobaltListRefresh();
      this.actions.solidCobaltColour(review);
      await this.binding.whenIdle();
      if (state.inspector !== view) {
        return;
      }
      const list = this.container.querySelector('.solid-cobalt-values');

      const index = this.data.solidCobaltValues.findIndex(row => row.id === id);
      let entry = list.querySelectorAll('.solid-cobalt-entry')[index];
      // Reselecting Notebooks returns to the name inside its disclosure.
      if (tab === 'Notebooks' && id) {
        const groups = list.querySelectorAll('details');
        for (const [i, notebook] of this.data.solidCobaltProviders.entries()) {
          const member = notebook.members.findIndex(row => row.id === id);
          if (member >= 0) {
            groups[i].open = true;
            entry = groups[i].querySelectorAll('button')[member];
            break;
          }
        }
      }
      const active = this.container.querySelector('.solid-cobalt-inspector [aria-selected=true]');
      const target = entry ?? active ?? list.querySelector('p');
      target.focus();
    },
    async solidCobaltDesignSources(view) {
      const state = this.runtime;
      const { documents, host, items } = state;
      const current = () => state.inspector === view && documents === state.documents &&
        documents.owner === host.selectedWebId && view.list.state.options.tab === 'Notebooks';
      if (!current()) {
        return;
      }
      const title = items[0];
      const pins = new Map();
      function add(target, at, role) {
        if (!target || !at) {
          return;
        }
        const key = target + '/' + at;
        const prior = pins.get(key);
        pins.set(key, { target, at, role: prior ? prior.role + ' · ' + role : role });
      }
      add(title.templateTarget, title.templateRevision, 'Template');
      add(title.componentTarget, title.componentRevision, 'Component editor');
      const parent = documents.book?.revisions.get(documents.parent);
      for (const link of parent?.links ?? []) {
        if (items.some(item => item.kind === 'design' &&
            item.value.css.includes('@import "' + link.target + '"'))) {
          add(link.target, link.at, 'Styles');
        }
      }
      const sources = [];
      for (const link of pins.values()) {
        const { target, at, role } = link;
        try {
          const { copy, step } = await localSource(documents, link);
          sources.push({ role, name: step.blocks?.[0]?.value.text || copy.title,
            address: this.actions.solidCobaltSourceAddress(link, copy.id) });
        }
        catch {
          const example = exampleSource(target, at);
          const available = example && !documents.entries().some(entry => entry.notebook === target);
          sources.push(available
            ? { role, name: example.name, address: { href: example.href, title: 'Open example' } }
            : { role, address: { hidden: '', href: null },
              missing: (example?.name ?? target) + ' · No unique local copy' });
        }
        if (!current()) {
          return;
        }
      }
      this.data.solidCobaltDesignSources = sources;
    },
    solidCobaltReleaseFiles() {
      const state = this.runtime;
      state.fileRequest = null;
      state.fileEditors?.destroy();
      state.fileEditors = null;
    },
    async solidCobaltMountFiles() {
      const state = this.runtime;
      const request = state.fileRequest = {};
      let module;
      try {
        module = await import('./source-files.mjs');
      }
      catch {
        // Keep the native fields usable if offline before the first load.
        return;
      }
      await this.binding.whenIdle();
      if (state.fileRequest !== request) {
        return;
      }
      state.fileEditors = module.mountFiles(this);
      for (const row of this.data.solidCobaltFiles) {
        if (row.field['data-language']) {
          row.mirror = row.field.text;
        }
      }
      await this.binding.whenIdle();
      if (state.fileRequest === request) {
        state.fileEditors.paint();
      }
    },
    solidCobaltListRefresh() {
      const { items, calculations, inspector } = this.runtime;
      const { local, notebooks } = this.api.definitionRows(items,
        calculations, inspector.review);
      const model = inspector.list;
      if (inspector.review) {
        model.state.options.tab = 'Review';
      }
      model.state.data = local;
      const tab = model.state.options.tab;
      this.data.solidCobaltNotebookTab = { hidden: tab === 'Notebooks' ? null : '' };
      const files = tab === 'Sources'
        ? [...pageSources(this.runtime), ...(items[0].sourceFiles ?? [])] : [];
      const fields = files.map(({ name, text, sheet, error = '', readOnly }, index) => {
        const language = sheet !== undefined ? 'css' : name.match(/\.(mjs|html|css)$/)?.[1];
        return {
          name, sheet, error,
          mirror: this.runtime.fileEditors && language ? text : '',
          field: {
            text, 'data-source-file': String(index), 'aria-label': name,
            'data-language': language ?? null, 'aria-invalid': error ? 'true' : null,
            rows: name === 'rename-label' ? '1' : '16',
            readonly: this.runtime.reader || readOnly ? '' : null
          }
        };
      });
      if (!this.api.sameValue(fields, this.data.solidCobaltFiles)) {
        this.actions.solidCobaltReleaseFiles();
        this.data.solidCobaltFiles = fields;
        if (fields.length) {
          this.actions.solidCobaltMountFiles();
        }
      }
      const rows = model.view.current;
      const groups = this.data.solidCobaltProviders;
      if (!this.api.sameValue(groups, notebooks)) {
        this.data.solidCobaltProviders = notebooks;
      }
      const entries = this.data.solidCobaltValues;
      if (entries.length !== rows.length || rows.some((row, i) => row.id !== entries[i].id)) {
        this.data.solidCobaltValues = rows;
      }
      else {
        for (const [i, row] of rows.entries()) {
          if (!this.api.sameValue(entries[i], row)) {
            Object.assign(entries[i], row);
          }
        }
      }
      const empty = {
        Sources: items[0].templateTarget
          ? 'Inherited page CSS. Open the template under Notebooks to edit its designs.'
          : 'Edit @page and paragraph styles here. Choose a format in Document settings.' +
            (items[0].sourceFiles ? ' Code changes need review and a new build.' : ''),
        Values: 'Choose Add value here, or select a number in a paragraph ' +
          'and choose Values → Name.',
        Computed: 'Place the cursor in a paragraph and choose Inline calculation.',
        Functions: 'Use the + beside a paragraph and choose Function.',
        Notebooks: 'Link a notebook to use its values and functions here.'
      };
      const title = items[0];
      const linked = title.templateTarget || title.componentTarget;
      if (tab === 'Notebooks') {
        this.actions.solidCobaltDesignSources(inspector);
      }
      else {
        this.data.solidCobaltDesignSources = [];
      }
      const count = tab === 'Notebooks' ? notebooks.length || linked : rows.length;
      this.data.solidCobaltValuesHelp = inspector.review
        ? 'Review the code before enabling all calculations, including hidden ones. ' +
          'Local calculations can read the draft.'
        : count ? '' : empty[tab];
    },
    async solidCobaltShowEntry(element, id, repeat) {
      const { items } = this.runtime;
      const entry = this.api.definitions(items).find(item => item.id === id);
      const target = this.api.occurrence(items, id);
      this.actions.solidCobaltClearInspector();
      await this.binding.whenIdle();
      if (items !== this.runtime.items || !entry) {
        return;
      }
      if (target && !repeat) {
        if (entry.kind === 'calculation') {
          this.runtime.modes.set(target.id, 'edit');
          this.actions.solidCobaltDisclosure();
          await this.binding.whenIdle();
        }
        this.actions.solidCobaltPlace(target.id, target.offset);
        return;
      }
      if (!this.runtime.modules.get('prose') ||
          (['table', 'calculation'].includes(entry.kind) && !this.runtime.modules.get(entry.kind))) {
        this.runtime.host.notify('Loading block editor…', { progress: true });
        try {
          await this.actions.solidCobaltPrepare([entry, items[0]]);
        }
        finally {
          this.runtime.host.clearProgress();
        }
      }
      if (entry.kind === 'table' && !this.runtime.modules.get('table')) {
        this.runtime.host.notify('Reconnect to load the table editor.');
        return;
      }
      if (items === this.runtime.items) {
        const next = this.api.restore(items, entry, this.api.block);
        if (entry.kind === 'calculation') {
          this.runtime.modes.set(next.at(-1).id, 'edit');
        }
        this.actions.solidCobaltStructure(next, next.at(-1).id);
      }
    },
    async solidCobaltRemoveEntry(element, id) {
      const { items, calculations, documents } = this.runtime;
      const entry = this.api.definitions(items).find(item => item.id === id);
      if (!entry) {
        return;
      }
      const name = entry.value.name;
      const names = [name];
      if (entry.kind === 'table') {
        names.push(...entry.value.rows.map(row => row.name).filter(Boolean));
      }
      const uses = [...new Set(names.flatMap(key =>
        this.api.readers(items, key, calculations?.observed)))];
      const label = entry.value.isFunction ? 'Remove function'
        : entry.kind === 'table' ? 'Remove table'
        : entry.kind === 'import' ? 'Remove link'
        : entry.kind === 'calculation' ? 'Remove calculation' : 'Remove named value';
      const count = this.api.referenceCount(items, id);
      const inline = count ? 'Inline results (' + count + ') will become [' + name + ']. ' : '';
      const warning = uses.length
        ? 'These calculations may stop working: ' + uses.join(', ') + '.'
        : 'No direct reads found in this notebook.';
      const unreferencedTable = entry.kind === 'table' && !uses.length && !count;
      const accepted = unreferencedTable || await this.actions.solidConfirm({
        title: label + '?',
        message: 'Remove “' + name + '” from this notebook? ' + warning,
        detail: inline + 'Dynamic reads and other notebooks may also use this name. ' +
          (entry.kind === 'number' ? 'Visible numbers stay as plain text. ' : '') +
          'You can undo this edit.',
        confirmLabel: label, danger: true
      });
      if (!accepted || !element.isConnected || documents !== this.runtime.documents ||
          items !== this.runtime.items) {
        return;
      }
      const dialog = element.closest('dialog');
      if (dialog) {
        await this.actions.solidCloseDialog(dialog);
      }
      else {
        this.actions.solidCobaltClearInspector();
      }
      if (items === this.runtime.items) {
        const next = this.api.forget(items, id);
        const focus = next.find(item => item.id === this.runtime.active) ?? next.at(-1);
        this.actions.solidCobaltStructure(next, focus.id);
      }
    }
  }
};
