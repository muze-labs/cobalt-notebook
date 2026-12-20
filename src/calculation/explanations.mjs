import { projection, records } from '../tables/projection.mjs';
import { tableResult } from './table-result.mjs';

// A type describes a whole column in one call. Give it a copy of the
// results and the calls observed for this function, never a live receiver.
function analyse(engine, evaluate, type, column, output) {
  const calls = output.trace.filter(edge => edge.from === column.name)
    .map(edge => edge.path);
  const position = output.table.columns.indexOf(column.key);
  const results = output.table.cells.map(row => row[position]);
  const context = { expression: column.text, calls, results };
  const denyRead = () => {
    throw new Error('explanations: Use the supplied execution information.');
  };
  const reply = evaluate(engine, type.text, denyRead, undefined, [{ records: context }]);
  const rows = reply?.bytes && tableResult(engine, reply.bytes);
  if (!rows || rows.cells.length !== 1) {
    return;
  }
  const [{ left, operator, right }] = records(rows);
  if (typeof left !== 'string' || left.length > 72) {
    return;
  }
  if (right === undefined && operator === undefined) {
    return { inputs: [left] };
  }
  if (typeof operator === 'string' && operator.trim() && operator.length <= 24 &&
      typeof right === 'string' && right.length <= 72) {
    return { inputs: [left, right], operator };
  }
}

// Keep failed explanations out of the result graph. A broken or missing
// analyser must never invalidate a number or reuse an old explanation.
export function explainTables(engine, evaluate, rules, outputs) {
  // Bound the combined cost as well as each individual QuickJS call.
  const deadline = performance.now() + 250;

  return outputs.map((output, i) => {
    if (!output.table) {
      return output;
    }
    const view = rules.findIndex(rule => rule.name === rules[i].name + 'View');
    const settings = outputs[view]?.table;
    if (!settings?.columns.includes('analyser')) {
      return output;
    }
    const mapping = projection(rules[i], rules);
    if (!mapping) {
      return output;
    }
    const explanations = [];
    for (const { field, analyser } of records(settings)) {
      const column = mapping.columns.find(item => item.key === field && !item.copied);
      if (!column || typeof analyser !== 'string' || analyser === '—' ||
          explanations.some(item => item.field === field)) {
        continue;
      }
      const matches = rules.filter(item => item.name === analyser);
      const type = matches.length === 1 && matches[0].isFunction ? matches[0] : null;
      const entry = {
        field, name: analyser, id: type?.id,
        view: { id: rules[view].id, path: rules[view].name }
      };
      explanations.push(entry);
      if (performance.now() > deadline) {
        entry.error = 'Analysis time limit reached.';
      }
      else if (type) {
        try {
          entry.formula = analyse(engine, evaluate, type, column, output);
        }
        catch (error) {
          entry.error = error.message.slice(0, 120);
        }
      }
    }
    return { ...output, explanations };
  });
}
