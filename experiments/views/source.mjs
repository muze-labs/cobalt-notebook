import oldm, { many } from '@muze-nl/oldm-core';
import { turtleParser } from '@muze-labs/oldm-turtle';
import { openNotebook } from '../../src/notebook/document.mjs';

// Read only the pinned sales table in this reviewed fixture. Never run
// expressions or install handlers from the imported graph.
export function salesFrom(text, pin) {
  const cn = 'urn:muze:cobalt:trial:';
  const graph = oldm({ prefixes: { cn }, parser: turtleParser })
    .parse(text, 'urn:muze:cobalt:file', 'text/turtle');
  const get = (node, key) => node[graph.propertyName(key)];
  const book = openNotebook(text, { reader: () => id => {
    return many(get(graph.get(id), cn + 'block'));
  } });
  if (book.id !== pin.target) {
    throw new Error('views: Different weekend notebook.');
  }
  const revision = book.revisions.get(pin.at);
  const sales = revision?.blocks.find(item => String(get(item, cn + 'name')) === 'sales');
  if (!sales) {
    throw new Error('views: Missing sales table.');
  }
  const columns = many(get(sales, cn + 'column'));
  const rdfValue = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#value';
  return many(get(sales, cn + 'row')).map(row => {
    const data = {};
    for (const column of columns) {
      const field = String(get(column, cn + 'key'));
      const value = get(row, get(column, cn + 'identity').id);
      data[field] = field === 'day' ? String(get(value, rdfValue)) : Number(value);
    }
    return data;
  });
}

export function stylesheet(markdown) {
  return [...markdown.matchAll(/^```css\n([\s\S]*?)\n```$/gm)]
    .map(match => match[1]).join('\n');
}
