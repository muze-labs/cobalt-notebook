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

function blocks(items, linked = false) {
  const result = [];
  for (const [index, item] of items.entries()) {
    if (item.kind !== 'design') {
      continue;
    }
    const label = item.templateName || 'Block ' + index;
    const { text, css } = item.value;
    result.push({
      id: item.id, label: linked ? 'Linked · ' + label : label, linked, text, css,
      ...styleReferences(linked ? '' : text, css)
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
    const label = block === current ? 'Here' : block.label;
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
