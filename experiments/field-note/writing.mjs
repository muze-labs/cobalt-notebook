import { RICH_TEXT_NOTE_CHANGE_EVENT } from '@muze-labs/cobalt-rich-text-note';
import { identify } from './paragraphs.mjs';

// A review editor uses the same paragraph rules on a private fragment.
// Only the live editor records these changes in the notebook's history.
export function watchWriting(element, editor, part, { read, record, finish, applying }) {
  const code = part === 'code';
  const controller = new AbortController();
  const { signal } = controller;
  let lastEdit;
  let pending;
  function separate() {
    finish();
    lastEdit = undefined;
    pending = undefined;
  }
  element.addEventListener('blur', separate, { signal });
  element.addEventListener('pointerdown', separate, { signal });
  element.addEventListener('keydown', event => {
    const typingKey = event.key.length === 1 ||
      ['Shift', 'Backspace', 'Delete', 'Unidentified'].includes(event.key);
    if (!typingKey || event.ctrlKey || event.metaKey) {
      separate();
    }
    if (event.key === 'Enter' && !event.isComposing) {
      pending = { before: editor.getSelection()?.start, soft: event.shiftKey };
    }
  }, { capture: true, signal });
  // Cobalt can handle clipboard and keyboard actions directly, before
  // the browser sends beforeinput. Only group known text operations.
  function clipboard() {
    separate();
    pending = { before: editor.getSelection()?.start };
  }
  element.addEventListener('cut', clipboard, { capture: true, signal });
  element.addEventListener('paste', clipboard, { capture: true, signal });
  element.addEventListener('compositionstart', separate, { capture: true, signal });
  element.addEventListener('beforeinput', event => {
    const selection = editor.getSelection();
    const typing = !event.isComposing && [
      'insertText', 'deleteContentBackward', 'deleteContentForward'
    ].includes(event.inputType);
    if (!selection || selection.start !== selection.end) {
      separate();
    }
    pending = { before: selection?.start, typing,
      soft: event.inputType === 'insertLineBreak' };
  }, { capture: true, signal });
  element.addEventListener(code ? 'input' : RICH_TEXT_NOTE_CHANGE_EVENT, () => {
    if (applying()) {
      return;
    }
    const now = performance.now();
    const before = pending?.before;
    const after = editor.getSelection()?.end;
    const value = editor.getValue();
    if (part === 'opening' || part === 'ending') {
      const previous = read();
      const structural = identify(part, previous, value, before, after, pending?.soft);
      if (value.paragraphs) {
        editor.fragment.paragraphs = value.paragraphs;
      }
      if (structural) {
        separate();
      }
    }
    const combine = pending?.typing && lastEdit && before === lastEdit.after &&
      now - lastEdit.time < 3000;
    lastEdit = pending?.typing ? { time: now, after } : undefined;
    pending = undefined;
    record(part, value, combine, { before, after });
  }, { signal });
  return () => controller.abort();
}
