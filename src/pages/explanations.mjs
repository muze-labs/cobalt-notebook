import { validId } from '../notebook/identity.mjs';
import { resultBinding, resultMarker, resultTag } from '../calculation/values.mjs';

// A connection belongs to this paragraph, not to every use of a formula.
export function figureResult(item) {
  if (item?.kind !== 'prose' || !item.value?.text.includes(resultMarker)) {
    return;
  }
  const marks = item.value.annotations.map(mark => resultBinding(mark.tag)).filter(Boolean);
  if (marks.length === 1 && validId(marks[0].id)) {
    return 'urn:uuid:' + marks[0].id;
  }
}

// Render only the linked occurrence as an action in Read mode. Keep
// the stored annotations and editable fragment on the ordinary binding.
export function displayFragment(item, state) {
  const value = structuredClone(item.value);
  const section = state.reader && state.explanations?.get(item.id);
  if (section) {
    for (const mark of value.annotations) {
      const result = resultBinding(mark.tag);
      if (result && section.result === 'urn:uuid:' + result.id) {
        mark.tag = resultTag(result.id, result.instance, item.id.slice(9));
      }
    }
  }
  return value;
}

function sectionAt(items, index) {
  const heading = items[index];
  if (heading?.kind !== 'heading' || !heading.value.text.trim()) {
    return;
  }
  let end = index + 1;
  while (end < items.length && !(items[end].kind === 'heading' &&
      items[end].level <= heading.level)) {
    end++;
  }
  return { heading, blocks: items.slice(index, end) };
}

export function explanations(items) {
  const style = items[0]?.explanationStyle;
  const candidates = new Map();
  for (const [index, figure] of items.entries()) {
    if (figure.noExplanation || (!figure.explanationTarget &&
        (!style || figure.paragraph !== style))) {
      continue;
    }
    const result = figureResult(figure);
    if (!result) {
      continue;
    }
    // Older templates only identified the section by its position.
    const target = figure.explanationTarget
      ? items.findIndex(item => item.id === figure.explanationTarget) : index + 1;
    const section = sectionAt(items, target);
    if (section) {
      candidates.set(figure.id, { result, ...section });
    }
  }
  // Never hide a trigger inside its own section or another disclosure.
  const sections = new Map();
  for (const [id, section] of candidates) {
    if (!section.blocks.some(item => candidates.has(item.id))) {
      sections.set(id, section);
    }
  }
  return sections;
}

// Capture an old template's pairing only on an edit that would displace
// its heading. Opening and reading never rewrite a notebook.
export function preserveExplanations(before, next) {
  if (!before[0].explanationStyle) {
    return next;
  }
  const old = explanations(before);
  return next.map((item, index) => {
    const section = old.get(item.id);
    if (!section || item.explanationTarget || item.noExplanation ||
        next[index + 1]?.id === section.heading.id || !figureResult(item)) {
      return item;
    }
    return { ...item, explanationTarget: section.heading.id };
  });
}

export function explanationOptions(state, id, result) {
  const figure = result && state.items.find(item => item.id === id);
  if (!figureResult(figure)) {
    return [];
  }
  const section = state.explanations?.get(id);
  const target = figure.explanationTarget ?? section?.heading.id;
  const choices = [];
  for (const [index, item] of state.items.entries()) {
    if (item.kind !== 'heading' || item.id === target) {
      continue;
    }
    const choice = sectionAt(state.items, index);
    if (choice && !choice.blocks.some(block =>
        block.id === id || state.explanations?.has(block.id))) {
      choices.push({ pair: id + '/' + item.id, label: item.value.text });
    }
  }
  return [{
    id, choices,
    label: section ? 'Opens · ' + section.heading.value.text
      : target ? 'Explanation unavailable. Choose a section or create one.' : '',
    remove: { hidden: target ? null : '' },
    choose: { hidden: choices.length ? null : '' }
  }];
}

function connect(app, id, target, create = false) {
  const state = app.runtime;
  const index = state.items.findIndex(item => item.id === id);
  const current = state.items[index];
  if (state.reader || state.busy || state.mounting || state.composing ||
      !figureResult(current)) {
    return;
  }
  const items = state.items.slice();
  const figure = { ...current };
  items[index] = figure;
  delete figure.noExplanation;
  delete figure.explanationTarget;
  let focus = id;
  if (create) {
    const heading = app.api.block('heading', 'Explanation');
    const body = app.api.block('prose');
    // A following sibling bounds the new section. Otherwise inserting a
    // heading here could fold the rest of the author's text into it.
    const next = items[index + 1];
    if (next?.kind === 'heading') {
      heading.level = next.level;
      items.splice(index + 1, 0, heading, body);
    }
    else {
      heading.level = 1;
      items.push(heading, body);
    }
    target = heading.id;
    focus = body.id;
  }
  if (target) {
    figure.explanationTarget = target;
    const next = explanations(items);
    if (!next.has(id) || [...state.explanations.keys()].some(key => !next.has(key))) {
      state.host.notify('Choose a section that does not contain another explanation link.');
      return;
    }
  }
  else {
    figure.noExplanation = true;
  }
  app.actions.solidCobaltClearInspector();
  state.active = id;
  app.actions.solidCobaltStructure(items, focus);
}

