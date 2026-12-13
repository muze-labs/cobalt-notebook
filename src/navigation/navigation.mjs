import { app } from '@muze-labs/simplyflow/app';
import { edit, RICH_TEXT_NOTE_CHANGE_EVENT } from '@muze-labs/cobalt-rich-text-note';
import { editCodeNote } from '@muze-labs/cobalt-code-note';
import { connectViews, imageView, textView } from './movement.mjs';
import { tableView } from './table.mjs';
import { example, names, readNote } from './field-note.mjs';
import { historyControls } from './history-controls.mjs';
import { sameValue } from './history.mjs';

const key = 'cobalt-notebook.navigation.1';
const page = document.body;
const find = selector => page.querySelector(selector);
let lastSaved;
function load() {
  try {
    lastSaved = localStorage.getItem(key);
    return readNote(lastSaved === null ? example() : JSON.parse(lastSaved));
  }
  catch {
    return { ...readNote(example()), warning: 'Cannot read note. Saving paused.' };
  }
}

const note = { ...load(), save, replace, apply, composing: false };
const { draft } = note;
const editors = new Map();
let table;
let applying = false;

function save(data = note.timeline.data, document = draft) {
  try {
    if (!note.warning && localStorage.getItem(key) !== lastSaved) {
      note.warning = 'Changed elsewhere. Copy edits before reloading.';
    }
    if (!note.warning) {
      const next = JSON.stringify({ ...document, history: data });
      localStorage.setItem(key, next);
      lastSaved = next;
    }
  }
  catch {
    note.warning = 'Could not save. Copy edits before reloading.';
  }
  notebook.data.storage = note.warning ? 'Saving paused' : 'Saved locally';
  notebook.data.historyWarning = note.warning || '';
  notebook.actions.cnRefresh();
  return !note.warning;
}

function replace(document, history) {
  const candidate = readNote({ ...document, history });
  if (candidate.warning || !save(candidate.timeline.data, document)) {
    return false;
  }
  note.timeline = candidate.timeline;
  notebook.actions.cnRefresh();
  return true;
}

const notebook = app({
  container: page,
  note,
  components: { cnHistory: historyControls },
  data: {
    rows: structuredClone(draft.rows), storage: note.warning ? 'Saving paused' : 'Local draft',
    historyWarning: note.warning || '',
    where: 'Try the arrow keys', hint: 'Start in the opening paragraph', mode: ''
  },
  commands: {
    guide() {
      find('#cn-guide').showModal();
    },
    reset() {
      find(note.warning ? '#cn-paused' : '#cn-reset').showModal();
    },
    close(button) {
      button.closest('dialog').close();
    },
    restore(button) {
      button.closest('dialog').close();
      if (replace(example())) {
        location.reload();
      }
      else {
        find('#cn-paused').showModal();
      }
    }
  }
});

function describe(where, hint, mode = '') {
  Object.assign(notebook.data, { where, hint, mode });
}

function record(part, value, combine, caret) {
  if (!applying) {
    note.timeline.record(part, value, combine, caret);
    notebook.data.historyMessage = '';
    save();
  }
}

function apply(values, focusPart, offset) {
  applying = true;
  try {
    for (const [part, editor] of editors) {
      if (!sameValue(editor.getValue(), values[part])) {
        editor.setValue(values[part]);
      }
    }
    table.apply(values, focusPart);
    const editor = editors.get(focusPart);
    if (editor) {
      const end = editor.getLength();
      const position = Number.isInteger(offset) ? Math.min(offset, end) : end;
      editor.focus(Math.max(0, position));
    }
    else if (!focusPart) {
      find('#cn-heading').focus();
    }
    document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  finally {
    applying = false;
  }
}

function writing(part) {
  const code = part === 'code';
  const element = find(code ? '#cn-program' : '#cn-' + part);
  const editor = code ? editCodeNote(element, draft.code) : edit(element, draft[part]);
  editors.set(part, editor);
  element.addEventListener('focus', () => {
    describe(names[part], 'Use arrows to move between views');
  });
  let lastEdit = 0;
  let lastType;
  let before;
  function separate() {
    note.timeline.finish();
    before = undefined;
    lastType = undefined;
  }
  element.addEventListener('blur', separate);
  element.addEventListener('pointerdown', separate);
  element.addEventListener('keydown', event => {
    if ((event.key.length > 1 && event.key !== 'Shift') ||
        event.ctrlKey || event.metaKey) {
      separate();
    }
  });
  element.addEventListener('beforeinput', event => {
    if (event.inputType !== lastType || event.inputType !== 'insertText') {
      separate();
    }
    lastType = event.inputType;
    before = editor.getSelection()?.start;
  }, true);
  element.addEventListener(code ? 'input' : RICH_TEXT_NOTE_CHANGE_EVENT, () => {
    const now = performance.now();
    const caret = { before, after: editor.getSelection()?.end };
    record(part, editor.getValue(), now - lastEdit < 1200, caret);
    before = undefined;
    lastEdit = now;
  });
  return textView(element, editor);
}

async function start() {
  notebook.actions.cnRefresh();
  await notebook.binding.whenIdle();
  const image = find('figure img');
  image.addEventListener('focus', () => {
    describe('Lake illustration', 'Up to code · Down to caption');
  });
  table = tableView(find('table'), draft.rows, notebook.data.rows, describe, {
    record, finish: () => note.timeline.finish()
  });
  const main = find('main');
  connectViews(main, [
    writing('opening'), writing('code'), imageView(image), writing('caption'),
    table, writing('ending')
  ]);
  main.addEventListener('compositionstart', () => {
    note.composing = true;
  }, true);
  main.addEventListener('compositionend', () => {
    note.composing = false;
  }, true);
  main.addEventListener('beforeinput', event => {
    if (event.isComposing || note.composing || !event.cancelable) {
      return;
    }
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      event.preventDefault();
      event.stopPropagation();
      notebook.commands.call(event.inputType === 'historyUndo' ? 'cnUndo' : 'cnRedo');
    }
  }, true);
}

window.addEventListener('storage', event => {
  if ((event.key === key || event.key === null) && event.newValue !== lastSaved) {
    note.warning = 'Changed elsewhere. Copy edits before reloading.';
    notebook.data.storage = 'Saving paused';
    notebook.data.historyWarning = note.warning;
  }
});

start();
