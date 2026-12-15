import {
  edit, defaultRegistry, createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
} from '@muze-labs/cobalt-rich-text-note';

// The host's formatting and clipboard commands use these public adapters.
export const api = {
  defaultRegistry, createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
};

export function mount(row, item) {
  const field = row.querySelector('.muze-solid-notebook-editor');
  return edit(field, structuredClone(item.value));
}
