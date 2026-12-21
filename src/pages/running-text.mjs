import { render } from '@muze-labs/cobalt-rich-text-note';
import { expandFields } from './counters.mjs';

export function cellFragment(cell) {
  return { text: cell.text, annotations: structuredClone(cell.annotations ?? []) };
}

// A number inherits the formatting of its first character. Remap the
// annotation boundaries in text offsets before Cobalt generates markup.
function runningFragment(cell, page, pages) {
  const fragment = cellFragment(cell);
  if (!cell.fields) {
    return fragment;
  }
  const offsets = [];
  let delta = 0;
  fragment.text = cell.text.replace(/\{\{pages?\}\}|\{pages?\}/g, (token, start) => {
    const value = expandFields(token, true, page, pages);
    const end = start + token.length;
    delta += value.length - token.length;
    offsets.push({ start, end, delta });
    return value;
  });
  function offset(position) {
    let shift = 0;
    for (const change of offsets) {
      if (position <= change.start) {
        break;
      }
      if (position <= change.end) {
        return change.end + change.delta;
      }
      shift = change.delta;
    }
    return position + shift;
  }
  for (const mark of fragment.annotations) {
    mark.range = mark.range.map(offset);
  }
  return fragment;
}

export function runningContent(cell, page, pages) {
  const fragment = runningFragment(cell, page, pages);
  return { text: fragment.text, html: render(fragment) };
}
