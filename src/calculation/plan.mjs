import { definitions } from './catalogue.mjs';
import { numeric } from './values.mjs';

export const validName = name => /^[a-zA-Z_][a-zA-Z_0-9]{0,63}$/.test(name);

export function inputValue(input) {
  return input?.number ?? input?.boolean ?? input?.text;
}

export const inputKinds = ['number', 'text', 'boolean'];

export function planFor(items) {
  const inputs = [];
  const rules = [];
  const members = [];
  for (const { id, kind, value } of definitions(items)) {
    if (kind === 'import' || kind === 'reference') {
      members.push({ id, kind, ...value });
      continue;
    }
    if (kind === 'calculation') {
      // Keep the receipt key stable across the editor and an RDF reload.
      const { text, name, link, isFunction } = value;
      const rule = { id, text, name, link };
      if (isFunction) {
        rule.isFunction = true;
      }
      rules.push(rule);
      continue;
    }
    const { name, text } = value;
    if (kind === 'text' || kind === 'boolean') {
      const typed = kind === 'text' ? text : text === 'true';
      inputs.push({ name, type: kind, [kind]: typed, raw: text, identity: id });
      continue;
    }
    const number = numeric(text);
    const error = !text ? 'Enter a value for ' + name + '.'
      : !Number.isFinite(number) ? 'Check the number for ' + name + '.' : '';
    inputs.push({ name, number, error, raw: text, identity: id });
  }
  return { inputs, rules, members };
}

export function linkLabel(link) {
  if (!link) {
    return '';
  }
  const source = link.alias || link.target;
  const revision = link.at ? 'Revision ' + link.at : 'Live on this device';
  return 'read("' + link.name + '", "' + source + '") · ' + revision +
    ' · ' + link.target + (link.location ? ' · ' + link.location : '');
}

export function insertable(items) {
  return definitions(items).filter(({ kind, value }) =>
    inputKinds.includes(kind) || (kind === 'calculation' && !value.isFunction) ||
    (kind === 'import' && value.role !== 'function'));
}
