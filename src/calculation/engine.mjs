import { runAction } from './action-run.mjs';
import { placementResults } from './placements.mjs';
import { sameValue } from '../history/edits.mjs';
import { tableResult } from './table-result.mjs';
import { signal, effect, destroy, batch, raw } from '@muze-labs/simplyflow/state';
import { installNotebook } from './objects.mjs';
import { explainTables } from './explanations.mjs';
import { execute } from './execute.mjs';
import { fromGuest, toGuest, displayText } from './transfer.mjs';
import { validName, inputValue } from './plan.mjs';

// Only evaluate a function expression when a calculation calls it.
// QuickJS handles the parameter list, including defaults and rest arguments.
function callFunction(vm, source, values) {
  const expression = source.trimEnd().replace(/;$/, '');
  const compiled = vm.evalCode('"use strict";\n(' + expression + '\n)');
  if (compiled.error) {
    compiled.error.dispose();
    throw new Error('engine: Check the JavaScript function definition.');
  }
  const fn = compiled.value;
  const args = values.map(value => toGuest(vm, value));
  try {
    if (vm.typeof(fn) !== 'function') {
      throw new Error('engine: Enter a function such as function(n) { return n * 2 }');
    }
    return vm.callFunction(fn, vm.undefined, ...args);
  }
  finally {
    for (const arg of args) {
      arg.dispose();
    }
    fn.dispose();
  }
}

// Keep conversion and all guest code inside the bounded runtime.
export function evaluate(engine, body, read, access, values, readDocument) {
  if (body.length > 16000) {
    throw new Error('Shorten the calculation to 16,000 characters.');
  }
  const vm = engine.newContext();
  // A named row and its array entry share one object in this evaluation.
  // Never reuse a guest object across calculations or reruns.
  const tables = new Map();
  function transfer(value) {
    if (!value?.records) {
      return toGuest(vm, value);
    }
    if (!tables.has(value.records)) {
      tables.set(value.records, toGuest(vm, value));
    }
    const array = tables.get(value.records);
    return value.index === undefined ? array.dup() : vm.getProp(array, value.index);
  }
  const stringify = vm.getProp(vm.global, 'String');
  let copyRows;
  try {
    vm.runtime.setMemoryLimit(4 * 1024 * 1024);
    vm.runtime.setMaxStackSize(256 * 1024);
    const deadline = performance.now() + 75;
    vm.runtime.setInterruptHandler(() => performance.now() > deadline);
    if (engine.querySource) {
      const library = vm.evalCode(engine.querySource);
      if (library.error) {
        library.error.dispose();
        throw new Error('engine: Cannot load JAQT.');
      }
      library.value.dispose();
      // Capture the built-ins before author code can redefine them. JAQT
      // returns a Proxy, which QuickJS cannot serialize between contexts.
      copyRows = vm.unwrapResult(vm.evalCode(`
        ((isArray, from) => value => isArray(value) ? from(value) : undefined)
          (Array.isArray, Array.from)
      `));
    }
    let failure;
    let calls = 0;
    const bridge = vm.newFunction('read', (...args) => {
      try {
        if (++calls > 1000 || args.length < 1 || args.length > 2 ||
            args.some(arg => vm.typeof(arg) !== 'string')) {
          throw new Error('Use read("name") or read("name", "source").');
        }
        const [name, source] = args.map(arg => vm.getString(arg));
        if (!validName(name)) {
          throw new Error('Check the value name in read().');
        }
        return transfer(read(name, source));
      }
      catch (error) {
        failure = error;
        return vm.throw('Cannot read this value.');
      }
    });
    vm.setProp(vm.global, 'read', bridge);
    bridge.dispose();
    if (access) {
      const field = vm.newFunction('field', (operation, key, ...args) => {
        try {
          const op = vm.getString(operation);
          const argumentsList = args.map(arg => {
            if (op === 'call') {
              return fromGuest(vm, arg, stringify, copyRows);
            }
            if (op === 'link' && vm.typeof(arg) === 'string') {
              return vm.getString(arg);
            }
            if (vm.typeof(arg) !== 'number' || !Number.isFinite(vm.getNumber(arg))) {
              throw new Error('engine: Assign a finite number to an editable value.');
            }
            return vm.getNumber(arg);
          });
          const value = access(op, vm.getString(key), ...argumentsList);
          return transfer(value);
        }
        catch (error) {
          failure = error;
          return vm.throw('Notebook operation failed.');
        }
      });
      try {
        installNotebook(vm, field);
      }
      finally {
        field.dispose();
      }
    }
    if (readDocument) {
      // Parse once on first use in this isolated context. A helper can
      // sort its own copy without changing the caller's or the draft.
      const snapshot = vm.newFunction('snapshot', () => {
        try {
          return vm.newString(readDocument());
        }
        catch (error) {
          failure = error;
          return vm.throw('Document unavailable.');
        }
      });
      try {
        const install = vm.unwrapResult(vm.evalCode(`(snapshot => {
          const parse = JSON.parse;
          let view;
          Object.defineProperty(globalThis, "notebook", {
            get() { return view ??= parse(snapshot()); }
          });
        })`));
        install.consume(fn => vm.unwrapResult(
          vm.callFunction(fn, vm.undefined, snapshot)).dispose());
      }
      finally {
        snapshot.dispose();
      }
    }
    const result = values === undefined
      ? vm.evalCode('(function () { "use strict";\n' + body + '\n})()')
      : callFunction(vm, body, values);
    const handle = result.error ?? result.value;
    try {
      if (failure) {
        throw failure;
      }
      if (result.error) {
        throw new Error(performance.now() > deadline
          ? 'Time limit reached. Check for a loop.'
          : 'Cannot run this JavaScript. Check the code and available memory.');
      }
      const value = fromGuest(vm, handle, stringify, copyRows);
      if (failure) {
        throw failure;
      }
      return value;
    }
    finally {
      handle.dispose();
    }
  }
  finally {
    for (const array of tables.values()) {
      array.dispose();
    }
    copyRows?.dispose();
    stringify.dispose();
    vm.dispose();
  }
}

