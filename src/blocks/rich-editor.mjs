import { binding, resultBinding, resultStep } from '../calculation/values.mjs';
import {
  edit, insertText, splitFragment, deleteRange, addAnnotation, getNextOrder, defaultRegistry,
  createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
} from '@muze-labs/cobalt-rich-text-note';

// The host's formatting and clipboard commands use these public adapters.
export const api = {
  fragmentEdit: { insertText, splitFragment, deleteRange, addAnnotation, getNextOrder },
  defaultRegistry, createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
};

export function mount(row, item) {
  const field = row.querySelector('.muze-solid-notebook-editor');
  for (const { tag } of item.value.annotations) {
    const result = resultBinding(tag);
    const value = result || binding(tag);
    if (value) {
      defaultRegistry.register({ name: 'solidValue-' + (value.instance ?? value.id),
        // The generated result inherits styles only inside the formatting
        // tags. Editable numbers can contain partial emphasis themselves.
        tag, priority: result ? 40 : 5 });
    }
  }
  const editor = edit(field, structuredClone(item.value));
  editor.horizontalOffset = (offset, key) => resultStep(editor.fragment, offset, key);
  return editor;
}
