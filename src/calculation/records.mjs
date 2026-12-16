import { StateGraph, named, literal, rdf, xsd }
  from '@muze-labs/solid-app-data/state-rdf.mjs';
import { planFor } from './plan.mjs';
import { follow } from '../notebook/document.mjs';

// A receipt is a local observation, never part of a recoverable draft,
// kept revision, or Pod graph. Scope it to the exact program and inputs.
async function keyFor(copy, plan) {
  const bytes = new TextEncoder().encode(JSON.stringify([plan.inputs, plan.rules]));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
  return 'results:' + copy + ':' + hex;
}

export async function recordResults(store, copy, plan, outputs) {
  // Even a seemingly unrelated rule can read an imported result indirectly.
  if (plan.external?.size) {
    return;
  }
  const graph = new StateGraph();
  for (const { id, number } of outputs) {
    if (Number.isFinite(number)) {
      graph.set(named(id), rdf + 'value', literal(number, xsd + 'double'));
    }
  }
  const key = await keyFor(copy, plan);
  await store(key).save(graph.write());
}

export async function recorded(store, copy, plan) {
  const key = await keyFor(copy, plan);
  const graph = new StateGraph(await store(key).load());
  const results = new Map();
  for (const rule of plan.rules) {
    const term = graph.one(named(rule.id), rdf + 'value', 'double');
    if (term && Number.isFinite(Number(term.value))) {
      results.set(rule.id, Number(term.value));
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
export async function resolveValue(docs, link, approvedCopy) {
  const shelf = docs.localShelf();
  const entries = await shelf.refreshIndex();
  const copy = sourceCopy(entries, link);
  if (copy.id !== approvedCopy || copy.id === docs.id ||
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
  const items = link.at ? step.blocks : draft;
  const plan = planFor(Array.isArray(items) ? items : []);
  const matches = [...plan.inputs, ...plan.rules].filter(item => item.name === link.name);
  if (matches.length !== 1) {
    throw new Error('Missing or ambiguous source value. Check the name.');
  }
  const item = matches[0];
  const number = item.id
    ? (await recorded(docs.store, copy.id, plan)).get(item.id) : item.number;
  if (!Number.isFinite(number)) {
    throw new Error('Check the input or run the source locally for this revision.');
  }
  const revision = link.at || 'Live draft from ' + parent;
  return { number, description: copy.title + ' · ' + copy.shortId + ' · ' + revision };
}

// Compare uses only this copy's previous observations. No worker or
// external source is needed, even for a historical link request.
export async function comparisonFigures(docs, items) {
  const plan = planFor(items);
  if (!plan.inputs.length && !plan.rules.length) {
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
    const number = results.get(rule.id);
    lines.push(rule.name + (number === undefined
      ? ' · No recorded result' : ' · Recorded ' + number));
  }
  for (const item of items[0].retained ?? []) {
    if (item.kind === 'calculation') {
      lines.push(item.value.name + ' (not in text)\n' + item.value.text);
    }
  }
  return lines.join('\n');
}
