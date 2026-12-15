import { app } from '@muze-labs/simplyflow/app';
import { readArticle, saveArticle, readers } from './library.mjs';
import { examples } from './examples.mjs';
import { assess, defaults, displayDate, later, search, start, worklist } from './quality.mjs';

const key = 'cobalt.centre.trial.1';
const recovery = key + '.draft';
const find = selector => document.body.querySelector(selector);
const article = find('#cn-article');
const edit = find('#cn-edit');
const settings = find('#cn-settings');
const clock = find('#cn-time');
const shown = yes => ({ hidden: yes ? null : '' });
const title = item => item.title || item.body.trim().split('\n')[0].slice(0, 68);
const values = form => Object.fromEntries(new FormData(form));

let state;
let stored;
let memoryOnly = false;
let selected;
let returnList;
let listAll = false;
let busy = false;
let timer;

async function firstVisit() {
  const files = await examples();
  const personal = {};
  for (const [reader, indexes] of Object.entries({ Ada: [0, 2], Ben: [4, 7], Liv: [2] })) {
    personal[reader] = { stars: indexes.map(i => files[i].id), deferred: {} };
  }
  return { files, personal, rules: defaults(), today: start, reader: 'Ada' };
}

function encode(next) {
  return JSON.stringify({ ...next, files: next.files.map(item => item.text) });
}

async function load() {
  try {
    stored = localStorage.getItem(key);
    if (stored) {
      const saved = JSON.parse(stored);
      const restored = { ...saved, files: saved.files.map(readArticle) };
      if (!readers[restored.reader] || !restored.personal?.[restored.reader] ||
          !restored.rules?.General || !restored.today) {
        throw new Error('centre: Incomplete collection.');
      }
      return restored;
    }
  }
  catch {
    // Never replace an unreadable collection with fresh examples.
    memoryOnly = true;
  }
  return firstVisit();
}

function persist(next) {
  if (!memoryOnly) {
    try {
      if (localStorage.getItem(key) !== stored) {
        return fail('This collection changed in another tab. Copy any new text and reload.');
      }
      const updated = encode(next);
      localStorage.setItem(key, updated);
      stored = updated;
    }
    catch {
      return fail('Could not save in this browser. Keep this page open and copy your work.');
    }
  }
  state = next;
  centre.data.error = '';
  render();
  return true;
}

function fail(message) {
  if (find('dialog[open]')) {
    centre.data.error = message;
  }
  else {
    centre.data.problem = message;
  }
  return false;
}

function notify(message) {
  clearTimeout(timer);
  centre.data.notice = message;
  timer = setTimeout(() => { centre.data.notice = ''; }, 3500);
}

function card(item) {
  const preview = item.summary || (item.title ? item.body : '');
  return {
    id: item.id, name: title(item), profile: item.profile, reason: item.reason,
    meta: [item.profile, item.author, displayDate(item.added)].join('  ·  '),
    preview: preview.length > 155 ? preview.slice(0, 154) + '…' : preview,
    quality: item.score + '% quality'
  };
}

