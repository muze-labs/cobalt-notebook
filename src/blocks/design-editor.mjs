import { arrange, moreContext, revealStep, toggleStep, pathHeading } from '../calculation/path.mjs';
import { expandUses } from '../calculation/context.mjs';
import { linksFor, styleBlocks } from './style-links.mjs';
import { commandLinks, commandNames } from './component-commands.mjs';
export { openCommand } from './component-commands.mjs';
import { sampleTokens } from './sample-source.mjs';
import { sampleTemplate, parseSample } from './component-data.mjs';
export { example } from './component-data.mjs';
import { parser as html } from '@lezer/html';
import { classHighlighter, highlightTree } from '@lezer/highlight';
import { parseStyle, validate } from './css-syntax.mjs';
import { mountSource } from '../calculation/editor.mjs';

export function mount(row, item) {
  const element = row.querySelector('.solid-cobalt-select-component');
  return {
    element, disclosure: element, noSource: true,
    getType: () => 'design',
    getValue: () => item.value,
    getSelection: () => null,
    getCaretClientRect: () => element.getBoundingClientRect(),
    isComposing: () => false,
    focus: () => element.focus(),
    destroy() {}
  };
}

// Code note offsets describe logical lines. Check the displayed line
// against the matching syntax overlay before crossing a soft wrap.
function onEdgeLine(field, start) {
  const offset = field.selectionStart;
  const edge = start ? 0 : field.value.length;
  if (offset === edge) {
    return true;
  }
  const between = start ? field.value.slice(0, offset) : field.value.slice(offset);
  if (between.includes('\n')) {
    return false;
  }
  if (getComputedStyle(field).whiteSpace === 'pre') {
    return true;
  }
  const ink = field.previousElementSibling;
  if (!ink.getClientRects().length || ink.textContent !== field.value) {
    return false;
  }
  const point = sourcePoint(ink, offset);
  if (!point) {
    return false;
  }
  const range = document.createRange();
  range.selectNodeContents(ink);
  if (start) {
    range.setEnd(point.node, point.offset);
  }
  else {
    range.setStart(point.node, point.offset);
  }
  const rects = range.getClientRects();
  return rects.length && rects[0].top === rects[rects.length - 1].top;
}

function sourcePoint(ink, offset) {
  const nodes = document.createTreeWalker(ink, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (offset <= node.length) {
      return { node, offset };
    }
    offset -= node.length;
  }
}

// The auto-growing textarea can be much taller than its scrolling pane.
// Measure the actual selection, including soft wraps and split syntax tokens.
function revealSelection(field) {
  const pane = field.parentElement;
  pane.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const ink = field.previousElementSibling;
  if (ink.textContent !== field.value || !ink.getClientRects().length) {
    return;
  }
  const start = sourcePoint(ink, field.selectionStart);
  const end = sourcePoint(ink, field.selectionEnd);
  if (!start || !end) {
    return;
  }
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  const box = range.getBoundingClientRect();
  const viewport = pane.getBoundingClientRect();
  if (box.top < viewport.top || box.bottom > viewport.bottom) {
    pane.scrollTop += box.top - viewport.top - (pane.clientHeight - box.height) / 2;
  }
  if (box.left < viewport.left || box.right > viewport.right) {
    field.scrollLeft = ink.scrollLeft + box.left - viewport.left -
      (pane.clientWidth - box.width) / 2;
  }
}

export function moveSource(control, key) {
  const back = key === 'ArrowUp' || key === 'ArrowLeft';
  if (control.matches('textarea')) {
    if (control.selectionStart !== control.selectionEnd) {
      return false;
    }
    const vertical = key === 'ArrowUp' || key === 'ArrowDown';
    const edge = back ? 0 : control.value.length;
    if (vertical ? !onEdgeLine(control, back) : control.selectionStart !== edge) {
      return false;
    }
  }
  // The rendered order already includes disclosure headings and their
  // open links. Hidden editors and closed groups contribute no targets.
  const panel = control.closest('.solid-cobalt-component-inspector');
  const controls = panel.querySelectorAll(
    'textarea, summary, button:enabled:not(details:not([open]) button)');
  const direction = back ? -1 : 1;
  const index = Array.prototype.indexOf.call(controls, control);
  if (index < 0) {
    return false;
  }
  for (let i = index + direction; controls[i]; i += direction) {
    const target = controls[i];
    if (!target.getClientRects().length) {
      continue;
    }
    if (target.matches('textarea')) {
      const offset = back ? target.value.length : 0;
      target.setSelectionRange(offset, offset);
      target.focus({ preventScroll: true });
      revealSelection(target);
    }
    else {
      target.focus();
    }
    return true;
  }
  return false;
}

