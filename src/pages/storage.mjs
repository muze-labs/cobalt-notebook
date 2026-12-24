import { readText, writeText } from '../tables/storage.mjs';
import { validId } from '../notebook/identity.mjs';
import { named, literal, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { readStyles, customStyle, styles } from './styles.mjs';

const cn = 'urn:muze:cobalt:trial:';
export const layoutFields = {
  title: {
    componentDefinition: 'iri',
    componentEnabled: 'boolean', renameCaption: 'string', captionRevision: 'iri',
    componentTarget: 'iri', componentRevision: 'iri',
    invoiceStart: 'iri', signatureBlock: 'iri',
    signatureHTML: 'string', signatureCSS: 'string',
    explanationStyle: 'string', tableLabel: 'string', stylesheet: 'string', header: 'string', footer: 'string',
    headerFields: 'boolean', footerFields: 'boolean',
    numbered: 'boolean', templateTarget: 'iri', templateRevision: 'iri' },
  design: { presentation: 'boolean' },
  markdown: { pageBreak: 'boolean' },
  calculation: { pageBreak: 'boolean' },
  heading: { explanationTarget: 'iri', noExplanation: 'boolean',
    readerInput: 'iri', readerInputs: 'boolean', level: 'integer', paragraph: 'string', pageBreak: 'boolean' },
  prose: { explanationTarget: 'iri', noExplanation: 'boolean',
    readerInput: 'iri', readerInputs: 'boolean', paragraph: 'string', pageBreak: 'boolean' }
};

const cellSides = ['header', 'footer'];

function checkCell(cell) {
  if (!['left', 'center', 'right'].includes(cell.align) ||
      !Number.isSafeInteger(cell.weight) || cell.weight < 1 ||
      cell.weight > 100) {
    throw new Error('pages: Invalid running text cell.');
  }
}

function writeCells(graph, node, item) {
  for (const side of cellSides) {
    const cells = item[side + 'Cells'] ?? [];
    for (const [position, cell] of cells.entries()) {
      checkCell(cell);
      const part = named('urn:uuid:' + crypto.randomUUID());
      graph.add(node, cn + side + 'Cell', part);
      graph.set(part, cn + 'position', literal(position, xsd + 'integer'));
      graph.set(part, cn + 'weight', literal(cell.weight, xsd + 'integer'));
      graph.set(part, cn + 'alignment', literal(cell.align));
      writeText(graph, part, cn + 'content', {
        text: cell.text, annotations: cell.annotations ?? []
      });
      if (cell.fields) {
        graph.set(part, cn + 'pageFields', literal('true', xsd + 'boolean'));
      }
    }
  }
}

function readCells(graph, node, item) {
  for (const side of cellSides) {
    const parts = graph.values(node, cn + side + 'Cell');
    if (!parts.length) {
      continue;
    }
    const cells = new Array(parts.length);
    for (const part of parts) {
      const index = Number(graph.one(part, cn + 'position', 'integer', true).value);
      if (part.termType !== 'NamedNode' || !Number.isSafeInteger(index) ||
          index < 0 || index >= parts.length || cells[index]) {
        throw new Error('pages: Invalid running text order.');
      }
      const fields = graph.one(part, cn + 'pageFields', 'boolean');
      const content = graph.one(part, cn + 'content', 'iri');
      const legacy = graph.one(part, cn + 'text', 'string');
      if (Boolean(content) === Boolean(legacy)) {
        throw new Error('pages: Expected one running text source.');
      }
      const fragment = content ? readText(graph, content) : null;
      const cell = {
        align: graph.one(part, cn + 'alignment', 'string', true).value,
        weight: Number(graph.one(part, cn + 'weight', 'integer', true).value),
        text: fragment ? fragment.text : legacy.value,
        fields: ['1', 'true'].includes(fields?.value)
      };
      if (fragment?.annotations.length) {
        cell.annotations = fragment.annotations;
      }
      checkCell(cell);
      cells[index] = cell;
    }
    item[side + 'Cells'] = cells;
  }
}

export function writeLayout(graph, node, item) {
  if (item.kind === 'title') {
    writeCells(graph, node, item);
    for (const { name, text } of item.sourceFiles ?? []) {
      const file = named('urn:uuid:' + crypto.randomUUID());
      graph.add(node, cn + 'sourceFile', file);
      graph.set(file, cn + 'filename', literal(name));
      graph.set(file, cn + 'sourceText', literal(text));
    }
    for (const name of item.localFormats ?? []) {
      graph.add(node, cn + 'localFormat', literal(name, xsd + 'string'));
    }
    for (const sheet of item.formats ?? []) {
      graph.add(node, cn + 'pageDesign', literal(sheet, xsd + 'string'));
    }
  }
  for (const [field, type] of Object.entries(layoutFields[item.kind] ?? {})) {
    if (item[field] !== undefined) {
      const term = type === 'iri' ? named(item[field])
        : literal(String(item[field]), xsd + type);
      graph.set(node, cn + field, term);
    }
  }
}

export function readLayout(graph, node, item) {
  if (item.kind === 'title') {
    readCells(graph, node, item);
    const files = graph.values(node, cn + 'sourceFile');
    if (files.length) {
      const seen = new Set();
      item.sourceFiles = files.map(file => {
        const name = graph.one(file, cn + 'filename', 'string', true).value;
        const text = graph.one(file, cn + 'sourceText', 'string', true).value;
        if (!name || seen.has(name)) {
          throw new Error('pages: Expected unique source names.');
        }
        seen.add(name);
        return { name, text };
      }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
    }
    const local = graph.values(node, cn + 'localFormat');
    if (local.length) {
      item.localFormats = local.map(term => {
        if (term.termType !== 'Literal' || term.datatype?.id !== xsd + 'string') {
          throw new Error('pages: Expected a local format name.');
        }
        return term.value;
      }).sort();
    }
    const designs = graph.values(node, cn + 'pageDesign');
    if (designs.length) {
      item.formats = designs.map(term => {
        if (term.termType !== 'Literal' || term.datatype?.id !== xsd + 'string') {
          throw new Error('pages: Expected a page design stylesheet.');
        }
        return term.value;
      }).sort();
    }
  }
  for (const [field, type] of Object.entries(layoutFields[item.kind] ?? {})) {
    const term = graph.one(node, cn + field, type);
    if (!term) {
      continue;
    }
    if (type === 'iri') {
      if (!term.id.startsWith('urn:uuid:') || !validId(term.id.slice(9))) {
        throw new Error('pages: Expected a UUID reference.');
      }
      item[field] = term.id;
      continue;
    }
    const value = term.value;
    if (field === 'explanationStyle' && (!customStyle(value) || !value.startsWith('p-'))) {
      throw new Error('pages: Expected a named paragraph style for explanations.');
    }
    if (field === 'tableLabel' && !/^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(value)) {
      throw new Error('pages: Invalid table label function.');
    }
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
  if (item.templateTarget || item.templateRevision) {
    if (!item.templateTarget || !item.templateRevision ||
        !item.formats?.includes(item.stylesheet)) {
      throw new Error('pages: Incomplete template or missing selected design.');
    }
  }
}
