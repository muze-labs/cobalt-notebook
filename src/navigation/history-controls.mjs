import { editTitle, revisionNames, stepLabel, stepLabels } from './step-labels.mjs';
import { alternativeText, nameAlternative } from './alternatives.mjs';
import { sharedSteps } from './local-writers.mjs';
import { authorName } from './authors.mjs';
import { discussionLinks, linkedSteps } from './discussions.mjs';
import { sameValue } from './history.mjs';
import { lineage } from './paragraphs.mjs';
import { model } from '@muze-labs/simplyflow/model';
import { effect, raw } from '@muze-labs/simplyflow/state';
import { branchMap, historyView, revealStep, toggleHistory } from './branches.mjs';
import { names } from './field-note.mjs';

function partName(part) {
  return names[part] || 'Cell ' + part;
}

// A display hint only. Similar words do not establish edit identity.
function summary(previous, value) {
  const before = previous.text ?? previous;
  const after = value.text ?? value;
  if (before === after) {
    return 'Formatting changed';
  }
  let offset = 0;
  while (before[offset] === after[offset]) {
    offset++;
  }
  const start = Math.max(0, offset - 22);
  function excerpt(text) {
    const end = start + 64;
    const prefix = start ? '…' : '';
    const suffix = end < text.length ? '…' : '';
    return prefix + (text.slice(start, end) || '(empty)') + suffix;
  }
  return excerpt(before) + ' → ' + excerpt(after);
}

function defaultView() {
  return { visible: [], expanded: [], full: false };
}

function historyList(timeline, options, view, reveal, links) {
  const reference = view?.id;
  const { path, reversible } = timeline.choices();
  const { entries, current, redo } = timeline.data;

  function describe(step, branch) {
    const { id, part, parent, revision } = step;
    const here = id === current;
    let status = 'Alternative';
    if (here) {
      status = 'Current';
    }
    else if (path.has(id)) {
      status = 'Earlier';
    }
    else if (redo.includes(id)) {
      status = 'Redo';
    }
    else if (parent === null) {
      status = revision ? 'Saved' : 'Retained draft';
    }
    let detail = status;
    if (parent && id === branch && !path.has(id)) {
      detail = 'First step';
    }
    const compared = id === reference;
    if (compared) {
      detail += view.preview ? ' · Preview' : ' · Reference';
    }
    let change = '';
    let identity = '';
    if (part) {
      const before = timeline.valueAt(parent, part);
      identity = lineage(part, before, step.value);
      change = identity && before.text === step.value.text ? '' :
        summary(before, step.value);
    }
    else if (parent) {
      const before = timeline.stateAt(parent);
      const changed = Object.keys(step.document).filter(key =>
        !sameValue(before[key], step.document[key]));
      change = changed.map(partName).join(' · ') || 'Draft unchanged';
      identity = changed.map(key => lineage(key, before[key], step.document[key]))
        .filter(Boolean).join(' · ');
    }
    const blocked = part && path.has(id) && !reversible.has(id);
    return {
      id, change, identity,
      title: editTitle(step),
      revision: revision ? 'Revision · ' + (revisionNames(step) || 'Saved') +
        (step.markedBy ? ' · ' + authorName(step.markedBy) : '') : '',
      detail, credit: ' · ' + authorName(step.author),
      reason: blocked ? 'A later edit or restore affects this part.' : '',
      style: {
        'aria-current': here ? 'step' : null,
        'data-reference': compared ? '' : null
      },
      inspect: {
        'data-cn-id': id,
        'aria-label': 'Preview ' + stepLabel(step),
        'aria-pressed': String(compared)
      },
      noteLink: { hidden: links.has(step.uid) ? null : '' },
      compare: { hidden: compared && !view.preview ? '' : null },
      open: { hidden: here ? '' : null },
      reverse: { hidden: reversible.has(id) ? null : '' },
      mark: { hidden: revision ? '' : null }
    };
  }
  const list = model({ data: entries, options });
  list.addEffect(input => effect(() =>
    branchMap(raw(input.current), path, redo, reference)));
  const map = raw(list.view.current);
  if (reveal && reference) {
    list.state.options = revealStep(map, options, reference);
  }
  list.addEffect(input => effect(() =>
    historyView(raw(input.current), raw(list.state.options), describe)));
  return { list, map };
}

function shortcut(command) {
  return function(event) {
    if (event.target.closest('dialog')) {
      return true;
    }
    this.commands.call(command);
  };
}

const undo = shortcut('cnUndo');
const redo = shortcut('cnRedo');

function docked(container) {
  return container.querySelector('#cn-history[open]:not(:modal)');
}

