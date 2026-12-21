import { execute } from './execute.mjs';
import { validName } from './plan.mjs';

// Run a selected function in its own QuickJS context for each occurrence.
// The batch has no effects in the calculation graph and produces no receipts.
export function placementResults(context, { calls, functions, documentData }) {
  const names = new Map(context.names);
  if (functions) {
    // The pinned template owns the functions. Values belong to the letter.
    // Never fall back to a copied or newer local function of the same name.
    for (const [name, entry] of names) {
      if (entry?.isFunction) {
        names.delete(name);
      }
    }
    for (const fn of functions) {
      names.set(fn.name, names.has(fn.name) ? null : fn);
    }
  }
  const deadline = performance.now() + 750;
  return calls.map(({ name, here }) => {
    try {
      if (performance.now() > deadline) {
        throw new Error('placements: Too many slow labels.');
      }
      const fn = names.get(name);
      if (!validName(name) || !fn?.isFunction || fn.link) {
        throw new Error('placements: Check the function name.');
      }
      const { value } = execute(fn, {
        ...context, names, reads: new Set(), readOnly: true,
        members: [], args: [{ records: here }],
        readDocument: () => documentData
      });
      if (value == null) {
        return { text: '' };
      }
      if (typeof value === 'object' || String(value).length > 512) {
        throw new Error('placements: Return a short label.');
      }
      return { text: String(value) };
    }
    catch (error) {
      return { text: '[' + name + ']', error: error.message.slice(0, 160) };
    }
  });
}
