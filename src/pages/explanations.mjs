import { validId } from '../notebook/identity.mjs';
import { resultBinding, resultMarker } from '../calculation/values.mjs';

// A named style opts in this placement only. Leave ambiguous figures and
// missing sections readable. Do not infer a relationship from the wording.
export function explanations(items) {
  const style = items[0]?.explanationStyle;
  const sections = new Map();
  if (!style) {
    return sections;
  }
  for (let i = 1; i < items.length - 1; i++) {
    const figure = items[i];
    const heading = items[i + 1];
    if (figure.kind !== 'prose' || figure.paragraph !== style ||
        heading.kind !== 'heading' || !heading.value.text.trim()) {
      continue;
    }
    const { text, annotations } = figure.value;
    const marks = annotations.map(mark => resultBinding(mark.tag)).filter(Boolean);
    if (marks.length !== 1 || !text.includes(resultMarker) ||
        !validId(marks[0].id)) {
      continue;
    }
    let end = i + 2;
    while (end < items.length && !(items[end].kind === 'heading' &&
        items[end].level <= heading.level)) {
      end++;
    }
    sections.set(figure.id, {
      result: 'urn:uuid:' + marks[0].id,
      heading, blocks: items.slice(i + 1, end)
    });
    // For this trial a nested figure stays inspectable inside its parent.
    i = end - 1;
  }
  return sections;
}

export function showExplanations(app, focus) {
  const state = app.runtime;
  const rows = app.data.solidCobaltBody;
  if (!state.items[0].explanationStyle && !state.explanations?.size) {
    return;
  }
  const sections = explanations(state.items);
  const folded = new Map();
  for (const [id, section] of sections) {
    if (section.blocks.some(item => item.id === focus)) {
      state.openExplanations.add(id);
    }
    if (!state.openExplanations.has(id)) {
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
  for (const row of rows) {
    const section = sections.get(row.id);
    row.attributes['data-folded'] = folded.has(row.id) ? '' : null;
    row.explanation = { hidden: section ? null : '' };
    if (section) {
      const open = state.openExplanations.has(row.id);
      row.expansion = { 'aria-expanded': String(open) };
      row.question = open ? 'Hide explanation' : section.heading.value.text;
    }
  }
}

export const explanationCommands = {
  solidCobaltInspectFigure(element, id) {
    const section = this.runtime.explanations.get(id);
    if (section) {
      return this.actions.solidCobaltExplore(section.result, element);
    }
  },
  async solidCobaltExplain(element, id) {
    const state = this.runtime;
    const section = state.explanations.get(id);
    if (!section || state.mounting || state.busy) {
      return;
    }
    const open = !state.openExplanations.has(id);
    if (open) {
      state.openExplanations.add(id);
    }
    else {
      state.openExplanations.delete(id);
    }
    state.controller.clearSelection();
    state.rows = [];
    showExplanations(this);
    this.actions.solidCobaltActive(id);
    await this.binding.whenIdle();
    if (!state.editors.has(id) || state.explanations.get(id)?.heading !== section.heading ||
        state.openExplanations.has(id) !== open) {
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
    trigger.scrollIntoView({
      block: open ? 'start' : 'center', behavior: smooth ? 'smooth' : 'instant'
    });
  }
};
