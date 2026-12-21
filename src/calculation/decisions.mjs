import { StateGraph, named, literal, rdf }
  from '@muze-labs/solid-app-data/state-rdf.mjs';

const ns = 'urn:muze:cobalt:trial:';
const root = named(ns + 'decision');

export function sourceKey(link) {
  // Aliases of the same source share a decision in this calling copy.
  return [link.target, link.at, link.location].map(encodeURIComponent).join('/');
}

function provider(link) {
  return named(ns + 'source/' + sourceKey(link));
}

function writeDecision(graph, source, { scope, copy, code }) {
  for (const node of graph.values(source, ns + 'reviewed')) {
    for (const predicate of ['rule', 'name', 'role']) {
      graph.set(node, ns + predicate, undefined);
    }
    graph.set(node, rdf + 'value', undefined);
  }
  graph.set(source, ns + 'reviewed', undefined);
  graph.set(source, ns + 'scope', literal(scope));
  graph.set(source, ns + 'copy', copy ? named(copy) : undefined);
  if (scope === 'off') {
    return;
  }
  for (const [id, rule] of code) {
    // A live and a pinned source can have different code for the same ID.
    const node = named(source.id + '/' + encodeURIComponent(id));
    graph.add(source, ns + 'reviewed', node);
    graph.set(node, ns + 'rule', named(id));
    graph.set(node, ns + 'name', literal(rule.name));
    graph.set(node, ns + 'role', literal(rule.role));
    graph.set(node, rdf + 'value', literal(rule.text));
  }
}

// One device-local save for the run switch and every reviewed source.
// Books.store separates accounts. Nothing here enters a notebook or Pod.
export function execution(docs) {
  const store = docs.store('calculations:' + docs.id);
  return {
    async mode() {
      const graph = new StateGraph(await store.load());
      const choice = graph.one(root, ns + 'run', 'string');
      if (!choice) {
        return 'auto';
      }
      return choice.value === 'yes' ? 'run' : 'stop';
    },
    async save(enabled, approvals = [], current = () => true) {
      const graph = new StateGraph(await store.load());
      if (!current()) {
        throw new Error('decisions: The notebook changed. Review access again.');
      }
      graph.set(root, ns + 'run', literal(enabled ? 'yes' : 'no'));
      for (const approval of approvals) {
        writeDecision(graph, provider(approval.link), approval);
      }
      await store.save(graph.write());
    }
  };
}

export function decision(docs, link) {
  const store = docs.store('calculations:' + docs.id);
  const legacy = 'linked:' + docs.id + '/' + sourceKey(link);
  return {
    async read() {
      let graph = new StateGraph(await store.load());
      let source = provider(link);
      if (!graph.one(source, ns + 'scope', 'string')) {
        // Earlier trial builds saved one graph per source.
        graph = new StateGraph(await docs.store(legacy).load());
        source = root;
      }
      const scope = graph.one(source, ns + 'scope', 'string')?.value;
      const copy = graph.one(source, ns + 'copy', 'iri')?.id;
      const code = new Map();
      for (const node of graph.values(source, ns + 'reviewed')) {
        const id = graph.one(node, ns + 'rule', 'iri')?.id ?? node.id;
        code.set(id, {
          name: graph.one(node, ns + 'name', 'string', true).value,
          role: graph.one(node, ns + 'role', 'string', true).value,
          text: graph.one(node, rdf + 'value', 'string', true).value
        });
      }
      return { scope, copy, code };
    },
    async save(next) {
      const graph = new StateGraph(await store.load());
      writeDecision(graph, provider(link), next);
      await store.save(graph.write());
    }
  };
}
