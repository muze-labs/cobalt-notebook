// These earlier versions kept every sales row in source order.
// If the author changes it, keep the ordinary read-only result table.
const originalMap = `const checks = $.checks
return $.sales.map((sale, index) => {
  const day = $.day(sale)
  if (checks[index]) return {day, paid: null, amount: null}
  const paid = $.paid(sale)
  const amount = $.amount(sale, {paid})
  return {day, paid, amount}
})`;

const weekendQuery = originalMap.replace('$.sales.map', 'from($.sales).select') +
  '.toArray()';

const filteredQuery = `const sales = $.sales
return from($.checks)
  .where({valid: true})
  .select(check => sales[check.index])
  .select({sale: sale => sale, day: $.day, paid: $.paid})
  .select({
    day: _,
    paid: _,
    amount: row => $.amount(row.sale, row)
  })`;

const singleSelection = `const sales = $.sales
return from($.checks)
  .where({valid: true})
  .select(check => {
    const sale = sales[check.index]
    const day = $.day(sale)
    const paid = $.paid(sale)
    const amount = $.amount(sale, {day, paid})
    return {day, paid, amount}
  })`;

const wrappedQuery = `function whenValid(calculate) {
  return sale => $.valid(sale) ? calculate(sale) : "Invalid"
}

return from($.sales).select({
  day: _,
  paid: whenValid($.paid),
  amount: whenValid($.amount)
})`;

const inlineQuery = `return from($.sales).select({
  day: _,
  paid: sale => $.valid(sale) ? $.paid(sale) : "Invalid",
  amount: sale => $.valid(sale) ? $.amount(sale) : "Invalid"
})`;

const switchedQueries = [wrappedQuery, inlineQuery];
const filteredQueries = [filteredQuery, singleSelection];

export function weekendColumns(output, rules) {
  const known = [originalMap, weekendQuery, ...filteredQueries, ...switchedQueries];
  if (!known.includes(output?.text)) {
    return;
  }
  const columns = ['day', 'paid', 'amount'].map(key => {
    if (key === 'day' && switchedQueries.includes(output.text)) {
      // The copied heading belongs to the projection.
      return { id: output.id, name: key, copied: true };
    }
    return rules.find(rule => rule.name === key && rule.isFunction);
  });
  if (columns.every(Boolean)) {
    return columns;
  }
}

// QuickJS already computed the answer. Only explain direct expressions
// whose inputs we know. Never run author code in the page or infer an
// input by looking for the same number in another column.
function explain(fn, display, paid) {
  if (fn.copied) {
    return { rule: 'day: _', inputs: ['sales.day'],
      worked: 'Copied from Ticket sales · ' + display };
  }
  const text = fn.text.trim();
  if (fn.name === 'day' && text === 'sale => String(sale.day)') {
    return { rule: 'String(sale.day)', inputs: ['sales.day'],
      worked: 'sales.day → ' + display };
  }
  // Only link a repeated paid call when the expression is known to
  // be a direct calculation on this sale. Arbitrary functions may vary.
  if (fn.name === 'amount' &&
      text === 'sale => Math.round($.paid(sale) * sale.price * 100) / 100' &&
      ['sale => sale.visits - sale.free', 'sale => sale.visits'].includes(paid.text.trim())) {
    return { rule: text, inputs: ['row.paid', 'sales.price'],
      operator: '×', worked: display };
  }
  const prefix = fn.name === 'paid' ? 'sale => ' : '(sale, row) => ';
  if (fn.name !== 'day' && text.startsWith(prefix)) {
    const rule = text.slice(prefix.length);
    const rounded = 'Math.round(row.paid * sale.price * 100) / 100';
    const expression = rule === rounded ? 'row.paid * sale.price' : rule;
    const [left, sign, right, extra] = expression.split(' ');
    const fields = ['sale.visits', 'sale.free', 'sale.price'];
    const known = fields.includes(left) ||
      (left === 'row.paid' && fn.name === 'amount');
    if (known && expression === left) {
      return { rule, inputs: [left.replace('sale.', 'sales.')], worked: display };
    }
    const symbols = { '-': '−', '*': '×', '+': '+', '/': '÷' };
    if (known && Object.hasOwn(symbols, sign) && fields.includes(right) &&
        extra === undefined) {
      const inputs = [left, right].map(path => path.replace('sale.', 'sales.'));
      return { rule, inputs, operator: symbols[sign], worked: display };
    }
  }
  return { rule: text, inputs: [], worked: display };
}

// Match the exact query above. Only link rows with a verified source
// position. Equal dates or amounts cannot identify a sale.
export function computedSteps(columns, table, output, checks, count, validation) {
  const steps = [];
  if (table?.columns.join() !== 'day,paid,amount') {
    return steps;
  }
  const switched = switchedQueries.includes(output.text);
  if (switched && (!validation || table.cells.length !== count)) {
    return steps;
  }
  let sources;
  if (filteredQueries.includes(output.text)) {
    const index = checks?.columns.indexOf('index');
    const valid = checks?.columns.indexOf('valid');
    if (!checks || index < 0 || valid < 0) {
      return steps;
    }
    sources = checks.cells.filter(row => row[valid] === true)
      .map(row => row[index]);
    if (sources.length !== table.cells.length ||
        sources.some(i => !Number.isInteger(i) || i < 0 || i >= count)) {
      return steps;
    }
  }
  for (const [j, row] of table.cells.entries()) {
    const i = sources ? sources[j] : j;
    for (const [column, fn] of columns.entries()) {
      if (row[column] === null) {
        continue;
      }
      const display = String(row[column]);
      const check = switched && checks?.cells[i];
      if (!fn.copied && display === 'Invalid' && check &&
          check[checks.columns.indexOf('valid')] === false) {
        const fields = check[checks.columns.indexOf('fields')];
        const message = check[checks.columns.indexOf('message')];
        const inputs = typeof fields === 'string'
          ? fields.split(' ').map(key => 'sales.' + key) : [];
        steps.push({ i, j, key: fn.name, fn: validation, invalid: true,
          rule: validation.text, inputs, worked: message || 'Check this sale.' });
      }
      else {
        steps.push({ i, j, key: fn.name, fn,
          ...explain(fn, display, columns[1]) });
      }
    }
  }
  return steps;
}
