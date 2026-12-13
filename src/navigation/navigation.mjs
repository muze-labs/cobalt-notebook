import { readThreads } from './discussions.mjs';
import { conversations, connectNotes } from './conversations.mjs';
import { exchange } from './exchange.mjs';
import { watchWriting } from './writing.mjs';
import { app } from '@muze-labs/simplyflow/app';
import { edit } from '@muze-labs/cobalt-rich-text-note';
import { editCodeNote } from '@muze-labs/cobalt-code-note';
import { connectViews, imageView, textView } from './movement.mjs';
import { tableView } from './table.mjs';
import { example, names, readNote } from './field-note.mjs';
import { review } from './review.mjs';
import { comparison } from './comparison.mjs';
import { connectHistory, historyControls } from './history-controls.mjs';
import { sameValue } from './history.mjs';

const key = 'cobalt-notebook.navigation.1';
const page = document.body;
const find = selector => page.querySelector(selector);
let lastSaved;
function load() {
  try {
    lastSaved = localStorage.getItem(key);
    const saved = lastSaved === null ? example() : JSON.parse(lastSaved);
    const { privateNotes, ...document } = saved;
    const loaded = readNote(document);
    try {
      loaded.threads = readThreads(privateNotes, loaded.timeline.data.notebook);
    }
    catch {
      loaded.warning = 'Cannot read private notes. Saving paused.';
    }
    return loaded;
  }
  catch {
    return { ...readNote(example()), warning: 'Cannot read note. Saving paused.' };
  }
}

const note = { threads: [], ...load(), save, replace, apply, composing: false };
const { draft } = note;
const editors = new Map();
let table;
let applying = false;

function save(data = note.timeline.data, document = draft, threads = note.threads) {
  try {
    if (!note.warning && localStorage.getItem(key) !== lastSaved) {
      note.warning = 'Changed elsewhere. Copy edits before reloading.';
    }
    if (!note.warning) {
      // Only the local envelope contains private discussions. Copy exchange
      // serializes the timeline alone. Reset starts a fresh notebook.
      const local = { ...document, history: data };
      if (threads.length && data.notebook === note.timeline.data.notebook) {
        local.privateNotes = { notebook: data.notebook, threads };
      }
      const next = JSON.stringify(local);
      localStorage.setItem(key, next);
      lastSaved = next;
    }
  }
  catch {
    note.warning = 'Could not save. Copy edits before reloading.';
  }
  notebook.data.storage = note.warning ? 'Saving paused' : 'Saved locally';
  notebook.data.historyWarning = note.warning || '';
  // A discussion-only save refreshes its own markers after committing.
  if (threads === note.threads) {
    notebook.actions.cnRefresh();
  }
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
  components: {
    cnHistory: historyControls, cnComparison: comparison, cnReview: review,
    cnExchange: exchange, cnConversations: conversations
  },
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
      delete draft[part].paragraphs;
      if (values[part].paragraphs) {
        draft[part].paragraphs = structuredClone(values[part].paragraphs);
      }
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
  if (code) {
    const mirror = element.parentElement.querySelector('.cn-mirror');
    element.addEventListener('scroll', () => {
      mirror.scrollLeft = element.scrollLeft;
    });
  }
  element.addEventListener('focus', () => {
    describe(names[part], 'Use arrows to move between views');
  });
  watchWriting(element, editor, part, {
    read: () => note.timeline.valueAt(note.timeline.data.current, part),
    record, finish: () => note.timeline.finish(), applying: () => applying
  });
  return textView(element, editor);
}

async function start() {
  connectHistory(notebook);
  notebook.actions.cnRefresh();
  await notebook.binding.whenIdle();
  const image = find('figure img');
  image.addEventListener('focus', () => {
    describe('Lake illustration', 'Up to code · Down to caption');
  });
  table = tableView(find('table'), draft.rows, notebook.data.rows, describe, {
    record, finish: () => note.timeline.finish(),
    select(part, start, end) {
      note.focus = { part, start, end, step: note.timeline.current().uid };
    }
  });
  const main = find('main');
  connectViews(main, [
    writing('opening'), writing('code'), imageView(image), writing('caption'),
    table, writing('ending')
  ]);
  connectNotes(notebook, editors);
  main.addEventListener('compositionstart', () => {
    note.composing = true;
  }, true);
  main.addEventListener('compositionend', () => {
    note.composing = false;
    // A cancelled composition can replace text nodes without a new edit.
    notebook.actions.cnDifferences();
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
