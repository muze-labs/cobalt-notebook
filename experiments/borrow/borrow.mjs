import { app } from '@muze-labs/simplyflow/app';
import { deriveNotebook, revise } from '../../src/notebook/document.mjs';
import { ben } from '../field-note/authors.mjs';
import { article, byline, readFile, resolve } from './reading.mjs';
import { collect, location, stepTitle, tracks } from './tracks.mjs';
import { compare } from './comparison.mjs';
import centre from './muze.ttl';
import editor from './editor-team.ttl';
import accessibility from './accessibility-team.ttl';
import note from './review-note.ttl';

const examples = [
  readFile('muze.ttl', centre),
  readFile('editor-team.ttl', editor),
  readFile('accessibility-team.ttl', accessibility),
  readFile('review-note.ttl', note)
];
const guidance = examples[1].notebook;
const review = examples[0].notebook.current.links.find(link => link.at);
const reviewTitle = article(guidance.revisions.get(review.at).markdown).title;
const reviewNote = examples[3].notebook;
const draftKey = 'cobalt.borrow.project';
const find = selector => document.body.querySelector(selector);
const shown = visible => ({ hidden: visible ? null : '' });

let files = examples.slice();
let reading = selection(files[0]);
let choices;
let draft;
let saving = false;
let nextChange = 0;

function selection(file, step = file.notebook.current) {
  return { file, step };
}

function groupFor(file) {
  const matching = collect(files, file);
  if (matching) {
    return matching;
  }
  return {
    ...collect([file], file),
    warning: 'Copies disagree about a revision or its origin. Showing this file alone.'
  };
}

function otherTip(file, group) {
  const other = group.copies.find(copy =>
    copy.notebook.current.id !== file.notebook.current.id);
  return other ? selection(other) : null;
}

function sourceLabel(group, choice) {
  const { file, step } = choice;
  const name = location(files, file);
  if (step === file.notebook.current) {
    return name;
  }
  const copies = group.all.get(step.id).holders.length;
  return copies > 1 ? 'Shared by ' + copies + ' copies' : name + ' · Earlier';
}

function linkTitle(link) {
  if (link.target === guidance.id && link.at === review.at) {
    return reviewTitle;
  }
  if (link.target === guidance.id && !link.at) {
    return 'How the two teams test a save';
  }
  if (link.target === reviewNote.id && !link.at) {
    return stepTitle(reviewNote.current);
  }
  const matches = files.filter(file => file.notebook.id === link.target);
  return matches.length === 1 ? matches[0].name : link.target;
}

function fileTitle(name) {
  const title = name.replace(/\.ttl$/i, '').replaceAll('-', ' ') || name;
  return title[0].toUpperCase() + title.slice(1);
}

function openNotebooks(selected) {
  const library = [];
  const locations = [];
  const listed = new Set();
  for (const [index, item] of files.entries()) {
    const { notebook } = item;
    const name = location(files, item);
    const id = String(index);
    const summary = stepTitle(notebook.current);
    if (listed.has(notebook.id)) {
      locations.push({ id, name, summary });
      continue;
    }
    const group = groupFor(item);
    const multiple = group.copies.length > 1;
    if (multiple) {
      locations.push({ id, name, summary });
      listed.add(notebook.id);
    }
    const compareCopies = multiple && otherTip(item, group);
    const title = notebook.id === guidance.id && compareCopies
      ? 'How the two teams test a save' : summary;
    library.push({
      id, summary: title,
      name: multiple ? group.copies.length + ' copies' +
        (compareCopies ? ' · Compare' : ' · Same selection') : name,
      state: { 'aria-current': group.copies.includes(selected) ? 'page' : null }
    });
  }
  return { library, locations, hasCopies: shown(locations.length) };
}

function view(state) {
  const { file, step, other, full } = state;
  const { notebook, name } = file;
  const { source, current } = notebook;
  const { title, blocks } = article(step.markdown);
  const preview = step !== current;
  const group = groupFor(file);
  const map = tracks(group, state, review, full);
  const comparison = other ? compare(step, other.step) : null;
  let relation = '';
  if (other) {
    relation = map.shared ? 'Shared revision · ' + map.shared :
      'No shared revision in these files';
  }
  const links = step.links.map((link, index) => ({
    id: String(index),
    title: linkTitle(link),
    detail: resolve(link, files).description
  }));
  return {
    title: title || fileTitle(name), blocks,
    fileInfo: sourceLabel(group, state) + ' · ' + byline(step.author),
    stepInfo: preview ? 'Earlier revision' : 'Selected in this file',
    fileId: notebook.id, stepId: step.id,
    links, linked: shown(links.length),
    history: map.history,
    warningCopies: group.warning || '',
    historyPanel: shown(map.history.length > 1 || map.canExpand),
    expand: { ...shown(map.canExpand), 'aria-pressed': String(Boolean(full)) },
    compareTips: shown(!other && otherTip(file, group)),
    compareMode: { 'data-comparing': other ? '' : null },
    single: shown(!other), comparing: shown(other),
    relation, report: comparison?.report || '', pairs: comparison?.pairs || [],
    leftName: sourceLabel(group, state),
    rightName: other ? sourceLabel(group, other) : '',
    hasChanges: shown(comparison?.count),
    downloadLabel: 'Download full file · ' + location(files, file),
    originPanel: shown(source),
    originDetail: source ? resolve(source, files).description : '',
    originId: source?.target || '', originStep: source?.at || '',
    canEdit: shown(source && !preview),
    ...openNotebooks(file)
  };
}

