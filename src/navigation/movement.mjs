export function textView(element, editor) {
  return {
    element,
    caretX() {
      return editor.getCaretClientRect()?.left;
    },
    move(key, x) {
      const selection = editor.getSelection();
      if (!selection || selection.start !== selection.end || editor.isComposing?.()) {
        return;
      }
      if ((key === 'ArrowLeft' && selection.start === 0) ||
          (key === 'ArrowRight' && selection.end === editor.getLength()) ||
          (key === 'ArrowUp' && editor.isCaretOnFirstVisualLine()) ||
          (key === 'ArrowDown' && editor.isCaretOnLastVisualLine())) {
        return 'exit';
      }
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const destination = editor.horizontalOffset?.(selection.start, key);
        if (destination !== undefined) {
          editor.focus(destination);
          return 'moved';
        }
      }
      // Crossing into a short line resets the browser's preferred column.
      // Carry the original x until the writer changes direction or edits.
      if (x !== undefined) {
        const rect = editor.getCaretClientRect();
        if (rect) {
          const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
          const step = key === 'ArrowUp' ? -lineHeight : lineHeight;
          const y = rect.top + rect.height / 2 + step;
          const destination = editor.getOffsetAtPoint(x, y);
          if (destination !== selection.start) {
            editor.focus(destination);
            return 'moved';
          }
        }
      }
    },
    enter(key, x) {
      const backward = key === 'ArrowLeft' || key === 'ArrowUp';
      const edge = backward ? editor.getLength() : 0;
      if (x !== undefined && editor.getLength()) {
        const rect = editor.getCaretClientRect(edge);
        if (rect) {
          editor.focusNearestPoint(x, rect.top + rect.height / 2);
          return;
        }
      }
      editor.focus(edge);
    }
  };
}

export function readOnlyView(element) {
  return {
    element,
    caretX() {
      const rect = element.getBoundingClientRect();
      return rect.left + rect.width / 2;
    },
    move() {
      return 'exit';
    },
    enter() {
      element.focus();
    }
  };
}
