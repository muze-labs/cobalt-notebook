import { sharedSteps } from './local-writers.mjs';
import { authorName } from './authors.mjs';
import { discussionLinks, linkedSteps } from './discussions.mjs';
import { sameValue } from './history.mjs';
import { lineage } from './paragraphs.mjs';
import { model } from '@muze-labs/simplyflow/model';
import { effect, raw } from '@muze-labs/simplyflow/state';
import { branchMap, branchRows } from './branches.mjs';
import { names } from './field-note.mjs';

function partName(part) {
  return names[part] || 'Cell ' + part;
}

function revisionNames(step) {
  return [step.revision, ...(step.names ?? [])].filter(Boolean).join(' · ');
}

function title(step) {
  if (step.merged) {
    return 'Merged #' + step.merged + ' into #' + step.parent;
  }
  if (step.taken) {
    return 'Took change from #' + step.taken;
  }
  if (step.snapshot) {
    return 'Shared update';
  }
  if (step.reopened) {
    return 'Reopened #' + step.reopened;
  }
  if (step.document) {
    return step.id === 1 ? 'Starting note' : 'Retained note';
  }
  const action = step.reversed ? 'Undid #' + step.reversed + ' · ' : '';
  return action + partName(step.part);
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

function historyList(timeline, folded, view, reveal, links) {
  const reference = view?.id;
  const { path, reversible } = timeline.choices();
  const { entries, current, redo } = timeline.data;

  function describe(step, branch) {
    const { id, part, parent, revision } = step;
    const here = id === current;
    let status = 'Branch #' + branch;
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
    let detail = status + ' · #' + id;
    if (parent) {
      detail += ' from #' + parent;
    }
    if (parent && id === branch && !path.has(id)) {
      detail = 'First step · #' + id;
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
      title: step.taken ? (part ? partName(part) : 'Document change') : title(step),
      revision: revision ? 'Revision · ' + revisionNames(step) +
        (step.markedBy ? ' · ' + authorName(step.markedBy) : '') : '',
      detail, credit: ' · ' + authorName(step.author),
      reason: blocked ? 'A later edit or restore affects this part.' : '',
      style: {
        'aria-current': here ? 'step' : null,
        'data-reference': compared ? '' : null
      },
      inspect: {
        'data-cn-id': id,
        'aria-label': 'Preview #' + id + ' · ' + title(step),
        'aria-pressed': String(compared)
      },
      noteLink: { hidden: links.has(step.uid) ? null : '' },
      compare: { hidden: compared && !view.preview ? '' : null },
      open: { hidden: here ? '' : null },
      reverse: { hidden: reversible.has(id) ? null : '' },
      mark: { hidden: revision ? '' : null }
    };
  }
  const list = model({ data: entries, options: { folded } });
  list.addEffect(input => effect(() =>
    branchMap(raw(input.current), path, redo, reference)));
  const { count, nodes } = list.view.current;
  if (reveal) {
    // Following an arrow can enter a folded branch. Keep other folds.
    list.state.options.folded = folded.filter(id => !nodes.get(id)?.reference);
  }
  list.addEffect(input => effect(() => {
    const closed = new Set(list.state.options.folded);
    return branchRows(raw(input.current), closed, describe);
  }));
  return { list, count };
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
    revisionTitle: '', compaction: '', retained: '', compactState: {},
    historyWarning: '', branchSummary: '', jumpLabel: '', branches: {},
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
    cnList(reset = false, reveal = false) {
      const timeline = this.note.timeline;
      const previous = this.note.branchList;
      const folded = previous && !reset ? [...previous.state.options.folded] : [];
      previous?.destroy();
      const { list, count } = historyList(
        timeline, folded, this.note.comparison, reveal, discussionLinks(this.note.threads)
      );
      this.note.branchList = list;
      this.data.historyRows = list.view.current;
      this.data.branchSummary = count === 1 ? '1 branch' : count + ' branches';
      this.data.jumpLabel = count === 1 ? 'Jump to ' : 'Jump to first of ';
      this.data.branches = { hidden: count ? null : '' };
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
      this.data.historyMessage = 'Previewing step #' + id;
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
      const labels = linked.map(step => '#' + step.id).join(', ');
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
        return '#' + entry.id + ' ' + (revisionNames(entry) || 'Draft') + here;
      }).join(' · ');
      const reference = this.note.comparison?.id;
      this.data.comparisonWarning = reference && !kept.some(step => step.id === reference)
        ? 'Reference #' + reference + ' will be removed. Cancel and make it ' +
          'a revision to keep it.' : '';
      const lost = timeline.data.entries.length - kept.length;
      const states = lost === 1 ? 'state' : 'states';
      this.data.compaction = lost + ' unmarked ' + states + ' will be removed. ' +
        'All undo and redo steps and branch connections will be lost.';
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
        undo: 'Undone', redo: 'Redone', reopen: 'Reopened #' + id, undoOnly: 'Applied'
      };
      this.data.historyMessage = labels[operation] + ' · ' + title(step);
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
      this.data.historyMessage = 'Editing draft #' + this.note.timeline.data.current;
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
      this.actions.cnList();
      const dialog = this.container.querySelector('#cn-history');
      dialog.showModal();
      dialog.scrollTop = 0;
    },
    async cnFollowChange(button, id) {
      const destination = Number(id);
      const origin = button.dataset.cnFrom;
      const list = this.note.branchList;
      const folded = new Set(list.state.options.folded);
      if (folded.size) {
        const parents = new Map(this.note.timeline.data.entries.map(step =>
          [step.id, step.parent]));
        for (let step = destination; step; step = parents.get(step)) {
          folded.delete(step);
        }
        list.state.options.folded = [...folded];
        this.data.historyRows = list.view.current;
        await this.binding.whenIdle();
      }
      const reverse = '[data-cn-from="' + destination + '"][data-cn-to="' + origin + '"]';
      const target = this.container.querySelector(reverse);
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    },
    async cnBranch(button, id) {
      const list = this.note.branchList;
      const folded = new Set(list.state.options.folded);
      const branch = Number(id);
      if (folded.has(branch)) {
        folded.delete(branch);
      }
      else {
        folded.add(branch);
      }
      list.state.options.folded = [...folded];
      this.data.historyRows = list.view.current;
      await this.binding.whenIdle();
      const selector = '[data-cn-branch="' + branch + '"]';
      this.container.querySelector(selector)?.focus();
    },
    cnFindBranch() {
      const first = this.container.querySelector('[data-cn-branch]');
      first?.focus();
      first?.scrollIntoView({ block: 'center' });
    },
    cnUndoOnly(button, id) {
      this.actions.cnTravel('undoOnly', Number(id));
    },
    cnReopen(button, id) {
      this.actions.cnTravel('reopen', Number(id));
    },
    cnMark(button, id) {
      this.note.marking = Number(id);
      this.data.description = '';
      this.data.revisionTitle = 'Keep #' + id + ' as a revision';
      this.container.querySelector('#cn-mark').showModal();
    },
    async cnKeep(button) {
      await this.binding.whenIdle();
      const timeline = this.note.timeline;
      timeline.mark(this.note.marking, this.data.description);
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
