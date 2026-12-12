import { app } from '@muze-labs/simplyflow/app';
import { edit, RICH_TEXT_NOTE_CHANGE_EVENT } from '@muze-labs/cobalt-rich-text-note';
import { editCodeNote } from '@muze-labs/cobalt-code-note';
import { connectViews, imageView, textView } from './movement.mjs';
import { initialObservations, validObservations, tableView } from './table.mjs';

const key = 'cobalt-notebook.navigation.1';
const page = document.body;
const find = selector => page.querySelector(selector);
function prose(text, phrase) {
  const start = text.indexOf(phrase);
  const annotations = phrase ? [
    { range: [start, start + phrase.length], tag: '<strong>', order: 1 }
  ] : [];
  return { text, annotations };
}
function example() {
  return {
    opening: prose('We reached the east bank just before sunrise. For ten minutes, ' +
      'we counted every bird that crossed the water.', 'east bank'),
    code: { text: 'const mins = 10;\nconst n = 24;\nconst rate = n / mins;' },
    caption: prose('First light over the north shore.'),
    rows: initialObservations(),
    ending: prose('Next time, start at the footbridge and follow the western path. ' +
      'Will we see the same birds from the other side?')
  };
}

let lastSaved;
let warning = '';
function load() {
  try {
    lastSaved = localStorage.getItem(key);
    if (lastSaved) {
      const data = JSON.parse(lastSaved);
      const paragraphs = [data.opening, data.caption, data.ending];
      if (paragraphs.every(item => typeof item.text === 'string' &&
          Array.isArray(item.annotations)) && typeof data.code.text === 'string' &&
          validObservations(data.rows)) {
        return data;
      }
      warning = 'Unreadable saved note. Saving paused.';
    }
  }
  catch {
    warning = 'Storage unavailable. Saving paused.';
  }
  return example();
}

const draft = load();
function save() {
  try {
    if (!warning && localStorage.getItem(key) !== lastSaved) {
      warning = 'Changed elsewhere. Copy edits before reloading.';
    }
    if (!warning) {
      const next = JSON.stringify(draft);
      localStorage.setItem(key, next);
      lastSaved = next;
    }
  }
  catch {
    warning = 'Could not save. Copy edits before reloading.';
  }
  notebook.data.storage = warning || 'Saved locally';
}

const notebook = app({
  container: page,
  data: {
    rows: structuredClone(draft.rows), storage: warning || 'Local draft',
    where: 'Try the arrow keys', hint: 'Start in the opening paragraph', mode: ''
  },
  commands: {
    guide() {
      find('#cn-guide').showModal();
    },
    reset() {
      if (warning) {
        find('#cn-paused').showModal();
        return;
      }
      find('#cn-reset').showModal();
    },
    close(button) {
      button.closest('dialog').close();
    },
    restore(button) {
      button.closest('dialog').close();
      if (!warning) {
        Object.assign(draft, example());
        save();
        if (!warning) {
          location.reload();
        }
      }
    }
  }
});

function describe(where, hint, mode = '') {
  Object.assign(notebook.data, { where, hint, mode });
}

function writing(element, editor, name) {
  element.addEventListener('focus', () => {
    describe(name, 'Use arrows to move between views');
  });
  return textView(element, editor);
}

function paragraph(id, name) {
  const element = find('#cn-' + id);
  const editor = edit(element, draft[id]);
  element.addEventListener(RICH_TEXT_NOTE_CHANGE_EVENT, save);
  return writing(element, editor, name);
}

async function start() {
  await notebook.binding.whenIdle();
  const code = find('#cn-program');
  const program = editCodeNote(code, draft.code);
  code.addEventListener('input', save);
  const image = find('figure img');
  image.addEventListener('focus', () => {
    describe('Lake illustration', 'Up to code · Down to caption');
  });
  const table = tableView(find('table'), draft.rows, describe, save);
  connectViews(find('main'), [
    paragraph('opening', 'Opening paragraph'),
    writing(code, program, 'Code'),
    imageView(image),
    paragraph('caption', 'Image caption'),
    table,
    paragraph('ending', 'Closing paragraph')
  ]);
}

window.addEventListener('storage', event => {
  if ((event.key === key || event.key === null) && event.newValue !== lastSaved) {
    warning = 'Changed elsewhere. Copy edits before reloading.';
    notebook.data.storage = warning;
  }
});

start();
