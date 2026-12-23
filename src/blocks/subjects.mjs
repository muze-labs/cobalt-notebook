import { StateGraph, named } from '@muze-labs/solid-app-data/state-rdf.mjs';

// StateGraph validates each field. Restrict its scans to the subject
// being read, since the history contains many independent block values.
export function bySubject(source) {
  const subjects = new Map();
  for (const quad of source.quads) {
    const id = quad.subject.id;
    if (!subjects.has(id)) {
      subjects.set(id, new StateGraph());
    }
    subjects.get(id).quads.push(quad);
  }
  const empty = new StateGraph();
  return {
    one(subject, ...args) {
      const record = subjects.get(subject.id) ?? empty;
      return record.one(subject, ...args);
    },
    values(subject, predicate) {
      const record = subjects.get(subject.id) ?? empty;
      return record.values(subject, predicate);
    }
  };
}

// Recovery owns a fresh set of subjects. Emit each link once instead of
// rescanning every previous link for duplicates on each insertion.
export function recordOwnership(graph, copy, draft) {
  const predicate = named('urn:muze:cobalt:device:owns');
  const ids = new Set(draft.quads.map(quad => quad.subject.id));
  ids.delete(copy.id);
  for (const id of ids) {
    graph.quads.push({ subject: copy, predicate, object: named(id) });
  }
}
