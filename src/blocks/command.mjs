import { literal, named, rdf, xsd } from '@muze-labs/solid-app-data/state-rdf.mjs';
import { validId } from '../notebook/identity.mjs';
import { validName } from '../calculation/plan.mjs';
import { numeric } from '../calculation/values.mjs';

const cn = 'urn:muze:cobalt:trial:';

function identity(id) {
  if (!id?.startsWith('urn:uuid:') || !validId(id.slice(9))) {
    throw new Error('command: Invalid identity.');
  }
  return id;
}

export function writeActions(graph, item, actions) {
  for (const [position, action] of actions.entries()) {
    const node = named('urn:uuid:' + crypto.randomUUID());
    graph.add(item, cn + 'action', node);
    graph.set(node, cn + 'position', literal(position, xsd + 'integer'));
    graph.set(node, cn + 'identity', named(identity(action.id)));
    graph.set(node, cn + 'name', literal(action.name));
    graph.set(node, cn + 'slot', literal(action.slot));
    graph.set(node, rdf + 'value', literal(action.text));
  }
}

export function readActions(graph, item) {
  const nodes = graph.values(item, cn + 'action');
  const actions = [];
  const names = new Set();
  const ids = new Set();
  for (const node of nodes) {
    const position = Number(graph.one(node, cn + 'position', 'integer', true).value);
    const id = identity(graph.one(node, cn + 'identity', 'iri', true).id);
    const name = graph.one(node, cn + 'name', 'string', true).value;
    const slot = graph.one(node, cn + 'slot', 'string', true).value;
    const text = graph.one(node, rdf + 'value', 'string', true).value;
    if (!Number.isInteger(position) || position < 0 || position >= nodes.length ||
        actions[position] || ids.has(id) || names.has(name) || !validName(name) ||
        !validName(slot) || !text.trim() || text.length > 16000) {
      throw new Error('command: Invalid action definition.');
    }
    names.add(name);
    ids.add(id);
    actions[position] = { id, name, slot, text };
  }
  return actions;
}

const references = ['actionId', 'destination', 'provider', 'revision', 'argumentId'];

export const command = {
  create: () => ({ text: '' }),
  load: async () => ({ project, mount }),
  write(graph, item, value) {
    for (const key of references) {
      if (value[key]) {
        graph.set(item, cn + key, named(identity(value[key])));
      }
    }
    graph.set(item, cn + 'buttonLabel', literal(value.text));
    graph.set(item, cn + 'fieldLabel', literal(value.prompt));
    graph.set(item, cn + 'initialAmount', literal(value.initial));
  },
  read(graph, item) {
    const value = {
      text: graph.one(item, cn + 'buttonLabel', 'string', true).value,
      prompt: graph.one(item, cn + 'fieldLabel', 'string', true).value,
      initial: graph.one(item, cn + 'initialAmount', 'string', true).value
    };
    for (const key of references) {
      const term = graph.one(item, cn + key, 'iri');
      if (term) {
        value[key] = identity(term.id);
      }
    }
    if (!value.actionId || !value.destination || !value.text.trim() ||
        Boolean(value.provider) !== Boolean(value.revision) ||
        (value.prompt && value.argumentId) || !Number.isFinite(numeric(value.initial))) {
      throw new Error('command: Invalid button or form.');
    }
    return value;
  }
};

function project(value, mode, id) {
  return {
    buttons: [{
      id, label: value.text, prompt: value.prompt,
      field: { hidden: value.prompt ? null : '' },
      initial: { value: value.initial }, message: ''
    }]
  };
}

function mount(row) {
  const form = row.querySelector('.solid-cobalt-action-form');
  form.reset();
  const element = form.elements.amount.closest('label').hidden
    ? form.querySelector('button') : form.elements.amount;
  return {
    element, readOnly: true, getType: () => 'command',
    getSelection: () => null, isComposing: () => false,
    focus: () => element.focus(), destroy() {}
  };
}
