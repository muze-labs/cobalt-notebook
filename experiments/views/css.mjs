import { parser } from '@lezer/css';
import { classHighlighter, highlightTree } from '@lezer/highlight';

// Each named section belongs to one Markdown block in the native guide.
const heading = /^\/\* ([a-z]+)\.css \*\//m;
export function sections(css) {
  const result = new Map();
  for (const part of css.split(/\n(?=\/\* [a-z]+\.css \*\/)/)) {
    const name = part.match(heading)?.[1];
    if (!name || result.has(name)) {
      throw new Error('css: Keep each file heading exactly once.');
    }
    result.set(name, part);
  }
  return result;
}

export function rewrite(markdown, parts) {
  return markdown.replace(/^```css\n([\s\S]*?)\n```$/gm, (fence, css) => {
    const name = css.match(heading)?.[1];
    return parts.has(name) ? '```css\n' + parts.get(name) + '\n```' : fence;
  });
}

export { validate } from '../../src/blocks/css-syntax.mjs';

// Construct a separate, scoped stylesheet for each pane. Never insert
// source as HTML. The installed page also denies external loads by CSP.
export function previewSheet(css, pane) {
  const sheet = new CSSStyleSheet();
  const scope = '@scope ( #' + pane + ' ) to (.cn-code, .cn-live, .cn-edit)';
  sheet.replaceSync(scope + ' {\n' + css.replaceAll(':root', ':scope') + '\n}');
  if (sheet.cssRules.length !== 1 || !(sheet.cssRules[0] instanceof CSSScopeRule)) {
    throw new Error('The stylesheet must stay inside the notebook.');
  }
  return sheet;
}

// Highlight the plain text mirror without replacing the input or its
// selection. The browser continues to own editing, IME and undo.
export function highlight(pre, name) {
  if (!CSS.highlights || !pre.firstChild) {
    return;
  }
  const groups = new Map();
  const text = pre.firstChild;
  highlightTree(parser.parse(text.data), classHighlighter, (from, to, classes) => {
    const token = classes.split(' ')[0];
    const range = new StaticRange({
      startContainer: text, startOffset: from, endContainer: text, endOffset: to
    });
    if (!groups.has(token)) {
      groups.set(token, []);
    }
    groups.get(token).push(range);
  });
  for (const [token, ranges] of groups) {
    CSS.highlights.set(name + '-' + token, new Highlight(...ranges));
  }
}
