import { validLayout } from '../pages/styles.mjs';
import { StateGraph, named, sameGraph }
  from '@muze-labs/solid-app-data/state-rdf.mjs';
import { blockFormat } from '../blocks/blocks.mjs';
import { combine, combineWords } from '../history/combine.mjs';
import { sameValue } from '../history/edits.mjs';
import { openNotebook } from './document.mjs';
import { withoutWorking } from './checkpoint.mjs';

// Remove only a replaceable working leaf. The rest of the graph includes
// kept revisions, links and any metadata we don't understand.
function version(source) {
  const book = openNotebook(source, blockFormat);
  const { current, working } = book;
  const retained = working ? withoutWorking(source, book) : source;
  const graph = new StateGraph(retained);
  graph.set(named(book.id), 'urn:muze:cobalt:trial:current', undefined);
  return {
    id: book.id, anchor: working ? current.parent : current.id,
    retained: graph.write(), current
  };
}

function mergeBlock(base, mine, theirs) {
  if (sameValue(mine, theirs) || sameValue(base, theirs)) {
    return mine;
  }
  if (sameValue(base, mine)) {
    return theirs;
  }
  if (!base || !mine || !theirs || ['calculation', 'table'].includes(mine.kind) ||
      base.retained || mine.retained || theirs.retained ||
      base.kind !== mine.kind || base.kind !== theirs.kind) {
    return;
  }
  // Never combine the words and silently pick one writer's layout.
  const layout = ({ value, ...settings }) => settings;
  if (!sameValue(layout(base), layout(mine)) ||
      !sameValue(layout(base), layout(theirs))) {
    return;
  }
  const value = combineWords(base.value, mine.value, theirs.value);
  if (value) {
    return { ...mine, value };
  }
}

export function mergeDraft(baseline, local, remote) {
  const base = version(baseline);
  const mine = version(local);
  const theirs = version(remote);
  for (const side of [base, mine, theirs]) {
    if (side.id !== base.id || side.anchor !== base.anchor ||
        !sameGraph(side.retained, base.retained) ||
        !sameValue(side.current.links, base.current.links) ||
        !side.current.blocks || side.current.blocks.some(item =>
          item.kind === 'unavailable')) {
      return;
    }
  }
  const index = side => new Map(side.current.blocks.map(item => [item.id, item]));
  const original = index(base);
  const left = index(mine);
  const right = index(theirs);
  const order = combine([...original.keys()], [...left.keys()], [...right.keys()],
    (a, b) => a === b);
  if (!order?.length || order[0] !== base.current.blocks[0].id ||
      new Set(order).size !== order.length) {
    return;
  }
  // An edit to a block the other writer removed needs a human decision.
  for (const [id, block] of original) {
    if ((!left.has(id) && right.has(id) && !sameValue(right.get(id), block)) ||
        (!right.has(id) && left.has(id) && !sameValue(left.get(id), block))) {
      return;
    }
  }
  const blocks = order.map(id =>
    mergeBlock(original.get(id), left.get(id), right.get(id)));
  if (blocks.every(Boolean) && validLayout(blocks)) {
    return { blocks, from: theirs.current.id };
  }
}
