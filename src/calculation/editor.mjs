import { editCodeNote } from '@muze-labs/cobalt-code-note';

export function mount(row, item, state) {
  const field = row.querySelector('textarea');
  const editor = editCodeNote(field, { text: item.value.text },
    { className: 'solid-cobalt-source' });
  field.setAttribute('aria-label', 'JavaScript calculation');
  field.placeholder = 'return read("hours") * 100';
  field.wrap = 'soft';
  editor.isComposing = () => state.composing === item.id;
  editor.disclosure = row.querySelector('.solid-cobalt-disclosure');
  const code = editor.getValue;
  editor.getValue = () => ({ ...item.value, text: code().text });
  return editor;
}

export function project() {
  return { source: { hidden: null }, rendered: { hidden: '' } };
}
