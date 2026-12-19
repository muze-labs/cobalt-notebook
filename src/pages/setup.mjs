import template from './setup.html?template' with { type: 'text' };
import css from './pages.css' with { type: 'text' };
import { blockCommands, blockOptions } from './block.mjs';
import { declarations, styleName, styleOptions, customStyle, readStyles, writeStyles } from './styles.mjs';
import { present, paginate } from './paper.mjs';

const layoutTabs = [
  { id: 'Typography', label: 'Typography' },
  { id: 'Page', label: 'Page setup' },
  { id: 'CSS', label: 'CSS' }
];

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
  if (options.includes(key)) {
    const points = key === 'font-size' || key === 'margin-bottom';
    rule[key] = target.value + (points ? 'pt' : '');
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
    rules['@page'].margin = fields.margin.value + 'mm';
  }
}

export const solidCobaltPages = {
  templates: { 'solid-cobalt-setup': template },
  styles: { 'solid-cobalt-pages': css },
  api: { showRule, editRule, readStyles, writeStyles, present, paginate },
  events: {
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
    solidCobaltStyleEdit: {
      target() {
        return this.container;
      },
      type: 'input', action: 'solidCobaltStyleEdit'
    }
  },
  commands: {
    ...blockCommands,
    async solidCobaltSetup() {
      const state = this.runtime;
      if (!state.items || state.mounting || state.busy) {
        return;
      }
      this.actions.solidCobaltHideComparison();
      this.actions.solidCobaltClearInspector();
      this.actions.solidCobaltPanel(null);
      const form = this.container.querySelector('.solid-cobalt-setup form');
      const fields = form.elements;
      if (!state.layoutEdit) {
        const title = state.items[0];
        const item = state.items.find(row => row.id === state.active);
        const rules = this.api.readStyles(title.stylesheet);
        state.layoutEdit = { rules, fit: state.fitPaper ?? true };
        form.reset();
        fields.fit.checked = state.layoutEdit.fit;
        fields.header.value = title.header ?? '';
        fields.footer.value = title.footer ?? '';
        fields.numbered.checked = Boolean(title.numbered);
        fields.css.value = this.api.writeStyles(rules);
        fields.newStyle.closest('details').open = false;
        this.data.solidCobaltStyleError = '';
        this.data.solidCobaltNameError = '';
        this.data.solidCobaltStylePanel = { hidden: null };
        await this.actions.solidCobaltStyleChoices(form, styleName(item));
      }
      await this.actions.solidCobaltShowLayoutTab('Typography');
      form.querySelector('[aria-selected=true]').focus();
      state.editors.get(state.active)?.element.scrollIntoView({ block: 'nearest' });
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
      fields.css.value = this.api.writeStyles(draft.rules);
      fields.newStyle.value = '';
      fields.newStyle.closest('details').open = false;
      fields.paragraph.focus();
      this.actions.solidCobaltPreviewStyle(form);
      return this.actions.solidCobaltStyleChoices(form, name);
    },
    solidCobaltCancelLayout() {
      const state = this.runtime;
      this.actions.solidCobaltCloseLayout();
      this.actions.solidCobaltPlace(state.active, state.range?.end ?? 0);
    },
    async solidCobaltApplyLayout(form) {
      const state = this.runtime;
      if (!state.layoutEdit || !state.items || state.mounting || state.busy || state.composing) {
        return;
      }
      if (this.data.solidCobaltStyleError) {
        await this.actions.solidCobaltShowLayoutTab('CSS');
        form.elements.css.focus();
        return;
      }
      const items = state.items.slice();
      const preview = state.layoutEdit.preview;
      if (preview) {
        const missing = items.find(row => row.paragraph &&
          !Object.hasOwn(state.layoutEdit.rules, row.paragraph));
        if (missing) {
          this.data.solidCobaltStyleError = 'Style .' + missing.paragraph + ' is still in use.';
          await this.actions.solidCobaltShowLayoutTab('CSS');
          return;
        }
        items[0] = { ...items[0] };
        for (const key of ['stylesheet', 'header', 'footer', 'numbered']) {
          if (preview[key]) {
            items[0][key] = preview[key];
          }
          else if (items[0][key]) {
            delete items[0][key];
          }
        }
      }
      state.fitPaper = state.layoutEdit.fit;
      this.actions.solidCobaltCloseLayout();
      const offset = state.range?.end ?? 0;
      if (!this.api.sameValue(items, state.items)) {
        this.actions.solidCobaltStructure(items, state.active, offset, offset);
      }
      else {
        this.actions.solidCobaltPlace(state.active, offset);
      }
    },
    solidCobaltPrint() {
      window.print();
    }
  },
  actions: {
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
      if (!this.data.solidCobaltLayoutTabs?.length) {
        this.data.solidCobaltLayoutTabs = layoutTabs.map(({ id, label }) => ({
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
      if (!this.api.sameValue(choices, this.data.solidCobaltStyles)) {
        this.data.solidCobaltStyles = choices;
        await this.binding.whenIdle();
      }
      if (draft === this.runtime.layoutEdit) {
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
    solidCobaltStyleEdit(event) {
      const target = event.target;
      const form = target.form;
      if (target.name === 'level' && form?.closest('.solid-cobalt-block-settings')) {
        return this.actions.solidCobaltBlockOptions(form);
      }
      if (!form?.closest('.solid-cobalt-setup') || !target.validity.valid ||
          target.name === 'newStyle') {
        return;
      }
      const draft = this.runtime.layoutEdit;
      const fields = form.elements;
      if (target === fields.fit) {
        draft.fit = target.checked;
        this.actions.solidCobaltRefreshPaper();
        return;
      }
      if (target === fields.paper && !fields.margin.validity.valid) {
        fields.margin.value = parseFloat(draft.rules['@page'].margin);
      }
      try {
        if (target === fields.css) {
          const selected = styleOptions(draft.rules)[fields.paragraph.selectedIndex];
          const rules = this.api.readStyles(target.value);
          for (const item of this.runtime.items) {
            if (item.paragraph && !Object.hasOwn(rules, item.paragraph)) {
              throw new Error('pages: Style .' + item.paragraph + ' is still in use.');
            }
          }
          draft.rules = rules;
          this.actions.solidCobaltStyleChoices(form, selected?.name);
        }
        else if (target === fields.paragraph || this.data.solidCobaltStyleError) {
          this.api.showRule(form, draft.rules);
          this.actions.solidCobaltShowExample(form);
          return;
        }
        else {
          this.api.editRule(form, target, draft.rules);
          this.actions.solidCobaltPaperControls(form);
          fields.css.value = this.api.writeStyles(draft.rules);
          this.actions.solidCobaltShowExample(form);
        }
      }
      catch (error) {
        this.data.solidCobaltStyleError = error.message;
        return;
      }
      this.data.solidCobaltStyleError = '';
      this.actions.solidCobaltPreviewStyle(form);
    },
    solidCobaltPreviewStyle(form) {
      const draft = this.runtime.layoutEdit;
      const fields = form.elements;
      const original = this.runtime.items[0].stylesheet;
      const unchanged = this.api.sameValue(draft.rules, this.api.readStyles(original));
      draft.preview = {
        stylesheet: unchanged ? original : this.api.writeStyles(draft.rules),
        header: fields.header.value, footer: fields.footer.value,
        numbered: fields.numbered.checked
      };
      this.actions.solidCobaltRefreshPaper();
    },
    solidCobaltCloseLayout() {
      this.runtime.layoutEdit = null;
      this.data.solidCobaltStylePanel = { hidden: '' };
      if (this.runtime.items) {
        this.actions.solidCobaltRefreshPaper();
      }
    },
    solidCobaltRefreshPaper() {
      this.actions.solidCobaltLayout();
      this.binding.whenIdle().then(() => this.actions.solidCobaltMeasure());
    },
    solidCobaltLayout() {
      this.api.present(this);
    },
    solidCobaltMeasure() {
      this.api.paginate(this);
    }
  }
};
