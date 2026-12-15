import { boundaries } from './paragraphs.mjs';
import { selectedPassage, targets } from './discussions.mjs';

// Remember the selection before focus moves to an action or to the
// sidebar. Read it again on blur for keyboard and touch selections.
export function connectSelection(app, editors) {
  const { note, container } = app;
  container.querySelector('main').addEventListener('focusin', () => {
    if (note.comparison) {
      delete note.comparison.noteFocus;
      app.actions.cnSyncNotes();
    }
  });
  const heading = container.querySelector('#cn-heading');
  const image = container.querySelector('main figure img');
  note.fixed = { title: heading.textContent, image: image.alt };
  heading.addEventListener('focus', () => {
    note.focus = { part: 'title' };
  });
  image.addEventListener('focus', () => {
    note.focus = { part: 'image' };
  });
  for (const [part, editor] of editors) {
    const element = editor.element ?? container.querySelector('#cn-program');
    function remember() {
      const selection = editor.getSelection();
      if (selection) {
        note.focus = focusAt(note.draft, part, selection.start, selection.end);
        note.focus.step = note.timeline.current().uid;
      }
    }
    element.addEventListener('focus', () => {
      note.focus = focusAt(note.draft, part, 0, 0);
    });
    element.addEventListener('blur', remember, true);
    element.addEventListener('keyup', remember);
    element.addEventListener('pointerup', remember);
  }

  // Read-only previews have no editor. A click or selection in the
  // reference can also identify an unchanged part of that version.
  container.querySelector('.cn-reference').addEventListener('pointerup', event => {
    const view = note.comparison;
    const block = event.target.closest('[data-cn-part], td');
    if (!view || !block) {
      return;
    }
    let part = block.dataset.cnPart;
    if (block.tagName === 'TD') {
      const row = block.closest('tr').sectionRowIndex;
      const field = block.querySelector('span').dataset.simplyField.split('.').at(-1);
      part = Object.keys(view.cells).find(key =>
        view.cells[key].row === row && view.cells[key].field === field);
    }
    const selection = document.getSelection();
    const text = block.querySelector('span') ?? block;
    let start = 0;
    let end = 0;
    if (selection.rangeCount && text.contains(selection.anchorNode) &&
        text.contains(selection.focusNode)) {
      const range = selection.getRangeAt(0);
      const prefix = range.cloneRange();
      prefix.selectNodeContents(text);
      prefix.setEnd(range.startContainer, range.startOffset);
      start = prefix.toString().length;
      end = start + range.toString().length;
    }
    view.noteFocus = focusAt(view.parts, part, start, end);
    app.actions.cnSyncNotes();
  });
}

function focusAt(parts, part, start, end) {
  const focus = { part, start, end };
  if (part === 'opening' || part === 'ending') {
    const list = boundaries(part, parts[part]);
    focus.paragraph = list.findLast(p => p.start <= start).id;
  }
  return focus;
}

export function selectedStepFor(note) {
  const { timeline, comparison, historyTarget, fixed } = note;
  const reading = comparison?.preview || comparison?.noteFocus ||
    (comparison?.side === 'reference' && matchMedia('(width < 52rem)').matches);
  const requested = historyTarget ?? (reading ? comparison.id : undefined);
  // Compaction can remove the previewed version as the sidebar refreshes.
  const source = requested && timeline.data.entries.find(s => s.id === requested);
  const step = source || timeline.current();
  const parts = timeline.stateAt(step.id);
  const choices = targets(parts, fixed);
  let focus = note.focus;
  if (source) {
    const change = comparison?.id === step.id ? comparison.step : step;
    focus = choices.findLast(t =>
      t.part === change?.part && t.start <= (change.offset ?? 0));
    if (!historyTarget && comparison.noteFocus) {
      focus = comparison.noteFocus;
    }
  }
  const passage = !focus?.step || step.uid === focus.step
    ? selectedPassage(parts, choices, focus) : undefined;
  return {
    id: step.id, uid: step.uid, targets: choices, focus, passage,
    reference: Boolean(source && !historyTarget)
  };
}
