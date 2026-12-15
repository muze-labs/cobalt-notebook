import { follow, openNotebook } from '../../src/notebook/document.mjs';
import { ada, ben, authorName } from '../field-note/authors.mjs';

export function readFile(name, text) {
  return { name, text, notebook: openNotebook(text) };
}

export function byline(author) {
  return author === ada || author === ben ? authorName(author) : author;
}

// Keep the original Markdown for editing and download. Only these few
// block forms get a reading style. All content is bound as plain text.
export function article(markdown) {
  const lines = markdown.replaceAll('\r\n', '\n').split('\n');
  const title = lines[0].startsWith('# ') ? lines.shift().slice(2).trim() : '';
  const blocks = [];
  let paragraph = [];
  function finish() {
    if (paragraph.length) {
      blocks.push({ kind: 'paragraph', text: paragraph.join('\n') });
      paragraph = [];
    }
  }
  for (const line of lines) {
    if (!line.trim()) {
      finish();
    }
    else if (line.startsWith('## ')) {
      finish();
      blocks.push({ kind: 'heading', text: line.slice(3) });
    }
    else if (line.startsWith('> ')) {
      finish();
      blocks.push({ kind: 'quote', text: line.slice(2) });
    }
    else {
      paragraph.push(line);
    }
  }
  finish();
  return { title, blocks };
}

export function excerpt(text) {
  const line = text.trim().replace(/^#{1,2} /, '').replace(/\s+/g, ' ');
  return line.length > 100 ? line.slice(0, 100) + '…' : line || '(empty)';
}

// Keep the file alongside the revision. Two matching files can lead to
// different places even when their names and notebook IDs are identical.
export function resolve(link, files) {
  const choices = [];
  let foundNotebook = false;
  for (const file of files) {
    const { notebook } = file;
    if (notebook.id !== link.target) {
      continue;
    }
    foundNotebook = true;
    if (!link.at || notebook.revisions.has(link.at)) {
      choices.push({ file, step: follow(link, notebook) });
    }
  }
  let description = foundNotebook
    ? 'Cited revision unavailable. Add a copy containing it.'
    : 'Notebook unavailable. Add a matching file.';
  if (choices.length) {
    const count = choices.length === 1 ? '1 copy' : choices.length + ' copies';
    description = link.at ? 'Exact revision · ' + count : 'Live link · ' + count;
  }
  return { choices, description };
}

export function historyPath(notebook, start = notebook.current) {
  const steps = [];
  let step = start;
  while (step) {
    steps.push(step);
    step = notebook.revisions.get(step.parent);
  }
  return steps;
}