function showValue(engine, value, output) {
  // The page gets only a bounded view, never the guest snapshot.
  if (value?.bytes) {
    const table = tableResult(engine, value.bytes);
    if (table) {
      output.table = table;
    }
  }
  if (Number.isFinite(value)) {
    output.number = value;
  }
  else if (value !== undefined) {
    output.text = displayText(value);
  }
}

function graph(engine, inputs, rules, external, members, approved, snapshot) {
  const view = signal({ current: snapshot });
  const readOnly = Boolean(snapshot);
  const localOnly = !members.length && !rules.some(rule => rule.link) &&
    !external.size && !approved.size;
  const failed = Symbol('failed');
  const imported = new Map();
  const names = new Map();
  const inputsByName = new Map();
  const results = new Map();
  const imports = new Map();
  const outputs = new Map();
  const visiting = new Set();
  const dependencies = new Map();

  // An edit may activate a back edge to an already computed result.
  // Check before subscribing, even when that result would stay equal.
  function reaches(id, target, seen = new Set()) {
    if (id === target) {
      return true;
    }
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return [...(dependencies.get(id) ?? [])].some(next =>
      reaches(next, target, seen));
  }

  function register(item) {
    names.set(item.name, names.has(item.name) ? null : item);
  }
  for (const input of inputs) {
    register(input);
    inputsByName.set(input.name, signal({ current: inputValue(input) }));
  }
  for (const member of members) {
    register(member);
    imported.set(member.id, signal({ current: approved.get(member.id) }));
  }
  for (const rule of rules) {
    register(rule);
    imports.set(rule.id, signal({ current: external.get(rule.id) }));
  }

  // A forward reference can install its effect during the first read.
  // Subsequent reads use the existing result signal.
  function resultFor(rule) {
    if (visiting.has(rule.id)) {
      throw new Error('Circular reference to ' + rule.name + '.');
    }
    if (!results.has(rule.id)) {
      results.set(rule.id, effect(() => run(rule)));
    }
    // Subscribe to the result, then give QuickJS the actual buffer.
    return raw(results.get(rule.id).current);
  }

  function reader(rule, reads, local) {
    return function read(name, source) {
      if (source !== undefined) {
        const link = rule?.link;
        if (!link || link.name !== name || !source ||
            ![link.alias, link.target, link.location].includes(source)) {
          throw new Error('Choose ⋯ → Read from another notebook to request this value.');
        }
        const allowed = imports.get(rule.id).current;
        if (allowed === undefined) {
          throw new Error('External value unavailable. Check access and source.');
        }
        reads.add(source + ' / ' + name);
        return allowed;
      }
      local.add(name);
      const item = names.get(name);
      if (!item) {
        throw new Error((item === null ? 'Ambiguous name ' : 'Missing value ') +
          name + '. Check the declarations in this notebook.');
      }
      if (item.isFunction || item.kind) {
        throw new Error('engine: Use $ to access this name.');
      }
      if (item.error) {
        throw new Error(item.error);
      }
      if (rule && item.id) {
        if (reaches(item.id, rule.id)) {
          throw new Error('Circular reference to ' + name + '.');
        }
        dependencies.get(rule.id).add(item.id);
      }
      const value = item.id ? resultFor(item) : inputsByName.get(name).current;
      if (value === failed) {
        const dependency = outputs.get(item.id);
        const error = new Error('Check ' + name + '. ' + dependency?.error);
        error.reviewLinks = dependency?.reviewLinks;
        throw error;
      }
      if (item.type === 'row') {
        if (names.get(value.source)?.type !== 'table') {
          throw new Error('Check the table for ' + name + '.');
        }
        const table = read(value.source);
        reads.add(name + ' = ' + value.text);
        return { records: table.records, index: value.index, text: value.text };
      }
      reads.add(name + ' = ' + displayText(value));
      return value;
    };
  }

  function run(rule) {
    const reads = new Set();
    const local = new Set();
    const runs = (outputs.get(rule.id)?.runs ?? 0) + 1;
    const output = { id: rule.id, runs, trace: [] };
    visiting.add(rule.id);
    dependencies.set(rule.id, new Set());
    try {
      if (!validName(rule.name)) {
        throw new Error('Give the result a name using letters, digits and underscores.');
      }
      if (!names.get(rule.name)) {
        throw new Error('More than one value named ' + rule.name + '.');
      }
      const read = reader(rule, reads, local);
      function readDocument() {
        const data = view.current;
        if (!data) {
          if (!localOnly) {
            throw new Error('engine: Document reads require local code only.');
          }
          output.needsDocument = true;
          throw new Error('engine: Document snapshot required.');
        }
        reads.add('notebook');
        return data;
      }
      const { value, ...details } = execute(rule, {
        readDocument, readOnly,
        engine, evaluate, read, reads, names, members, imported, trace: output.trace
      });
      Object.assign(output, details);
      showValue(engine, value, output);
      return value;
    }
    catch (error) {
      if (error.reviewLinks) {
        output.reviewLinks = true;
      }
      output.error = error.message.slice(0, 300);
      return failed;
    }
    finally {
      output.local = [...local];
      output.reads = [...reads].slice(0, 100);
      outputs.set(rule.id, output);
      visiting.delete(rule.id);
    }
  }
  for (const rule of rules) {
    if (!rule.isFunction) {
      resultFor(rule);
    }
    else {
      outputs.set(rule.id, { id: rule.id, definition: true });
    }
  }
  return {
    outputs,
    // Read completed values without registering a rule, subscribing to
    // changes or writing a result into the notebook's calculation graph.
    trial({ text, documentData, action }) {
      if (!localOnly) {
        throw new Error('engine: Try this needs local calculations.');
      }
      if (action) {
        return runAction(engine, evaluate, action);
      }
      const reads = new Set();
      const read = reader(null, reads, new Set());
      const { value } = execute({ text }, {
        engine, evaluate, read, reads, names, members, readOnly: true,
        readDocument: () => documentData
      });
      const result = {};
      showValue(engine, value, result);
      return result;
    },
    place(batch) {
      if (!localOnly) {
        throw new Error('engine: Placements need a local document.');
      }
      const read = reader(null, new Set(), new Set());
      return placementResults({ engine, evaluate, names, read }, batch);
    },
    update(next, granted, resolved, documentData) {
      batch(() => {
        view.current = documentData;
        for (const input of next) {
          const signal = inputsByName.get(input.name);
          const value = inputValue(input);
          // Each worker message clones even untouched tables and row aliases.
          if (!input.table || !sameValue(raw(signal.current), value)) {
            signal.current = value;
          }
        }
        for (const [id, input] of imported) {
          const value = resolved.get(id);
          if (inputValue(value) !== inputValue(input.current)) {
            input.current = value;
          }
        }
        for (const [id, input] of imports) {
          input.current = granted.get(id);
        }
      });
    },
    close() {
      for (const result of results.values()) {
        destroy(result);
      }
    }
  };
}