function mountSources(panel, item, app, place) {
  const state = app.runtime;
  const scroller = panel.closest('.solid-cobalt-component-inspector');
  function activate(event) {
    if (!event.target.closest('.solid-cobalt-path-head')) {
      selectComponent(app, item.id);
    }
  }
  panel.addEventListener('focusin', activate);
  panel.addEventListener('pointerdown', activate);
  function rememberFocus(event) {
    place.active = event.target.dataset.source;
  }

  function source(part, text, label) {
    const field = panel.querySelector('textarea[data-source="' + part + '"]');
    const editor = mountSource(field, text, state, item.id);
    field.setAttribute('aria-label', label);
    field.setAttribute('aria-description',
      'Tab indents. Shift+Tab outdents. At the edges, arrows follow visible controls and links. ' +
      'Control+Enter switches focus. Escape closes the Inspector.');
    field.addEventListener('focus', rememberFocus);
    return editor;
  }
  const markup = source('html', item.value.text, 'HTML source');
  const styles = source('css', item.value.css, 'CSS source');
  const data = source('data', item.value.data ?? '', 'Data source');
  const editors = { html: markup, css: styles, data };
  const fields = Object.values(editors).map(editor => editor.element);
  function focus() {
    const field = (editors[place.active] ?? markup).element;
    const target = field.getClientRects().length ? field :
      field.closest('section').querySelector('.solid-cobalt-fold-source');
    target.focus({ preventScroll: true });
  }
  return {
    focus,
    restore(active) {
      for (const field of fields) {
        const saved = place[field.dataset.source];
        field.setSelectionRange(saved?.start ?? 0, saved?.end ?? 0, saved?.direction);
      }
      if (active) {
        focus();
      }
      for (const field of fields) {
        const saved = place[field.dataset.source];
        field.parentElement.scrollTop = saved?.top ?? 0;
        field.scrollLeft = saved?.left ?? 0;
      }
      if (active && place.dataHeading !== undefined) {
        // The inserted example has taller HTML and CSS. Anchor the Data
        // heading, leaving at least the first line of JSON in view.
        const heading = data.element.closest('section').querySelector('.solid-cobalt-source-heading');
        const top = heading.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
        scroller.scrollTop += top - Math.min(place.dataHeading, scroller.clientHeight - 100);
        delete place.dataHeading;
      }
      else if (active && place.top !== undefined) {
        scroller.scrollTop = place.top;
      }
    },
    fit() {
      markup.fit();
      styles.fit();
      data.fit();
    },
    getSelection: () => (editors[place.active] ?? markup).getSelection(),
    getValue() {
      const current = state.items.find(entry => entry.id === item.id);
      const value = { ...current.value, text: markup.element.value, css: styles.element.value };
      if (data.element.value) {
        value.data = data.element.value;
      }
      else {
        delete value.data;
      }
      return value;
    },
    sync(value) {
      // Only replace text changed by Undo or another edit. Preserve the caret.
      if (value.text !== markup.element.value) {
        markup.setValue({ text: value.text });
      }
      if (value.css !== styles.element.value) {
        styles.setValue({ text: value.css });
      }
      if ((value.data ?? '') !== data.element.value) {
        data.setValue({ text: value.data ?? '' });
      }
    },
    remember() {
      // Save only view state. The notebook owns all authored text.
      place.top = scroller.scrollTop;
      for (const field of fields) {
        place[field.dataset.source] = {
          start: field.selectionStart, end: field.selectionEnd,
          direction: field.selectionDirection,
          top: field.parentElement.scrollTop, left: field.scrollLeft
        };
      }
    },
    destroy() {
      for (const field of fields) {
        field.removeEventListener('focus', rememberFocus);
      }
      panel.removeEventListener('focusin', activate);
      panel.removeEventListener('pointerdown', activate);
      markup.destroy();
      styles.destroy();
      data.destroy();
    }
  };
}

function foldButton(part, folded) {
  return {
    'aria-expanded': String(!folded),
    'aria-label': (folded ? 'Open ' : 'Fold ') + part.toUpperCase() + ' editor'
  };
}

function openSource(detail, part) {
  if (detail[part + 'Fold']['aria-expanded'] === 'false') {
    detail[part + 'Fold'] = foldButton(part, false);
  }
}

export async function foldSource(app, button) {
  const view = app.runtime.inspector;
  const part = button.dataset.part;
  const detail = componentDetail(app, view.block);
  const folded = button.getAttribute('aria-expanded') === 'true';
  if (view.place.full === part) {
    view.place.full = null;
    detail[part + 'Size'] = sizeButton(part, false);
  }
  view.place.active = part;
  detail[part + 'Fold'] = foldButton(part, folded);
  await app.binding.whenIdle();
  button.scrollIntoView({ block: 'nearest' });
}

function sizeButton(source, full) {
  const title = (full ? 'Minimize ' : 'Full ') + source.toUpperCase() + ' editor';
  return {
    title,
    'aria-expanded': String(full),
    'aria-label': title
  };
}

