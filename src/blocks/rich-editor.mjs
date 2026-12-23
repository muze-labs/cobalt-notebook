import { mountTextEditor } from './text-editor.mjs';
import { displayFragment } from '../pages/explanations.mjs';
import { binding, resultBinding, resultStep } from '../calculation/values.mjs';
import {
  render, insertText, splitFragment, deleteRange, addAnnotation, getNextOrder, defaultRegistry,
  createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
} from '@muze-labs/cobalt-rich-text-note';

// The host's formatting and clipboard commands use these public adapters.
export const api = {
  fragmentEdit: { insertText, splitFragment, deleteRange, addAnnotation, getNextOrder },
  defaultRegistry, createLinkAnnotationTag, readFragmentsFromClipboard,
  writeFragmentsToClipboard, COBALT_NOTEBOOK_CLIPBOARD_MIME
};

function registeredFragment(item, state) {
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
  return fragment;
}

// Only render validated fragments. A notebook cannot supply its own HTML.
// The title is outside the body and hidden while reading.
export function read(row, item, state, view) {
  const element = row.querySelector('.muze-solid-notebook-editor');
  function setValue(fragment) {
    if (view) {
      view.reading = render(fragment);
    }
  }
  setValue(registeredFragment(item, state));
  return {
    element, setValue,
    getType: () => 'reading',
    getSelection: () => null,
    isComposing: () => false,
    destroy() {}
  };
}

export function mount(row, item, state) {
  const field = row.querySelector('.muze-solid-notebook-editor');
  const editor = mountTextEditor(field, registeredFragment(item, state));
  editor.horizontalOffset = (offset, key) => resultStep(editor.fragment, offset, key);
  return editor;
}