export function showExplanations(app, focus) {
  const state = app.runtime;
  const rows = app.data.solidCobaltBody;
  const sections = explanations(state.items);
  const folded = new Map();
  // Figures sharing one section also share its disclosure state.
  for (const [id, section] of sections) {
    if (section.blocks.some(item => item.id === focus)) {
      state.openExplanations.add(section.heading.id);
    }
    if (!state.openExplanations.has(section.heading.id)) {
      for (const item of section.blocks) {
        folded.set(item.id, id);
      }
    }
  }
  if (state.rows.some(row => folded.has(row.id))) {
    state.controller.clearSelection();
    state.rows = [];
    state.controller.setAdapters([]);
  }
  state.explanations = sections;
  state.folded = folded;
  for (const [index, row] of rows.entries()) {
    const section = sections.get(row.id);
    row.attributes['data-folded'] = folded.has(row.id) ? '' : null;
    const item = state.items[index + 1];
    const missing = !state.reader && !section && item?.explanationTarget && figureResult(item);
    row.repair = { hidden: missing ? null : '' };
    row.explanation = { hidden: section ? null : '' };
    if (section) {
      const open = state.openExplanations.has(section.heading.id);
      row.expansion = { 'aria-expanded': String(open) };
      row.question = open ? 'Hide explanation' : section.heading.value.text;
    }
  }
}

function tool(action, label, icon) {
  return { action, label, icon: { href: '../assets/feather-icons.svg#' + icon } };
}

function figureActions(state, item) {
  const section = state.explanations.get(item.id);
  const tools = [];
  if (section) {
    const open = state.openExplanations.has(section.heading.id);
    tools.push(tool('toggle', open ? 'Hide' : 'Show', open ? 'eye-off' : 'eye'));
  }
  tools.push(section || item.explanationTarget
    ? tool('remove', 'Remove explanation', 'minus-circle')
    : tool('add', 'Add explanation', 'message-square'));
  tools.push(tool('link', 'Link explanation', 'link'));
  tools.push(tool('inspect', 'Inspect', 'sidebar'));
  return tools;
}

export async function showFigureTools(app, item, element, choosing = false) {
  const state = app.runtime;
  const bar = app.container.querySelector('.solid-cobalt-figure-bar');
  const target = { item, element };
  state.figureTools = target;
  if (choosing) {
    const [options] = explanationOptions(state, item.id, figureResult(item));
    if (!options?.choices.length) {
      state.figureTools = null;
      state.host.notify('No other suitable section. Add a heading outside this figure’s section.');
      return;
    }
    const choices = options.choices.map(({ pair, label }) => tool(pair, label, 'link'));
    app.data.solidCobaltFigureTools = [...choices, tool('back', 'Back', 'arrow-left')];
  }
  else {
    app.data.solidCobaltFigureTools = figureActions(state, item);
  }
  // Measure the new buttons before exposing a tappable target.
  app.data.solidCobaltFigureBar = {
    style: 'visibility:hidden;', 'data-choosing': choosing ? '' : null
  };
  await app.binding.whenIdle();
  if (state.figureTools !== target || !element.isConnected || state.reader) {
    return;
  }
  element.focus({ preventScroll: true });
  bar.showPopover({ source: element });
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  function position() {
    if (!element.isConnected || !bar.matches(':popover-open')) {
      listeners.abort();
      return;
    }
    const rect = element.getBoundingClientRect();
    const area = element.closest('.solid-cobalt-draft').getBoundingClientRect();
    if (rect.bottom < area.top || rect.top > area.bottom) {
      bar.hidePopover();
      return;
    }
    const width = bar.getBoundingClientRect().width;
    const center = rect.left + rect.width / 2;
    const left = Math.max(8, Math.min(center - width / 2, innerWidth - width - 8));
    const above = rect.bottom + bar.offsetHeight + 16 > area.bottom;
    const placement = app.api.placeToolbar(bar, {
      left, top: rect.top, bottom: above ? innerHeight : rect.bottom
    });
    const arrow = Math.min(width - 7, Math.max(7, center - left));
    app.data.solidCobaltFigureBar = {
      style: placement + '--solid-arrow-x:' + arrow + 'px;',
      'data-choosing': choosing ? '' : null,
      'data-solid-side': above ? 'above' : 'below'
    };
  }
  bar.addEventListener('beforetoggle', () => {
    listeners.abort();
    if (state.figureTools === target) {
      state.figureTools = null;
    }
  }, options);
  window.addEventListener('scroll', position, { ...options, capture: true });
  window.addEventListener('resize', position, options);
  position();
  await app.binding.whenIdle();
  if (state.figureTools === target && bar.matches(':popover-open')) {
    bar.querySelector('button').focus({ preventScroll: true });
  }
}

