import { render } from '@muze-labs/cobalt-rich-text-note';
import {
  clearHighlights, inlineChanges, paintHighlights, paintStep
} from './inline-changes.mjs';
import { referenceSteps } from './branches.mjs';
import { names, partsOf } from './field-note.mjs';
import { sameValue } from './history.mjs';
import { observationParts } from './table.mjs';

// Keep emphasis in the reference. Never activate links or pass arbitrary
// tags from a saved annotation to the rich text renderer.
function referenceProse(fragment) {
  const annotations = fragment.annotations.filter(item =>
    /^<\/?(strong|em|u)>$/.test(item.tag));
  return render({ text: fragment.text, annotations });
}

function referenceView(parts, cells) {
  const rows = [];
  for (const [address, { row, field }] of Object.entries(cells)) {
    rows[row] ??= {};
    rows[row][field] = parts[address];
  }
  return {
    referenceOpening: referenceProse(parts.opening),
    referenceCode: parts.code.text,
    referenceCaption: referenceProse(parts.caption),
    referenceRows: rows,
    referenceEnding: referenceProse(parts.ending)
  };
}

export function changedParts(current, reference, cells) {
  const order = ['opening', 'code', 'caption', ...Object.keys(cells), 'ending'];
  return order.filter(key => !sameValue(current[key], reference[key]));
}

// Centre a short reading aid on the first mismatch. A pair of excerpts
// describes the two states without inferring an edit between branches.
function excerpts(draft, fixed) {
  const left = draft.text ?? draft;
  const right = fixed.text ?? fixed;
  if (left === right) {
    return null;
  }
  const a = Array.from(left);
  const b = Array.from(right);
  let first = 0;
  let offset = 0;
  while (a[first] === b[first]) {
    // Count whole code points for excerpts and UTF-16 units for ranges.
    offset += a[first].length;
    first++;
  }
  const start = Math.max(0, first - 8);
  const end = start + 24;
  function excerpt(chars) {
    const prefix = start ? '…' : '';
    const suffix = chars.length > end ? '…' : '';
    const text = chars.slice(start, end).join('').replaceAll('\n', '↵');
    return prefix + (text || '(empty)') + suffix;
  }
  return { left: excerpt(a), right: excerpt(b), offset };
}

export function differenceText(draft, fixed) {
  const pair = excerpts(draft, fixed);
  return pair ? 'Editing “' + pair.left + '” · Read-only “' + pair.right + '”'
    : 'Formatting differs';
}

// This comparison follows one parent link. Its result stays the same
// while the writer edits the other sheet or approaches from another fork.
export function stepChange(timeline, id) {
  const entry = timeline.data.entries.find(step => step.id === id);
  if (!entry?.part || entry.parent === null) {
    return null;
  }
  const { parent, part, value } = entry;
  const before = timeline.valueAt(parent, part);
  const pair = excerpts(before, value);
  const label = 'Step #' + id + ' · ' + (names[part] || 'Cell ' + part);
  const summary = pair ? '“' + pair.left + '” → “' + pair.right + '”'
    : 'Formatting changed';
  const ranges = Intl.Segmenter ? inlineChanges(value, before).draft : [];
  // A deletion leaves a position but no new words to paint.
  return { part, label, summary, ranges, offset: pair?.offset ?? 0 };
}

function markChanges(data, cells, changed, step) {
  function mark(part) {
    return {
      'data-cn-changed': changed.includes(part) ? part : null,
      'data-cn-step': step?.part === part ? part : null
    };
  }
  for (const part of Object.keys(names)) {
    data[part + 'Mark'] = mark(part);
  }
  for (const [address, { row, field }] of Object.entries(cells)) {
    const key = field + 'Mark';
    data.rows[row][key] = mark(address);
    data.referenceRows[row][key] = mark(address);
  }
}

// A native textarea exposes no text nodes for Range. SimplyFlow keeps
// an inert copy behind each changed field solely for the highlight layer.
function mirrorValues(data, cells, draft, changed) {
  data.codeMirror = changed.includes('code') ? draft.code.text : '';
  for (const [address, { row, field }] of Object.entries(cells)) {
    data.rows[row][field + 'Mirror'] = changed.includes(address) ? draft[address] : '';
  }
}

function stepButton({ step, direction, colour }) {
  const previous = direction === 'previous';
  const label = '#' + step.id + (step.revision ? ' · ' + step.revision : '');
  const title = (previous ? 'Previous step ' : 'Next step ') + label;
  return {
    id: step.id, label,
    attributes: {
      'aria-label': title, title, 'data-direction': direction,
      style: colour ? '--cn-track:' + colour : null
    }
  };
}

