import { stepLabels } from './step-labels.mjs';
import { edit } from '@muze-labs/cobalt-rich-text-note';
import { watchWriting } from './writing.mjs';
import { boundaries } from './paragraphs.mjs';
import { draftFrom, names } from './field-note.mjs';
import { propose, candidate, outcome } from './reconcile.mjs';
import { sameValue } from './history.mjs';
import { referenceProse } from './comparison.mjs';

function label(part) {
  return names[part] ?? 'Cell ' + part;
}

function display(value) {
  if (value === undefined) {
    return 'Choose a result';
  }
  return (value.text ?? value) || '(empty)';
}

function option(selected, hidden = false) {
  return { 'aria-pressed': String(selected), hidden: hidden ? '' : null };
}

function choice(row) {
  const { mine, theirs, base, result, suggestion, part } = row;
  const combined = suggestion !== undefined && !sameValue(suggestion, theirs);
  const structured = [mine, theirs].some(v => v.paragraphs);
  function ids(value) {
    return structured && value ? 'Paragraphs · ' + boundaries(part, value)
      .map(p => p.id.slice(0, 8)).join(' → ') : '';
  }
  function formatted(value) {
    return value?.annotations?.length ? referenceProse(value) : '';
  }
  return {
    id: part, title: label(part),
    base: base === undefined ? 'Unknown' : display(base),
    mine: display(mine), theirs: display(theirs), result: display(result),
    baseFormat: formatted(base), mineFormat: formatted(mine),
    theirsFormat: formatted(theirs), rich: formatted(result),
    baseIds: ids(base), mineIds: ids(mine), theirsIds: ids(theirs),
    resultIds: ids(result),
    conflict: suggestion === undefined && result === undefined
      ? 'Choose how to resolve this change' : '',
    keep: option(sameValue(result, mine)),
    take: option(sameValue(result, theirs)),
    combine: option(sameValue(result, suggestion), !combined)
  };
}

function summary(plan, labelFor) {
  if (plan.take) {
    return 'Apply only the change since “' + labelFor(plan.baseId) +
      '”. The rest of that track stays separate.';
  }
  if (plan.baseId === plan.reference) {
    return 'This draft already includes the history through that step.';
  }
  const ancestry = plan.baseId ? 'Shared step · ' + labelFor(plan.baseId) + '. ' :
    'No single shared step survives. Review each difference manually. ';
  return ancestry + 'Join both histories, including decisions to keep your version. ' +
    'Undo returns to your draft.';
}

