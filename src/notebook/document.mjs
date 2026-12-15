// A file is one independent graph, even if another file describes the
// same notebook. No lookup or network access happens while opening it.
import oldm, { NamedNode, literal, many } from '@muze-nl/oldm-core';
import { turtleParser, turtleWriter } from '@muze-labs/oldm-turtle';
import { validId } from './identity.mjs';

const uuid = 'urn:uuid:';
const cn = 'urn:muze:cobalt:trial:';
const creator = 'http://purl.org/dc/terms/creator';
const integerType = 'http://www.w3.org/2001/XMLSchema#integer';
const stringType = 'http://www.w3.org/2001/XMLSchema#string';

function parse(text) {
  const context = oldm({
    prefixes: { cn }, parser: turtleParser, writer: turtleWriter
  });
  return context.parse(text, 'urn:muze:cobalt:file', 'text/turtle');
}

function check(condition, message) {
  if (!condition) {
    throw new Error('notebook: ' + message);
  }
}

function identity(id) {
  check(typeof id === 'string' && id.startsWith(uuid) &&
    validId(id.slice(uuid.length)), 'Expected a notebook or revision UUID.');
  return id;
}

function address(iri) {
  check(typeof iri === 'string' && /^https?:\/\//.test(iri) &&
    URL.canParse(iri), 'Expected a web address.');
  return iri;
}

function field(node, predicate) {
  return node[node.graph.propertyName(predicate)];
}

function readLink(node) {
  check(node instanceof NamedNode, 'Expected a named link.');
  const link = { target: identity(field(node, cn + 'target')?.id) };
  const at = field(node, cn + 'at');
  const location = field(node, cn + 'location');
  if (at !== undefined) {
    link.at = identity(at.id);
  }
  if (location !== undefined) {
    link.location = address(location.id);
  }
  return link;
}

function readRevision(node, readBlocks) {
  check(node instanceof NamedNode, 'Expected a named revision.');
  const markdown = field(node, cn + 'markdown');
  const structured = field(node, cn + 'block') !== undefined;
  if (structured) {
    check(readBlocks && markdown === undefined,
      'Mixed blocks require a block reader and no second body.');
  }
  else {
    check(markdown instanceof String && !markdown.language &&
      markdown.type === stringType, 'Expected one Markdown string.');
  }
  const sequence = field(node, cn + 'sequence');
  if (sequence !== undefined) {
    check(sequence.type === integerType && Number.isSafeInteger(Number(sequence))
      && Number(sequence) > 0, 'Invalid revision sequence.');
  }
  const parent = field(node, cn + 'parent');
  return {
    id: identity(node.id),
    author: address(field(node, creator)?.id),
    parent: parent === undefined ? null : identity(parent.id),
    ...(sequence !== undefined && { sequence: Number(sequence) }),
    ...(structured
      ? { blocks: readBlocks(node.id) }
      : { markdown: String(markdown) }),
    links: many(field(node, cn + 'link')).map(readLink)
  };
}

function inspect(graph, readBlocks) {
  const roots = graph.data.filter(node => many(node.a).includes(cn + 'Notebook'));
  check(roots.length === 1, 'Expected one notebook.');
  const root = roots[0];
  const id = identity(root.id);
  const founder = address(field(root, creator)?.id);
  const origin = field(root, cn + 'origin');
  const source = origin === undefined ? undefined : readLink(origin);
  if (source) {
    check(source.at && source.target !== id, 'Expected an exact external origin.');
  }

  // RDF membership has no order. Keep siblings in creation order even
  // when the storage provider returns statements in a different order.
  const steps = many(field(root, cn + 'revision'))
    .map(node => readRevision(node, readBlocks));
  steps.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
  const revisions = new Map();
  for (const revision of steps) {
    check(revision.id !== id, 'A revision needs its own identity.');
    revisions.set(revision.id, revision);
  }
  const current = revisions.get(field(root, cn + 'current')?.id);
  check(current, 'Missing or ambiguous current revision.');

  checkAncestry(revisions);
  return { id, founder, source, revisions, current };
}

