import { runningText } from './counters.mjs';
import { validLevels } from '../blocks/sections.mjs';

const headings = ['heading', 'subheading', 'h3', 'h4', 'h5', 'h6'];
export const styles = ['body', 'quote', 'caption', ...headings];

export function customStyle(name) {
  return /^[ph]-[A-Za-z][A-Za-z0-9-]{0,39}$/.test(name);
}

export function headingStyle(name) {
  return headings.includes(name) || name.startsWith('h-');
}

export function styleName(item) {
  if (item?.paragraph) {
    return item.paragraph;
  }
  return item?.level ? headings[Math.min(item.level, 6) - 1] : 'body';
}

export function styleOptions(rules) {
  return Object.keys(rules).filter(name => name !== '@page').map(name => {
    const level = headings.indexOf(name) + 1;
    const label = level ? 'Heading ' + level
      : customStyle(name) ? name.slice(2).replaceAll('-', ' ')
      : name[0].toUpperCase() + name.slice(1);
    return { name, label, heading: headingStyle(name) };
  });
}

export function validLayout(items) {
  const rules = readStyles(items[0].stylesheet);
  return validLevels(items) && items.every(item => !item.paragraph ||
    (Object.hasOwn(rules, item.paragraph) &&
      (item.kind === 'heading' ? headingStyle(item.paragraph)
        : !item.paragraph.startsWith('h-'))));
}

// The same declarations drive the controls, editor, print and saved CSS.
// Never install an author's stylesheet. Rebuild only understood rules so a
// borrowed document cannot select the shell or make network requests.
const captionInk = '#475569';
const base = {
  'font-family': 'serif', 'font-size': '12pt', 'line-height': '1.45',
  'font-weight': 'normal', 'font-style': 'normal', color: '#202733',
  'text-align': 'start', 'margin-bottom': '8pt'
};

export function defaults() {
  return {
    '@page': { size: 'auto', margin: '20mm' },
    body: { ...base },
    heading: { ...base, 'font-size': '24pt', 'font-weight': 'bold',
      'line-height': '1.2', 'margin-bottom': '16pt' },
    subheading: { ...base, 'font-size': '16pt', 'font-weight': 'bold' },
    h3: { ...base, 'font-size': '14pt', 'font-weight': 'bold' },
    h4: { ...base, 'font-weight': 'bold' },
    h5: { ...base, 'font-style': 'italic', 'font-weight': 'bold' },
    h6: { ...base, 'font-style': 'italic' },
    quote: { ...base, 'font-style': 'italic', 'font-size': '14pt' },
    caption: { ...base, 'font-family': 'sans-serif', 'font-size': '10pt',
      color: captionInk }
  };
}

function range(value, unit, min, max) {
  if (!value.endsWith(unit)) {
    return false;
  }
  const number = value.slice(0, value.length - unit.length);
  return /^\d{1,3}(\.\d{1,2})?$/.test(number) &&
    Number(number) >= min && Number(number) <= max;
}

const checks = {
  'font-family': value => ['serif', 'sans-serif', 'system-ui', 'monospace',
    'Georgia', 'Arial', 'Verdana', 'Times New Roman', 'Alegreya Sans', 'Quicksand'].includes(value),
  'font-size': value => range(value, 'pt', 8, 72),
  'font-weight': value => ['normal', 'bold', '400', '700'].includes(value),
  'font-style': value => ['normal', 'italic'].includes(value),
  'line-height': value => range(value, '', 1, 3),
  color: value => /^#[a-f0-9]{6}$/i.test(value),
  'text-align': value => ['start', 'center', 'end', 'justify', 'left', 'right'].includes(value),
  'margin-bottom': value => range(value, 'pt', 0, 72),
  'letter-spacing': value => range(value, 'pt', 0, 8),
  'text-indent': value => range(value, 'mm', 0, 40),
  'text-transform': value => ['none', 'uppercase', 'lowercase', 'capitalize'].includes(value)
};
const paperChecks = {
  size: value => value === 'auto' || /^(A4|A5|letter) (portrait|landscape)$/.test(value),
  margin: value => range(value, 'mm', 10, 40)
};

export function readStyles(css) {
  const rules = defaults();
  if (css === undefined) {
    return rules;
  }
  const found = new Set();
  for (const part of css.trim().split('}')) {
    if (!part.trim()) {
      continue;
    }
    const match = /^\s*(@page|\.[a-zA-Z0-9-]+)\s*\{([^{}]*)$/.exec(part);
    const name = match?.[1].replace(/^\./, '');
    if (customStyle(name)) {
      rules[name] = { ...base };
    }
    if (!Object.hasOwn(rules, name) || found.has(name)) {
      throw new Error('pages: Use @page or a named paragraph style once per rule.');
    }
    found.add(name);
    const allowed = name === '@page' ? paperChecks : checks;
    for (const declaration of match[2].split(';')) {
      if (!declaration.trim()) {
        continue;
      }
      const [key, value, extra] = declaration.split(':').map(word => word.trim());
      if (!value || extra !== undefined || !Object.hasOwn(allowed, key) ||
          !allowed[key](value)) {
        throw new Error('pages: Check ' + name + ' · ' + declaration.trim());
      }
      rules[name][key] = value;
    }
  }
  if (!css.trim().endsWith('}') || css.split('}').length !== found.size + 1) {
    throw new Error('pages: Check the closing braces.');
  }
  return rules;
}

export function declarations(rule) {
  return Object.entries(rule).map(([field, value]) =>
    field + ': ' + value + ';').join('\n  ');
}

// Only adapt the built-in inks on screen. Saved CSS keeps literal colours.
export function editorDeclarations(rule) {
  const ink = rule.color.toLowerCase();
  if (ink === base.color || ink === captionInk) {
    return declarations({ ...rule, color: 'light-dark(' + ink + ', currentColor)' });
  }
  return declarations(rule);
}

export function writeStyles(rules) {
  return Object.entries(rules).map(([name, rule]) =>
    (name === '@page' ? name : '.' + name) +
    ' {\n  ' + declarations(rule) + '\n}').join('\n\n');
}

export function paperSize(page) {
  // With auto the browser chooses the paper at print time. The editor
  // has no fixed width or height until the author chooses a size.
  if (page.size === 'auto') {
    return null;
  }
  const [size, orientation] = page.size.split(' ');
  const [short, long] = { A4: [210, 297], A5: [148, 210],
    letter: [215.9, 279.4] }[size];
  const portrait = orientation === 'portrait';
  return { width: portrait ? short : long, height: portrait ? long : short,
    margin: parseFloat(page.margin) };
}

// Hex escapes keep quotes, newlines and markup inside generated CSS strings.
function quoted(text = '') {
  return '"' + Array.from(text, char =>
    '\\' + char.codePointAt(0).toString(16) + ' ').join('') + '"';
}

export function printRule(page, title) {
  // A template can have more cells than CSS page margin boxes.
  // Reserve the entire sheet for its own rows and measured breaks.
  if (page.size !== 'auto' && (title.headerCells || title.footerCells)) {
    return '@page { size: ' + page.size + '; margin: 0; }';
  }
  const content = side => runningText(title, side,
    ' counter(page) ', ' counter(pages) ', quoted);
  return '@page { ' + declarations(page) +
    ' @top-left { font: 9pt sans-serif; content: ' + content('header') + '; }' +
    ' @bottom-left { font: 9pt sans-serif; content: ' + content('footer') + '; }' +
    ' @bottom-right { font: 9pt sans-serif; content: ' +
    (title.numbered ? 'counter(page)' : 'none') + '; } }';
}
