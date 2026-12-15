import { stepLabels } from './step-labels.mjs';
import { render } from '@muze-labs/cobalt-rich-text-note';
import {
  clearHighlights, inlineChanges, paintHighlights, paintStep
} from './inline-changes.mjs';
import { referenceSteps } from './branches.mjs';
import { lineage } from './paragraphs.mjs';
import { names, partsOf } from './field-note.mjs';
import { sameValue } from './history.mjs';
import { observationParts } from './table.mjs';

// Keep emphasis in the reference. Never activate links or pass arbitrary
// tags from a saved annotation to the rich text renderer.
export function referenceProse(fragment) {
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
  if (!entry?.parent) {
    return null;
  }
  if (entry.part) {
    const before = timeline.valueAt(entry.parent, entry.part);
    return partChange(entry.part, before, entry.value);
  }
  const before = timeline.stateAt(entry.parent);
  const changes = [];
  for (const [part, value] of Object.entries(entry.document)) {
    if (!sameValue(value, before[part])) {
      changes.push(partChange(part, before[part], value));
    }
  }
  const action = entry.snapshot ? 'Shared update' : entry.merged ? 'Merge' : 'Restored note';
  const label = action;
  if (changes.length === 1) {
    return changes[0];
  }
  const summary = changes.length ? changes.map(change =>
    names[change.part] || 'Cell ' + change.part).join(' · ') : 'Draft unchanged';
  return { label, summary, changes };
}

function partChange(part, before, value) {
  const pair = excerpts(before, value);
  const label = names[part] || 'Cell ' + part;
  const summary = pair ? '“' + pair.left + '” → “' + pair.right + '”'
    : lineage(part, before, value) || 'Formatting changed';
  const ranges = Intl.Segmenter ? inlineChanges(value, before).draft : [];
  // A deletion leaves a position but no new words to paint.
  return { part, label, summary, ranges, offset: pair?.offset ?? 0 };
}

function markChanges(data, cells, changed, step) {
  function mark(part) {
    return {
      'data-cn-changed': changed.includes(part) ? part : null,
      'data-cn-step': step?.part === part ||
        step?.changes?.some(change => change.part === part) ? part : null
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

function stepButton({ step, direction, colour, source }, labelFor) {
  const previous = direction === 'previous';
  const label = (source ? source + ' · ' : '') + labelFor(step.id);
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
    currentLabel: '', referenceLabel: '', differences: {}, nextDifference: {},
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
      const preview = side === 'preview';
      const previous = this.note.comparison;
      const returned = previous?.id === id && previous.returned;
      const show = previous?.show ?? true;
      if (this.note.comparison) {
        this.actions.cnEndComparison();
      }
      const step = stepChange(timeline, id);
      if (!preview && show && step && id !== timeline.data.current) {
        side = 'reference';
      }
      this.note.comparison = {
        id, parts, cells, show, step, preview, returned, reveal: true
      };
      Object.assign(this.data, referenceView(parts, cells));
      this.data.comparisonBar = { hidden: null };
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
      view.labelFor = stepLabels(entries);
      this.data.referenceLabel = view.labelFor(view.id);
      this.data.referenceSteps = referenceSteps(entries, view.id)
        .map(choice => stepButton(choice, view.labelFor));
    },
    cnSide(side) {
      this.actions.cnClearLocation();
      this.note.comparison.side = side;
      this.actions.cnSyncNotes();
      this.data.spread = {
        'data-cn-side': side === 'preview' ? null : side,
        'data-cn-preview': side === 'preview' ? '' : null
      };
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
      this.data.currentLabel = view.labelFor(this.note.timeline.data.current);
      this.data.differenceLabel = '';
      this.data.differenceText = '';
      const draft = partsOf(this.note.draft);
      const changed = view.show && !view.preview
        ? changedParts(draft, view.parts, view.cells) : [];
      const step = view.preview || view.show ? view.step : null;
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
      this.actions.cnClearLocation();
      const { cells } = this.note.comparison;
      clearHighlights();
      mirrorValues(this.data, cells, null, []);
      markChanges(this.data, cells, []);
      this.note.comparison = null;
      this.actions.cnSyncNotes();
      this.data.comparisonBar = { hidden: '' };
      this.data.spread = { 'data-cn-side': null, 'data-cn-preview': null };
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
      if (this.note.comparison.preview) {
        await this.actions.cnInspectStep(Number(id), false);
      }
      else {
        this.actions.cnCompareStep(Number(id), 'reference');
      }
      const view = this.note.comparison;
      this.data.historyMessage = 'Read-only · ' + this.data.referenceLabel;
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
