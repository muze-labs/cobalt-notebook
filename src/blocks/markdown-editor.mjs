import { editCodeNote } from '@muze-labs/cobalt-code-note';
import { preview } from './preview.mjs';

export function mount(row, item, state) {
  const field = row.querySelector('textarea');
  const editor = editCodeNote(field, structuredClone(item.value),
    { className: 'solid-cobalt-source' });
  // Code note defaults to its own label and has no composition API.
  field.setAttribute('aria-label', 'Markdown source');
  editor.isComposing = () => state.composing === item.id;
  return editor;
}

export function project(value, mode = 'edit') {
  return {
    edit: { 'aria-pressed': String(mode === 'edit') },
    preview: { 'aria-pressed': String(mode === 'preview') },
    both: { 'aria-pressed': String(mode === 'both') },
    source: { hidden: mode === 'preview' ? '' : null },
    rendered: { hidden: mode === 'edit' ? '' : null },
    lines: mode === 'edit' ? [] : preview(value.text)
  };
}

export function update(row, value, mode) {
  if (mode === 'both') {
    row.lines = preview(value.text);
  }
}

export async function changeView(app, id, mode) {
  const state = app.runtime;
  const editor = state.editors.get(id);
  if (state.busy || !editor || editor.isComposing()) {
    return;
  }
  const range = editor.getSelection();
  const row = app.data.solidCobaltBody.find(entry => entry.id === id);
  state.modes.set(id, mode);
  Object.assign(row, project(editor.getValue(), mode));
  await app.binding.whenIdle();
  if (state.editors.get(id) !== editor || state.modes.get(id) !== mode) {
    return;
  }
  if (mode === 'preview') {
    editor.element.nextElementSibling.focus();
  }
  else {
    editor.focus(range.start, range.end);
  }
}

// Code note measures logical lines. Leave vertical movement inside wrapped
// Markdown to the browser until reaching a document edge.
export function nativeMovement(field, key) {
  if (key !== 'ArrowUp' && key !== 'ArrowDown') {
    return false;
  }
  const height = parseFloat(getComputedStyle(field).lineHeight);
  const lines = field.value.split('\n').length;
  return field.scrollHeight > (Math.max(lines, field.rows) + 1) * height &&
    field.selectionStart !== (key === 'ArrowUp' ? 0 : field.value.length);
}
