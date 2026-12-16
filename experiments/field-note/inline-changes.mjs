import { addRanges } from '../../src/history/inline-changes.mjs';
export { tokens, inlineChanges } from '../../src/history/inline-changes.mjs';

export function clearHighlights() {
  CSS.highlights?.delete('cn-draft-change');
  CSS.highlights?.delete('cn-reference-change');
  CSS.highlights?.delete('cn-step-change');
  CSS.highlights?.delete('cn-note-selection');
}

export function paintHighlights(container, changes) {
  const draft = new Highlight();
  const reference = new Highlight();
  for (const [part, ranges] of Object.entries(changes)) {
    const selector = '[data-cn-changed="' + part + '"]';
    const editor = container.querySelector('main ' + selector);
    const fixed = container.querySelector('.cn-reference ' + selector);
    const mirror = editor.querySelector('.cn-mirror');
    if (mirror) {
      mirror.scrollLeft = editor.querySelector('textarea').scrollLeft;
    }
    addRanges(draft, mirror ?? editor, ranges.draft);
    const text = fixed.querySelector('[data-simply-field]');
    addRanges(reference, text, ranges.reference);
  }
  CSS.highlights.set('cn-draft-change', draft);
  CSS.highlights.set('cn-reference-change', reference);
}

// Use the first changed line, since a block can be much taller than the
// visible page. Keep the writer's scroll position for an edit in view.
function revealStep(scroller, block, text, range) {
  const box = range?.getClientRects()[0] ?? block.getBoundingClientRect();
  const page = scroller.getBoundingClientRect();
  if (box.top < page.top || box.bottom > page.bottom) {
    const height = Math.min(box.height, page.height);
    scroller.scrollTop += box.top - page.top - (page.height - height) / 2;
  }
  if (text.tagName === 'PRE') {
    const code = text.getBoundingClientRect();
    if (box.left < code.left || box.right > code.right) {
      text.scrollLeft += box.left - code.left - code.width / 3;
    }
  }
}

// Keep the passage visible when focus leaves prose for the sidebar.
// Textarea contents cannot host a Range. The quoted text is always shown.
export function highlightPassage(container, target, reference) {
  CSS.highlights?.delete('cn-note-selection');
  if (!target.end || !CSS.highlights) {
    return;
  }
  const selector = reference ? '.cn-reference [data-cn-part="' + target.part + '"]'
    : '#cn-' + target.part;
  const block = container.querySelector(selector);
  if (block) {
    const ranges = new Highlight();
    addRanges(ranges, block, [[target.start, target.end]]);
    ranges.priority = 2;
    CSS.highlights.set('cn-note-selection', ranges);
  }
}

// A note can point somewhere other than the edit shown in History.
// In the draft, a bound attribute locates the block and its native field
// mirror. In previews the text is already available in the reference.
export function revealTarget(container, view, target) {
  const reference = container.querySelector('.cn-reference');
  const cell = view?.cells[target.part];
  let block;
  if (!view) {
    block = container.querySelector('main [data-cn-located]');
  }
  else if (cell) {
    const row = reference.querySelector('tbody').rows[cell.row];
    block = row.querySelector('[data-simply-field$=".' + cell.field + '"]');
  }
  else {
    block = reference.querySelector('[data-cn-part="' + target.part + '"]');
  }
  if (!block) {
    return;
  }
  const text = block.querySelector('.cn-mirror') ?? block;
  const field = block.querySelector('textarea');
  if (field) {
    text.scrollLeft = field.scrollLeft;
  }
  const ranges = new Set();
  addRanges(ranges, text, [[target.start, target.end ?? target.start]]);
  const first = ranges.values().next().value;
  revealStep(container.querySelector('.cn-scroll'), block, text, first);
  if (field && target.end) {
    field.scrollLeft = text.scrollLeft;
  }
  CSS.highlights?.delete('cn-note-selection');
  if (first && target.end && CSS.highlights) {
    const selection = new Highlight(first);
    selection.priority = 2;
    CSS.highlights.set('cn-note-selection', selection);
  }
  return first;
}

export function paintStep(container, step, reveal) {
  const ranges = CSS.highlights ? new Highlight() : new Set();
  for (const change of step.changes ?? [step]) {
    const selector = '.cn-reference [data-cn-step="' + change.part + '"]';
    const block = container.querySelector(selector);
    const text = block.querySelector('[data-simply-field]');
    addRanges(ranges, text, change.ranges);
    if (reveal) {
      if (!ranges.size) {
        // A collapsed range locates a deletion even in a long paragraph.
        addRanges(ranges, text, [[change.offset, change.offset]]);
      }
      const first = ranges.values().next().value;
      revealStep(container.querySelector('.cn-scroll'), block, text, first);
      reveal = false;
    }
  }
  if (CSS.highlights) {
    ranges.priority = 1;
    CSS.highlights.set('cn-step-change', ranges);
  }
}