export const review = {
  data: {
    reviewTitle: '', reviewText: '', reviewRows: [], reviewNote: [],
    reviewStatus: '', reviewApply: {}, reviewAction: '',
    takeMode: {}, mergeMode: {}, editTitle: '', wording: ''
  },
  actions: {
    cnReview(take) {
      const { timeline, comparison } = this.note;
      timeline.finish();
      // Keep choices while switching between the two previews.
      const mode = take ? 'take' : 'merge';
      this.note.previews[mode] ??= propose(timeline, comparison.id, take);
      const plan = this.note.previews[mode];
      this.note.plan = plan;
      const labelFor = stepLabels(timeline.data.entries);
      this.data.reviewTitle = 'Bring “' + labelFor(plan.reference) + '” into your draft';
      this.data.takeMode = option(take, !plan.parent);
      this.data.mergeMode = option(!take);
      const source = timeline.data.entries.find(step => step.id === plan.reference);
      if (source.snapshot && !take && plan.baseId !== plan.reference) {
        this.data.reviewAction = 'Update my copy';
        this.data.reviewText = 'Merge this snapshot into your draft. ' +
          'The original stays unchanged. Undo returns to your draft.';
      }
      else {
        this.data.reviewAction = take ? 'Apply change' : 'Merge tracks';
        this.data.reviewText = summary(plan, labelFor);
      }
      this.data.reviewRows = plan.rows.map(choice);
      this.actions.cnResult();
    },
    cnResult() {
      const plan = this.note.plan;
      const result = outcome(plan);
      const unresolved = plan.rows.filter(row => row.result === undefined);
      const unchanged = plan.take && sameValue(result, plan.mine);
      const blocked = !result || unchanged || plan.current === plan.reference ||
        plan.baseId === plan.reference;
      this.data.reviewApply = { disabled: blocked ? '' : null };
      this.data.reviewStatus = unresolved.length ?
        'Still to decide · ' + unresolved.map(row => label(row.part)).join(', ') :
        unchanged ? 'No change to the draft.' : '';
      this.data.reviewNote = result ? ['opening', 'code', 'caption',
        ...Object.keys(result).filter(key => !names[key]), 'ending'].map(part =>
        ({ title: label(part), value: display(result[part]) })) : [];
    },
    cnDecide(part, value) {
      const rows = this.note.plan.rows;
      const index = rows.findIndex(row => row.part === part);
      rows[index].result = value;
      this.data.reviewRows[index] = choice(rows[index]);
      this.actions.cnResult();
    }
  },
  commands: {
    cnBring() {
      const { timeline, comparison } = this.note;
      const source = timeline.data.entries.find(step => step.id === comparison.id);
      this.note.previews = {};
      this.actions.cnReview(Boolean(source.parent) && !source.snapshot && !comparison.returned);
      const dialog = this.container.querySelector('#cn-review');
      dialog.querySelector('details').open = false;
      dialog.showModal();
      dialog.scrollTop = 0;
    },
    cnMode(button) {
      const take = button.dataset.mode === 'take';
      if (this.note.plan.take !== take) {
        this.actions.cnReview(take);
      }
    },
    async cnDecide(button, part) {
      const row = this.note.plan.rows.find(row => row.part === part);
      const position = button.dataset.pick;
      this.actions.cnDecide(part, row[position]);
      await this.binding.whenIdle();
      const index = this.note.plan.rows.indexOf(row);
      const field = this.container.querySelectorAll('.cn-choice')[index];
      field.querySelector('[data-pick="' + position + '"]').focus({ preventScroll: true });
    },
    cnWording(button, part) {
      const row = this.note.plan.rows.find(row => row.part === part);
      this.note.editRow = row;
      this.data.editTitle = 'Edit result · ' + label(part);
      const value = row.result ?? row.mine;
      if (value.annotations) {
        const dialog = this.container.querySelector('#cn-edit-prose');
        const element = dialog.querySelector('[role=textbox]');
        let result = structuredClone(value);
        const editor = edit(element, structuredClone(value));
        const stop = watchWriting(element, editor, part, {
          read: () => result,
          record(key, value) {
            result = value;
          },
          applying: () => false, finish() {}
        });
        this.note.editedProse = () => result;
        dialog.addEventListener('close', () => {
          stop();
          editor.destroy();
          this.note.editedProse = null;
        }, { once: true });
        dialog.showModal();
        editor.focus(editor.getLength());
        return;
      }
      this.data.wording = value.text ?? value;
      this.container.querySelector('#cn-wording').showModal();
    },
    async cnUseWording(button) {
      await this.binding.whenIdle();
      const { part, mine } = this.note.editRow;
      const text = this.data.wording;
      const result = mine.annotations ? this.note.editedProse() :
        typeof mine === 'string' ? text : { ...mine, text };
      this.actions.cnDecide(part, result);
      button.closest('dialog').close();
    },
    async cnAcceptChanges(button) {
      const { plan, timeline } = this.note;
      const next = candidate(timeline, plan);
      if (!next) {
        return;
      }
      const result = next.stateAt();
      if (!this.note.replace(draftFrom(result), next.data)) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      button.closest('dialog').close();
      this.actions.cnSide('draft');
      await this.binding.whenIdle();
      const changed = plan.rows.find(row => !sameValue(row.mine, row.result));
      this.note.apply(result, changed?.part);
      this.actions.cnRefresh();
      this.data.historyMessage = (plan.take ? 'Took change from ' : 'Merged ') +
        stepLabels(next.data.entries)(plan.reference) + ' into your draft';
    }
  }
};
