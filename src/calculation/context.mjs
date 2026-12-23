import { definitions } from './catalogue.mjs';
import { follow } from './trail.mjs';
import { pathKey } from './path.mjs';

// Keep the route to each input so the regular Inspector can resolve it
// again against the current draft and the current access grants.
export function expandUses(state, visits, roots) {
  const entries = definitions(state.items);
  const expanded = new Set();
  const pending = roots.slice();
  while (pending.length) {
    const { parent, steps } = pending.pop();
    const panes = follow(state.items, steps, state.calculations, state.analyse, entries);
    if (panes.length !== steps.length) {
      continue;
    }
    const pane = panes.at(-1);
    const id = pathKey(pane);
    if (expanded.has(id)) {
      continue;
    }
    expanded.add(id);
    const visit = visits.get(id) ?? { id, parent, steps, outline: true, table: pane.kind === 'table' };
    visit.closed = false;
    visits.set(id, visit);
    if (pane.available) {
      for (const link of pane.links.toReversed()) {
        // A recursive linked function can acquire a different receiver
        // path on each call. Stop at the same definition on this branch.
        if (!steps.some(step => step.id === link.id)) {
          pending.push({ parent: id, steps: [...steps, link] });
        }
      }
    }
  }
}