function render() {
  const { reader, personal, files, rules, today } = state;
  const { stars, deferred } = personal[reader];
  const items = files.map(item => assess(item, rules, today));
  const tasks = worklist(items, reader, deferred, today);
  const query = centre.data.query.trim();
  const home = !query && !listAll;
  const matches = home ? [] : search(items, query);
  Object.assign(centre.data, {
    reader, initial: reader[0], home: shown(home), results: shown(!home),
    stars: items.filter(item => stars.includes(item.id)).map(card),
    noStars: stars.length ? '' : 'Open an article and mark it as a favourite.',
    recent: items.slice(0, 5).map(card), browse: 'All articles (' + items.length + ') →',
    tasks: tasks.map(card), count: tasks.length,
    selection: readers[reader].topic + ' and your writing · Up to 10',
    clear: tasks.length ? '' : 'Nothing needs your attention just now.',
    matches: matches.map(card),
    found: query ? matches.length + (matches.length === 1 ? ' result' : ' results')
      : 'All articles (' + items.length + ')',
    clock: 'Trial date · ' + displayDate(today), day: displayDate(today)
  });
  if (selected) {
    const item = items.find(row => row.id === selected);
    const last = item.reviews[0];
    const names = item.reviews.filter(r => r.day === last.day).map(r => r.by);
    const reviewed = last && names.join(' and ') +
      ' reviewed this version on ' + displayDate(last.day);
    const next = item.due && (item.fresh ? 'Next review ' : 'Review due ') +
      displayDate(item.due);
    const postponed = deferred[item.revision];
    const reminder = postponed > today && item.reason
      ? ' Your reminder is paused until ' + displayDate(postponed) + '.' : '';
    Object.assign(centre.data, {
      heading: item.title || 'Untitled article', intro: item.summary, example: item.example, body: item.body,
      info: [item.profile, item.author, displayDate(item.edited)].join('  ·  '),
      pressed: { 'aria-pressed': String(stars.includes(selected)) },
      quality: item.score + '% quality · ' + item.profile,
      checks: item.checks.map(check => ({
        line: (check.met ? '✓ ' : 'Open · ') + check.label
      })),
      review: (last ? reviewed + '. ' + next + '.' :
        'Nobody has reviewed this version yet.') + reminder,
      confirm: shown(!item.reviews.some(r => r.day === today && r.by === reader)),
      defer: shown(tasks.includes(item)),
      history: item.history.map((step, index) => ({
        label: (index ? 'Earlier' : 'Current') + ' · ' + step.author + ' · ' +
          displayDate(step.edited) + ' · ' + step.reviews.length +
          (step.reviews.length === 1 ? ' review' : ' reviews'),
        version: [step.title, step.topic, step.summary, step.body, step.example,
          ...step.reviews.map(r => 'Reviewed by ' + r.by + ' · ' + displayDate(r.day))]
          .filter(Boolean).join('\n\n')
      }))
    });
  }
}

function current() {
  return state.files.find(item => item.id === selected);
}

async function show(dialog) {
  centre.data.error = '';
  await centre.binding.whenIdle();
  dialog.showModal();
  dialog.scrollTop = 0;
}

async function read(id) {
  selected = id;
  render();
  article.querySelector('details').open = false;
  await show(article);
}

function personal(change) {
  const { reader, personal } = state;
  const updated = { ...personal[reader], ...change };
  return persist({ ...state, personal: { ...personal, [reader]: updated } });
}

function toggleStar() {
  const { stars } = state.personal[state.reader];
  const next = stars.includes(selected)
    ? stars.filter(id => id !== selected) : stars.concat(selected);
  personal({ stars: next });
}

function remind() {
  const { deferred } = state.personal[state.reader];
  const until = later(state.today, 1);
  if (personal({ deferred: { ...deferred, [current().revision]: until } })) {
    article.close();
    notify('Reminder paused until ' + displayDate(until));
  }
}

function chooseProfile(profile) {
  const rule = state.rules[profile];
  centre.data.profile = profile;
  centre.data.rule = { ...rule, months: String(rule.months) };
}

function applyRules(form) {
  const input = values(form);
  const rule = { months: Number(input.months) };
  for (const field of ['title', 'topic', 'summary', 'example']) {
    rule[field] = !!input[field];
  }
  const rules = { ...state.rules, [centre.data.profile]: rule };
  if (persist({ ...state, rules })) {
    settings.close();
  }
}

async function write(saved) {
  const item = current();
  const { title = '', body = '', summary = '', topic = '', example = '' } = item ?? {};
  centre.data.editor = saved ? 'Recovered draft' : item ? 'Edit article' : 'New article';
  centre.data.draft = saved ?? { title, body, summary, topic, example, confirm: false };
  await show(edit);
}

function keepDraft() {
  try {
    const draft = values(edit.querySelector('form'));
    draft.confirm = !!draft.confirm;
    sessionStorage.setItem(recovery, JSON.stringify({
      reader: state.reader, selected, revision: current()?.revision, draft
    }));
  }
  catch {
    fail('Draft recovery is unavailable. Save before reloading.');
  }
}

function closeEditor() {
  try {
    sessionStorage.removeItem(recovery);
  }
  catch {
    centre.data.problem = 'Draft recovery is unavailable in this tab.';
  }
  edit.close();
}

