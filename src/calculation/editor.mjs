import { autoGrow, editCodeNote } from '@muze-labs/cobalt-code-note';

export function mount(row, item, state) {
  const field = row.querySelector('textarea');
  const editor = editCodeNote(field, { text: item.value.text },
    { className: 'solid-cobalt-source' });
  const fn = item.value.isFunction;
  field.setAttribute('aria-label', fn ? 'JavaScript function' : 'JavaScript calculation');
  field.placeholder = fn ? 'function(hours) { return hours * $.rate }' : 'return $.hours * 100';
  field.wrap = 'soft';
  // The code note measures before soft wrapping and can mount hidden.
  editor.fit = () => autoGrow(field);
  if (state.modes.get(item.id) === 'edit') {
    editor.fit();
  }
  editor.isComposing = () => state.composing === item.id;
  editor.disclosure = row.querySelector('.solid-cobalt-disclosure');
  const code = editor.getValue;
  editor.getValue = () => ({ ...item.value, text: code().text });
  return editor;
}

export function project() {
  return { source: { hidden: null }, rendered: { hidden: '' } };
}
