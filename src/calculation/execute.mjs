import { validName, inputValue } from './plan.mjs';

// Only a blocked notebook operation can offer the review command.
// Returning the same words as a result is ordinary text.
function needsReview(reason) {
  const error = new Error('execute: ' + reason);
  error.reviewLinks = true;
  return error;
}

// Each call gets the receiver's view of the notebook. In particular,
// a function in foo never inherits the calling rule's read() grant.
export function execute(rule, context) {
  const { evaluate, engine, names, members, imported, read } = context;
  const changes = new Map();
  const aliases = new Set(members.filter(item => item.kind === 'import')
    .map(item => item.alias));
  const pending = new Map();
  const stack = new Set();
  // The receiver matters. Calling foo.cost and a local alias of that
  // function can read two different rates in the same evaluation.
  const seen = new Set();
  function record(path, origin) {
    const from = [...stack].at(-1) ?? rule.name;
    const key = from + '/' + path;
    if (seen.size < 100 && !seen.has(key)) {
      seen.add(key);
      context.trace?.push({ from, path, origin });
    }
  }

  let calls = 0;
  let assigned = false;

  function find(path) {
    if (pending.has(path)) {
      return pending.get(path);
    }
    const entry = names.get(path);
    if (entry === null) {
      throw new Error('execute: Ambiguous name ' + path + '.');
    }
    if (entry?.kind === 'reference') {
      const origin = members.find(item => item.id === entry.origin);
      if (origin?.role !== 'function') {
        throw new Error('execute: Missing linked function ' + path + '.');
      }
      return origin;
    }
    return entry;
  }

  function lookup(path) {
    const entry = find(path);
    if (entry?.kind === 'import') {
      const value = imported.get(entry.id)?.current;
      if (!value) {
        throw needsReview('Check access to ' + entry.name + '.');
      }
      return value;
    }
    return entry;
  }

  function get(path) {
    if (aliases.has(path)) {
      if (names.has(path)) {
        throw new Error('execute: An input and notebook share the name ' + path + '.');
      }
      return Symbol.for('notebook');
    }
    const entry = lookup(path);
    if (entry?.isFunction) {
      return Symbol.for('function');
    }
    const change = changes.get(path);
    if (change?.number !== undefined) {
      return change.number;
    }
    if (path.includes('.')) {
      if (inputValue(entry) === undefined) {
        throw new Error('execute: Check the linked value ' + path + '.');
      }
      record(path);
      context.reads.add(path);
      return inputValue(entry);
    }
    const value = read(path);
    record(path);
    return value;
  }

  function write(path, op, value) {
    if (context.readOnly) {
      throw new Error('execute: Runs that read the document cannot propose changes.');
    }
    assigned = true;
    const entry = names.get(path);
    if (entry === null || aliases.has(path) || (path.includes('.') && entry?.kind !== 'import')) {
      throw new Error('execute: Choose an editable value.');
    }
    if (op === 'link') {
      const source = find(value);
      if (source?.role !== 'function' || (entry && entry.kind !== 'reference')) {
        throw new Error('execute: Give a linked function its own local name.');
      }
      if (entry?.origin !== source.id) {
        changes.set(path, { name: path, origin: source.id, from: source.name });
      }
      pending.set(path, source);
      return;
    }
    if (entry?.type || (entry?.id && entry.role !== 'number') || pending.has(path) ||
        entry?.at || changes.get(path)?.origin) {
      throw new Error('execute: ' + path + ' is read-only.');
    }
    const before = entry?.kind === 'import' ? lookup(path).number
      : entry ? read(path) : undefined;
    if (value === before) {
      changes.delete(path);
    }
    else {
      changes.set(path, { name: path, number: value, before });
    }
  }

  function accessFor(prefix) {
    return (op, key, ...args) => {
      const path = prefix + key;
      if (++calls > 1000 || path.split('.').some(name => !validName(name))) {
        throw new Error('execute: Invalid name or too many operations.');
      }
      if (op === 'get') {
        return get(path);
      }
      if (op === 'set' || op === 'link') {
        write(path, op, op === 'link' ? prefix + args[0] : args[0]);
        return;
      }
      const fn = lookup(path);
      if (!fn?.isFunction || stack.has(path) || stack.size >= 12) {
        throw new Error('execute: Missing or circular function ' + path + '.');
      }
      const scope = path.slice(0, path.lastIndexOf('.') + 1);
      // A local name changes the receiver, even before the writer has
      // saved the proposed alias. Check every invocation in either case.
      const source = find(path);
      if (!scope && source?.kind === 'import' && fn.allowCaller !== true) {
        throw needsReview(source.alias + ' needs caller access to use this notebook.');
      }
      record(path, source?.kind === 'import' ? source.id : undefined);
      context.reads.add(path + '()');
      stack.add(path);
      try {
        const localRead = (name, source) => {
          if (source !== undefined) {
            throw new Error('execute: Use a linked name instead.');
          }
          return get(scope + name);
        };
        return evaluate(engine, fn.text, localRead, accessFor(scope), args,
          context.readDocument);
      }
      finally {
        stack.delete(path);
      }
    };
  }

  function directRead(name, source) {
    const value = read(name, source);
    if (source === undefined) {
      record(name);
    }
    return value;
  }
  const value = evaluate(engine, rule.text, directRead, accessFor(''),
    context.args, context.readDocument);
  if (!changes.size && value === undefined) {
    return assigned ? { unchanged: true } : { noResult: true };
  }
  const destinations = new Set([...changes.keys()].map(name =>
    name.includes('.') ? name.split('.')[0] : ''));
  if (destinations.size > 1) {
    throw new Error('execute: Change one notebook per calculation.');
  }
  return { value, changes: [...changes.values()] };
}