async function showMark(app, id, kind) {
  app.note.timeline.finish();
  app.note.marking = { id, kind };
  const naming = kind === 'alternative';
  const details = naming ? app.note.branchMap.owners.get(id)?.alternative : null;
  Object.assign(app.data, {
    markTitle: (naming ? 'Alternative · ' : 'Keep revision · ') +
      app.note.branchMap.label(id),
    markHelp: naming
      ? 'Shared by default. Review before sending. Clear both fields to remove details.'
      : 'Keep the whole note at this step, even after compaction.',
    nameField: { hidden: naming ? null : '' },
    alternativeName: details?.name ?? '',
    markLabel: naming ? 'Description' : 'Name or explanation (optional)',
    description: details?.description ?? '',
    markAction: naming ? 'Save details' : 'Keep revision',
    markError: ''
  });
  await app.binding.whenIdle();
  app.container.querySelector('#cn-mark').showModal();
}

export function connectHistory(notebook) {
  const panel = notebook.container.querySelector('#cn-history');
  const height = panel.querySelector('#cn-height');
  height.addEventListener('input', () => {
    notebook.container.style.setProperty('--cn-history-height', height.value + 'dvh');
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.matches(':modal')) {
      event.preventDefault();
      notebook.commands.call('cnCloseHistory');
      return;
    }
    if (!event.target.matches('.cn-inspect') || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const steps = [...panel.querySelectorAll('[data-kind="step"] .cn-inspect')];
      const index = steps.indexOf(event.target);
      const next = index + (event.key === 'ArrowUp' ? -1 : 1);
      steps[next]?.click();
    }
  });
}

