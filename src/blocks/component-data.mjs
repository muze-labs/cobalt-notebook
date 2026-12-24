import { bind } from '@muze-labs/simplyflow/bind';

export function parseSample(source) {
  const data = JSON.parse(source.trim() || '{}');
  if (data === null || typeof data !== 'object') {
    throw new Error('Use a JSON object or array for the sample.');
  }
  return data;
}

// Merge references to the same field, including separate templates for
// the same list. HTML tells us where an object or array is required, but
// cannot tell us whether a plain text field holds a price or a title.
function requireKind(node, kind, path) {
  if (node.kind && node.kind !== kind) {
    throw new Error('Conflicting HTML bindings for ' + (path || 'the root') +
      '. Use separate names for a ' + node.kind + ' and a ' + kind + '.');
  }
  node.kind = kind;
}

function resolveField(scope, name, prefix) {
  if (name === ':value') {
    return { node: scope, path: prefix };
  }
  let node = scope;
  let path = prefix;
  const keys = name.replace(/^:value\./, '').split('.');
  if (keys.length > 64) {
    throw new Error('Use a shorter path for ' + name + '.');
  }
  for (const key of keys) {
    if (!/^[a-zA-Z_][\w-]*$/.test(key) || key in Object.prototype) {
      throw new Error('Check the HTML binding name “' + name + '”.');
    }
    requireKind(node, 'group', path);
    node.fields ??= new Map();
    if (!node.fields.has(key)) {
      node.fields.set(key, {});
    }
    node = node.fields.get(key);
    path = path ? path + '.' + key : key;
  }
  return { node, path };
}

function describe(scope, shape, prefix = '', keyed = false) {
  const selector = '[data-simply-field],[data-simply-list],[data-simply-map],' +
    '[data-simply-transform]';
  for (const element of scope.querySelectorAll(selector)) {
    const { simplyField, simplyList, simplyMap, simplyTransform } = element.dataset;
    const field = simplyField !== undefined;
    const bindings = [simplyField, simplyList, simplyMap].filter(name => name !== undefined);
    if (element.localName === 'template' || bindings.length !== 1 ||
        (simplyTransform !== undefined && (!field || simplyTransform !== 'escape_html'))) {
      throw new Error('Use one plain text field, list or map per element.');
    }
    if (keyed && simplyField === ':key') {
      element.setAttribute('data-simply-transform', 'escape_html');
      shape.keys = (shape.keys ?? 0) + 1;
      continue;
    }
    const { node, path } = resolveField(shape, bindings[0], prefix);
    if (field) {
      if (!path) {
        throw new Error('Give the top-level field a name.');
      }
      requireKind(node, 'single value', path);
      node.uses = (node.uses ?? 0) + 1;
      element.setAttribute('data-simply-transform', 'escape_html');
      continue;
    }
    const map = simplyMap !== undefined;
    requireKind(node, map ? 'map' : 'list', path);
    const template = element.firstElementChild;
    if (element.children.length !== 1 || template?.localName !== 'template' ||
        template.content.childElementCount !== 1) {
      throw new Error('Use one template with one root element for “' + bindings[0] + '”.');
    }
    node.uses = (node.uses ?? 0) + 1;
    node.size = (node.size ?? 0) + template.innerHTML.length;
    node.row ??= {};
    describe(template.content, node.row, path + '[]', map);
  }
}

function starter(shape) {
  if (shape.kind === 'map') {
    return { item: starter(shape.row) };
  }
  if (shape.kind === 'list') {
    return [starter(shape.row)];
  }
  if (shape.kind === 'single value') {
    return '';
  }
  return Object.fromEntries([...shape.fields ?? []].map(([key, child]) =>
    [key, starter(child)]));
}

function validate(shape, value, path, budget) {
  const where = path || 'Data';
  if (!shape.kind) {
    return;
  }
  const array = Array.isArray(value);
  const object = value !== null && typeof value === 'object' && !array;
  const actual = array ? 'an array' : object ? 'an object' :
    value === null ? 'null' : 'a ' + typeof value;
  if (shape.kind === 'group') {
    if (!object) {
      throw new Error(where + ' needs an object with named fields. Found ' + actual + '.');
    }
    for (const [key, child] of shape.fields) {
      const field = path ? path + '.' + key : key;
      if (!Object.hasOwn(value, key)) {
        const expected = child.kind === 'list' ? 'an array' :
          child.kind === 'group' || child.kind === 'map' ? 'an object' : 'a single value';
        throw new Error('Missing ' + field + '. Add ' + expected + '.');
      }
      validate(child, value[key], field, budget);
    }
    return;
  }
  if (shape.kind === 'map') {
    if (!object) {
      throw new Error(where + ' needs a keyed object. Found ' + actual + '.');
    }
    const keys = Object.keys(value);
    budget.rows += keys.length * shape.uses;
    budget.size += keys.length * shape.size;
    for (const key of keys) {
      budget.fields += shape.row.keys ?? 0;
      budget.size += key.length * (shape.row.keys ?? 0);
    }
  }
  else if (shape.kind === 'list') {
    if (!array) {
      throw new Error(where + ' needs an array of rows. Found ' + actual + '.');
    }
    budget.rows += value.length * shape.uses;
    budget.size += value.length * shape.size;
  }
  else {
    if (object || array) {
      throw new Error(where + ' needs a single value. Found ' + actual + '.');
    }
    budget.fields += shape.uses;
    budget.size += String(value).length * shape.uses;
  }
  if (budget.rows > 200 || budget.fields > 2000 || budget.size > 500000) {
    throw new Error('Use a smaller sample for the preview.');
  }
  if (shape.kind === 'map') {
    for (const [key, row] of Object.entries(value)) {
      validate(shape.row, row, where + '.' + key, budget);
    }
  }
  else if (array) {
    value.forEach((row, i) => validate(shape.row, row, path + '[' + i + ']', budget));
  }
}

// Only checked component markup enters this isolated document.
export function sampleTemplate(text) {
  const container = document.implementation.createHTMLDocument().body;
  container.innerHTML = text;
  const shape = {};
  describe(container, shape);
  return {
    generate() {
      return JSON.stringify(starter(shape), null, 2);
    },
    async render(source) {
      if (!source.trim()) {
        return text;
      }
      const root = parseSample(source);
      validate(shape, root, '', { rows: 0, fields: 0, size: 0 });
      const binding = bind({ container, root, attribute: 'data-simply' });
      try {
        await binding.whenIdle();
        return container.innerHTML;
      }
      finally {
        binding.destroy();
      }
    }
  };
}