export async function resizeSource(app, button) {
  const field = button.closest('section').querySelector('textarea');
  const { selectionStart, selectionEnd, selectionDirection } = field;
  const part = button.dataset.source;
  const detail = componentDetail(app, app.runtime.inspector.block);
  const full = button.getAttribute('aria-expanded') !== 'true';
  const place = app.runtime.inspector.place;
  openSource(detail, part);
  place.full = full ? part : null;
  place.active = part;
  detail[part + 'Size'] = sizeButton(part, full);
  await app.binding.whenIdle();
  // Restoring the preview can move the toggle below the phone viewport.
  button.scrollIntoView({ block: 'nearest' });
  field.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
}

export async function inspect(app, item, element) {
  const state = app.runtime;
  if (state.inspector?.component && state.inspector.block === item.id) {
    if (state.inspectorFolded) {
      await app.actions.solidCobaltRestoreInspector();
    }
    state.inspector?.sources?.focus();
    return;
  }
  state.timeline.finish();
  app.actions.solidCobaltClearInspector();
  const view = app.api.inspectorPosition(state, element, { id: item.id });
  view.component = true;
  state.inspector = view;
  app.actions.solidCobaltInspectorVisible(true);
  app.data.solidCobaltComponentSize = {
    title: 'Expand component', 'aria-label': 'Expand component', 'aria-expanded': 'false'
  };
  view.visits = new Map([[item.id, { id: item.id }]]);
  view.panes = new Map();
  state.componentSources = {
    remember() {
      for (const pane of view.panes.values()) {
        pane.sources?.remember();
      }
    },
    destroy() {
      for (const pane of view.panes.values()) {
        pane.sources?.destroy();
      }
      view.panes.clear();
    }
  };
  await showComponents(app, item.id);
}

function selectComponent(app, id) {
  const state = app.runtime;
  const view = state.inspector;
  const pane = view?.panes?.get(id);
  if (!pane || view.block === id && view.sources === pane.sources) {
    return;
  }
  if (view.block !== id) {
    state.timeline.finish();
    app.actions.solidCobaltActive(id);
  }
  view.block = id;
  view.element = state.editors.get(id)?.element;
  view.place = pane.place;
  view.styles = pane.styles;
  view.sources = pane.sources;
  for (const detail of app.data.solidCobaltComponent) {
    if (detail.heading.length) {
      const current = detail.id === id;
      detail.position['data-current'] = current ? '' : null;
      detail.heading[0].selection['aria-current'] = current ? 'step' : null;
    }
  }
}

function componentDetail(app, id) {
  return app.data.solidCobaltComponent.find(row => row.id === id).editors[0];
}

function styleId(block) {
  return block.linked ? 'linked/' + block.id : block.id;
}

// Walk forward links only. Leave missing commands for the author to create.
export async function expandComponent(app) {
  const state = app.runtime;
  const view = state.inspector;
  const { current, all } = view.styles;
  const commands = [];
  const entries = app.api.definitions(state.items);
  const pending = new Set([current]);
  for (const block of pending) {
    const parent = styleId(block);
    view.visits.get(parent).closed = false;
    const inputs = linksFor(all, block).targets.filter(link => !link.reverse);
    for (const { block: input } of inputs) {
      const id = styleId(input);
      if (!view.visits.has(id)) {
        view.visits.set(id, { id, parent, linked: input.linked, outline: true });
      }
      pending.add(input);
    }
    if (!block.linked) {
      for (const name of state.design.valid.get(block.id)?.commands ?? []) {
        const target = entries.find(item => item.value.isCommand && item.value.name === name);
        if (target) {
          commands.push({ parent, steps: [{ id: target.id }] });
        }
      }
    }
  }
  expandUses(state, view.visits, commands);
  await showComponents(app, view.block);
}

function resolveComponents(app) {
  const state = app.runtime;
  const view = state.inspector;
  const resolved = new Map();
  for (const [index, item] of state.items.entries()) {
    if (item.kind === 'design' && view.visits.has(item.id)) {
      resolved.set(item.id, { path: item.templateName || 'Block ' + index, item });
    }
  }
  for (const visit of view.visits.values()) {
    if (visit.linked) {
      const block = view.styles.all.find(entry => styleId(entry) === visit.id);
      if (block) {
        resolved.set(visit.id, { path: block.label + ' · CSS', tokens: ink(block.css) });
      }
    }
    if (visit.steps) {
      const panes = app.api.follow(state.items, visit.steps, state.calculations, state.analyse);
      if (panes.length === visit.steps.length) {
        const pane = panes.at(-1);
        const text = pane.available ? pane.text : pane.outcome;
        const tokens = pane.syntax?.tokens ?? [{ text, style: {} }];
        resolved.set(visit.id, { path: pane.path, links: pane.links, tokens });
      }
    }
  }
  return resolved;
}