export const comparison = {
  data: {
    comparisonBar: { hidden: '' }, spread: {}, draftTab: {}, referenceTab: {},
    currentNumber: '', referenceNumber: '', differences: {}, nextDifference: {},
    differenceCount: '', differenceLabel: '', differenceText: '',
    comparisonWarning: '', referenceRows: [], referenceSteps: [],
    stepLabel: '', stepSummary: '',
    referenceOpening: '', referenceCaption: '', referenceCode: '', referenceEnding: ''
  },
  actions: {
    cnCompareStep(id, side = 'draft') {
      const timeline = this.note.timeline;
      timeline.finish();
      const parts = timeline.stateAt(id);
      const cells = observationParts(this.note.draft.rows);
      const show = this.note.comparison?.show ?? true;
      if (this.note.comparison) {
        this.actions.cnEndComparison();
      }
      const step = stepChange(timeline, id);
      if (show && step && id !== timeline.data.current) {
        side = 'reference';
      }
      this.note.comparison = { id, parts, cells, show, step, reveal: true };
      Object.assign(this.data, referenceView(parts, cells));
      this.data.comparisonBar = { hidden: null };
      this.data.referenceNumber = '#' + id;
      this.actions.cnSide(side);
      this.actions.cnDifferences();
    },
    cnReferenceSteps() {
      const view = this.note.comparison;
      if (!view) {
        return;
      }
      const { entries } = this.note.timeline.data;
      view.lastEntry = entries.at(-1);
      this.data.referenceSteps = referenceSteps(entries, view.id).map(stepButton);
    },
    cnSide(side) {
      this.note.comparison.side = side;
      this.data.spread = { 'data-cn-side': side };
      this.data.draftTab = { 'aria-pressed': String(side === 'draft') };
      this.data.referenceTab = { 'aria-pressed': String(side === 'reference') };
    },
    async cnHighlightWords(draft, changed, step) {
      const view = this.note.comparison;
      if (!step && !changed.length && !view.highlights) {
        return;
      }
      mirrorValues(this.data, view.cells, draft, changed);
      if (!changed.length && !step) {
        view.highlights = null;
        clearHighlights();
        return;
      }
      const changes = {};
      view.highlights = changes;
      await this.binding.whenIdle();
      // A newer edit or comparison can supersede this one during binding.
      if (this.note.comparison?.highlights !== changes || this.note.composing) {
        return;
      }
      if (CSS.highlights && Intl.Segmenter) {
        for (const part of changed) {
          changes[part] = inlineChanges(draft[part], view.parts[part]);
        }
        paintHighlights(this.container, changes);
      }
      if (step) {
        paintStep(this.container, step, view.reveal);
        view.reveal = false;
      }
    },
    cnDifferences() {
      const view = this.note.comparison;
      if (!view) {
        return;
      }
      // A new edit can add a path, and cancelling a cell can remove it.
      // Avoid rebuilding the tree on each keystroke of a grouped edit.
      if (view.lastEntry !== this.note.timeline.data.entries.at(-1)) {
        this.actions.cnReferenceSteps();
      }
      this.data.currentNumber = '#' + this.note.timeline.data.current;
      this.data.differenceLabel = '';
      this.data.differenceText = '';
      const draft = partsOf(this.note.draft);
      const changed = view.show ? changedParts(draft, view.parts, view.cells) : [];
      const step = view.show ? view.step : null;
      if (!sameValue(view.changed, changed)) {
        view.changed = changed;
        view.last = null;
        markChanges(this.data, view.cells, changed, step);
        this.data.stepLabel = step?.label ?? '';
        this.data.stepSummary = step?.summary ?? '';
        const count = changed.length;
        this.data.differences = { 'aria-pressed': String(view.show) };
        this.data.nextDifference = {
          hidden: view.show ? null : '',
          disabled: count ? null : ''
        };
        this.data.differenceCount = count ? 'Next diff · ' + count : 'Matches draft';
      }
      // The words may change on every keystroke within the same part.
      this.actions.cnHighlightWords(draft, changed, step);
    },
    cnEndComparison() {
      const { cells } = this.note.comparison;
      clearHighlights();
      mirrorValues(this.data, cells, null, []);
      markChanges(this.data, cells, []);
      this.note.comparison = null;
      this.data.comparisonBar = { hidden: '' };
      this.data.spread = { 'data-cn-side': null };
      this.data.referenceRows = [];
      this.data.referenceSteps = [];
      this.data.stepLabel = '';
      this.data.stepSummary = '';
      this.data.referenceOpening = '';
      this.data.referenceCode = '';
      this.data.referenceCaption = '';
      this.data.referenceEnding = '';
    }
  },
  commands: {
    async cnCompare(button, id) {
      this.actions.cnCompareStep(Number(id));
      button.closest('dialog').close();
      await this.binding.whenIdle();
      this.container.querySelector('#cn-differences').focus({ preventScroll: true });
    },
    async cnBrowseReference(button, id) {
      const direction = button.dataset.direction;
      this.actions.cnCompareStep(Number(id), 'reference');
      const view = this.note.comparison;
      this.data.historyMessage = 'Read-only #' + id;
      await this.binding.whenIdle();
      if (this.note.comparison !== view) {
        return;
      }
      const group = this.container.querySelector('.cn-reference-steps');
      const onward = group.querySelector('[data-direction="' + direction + '"]');
      const target = onward || group.querySelector('button');
      target?.focus();
    },
    cnChooseSide(button) {
      this.actions.cnSide(button.dataset.cnPane);
    },
    cnToggleDifferences() {
      const view = this.note.comparison;
      view.show = !view.show;
      view.reveal = view.show;
      view.changed = undefined;
      this.actions.cnDifferences();
    },
    async cnNextDifference(button) {
      const view = this.note.comparison;
      const parts = view.changed;
      if (!parts.length) {
        return;
      }
      const index = (parts.indexOf(view.last) + 1) % parts.length;
      const part = parts[index];
      view.last = part;
      const label = names[part] || 'Cell ' + part;
      this.data.differenceLabel = label + ' · ' + (index + 1) + ' of ' + parts.length;
      const draft = partsOf(this.note.draft);
      this.data.differenceText = differenceText(draft[part], view.parts[part]);
      this.data.historyMessage = this.data.differenceLabel + ' · ' +
        this.data.differenceText;
      button.focus({ preventScroll: true });
      await this.binding.whenIdle();
      const selector = '[data-cn-changed="' + part + '"]';
      const pair = this.container.querySelectorAll(selector);
      const visible = Array.from(pair).find(el => el.checkVisibility({
        visibilityProperty: true
      }));
      visible?.scrollIntoView({ block: 'center' });
    },
    cnStopComparing() {
      this.actions.cnEndComparison();
      this.container.querySelector('[data-simply-command="cnHistory"]')
        .focus({ preventScroll: true });
    }
  }
};
