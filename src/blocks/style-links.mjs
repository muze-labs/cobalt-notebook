import { parser as html } from '@lezer/html';
import { parseStyle } from './css-syntax.mjs';

// Keep offsets in the authored source. In particular, never infer a class
// from the generated preview or treat a layer name as a selector.
export function styleReferences(text, css) {
  const definitions = new Map();
  const uses = new Map();
  html.parse(text).iterate({
    enter(node) {
      if (node.name !== 'Attribute') {
        return;
      }
      const key = node.node.firstChild;
      const value = node.node.lastChild;
      if (key === value || text.slice(key.from, key.to).toLowerCase() !== 'class') {
        return;
      }
      const raw = text.slice(value.from, value.to);
      for (const match of raw.matchAll(/[^\s"']+/g)) {
        const name = '.' + match[0];
        if (!uses.has(name)) {
          uses.set(name, { part: 'html', offset: value.from + match.index });
        }
      }
    }
  });
  const read = node => css.slice(node.from, node.to);
  parseStyle(css).iterate({
    enter(node) {
      if (node.name === 'ClassName') {
        const name = '.' + read(node);
        if (!definitions.has(name)) {
          definitions.set(name, node.from - 1);
        }
      }
      if (node.name !== 'VariableName') {
        return;
      }
      const name = read(node);
      const parent = node.node.parent;
      if (parent.name === 'Declaration' && !definitions.has(name)) {
        definitions.set(name, node.from);
      }
      if (parent.name === 'ArgList' && parent.parent.name === 'CallExpression' &&
          read(parent.parent.firstChild).toLowerCase() === 'var' && !uses.has(name)) {
        uses.set(name, { part: 'css', offset: node.from });
      }
    }
  });
  return { definitions, uses };
}

// The DS keeps the original filename in the first CSS comment.
// Accept a simple filename only. A path is never a download destination.
export function styleFilename(css) {
  return /^\s*\/\*\s*([a-z0-9_-][a-z0-9_.-]{0,100}\.css)\s*\*\//i.exec(css)?.[1];
}

function blocks(items, linked = false) {
  const result = [];
  let section;
  for (const [index, item] of items.entries()) {
    if (item.kind === 'heading' || item.kind === 'title') {
      section = item.value.text.trim();
    }
    if (item.kind !== 'design') {
      continue;
    }
    const { text, css } = item.value;
    const references = styleReferences(linked ? '' : text, css);
    // A heading describes this part of the guide. Naming a template
    // offers its HTML for copying and has no effect on stylesheet names.
    const label = styleFilename(css) || section ||
      references.definitions.keys().next().value ||
      'Block ' + index;
    result.push({
      id: item.id, label: linked ? 'Linked · ' + label : label, linked, text, css,
      htmlLabel: item.templateName || label, ...references
    });
  }
  return result;
}

export function styleBlocks(items, linked) {
  return [...blocks(items), ...blocks(linked, true)];
}

export function linksFor(all, current, editable = false) {
  const links = { classes: [], variables: [], readers: [] };
  const targets = [];
  function add(list, name, block, part, offset) {
    const target = String(targets.length);
    targets.push({ block, part, offset, name, reverse: list === links.readers });
    const line = (part === 'html' ? block.text : block.css).slice(0, offset).split('\n').length;
    const source = part === 'html' ? block.htmlLabel : block.label;
    const label = block === current ? 'Here' : source;
    list.push({ name, target, attributes: { disabled: null }, label: label + ' · ' + part.toUpperCase() + ' ' + line });
  }
  for (const [name, use] of current.uses) {
    if (use.part === 'css' && current.definitions.has(name)) {
      continue;
    }
    const list = use.part === 'html' ? links.classes : links.variables;
    const before = list.length;
    for (const block of all) {
      if (block.definitions.has(name)) {
        add(list, name, block, 'css', block.definitions.get(name));
      }
    }
    if (list.length === before) {
      // Only offer selectors that need no escapes in the local CSS subset.
      const create = editable && use.part === 'html' &&
        CSS.escape(name.slice(1)) === name.slice(1);
      list.push({
        name, label: 'Missing', target: create ? name : undefined,
        attributes: { disabled: create ? null : '' }
      });
    }
  }
  for (const name of current.definitions.keys()) {
    for (const block of all) {
      const use = block.uses.get(name);
      if (use) {
        add(links.readers, name, block, use.part, use.offset);
      }
    }
  }
  return { links, targets, all, current };
}