function updateContext(app, sources) {
  const state = app.runtime;
  const view = state.inspector;
  const entries = app.api.definitions(state.items);
  const links = new Map();
  for (const [id, pane] of view.panes) {
    const uses = pane.styles.targets.filter(link => !link.reverse)
      .map(link => ({ id: styleId(link.block) }));
    for (const name of state.design.valid.get(id)?.commands ?? []) {
      const command = entries.find(item => item.value.isCommand && item.value.name === name);
      if (command) {
        uses.push({ id: command.id });
      }
    }
    links.set(id, uses);
  }
  for (const visit of view.routes) {
    if (visit.linked) {
      const all = view.styles.all;
      const block = all.find(entry => styleId(entry) === visit.id);
      if (block) {
        links.set(visit.id, linksFor(all, block).targets.filter(link => !link.reverse)
          .map(link => ({ id: styleId(link.block) })));
      }
    }
  }
  const inputs = id => links.get(id) ?? sources?.get(id)?.links ?? [];
  for (const id of view.panes.keys()) {
    const show = moreContext(view, id, inputs);
    componentDetail(app, id).contextButton = { hidden: show ? null : '' };
  }
}

// Re-check linked source against the current grants on calculation refresh.
export function refreshReferences(app) {
  const view = app.runtime.inspector;
  if (!view.routes?.some(row => row.steps || row.linked)) {
    return;
  }
  const sources = resolveComponents(app);
  updateContext(app, sources);
  for (const row of app.data.solidCobaltComponent) {
    if (!row.editors.length) {
      const tokens = sources.get(row.id)?.tokens ?? [{ text: 'Unavailable', style: {} }];
      if (!app.api.sameValue(row.excerpt[0]?.tokens, tokens)) {
        row.excerpt = [{ tokens }];
      }
    }
  }
}

async function showComponents(app, id) {
  const state = app.runtime;
  const view = state.inspector;
  const places = state.componentPlaces ??= new Map();
  const resolved = resolveComponents(app);
  const rows = arrange(view, resolved);
  view.routes = rows.map(row => view.visits.get(row.id));
  const details = app.data.solidCobaltComponent;
  // Appending a dependency leaves every existing editor mounted. A reverse
  // link can reorder the trail, so bookmark fields before replacing rows.
  if (details.some((detail, i) => detail.id !== rows[i]?.id)) {
    state.componentSources.remember();
    state.componentSources.destroy();
    details.splice(0);
  }
  for (const [i, row] of rows.entries()) {
    const source = resolved.get(row.id);
    if (!details[i]) {
      const editors = [];
      if (source.item) {
        const key = state.workingCopy + '/' + row.id;
        const place = places.get(key) ?? {};
        places.set(key, place);
        if (!source.item.value.data && (place.active === 'data' || place.full === 'data')) {
          place.active = 'html';
          place.full = null;
        }
        view.panes.set(row.id, { place });
        editors.push({
          id: row.id,
          htmlFold: foldButton('html', false),
          cssFold: foldButton('css', false),
          dataFold: foldButton('data', false),
          htmlSize: sizeButton('html', place.full === 'html'),
          cssSize: sizeButton('css', place.full === 'css'),
          dataSize: sizeButton('data', place.full === 'data')
        });
      }
      details.push({ id: row.id, editors });
    }
    details[i].excerpt = source.tokens ? [{ tokens: source.tokens }] : [];
    const from = resolved.get(row.parent)?.path;
    const relation = !from ? 'Starting point' : from + (row.reverse ? ' is used by' : ' uses');
    const heading = pathHeading(row, i, resolved.get(row.id).path,
      relation, row.id === id, view.visits.size);
    if (!source.item && (row.linked || state.reader || row.steps?.length !== 1)) {
      heading.start.hidden = '';
    }
    details[i].position = { ...heading.position };
    details[i].heading = view.visits.size > 1 ? [heading] : [];
  }
  view.place = view.panes.get(id).place;
  if (!view.sources && view.place.expanded) {
    app.commands.call('solidCobaltExpandInspector');
  }
  renderDesign(app);
  await app.binding.whenIdle();
  if (state.inspector !== view || view.routes.length !== rows.length) {
    return;
  }
  const panel = app.container.querySelector('.solid-cobalt-component-inspector');
  const stations = panel.querySelectorAll('.solid-cobalt-station');
  for (const [i, row] of rows.entries()) {
    const pane = view.panes.get(row.id);
    if (pane && pane.element !== stations[i]) {
      pane.sources?.destroy();
      pane.element = stations[i];
      pane.sources = mountSources(stations[i], resolved.get(row.id).item, app, pane.place);
      pane.sources.restore(rows.length === 1 && row.id === id && !row.closed);
    }
  }
  selectComponent(app, id);
}

