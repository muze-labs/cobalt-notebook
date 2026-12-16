import { definitions } from './catalogue.mjs';
import { numeric } from './values.mjs';

export const validName = name => /^[a-zA-Z_][a-zA-Z_0-9]{0,63}$/.test(name);

export function planFor(items) {
  const inputs = [];
  const rules = [];
  for (const { id, kind, value } of definitions(items)) {
    if (kind === 'calculation') {
      rules.push({ id, ...value });
      continue;
    }
    const { name, text } = value;
    const number = numeric(text);
    const error = !text ? 'Enter a value for ' + name + '.'
      : !Number.isFinite(number) ? 'Check the number for ' + name + '.' : '';
    inputs.push({ name, number, error, raw: text, identity: id });
  }
  return { inputs, rules };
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