function checkAncestry(revisions) {
  // Every branch must lead to the same local start. The origin lives
  // outside this history and must never fill in for a missing parent.
  const visited = new Set();
  let foundStart = false;
  for (const revision of revisions.values()) {
    let step = revision;
    const path = new Set();
    while (!visited.has(step)) {
      check(!path.has(step), 'Cycle in revision history.');
      path.add(step);
      if (!step.parent) {
        check(!foundStart, 'More than one starting revision.');
        foundStart = true;
        break;
      }
      step = revisions.get(step.parent);
      check(step, 'Missing local parent.');
    }
    for (const ancestor of path) {
      visited.add(ancestor);
    }
  }
}

export function openNotebook(text, format) {
  return inspect(parse(text), format?.reader(text));
}

// The caller decides which copy to consult. A stale location or missing
// citation cannot quietly select a different document or a newer step.
export function follow(link, candidate) {
  check(link.target === candidate.id, 'Different notebook.');
  if (link.at === undefined) {
    return candidate.current;
  }
  const revision = candidate.revisions.get(link.at);
  check(revision, 'Cited revision unavailable.');
  return revision;
}

function writeLink(graph, link) {
  // Give a link its own identity so revisions can share its annotations.
  const node = uuid + crypto.randomUUID();
  graph.set(node, cn + 'target', identity(link.target));
  if (link.at !== undefined) {
    graph.set(node, cn + 'at', identity(link.at));
  }
  if (link.location !== undefined) {
    graph.set(node, cn + 'location', address(link.location));
  }
  return node;
}

function append(graph, id, parent, content, format) {
  const { author, markdown, blocks, links, addLink } = content;
  if (blocks !== undefined) {
    check(format && markdown === undefined, 'Expected one supported body.');
  }
  else {
    check(typeof markdown === 'string', 'Expected Markdown text.');
  }
  const revision = uuid + crypto.randomUUID();
  graph.add(id, cn + 'revision', revision);
  graph.set(id, cn + 'current', revision);
  graph.set(revision, creator, address(author));
  if (markdown !== undefined) {
    graph.set(revision, cn + 'markdown', literal(markdown));
  }
  else {
    const count = many(field(graph.get(id), cn + 'revision')).length;
    graph.set(revision, cn + 'sequence', literal(count, { type: integerType }));
  }
  if (parent) {
    graph.set(revision, cn + 'parent', parent);
  }
  if (parent && links === undefined) {
    // Reuse unchanged links, including fields supplied by other tools.
    const inherited = field(graph.get(parent), cn + 'link');
    if (inherited) {
      graph.set(revision, cn + 'link', inherited);
    }
  }
  else {
    for (const link of links ?? []) {
      graph.add(revision, cn + 'link', writeLink(graph, link));
    }
  }
  if (addLink) {
    graph.add(revision, cn + 'link', writeLink(graph, addLink));
  }
  if (blocks !== undefined) {
    return graph.write().then(text => format.write(text, revision, blocks));
  }
  return graph.write();
}

function start(founder, content, source, format) {
  const graph = parse('');
  const id = uuid + crypto.randomUUID();
  graph.set(id, 'a', cn + 'Notebook');
  graph.set(id, creator, address(founder));
  if (source) {
    graph.set(id, cn + 'origin', writeLink(graph, source));
  }
  return append(graph, id, null, content, format);
}

export function createNotebook(content, format) {
  return start(content.author, content, null, format);
}

export function deriveNotebook(text, at, founder, format) {
  const notebook = openNotebook(text, format);
  const chosen = notebook.revisions.get(at);
  check(chosen, 'Starting revision unavailable.');
  return start(founder, chosen, { target: notebook.id, at }, format);
}

export function revise(text, author, changes, from, format) {
  // Extend the input graph so an edit leaves other RDF statements intact.
  const graph = parse(text);
  const notebook = inspect(graph, format?.reader(text));
  const parent = notebook.revisions.get(from ?? notebook.current.id);
  check(parent, 'Starting revision unavailable.');
  const body = changes.markdown === undefined && changes.blocks === undefined
    ? parent : changes;
  return append(graph, notebook.id, parent.id, {
    author,
    markdown: body.markdown,
    blocks: body.blocks,
    links: changes.links,
    addLink: changes.addLink
  }, format);
}
