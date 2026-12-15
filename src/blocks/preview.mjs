import { marked } from 'marked';

// Use the lexer only. The preview binds plain text and known styles through
// SimplyFlow. Pasted HTML, images and links never initiate requests.
export function preview(source) {
  const lines = [];
  function line(kind, level, tokens, prefix = '') {
    const runs = [];
    function add(text, styles) {
      runs.push({ text, style: { 'data-format': styles.join(' ') } });
    }
    function inline(items, styles = []) {
      for (const token of items) {
        if (token.type === 'br') {
          add('\n', styles);
        }
        else if (token.type === 'image') {
          add(token.text || 'Image', [...styles, 'image']);
        }
        else if (token.tokens) {
          inline(token.tokens, [...styles, token.type]);
        }
        else {
          add(token.text ?? token.raw, [...styles, token.type]);
        }
      }
    }
    if (prefix) {
      add(prefix, []);
    }
    inline(tokens);
    lines.push({ runs, attributes: {
      'data-line': kind, role: level ? 'heading' : null,
      'aria-level': level ? String(level) : null
    } });
  }
  function visit(tokens, context, prefix = '') {
    for (const token of tokens) {
      if (token.type === 'space') {
        continue;
      }
      if (token.type === 'list') {
        for (const [i, item] of token.items.entries()) {
          const marker = token.ordered ? (token.start + i) + '. ' : '• ';
          visit(item.tokens, 'item', marker);
        }
      }
      else if (token.type === 'blockquote') {
        visit(token.tokens, 'quote');
      }
      else if (token.type === 'table') {
        for (const row of [token.header, ...token.rows]) {
          line('code', null, [{ text: row.map(cell => cell.text).join(' | ') }]);
        }
      }
      else if (token.type === 'hr') {
        line('rule', null, []);
      }
      else {
        line(context ?? token.type, token.depth, token.tokens ?? [token], prefix);
      }
      prefix = '';
    }
  }
  try {
    visit(marked.lexer(source));
  }
  catch {
    // Even a failed preview must leave the entire source editable.
    return [{ runs: [{ text: 'Preview unavailable. Switch to Edit.', style: {} }],
      attributes: {} }];
  }
  return lines;
}
