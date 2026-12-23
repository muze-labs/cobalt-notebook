import { isPassage, previousLevel, setLevel } from '../blocks/sections.mjs';
import { readStyles, styleOptions } from './styles.mjs';

export const blockCommands = {
  async solidCobaltBlock() {
    const state = this.runtime;
    const index = state.items.findIndex(item => item.id === state.active);
    const item = state.items[index];
    if (index < 1 || state.editors.get(item.id)?.readOnly ||
        state.busy || state.mounting) {
      return;
    }
    const dialog = this.container.querySelector('.solid-cobalt-block-settings');
    const form = dialog.querySelector('form');
    this.data.solidCobaltPassageOptions = { hidden: isPassage(item.kind) ? null : '' };
    this.data.solidCobaltExplainedFigures = [];
    for (const [id, section] of state.explanations ?? []) {
      if (section.heading.id === item.id) {
        const rule = this.api.definitions(state.items).find(row => row.id === section.result);
        const position = state.items.findIndex(row => row.id === id);
        const name = rule?.value.name ?? 'Figure';
        this.data.solidCobaltExplainedFigures.push({
          label: 'Opened by ' + name + ' in block ' + position
        });
      }
    }
    state.blockEdit = { item, index, offset: state.range?.end ?? 0 };
    const inputs = new Map();
    for (const mark of item.value.annotations ?? []) {
      const field = this.api.binding(mark.tag);
      if (field) {
        inputs.set('urn:uuid:' + field.id, field.name);
      }
    }
    const options = [{ label: 'All named numbers' }];
    for (const [id, label] of inputs) {
      options.push({ id, label });
    }
    if (item.readerInput && !inputs.has(item.readerInput)) {
      options.push({ id: item.readerInput, label: 'Missing number' });
    }
    this.data.solidCobaltFieldOptions = options;
    form.elements.readerInputs.checked = Boolean(item.readerInputs || item.readerInput);
    form.elements.pageBreak.checked = Boolean(item.pageBreak);
    if (!isPassage(item.kind)) {
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(dialog);
    }
    const limit = previousLevel(state.items, index) + 1;
    this.data.solidCobaltLevels = Array.from({ length: limit + 1 }, (_, level) =>
      ({ label: level ? 'Heading ' + level : 'Paragraph' }));
    await this.binding.whenIdle();
    form.elements.readerField.selectedIndex = Math.max(0,
      options.findIndex(option => option.id === item.readerInput));
    form.elements.level.selectedIndex = item.level ?? 0;
    await this.actions.solidCobaltBlockOptions(form, item.paragraph);
    return this.actions.solidOpenDialog(dialog);
  },
  solidCobaltShift(button, step) {
    const form = button.form;
    const fields = form.elements;
    fields.level.selectedIndex += Number(step);
    return this.actions.solidCobaltBlockOptions(form);
  },
  async solidCobaltApplyBlock(form) {
    const state = this.runtime;
    const { item, index, offset } = state.blockEdit;
    const fields = form.elements;
    const level = fields.level.selectedIndex;
    const style = this.data.solidCobaltBlockStyles[fields.paragraph.selectedIndex];
    const pageBreak = fields.pageBreak.checked;
    await this.actions.solidCloseDialog(form.closest('dialog'));
    if (state.items?.[index] !== item || state.busy || (isPassage(item.kind) && !style)) {
      return;
    }
    const items = isPassage(item.kind)
      ? setLevel(state.items, index, level) : state.items.slice();
    const changed = { ...items[index] };
    items[index] = changed;
    delete changed.readerInputs;
    delete changed.readerInput;
    if (isPassage(item.kind) && fields.readerInputs.checked) {
      const option = this.data.solidCobaltFieldOptions[fields.readerField.selectedIndex];
      if (option?.id) {
        changed.readerInput = option.id;
      }
      else {
        changed.readerInputs = true;
      }
    }
    delete changed.pageBreak;
    delete changed.paragraph;
    if (pageBreak) {
      changed.pageBreak = true;
    }
    if (isPassage(item.kind) && style.name && style.name !== 'body') {
      changed.paragraph = style.name;
    }
    if (!this.api.sameValue(items, state.items)) {
      this.actions.solidCobaltStructure(items, item.id, offset, offset);
    }
    else {
      this.actions.solidCobaltPlace(item.id, offset);
    }
  }
};

export async function blockOptions(form, selected) {
  const fields = form.elements;
  const level = fields.level.selectedIndex;
  fields.outdent.disabled = level < 2;
  fields.indent.disabled = !level || level === fields.level.length - 1;
  // The list stays mounted when only the level changes. Otherwise a late
  // list refresh can overwrite the author's next choice of style.
  const draft = this.runtime.blockEdit;
  const heading = level > 0;
  if (draft.heading === heading) {
    return;
  }
  draft.heading = heading;
  const rules = readStyles(this.runtime.items[0].stylesheet);
  const options = styleOptions(rules).filter(style => style.heading === heading);
  if (level) {
    options.unshift({ label: 'Automatic by level', name: '' });
  }
  this.data.solidCobaltBlockStyles = options;
  await this.binding.whenIdle();
  fields.paragraph.selectedIndex = Math.max(0,
    options.findIndex(option => option.name === selected));
}