export const explanationCommands = {
  solidCobaltFigureTool(button, action) {
    const state = this.runtime;
    const target = state.figureTools;
    button.closest(':popover-open')?.hidePopover();
    if (!target || !state.items.includes(target.item) || state.reader) {
      return;
    }
    const { item, element } = target;
    if (action === 'link' || action === 'back') {
      return showFigureTools(this, item, element, action === 'link');
    }
    if (action.startsWith(item.id + '/')) {
      return this.commands.call('solidCobaltChooseExplanation', button, action);
    }
    if (action === 'inspect') {
      return this.actions.solidCobaltExplore(figureResult(item), element);
    }
    if (action === 'toggle') {
      return this.commands.call('solidCobaltExplain', element, item.id);
    }
    if (action === 'add' || action === 'remove') {
      connect(this, item.id, null, action === 'add');
    }
  },
  solidCobaltLinkExplanation(button) {
    const state = this.runtime;
    const item = state.items.find(row => row.id === state.active);
    const editor = state.editors.get(state.active);
    const result = editor?.element.querySelector('[data-solid-cobalt-result]');
    if (result && figureResult(item)) {
      button.closest(':popover-open')?.hidePopover();
      return showFigureTools(this, item, result, true);
    }
  },
  solidCobaltAddExplanation(element, id) {
    element?.closest(':popover-open')?.hidePopover();
    connect(this, id || this.runtime.active, null, true);
  },
  solidCobaltChooseExplanation(element, pair) {
    const [id, target] = pair.split('/');
    connect(this, id, target);
  },
  solidCobaltUnlinkExplanation(element, id) {
    connect(this, id || this.runtime.active, null);
  },
  solidCobaltInspectFigure(element, id) {
    const item = this.runtime.items.find(row => row.id === id);
    const result = figureResult(item);
    if (result) {
      return this.actions.solidCobaltExplore(result, element);
    }
  },
  async solidCobaltExplain(element, id) {
    const state = this.runtime;
    const section = state.explanations.get(id);
    if (!section || state.mounting || state.busy) {
      return;
    }
    const open = !state.openExplanations.has(section.heading.id);
    if (open) {
      state.openExplanations.add(section.heading.id);
    }
    else {
      state.openExplanations.delete(section.heading.id);
    }
    state.controller.clearSelection();
    state.rows = [];
    showExplanations(this);
    this.actions.solidCobaltActive(id);
    // A writer may already have moved into the newly visible section.
    // Do not steal focus or redirect a block menu to the trigger.
    const document = this.container.ownerDocument;
    const previousFocus = document.activeElement;
    await this.binding.whenIdle();
    if (state.active !== id || document.activeElement !== previousFocus ||
        !state.editors.has(id) || state.explanations.get(id)?.heading !== section.heading ||
        state.openExplanations.has(section.heading.id) !== open) {
      return;
    }
    const trigger = state.editors.get(id).element.closest('li[data-block-id]')
      .querySelector('.solid-cobalt-explain');
    trigger.focus({ preventScroll: true });
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open && smooth) {
      const rows = section.blocks.map(item =>
        state.editors.get(item.id).element.closest('li[data-block-id]'));
      const heights = rows.map(row => getComputedStyle(row).height);
      for (const [index, row] of rows.entries()) {
        row.animate([
          { height: '0px', overflow: 'clip', opacity: 0 },
          { height: heights[index], overflow: 'clip', opacity: 1 }
        ], { duration: 360, easing: 'ease-out' });
      }
    }
    const index = state.items.findIndex(item => item.id === id);
    const adjacent = state.items[index + 1]?.id === section.heading.id;
    const destination = open && !adjacent
      ? state.editors.get(section.heading.id).element : trigger;
    destination.scrollIntoView({
      block: open ? 'start' : 'center', behavior: smooth ? 'smooth' : 'instant'
    });
  }
};
