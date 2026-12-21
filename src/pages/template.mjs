import { marginFunctions } from './placement.mjs';
import { pageFormat } from './formats.mjs';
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
    data.solidCobaltTemplateAddress =
      this.actions.solidCobaltSourceAddress(link, copy.id);
    const title = step.blocks?.[0].value.text || copy.title;
    data.solidCobaltTemplateName = title + ' · ' + revisionLabel(step);
    const next = newerDesign(book, step.id);
    const available = next?.blocks?.[0].formats;
    layoutEdit.candidate = available ? next : null;
    data.solidCobaltTemplateUpdate = { hidden: available ? null : '' };
    data.solidCobaltTemplateStatus = available
      ? 'Template update available · ' + revisionLabel(next) +
        (next.description ? ' · ' + next.description : '')
      : next ? 'The newer revision has no saved designs.' : '';
  }
};

export const templateCommands = {
  async solidCobaltUpdateTemplate(button) {
    const draft = this.runtime.layoutEdit;
    const next = draft?.candidate;
    if (!next || this.runtime.busy || this.runtime.mounting) {
      return;
    }
    const title = next.blocks[0];
    const fields = button.form.elements;
    const size = pageFormat(draft.formats[fields.format.selectedIndex]);
    const sheet = title.formats.find(value => pageFormat(value) === size)
      ?? title.stylesheet;
    if (!title.formats.includes(sheet)) {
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
    // Change the pin and layout together. Placement functions resolve at
    // that pin. The client's body, values and local definitions stay intact.
    draft.request = null;
    draft.candidate = null;
    draft.link.at = next.id;
    draft.formats = title.formats;
    draft.rules = rules;
    draft.running = title;
    fields.numbered.checked = Boolean(title.numbered);
    this.data.solidCobaltTemplateStatus = '';
    this.data.solidCobaltTemplateUpdate = { hidden: '' };
    this.actions.solidCobaltChangeLayout(button.form, button, sheet);
    this.actions.solidCobaltCheckTemplate();
    await this.actions.solidCobaltFormatChoices(draft.formats);
    if (draft !== this.runtime.layoutEdit) {
      return;
    }
    fields.format.selectedIndex = draft.formats.indexOf(sheet);
    fields.format.focus();
  }
};
