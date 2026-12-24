import { checkComponent } from './component.mjs';
import { explanationCommands, showExplanations } from './explanations.mjs';
import { needsPlacements } from './placement.mjs';
import { validName } from '../calculation/plan.mjs';
import { marginCommands, marginActions, marginEvents } from './margins.mjs';
import { templateActions, templateCommands } from './template.mjs';
import { canUseTemplate, checkFormats, offeredFormats, pageFormat, rememberFormat } from './formats.mjs';
import template from './setup.html?template' with { type: 'text' };
import css from './pages.css' with { type: 'text' };
import { blockCommands, blockOptions } from './block.mjs';
import { declarations, styleName, styleOptions, customStyle, readStyles, writeStyles } from './styles.mjs';
import { present, paginate, refreshMargins, showLabels } from './paper.mjs';

const layoutTabs = [
  { id: 'Typography', label: 'Typography' },
  { id: 'Page', label: 'Page setup' },
  { id: 'CSS', label: 'CSS' }
];

const formatTabs = [{ id: 'Formats', label: 'Template' }];

function formatSummary(sheets) {
  return sheets.length ? 'Formats · ' + sheets.map(pageFormat).join(', ')
    : 'No saved formats';
}

const options = ['font-family', 'font-size', 'line-height', 'margin-bottom',
  'text-align', 'color'];

function showRule(form, rules) {
  const fields = form.elements;
  const rule = rules[styleOptions(rules)[fields.paragraph.selectedIndex].name];
  for (const key of options) {
    fields[key].value = rule[key].replace(/pt$/, '');
  }
  fields.bold.checked = ['bold', '700'].includes(rule['font-weight']);
  fields.italic.checked = rule['font-style'] === 'italic';
  const page = rules['@page'];
  const [size, orientation] = page.size.split(' ');
  fields.paper.value = size;
  if (orientation) {
    fields.orientation.value = orientation;
  }
  fields.margin.value = parseFloat(page.margin);
}

function editRule(form, target, rules) {
  const fields = form.elements;
  const rule = rules[styleOptions(rules)[fields.paragraph.selectedIndex].name];
  const key = target.name;
  const value = target.type === 'number' ? String(target.valueAsNumber) : target.value;
  if (options.includes(key)) {
    const points = key === 'font-size' || key === 'margin-bottom';
    rule[key] = value + (points ? 'pt' : '');
  }
  if (key === 'bold') {
    rule['font-weight'] = fields.bold.checked ? 'bold' : 'normal';
  }
  if (key === 'italic') {
    rule['font-style'] = fields.italic.checked ? 'italic' : 'normal';
  }
  const paper = fields.paper.value;
  const size = paper === 'auto' ? paper : paper + ' ' + fields.orientation.value;
  rules['@page'].size = size;
  if (target === fields.margin) {
    rules['@page'].margin = value + 'mm';
  }
}