async function save(draft, confirm) {
  if (busy) {
    return;
  }
  busy = true;
  const previous = current();
  try {
    const item = await saveArticle(previous, draft, state.reader, state.today, confirm);
    const files = previous
      ? state.files.map(file => file.id === previous.id ? item : file)
      : [item, ...state.files];
    if (!persist({ ...state, files })) {
      return;
    }
    if (edit.open) {
      closeEditor();
    }
    if (!article.open) {
      await read(item.id);
    }
    else {
      await centre.binding.whenIdle();
      find('#cn-title').focus({ preventScroll: true });
    }
  }
  catch {
    fail('Unable to write the notebook. Copy your text before closing.');
  }
  finally {
    busy = false;
  }
}

function download() {
  const file = current();
  const link = find('#cn-download');
  const url = URL.createObjectURL(new Blob([file.text], { type: 'text/turtle' }));
  link.href = url;
  link.download = file.id.slice(9) + '.ttl';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const centre = app({
  container: document.body,
  data: {
    query: '', problem: '', notice: '', error: '', draft: {}, rule: {},
    reader: 'Ada', profile: 'General', home: shown(false), results: shown(false)
  },
  commands: {
    cnHome() {
      listAll = false;
      this.data.query = '';
      render();
      find('input[type=search]').focus();
    },
    cnAll() {
      listAll = true;
      render();
      find('input[type=search]').focus();
    },
    cnSearch(input, value, event) {
      // A blur change would replace the result under the pointer.
      if (event.type !== 'input') {
        return;
      }
      listAll = false;
      this.data.query = value;
      render();
    },
    cnReader(input, reader) {
      if (!persist({ ...state, reader })) {
        this.data.reader = state.reader;
      }
    },
    cnRead(button, id) {
      returnList = button.closest('[data-simply-list]');
      return read(id);
    },
    cnNew() {
      selected = null;
      return write();
    },
    cnEdit() { return write(); },
    cnSave(form) {
      const draft = values(form);
      if (!draft.body.trim()) {
        return fail('Write some article text first.');
      }
      for (const field of ['title', 'summary', 'example']) {
        draft[field] = draft[field].trim();
      }
      return save(draft, !!draft.confirm);
    },
    cnStar: toggleStar,
    cnReview() { return save(current(), true); },
    cnLater: remind,
    cnCancel: closeEditor,
    cnClose(button) { button.closest('dialog').close(); },
    cnSettings() {
      const item = current();
      chooseProfile(item ? item.topic || 'General' : readers[state.reader].topic);
      return show(settings);
    },
    cnProfile(input, value) { chooseProfile(value); },
    cnApply: applyRules,
    cnDownload: download,
    cnClock() { return show(clock); },
    cnAdvance(button, months) {
      if (persist({ ...state, today: later(state.today, Number(months)) })) {
        clock.close();
        window.scrollTo(0, 0);
        notify(this.data.clock);
      }
    }
  }
});

// Updating a list replaces its buttons. Restore keyboard focus by
// notebook identity, or to the list if a completed task disappeared.
article.addEventListener('close', () => {
  if (article.open) {
    return;
  }
  if (returnList) {
    const rows = centre.data[returnList.dataset.simplyList];
    const index = rows.findIndex(item => item.id === selected);
    const button = returnList.querySelectorAll('button')[index];
    (button ?? returnList).focus();
  }
  selected = null;
  returnList = null;
});
edit.addEventListener('input', keepDraft);
edit.addEventListener('cancel', event => {
  event.preventDefault();
  closeEditor();
});

async function startTrial() {
  state = await load();
  if (!stored && !memoryOnly && !persist(state)) {
    memoryOnly = true;
  }
  if (memoryOnly) {
    centre.data.problem = 'Local storage unavailable or unreadable. Temporary examples only. Download work before closing.';
  }
  render();
  try {
    const saved = JSON.parse(sessionStorage.getItem(recovery));
    if (saved && saved.reader === state.reader) {
      const original = state.files.find(item => item.id === saved.selected);
      if (original && original.revision === saved.revision) {
        await read(original.id);
      }
      await write(saved.draft);
      if (saved.selected && !selected) {
        centre.data.error = 'The article changed. Saving will create a separate article.';
      }
    }
  }
  catch {
    centre.data.problem = 'Draft recovery is unavailable in this tab.';
  }
}
startTrial();
