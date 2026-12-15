import oldm, { literal, many } from '@muze-nl/oldm-core';
import { turtleParser, turtleWriter } from '@muze-labs/oldm-turtle';
import { createNotebook, openNotebook, revise } from '../../src/notebook/document.mjs';
import { ada, ben } from '../field-note/authors.mjs';

export const readers = {
  Ada: { author: ada, topic: 'Engineering' },
  Ben: { author: ben, topic: 'Design' },
  Liv: { author: 'https://liv.example/profile#me', topic: 'Team' }
};

const dc = 'http://purl.org/dc/terms/';
const cn = 'urn:muze:cobalt:trial:';
const fields = {
  title: dc + 'title', summary: dc + 'abstract',
  topic: dc + 'subject', example: cn + 'example'
};
const date = value => literal(value, { type: 'http://www.w3.org/2001/XMLSchema#date' });

function graphOf(text) {
  return oldm({
    prefixes: { cn }, parser: turtleParser, writer: turtleWriter
  }).parse(text, 'urn:muze:cobalt:file', 'text/turtle');
}

function get(node, property) {
  return node[node.graph.propertyName(property)];
}

function name(author) {
  return Object.keys(readers).find(key => readers[key].author === author) ?? author;
}

// The dashboard is disposable. Each article, its metadata at each step
// and the reviews of that exact step travel in one portable notebook.
export function readArticle(text) {
  const notebook = openNotebook(text);
  const graph = graphOf(text);
  const added = String(get(graph.get(notebook.id), dc + 'created'));
  const history = [];
  for (let step = notebook.current; step; step = notebook.revisions.get(step.parent)) {
    const node = graph.get(step.id);
    const reviews = many(get(node, cn + 'review')).map(review => ({
      by: name(get(review, dc + 'creator').id),
      day: String(get(review, dc + 'date'))
    })).sort((a, b) => b.day.localeCompare(a.day));
    const data = {};
    for (const [key, property] of Object.entries(fields)) {
      data[key] = String(get(node, property) ?? '');
    }
    const body = data.title ? step.markdown.slice(data.title.length + 4) : step.markdown;
    history.push({
      ...data, body, reviews, author: name(step.author), revision: step.id,
      edited: String(get(node, dc + 'modified'))
    });
  }
  return { id: notebook.id, text, added, history, ...history[0] };
}

function addReview(graph, revision, author, day) {
  const review = 'urn:uuid:' + crypto.randomUUID();
  graph.add(revision, cn + 'review', review);
  graph.set(review, dc + 'creator', author);
  graph.set(review, dc + 'date', date(day));
}

export async function saveArticle(previous, draft, reader, day, confirm = false) {
  const { author } = readers[reader];
  if (!draft.body.trim()) {
    throw new Error('library: An article needs some text.');
  }
  const changed = !previous || ['body', ...Object.keys(fields)].some(key =>
    (draft[key] || '') !== previous[key]);
  const markdown = draft.title ? '# ' + draft.title + '\n\n' + draft.body : draft.body;
  let text = previous?.text;
  if (!previous) {
    text = await createNotebook({ markdown, author });
  }
  else if (changed) {
    text = await revise(text, author, { markdown });
  }
  const graph = graphOf(text);
  const { id, current } = openNotebook(text);
  if (!previous) {
    graph.set(id, dc + 'created', date(day));
  }
  if (changed) {
    graph.set(current.id, dc + 'modified', date(day));
    for (const [key, property] of Object.entries(fields)) {
      if (draft[key]) {
        graph.set(current.id, property, literal(draft[key]));
      }
    }
  }
  if (confirm) {
    addReview(graph, current.id, author, day);
  }
  return readArticle(await graph.write());
}