export const historyControls = {
  data: {
    undoState: { disabled: '' }, redoState: { disabled: '' },
    historyMessage: '', historyRows: [], description: '',
    compaction: '', retained: '', compactState: {},
    historyWarning: '', fullState: {}, branchSummary: '', branchChoices: [],
    markTitle: '', markHelp: '', markLabel: '', markAction: '', markError: '',
    nameField: { hidden: '' }, alternativeName: '',
    linkedWarning: '', linkOptions: {}, keepSteps: {}, releaseSteps: {}, confirmCompact: {}
  },
  shortcuts: {
    'Control+z': undo, 'Meta+z': undo, 'Control+y': redo,
    'Control+Shift+z': redo, 'Meta+Shift+z': redo
  },
  actions: {
    cnRefresh() {
      const timeline = this.note.timeline;
      this.actions.cnClearLocation();
      this.actions.cnDifferences();
      this.actions.cnNoteMarkers();
      this.actions.cnSyncNotes();
      if (docked(this.container)) {
        this.actions.cnList();
      }
      this.data.undoState = {
        disabled: timeline.current().parent === null ? '' : null
      };
      this.data.redoState = { disabled: timeline.data.redo.length ? null : '' };
    },
    cnShowMap(options) {
      const list = this.note.branchList;
      if (options) {
        list.state.options = options;
      }
      const { rows, choices, shown } = list.view.current;
      this.data.fullState = { 'aria-checked': String(list.state.options.full) };
      this.data.historyRows = rows;
      this.data.branchChoices = choices;
      this.data.branchSummary = shown + ' of ' + choices.length + ' visible';
    },
    cnList(reset = false, reveal = false) {
      const timeline = this.note.timeline;
      const previous = this.note.branchList;
      const options = previous && !reset ? raw(previous.state.options) : defaultView();
      previous?.destroy();
      const { list, map } = historyList(
        timeline, options, this.note.comparison, reveal, discussionLinks(this.note.threads)
      );
      this.note.branchList = list;
      this.note.branchMap = map;
      this.actions.cnShowMap();
      this.data.historyWarning = this.note.warning || '';
      const hasSteps = timeline.data.entries.some(step =>
        step.parent !== null || (!step.revision && step.id !== timeline.data.current));
      this.data.compactState = { disabled: hasSteps ? null : '' };
    },
    async cnInspectStep(id, focus = true) {
      const paper = this.container.querySelector('.cn-scroll');
      if (!this.note.comparison?.preview) {
        this.note.draftScroll = paper.scrollTop;
        paper.scrollTop = 0;
      }
      this.actions.cnCompareStep(id, 'preview');
      this.actions.cnList(false, true);
      this.data.historyMessage = 'Previewing ' + this.note.branchMap.label(id);
      await this.binding.whenIdle();
      const selector = '.cn-inspect[data-cn-id="' + id + '"]';
      const target = this.container.querySelector(selector);
      if (focus) {
        target?.focus({ preventScroll: true });
      }
      target?.closest('.cn-change').scrollIntoView({ block: 'nearest' });
    },
    async cnLeavePreview() {
      if (this.note.comparison?.preview) {
        this.actions.cnEndComparison();
        await this.binding.whenIdle();
        this.container.querySelector('.cn-scroll').scrollTop = this.note.draftScroll;
      }
    },
    cnCompaction() {
      const timeline = this.note.timeline;
      const shared = sharedSteps(timeline);
      const linked = linkedSteps(timeline, this.note.threads, shared);
      const invitations = linked.some(step => shared.has(step.uid));
      const keep = this.note.retainLinked;
      const retained = new Set(keep ? linked.map(step => step.uid) : []);
      this.note.compacted = timeline.compact(retained);
      const kept = this.note.compacted.entries;
      const pending = linked.length && keep === undefined;
      this.data.linkOptions = { hidden: linked.length ? null : '' };
      this.data.keepSteps = { 'aria-pressed': String(keep === true) };
      this.data.releaseSteps = { 'aria-pressed': String(keep === false) };
      this.data.confirmCompact = { disabled: pending ? '' : null };
      const labelFor = stepLabels(timeline.data.entries);
      const labels = linked.map(step => labelFor(step.id)).join(', ');
      this.data.linkedWarning = keep
        ? 'Also keeping ' + labels + '. Future copies will include these steps.'
        : 'Private notes will lose links to ' + labels + '. Their messages will remain.';
      if (pending) {
        this.data.linkedWarning = 'Private notes refer to ' + labels +
          '. Choose whether to keep these extra steps in future copies. ' +
          'Releasing them leaves messages and excerpts without links.';
      }
      if (invitations && !keep) {
        this.data.linkedWarning = 'Notes or shared snapshots refer to ' + labels +
          '. Releasing shared steps prevents reviewing later offers against them. ' +
          'Already sent snapshots stay in the local inbox.';
      }
      this.data.retained = kept.map(entry => {
        const here = entry.id === timeline.data.current ? ' (current)' : '';
        const label = [revisionNames(entry), alternativeText(entry.alternative)]
          .filter(Boolean).join(' · ');
        return (label || labelFor(entry.id)) + here;
      }).join(' · ');
      const reference = this.note.comparison?.id;
      this.data.comparisonWarning = reference && !kept.some(step => step.id === reference)
        ? 'The reference will be removed. Cancel and make it ' +
          'a revision to keep it.' : '';
      const lost = timeline.data.entries.length - kept.length;
      const states = lost === 1 ? 'state' : 'states';
      const hasDetails = timeline.data.entries.some(step => step.alternative);
      this.data.compaction = lost + ' unmarked ' + states + ' will be removed. ' +
        'All undo and redo steps and connections between alternatives will be lost.' +
        (hasDetails ? ' Only the alternative details shown above will remain.' : '');
    },
    async cnTravel(operation, id) {
      if (this.note.composing || (this.note.comparison?.preview &&
          (operation === 'undo' || operation === 'redo'))) {
        return;
      }
      const timeline = this.note.timeline;
      const step = timeline[operation](id);
      if (!step) {
        return;
      }
      if (!docked(this.container)) {
        this.container.querySelector('#cn-history').close();
      }
      if (this.note.comparison?.preview) {
        await this.actions.cnLeavePreview();
      }
      const offset = operation === 'undo' ? step.caret?.before : step.caret?.after;
      if (this.note.comparison?.side === 'reference') {
        this.actions.cnSide('draft');
        // Restore visibility before an editor tries to place its caret.
        await this.binding.whenIdle();
      }
      this.note.apply(timeline.stateAt(), step.part, offset);
      this.note.save();
      const labels = {
        undo: 'Undone', redo: 'Redone', reopen: 'Reopened', undoOnly: 'Applied'
      };
      this.data.historyMessage = labels[operation] + ' · ' + stepLabel(step);
    }
  },
  commands: {
    cnUndo() {
      this.actions.cnTravel('undo');
    },
    cnRedo() {
      this.actions.cnTravel('redo');
    },
    async cnDock(button) {
      const dialog = button.closest('dialog');
      dialog.close();
      dialog.show();
      const reference = this.note.comparison?.id;
      if (reference) {
        await this.actions.cnInspectStep(reference);
      }
      else {
        dialog.querySelector('#cn-history-title').focus();
        const current = dialog.querySelector('[aria-current="step"]');
        current?.scrollIntoView({ block: 'nearest' });
      }
    },
    cnPreviewStep(button, id) {
      return this.actions.cnInspectStep(Number(id));
    },
    async cnBackToDraft() {
      await this.actions.cnLeavePreview();
      this.actions.cnList();
      this.data.historyMessage = 'Editing draft';
      this.container.querySelector('#cn-heading').focus({ preventScroll: true });
    },
    async cnCloseHistory() {
      const dialog = this.container.querySelector('#cn-history');
      const pinned = docked(this.container);
      dialog.close();
      await this.actions.cnLeavePreview();
      if (pinned) {
        this.container.querySelector('[data-simply-command="cnHistory"]')
          .focus({ preventScroll: true });
      }
    },
    cnHistory() {
      if (docked(this.container)) {
        return this.commands.call('cnCloseHistory');
      }
      this.note.timeline.finish();
      this.actions.cnList(false, true);
      const dialog = this.container.querySelector('#cn-history');
      dialog.showModal();
      dialog.scrollTop = 0;
    },
    async cnFollowChange(button, id) {
      const destination = Number(id);
      const origin = button.dataset.cnFrom;
      const reverse = '[data-cn-from="' + destination + '"][data-cn-to="' + origin + '"]';
      let target = this.container.querySelector(reverse);
      if (!target) {
        const { branchList, branchMap } = this.note;
        const options = raw(branchList.state.options);
        this.actions.cnShowMap(revealStep(branchMap, options, destination));
        await this.binding.whenIdle();
        target = this.container.querySelector(reverse);
      }
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    },
    cnToggleFullHistory() {
      const { branchList, branchMap, comparison } = this.note;
      const options = raw(branchList.state.options);
      const next = { ...options, full: !options.full };
      this.actions.cnShowMap(revealStep(branchMap, next, comparison?.id));
    },
    async cnBranch(button, value) {
      const key = String(value);
      const { branchList, branchMap } = this.note;
      const options = raw(branchList.state.options);
      const { folded } = branchList.view.current;
      const fromList = button.hasAttribute('data-cn-choice');
      const attribute = fromList ? 'data-cn-choice' : 'data-cn-branch';
      this.actions.cnShowMap(toggleHistory(branchMap, options, folded, key));
      await this.binding.whenIdle();
      const selector = '[' + attribute + '="' + key + '"]';
      let target = this.container.querySelector(selector);
      // A folded sibling rejoins its group. Stretch and group keys
      // have no parent step if a later command removed the control.
      const node = branchMap.nodes.get(Number(key));
      if (!target && !fromList && node) {
        const parent = node.step.parent;
        target = this.container.querySelector('[data-cn-branch="fork-' + parent + '"]');
      }
      target?.focus();
    },
    cnUndoOnly(button, id) {
      this.actions.cnTravel('undoOnly', Number(id));
    },
    cnReopen(button, id) {
      this.actions.cnTravel('reopen', Number(id));
    },
    cnEditAlternative(button, id) {
      return showMark(this, Number(id), 'alternative');
    },
    cnMark(button, id) {
      return showMark(this, Number(id), 'revision');
    },
    async cnKeep(button) {
      await this.binding.whenIdle();
      const { marking, draft, timeline } = this.note;
      const { id, kind } = marking;
      if (kind === 'alternative') {
        const next = nameAlternative(timeline.data, id,
          this.data.alternativeName, this.data.description);
        if (!this.note.replace(draft, next)) {
          this.data.markError = this.note.warning ||
            'Could not save these details. Copy your text before reloading.';
          return;
        }
        this.actions.cnList();
        button.closest('dialog').close();
        await this.binding.whenIdle();
        this.container.querySelector('[data-cn-name="' + id + '"]')?.focus();
        return;
      }
      timeline.mark(id, this.data.description);
      this.actions.cnReferenceSteps();
      const saved = this.note.save();
      if (!docked(this.container)) {
        this.actions.cnList();
      }
      button.closest('dialog').close();
      await this.binding.whenIdle();
      this.container.querySelector('#cn-history-title').focus();
      if (!saved) {
        this.container.querySelector('#cn-paused').showModal();
      }
    },
    async cnPreview() {
      if (this.note.warning) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      this.note.retainLinked = undefined;
      this.actions.cnCompaction();
      await this.binding.whenIdle();
      this.container.querySelector('#cn-compact').showModal();
    },
    cnRetainLinked(button, choice) {
      this.note.retainLinked = choice === 'keep';
      this.actions.cnCompaction();
    },
    cnCompact(button) {
      const compacted = this.note.compacted;
      button.closest('dialog').close();
      if (!this.note.replace(this.note.draft, compacted)) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      const reference = this.note.comparison?.id;
      if (reference) {
        if (compacted.entries.some(step => step.id === reference)) {
          // A retained revision is now a root without its previous edit.
          this.actions.cnCompareStep(reference, this.note.comparison.side);
        }
        else {
          this.actions.cnEndComparison();
        }
      }
      this.actions.cnList(true);
      this.container.querySelector('#cn-history-title').focus();
    }
  }
};
