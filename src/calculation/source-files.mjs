import { parser as css } from '@lezer/css';
import { parser as html } from '@lezer/html';
import { parser as javascript } from '@lezer/javascript';
import { classHighlighter, highlightTree } from '@lezer/highlight';
import { mountSource } from './editor.mjs';

// A full module can have thousands of tokens. Paint ranges on one
// SimplyFlow text node per file instead of binding a span per token.
function colour(kind) {
  if (/tok-(typeName|className|tagName)/.test(kind)) {
    return 'tag';
  }
  if (/tok-(keyword|variableName)/.test(kind)) {
    return 'name';
  }
  if (/tok-(atom|number|literal)/.test(kind)) {
    return 'value';
  }
  if (/tok-(propertyName|attributeName)/.test(kind)) {
    return 'key';
  }
  if (/tok-(string|comment)/.test(kind)) {
    return 'string';
  }
}

export function mountFiles(app) {
  const editors = [];
  const paints = new Map();
  const files = app.container.querySelectorAll('.solid-cobalt-files textarea');
  for (const field of files) {
    const name = field.getAttribute('aria-label');
    const parser = { html, css, mjs: javascript }[field.dataset.language];
    if (!parser) {
      continue;
    }
    const editor = mountSource(field, field.value, app.runtime, name, field.readOnly || app.runtime.reader);
    field.setAttribute('aria-label', name);
    const ink = field.previousElementSibling;
    editors.push({ editor, ink, parser, name });
  }

  function paint() {
    if (!CSS.highlights) {
      return;
    }
    for (const highlight of paints.values()) {
      highlight.clear();
    }
    for (const file of editors) {
      const { ink, parser } = file;
      const text = ink.textContent;
      if (text !== file.text) {
        file.text = text;
        file.groups = new Map();
        highlightTree(parser.parse(text), classHighlighter, (from, to, kind) => {
          const key = colour(kind);
          if (!key) {
            return;
          }
          if (!file.groups.has(key)) {
            file.groups.set(key, []);
          }
          file.groups.get(key).push([from, to]);
        });
      }
      for (const [key, ranges] of file.groups) {
        if (!paints.has(key)) {
          const highlight = new Highlight();
          paints.set(key, highlight);
          CSS.highlights.set('solid-cobalt-file-' + key, highlight);
        }
        app.api.addRanges(paints.get(key), ink, ranges);
      }
    }
  }

  return {
    paint,
    destroy() {
      for (const { editor } of editors) {
        editor.destroy();
      }
      for (const key of paints.keys()) {
        CSS.highlights.delete('solid-cobalt-file-' + key);
      }
    }
  };
}
