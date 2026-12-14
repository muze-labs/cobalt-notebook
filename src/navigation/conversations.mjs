import { stepLabels } from './step-labels.mjs';
import { notePreference } from './local-writers.mjs';
import { authorName } from './authors.mjs';
import { effect, untracked } from '@muze-labs/simplyflow/state';
import { edit } from '@muze-labs/cobalt-rich-text-note';
import {
  discussionLinks, locatePassage, message, sameTarget
} from './discussions.mjs';
import { referenceProse } from './comparison.mjs';
import { highlightPassage, revealTarget } from './inline-changes.mjs';
import { connectSelection, selectedStepFor } from './note-selection.mjs';
import { observationParts } from './table.mjs';
import { boundaries } from './paragraphs.mjs';

// A display preference belongs to this browser, outside the document save.
function connectNotePreference(app) {
  // Keep the choice made when the setting applied only to the margin.
  let previous = false;
  try {
    previous = localStorage.getItem(notePreference) === 'true';
  }
  catch {
    // The control still works in this tab when storage is disabled.
  }
  app.data.showResolvedNotes = previous;
  effect(() => {
    const show = app.data.showResolvedNotes;
    if (show !== previous) {
      previous = show;
      try {
        localStorage.setItem(notePreference, String(show));
      }
      catch {
        // A preference failure must not pause document saves.
      }
    }
    untracked(() => {
      app.actions.cnNoteMarkers();
      if (app.container.querySelector('#cn-notes').open) {
        app.actions.cnThreads();
      }
    });
  });
}

export function connectNotes(app, editors) {
  connectNotePreference(app);
  const { note, container } = app;
  const panel = container.querySelector('#cn-notes');
  const composer = container.querySelector('#cn-compose');
  function escape(event) {
    if (event.isComposing || note.composer?.isComposing()) {
      return;
    }
    event.preventDefault();
    app.commands.call(composer.open ? 'cnCancelPost' : 'cnCloseNotes');
  }
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.matches(':modal')) {
      escape(event);
    }
  });
  panel.addEventListener('cancel', escape);
  connectSelection(app, editors);
}

function buttonFor(entry, label) {
  return {
    id: entry?.id,
    label: label + ' · ' + (entry ? entry.label : 'Step unavailable'),
    attributes: { disabled: entry ? null : '' }
  };
}

function threadView(thread, steps, selected, active) {
  const target = thread.target;
  const original = steps.get(thread.step);
  const match = selected.targets.find(item => sameTarget(target, item));
  let context = '';
  if (!match) {
    context = 'Original paragraph absent here';
  }
  else if (thread.step !== selected.uid && target.quote !== match.quote &&
           !(target.end && match.quote.includes(target.quote))) {
    context = 'Here · ' + match.quote;
  }
  function display(item) {
    return {
      content: referenceProse(item.body.fragment),
      time: authorName(item.author) + ' · ' + new Date(item.created).toLocaleString(undefined, {
        dateStyle: 'short', timeStyle: 'short'
      })
    };
  }
  const links = [buttonFor(original, 'Original')];
  if (thread.proposal) {
    links.push(buttonFor(steps.get(thread.proposal), 'Proposed'));
  }
  if (thread.resolved) {
    links.push(buttonFor(steps.get(thread.resolved), 'Resolved'));
  }
  return {
    ...display(thread), id: thread.body.id, label: target.label, context,
    quote: target.quote, links,
    card: {
      'data-thread': thread.body.id, 'data-resolved': thread.resolved ? '' : null,
      'data-cn-linked': thread.body.id === active ? '' : null,
      'aria-label': 'Discussion on ' + target.label
    },
    status: thread.resolved ? 'Resolved' +
      (thread.resolvedBy ? ' · ' + authorName(thread.resolvedBy) : '') : 'Open',
    action: thread.resolved ? 'Reopen discussion' : 'Resolve here',
    replies: thread.replies.map(item => ({
      ...display(item), ...buttonFor(steps.get(item.step), 'Reply')
    }))
  };
}

// A single margin button serves a prose block or a table row. Never put
// controls in the editable text. The Notes list also includes lost anchors.
function pins(threads, draft, active) {
  const groups = new Map();
  for (const thread of threads) {
    const { part, paragraph } = thread.target;
    if (paragraph && !boundaries(part, draft[part]).some(p => p.id === paragraph)) {
      continue;
    }
    const area = part.length === 2 ? 'row' + part[1] : part;
    if (!groups.has(area)) {
      groups.set(area, []);
    }
    groups.get(area).push(thread);
  }
  const buttons = [];
  for (const [area, group] of groups) {
    // A shared marker stays active until its last open question is resolved.
    const first = group.find(thread => !thread.resolved) ?? group[0];
    const linked = group.find(thread => thread.body.id === active);
    const label = first.resolved ? 'Open resolved notes near ' : 'Open notes near ';
    buttons.push({
      id: (linked ?? first).body.id, count: group.length,
      attrs: {
        style: 'position-anchor:--cn-' + area,
        'aria-label': label + (linked ?? first).target.label,
        'data-resolved': first.resolved ? '' : null,
        'data-cn-linked': linked ? '' : null
      }
    });
  }
  return buttons;
}

