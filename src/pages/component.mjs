import { localSource } from '../calculation/records.mjs';
import { newerDesign } from './template.mjs';

// This import carries plain text only. Installed code has its own pin.
// Ignore other changes to the guide, including edits to JavaScript.
export async function checkComponent(app, title) {
  const { documents, layoutEdit, host } = app.runtime;
  const data = app.data;
  data.solidCobaltComponentInfo = { hidden: title.componentTarget ? null : '' };
  data.solidCobaltComponentUpdate = { hidden: '' };
  if (!title.componentTarget || documents.owner !== host.selectedWebId) {
    return;
  }
  const link = {
    target: title.componentTarget,
    at: title.captionRevision ?? title.componentRevision
  };
  const current = () => app.runtime.layoutEdit === layoutEdit &&
    app.runtime.documents === documents && documents.owner === host.selectedWebId;
  const label = title.renameCaption ?? 'Rename';
  data.solidCobaltComponentStatus = 'Style Guide · Rename action “' + label + '”';
  try {
    const { book, step } = await localSource(documents, link);
    if (!current()) {
      return;
    }
    const next = newerDesign(book, step.id);
    const files = next?.blocks?.[0]?.sourceFiles;
    const field = files?.find(file => file.name === 'rename-label');
    const caption = field?.text.trim();
    if (!field || caption === label) {
      return;
    }
    if (!caption || caption.length > 40 || /[\r\n]/.test(caption)) {
      data.solidCobaltComponentStatus += ' · Expected one line of up to 40 characters.';
      return;
    }
    layoutEdit.caption = { renameCaption: caption, captionRevision: next.id };
    data.solidCobaltComponentStatus += ' → “' + caption + '”';
    data.solidCobaltComponentUpdate = { hidden: null };
  }
  catch {
    if (current()) {
      data.solidCobaltComponentStatus += ' · Using the saved label offline.';
    }
  }
}
