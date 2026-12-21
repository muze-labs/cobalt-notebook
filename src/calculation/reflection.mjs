import { isPassage } from '../blocks/sections.mjs';
import { referencesIn } from './uses.mjs';
import { definitions } from './catalogue.mjs';
import { binding, resultBinding, referenceText } from './values.mjs';
import { isPageValue } from '../pages/counters.mjs';

// A name can be absent, ambiguous, or the name of a row in a table.
// Keep the original spelling even when the target cannot be identified.
function dependencies(entries, analyse) {
  const targets = new Map();
  function add(name, id) {
    targets.set(name, targets.has(name) ? null : id);
  }
  const tables = new Set();
  for (const { id, kind, value } of entries) {
    add(value.name, id);
    if (kind === 'table') {
      tables.add(value.name);
      for (const row of value.rows) {
        if (row.name) {
          add(row.name, id);
        }
      }
    }
  }
  const edges = [];
  for (const { id, kind, value } of entries) {
    if (kind !== 'calculation') {
      continue;
    }
    const { names, problem, dynamic } = referencesIn(value, value.isFunction, analyse);
    // Keep an incomplete analysis distinguishable from no known readers.
    if (problem || dynamic) {
      edges.push({
        fromId: id, name: null, toId: null, status: problem ? 'invalid' : 'dynamic'
      });
    }
    for (const name of names) {
      const root = name.split('.')[0];
      const key = tables.has(root) ? root : name;
      const toId = targets.get(key);
      const status = !targets.has(key) ? 'missing' : toId ? 'resolved' : 'ambiguous';
      edges.push({ fromId: id, name, toId: toId ?? null, status });
    }
  }
  return edges;
}

// Project authored data only. Never copy a title, an editor, a source
// body, a private annotation, a computed table or a displayed result.
export function documentView(items, analyse) {
  const entries = definitions(items);
  const catalogue = entries.map(({ id, kind, value }) => ({
    id, name: value.name, kind: value.isFunction ? 'function' : kind
  }));
  const names = new Map(catalogue.map(item => [item.id, item.name]));
  const blocks = [];
  const placements = [];
  for (const { id, kind, value, level, definition } of items) {
    if (kind === 'title') {
      continue;
    }
    const block = { id, kind };
    blocks.push(block);
    if (kind === 'heading') {
      block.level = level;
    }
    if (kind === 'markdown') {
      block.text = value.text;
    }
    if (isPassage(kind)) {
      block.text = referenceText(value, names);
      const ordered = [...value.annotations].sort((a, b) => a.range[0] - b.range[0]);
      for (const { tag } of ordered) {
        const result = resultBinding(tag);
        const mark = result ?? binding(tag);
        if (!mark || isPageValue(mark.id)) {
          continue;
        }
        placements.push({
          blockId: id, definitionId: 'urn:uuid:' + mark.id,
          role: result ? 'result' : 'input', occurrenceId: mark.instance
        });
      }
    }
    if (kind === 'table' || kind === 'calculation') {
      placements.push({
        blockId: id, definitionId: definition ?? id,
        role: kind === 'table' ? 'table' : 'code'
      });
    }
  }
  return {
    blocks, definitions: catalogue, placements,
    dependencies: dependencies(entries, analyse)
  };
}