export async function componentStep(app, element, index) {
  const view = app.runtime.inspector;
  const visit = view.routes[index];
  if (!visit) {
    return;
  }
  const action = element.dataset.action;
  if (action === 'fold') {
    toggleStep(visit);
  }
  else {
    revealStep(view, visit);
  }
  if (visit.linked || visit.steps) {
    if (action === 'start' && visit.steps?.length === 1 && !app.runtime.reader) {
      return app.actions.solidCobaltExplore(visit.steps[0].id, null, { id: view.block });
    }
    if (action === 'fold') {
      await showComponents(app, view.block);
      componentStation(app, visit.id)?.querySelector('[data-action=fold]').focus();
    }
    else {
      await showComponents(app, view.block);
      componentStation(app, visit.id)?.querySelector('pre').focus();
    }
    return;
  }
  if (action === 'start') {
    view.visits = new Map([[visit.id, { id: visit.id }]]);
  }
  await showComponents(app, visit.id);
  if (app.runtime.inspector !== view) {
    return;
  }
  const pane = view.panes.get(visit.id);
  if (action === 'fold') {
    pane.element.querySelector('[data-action=fold]').focus();
  }
  else {
    pane.sources.focus();
    pane.element.scrollIntoView({ block: 'nearest' });
  }
}

export function componentAction(app, item, element, action) {
  const state = app.runtime;
  if (action === 'inspect') {
    return inspect(app, item, element);
  }
  if (action === 'name') {
    return app.commands.call('solidCobaltRename', element, item.id);
  }
  if (action === 'remove') {
    return app.commands.call('solidCobaltRemove', element, item.id);
  }
  if (action === 'duplicate') {
    const instance = app.api.block('design');
    instance.value = structuredClone(item.value);
    const items = state.items.slice();
    items.splice(items.indexOf(item) + 1, 0, instance);
    app.actions.solidCobaltStructure(items, instance.id);
  }
}

function ink(text, parser) {
  const tokens = [];
  let cursor = 0;
  function add(end, kind = '') {
    if (end > cursor) {
      tokens.push({ text: text.slice(cursor, end), style: { 'data-token': kind } });
      cursor = end;
    }
  }
  const tree = parser === html ? html.parse(text) : parseStyle(text);
  highlightTree(tree, classHighlighter, (from, to, kind) => {
    if (parser !== html && kind === 'tok-keyword') {
      const node = tree.resolveInner(from, 1);
      const at = node.parent?.firstChild;
      if (node.name === 'KeywordQuery' && at &&
          text.slice(at.from, at.to).toLowerCase() === '@layer') {
        kind = 'tok-layer';
      }
      else if (text.startsWith('--', from)) {
        kind = 'tok-variableName';
      }
    }
    add(from);
    add(to, kind);
  });
  add(text.length);
  // Long teaching examples still need their text even without highlighting.
  if (tokens.length > 1500) {
    return [{ text, style: { 'data-token': '' } }];
  }
  return tokens;
}

const elements = new Set(['div', 'span', 'button', 'p', 'strong', 'em', 'small', 'br',
  'table', 'thead', 'tbody', 'tfoot', 'caption', 'tr', 'td', 'th', 'template', 'ul', 'ol', 'li']);
const attributes = new Set(['class', 'type', 'title', 'disabled', 'aria-label', 'role',
  'scope', 'data-simply-command', 'data-simply-list', 'data-simply-field', 'data-simply-transform']);

function checkTemplate(text) {
  // A cleared note is a valid empty example, including after Undo.
  if (!text.trim()) {
    return;
  }
  html.parse(text).iterate({
    enter(node) {
      if (!node.type.isError &&
          !['IncompleteTag', 'TagName', 'AttributeName'].includes(node.name)) {
        return;
      }
      const value = text.slice(node.from, node.to).toLowerCase();
      const line = () => text.slice(0, node.from).split('\n').length;
      if (node.type.isError || node.name === 'IncompleteTag') {
        throw new Error('Line ' + line() + ' · Check the HTML syntax.');
      }
      if (node.name === 'TagName' && value !== 'br' &&
          node.node.parent.name === 'OpenTag' &&
          !node.node.parent.parent.getChild('CloseTag')) {
        throw new Error('Line ' + line() + ' · Close the ' + value + ' element.');
      }
      if ((node.name === 'TagName' && !elements.has(value)) ||
          (node.name === 'AttributeName' && !attributes.has(value))) {
        throw new Error('Line ' + line() + ' · Unsupported in components: ' + value);
      }
    }
  });
}

// srcdoc is bound by SimplyFlow on a sandboxed, opaque-origin iframe.
// The preview has no scripts, host handlers, forms, or remote assets.
const start = '<!doctype html><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" ' +
  'content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
  '<style>body{margin:0;padding:16px;font:16px system-ui}button{font:inherit}</style>';

function specimen(styles, text) {
  return start + '<style>' + styles + '</style><body>' + text;
}

const localImport = /^\s*@import\s+"(urn:uuid:[a-f0-9-]+)"\s*;/;

function styleText(blocks) {
  return blocks.filter(item => item.kind === 'design')
    .map(item => item.value.css).join('\n');
}

