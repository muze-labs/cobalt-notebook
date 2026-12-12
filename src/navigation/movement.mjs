// A view owns movement inside its surface. Only an explicit exit asks
// the notebook to find a neighbour. Remember the initial x across short lines.
export function connectViews(container, views) {
  let desiredX;
  let composing = false;
  function reset() {
    desiredX = undefined;
  }
  container.addEventListener('pointerdown', reset);
  container.addEventListener('beforeinput', reset);
  container.addEventListener('compositionstart', () => {
    composing = true;
    reset();
  });
  container.addEventListener('compositionend', () => {
    composing = false;
  });
  window.addEventListener('resize', reset);
  container.addEventListener('focusout', event => {
    if (!container.contains(event.relatedTarget)) {
      reset();
    }
  });
  container.addEventListener('keydown', event => {
    const { key } = event;
    if (composing || event.defaultPrevented || event.isComposing ||
        event.keyCode === 229 ||
        event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ||
        !key.startsWith('Arrow')) {
      reset();
      return;
    }
    const index = views.findIndex(view => view.element.contains(event.target));
    const source = views[index];
    if (!source) {
      return;
    }
    const vertical = key === 'ArrowUp' || key === 'ArrowDown';
    if (vertical) {
      desiredX ??= source.caretX();
    }
    else {
      reset();
    }
    const action = source.move(key, desiredX);
    if (action === 'exit') {
      const backward = key === 'ArrowUp' || key === 'ArrowLeft';
      const next = views[index + (backward ? -1 : 1)];
      if (!next) {
        return;
      }
      next.enter(key, desiredX);
    }
    else if (action !== 'moved') {
      return;
    }
    event.preventDefault();
    document.activeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}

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

export function imageView(element) {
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
