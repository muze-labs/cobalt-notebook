import { model } from '@muze-labs/simplyflow/model';
import { effect, raw } from '@muze-labs/simplyflow/state';
import { branchMap, branchRows } from './branches.mjs';
import { names } from './field-note.mjs';

function partName(part) {
  return names[part] || 'Cell ' + part;
}

function title(step) {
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

function historyList(timeline, folded) {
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
    let change = '';
    if (part) {
      change = summary(timeline.valueAt(parent, part), step.value);
    }
    const blocked = part && path.has(id) && !reversible.has(id);
    return {
      id, title: title(step), change,
      revision: revision ? 'Revision · ' + revision : '',
      detail,
      reason: blocked ? 'A later edit or restore affects this part.' : '',
      style: { 'aria-current': here ? 'step' : null },
      open: { hidden: here ? '' : null },
      reverse: { hidden: reversible.has(id) ? null : '' },
      mark: { hidden: revision ? '' : null }
    };
  }
  const list = model({ data: entries, options: { folded } });
  list.addEffect(input => effect(() => branchMap(raw(input.current), path, redo)));
  const count = list.view.current.count;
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

export const historyControls = {
  data: {
    undoState: { disabled: '' }, redoState: { disabled: '' },
    historyMessage: '', historyRows: [], description: '',
    revisionTitle: '', compaction: '', retained: '', compactState: {},
    historyWarning: '', branchSummary: '', jumpLabel: '', branches: {}
  },
  shortcuts: {
    'Control+z': undo, 'Meta+z': undo, 'Control+y': redo,
    'Control+Shift+z': redo, 'Meta+Shift+z': redo
  },
  actions: {
    cnRefresh() {
      const timeline = this.note.timeline;
      this.data.undoState = {
        disabled: timeline.current().parent === null ? '' : null
      };
      this.data.redoState = { disabled: timeline.data.redo.length ? null : '' };
    },
    cnList(reset = false) {
      const timeline = this.note.timeline;
      const previous = this.note.branchList;
      const folded = previous && !reset ? [...previous.state.options.folded] : [];
      previous?.destroy();
      const { list, count } = historyList(timeline, folded);
      this.note.branchList = list;
      this.data.historyRows = list.view.current;
      this.data.branchSummary = count === 1 ? '1 branch' : count + ' branches';
      this.data.jumpLabel = count === 1 ? 'Jump to ' : 'Jump to first of ';
      this.data.branches = { hidden: count ? null : '' };
      this.data.historyWarning = this.note.warning || '';
      const hasSteps = timeline.data.entries.some(step => step.parent !== null);
      this.data.compactState = { disabled: hasSteps ? null : '' };
    },
    cnTravel(operation, id) {
      if (this.note.composing) {
        return;
      }
      const timeline = this.note.timeline;
      const step = timeline[operation](id);
      if (!step) {
        return;
      }
      this.container.querySelector('#cn-history').close();
      const offset = operation === 'undo' ? step.caret?.before : step.caret?.after;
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
    cnHistory() {
      this.note.timeline.finish();
      this.actions.cnList();
      const dialog = this.container.querySelector('#cn-history');
      dialog.showModal();
      dialog.scrollTop = 0;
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
      const saved = this.note.save();
      this.actions.cnList();
      button.closest('dialog').close();
      await this.binding.whenIdle();
      this.container.querySelector('#cn-history-title').focus();
      if (!saved) {
        this.container.querySelector('#cn-paused').showModal();
      }
    },
    cnPreview() {
      if (this.note.warning) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      const timeline = this.note.timeline;
      const kept = timeline.compact().entries;
      this.data.retained = kept.map(entry => {
        const here = entry.id === timeline.data.current ? ' (current)' : '';
        return '#' + entry.id + ' ' + (entry.revision || 'Draft') + here;
      }).join(' · ');
      const lost = timeline.data.entries.length - kept.length;
      const states = lost === 1 ? 'state' : 'states';
      this.data.compaction = lost + ' unmarked ' + states + ' will be removed. ' +
        'All undo and redo steps and branch connections will be lost.';
      this.container.querySelector('#cn-compact').showModal();
    },
    cnCompact(button) {
      const compacted = this.note.timeline.compact();
      button.closest('dialog').close();
      if (!this.note.replace(this.note.draft, compacted)) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      this.actions.cnList(true);
      this.container.querySelector('#cn-history-title').focus();
    }
  }
};
