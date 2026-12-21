import { StateGraph, named, literal, rdf, xsd }
  from '@muze-labs/solid-app-data/state-rdf.mjs';
import { definitions } from './catalogue.mjs';
import { planFor } from './plan.mjs';
import { follow } from '../notebook/document.mjs';

const display = 'urn:muze:cobalt:trial:display';

// A receipt is a local observation, never part of a recoverable draft,
// kept revision, or Pod graph. Scope it to the exact program and inputs.
async function keyFor(copy, plan) {
  const fields = [plan.inputs, plan.rules];
  if (plan.members?.length) {
    fields.push(plan.members);
  }
  return 'results:' + copy + ':' + await fingerprint(fields);
}

export async function fingerprint(fields) {
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function recordResults(store, copy, plan, outputs) {
  // Even a seemingly unrelated rule can read an imported result indirectly.
  if (plan.documentData || plan.external?.size || plan.approved?.size) {
    return;
  }
  const graph = new StateGraph();
  for (const { id, number, text } of outputs) {
    if (Number.isFinite(number)) {
      graph.set(named(id), rdf + 'value', literal(number, xsd + 'double'));
    }
    else if (text !== undefined) {
      graph.set(named(id), display, literal(text));
    }
  }
  const key = await keyFor(copy, plan);
  await store(key).save(graph.write());
}

export async function recorded(store, copy, plan) {
  if (plan.documentData) {
    return new Map();
  }
  const key = await keyFor(copy, plan);
  const graph = new StateGraph(await store(key).load());
  const results = new Map();
  for (const rule of plan.rules) {
    const term = graph.one(named(rule.id), rdf + 'value', 'double');
    if (term && Number.isFinite(Number(term.value))) {
      results.set(rule.id, Number(term.value));
    }
    else {
      const text = graph.one(named(rule.id), display, 'string');
      if (text) {
        results.set(rule.id, text.value);
      }
    }
  }
  return results;
}

export function sourceCopy(entries, link) {
  const matches = entries.filter(entry => link.location
    ? entry.url === link.location : entry.notebook === link.target);
  if (matches.length > 1) {
    throw new Error('Several copies match. Choose a unique location.');
  }
  const copy = matches[0];
  if (!copy || copy.notebook !== link.target) {
    throw new Error('Check the notebook identity and local copy.');
  }
  return copy;
}

// Read only from this account's shelf. Never execute another book or
// follow its links. A computed value needs a matching local receipt.
export async function localSource(docs, link, approvedCopy) {
  const shelf = docs.localShelf();
  const entries = await shelf.refreshIndex();
  const copy = sourceCopy(entries, link);
  if ((approvedCopy && copy.id !== approvedCopy) || copy.id === docs.id ||
      link.target === docs.book?.id) {
    throw new Error('Source changed or refers to this notebook. Review the link.');
  }
  const { book, draft, url, parent } = await shelf.read(copy.id);
  if (!book || (link.location && url !== link.location)) {
    throw new Error('The linked notebook is unavailable.');
  }
  const step = follow(link.at ? link : { target: link.target }, book);
  if (link.at && step.id === book.working) {
    throw new Error('Choose a kept revision.');
  }
  return { copy, book, step, draft, parent };
}

export async function sourceVersion(docs, link, approvedCopy) {
  const { copy, step, draft, parent } = await localSource(docs, link, approvedCopy);
  const items = link.at ? step.blocks : draft;
  const revision = link.at || 'Live draft from ' + parent;
  return { items: Array.isArray(items) ? items : [], copy,
    description: copy.title + ' · ' + copy.shortId + ' · ' + revision };
}

export function roleOf(entry) {
  return entry.value.isFunction ? 'function' : entry.kind;
}

export function linkedEntry(entries, link) {
  const entry = entries.find(item => item.id === link.member);
  if (!entry || roleOf(entry) !== link.role || entry.value.name !== link.input) {
    throw new Error('records: The selected name or definition changed. Check ' +
      link.name + '.');
  }
  return entry;
}

// Resolve every name from the same checked snapshot during a refresh.
export async function resolveMember(docs, link, version) {
  const { items, description, copy } = version;
  const entry = linkedEntry(definitions(items), link);
  if (link.role === 'function') {
    return { isFunction: true, text: entry.value.text, description };
  }
  return readValue(docs, items, link.input, copy.id, description);
}

export async function resolveValue(docs, link, approvedCopy) {
  const { items, description } = await sourceVersion(docs, link, approvedCopy);
  return readValue(docs, items, link.name, approvedCopy, description);
}

async function readValue(docs, items, name, copy, description) {
  const plan = planFor(items);
  const matches = [...plan.inputs, ...plan.rules].filter(item => item.name === name);
  if (matches.length !== 1) {
    throw new Error('Missing or ambiguous source value. Check the name.');
  }
  const item = matches[0];
  if (item.type === 'boolean') {
    return { boolean: item.boolean, description };
  }
  if (item.type === 'text') {
    return { text: item.text, description };
  }
  const value = item.id
    ? (await recorded(docs.store, copy, plan)).get(item.id) : item.number;
  if (typeof value === 'string') {
    return { text: value, description };
  }
  if (!Number.isFinite(value)) {
    throw new Error('Check the input or run the source locally for this revision.');
  }
  return { number: value, description };
}

// Compare uses only this copy's previous observations. No worker or
// external source is needed, even for a historical link request.
export async function comparisonFigures(docs, items) {
  const plan = planFor(items);
  if (!plan.inputs.length && !plan.rules.length && !plan.members.length) {
    return '';
  }
  let results = new Map();
  if (plan.rules.length) {
    try {
      results = await recorded(docs.store, docs.id, plan);
    }
    catch {
      // The reference is still useful if a local observation was evicted.
    }
  }
  const lines = plan.inputs.map(input => input.name + ' = ' + (input.raw || '(empty)'));
  for (const rule of plan.rules) {
    if (rule.isFunction) {
      lines.push(rule.name + ' · Function');
      continue;
    }
    const value = results.get(rule.id);
    lines.push(rule.name + (value === undefined
      ? ' · No recorded result' : ' · Recorded ' + value));
  }
  for (const member of plan.members) {
    if (member.kind === 'reference') {
      const origin = plan.members.find(item => item.id === member.origin);
      lines.push(member.name + ' → ' + (origin?.name || 'Missing source'));
    }
    else {
      lines.push(member.name + ' · ' + member.role + ' · ' +
        (member.location || member.target) + ' · ' + (member.at || 'Live'));
    }
  }
  for (const item of items[0].retained ?? []) {
    if (item.kind === 'calculation') {
      lines.push(item.value.name + ' (not in text)\n' + item.value.text);
    }
  }
  return lines.join('\n');
}
