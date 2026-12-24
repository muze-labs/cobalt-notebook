import { isPassage } from './sections.mjs';

// Register the codec and editor in block-types, then add a kind here.
// Use a command for entries that need a picker or another preparatory step.
// Only the installed app supplies commands and predicates.
export const insertMenu = [
  { kind: 'prose', label: 'Text', icon: 'align-left' },
  { kind: 'heading', label: 'Heading', icon: 'type' },
  { kind: 'markdown', label: 'Markdown', icon: 'code' },
  { command: 'solidCobaltTable', label: 'Table', icon: 'grid' },
  { command: 'solidCobaltAddButton', label: 'Button or form', icon: 'play' },
  { command: 'solidCobaltCalculation', label: 'Calculation', icon: 'hash' },
  { command: 'solidCobaltFunction', label: 'Function', icon: 'code' },
  { command: 'solidCobaltInsertValue', label: 'Insert value', icon: 'plus-square',
    when: ({ block }) => isPassage(block?.kind) },
  { command: 'solidCobaltAddExplanation', label: 'Add explanation', icon: 'message-square',
    when: ({ explain }) => explain },
  { kind: 'design', label: 'Component', icon: 'layout',
    when: ({ component }) => component !== false },
  { command: 'solidCobaltBlock', label: 'Block settings', icon: 'settings',
    when: ({ editable }) => editable }
];

export function choices(entries, context) {
  const available = entries.filter(entry => !entry.when || entry.when(context));
  return available.map(({ command, kind, label, icon }, index) => ({
    id: command ?? kind, label,
    icon: { href: '../assets/feather-icons.svg#' + icon },
    focus: { autofocus: index === 0 ? '' : null }
  }));
}
