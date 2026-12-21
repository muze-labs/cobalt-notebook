import { isPageValue } from '../pages/counters.mjs';
import { isPassage } from '../blocks/sections.mjs';
import { binding, resultBinding, resultMarker, resultTag } from './values.mjs';

// Other Cobalt editors can read ordinary rich fragments. Keep Notebook's
// live references separate so those editors receive the visible text.
const format = 'application/x-muze-cobalt-results+json';

function copyPassage(fragment, inline, pages) {
  const { text } = fragment;
  const annotations = [];
  const results = [];
  const figures = new Map();
  for (const mark of fragment.annotations) {
    const result = resultBinding(mark.tag);
    if (result) {
      const value = isPageValue(result.id) ? pages['r' + result.instance]
        : inline['r' + result.id];
      figures.set(mark.range[0], value?.['data-result'] ?? '');
      results.push({ offset: mark.range[0], id: result.id });
    }
    else if (!binding(mark.tag)) {
      annotations.push(mark);
    }
  }
  // An editable number in a wider selection contributes its digits.
  // Never send a definition, a command or the formula to the clipboard.
  const plain = text.replaceAll(resultMarker, (marker, offset) =>
    figures.get(offset) ?? marker);
  return { plain, passage: { text, annotations, results } };
}

export function pastePassages(payload, entries, api) {
  const available = new Set(entries.filter(entry => entry.kind !== 'number')
    .map(entry => entry.id));
  const fragments = [];
  for (const passage of payload) {
    const data = api.validateFragment(passage);
    const seen = new Set();
    for (const { id, offset } of passage.results) {
      if (!Number.isSafeInteger(offset) || data.text[offset] !== resultMarker ||
          seen.has(offset) || typeof id !== 'string') {
        throw new Error('clipboard: Invalid result position.');
      }
      if (!isPageValue(id) && !available.has('urn:uuid:' + id)) {
        return;
      }
      seen.add(offset);
      api.fragmentEdit.addAnnotation(data, [offset, offset + 1],
        resultTag(id, crypto.randomUUID()));
    }
    fragments.push({ type: 'cobalt.rich-text', data });
  }
  return fragments;
}

export function resultClipboard(event, point) {
  const clipboard = event.clipboardData;
  const state = this.runtime;
  const { controller, documents } = state;
  const editor = state.editors.get(state.active);
  const range = editor.getSelection();
  const selected = controller.hasSelection();
  const prose = isPassage(state.rows[point.noteIndex]?.kind);
  if (!clipboard || !prose) {
    return false;
  }
  // Shift+Arrow and mouse drags belong to the controller. Touch handles
  // and Select All can instead leave a native selection in one editor.
  function useSelection() {
    if (!selected && range && range.start < range.end) {
      controller.selectRange({ ...point, offset: range.start },
        { ...point, offset: range.end });
    }
  }
  if (event.type === 'paste') {
    const raw = clipboard.getData(format);
    if (!raw) {
      return false;
    }
    const { copy, passages } = JSON.parse(raw);
    if (!copy || copy !== documents.id) {
      return false;
    }
    const entries = this.api.insertable(state.items);
    const fragments = pastePassages(passages, entries, this.api);
    if (!fragments?.length) {
      return false;
    }
    const selection = controller.getOrderedSelection();
    const sameBlock = selection?.start.noteIndex === selection?.end.noteIndex;
    if (sameBlock && !this.api.insertionPoint(state, range)) {
      throw new Error('clipboard: Paste outside a named number.');
    }
    useSelection();
    this.actions.muzeSolidNotebookEdit(() => controller.hasSelection()
      ? controller.replaceSelectionWithFragments(fragments)
      : controller.pasteFragments(point.noteIndex, point.offset, fragments));
    return true;
  }
  let fragments;
  if (selected) {
    fragments = controller.copySelection()?.fragments;
  }
  else if (range && range.start < range.end) {
    fragments = [editor.sliceFragment(range.start, range.end)];
  }
  if (!fragments?.some(({ data }) =>
    data.annotations.some(mark => resultBinding(mark.tag)))) {
    return false;
  }
  const rows = fragments.map(({ data }) => copyPassage(
    data, this.data.solidCobaltInline, this.data.solidCobaltPageValues));
  clipboard.setData('text/plain', rows.map(row => row.plain).join('\n'));
  clipboard.setData(format, JSON.stringify({
    copy: documents.id, passages: rows.map(row => row.passage)
  }));
  if (event.type === 'cut') {
    useSelection();
    this.actions.muzeSolidNotebookEdit(() => controller.deleteSelection());
  }
  return true;
}
