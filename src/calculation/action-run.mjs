import { validName } from './plan.mjs';
import { numeric } from './values.mjs';

// A command supplies one number by value. Even a linked action only sees
// that binding and its argument. It cannot reach the caller's other names.
// Nothing is applied until execution finishes and the UI checks freshness.
export function runAction(engine, evaluate, { text, slot, before, amount }) {
  if (!validName(slot) || !Number.isFinite(before) || !Number.isFinite(amount)) {
    throw new Error('action: Check the target and argument.');
  }
  let number = before;
  let assigned = false;
  function access(operation, key, value) {
    if (key !== slot || !['get', 'set'].includes(operation)) {
      throw new Error('action: Use only $.' + slot + ' in this action.');
    }
    if (operation === 'set') {
      number = value;
      assigned = true;
    }
    return number;
  }
  function read(name, source) {
    if (source !== undefined) {
      throw new Error('action: Linked reads are unavailable.');
    }
    return access('get', name);
  }
  evaluate(engine, 'function(amount) {\n' + text + '\n}', read, access, [amount]);
  if (!assigned || !Number.isFinite(number) || numeric(String(number)) !== number) {
    throw new Error('action: Assign a decimal number to $.' + slot + '.');
  }
  return { number };
}
