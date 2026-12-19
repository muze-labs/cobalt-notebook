import { literal, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { readStyles, customStyle, styles } from './styles.mjs';

const cn = 'urn:muze:cobalt:trial:';
export const layoutFields = {
  title: { stylesheet: 'string', header: 'string', footer: 'string',
    numbered: 'boolean' },
  markdown: { pageBreak: 'boolean' },
  calculation: { pageBreak: 'boolean' },
  heading: { level: 'integer', paragraph: 'string', pageBreak: 'boolean' },
  prose: { paragraph: 'string', pageBreak: 'boolean' }
};

export function writeLayout(graph, node, item) {
  for (const [field, type] of Object.entries(layoutFields[item.kind] ?? {})) {
    if (item[field] !== undefined) {
      graph.set(node, cn + field, literal(String(item[field]), xsd + type));
    }
  }
}

export function readLayout(graph, node, item) {
  for (const [field, type] of Object.entries(layoutFields[item.kind] ?? {})) {
    const term = graph.one(node, cn + field, type);
    if (!term) {
      continue;
    }
    const value = term.value;
    if (field === 'stylesheet') {
      readStyles(value);
    }
    else if (field === 'paragraph' && !styles.includes(value) &&
        !customStyle(value)) {
      throw new Error('pages: Unknown paragraph style.');
    }
    else if (['header', 'footer'].includes(field) && value.length > 80) {
      throw new Error('pages: Page label exceeds 80 characters.');
    }
    if (field === 'level') {
      item.level = Number(value);
      continue;
    }
    item[field] = type === 'boolean' ? ['true', '1'].includes(value) : value;
  }
}
