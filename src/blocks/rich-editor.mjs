import { displayFragment } from '../pages/explanations.mjs';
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

export function mount(row, item, state) {
  const field = row.querySelector('.muze-solid-notebook-editor');
  const fragment = displayFragment(item, state);
  for (const [index, { tag }] of item.value.annotations.entries()) {
    const result = resultBinding(tag);
    const value = result || binding(tag);
    if (value) {
      const displayed = fragment.annotations[index].tag;
      const name = displayed === tag ? 'solidValue-' : 'solidExplanation-';
      defaultRegistry.register({ name: name + (value.instance ?? value.id),
        // The generated result inherits styles only inside the formatting
        // tags. Editable numbers can contain partial emphasis themselves.
        tag: displayed, priority: result ? 40 : 5 });
    }
  }
  const editor = edit(field, fragment);
  editor.horizontalOffset = (offset, key) => resultStep(editor.fragment, offset, key);
  return editor;
}