export const solidCobaltPages = {
  templates: { 'solid-cobalt-setup': template },
  styles: { 'solid-cobalt-pages': css },
  api: { showRule, editRule, readStyles, writeStyles, present, paginate },
  events: {
    ...marginEvents,
    solidCobaltTemplateFocus: {
      subscribe(notify) {
        window.addEventListener('focus', notify);
        return () => window.removeEventListener('focus', notify);
      },
      action: 'solidCobaltCheckTemplate'
    },
    solidCobaltPrinting: {
      subscribe(notify) {
        window.addEventListener('beforeprint', notify);
        window.addEventListener('afterprint', notify);
        return () => {
          window.removeEventListener('beforeprint', notify);
          window.removeEventListener('afterprint', notify);
        };
      },
      action: 'solidCobaltPrintTitle'
    },
    solidCobaltEndStyleInput: {
      target() {
        return this.container;
      },
      type: 'focusout', action: 'solidCobaltEndStyleInput'
    },
    solidCobaltStyleEdit: {
      target() {
        return this.container;
      },
      type: 'input', action: 'solidCobaltStyleEdit'
    }
  },
  commands: {
    ...explanationCommands,
    ...blockCommands,
    ...marginCommands,
    ...templateCommands,
    solidCobaltAdoptCaption() {
      const state = this.runtime;
      const caption = state.layoutEdit?.caption;
      if (!caption || state.busy || state.mounting || state.composing) {
        return;
      }
      this.actions.solidCobaltRecordLayout({ ...state.items[0], ...caption }, false);
      this.actions.solidCobaltCloseLayout();
      state.editors.get(state.active)?.focus();
    },
    async solidCobaltSetup() {
      const state = this.runtime;
      if (!state.items || state.mounting || state.busy) {
        return;
      }
      this.actions.solidCobaltEndMargin();
      this.actions.solidCobaltHideComparison();
      this.actions.solidCobaltClearInspector();
      this.actions.solidCobaltPanel(null);
      const form = this.container.querySelector('.solid-cobalt-setup form');
      const fields = form.elements;
      if (!state.layoutEdit) {
        const title = state.items[0];
        const item = state.items.find(row => row.id === state.active);
        const rules = this.api.readStyles(title.stylesheet);
        const formats = title.formats ?? [];
        state.layoutEdit = { rules, formats };
        checkComponent(this, title);
        this.actions.solidCobaltShowFormats(formats);
        const linked = Boolean(title.templateTarget);
        this.data.solidCobaltDesignTools = { hidden: linked ? '' : null };
        this.data.solidCobaltTemplateInfo = { hidden: linked ? null : '' };
        this.data.solidCobaltTemplateAddress = { hidden: '', href: null };
        this.data.solidCobaltTemplateUpdate = { hidden: '' };
        if (linked) {
          state.layoutEdit.link = {
            target: title.templateTarget, at: title.templateRevision
          };
          this.data.solidCobaltTemplateName = 'Saved template';
          this.data.solidCobaltTemplateStatus = 'Checking local revisions…';
          this.actions.solidCobaltCheckTemplate();
        }
        const names = this.api.planFor(state.items).rules
          .filter(rule => rule.isFunction && validName(rule.name))
          .map(rule => rule.name);
        if (title.tableLabel && !names.includes(title.tableLabel)) {
          names.push(title.tableLabel);
        }
        this.data.solidCobaltTableLabels = [{ text: 'None' },
          ...names.map(name => ({ text: name + '(here)' }))];
        state.layoutEdit.tableLabels = names;
        await this.actions.solidCobaltFormatChoices(formats);
        await this.binding.whenIdle();
        form.reset();
        fields.tableLabel.selectedIndex = names.indexOf(title.tableLabel) + 1;
        fields.fit.checked = state.fitPaper ?? true;
        fields.fitFormat.checked = state.fitPaper ?? true;
        form.querySelector('[data-solid-cobalt-formats]').open = false;
        fields.numbered.checked = Boolean(title.numbered);
        this.data.solidCobaltNumberOption = { hidden: title.footerCells ? '' : null };
        fields.css.value = this.api.writeStyles(rules);
        fields.newStyle.closest('details').open = false;
        this.data.solidCobaltStyleError = '';
        this.data.solidCobaltNameError = '';
        this.data.solidCobaltStylePanel = { hidden: null };
        await this.actions.solidCobaltStyleChoices(form, styleName(item));
      }
      const index = state.layoutEdit.formats.indexOf(state.items[0].stylesheet);
      await this.actions.solidCobaltShowLayoutTab(index < 0 ? 'Typography' : 'Formats');
      fields.format.selectedIndex = index;
      this.actions.solidCobaltOfferSummary(form);
      form.querySelector('[aria-selected=true]').focus();
      state.editors.get(state.active)?.element.scrollIntoView({ block: 'nearest' });
    },
    async solidCobaltEditFormats(button) {
      if (this.runtime.layoutEdit?.link) {
        return;
      }
      await this.actions.solidCobaltShowLayoutTab('Page');
      button.form.elements.paper.focus();
    },
    solidCobaltKeepFormat(button) {
      const draft = this.runtime.layoutEdit;
      if (draft.formats.length || this.data.solidCobaltStyleError ||
          !button.form.reportValidity()) {
        return;
      }
      const sheet = this.runtime.items[0].stylesheet || this.api.writeStyles(draft.rules);
      this.actions.solidCobaltChangeLayout(button.form, button, sheet, [sheet]);
      button.closest('details').querySelector('summary').focus();
    },
    solidCobaltClearFormats(button) {
      this.data.solidCobaltStyleError = '';
      this.actions.solidCobaltChangeLayout(button.form, button,
        this.runtime.items[0].stylesheet, []);
      button.closest('details').querySelector('summary').focus();
    },
    solidCobaltLayoutTab(button, id) {
      return this.actions.solidCobaltShowLayoutTab(id);
    },
    solidCobaltNewStyle(button) {
      const form = button.form;
      const fields = form.elements;
      const draft = this.runtime.layoutEdit;
      if (this.data.solidCobaltStyleError || !form.reportValidity()) {
        return;
      }
      const parent = styleOptions(draft.rules)[fields.paragraph.selectedIndex];
      const name = (parent.heading ? 'h-' : 'p-') +
        fields.newStyle.value.trim().replace(/ +/g, '-');
      if (!customStyle(name) || Object.hasOwn(draft.rules, name)) {
        this.data.solidCobaltNameError =
          'Choose a unique name starting with a letter. Use A–Z, a–z, digits, spaces or hyphens.';
        fields.newStyle.focus();
        return;
      }
      this.data.solidCobaltNameError = '';
      draft.rules[name] = { ...draft.rules[parent.name] };
      // Every format must support the paragraph styles the writer can use.
      draft.formats = draft.formats.map(sheet => {
        const rules = this.api.readStyles(sheet);
        rules[name] = { ...rules[parent.name] };
        return this.api.writeStyles(rules);
      }).sort();
      fields.css.value = this.api.writeStyles(draft.rules);
      fields.newStyle.value = '';
      fields.newStyle.closest('details').open = false;
      fields.paragraph.focus();
      this.actions.solidCobaltChangeLayout(form, button);
      return this.actions.solidCobaltStyleChoices(form, name);
    },
    solidCobaltDismissLayout() {
      const state = this.runtime;
      this.actions.solidCobaltCloseLayout();
      this.actions.solidCobaltPlace(state.active, state.range?.end ?? 0);
    },
    async solidCobaltPrint() {
      if (this.runtime.labelsPending) {
        this.runtime.host.notify('Waiting for labels. Try printing again in a moment.');
        return;
      }
      const missing = this.runtime.labelProblems;
      if (missing?.length) {
        const proceed = await this.actions.solidConfirm({
          title: 'Print with missing labels?',
          message: 'Unavailable functions · ' + missing.join(', '),
          detail: 'Check the functions and template, or print with placeholders.',
          confirmLabel: 'Print anyway', cancelLabel: 'Cancel', focus: 'cancel'
        });
        if (!proceed) {
          return;
        }
      }
      window.print();
    }
  },
  actions: {
    ...templateActions,
    ...marginActions,
    solidCobaltOfferSummary(form) {
      const items = this.runtime.items;
      const title = items[0];
      const offered = offeredFormats(title);
      form.elements.offerFormat.checked = offered.includes(title.stylesheet);
      this.data.solidCobaltOfferedFormats = offered.length
        ? 'New notebooks · ' + offered.map(pageFormat).join(', ')
        : canUseTemplate(items) ? 'New notebooks · shared styles and named examples only'
          : 'No formats or styles offered';
    },
    solidCobaltShowFormats(formats) {
      this.data.solidCobaltFormatSummary = formatSummary(formats);
      this.data.solidCobaltKeepDesign = { hidden: formats.length ? '' : null };
      this.data.solidCobaltRemoveDesigns = { hidden: formats.length ? null : '' };
    },
    async solidCobaltFormatChoices(formats) {
      const choices = formats.map(sheet => ({ text: pageFormat(sheet) }));
      if (!this.api.sameValue(choices, this.data.solidCobaltFormats)) {
        this.data.solidCobaltFormats = choices;
        await this.binding.whenIdle();
      }
    },
    solidCobaltPrintTitle(event) {
      // Chrome also copies document.title into PDF metadata.
      this.runtime.printing = event.type === 'beforeprint';
      if (this.runtime.printing) {
        document.title = 'Notebook';
      }
      else if (this.runtime.items) {
        this.actions.solidCobaltHeading();
      }
    },
    async solidCobaltShowLayoutTab(selected) {
      const form = this.container.querySelector('.solid-cobalt-setup form');
      const current = form.querySelector('[role=tabpanel]:not([hidden])');
      const invalid = current?.querySelector(':invalid');
      if (invalid) {
        invalid.reportValidity();
        return;
      }
      const tabs = selected === 'Formats' ? formatTabs : layoutTabs;
      if (this.data.solidCobaltLayoutTabs.length !== tabs.length) {
        for (const tab of this.data.solidCobaltLayoutTabs) {
          this.data['solidCobaltLayout' + tab.id] = { hidden: '' };
        }
        this.data.solidCobaltLayoutTabs = tabs.map(({ id, label }) => ({
          id, label, attributes: {
            id: 'solid-cobalt-pivot-' + id, 'aria-controls': 'solid-cobalt-layout-' + id
          }
        }));
      }
      for (const tab of this.data.solidCobaltLayoutTabs) {
        const active = selected === tab.id;
        tab.attributes['aria-selected'] = String(active);
        tab.attributes.tabindex = active ? '0' : '-1';
        this.data['solidCobaltLayout' + tab.id] = { hidden: active ? null : '' };
      }
      await this.binding.whenIdle();
    },
    solidCobaltPaperControls(form) {
      const continuous = form.elements.paper.value === 'auto';
      this.data.solidCobaltFlowHint = { hidden: continuous ? null : '' };
      this.data.solidCobaltPaperOptions = { hidden: continuous ? '' : null };
    },
    solidCobaltBlockOptions: blockOptions,
    async solidCobaltStyleChoices(form, selected) {
      const draft = this.runtime.layoutEdit;
      const options = styleOptions(draft.rules);
      const choices = options.map(option => {
        const prefix = option.heading ? 'Heading · ' : 'Paragraph · ';
        const automatic = option.heading && !customStyle(option.name);
        return { text: automatic ? option.label : prefix + option.label };
      });
      draft.explanationStyles = options.filter(option => option.name.startsWith('p-'));
      this.data.solidCobaltExplanationStyles = [{ text: 'None' },
        ...draft.explanationStyles.map(option => ({ text: option.label }))];
      if (!this.api.sameValue(choices, this.data.solidCobaltStyles)) {
        this.data.solidCobaltStyles = choices;
      }
      await this.binding.whenIdle();
      if (draft === this.runtime.layoutEdit) {
        const style = this.runtime.items[0].explanationStyle;
        form.elements.explanationStyle.selectedIndex =
          draft.explanationStyles.findIndex(option => option.name === style) + 1;
        form.elements.paragraph.selectedIndex = Math.max(0,
          options.findIndex(option => option.name === selected));
        this.api.showRule(form, draft.rules);
        this.actions.solidCobaltPaperControls(form);
        this.actions.solidCobaltShowExample(form);
      }
    },
    solidCobaltShowExample(form) {
      const { rules } = this.runtime.layoutEdit;
      const choice = styleOptions(rules)[form.elements.paragraph.selectedIndex];
      const used = this.runtime.items.slice(1).some(item => styleName(item) === choice.name);
      this.data.solidCobaltStyleExample = { hidden: used ? '' : null };
      if (!used) {
        this.data.solidCobaltExampleText = choice.label;
        this.data.solidCobaltExampleType = { style: declarations(rules[choice.name]) };
      }
    },
    solidCobaltEndStyleInput(event) {
      const draft = this.runtime.layoutEdit;
      if (draft && draft.group === event.target) {
        draft.group = null;
        this.runtime.timeline.finish();
      }
    },
    solidCobaltStyleEdit(event) {
      const target = event.target;
      const form = target.form;
      if (target.name === 'level' && form?.closest('.solid-cobalt-block-settings')) {
        return this.actions.solidCobaltBlockOptions(form);
      }
      const state = this.runtime;
      const draft = state.layoutEdit;
      if (!draft || !form?.closest('.solid-cobalt-setup') ||
          target.name === 'newStyle' || state.busy || state.mounting) {
        return;
      }
      const fields = form.elements;
      if (target === fields.offerFormat) {
        const title = { ...state.items[0] };
        const size = pageFormat(title.stylesheet);
        const local = new Set(title.localFormats);
        if (target.checked) {
          local.delete(size);
        }
        else {
          local.add(size);
        }
        if (local.size) {
          title.localFormats = [...local].sort();
        }
        else {
          delete title.localFormats;
        }
        this.actions.solidCobaltRecordLayout(title, false);
        this.actions.solidCobaltOfferSummary(form);
        return;
      }
      if (target === fields.fit || target === fields.fitFormat) {
        state.fitPaper = target.checked;
        fields.fitFormat.checked = state.fitPaper;
        fields.fit.checked = state.fitPaper;
        this.actions.solidCobaltRefreshPaper();
        return;
      }
      if (!target.validity.valid) {
        this.data.solidCobaltStyleError = target.validationMessage;
        return;
      }
      if (target === fields.explanationStyle) {
        const title = { ...state.items[0] };
        const choice = draft.explanationStyles[target.selectedIndex - 1];
        if (choice) {
          title.explanationStyle = choice.name;
        }
        else {
          delete title.explanationStyle;
        }
        return this.actions.solidCobaltRecordLayout(title, false);
      }
      if (target === fields.tableLabel) {
        const title = { ...state.items[0] };
        const name = draft.tableLabels[target.selectedIndex - 1];
        if (name) {
          title.tableLabel = name;
        }
        else {
          delete title.tableLabel;
        }
        return this.actions.solidCobaltRecordLayout(title, false);
      }
      if (target === fields.paragraph) {
        this.data.solidCobaltStyleError = '';
        this.api.showRule(form, draft.rules);
        this.actions.solidCobaltShowExample(form);
        return;
      }
      const selected = styleOptions(draft.rules)[fields.paragraph.selectedIndex];
      let sheet;
      try {
        if (target === fields.format) {
          sheet = draft.formats[target.selectedIndex];
        }
        if (target === fields.paper && draft.formats.length) {
          // Revisit a saved size without overwriting it with the old margins.
          const size = target.value === 'auto' ? 'Continuous'
            : target.value === 'letter' ? 'Letter' : target.value;
          sheet = draft.formats.find(value => pageFormat(value) === size);
        }
        if (target === fields.css || sheet) {
          const rules = this.api.readStyles(sheet ?? target.value);
          for (const item of state.items) {
            if (item.paragraph && !Object.hasOwn(rules, item.paragraph)) {
              throw new Error('pages: Style .' + item.paragraph + ' is still in use.');
            }
          }
          if (draft.formats.length && !sheet) {
            const css = this.api.writeStyles(rules);
            checkFormats(rememberFormat(draft.formats, css), [{ stylesheet: css }]);
          }
          draft.rules = rules;
          this.actions.solidCobaltStyleChoices(form, selected?.name);
        }
        else {
          this.api.editRule(form, target, draft.rules);
          this.actions.solidCobaltPaperControls(form);
          this.actions.solidCobaltShowExample(form);
        }
      }
      catch (error) {
        this.data.solidCobaltStyleError = error.message;
        return;
      }
      if (target !== fields.css) {
        fields.css.value = sheet ?? this.api.writeStyles(draft.rules);
      }
      this.data.solidCobaltStyleError = '';
      this.actions.solidCobaltChangeLayout(form, target, sheet);
    },
    solidCobaltChangeLayout(form, target, sheet, formats) {
      const state = this.runtime;
      const draft = state.layoutEdit;
      const fields = form.elements;
      const original = state.items[0];
      const title = { ...original };
      const previous = this.api.readStyles(original.stylesheet);
      const unchanged = this.api.sameValue(draft.rules, previous);
      const css = sheet ?? (unchanged ? original.stylesheet :
        this.api.writeStyles(draft.rules));
      const layout = {
        stylesheet: css, numbered: !original.footerCells && fields.numbered.checked
      };
      if (draft.running) {
        layout.numbered = draft.running.numbered;
        for (const key of ['header', 'footer', 'headerFields', 'footerFields',
            'headerCells', 'footerCells', 'tableLabel', 'explanationStyle']) {
          layout[key] = draft.running[key];
        }
        delete draft.running;
      }
      for (const [key, value] of Object.entries(layout)) {
        if (value) {
          title[key] = value;
        }
        else {
          delete title[key];
        }
      }
      if (formats === undefined) {
        formats = draft.formats;
        if (formats.length && !formats.includes(css)) {
          formats = rememberFormat(formats, css);
        }
      }
      if (formats.length) {
        title.formats = formats;
      }
      else {
        delete title.formats;
        delete title.localFormats;
      }
      if (draft.link) {
        title.templateRevision = draft.link.at;
      }
      draft.formats = formats;
      this.actions.solidCobaltShowFormats(formats);
      if (draft.presentation) {
        const items = draft.presentation;
        items[0] = title;
        delete draft.presentation;
        // A single undo restores both the previous pin and its framing.
        this.actions.solidCobaltCloseLayout();
        this.actions.solidCobaltStructure(items, state.active);
        return;
      }
      const continuous = target.matches('textarea, input:not([type=checkbox])');
      this.actions.solidCobaltRecordLayout(title, continuous && draft.group === target);
      this.actions.solidCobaltOfferSummary(form);
      draft.group = continuous ? target : null;
    },
    solidCobaltRecordLayout(title, combine, marginOnly = false) {
      const state = this.runtime;
      if (this.api.sameValue(title, state.items[0])) {
        return;
      }
      // Only the title carries layout. Leave the editors mounted so that
      // typing in a field keeps its caret and uses one normal history group.
      state.timeline.record(title.id, title, combine);
      state.typedAt = undefined;
      const hadLabels = needsPlacements(state.items);
      state.items[0] = title;
      if (hadLabels || needsPlacements(state.items)) {
        this.actions.solidCobaltRefreshResults({ ifChanged: true });
      }
      if (marginOnly) {
        refreshMargins(this, title);
      }
      else {
        this.actions.solidCobaltRefreshPaper();
      }
      this.actions.solidCobaltUndoState();
      this.actions.solidCobaltStore();
    },
    solidCobaltCloseLayout() {
      this.runtime.layoutEdit = null;
      this.data.solidCobaltStylePanel = { hidden: '' };
      if (this.runtime.items) {
        this.actions.solidCobaltRefreshPaper();
      }
    },
    solidCobaltLabels() {
      showLabels(this);
    },
    solidCobaltRefreshPaper() {
      this.actions.solidCobaltLayout();
      this.binding.whenIdle().then(() => this.actions.solidCobaltMeasure());
    },
    solidCobaltExplanations(focus) {
      showExplanations(this, focus);
    },
    solidCobaltLayout(focus) {
      this.api.present(this);
      this.actions.solidCobaltExplanations(focus);
    },
    solidCobaltMeasure() {
      this.api.paginate(this);
    }
  }
};
