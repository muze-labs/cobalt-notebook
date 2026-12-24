import { autoGrow, editCodeNote } from '@muze-labs/cobalt-code-note';

export function mount(row, item, state) {
  const editor = mountSource(row.querySelector('textarea'), item.value.text, state, item.id);
  const field = editor.element;
  const fn = item.value.isFunction;
  field.setAttribute('aria-label', fn ? 'JavaScript function' : 'JavaScript calculation');
  field.placeholder = fn ? 'function(hours) { return hours * $.rate }' : 'return $.hours * 100';
  editor.disclosure = row.querySelector('.solid-cobalt-disclosure');
  const code = editor.getValue;
  editor.getValue = () => ({ ...item.value, text: code().text });
  return editor;
}

export function mountSource(field, text, state, id, readOnly = state.reader) {
  const editor = editCodeNote(field, { text },
    { className: 'solid-cobalt-source' });
  field.readOnly = Boolean(readOnly);
  field.wrap = 'soft';
  if (!readOnly) {
    field.setAttribute('aria-description',
      'Tab indents. Shift+Tab outdents. Press Escape then Tab or Shift+Tab to leave.');
  }
  // The code note measures before soft wrapping and can mount hidden.
  editor.fit = () => autoGrow(field);
  if (state.modes.get(id) === 'edit') {
    editor.fit();
  }
  // The inspector changes the available width without a window resize.
  // Ignore height changes caused by autoGrow itself.
  let width = field.clientWidth;
  const size = new ResizeObserver(() => {
    if (field.clientWidth && field.clientWidth !== width) {
      width = field.clientWidth;
      editor.fit();
    }
  });
  size.observe(field);
  const destroy = editor.destroy;
  editor.destroy = () => {
    size.disconnect();
    destroy();
  };
  editor.isComposing = () => state.composing === id;
  return editor;
}

export function project() {
  return { source: { hidden: null }, rendered: { hidden: '' } };
}
