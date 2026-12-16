import { signal, effect, destroy, batch } from '@muze-labs/simplyflow/state';
import { validName } from './plan.mjs';

// Each call gets a fresh runtime. Never convert arbitrary guest objects,
// promises or errors into host objects. Only finite numbers can come back.
export function evaluate(engine, body, read) {
  if (body.length > 16000) {
    throw new Error('Shorten the calculation to 16,000 characters.');
  }
  const vm = engine.newContext();
  try {
    vm.runtime.setMemoryLimit(4 * 1024 * 1024);
    vm.runtime.setMaxStackSize(256 * 1024);
    const deadline = performance.now() + 75;
    vm.runtime.setInterruptHandler(() => performance.now() > deadline);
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
        return vm.newNumber(read(name, source));
      }
      catch (error) {
        failure = error;
        return vm.throw('Cannot read this value.');
      }
    });
    vm.setProp(vm.global, 'read', bridge);
    bridge.dispose();
    const result = vm.evalCode('(function () { "use strict";\n' + body + '\n})()');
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
      if (vm.typeof(handle) !== 'number' || !Number.isFinite(vm.getNumber(handle))) {
        throw new Error('Return a finite number. Check for division by zero.');
      }
      return vm.getNumber(handle);
    }
    finally {
      handle.dispose();
    }
  }
  finally {
    vm.dispose();
  }
}

function graph(engine, inputs, rules, external) {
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
    inputsByName.set(input.name, signal({ current: input.number }));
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
    return results.get(rule.id).current;
  }

  function run(rule) {
    const reads = new Set();
    const local = new Set();
    const runs = (outputs.get(rule.id)?.runs ?? 0) + 1;
    const output = { id: rule.id, runs };
    visiting.add(rule.id);
    dependencies.set(rule.id, new Set());
    try {
      if (!validName(rule.name)) {
        throw new Error('Give the result a name using letters, digits and underscores.');
      }
      if (!names.get(rule.name)) {
        throw new Error('More than one value named ' + rule.name + '.');
      }
      output.number = evaluate(engine, rule.text, (name, source) => {
        if (source !== undefined) {
          const link = rule.link;
          if (!link || link.name !== name || !source ||
              ![link.alias, link.target, link.location].includes(source)) {
            throw new Error('Choose ⋯ → Read from another notebook to request this value.');
          }
          const allowed = imports.get(rule.id).current;
          if (!Number.isFinite(allowed)) {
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
        if (item.error) {
          throw new Error(item.error);
        }
        if (item.id) {
          if (reaches(item.id, rule.id)) {
            throw new Error('Circular reference to ' + name + '.');
          }
          dependencies.get(rule.id).add(item.id);
        }
        const value = item.id ? resultFor(item) : inputsByName.get(name).current;
        if (!Number.isFinite(value)) {
          throw new Error('Check ' + name + '. ' + outputs.get(item.id)?.error);
        }
        reads.add(name + ' = ' + value);
        return value;
      });
      return output.number;
    }
    catch (error) {
      output.error = error.message.slice(0, 300);
      return null;
    }
    finally {
      output.local = [...local];
      output.reads = [...reads].slice(0, 100);
      outputs.set(rule.id, output);
      visiting.delete(rule.id);
    }
  }
  for (const rule of rules) {
    resultFor(rule);
  }
  return {
    outputs,
    update(next, granted) {
      batch(() => {
        for (const input of next) {
          inputsByName.get(input.name).current = input.number;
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
  return ({ inputs, rules, external = new Map() }) => {
    if (inputs.length > 1000 || rules.length > 64) {
      throw new Error('Too many values or calculations.');
    }
    // A grant change discards every previous result, including indirect reads.
    const structure = JSON.stringify([
      inputs.map(input => [input.name, input.error]), rules, [...external.keys()]
    ]);
    // A circular read was deliberately never subscribed. Retry after edits.
    const circular = active && [...active.outputs.values()].some(output =>
      output.error?.includes('Circular reference'));
    if (active && previous === structure && !circular) {
      active.update(inputs, external);
    }
    else {
      active?.close();
      active = graph(engine, inputs, rules, external);
      previous = structure;
    }
    return rules.map(rule => active.outputs.get(rule.id));
  };
}
