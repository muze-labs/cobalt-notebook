import { edit } from '@muze-labs/cobalt-rich-text-note';

// Chrome can recalculate the whole page for each contentEditable change.
// Initialise the existing SimplyFlow field off the page, then restore it
// synchronously before focus and measurement. Never detach a focused field.
export function mountTextEditor(field, fragment) {
  if (!field.isConnected || field.contains(field.ownerDocument.activeElement)) {
    return edit(field, fragment);
  }
  const parent = field.parentNode;
  const next = field.nextSibling;
  field.remove();
  try {
    return edit(field, fragment);
  }
  finally {
    parent.insertBefore(field, next);
  }
}
