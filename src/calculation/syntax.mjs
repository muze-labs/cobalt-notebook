import { parser } from '@lezer/javascript';
import { classHighlighter, highlightTree } from '@lezer/highlight';

// These are possible references, including unvisited branches. Never
// evaluate an expression or try to resolve a computed property here.
export function analyse(text, fn = false) {
  const names = new Set();
  const tokens = [];
  const references = [];
  if (text.length > 16000) {
    return { names, references, tokens, problem: 'Code exceeds 16000 characters.', offset: 16000 };
  }
  const prefix = fn ? '(' : '(function () { "use strict";\n';
  const body = fn ? text.trimEnd().replace(/;$/, '') : text;
  const source = prefix + body + (fn ? '\n)' : '\n})()');
  const tree = parser.parse(source);
  const start = prefix.length;
  const end = start + text.length;
  function reference(node, name) {
    names.add(name);
    references.push({ name, from: node.from - start, to: node.to - start });
  }
  let offset;
  let dynamic = false;
  tree.iterate({
    enter(node) {
      if (node.type.isError && offset === undefined) {
        offset = Math.max(0, Math.min(body.length, node.from - start));
      }
      if (node.from < start || node.to > end) {
        return;
      }
      if (node.name === 'MemberExpression') {
        const path = source.slice(node.from, node.to)
          .replace(/\[\s*(['"])([a-z_]\w*)\1\s*\]/gi, '.$2')
          .replace(/\s/g, '');
        const match = /^\$\.([a-z_]\w*(?:\.[a-z_]\w*)?)$/i.exec(path);
        if (match && node.node.parent.name !== 'MemberExpression') {
          reference(node, match[1]);
        }
        else if (!match && (path.startsWith('$[') || path.startsWith('$.'))) {
          dynamic = true;
        }
      }
      if (node.name === 'CallExpression') {
        const literal = /^read\s*\(\s*(['"])([a-z_]\w*)\1\s*\)$/i
          .exec(source.slice(node.from, node.to));
        if (literal) {
          reference(node, literal[2]);
        }
        else if (/^read\s*\(/.test(source.slice(node.from, node.to))) {
          dynamic = true;
        }
      }
    }
  });

  // Preserve all whitespace and plain text between highlighted ranges.
  // Place the marker in the same wrapped line as the first parse error.
  let cursor = 0;
  let marked = false;
  function token(to, kind = '') {
    if (to <= cursor) {
      return;
    }
    const issue = !marked && offset !== undefined && offset < to;
    if (issue && offset > cursor) {
      token(offset, kind);
    }
    tokens.push({ text: text.slice(cursor, to), style: {
      'data-token': kind, 'data-issue': issue ? '' : null
    } });
    marked ||= issue;
    cursor = to;
  }
  highlightTree(tree, classHighlighter, (from, to, kind) => {
    token(from - start);
    token(Math.min(to - start, text.length), kind);
  }, start, start + body.length);
  token(text.length);
  let problem = '';
  if (offset !== undefined) {
    const lines = text.slice(0, offset).split('\n');
    problem = 'Check syntax at line ' + lines.length +
      ', column ' + (lines.at(-1).length + 1);
    if (!marked) {
      tokens.push({ text: '', style: { 'data-issue': '' } });
    }
  }
  // Keep the native field readable if the source would require a very
  // large number of bound spans.
  return {
    names, references, dynamic, problem, offset,
    tokens: tokens.length <= 800 ? tokens : []
  };
}

// A linked function uses the receiver it was called on. For example,
// $.rate in $.Rates.cost means Rates.rate, unless called as $.cost.
export function usesOf(syntax, names, scope = '') {
  return syntax.references.filter(ref => names.has(scope + ref.name))
    .map(ref => [ref.from, ref.to]);
}

// Inspecting one value can redraw the trail many times while the
// surrounding notebook stays unchanged. Keep only the latest parse for
// each live block and let the browser release it with the block.
const parsed = new WeakMap();
function syntaxFor(item) {
  const { text, isFunction } = item.value;
  const previous = parsed.get(item);
  if (previous?.text === text && previous.isFunction === isFunction) {
    return previous.syntax;
  }
  const syntax = analyse(text, isFunction);
  parsed.set(item, { text, isFunction, syntax });
  return syntax;
}

// Like comparison marks, these ranges paint the text SimplyFlow has
// already bound. They leave selection, copying and undo alone.
export function paintCode(container, state, addRanges) {
  if (!CSS.highlights) {
    return;
  }
  const uses = new Highlight();
  uses.priority = 1;
  const keywords = new Highlight();
  const properties = new Highlight();
  const strings = new Highlight();
  const current = state.inspector?.current;
  const previous = state.inspector?.previous;

  function colour(element, syntax, offset = 0) {
    let start = offset;
    const groups = new Map();
    for (const token of syntax.tokens) {
      const end = start + token.text.length;
      const kind = token.style['data-token'] ?? '';
      const group = kind.includes('tok-keyword') ? keywords
        : /tok-(propertyName|number)/.test(kind) ? properties
        : /tok-(string|comment)/.test(kind) ? strings : null;
      if (group && end > start) {
        if (!groups.has(group)) {
          groups.set(group, []);
        }
        groups.get(group).push([start, end]);
      }
      start = end;
    }
    for (const [highlight, ranges] of groups) {
      addRanges(highlight, element, ranges);
    }
  }

  function mark(element, syntax, scope) {
    if (element && syntax && current) {
      addRanges(uses, element, usesOf(syntax, current.uses, scope));
    }
  }
  if (current) {
    for (const item of state.items) {
      if (item.kind !== 'calculation' || state.modes.get(item.id) !== 'edit') {
        continue;
      }
      const field = state.editors.get(item.id)?.element;
      const ink = field?.parentElement.querySelector('.solid-cobalt-ink');
      if (ink && ink.textContent === item.value.text) {
        mark(ink, syntaxFor(item));
      }
    }
    const detail = container.querySelector('.solid-cobalt-detail .solid-cobalt-ink');
    if (detail && current.reading && current.syntax) {
      addRanges(uses, detail, usesOf(current.syntax, new Set([current.reading]), current.scope));
    }
    else {
      mark(detail, current.syntax, current.scope);
    }
    const example = container.querySelector('.solid-cobalt-caller .solid-cobalt-example');
    mark(example, previous?.syntax, previous?.scope);
    for (const value of container.querySelectorAll('[data-solid-cobalt-value]')) {
      if ('urn:uuid:' + value.dataset.solidCobaltValue === current.id) {
        addRanges(uses, value, [[0, value.textContent.length]]);
      }
    }
  }

  // The review includes the proposed and previously approved editions.
  // Never treat their labels as JavaScript or run either edition.
  for (const code of container.querySelectorAll(
    '.solid-cobalt-imports:not([hidden]) code, .solid-cobalt-values code, ' +
    '.solid-cobalt-fixed .solid-cobalt-change code')) {
    const text = code.textContent;
    if (text) {
      colour(code, analyse(text), 0);
    }
  }
  if (state.reference) {
    for (const item of state.reference.items) {
      if (item.kind !== 'calculation') {
        continue;
      }
      const selector = '[data-reference-id="' + CSS.escape(item.id) + '"]';
      const block = container.querySelector(selector);
      const { text } = item.value;
      const pieces = block?.lastElementChild;
      if (text && pieces?.textContent.endsWith(text)) {
        colour(pieces, syntaxFor(item), pieces.textContent.length - text.length);
      }
    }
    const details = container.querySelector('.solid-cobalt-details');
    let end = details?.textContent.length ?? 0;
    for (const item of (state.reference.items[0]?.retained ?? []).toReversed()) {
      if (item.kind === 'calculation' && end) {
        const { text, name } = item.value;
        const line = name + ' (not in text)\n' + text;
        if (details.textContent.slice(0, end).endsWith(line)) {
          colour(details, syntaxFor(item), end - text.length);
          end -= line.length + 1;
        }
      }
    }
  }
  CSS.highlights.set('solid-cobalt-uses', uses);
  CSS.highlights.set('solid-cobalt-keywords', keywords);
  CSS.highlights.set('solid-cobalt-properties', properties);
  CSS.highlights.set('solid-cobalt-strings', strings);
}
