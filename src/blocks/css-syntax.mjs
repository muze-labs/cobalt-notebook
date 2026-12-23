import { parser } from '@lezer/css';

// The existing distribution contains vendor fallbacks, @property
// descriptors and one legacy SVG value that Chrome does not support.
const legacy = new Set(['stroke-linejoin: square', '-moz-appearance: none',
  '-moz-appearance: menulist', 'syntax: "*"', 'inherits: false']);
const tokens = new Map([
  ['--ds-button-radius', 'border-radius'], ['--ds-font-heading', 'font-family'],
  ['--cn-ticket', 'color'], ['--ds-primary', 'color'], ['--ds-support', 'color']
]);

// Lezer reads the dot in a qualified layer name as a class selector.
// Adapt just the layer header for parsing. Keep all source offsets and
// pass the original stylesheet to the browser and the notebook.
export function parseStyle(css) {
  const tree = parser.parse(css);
  if (!/@layer\b/i.test(css)) {
    return tree;
  }
  let source = css;
  tree.iterate({
    enter(node) {
      if (node.name !== 'AtKeyword' ||
          css.slice(node.from, node.to).toLowerCase() !== '@layer') {
        return;
      }
      const header = /^[^{};]+(?=[{;])/.exec(css.slice(node.to))?.[0];
      if (!header?.includes('.')) {
        return;
      }
      const end = node.to + header.length;
      const suffix = css[end] === '{' ? '{}' : ';';
      try {
        // Only adapt a layer statement or block header accepted by CSSOM.
        new CSSStyleSheet().insertRule('@layer' + header + suffix);
      }
      catch {
        return;
      }
      source = source.slice(0, node.to) + header.replaceAll('.', '_') + source.slice(end);
    }
  });
  return source === css ? tree : parser.parse(source);
}

export function validate(css) {
  if (css.includes('```') || /@import|@font-face|@namespace|<\/style|\\|url\s*\((?!['"]?data:image\/svg\+xml;base64,)|image-set\s*\(/i.test(css)) {
    throw new Error('Use local CSS without imports, escapes or external resources.');
  }
  function fail(at, reason) {
    throw new Error('Line ' + css.slice(0, at).split('\n').length + ' · ' + reason);
  }
  const tree = parseStyle(css);
  tree.iterate({
    enter(node) {
      if (node.name === 'Comment' && !css.slice(node.from, node.to).endsWith('*/')) {
        fail(node.from, 'Close the comment.');
      }
      if (node.type.isError) {
        fail(node.from, 'Check the CSS syntax.');
      }
      if (node.name !== 'Declaration') {
        return;
      }
      const key = node.node.firstChild;
      const name = css.slice(key.from, key.to);
      const value = css.slice(key.nextSibling?.to ?? key.to, node.to)
        .replace(/!\s*important\s*$/i, '').trim();
      const prop = tokens.get(name) ?? name;
      if (!value || (!CSS.supports(prop, value) && !legacy.has(name + ': ' + value)
          && name !== 'initial-value')) {
        fail(node.from, 'Check the value of ' + name + '.');
      }
    }
  });
  return tree;
}