async function show(file, step = file.notebook.current, other = null, full = false) {
  reading = { file, step, other, full };
  nextChange = 0;
  find('#cn-identities').open = false;
  Object.assign(reader.data, view(reading));
  await reader.binding.whenIdle();
  find(other ? '#cn-compare-title' : '#cn-title').focus();
  find('main').scrollIntoView({ block: 'start' });
}

function openCopies(file) {
  return show(file, file.notebook.current, otherTip(file, groupFor(file)));
}

function fromHistory(id) {
  const entry = groupFor(reading.file).all.get(id);
  const file = entry.holders.find(copy => copy.notebook.current.id === id) ||
    (entry.holders.includes(reading.file) ? reading.file : entry.holders[0]);
  return selection(file, file.notebook.revisions.get(id));
}

async function followLink(link, title) {
  const result = resolve(link, files);
  choices = result.choices;
  if (choices.length) {
    const { file, step } = choices[0];
    if (choices.length === 1 || collect(files, file)) {
      return link.at ? show(file, step) : openCopies(file);
    }
  }
  reader.data.question = choices.length ? 'Which copy?' : title;
  reader.data.explanation = result.description;
  if (choices.length) {
    reader.data.explanation = 'These copies disagree about a revision or its ' +
      'origin. Choose a file to inspect separately.';
  }
  reader.data.target = link.target;
  reader.data.pin = link.at || 'Live link';
  reader.data.location = link.location || 'No location supplied';
  reader.data.candidates = choices.map(({ file, step }, index) => ({
    id: String(index), name: location(files, file), author: byline(step.author),
    summary: stepTitle(step),
    context: link.at ? 'Selected in this file · ' + stepTitle(file.notebook.current) : ''
  }));
  await reader.binding.whenIdle();
  find('#cn-copies').showModal();
}

async function loadFiles(input, add) {
  const selection = Array.from(input.files);
  input.value = '';
  if (!selection.length) {
    return;
  }
  reader.data.loading = 'Reading files…';
  reader.data.problem = '';
  try {
    const opened = [];
    for (const file of selection) {
      const text = new TextDecoder('utf-8', { fatal: true })
        .decode(await file.arrayBuffer());
      opened.push(readFile(file.name, text));
    }
    files = add ? files.concat(opened) : opened;
    if (add) {
      const { file, step, full, other } = reading;
      const group = groupFor(file);
      const reference = step === file.notebook.current ? otherTip(file, group) : null;
      await show(file, step, group.warning ? null : other || reference, full);
    }
    else {
      await openCopies(opened[0]);
    }
  }
  catch {
    reader.data.problem = 'Could not open this selection. Choose valid Cobalt ' +
      'Turtle notebooks. Your open files are unchanged.';
  }
  finally {
    reader.data.loading = '';
  }
}

function keepDraft() {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    reader.data.warning = '';
  }
  catch {
    reader.data.warning = 'Draft recovery unavailable. Save before reloading.';
  }
}

async function edit(borrow, recovered) {
  const { file, step } = reading;
  // A recoverable draft should carry no more history than the download.
  let text = file.text;
  if (borrow) {
    try {
      text = await deriveNotebook(text, step.id, ben);
    }
    catch {
      reader.data.problem = 'Could not start a project from this revision.';
      return;
    }
  }
  draft = {
    borrow, text, name: borrow ? projectName() : file.name,
    markdown: recovered?.markdown ?? step.markdown
  };
  reader.data.editTitle = borrow ? 'Start a project' : 'Edit project';
  reader.data.editInfo = borrow
    ? 'Take this text and its links. Your project will remember the exact source. ' +
      'Earlier history stays in ' + file.name + '.'
    : 'Add a revision to a new download. The original file stays unchanged.';
  reader.data.wording = draft.markdown;
  reader.data.recovery = recovered ? 'Recovered your draft in this tab.' : '';
  reader.data.saveError = '';
  keepDraft();
  await reader.binding.whenIdle();
  const field = find('#cn-text');
  field.setSelectionRange(0, 0);
  find('#cn-editor').showModal();
  field.scrollTop = 0;
}

