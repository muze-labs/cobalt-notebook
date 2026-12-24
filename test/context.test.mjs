import test from 'node:test';
import assert from 'node:assert/strict';
import { expandUses } from '../src/calculation/context.mjs';
import { arrange, moreContext, pathHeading, toggleStep } from '../src/calculation/path.mjs';
import { analyse } from '../src/calculation/syntax.mjs';
import { parseSample } from '../src/blocks/component-data.mjs';
import { styleBlocks, linksFor } from '../src/blocks/style-links.mjs';

test('context follows shared definitions once and continues past loops', () => {
  const title = { kind: 'title', value: {} };
  const rule = (name, text) => ({ id: name, kind: 'calculation', value: { name, text } });
  const items = [title, rule('total', 'return $.left + $.right'),
    rule('left', 'return $.total + $.price'), rule('right', 'return $.price + $.missing'),
    rule('price', 'return 12')];
  const root = { id: 'total', steps: [{ id: 'total' }] };
  const roots = [root];
  const visits = new Map([[root.id, root]]);
  const view = { visits, routes: arrange({ visits }) };
  const links = { total: ['left', 'right'], left: ['total', 'price'], right: ['price'] };
  const inputs = id => (links[id] ?? []).map(id => ({ id }));
  assert.equal(moreContext(view, root.id, inputs), true);
  expandUses({ items, analyse }, visits, roots);
  assert.deepEqual([...visits.keys()], ['total', 'left', 'price', 'right']);
  assert.equal(visits.get('price').parent, 'left');
  view.routes = arrange(view);
  assert.equal(moreContext(view, root.id, inputs), false);
  const expanded = row => pathHeading(row, 0, row.id).toggle['aria-expanded'];
  assert.equal(expanded(root), 'true');
  assert.equal(expanded(visits.get('left')), 'false');
  assert.ok(view.routes.some(row => row.id === 'price' && row.rails.length));
  toggleStep(visits.get('left'));
  assert.equal(expanded(visits.get('left')), 'true');
  toggleStep(visits.get('left'));
  view.routes = arrange(view);
  assert.equal(moreContext(view, root.id, inputs), true);
  expandUses({ items, analyse }, visits, roots);
  assert.equal(visits.get('left').closed, false);
  assert.equal(visits.size, 4);
});

test('context does not use a linked source without approval', () => {
  const items = [{ kind: 'title', value: {}, retained: [
    { id: 'a', kind: 'import', value: { name: 'price', text: 'private' } }
  ] }];
  const visits = new Map();
  expandUses({ items, analyse }, visits, [{ steps: [{ id: 'a' }] }]);
  assert.deepEqual([...visits.keys()], ['a/price']);
  assert.doesNotMatch(JSON.stringify([...visits]), /private/);
});

test('sample JSON preserves nested values and rejects incomplete drafts', () => {
  const data = { intro: { title: 'Hello' }, rows: [0, false, null], tags: ['Free'] };
  assert.deepEqual(parseSample(JSON.stringify(data)), data);
  assert.deepEqual(parseSample(''), {});
  assert.throws(() => parseSample('{"rows":'), SyntaxError);
  assert.throws(() => parseSample('null'), /object or array/);
});

test('style links follow selectors, nested fallbacks and reuse without running CSS', () => {
  const block = (id, text, css) => ({ id, kind: 'design', value: { css, text } });
  const a = block('a', '<button class="main small main">A</button>', '');
  const b = block('b', '', '@layer ui { button.main:hover { color: var(--ink, var(--default)) } }');
  const c = block('c', '', ':root { --ink: var(--default); --default: var(--ink) }');
  const d = block('d', '', '.main { content: ".small var(--ghost)" }');
  const items = [a, b, c];
  const all = styleBlocks(items, [d]);
  const html = linksFor(all, all[0]);
  assert.deepEqual(html.links.classes.map(link => link.name), ['.main', '.main', '.small']);
  assert.equal(html.links.classes[2].label, 'Missing');
  const sheet = linksFor(html.all, html.targets[0].block);
  assert.equal(sheet.targets[0].block.id, 'c');
  assert.deepEqual(linksFor(all, all[2]).links.variables, []);
  const css = linksFor(all, all[1]);
  assert.deepEqual(css.links.variables.map(link => link.name), ['--ink', '--default']);
  assert.deepEqual(css.links.readers.map(link => link.name), ['.main']);
  assert.equal(css.targets[0].offset, c.value.css.indexOf('--ink'));
  assert.equal(css.targets[2].part, 'html');
});

test('CSS files keep their own names independently of HTML reuse', () => {
  const section = { kind: 'heading', value: { text: 'Controls' } };
  const button = {
    id: 'button', kind: 'design', templateName: 'Invite',
    value: { text: '<button class="action">Invite</button>', css: '' }
  };
  const rules = {
    id: 'rules', kind: 'design', value: {
      text: '', css: '/* buttons.css */\n.action { color: red }'
    }
  };
  const all = styleBlocks([section, button, rules], [section, rules]);
  assert.equal(all[0].label, 'Controls');
  assert.equal(all[1].label, 'buttons.css');
  assert.equal(all[2].label, 'Linked · buttons.css');
  assert.equal(linksFor(all, all[0]).links.classes[0].label, 'buttons.css · CSS 2');
  assert.equal(linksFor(all, all[1]).links.readers[0].label, 'Invite · HTML 1');
  rules.value.css = '/* ../other.css */\n.action {}';
  assert.equal(styleBlocks([section, rules], [])[0].label, 'Controls');
});
