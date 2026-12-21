import { render } from '@muze-labs/cobalt-rich-text-note';

// Doubled braces quote one field, including a literal function name.
const field = /\{(?:pages?|section|=[A-Za-z_][A-Za-z_0-9]{0,63})\}/;
export const runningFields = new RegExp('\\{' + field.source + '\\}|' + field.source, 'g');

function expand(token, page, pages, section, label) {
  if (token.startsWith('{{')) {
    return token.slice(1, -1);
  }
  if (token.startsWith('{=')) {
    return label(token.slice(2, -1));
  }
  if (token === '{section}') {
    return section;
  }
  return String(token === '{page}' ? page : pages);
}

export function cellFragment(cell) {
  return { text: cell.text, annotations: structuredClone(cell.annotations ?? []) };
}

// A number inherits the formatting of its first character. Remap the
// annotation boundaries in text offsets before Cobalt generates markup.
function runningFragment(cell, page, pages, section, label) {
  const fragment = cellFragment(cell);
  if (!cell.fields) {
    return fragment;
  }
  const offsets = [];
  let delta = 0;
  fragment.text = cell.text.replace(runningFields, (token, start) => {
    const value = expand(token, page, pages, section, label);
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

export function runningContent(cell, page, pages, section = '', label = name => '[' + name + ']') {
  const fragment = runningFragment(cell, page, pages, section, label);
  return { text: fragment.text, html: render(fragment) };
}
