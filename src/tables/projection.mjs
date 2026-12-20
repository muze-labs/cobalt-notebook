// Recognition is deliberately narrow. Each supported select visits every
// source record exactly once in order. Never align arbitrary result rows
// by count, by matching values or by running author code in the page.
const operators = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function selector(property, output, rules) {
  const match = /^([a-z_]\w*)\s*:\s*(.+)$/is.exec(property.trim());
  if (!match) {
    return;
  }
  const [, key, expression] = match;
  if (expression === '_') {
    return { id: output.id, key, copied: true };
  }
  const direct = /^\$\.(\w+)$/.exec(expression);
  const call = /^(\w+)\s*=>\s*\$\.(\w+)\(\1\)$/.exec(expression);
  const guarded = /^(\w+)\s*=>\s*\$\.(\w+)\(\1\)\s*\?\s*\$\.(\w+)\(\1\)\s*:\s*(["'])([^"'\\]+)\4$/.exec(expression);
  const name = direct?.[1] ?? call?.[2] ?? guarded?.[3];
  const fn = rules.find(item => item.isFunction && item.name === name);
  if (!fn) {
    return;
  }
  if (!guarded) {
    return { ...fn, key };
  }
  const guard = rules.find(item => item.isFunction && item.name === guarded[2]);
  if (guard) {
    return { ...fn, key, guard, otherwise: guarded[5] };
  }
}

export function projection(output, rules) {
  const query = /^return[ \t]+from\(\$\.(\w+)\)\s*\.select\(\s*\{([^{}]*)\}\s*\);?$/.exec(output.text.trim());
  if (!query) {
    return;
  }
  const properties = query[2].trim().replace(/,$/, '').split(',');
  if (properties.length > 64) {
    return;
  }
  const columns = properties.map(part => selector(part, output, rules));
  // The label belongs to its definition. Multiple uses of one definition
  // would need distinct label storage before they can be edited separately.
  if (!columns.every(Boolean) ||
      new Set(columns.map(item => item.key)).size !== columns.length ||
      new Set(columns.map(item => item.id)).size !== columns.length) {
    return;
  }
  return { source: query[1], columns };
}

function expression(column) {
  if (column.copied) {
    return;
  }
  const arrow = /^(\w+)\s*=>\s*(.+?)\s*;?$/.exec(column.text.trim());
  if (!arrow) {
    return;
  }
  const [, parameter, body] = arrow;
  const rounded = /^Math\.round\((.+)\*\s*(10+)\)\s*\/\s*\2$/.exec(body);
  const parts = (rounded?.[1] ?? body).split(/([+*/-])/)
    .map(part => part.trim());
  if (rounded && parts[1] !== '*') {
    return;
  }
  if (parts.length !== 1 && parts.length !== 3) {
    return;
  }
  const terms = [];
  for (const part of parts.length === 1 ? parts : [parts[0], parts[2]]) {
    const field = /^(\w+)\.(\w+)$/.exec(part);
    const call = /^\$\.(\w+)\((\w+)\)$/.exec(part);
    if (field && field[1] === parameter) {
      terms.push({ field: field[2] });
    }
    else if (call && call[2] === parameter) {
      terms.push({ name: call[1] });
    }
    else {
      return;
    }
  }
  return { terms, operator: operators[parts[1]] };
}

// Only follow a repeated function call if it computes directly from
// this record. A general function may vary between invocations.
function explain(column, columns, fields) {
  if (column.copied) {
    return { inputs: ['source.' + column.key] };
  }
  const formula = expression(column);
  const inputs = [];
  for (const term of formula?.terms ?? []) {
    if (term.field && fields.has(term.field)) {
      inputs.push('source.' + term.field);
      continue;
    }
    const sibling = columns.find(item => item.name === term.name && term.name);
    if (!sibling || sibling.guard?.id !== column.guard?.id ||
        !expression(sibling)?.terms.every(input => fields.has(input.field))) {
      return { inputs: [] };
    }
    inputs.push('row.' + sibling.key);
  }
  return { inputs, operator: formula?.operator };
}

// Authored explanations may point only to this source record or to a
// sibling column on the same branch. Resolve every operand or show none.
function authored(type, column, columns, fields) {
  const formula = type.formula;
  const inputs = [];
  for (const path of formula?.inputs ?? []) {
    const [scope, key, extra] = path.split('.');
    const sibling = columns.find(item => item.key === key);
    const source = scope === 'source' && fields.has(key);
    const row = scope === 'row' && sibling && sibling !== column &&
      sibling.guard?.id === column.guard?.id;
    if (extra !== undefined || !(source || row)) {
      return { type, inputs: [] };
    }
    inputs.push(path);
  }
  return { type, inputs, operator: formula?.operator };
}

export function records(table) {
  return table?.cells.map(row =>
    Object.fromEntries(table.columns.map((key, index) => [key, row[index]]))) ?? [];
}

// Optional presentation data is an ordinary notebook calculation. No
// code or markup is loaded from a result. Only consume named scalar fields.
export function describeRows(columns, source, table, settings, resultFor, types = []) {
  if (!table || table.cells.length !== source.rows.length ||
      table.columns.length !== columns.length ||
      columns.some((column, i) => column.key !== table.columns[i])) {
    return [];
  }
  const fields = new Set(source.columns.map(field => field.key));
  const options = records(settings);
  const steps = [];
  for (const [index, column] of columns.entries()) {
    const { key, guard } = column;
    const failure = guard && options.find(row => row.condition === guard.name);
    const issues = failure && records(resultFor(failure.issues));
    const type = types.find(item => item.field === key);
    const explanation = type ? authored(type, column, columns, fields)
      : explain(column, columns, fields);
    for (const [i, row] of table.cells.entries()) {
      if (row[index] === null) {
        continue;
      }
      const worked = String(row[index]);
      const step = { i, j: i, key, fn: column, rule: column.text ?? key, worked };
      if (guard && worked === column.otherwise) {
        const issue = issues?.length === table.cells.length && issues[i];
        const failed = issue && issue.valid === false;
        const inputs = failed && typeof issue.fields === 'string'
          ? issue.fields.split(' ').filter(name => fields.has(name))
            .map(name => 'source.' + name) : [];
        steps.push({ ...step, fn: guard, invalid: true, inputs,
          worked: failed && issue.message || worked });
      }
      else {
        steps.push({ ...step, ...explanation });
      }
    }
  }
  return steps;
}

export function formatValue(settings, key, value) {
  const format = records(settings).find(row => row.field === key &&
    [row.prefix, row.suffix].some(unit => typeof unit === 'string' && unit !== '—'));
  if (format && typeof format.prefix === 'string' && format.prefix !== '—') {
    return format.prefix + value;
  }
  if (format && typeof format.suffix === 'string' && format.suffix !== '—') {
    return value + format.suffix;
  }
  return value;
}
