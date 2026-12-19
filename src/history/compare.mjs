import { referenceText } from '../calculation/values.mjs';
import { linkLabel } from '../calculation/plan.mjs';
import { generateRuns } from '@muze-labs/cobalt-rich-text-note';
import { sameValue } from './edits.mjs';
import { inlineChanges } from './inline-changes.mjs';

// Each version keeps its block order. The same words in two different
// paragraphs are not evidence that the paragraphs share an identity.
export function differences(items, fixed) {
  const prior = new Map(fixed.map(item => [item.id, item]));
  const changes = [];
  for (const item of items) {
    const before = prior.get(item.id);
    prior.delete(item.id);
    // Inspector-only definitions live with the title but are reviewed
    // in their own right. Only mark an actual title edit here.
    if (before && item.kind === before.kind &&
        (item.kind === 'title' ? sameValue(item.value, before.value)
          : sameValue(item, before))) {
      continue;
    }
    const ranges = inlineChanges(item.value, before?.value ?? '');
    const label = !before ? 'Added'
      : item.kind === 'calculation' ? 'Calculation changed'
      : before.level !== item.level ? (item.level ? 'Heading ' + item.level : 'Paragraph')
      : before.pageBreak !== item.pageBreak ? 'Page break changed'
      : before.paragraph !== item.paragraph ? 'Paragraph style · ' + (item.paragraph ?? 'body')
      : before.value.text === item.value.text ? 'Formatting changed' : 'Edited';
    changes.push({ id: item.id, label, before, item, ...ranges });
  }
  for (const before of prior.values()) {
    changes.push({ id: before.id, label: 'Removed', before, draft: [],
      reference: [[0, before.value.text.length]] });
  }
  return changes;
}

// No interactive annotations in the reference. Only known styles can
// change the presentation of the plain text bound by SimplyFlow.
export function reading(item, change, names = new Map()) {
  const { text, annotations } = item.value;
  const runs = annotations ? generateRuns(item.value)
    : [{ start: 0, end: text.length, state: {} }];
  const ranges = change?.reference ?? [];
  const pieces = [];
  if (item.kind === 'calculation') {
    const lines = [item.value.name, linkLabel(item.value.link)].filter(Boolean);
    pieces.push({ text: lines.join('\n') + '\n', style: { 'data-format': 'strong' } });
  }
  let index = 0;
  for (const run of runs) {
    const format = Object.keys(run.state).filter(key =>
      ['strong', 'em', 'u', 'a', 'link', 'underline'].includes(key)).join(' ');
    let start = run.start;
    while (start < run.end) {
      while (ranges[index]?.[1] <= start) {
        index++;
      }
      const range = ranges[index];
      const marked = range && range[0] <= start;
      const end = Math.min(run.end, range?.[marked ? 1 : 0] ?? run.end);
      pieces.push({
        text: referenceText(item.value, names, start, end),
        style: { 'data-format': format, 'data-change': marked ? 'removed' : null }
      });
      start = end;
    }
  }
  return {
    pieces, label: change?.label ?? '',
    block: { 'data-reference-id': item.id, 'data-type': item.kind,
      'data-difference': change ? '' : null }
  };
}