async function linkedStyles(documents, link) {
  const copies = documents.entries().filter(entry => entry.notebook === link.target);
  if (copies.length !== 1) {
    throw new Error('design: The linked guide needs one local copy.');
  }
  const { book } = await documents.read(copies[0].id);
  const pinned = book?.revisions.get(link.at);
  if (!pinned?.blocks) {
    throw new Error('design: The linked stylesheet revision is unavailable.');
  }
  const sheet = styleText(pinned.blocks);
  validate(sheet);
  const templates = pinned.blocks.filter(item => {
    if (item.kind !== 'design' || !item.templateName?.trim() || !item.value.text.trim()) {
      return false;
    }
    try {
      checkTemplate(item.value.text);
      return true;
    }
    catch {
      // A broken template must not prevent use of the other templates.
      return false;
    }
  });
  return { sheet, templates, blocks: pinned.blocks, latest: book.working ? null : book.current };
}

function resolveStyles(app, design, target) {
  const { documents } = app.runtime;
  const links = documents.book?.revisions.get(documents.parent)?.links ?? [];
  const matches = links.filter(link => link.at && link.target === target);
  if (matches.length !== 1) {
    throw new Error('design: Link one exact revision of the style guide first.');
  }
  const link = matches[0];
  if (design.link !== link) {
    design.link = link;
    design.library = null;
    design.error = '';
    linkedStyles(documents, link).then(library => {
      if (design.link === link) {
        design.library = library;
      }
    }).catch(error => {
      if (design.link === link) {
        design.error = error.message;
      }
    }).finally(() => {
      if (app.runtime.design === design && app.runtime.documents === documents) {
        renderDesign(app);
      }
    });
  }
  if (!design.library) {
    throw new Error(design.error || 'Loading linked styles…');
  }
  return design.library;
}

