import { validAuthor } from './authors.mjs';
import { render } from '@muze-labs/cobalt-rich-text-note';
import { names, validPart } from './field-note.mjs';
import { validId } from './history.mjs';
import { boundaries } from './paragraphs.mjs';

// The host selects an entry in a finished step. The label and excerpt
// remain readable even when the writer later releases the original.
export function targets(parts, fixed = {}) {
  const result = [];
  function add(part, label, text, paragraph = '', start = 0) {
    const quote = text.length > 120 ? text.slice(0, 119) + '…' : text;
    result.push({ part, label, quote: quote || '(empty)', paragraph, start });
  }
  function prose(part) {
    const value = parts[part];
    const list = boundaries(part, value);
    list.forEach(({ id, start }, index) => {
      const next = list[index + 1];
      const label = names[part] + (list.length > 1 ? ' ' + (index + 1) : '');
      add(part, label, value.text.slice(start, next && next.start - 1), id, start);
    });
  }
  if (fixed.title) {
    add('title', 'Title', fixed.title);
  }
  prose('opening');
  add('code', names.code, parts.code.text);
  if (fixed.image) {
    add('image', 'Illustration', fixed.image);
  }
  add('caption', names.caption, parts.caption.text);
  for (const [part, value] of Object.entries(parts)) {
    if (typeof value === 'string') {
      add(part, 'Cell ' + part, value);
    }
  }
  prose('ending');
  return result;
}

export function sameTarget(a, b) {
  return a.part === b.part && a.paragraph === (b.paragraph ?? '');
}

// Only the original version owns these offsets. In another version the
// discussion follows the enclosing paragraph or part, never a guessed range.
export function selectedPassage(parts, choices, focus) {
  if (!focus || !(focus.end > focus.start)) {
    return;
  }
  const whole = choices.find(t => sameTarget(t, focus));
  const value = parts[focus.part];
  const text = value?.text ?? value;
  if (!whole || !text || focus.end > text.length) {
    return;
  }
  const quote = text.slice(focus.start, focus.end);
  if (!quote.trim()) {
    return;
  }
  return {
    ...whole, start: focus.start, end: focus.end,
    quote: quote.length > 120 ? quote.slice(0, 119) + '…' : quote
  };
}

// Match the local editor result to Workbench's edit-note-body v1.
// Never display stored HTML. Only render the supported Cobalt tags.
function supported(fragment) {
  return validPart('caption', fragment) && fragment.annotations.every(item =>
    /^<\/?(strong|em|u)>$/.test(item.tag));
}

export function message(fragment, step, author) {
  if (!supported(fragment)) {
    throw new Error('discussions: Use bold, italic or underline only.');
  }
  if (!fragment.text.trim()) {
    throw new Error('discussions: Write a message first.');
  }
  const id = crypto.randomUUID();
  const body = { version: 1, id, fragment, html: render(fragment) };
  return { body, step, ...(author && { author }), created: new Date().toISOString() };
}

export function readThreads(layer, notebook) {
  if (layer === undefined) {
    return [];
  }
  const ids = new Set();
  function validMessage(item) {
    const { body, step, created } = item;
    if (!validId(body.id) || ids.has(body.id)) {
      return false;
    }
    ids.add(body.id);
    return validAuthor(item.author) && body.version === 1 && validId(step) && supported(body.fragment) &&
      typeof created === 'string' && Number.isFinite(Date.parse(created));
  }
  function validThread(root) {
    const { part, label, quote, paragraph, start, end } = root.target;
    const prose = part === 'opening' || part === 'ending';
    if (prose ? paragraph !== part && !validId(paragraph) : paragraph !== '') {
      return false;
    }
    const knownPart = Object.hasOwn(names, part) || /^[ABC][123]$/.test(part) ||
      part === 'title' || part === 'image';
    return (root.proposal === undefined || validId(root.proposal)) &&
      validAuthor(root.resolvedBy) && knownPart && Number.isSafeInteger(start) && start >= 0 &&
      (end === undefined || (Number.isSafeInteger(end) && end > start)) &&
      validMessage(root) && typeof part === 'string' &&
      typeof label === 'string' && typeof quote === 'string' &&
      (root.resolved == null || validId(root.resolved)) &&
      Array.isArray(root.replies) && root.replies.every(item =>
        validMessage(item) && item.parent === root.body.id);
  }
  if (layer.notebook !== notebook || !Array.isArray(layer.threads) ||
      !layer.threads.every(validThread)) {
    throw new Error('discussions: Invalid private notes.');
  }
  return layer.threads;
}

// Step numbers can change on import. References always use durable UIDs.
export function discussionLinks(threads) {
  const links = new Map();
  for (const thread of threads) {
    function link(step) {
      if (!links.has(step)) {
        links.set(step, new Set());
      }
      links.get(step).add(thread.body.id);
    }
    link(thread.step);
    if (thread.proposal) {
      link(thread.proposal);
    }
    for (const reply of thread.replies) {
      link(reply.step);
    }
    if (thread.resolved) {
      link(thread.resolved);
    }
  }
  return links;
}

export function linkedSteps(timeline, threads, shares = new Set()) {
  const links = discussionLinks(threads);
  return timeline.data.entries.filter(entry =>
    (links.has(entry.uid) || shares.has(entry.uid)) && !entry.revision && entry.id !== timeline.data.current);
}

// Restrict relocation to the same part and, in prose, the surviving
// paragraph. Equal words in another paragraph are not a replacement.
function extent(value, target) {
  const text = value.text ?? value;
  if (!target.paragraph) {
    return { start: 0, text };
  }
  const list = boundaries(target.part, value);
  const index = list.findIndex(item => item.id === target.paragraph);
  if (index < 0) {
    return;
  }
  const start = list[index].start;
  const next = list[index + 1];
  return { start, text: text.slice(start, next && next.start - 1) };
}

export function locatePassage(timeline, thread, selected) {
  const { target, step } = thread;
  const match = selected.targets.find(item => sameTarget(target, item));
  if (!match) {
    return;
  }
  if (selected.uid === step) {
    return target;
  }
  if (!target.end) {
    return match;
  }
  const original = timeline.data.entries.find(item => item.uid === step);
  const current = extent(timeline.valueAt(selected.id, target.part), target);
  if (!original || !current) {
    return match;
  }
  const before = timeline.valueAt(original.id, target.part);
  const prior = extent(before, target);
  if (!prior) {
    return match;
  }
  const text = (before.text ?? before).slice(target.start, target.end);
  let offset = target.start - prior.start;
  if (current.text !== prior.text) {
    // When the words have moved, require a unique match on both sides.
    offset = current.text.indexOf(text);
    if (offset < 0 || current.text.lastIndexOf(text) !== offset ||
        prior.text.indexOf(text) !== prior.text.lastIndexOf(text)) {
      return match;
    }
  }
  if (!text || current.text.slice(offset, offset + text.length) !== text) {
    return match;
  }
  const start = current.start + offset;
  return { ...match, start, end: start + text.length };
}