// Use the existing comparison mirrors for native fields. Leave any
// current comparison in charge of the mirrors it already displays.
function markDraft(app, part, active) {
  const cell = observationParts(app.note.draft.rows)[part];
  const data = cell ? app.data.rows[cell.row] : app.data;
  const name = cell?.field ?? part;
  const key = name + 'Mark';
  data[key] = { ...data[key], 'data-cn-located': active ? '' : null };
  if ((cell || part === 'code') && !data[key]['data-cn-changed']) {
    const value = cell ? cell.value : app.note.draft.code.text;
    data[name + 'Mirror'] = active ? value : '';
  }
}

async function focusThread(app, id) {
  await app.binding.whenIdle();
  const panel = app.container.querySelector('#cn-notes');
  const card = panel.querySelector('[data-thread="' + id + '"]');
  if (card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
  }
  else {
    panel.scrollTop = 0;
    const control = app.note.threads.length && !app.data.discussions.length
      ? '[data-simply-edit="showResolvedNotes"]'
      : '[data-simply-command="cnWriteNote"]';
    panel.querySelector(control).focus();
  }
}

export const conversations = {
  data: {
    notesLabel: 'Notes', showResolvedNotes: false, notePins: [], discussions: [], notesAt: '',
    noteEmpty: '', composeTitle: '', composeContext: '', composeAction: '',
    noteTargets: [], targetChoice: {}, noteError: '', notesWarning: '', deleteMessage: ''
  },
  actions: {
    cnNoteMarkers() {
      const { threads, draft } = this.note;
      const open = threads.filter(thread => !thread.resolved);
      this.data.notesLabel = open.length ? 'Notes · ' + open.length : 'Notes';
      this.note.visibleThreads = this.data.showResolvedNotes ? threads : open;
      if (!this.note.visibleThreads.some(t => t.body.id === this.note.activeThread)) {
        this.actions.cnClearLocation();
      }
      if (threads.length || this.data.notePins.length) {
        this.data.notePins = pins(this.note.visibleThreads, draft, this.note.activeThread);
      }
    },
    cnClearLocation() {
      if (!this.note.activeThread) {
        return;
      }
      this.note.activeThread = null;
      if (this.note.locatedPart) {
        markDraft(this, this.note.locatedPart, false);
        this.note.locatedPart = null;
      }
      CSS.highlights?.delete('cn-note-selection');
      this.data.notePins = pins(this.note.visibleThreads, this.note.draft);
      for (const item of this.data.discussions) {
        item.card['data-cn-linked'] = null;
      }
    },
    async cnLocate(id, fromPin) {
      const { visibleThreads, selectedStep, timeline, comparison } = this.note;
      const thread = visibleThreads.find(t => t.body.id === id);
      if (!thread || this.note.composer) {
        return;
      }
      const target = locatePassage(timeline, thread, selectedStep);
      this.actions.cnClearLocation();
      this.note.activeThread = id;
      const reference = selectedStep.reference ? comparison : null;
      if (target && !reference) {
        this.note.locatedPart = target.part;
        markDraft(this, target.part, true);
      }
      this.actions.cnNoteMarkers();
      this.actions.cnThreads();
      await this.binding.whenIdle();
      if (this.note.activeThread !== id) {
        return;
      }
      if (fromPin) {
        await focusThread(this, id);
      }
      if (!target) {
        return;
      }
      const range = revealTarget(this.container, reference, target);
      const marker = this.container.querySelector('.cn-pin[data-cn-linked]');
      if (!reference && marker?.getClientRects().length) {
        // A paragraph can be taller than the viewport. Keep its active
        // marker alongside the selected line, within the prose block.
        const line = range?.getClientRects()[0];
        if (target.paragraph && line) {
          const block = this.container.querySelector('main [data-cn-located]');
          const offset = Math.min(line.top - block.getBoundingClientRect().top,
            block.offsetHeight - marker.offsetHeight);
          if (offset > 0) {
            const pin = this.data.notePins.find(item => item.id === id);
            pin.attrs.style += ';translate:0 ' + offset + 'px';
            await this.binding.whenIdle();
          }
        }
        marker.scrollIntoView({ block: 'nearest' });
      }
    },
    cnSelectNoteStep() {
      this.note.selectedStep = selectedStepFor(this.note);
    },
    cnSyncNotes() {
      if (this.container.querySelector('#cn-notes[open]:not(:modal)')) {
        this.actions.cnSelectNoteStep();
        this.actions.cnThreads();
      }
    },
    cnThreads() {
      const { timeline, threads, visibleThreads, selectedStep } = this.note;
      const labelFor = stepLabels(timeline.data.entries);
      const steps = new Map(timeline.data.entries.map(step =>
        [step.uid, { id: step.id, label: labelFor(step.id) }]));
      this.data.notesAt = (timeline.data.current === selectedStep.id
        ? 'Draft · ' : 'Reference · ') + labelFor(selectedStep.id);
      this.data.noteEmpty = threads.length ? '' :
        'Select text in the notebook before adding a note, or write about a whole part.';
      if (threads.length && !visibleThreads.length) {
        this.data.noteEmpty = 'No open notes. Show resolved notes to review or reopen them.';
      }
      this.data.discussions = visibleThreads.map(t =>
        threadView(t, steps, selectedStep, this.note.activeThread));
    },
    cnCommitThreads(threads) {
      // Keep the composer intact on a stale tab or failed local write.
      if (!this.note.save(undefined, undefined, threads)) {
        return false;
      }
      this.note.threads = threads;
      this.actions.cnNoteMarkers();
      this.actions.cnThreads();
      if (this.container.querySelector('#cn-history').open) {
        this.actions.cnList();
      }
      return true;
    },
    cnEndPost() {
      this.container.querySelector('#cn-compose').close();
      this.note.composer.destroy();
      this.note.composer = null;
      this.note.composingAt = null;
      this.note.reply = null;
      CSS.highlights?.delete('cn-note-selection');
    },
    cnSetTarget(index) {
      const target = this.note.composeTargets[index];
      this.note.target = target;
      const { reference } = this.note.composingAt;
      highlightPassage(this.container, target, reference);
      this.data.composeContext = target.label + ' · ' + target.quote;
    }
  },
  commands: {
    async cnNotes(button, value) {
      const { timeline, comparison, visibleThreads } = this.note;
      const dialog = this.container.querySelector('#cn-notes');
      if (this.note.composer) {
        this.note.composer.focus(this.note.composer.getLength());
        return;
      }
      timeline.finish();
      const fromHistory = button.closest('#cn-history');
      const modal = fromHistory?.matches(':modal');
      this.note.historyTarget = modal ? Number(value) : undefined;
      if (fromHistory && !modal && comparison?.id !== Number(value)) {
        await this.actions.cnInspectStep(Number(value));
      }
      this.actions.cnSelectNoteStep();
      const { uid, focus } = this.note.selectedStep;
      this.data.notesWarning = this.note.warning || '';
      this.actions.cnThreads();
      await this.binding.whenIdle();
      if (modal || !matchMedia('(min-width: 60rem)').matches) {
        if (dialog.open && !dialog.matches(':modal')) {
          dialog.close();
        }
        dialog.showModal();
      }
      else if (!dialog.open) {
        dialog.show();
      }
      if (button.classList.contains('cn-add-here')) {
        return this.commands.call('cnWriteNote');
      }
      const linked = discussionLinks(visibleThreads).get(uid)?.values().next().value;
      const near = visibleThreads.find(t =>
        !t.resolved && sameTarget(t.target, focus ?? {}))?.body.id;
      const first = fromHistory || comparison?.preview ? linked ?? near : near ?? linked;
      if (button.classList.contains('cn-pin')) {
        return this.actions.cnLocate(value, true);
      }
      await focusThread(this, first);
    },
    async cnLocateNote(button, id) {
      if (this.note.composer) {
        return;
      }
      const panel = button.closest('dialog');
      if (panel.matches(':modal') || !matchMedia('(min-width: 60rem)').matches) {
        if (this.note.historyTarget) {
          return this.commands.call('cnVisitNote', button, this.note.historyTarget);
        }
        const thread = this.note.visibleThreads.find(t => t.body.id === id);
        if (!this.note.selectedStep.targets.some(t => sameTarget(t, thread.target))) {
          return;
        }
        panel.close();
      }
      await this.actions.cnLocate(id, false);
    },
    cnCloseNotes() {
      this.actions.cnClearLocation();
      this.container.querySelector('#cn-notes').close();
      this.note.historyTarget = undefined;
    },
    cnCancelPost() {
      this.actions.cnEndPost();
      this.container.querySelector('#cn-notes [data-simply-command="cnWriteNote"]').focus();
    },
    async cnWriteNote(button, id) {
      this.actions.cnClearLocation();
      // Capture the selection now. The sidebar can stay open across edits.
      this.note.timeline.finish();
      this.actions.cnSelectNoteStep();
      const { selectedStep, threads } = this.note;
      this.note.composingAt = selectedStep;
      const reply = threads.find(t => t.body.id === id);
      this.note.reply = reply;
      this.data.noteError = '';
      this.data.composeTitle = (reply ? 'Reply · ' : 'New note · ') + this.data.notesAt;
      this.data.composeAction = reply ? 'Post reply' : 'Save note';
      this.data.targetChoice = { hidden: reply || selectedStep.passage ? '' : null };
      if (reply) {
        this.data.composeContext = reply.target.label + ' · ' + reply.body.fragment.text;
      }
      else {
        const { passage, targets, focus } = selectedStep;
        const choices = passage ? [passage] : targets;
        this.note.composeTargets = choices;
        this.data.noteTargets = choices.map((target, index) => ({
          index, label: target.label, quote: target.quote
        }));
        let index = choices.findIndex(t => sameTarget(t, focus ?? {}));
        if (index < 0) {
          index = choices.findIndex(t => t.part === 'opening');
        }
        this.actions.cnSetTarget(index);
      }
      const dialog = this.container.querySelector('#cn-compose');
      dialog.querySelector('details').open = false;
      const element = dialog.querySelector('[role=textbox]');
      const editor = edit(element, { text: '', annotations: [] });
      this.note.composer = editor;
      await this.binding.whenIdle();
      dialog.show();
      this.container.querySelector('#cn-notes').scrollTop = 0;
      editor.focus(0);
    },
    cnChooseTarget(button, index) {
      this.actions.cnSetTarget(Number(index));
      button.closest('details').open = false;
      this.note.composer.focus(this.note.composer.getLength());
    },
    async cnPost() {
      const { composer, threads, composingAt, target, reply, timeline } = this.note;
      if (!timeline.data.entries.some(step => step.uid === composingAt.uid)) {
        this.data.noteError = 'This step is gone. Copy the message before cancelling.';
        return;
      }
      if (composer.isComposing()) {
        return;
      }
      let post;
      try {
        post = message(composer.getValue(), composingAt.uid, timeline.writer);
      }
      catch (error) {
        this.data.noteError = error.message.replace('discussions: ', '');
        return;
      }
      let next;
      if (reply) {
        post.parent = reply.body.id;
        next = threads.map(thread => thread === reply
          ? { ...thread, replies: [...thread.replies, post] } : thread);
      }
      else {
        next = [{ ...post, target, replies: [] }, ...threads];
      }
      if (!this.actions.cnCommitThreads(next)) {
        this.data.noteError = this.note.warning;
        return;
      }
      this.actions.cnEndPost();
      await focusThread(this, reply?.body.id ?? post.body.id);
    },
    cnCheckDelete(button, id) {
      this.note.deleting = this.note.threads.find(t => t.body.id === id);
      this.data.deleteMessage = this.note.deleting.body.fragment.text;
      this.container.querySelector('#cn-delete-note').showModal();
    },
    async cnDeleteNote(button) {
      const remaining = this.note.threads.filter(t => t !== this.note.deleting);
      button.closest('dialog').close();
      if (this.actions.cnCommitThreads(remaining)) {
        await focusThread(this, this.note.visibleThreads[0]?.body.id);
      }
      else {
        this.data.notesWarning = this.note.warning;
      }
    },
    async cnResolve(button, id) {
      const { threads, selectedStep } = this.note;
      const next = threads.map(thread => {
        if (thread.body.id !== id) {
          return thread;
        }
        return { ...thread, resolved: thread.resolved ? null : selectedStep.uid,
          resolvedBy: thread.resolved ? undefined : this.note.timeline.writer };
      });
      if (this.actions.cnCommitThreads(next)) {
        const visible = this.note.visibleThreads;
        const focus = visible.find(t => t.body.id === id) ?? visible[0];
        await focusThread(this, focus?.body.id);
      }
      else {
        this.data.notesWarning = this.note.warning;
      }
    },
    async cnVisitNote(button, id) {
      this.actions.cnClearLocation();
      const threadId = button.closest('[data-thread]').dataset.thread;
      const thread = this.note.threads.find(t => t.body.id === threadId);
      if (button.closest('dialog').matches(':modal') ||
          !matchMedia('(min-width: 60rem)').matches) {
        this.commands.call('cnCloseNotes');
      }
      const panel = this.container.querySelector('#cn-history');
      if (panel.matches(':modal')) {
        panel.close();
      }
      if (!panel.open) {
        panel.show();
      }
      const step = this.note.timeline.data.entries.find(s => s.id === Number(id));
      await this.actions.cnInspectStep(step.id);
      if (thread.step === step.uid && this.note.comparison?.id === step.id) {
        revealTarget(this.container, this.note.comparison, thread.target);
      }
    }
  }
};