export function renderDesign(app, edited) {
  const state = app.runtime;
  const rows = app.data.solidCobaltBody;
  const view = state.inspector;
  if (view?.component && [...view.panes.keys()].some(id =>
    !state.items.some(item => item.id === id && item.kind === 'design'))) {
    app.actions.solidCobaltClearInspector();
  }
  if (!state.items.some(item => state.modules.get(item.kind)?.renderDesign)) {
    return;
  }
  const design = state.design ??= { valid: new Map() };
  const sheets = [];
  const examples = [];
  let imported = false;
  let linkedBlocks = [];
  for (const [index, item] of state.items.entries()) {
    const row = rows[index - 1];
    if (!row?.design) {
      continue;
    }
    const { text, css: rules } = item.value;
    if (!edited || item.id === edited) {
      const name = item.templateName || 'component';
      const label = (state.reader ? 'Inspect ' : 'Select ') + name;
      row.selectComponent = {
        'aria-label': label,
        title: state.reader ? label : label + ' · Enter to edit · Ctrl+Space for tools',
        'aria-keyshortcuts': state.reader ? null : 'Enter Control+Space Control+Enter'
      };
      row.samples ??= [];
      row.available ??= [];
    }
    const issues = [];
    const valid = design.valid.get(item.id) ?? {};
    design.valid.set(item.id, valid);
    function report(part, error, previous) {
      const hint = previous === undefined ? '' : ' Showing the last valid version.';
      issues.push(part + ' · ' + error.message + hint);
    }
    try {
      checkTemplate(text);
      valid.commands = commandNames(text);
      if (/data-simply-(list|field|transform)/i.test(text)) {
        const source = item.value.data ?? '';
        if (valid.template !== text || valid.source !== source) {
          const template = sampleTemplate(text);
          valid.template = text;
          valid.source = source;
          valid.error = null;
          const request = valid.request = {};
          template.render(source).then(result => {
            if (request === valid.request) {
              valid.html = result;
            }
          }).catch(error => {
            if (request === valid.request) {
              valid.error = error;
            }
          }).finally(() => {
            if (request === valid.request && state.design === design) {
              renderDesign(app, item.id);
            }
          });
        }
        if (valid.error) {
          report('Data', valid.error, valid.html);
        }
      }
      else {
        valid.request = null;
        valid.template = null;
        valid.html = text;
        if (item.value.data) {
          try {
            parseSample(item.value.data);
          }
          catch (error) {
            report('Data', error);
          }
        }
      }
    }
    catch (error) {
      valid.commands = [];
      valid.request = null;
      valid.template = null;
      report('HTML', error, valid.html);
    }
    let upgrade = false;
    let available = [];
    try {
      const match = rules.match(localImport);
      let sheet = rules;
      if (match) {
        if (imported) {
          throw new Error('design: Use a single linked guide per notebook.');
        }
        imported = true;
        const library = resolveStyles(app, design, match[1]);
        linkedBlocks = library.blocks;
        sheet = library.sheet + '\n' + rules.slice(match[0].length);
        if (!state.reader) {
          available = library.templates.map(entry => ({
            id: entry.id, label: 'Insert copy · ' + entry.templateName.trim()
          }));
        }
        upgrade = library.latest && library.latest.id !== design.link.at;
      }
      if (sheet.trim()) {
        validate(sheet);
      }
      valid.css = sheet;
    }
    catch (error) {
      report('CSS', error, valid.css);
    }
    row.issue = issues.join(' ');
    row.available = issues.length ? [] : available;
    row.adopt = { hidden: upgrade && !issues.length && !state.reader &&
      !state.documents.url && !state.documents.target ? null : '' };
    if (valid.css) {
      sheets.push(valid.css);
    }
    examples.push({ row, item, valid: valid.html });
  }
  let allStyles;
  const styles = sheets.join('\n');
  for (const { row, item, valid } of examples) {
    const preview = valid?.trim() ? specimen(styles, valid) : undefined;
    const srcdoc = preview;
    row.emptyLabel = srcdoc || state.reader ? '' : item.templateName || 'Edit component';
    const pane = view?.panes?.get(item.id);
    if (pane) {
      const detail = componentDetail(app, item.id);
      allStyles ??= styleBlocks(state.items, linkedBlocks);
      pane.styles = linksFor(allStyles, allStyles.find(block =>
        !block.linked && block.id === item.id), !state.reader);
      if (item.id === view.block) {
        view.styles = pane.styles;
      }
      for (const [key, links] of Object.entries(pane.styles.links)) {
        if (!app.api.sameValue(detail[key], links)) {
          detail[key] = links;
        }
      }
      const names = design.valid.get(item.id).commands;
      const commands = commandLinks(app, names);
      if (!app.api.sameValue(detail.commands, commands)) {
        detail.commands = commands;
      }
      detail.usesCount = commands.length + pane.styles.links.classes.length;
      detail.variablesCount = pane.styles.links.variables.length;
      detail.readersCount = pane.styles.links.readers.length;
      detail.name = item.templateName || '';
      detail.nameAction = item.templateName ? 'Rename' : 'Name template';
      detail.naming = { hidden: state.reader ? '' : null };
      detail.actions = { hidden: state.reader ? '' : null };
      detail.issue = row.issue;
      detail.feedback = {
        title: row.issue || null,
        tabindex: row.issue ? '0' : null
      };
      detail.samples = preview ? [{ frame: { srcdoc: preview } }] : [];
      detail.tokens = ink(item.value.text, html);
      detail.cssTokens = ink(item.value.css);
      detail.dataTokens = [...sampleTokens(item.value.data ?? '')];
      // A writer may clear the source before typing its replacement.
      // Keep that field mounted and visible for the rest of this visit.
      pane.showData ||= Boolean(item.value.data);
      detail.dataSection = { hidden: pane.showData ? null : '' };
      const blank = !item.value.text.trim() && !item.value.css.trim() && !pane.showData;
      const generate = design.valid.get(item.id).template && !item.value.data?.trim();
      detail.generateButton = { hidden: !state.reader && generate ? null : '' };
      detail.sampleButton = { hidden: !state.reader && blank ? null : '' };
      detail.available = row.available.map(entry => ({ ...entry }));
      detail.adopt = { ...row.adopt };
      pane.sources?.sync(item.value);
    }
    if (row.samples?.[0]?.frame.srcdoc !== srcdoc) {
      row.samples = srcdoc ? [{ frame: { srcdoc } }] : [];
    }
  }
  if (state.inspector === view && view?.component) {
    updateContext(app, view.routes.some(row => row.steps) ? resolveComponents(app) : null);
  }
}

function componentStation(app, id) {
  const index = app.data.solidCobaltComponent.findIndex(row => row.id === id);
  const panel = app.container.querySelector('.solid-cobalt-component-inspector');
  return panel.querySelectorAll('.solid-cobalt-station')[index];
}

async function createClassRule(app, name) {
  const state = app.runtime;
  const view = state.inspector;
  // Resolve the request against the live links. A stale button must never
  // insert another rule or turn arbitrary command text into CSS.
  const missing = view?.styles?.links.classes.find(link => link.target === name);
  if (!missing || state.reader || state.busy || state.mounting || state.composing) {
    return;
  }
  openSource(componentDetail(app, view.block), 'css');
  await app.binding.whenIdle();
  if (state.inspector !== view || state.reader || state.busy) {
    return;
  }
  const station = view.panes.get(view.block).element;
  const field = station.querySelector('textarea[data-source=css]');
  const end = field.value.length;
  const gap = !end || field.value.endsWith('\n\n') ? '' :
    field.value.endsWith('\n') ? '\n' : '\n\n';
  const opening = gap + missing.name + ' {\n  ';
  state.timeline.finish();
  field.focus({ preventScroll: true });
  field.setRangeText(opening + '\n}', end, end, 'end');
  field.setSelectionRange(end + opening.length, end + opening.length);
  field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  state.timeline.finish();
  await app.binding.whenIdle();
  if (field.matches(':focus')) {
    revealSelection(field);
  }
}

