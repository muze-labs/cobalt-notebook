// Split a draft copy so the text and table placement share one undo step.
// As with Enter, only the leading fragment keeps a heading's level.
export function tablePosition(items, field, api) {
  const { item, start } = field;
  const index = items.indexOf(item);
  const length = item.value.text.length;
  if (start === length) {
    return index + 1;
  }
  if (start === 0) {
    return index;
  }
  const { before, after } = api.fragmentEdit.splitFragment(item.value, start);
  const paragraph = api.block('prose');
  paragraph.value = after;
  if (item.kind === 'prose' && item.paragraph) {
    paragraph.paragraph = structuredClone(item.paragraph);
  }
  items.splice(index, 1, { ...item, value: before }, paragraph);
  return index + 1;
}
