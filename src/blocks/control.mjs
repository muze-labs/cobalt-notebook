import { literal, named, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { controlValue } from '../calculation/control.mjs';

const cn = 'urn:muze:cobalt:trial:';

export const control = {
  create: () => ({ text: '' }),
  load: async () => ({ project, mount }),
  write(graph, item, value) {
    graph.set(item, cn + 'question', literal(value.text));
    graph.set(item, cn + 'functionName', literal(value.fn));
    graph.set(item, cn + 'buttonLabel', literal(value.button));
    graph.set(item, cn + 'argumentType', literal(value.numeric ? 'number' : 'text'));
    graph.set(item, cn + 'initial', literal(value.initial, xsd + 'integer'));
    for (const [position, choice] of value.choices.entries()) {
      const node = named('urn:uuid:' + crypto.randomUUID());
      graph.add(item, cn + 'choice', node);
      graph.set(node, cn + 'position', literal(position, xsd + 'integer'));
      graph.set(node, cn + 'label', literal(choice.label));
      graph.set(node, cn + 'argument', literal(String(choice.argument)));
    }
  },
  read(graph, item) {
    const field = (node, key, type = 'string') =>
      graph.one(node, cn + key, type, true).value;
    const type = field(item, 'argumentType');
    const nodes = graph.values(item, cn + 'choice');
    const choices = [];
    for (const node of nodes) {
      const position = Number(field(node, 'position', 'integer'));
      const label = field(node, 'label');
      const argument = field(node, 'argument');
      if (!Number.isInteger(position) || position < 0 || position >= nodes.length ||
          choices[position] || !argument.trim() ||
          !['number', 'text'].includes(type)) {
        throw new Error('control: Invalid choice.');
      }
      choices[position] = { label, argument: type === 'number' ? Number(argument) : argument };
    }
    return controlValue({
      text: field(item, 'question'), fn: field(item, 'functionName'),
      button: field(item, 'buttonLabel'), numeric: type === 'number',
      initial: Number(field(item, 'initial', 'integer')), choices
    });
  }
};

function project(value, mode, id) {
  return {
    controls: [{
      id, question: value.text, runLabel: value.button,
      options: value.choices.map(({ label }) => ({ label })),
      answer: []
    }]
  };
}

function mount(row, item, state, binding) {
  const element = row.querySelector('.solid-cobalt-question select');
  // The block can mount before SimplyFlow finishes its option list.
  binding.whenIdle().then(() => {
    if (state.editors.get(item.id)?.element === element) {
      element.selectedIndex = item.value.initial;
    }
  });
  return {
    element, readOnly: true,
    getType: () => 'control',
    getSelection: () => null,
    isComposing: () => false,
    focus: () => element.focus(),
    getValue: () => item.value,
    destroy() {}
  };
}