export async function followStyle(app, index) {
  if (String(index).startsWith('.')) {
    return createClassRule(app, index);
  }
  const state = app.runtime;
  const target = state.inspector?.styles?.targets[index];
  if (!target) {
    return;
  }
  const { block, part, offset, name } = target;
  if (block.linked) {
    const view = state.inspector;
    const id = styleId(block);
    const visit = view.visits.get(id) ?? { id, parent: view.block, linked: true };
    view.visits.set(id, visit);
    revealStep(view, visit);
    await showComponents(app, view.block);
    componentStation(app, id)?.querySelector('pre').focus();
    return;
  }
  const item = state.items.find(entry => entry.id === block.id);
  if (!item || item.kind !== 'design') {
    return;
  }
  const view = state.inspector;
  const prior = view.visits.get(item.id);
  if (prior) {
    revealStep(view, prior);
  }
  else {
    view.visits.set(item.id, {
      id: item.id, parent: view.block, reverse: target.reverse
    });
  }
  await showComponents(app, item.id);
  if (state.inspector !== view || view.block !== item.id) {
    return;
  }
  const detail = componentDetail(app, view.block);
  openSource(detail, part);
  const full = view.place.full;
  if (full && full !== part) {
    detail[full + 'Size'] = sizeButton(full, false);
    detail[part + 'Size'] = sizeButton(part, true);
    view.place.full = part;
  }
  await app.binding.whenIdle();
  if (state.inspector === view) {
    const panel = view.panes.get(item.id).element;
    const field = panel.querySelector('textarea[data-source="' + part + '"]');
    field.focus({ preventScroll: true });
    const length = part === 'html' ? name.length - 1 : name.length;
    field.setSelectionRange(offset, offset + length);
    revealSelection(field);
  }
}

export function commandUsers(state, name) {
  const users = [];
  for (const [index, item] of state.items.entries()) {
    if (item.kind === 'design' && state.design?.valid.get(item.id)?.commands?.includes(name)) {
      users.push({ id: item.id, label: item.templateName || 'Component in block ' + index });
    }
  }
  return users;
}

export async function generateData(app, button) {
  const state = app.runtime;
  const view = state.inspector;
  const template = state.design?.valid.get(view?.block)?.template;
  const field = button.closest('.solid-cobalt-design').querySelector('textarea[data-source=data]');
  if (!template || field.value.trim() || state.reader || state.busy ||
      state.mounting || state.composing) {
    return;
  }
  const source = sampleTemplate(template).generate();
  const detail = componentDetail(app, view.block);
  if (view.place.full) {
    detail[view.place.full + 'Size'] = sizeButton(view.place.full, false);
    view.place.full = null;
  }
  openSource(detail, 'data');
  detail.dataSection = { hidden: null };
  await app.binding.whenIdle();
  if (state.inspector !== view || !field.isConnected || field.value.trim()) {
    return;
  }
  state.timeline.finish();
  field.focus({ preventScroll: true });
  field.setRangeText(source, 0, field.value.length, 'start');
  field.dispatchEvent(new InputEvent('input', { bubbles: true }));
  state.timeline.finish();
  const first = source.indexOf('""');
  if (first >= 0) {
    field.setSelectionRange(first + 1, first + 1);
  }
  await app.binding.whenIdle();
  if (field.matches(':focus')) {
    revealSelection(field);
  }
}

export function copyTemplate(app, id) {
  const state = app.runtime;
  const source = state.design?.library?.templates.find(item => item.id === id);
  const position = app.data.solidCobaltBody.findIndex(row =>
    row.available?.some(option => option.id === id));
  if (state.reader || !source || position < 0) {
    return;
  }
  // The receiving author can edit this instance independently. A copy
  // never opts its new notebook into redistributing the template.
  const instance = app.api.block('design', source.value.text);
  if (source.value.data) {
    instance.value.data = source.value.data;
  }
  const items = state.items.slice();
  items.splice(position + 2, 0, instance);
  app.actions.solidCobaltClearInspector();
  app.actions.solidCobaltStructure(items, instance.id);
}

export function adopt(app) {
  const state = app.runtime;
  const { link, library } = state.design;
  const revision = library?.latest;
  if (!revision || state.reader || state.documents.url || state.documents.target) {
    return;
  }
  return app.actions.solidCobaltRun(async docs => {
    const current = docs.book.revisions.get(docs.parent);
    if (!current.links.includes(link) || !app.api.sameValue(docs.draft, current.blocks)) {
      throw new Error('design: Keep your edits before updating the style link.');
    }
    const latest = await linkedStyles(docs, link);
    if (!revision.blocks || latest.latest?.id !== revision.id) {
      throw new Error('design: The guide changed. Reopen this notebook before updating.');
    }
    validate(styleText(revision.blocks));
    const links = current.links.map(entry => entry === link
      ? { ...link, at: revision.id } : entry);
    await docs.keep({ links, description: 'Update linked styles' });
    renderDesign(app);
  }, 'Updating linked styles…');
}
