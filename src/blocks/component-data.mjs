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

function describe(scope, shape, prefix = '') {
  const selector = '[data-simply-field],[data-simply-list],[data-simply-transform]';
  for (const element of scope.querySelectorAll(selector)) {
    const { simplyField, simplyList, simplyTransform } = element.dataset;
    const field = simplyField !== undefined;
    if (element.localName === 'template' || field === (simplyList !== undefined) ||
        (simplyTransform !== undefined && (!field || simplyTransform !== 'escape_html'))) {
      throw new Error('Use a plain text field or list per element.');
    }
    const { node, path } = resolveField(shape, simplyField ?? simplyList, prefix);
    if (field) {
      if (!path) {
        throw new Error('Give the top-level field a name.');
      }
      requireKind(node, 'single value', path);
      node.uses = (node.uses ?? 0) + 1;
      element.setAttribute('data-simply-transform', 'escape_html');
      continue;
    }
    requireKind(node, 'list', path);
    const template = element.firstElementChild;
    if (element.children.length !== 1 || template?.localName !== 'template' ||
        template.content.childElementCount !== 1) {
      throw new Error('Use one template with one root element for “' + simplyList + '”.');
    }
    node.uses = (node.uses ?? 0) + 1;
    node.size = (node.size ?? 0) + template.innerHTML.length;
    node.row ??= {};
    describe(template.content, node.row, path + '[]');
  }
}

function starter(shape) {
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
          child.kind === 'group' ? 'an object' : 'a single value';
        throw new Error('Missing ' + field + '. Add ' + expected + '.');
      }
      validate(child, value[key], field, budget);
    }
    return;
  }
  if (shape.kind === 'list') {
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
  if (array) {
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

export const example = {
  text: `<table class="ds-screenings">
  <thead>
    <tr><th>Film</th><th>Starts</th></tr>
  </thead>
  <tbody data-simply-list="screenings">
    <template>
      <tr>
        <td data-simply-field="film"></td>
        <td data-simply-field="time"></td>
      </tr>
    </template>
  </tbody>
</table>`,
  css: `.ds-screenings {
  width: 100%;
  border-collapse: collapse;
  color: #192b39;
  text-align: left;
}
.ds-screenings th { background: #b6ed54 }
.ds-screenings :is(td, th) { padding: 3px 8px }
.ds-screenings tr + tr { border-top: 1px solid #ddd }`,
  data: JSON.stringify({
    screenings: [
      { film: 'The General', time: '18:30' },
      { film: 'City Lights', time: '20:15' }
    ]
  }, null, 2)
};
