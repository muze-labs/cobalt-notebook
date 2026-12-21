import { customStyle, readStyles } from './styles.mjs';

// Each format is a complete, validated sheet. Switching paper must not
// leave a paragraph using a style which exists only in another format.
export function pageFormat(sheet) {
  const page = readStyles(sheet)['@page'];
  const [size] = page.size.split(' ');
  return size === 'letter' ? 'Letter' : size;
}

export function checkFormats(sheets, items) {
  const sizes = new Set();
  const custom = Object.keys(readStyles(items[0].stylesheet)).filter(customStyle);
  for (const sheet of sheets) {
    const size = pageFormat(sheet);
    if (size === 'auto' || sizes.has(size)) {
      throw new Error('pages: Choose one design per paper size.');
    }
    sizes.add(size);
    const rules = readStyles(sheet);
    const missing = custom.find(name => !Object.hasOwn(rules, name));
    if (missing) {
      throw new Error('pages: Add .' + missing + ' to ' + size + '.');
    }
    const extra = Object.keys(rules).find(name => customStyle(name) &&
      !custom.includes(name));
    if (extra) {
      throw new Error('pages: Only ' + size + ' has .' + extra +
        '. Use the same style names in all formats.');
    }
  }
}

export function rememberFormat(sheets, sheet) {
  const size = pageFormat(sheet);
  const others = sheets.filter(saved => pageFormat(saved) !== size);
  return [...others, sheet].sort();
}
