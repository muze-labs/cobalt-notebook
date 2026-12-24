import { marginFunctions } from './placement.mjs';
import { offeredFormats, pageFormat } from './formats.mjs';
import { localSource } from '../calculation/records.mjs';

// A newer sibling is a different proposal. Only offer the current
// branch's kept tip if the pinned revision lies on its path.
export function newerDesign(book, pinned) {
  const latest = book.working
    ? book.revisions.get(book.current.parent) : book.current;
  let step = latest;
  while (step && step.id !== pinned) {
    step = book.revisions.get(step.parent);
  }
  if (step && latest.id !== pinned) {
    return latest;
  }
}

// A derived notebook retains block identities. Follow only presentation
// sources already present in all three revisions. Data belongs to the guide.
export function updatePresentation(items, original, incoming) {
  const sources = blocks => new Map(blocks.filter(item =>
    item.kind === 'design' && item.presentation).map(item => [item.id, item]));
  const before = sources(original);
  const after = sources(incoming);
  let result;
  for (const [index, item] of items.entries()) {
    const prior = before.get(item.id);
    const next = after.get(item.id);
    if (!item.presentation || !prior || !next) {
      continue;
    }
    for (const part of ['text', 'css']) {
      const proposed = next.value[part];
      if (proposed === prior.value[part] || proposed === item.value[part]) {
        continue;
      }
      if (item.value[part] !== prior.value[part]) {
        const field = part === 'text' ? 'HTML' : 'CSS';
        throw new Error('Both guides changed the presentation ' + field +
          '. Review the template before updating. Your edits are unchanged.');
      }
      result ??= items.slice();
      const value = { ...result[index].value, [part]: proposed };
      result[index] = { ...item, value };
    }
  }
  return result;
}

function revisionLabel(step) {
  return step.sequence ? 'revision ' + step.sequence : step.id.slice(-8);
}

export const templateActions = {
  async solidCobaltCheckTemplate() {
    const { documents, layoutEdit, host } = this.runtime;
    const link = layoutEdit?.link;
    if (!link || documents.owner !== host.selectedWebId) {
      return;
    }
    const request = {};
    layoutEdit.request = request;
    const current = () => layoutEdit === this.runtime.layoutEdit &&
      documents === this.runtime.documents && documents.owner === host.selectedWebId &&
      layoutEdit.request === request;
    const data = this.data;
    const design = this.runtime.items[0];
    const functions = new Set([design.tableLabel, ...marginFunctions(design, 'header'),
      ...marginFunctions(design, 'footer')].filter(Boolean));
    data.solidCobaltTemplateFunctions = functions.size
      ? 'Edit in the template’s Inspector · ' + [...functions].join(', ') : '';
    let source;
    try {
      source = await localSource(documents, link);
    }
    catch {
      if (current()) {
        data.solidCobaltTemplateAddress = { hidden: '', href: null };
        data.solidCobaltTemplateStatus =
          'No unique local copy with this revision. The saved layout still works.' +
          (functions.size ? ' Template functions need the original revision.' : '');
        data.solidCobaltTemplateUpdate = { hidden: '' };
        layoutEdit.candidate = null;
      }
      return;
    }
    if (!current()) {
      return;
    }
    const { copy, book, step } = source;
    layoutEdit.copy = copy.id;
    layoutEdit.original = step;
    data.solidCobaltTemplateAddress =
      this.actions.solidCobaltSourceAddress(link, copy.id);
    const title = step.blocks?.[0].value.text || copy.title;
    data.solidCobaltTemplateName = title + ' · ' + revisionLabel(step);
    const next = newerDesign(book, step.id);
    const available = offeredFormats(next?.blocks?.[0]).length;
    layoutEdit.candidate = available ? next : null;
    data.solidCobaltTemplateUpdate = { hidden: available ? null : '' };
    data.solidCobaltTemplateStatus = available
      ? 'Template update available · ' + revisionLabel(next) +
        (next.description ? ' · ' + next.description : '')
      : next ? 'The newer revision offers no page designs.' : '';
  }
};

export const templateCommands = {
  async solidCobaltUpdateTemplate(button) {
    const draft = this.runtime.layoutEdit;
    const next = draft?.candidate;
    if (!next || this.runtime.busy || this.runtime.mounting || this.runtime.composing) {
      return;
    }
    const title = next.blocks[0];
    const fields = button.form.elements;
    const size = pageFormat(draft.formats[fields.format.selectedIndex]);
    const formats = offeredFormats(title);
    const sheet = formats.find(value => pageFormat(value) === size)
      ?? (formats.includes(title.stylesheet) ? title.stylesheet : formats[0]);
    if (!sheet) {
      this.data.solidCobaltTemplateStatus = 'No matching design in this revision.';
      return;
    }
    const rules = this.api.readStyles(sheet);
    const missing = this.runtime.items.find(item => item.paragraph &&
      !Object.hasOwn(rules, item.paragraph));
    if (missing) {
      this.data.solidCobaltTemplateStatus =
        'This design is missing a style used here · ' + missing.paragraph;
      return;
    }
    try {
      draft.presentation = updatePresentation(this.runtime.items,
        draft.original.blocks, next.blocks);
    }
    catch (error) {
      this.data.solidCobaltTemplateStatus = error.message;
      return;
    }
    // Change the pin and layout together. Placement functions resolve at
    // that pin. The client's body, values and local definitions stay intact.
    draft.request = null;
    draft.candidate = null;
    draft.link.at = next.id;
    draft.formats = formats;
    draft.rules = rules;
    draft.running = title;
    fields.numbered.checked = Boolean(title.numbered);
    this.data.solidCobaltTemplateStatus = '';
    this.data.solidCobaltTemplateUpdate = { hidden: '' };
    this.actions.solidCobaltChangeLayout(button.form, button, sheet);
    if (draft !== this.runtime.layoutEdit) {
      return;
    }
    this.actions.solidCobaltCheckTemplate();
    await this.actions.solidCobaltFormatChoices(draft.formats);
    if (draft !== this.runtime.layoutEdit) {
      return;
    }
    fields.format.selectedIndex = draft.formats.indexOf(sheet);
    fields.format.focus();
  }
};
