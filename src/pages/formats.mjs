import { customStyle, readStyles } from './styles.mjs';

// A guide can use a design without imposing it on the next notebook.
export function offeredFormats(title) {
  return (title?.formats ?? []).filter(sheet =>
    !title.localFormats?.includes(pageFormat(sheet)));
}

export function canUseTemplate(blocks) {
  const title = blocks?.[0];
  return Boolean(title?.formats && (offeredFormats(title).length ||
    blocks.some(item => item.kind === 'design' && !item.presentation &&
      item.value.css.trim() && !item.value.css.trimStart().startsWith('@import'))));
}

// Each format is a complete, validated sheet. Switching paper must not
// leave a paragraph using a style which exists only in another format.
export function pageFormat(sheet) {
  const page = readStyles(sheet)['@page'];
  const [size] = page.size.split(' ');
  if (size === 'auto') {
    return 'Continuous';
  }
  return size === 'letter' ? 'Letter' : size;
}

export function checkFormats(sheets, items) {
  const sizes = new Set();
  const custom = Object.keys(readStyles(items[0].stylesheet)).filter(customStyle);
  for (const sheet of sheets) {
    const size = pageFormat(sheet);
    if (sizes.has(size)) {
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

// A page in Sources edits the same saved sheet as Document settings.
// Replacing one format must not select it or change what gets offered.
export function replacePageSource(items, original, text) {
  const title = { ...items[0] };
  const oldSize = pageFormat(original);
  const size = pageFormat(text);
  if (title.stylesheet === original) {
    title.stylesheet = text;
    const rules = readStyles(text);
    const missing = items.find(row => row.paragraph && !Object.hasOwn(rules, row.paragraph));
    if (missing) {
      throw new Error('pages: Style .' + missing.paragraph + ' is still in use.');
    }
  }
  if (title.formats?.includes(original)) {
    title.formats = title.formats.map(sheet => sheet === original ? text : sheet).sort();
    checkFormats(title.formats, [title]);
    if (oldSize !== size && title.localFormats?.includes(oldSize)) {
      title.localFormats = title.localFormats.map(name => name === oldSize ? size : name).sort();
    }
  }
  return title;
}