function closeEditor() {
  try {
    sessionStorage.removeItem(draftKey);
  }
  catch {
    // When storage is disabled the draft only exists in memory.
  }
  draft = null;
  find('#cn-editor').close();
}

function cancelEdit() {
  if (saving) {
    return;
  }
  if (find('textarea').value !== reading.step.markdown &&
      !window.confirm('Discard your changes?')) {
    return;
  }
  closeEditor();
}

function download(file) {
  const url = URL.createObjectURL(new Blob([file.text], { type: 'text/turtle' }));
  const link = find('#cn-download');
  link.href = url;
  link.download = /\.ttl$/i.test(file.name) ? file.name : file.name + '.ttl';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function projectName() {
  let name = 'project.ttl';
  let number = 2;
  while (files.some(file => file.name === name)) {
    name = 'project-' + number++ + '.ttl';
  }
  return name;
}

async function saveProject() {
  if (saving) {
    return;
  }
  saving = true;
  try {
    const { borrow, text, name } = draft;
    const markdown = find('textarea').value;
    const project = markdown === reading.step.markdown
      ? text : await revise(text, ben, { markdown });
    const file = readFile(name, project);
    download(file);
    if (borrow) {
      files.push(file);
    }
    else {
      files[files.indexOf(reading.file)] = file;
    }
    closeEditor();
    await show(file);
  }
  catch {
    reader.data.saveError = 'Could not save this project. Copy your text before closing.';
  }
  finally {
    saving = false;
  }
}

const reader = app({
  container: document.body,
  data: {
    ...view(reading),
    loading: '', problem: '', question: '', explanation: '', candidates: [],
    target: '', pin: '', location: '', editTitle: '', editInfo: '',
    wording: '', recovery: '', warning: '', saveError: ''
  },
  commands: {
    cnExamples() {
      for (const example of examples) {
        if (!files.includes(example)) {
          files.push(example);
        }
      }
      this.data.problem = '';
      return show(examples[0]);
    },
    cnOpen() { find('#cn-open').click(); },
    cnAdd() { find('#cn-add').click(); },
    cnRead(input) { return loadFiles(input, input.id === 'cn-add'); },
    cnNotebook(button, index) { return openCopies(files[index]); },
    cnFile(button, index) { return show(files[index]); },
    cnLink(button, index) {
      const link = reading.step.links[index];
      return followLink(link, linkTitle(link));
    },
    cnOrigin() { return followLink(reading.file.notebook.source, 'Origin'); },
    cnChoose(button, index) {
      find('#cn-copies').close();
      const { file, step } = choices[index];
      return show(file, step);
    },
    cnClose() { find('#cn-copies').close(); },
    cnStep(button, id) {
      const { file, step } = fromHistory(id);
      return show(file, step, null, reading.full);
    },
    cnCompare(button, id) {
      return show(reading.file, reading.step, fromHistory(id), reading.full);
    },
    cnCompareTips() { return openCopies(reading.file); },
    cnReadA() { return show(reading.file, reading.step, null, reading.full); },
    cnReadB() {
      const { file, step } = reading.other;
      return show(file, step, null, reading.full);
    },
    cnFull() {
      reading.full = !reading.full;
      const map = tracks(groupFor(reading.file), reading, review, reading.full);
      this.data.history = map.history;
      this.data.expand = {
        ...shown(map.canExpand), 'aria-pressed': String(reading.full)
      };
    },
    cnNext() {
      const rows = [...this.container.querySelectorAll('[data-change]')];
      const next = rows[nextChange];
      this.data.report = 'Difference ' + (nextChange + 1) + ' of ' + rows.length;
      nextChange = (nextChange + 1) % rows.length;
      next.focus({ preventScroll: true });
      const bar = find('.cn-comparison-bar');
      const top = next.getBoundingClientRect().top - bar.offsetHeight - 8;
      window.scrollBy(0, top);
    },
    cnBorrow() { return edit(true); },
    cnEdit() { return edit(false); },
    cnDraft(input, value, event) {
      // Closing the dialog can fire a final change after the draft is gone.
      if (event.type !== 'input') {
        return;
      }
      draft.markdown = input.value;
      this.data.wording = input.value;
      keepDraft();
    },
    cnSave: saveProject,
    cnCancel: cancelEdit,
    cnDownload() { download(reading.file); }
  }
});

find('#cn-editor').addEventListener('cancel', event => {
  event.preventDefault();
  cancelEdit();
});

async function start() {
  await reader.binding.whenIdle();
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    if (saved) {
      const file = readFile(saved.name, saved.text);
      files = [file];
      await show(file);
      await edit(false, saved);
    }
    else if (new URLSearchParams(window.location.hash.slice(1)).get('view') === 'compare') {
      await openCopies(examples[1]);
    }
  }
  catch {
    reader.data.problem = 'Cannot recover drafts in this tab.';
  }
}
start();
