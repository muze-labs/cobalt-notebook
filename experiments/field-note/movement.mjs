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