export function calculations(engine) {
  let active;
  let previous;
  return plan => {
    if (plan.trial) {
      return active.trial(plan.trial);
    }
    if (plan.placements) {
      return active.place(plan.placements);
    }
    const { inputs, rules, external = new Map(), members = [],
      approved = new Map(), documentData } = plan;
    // Refuse to mix a local snapshot with any external receiver.
    if (documentData && (members.length || approved.size || external.size ||
        rules.some(rule => rule.link))) {
      throw new Error('engine: Document reads require local code only.');
    }
    if (inputs.length > 1000 || rules.length > 64) {
      throw new Error('Too many values or calculations.');
    }
    // A grant change discards every previous result, including indirect reads.
    const structure = JSON.stringify([
      inputs.map(input => [input.name, input.type, input.error]),
      rules, [...external.keys()], members, Boolean(documentData),
      [...approved].map(([id, value]) => [id, value.isFunction, value.text, value.allowCaller])
    ]);
    // A circular read was deliberately never subscribed. Retry after edits.
    const circular = active && [...active.outputs.values()].some(output =>
      output.error?.includes('Circular reference'));
    if (active && previous === structure && !circular) {
      active.update(inputs, external, approved, documentData);
    }
    else {
      active?.close();
      active = graph(engine, inputs, rules, external, members, approved, documentData);
      previous = structure;
    }
    const outputs = rules.map(rule => active.outputs.get(rule.id));
    return explainTables(engine, evaluate, rules, outputs);
  };
}
