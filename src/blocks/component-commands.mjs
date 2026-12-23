// Look inside list templates as well as the visible markup. Only inspect
// checked HTML in an inert document. No events are wired to these names.
export function commandNames(text) {
  const names = new Set();
  if (!/data-simply-command/i.test(text)) {
    return [];
  }
  const body = document.implementation.createHTMLDocument().body;
  body.innerHTML = text;
  const roots = [body];
  for (const root of roots) {
    for (const node of root.querySelectorAll('template, [data-simply-command]')) {
      if (node.localName === 'template') {
        roots.push(node.content);
      }
      else {
        names.add(node.dataset.simplyCommand);
      }
    }
  }
  return [...names];
}

function resolve(app, name) {
  const state = app.runtime;
  const entries = app.api.definitions(state.items);
  const target = entries.find(entry => entry.value.name === name && entry.value.isCommand);
  if (target) {
    return { target, label: 'Command', disabled: state.reader ? '' : null };
  }
  if (!app.api.validName(name) || name in Object.prototype) {
    return { label: 'Invalid name', disabled: '' };
  }
  const { inputs, members, rules } = app.api.planFor(state.items);
  if ([...inputs, ...members, ...rules].some(row => row.name === name || row.alias === name)) {
    return { label: 'Name in use', disabled: '' };
  }
  return { label: 'Missing', disabled: state.reader ? '' : null };
}

export function commandLinks(app, names) {
  return names.map(name => {
    const { label, disabled } = resolve(app, name);
    return { name, label, attributes: { disabled: disabled ?? null } };
  });
}

export async function openCommand(app, name) {
  const state = app.runtime;
  const view = state.inspector;
  const item = state.items.find(entry => entry.id === view?.block);
  if (!view?.component || item?.kind !== 'design' || state.busy ||
      state.mounting || state.composing ||
      !state.design.valid.get(item.id)?.commands?.includes(name)) {
    return;
  }
  const { target, disabled } = resolve(app, name);
  if (disabled === '' || state.reader) {
    return;
  }
  const entry = target ?? app.api.block('calculation');
  app.actions.solidCobaltClearInspector();
  if (!target) {
    const items = state.items.slice();
    entry.value = {
      ...entry.value, name, isFunction: true, isCommand: true,
      text: 'function(element, value, event) {\n  \n}'
    };
    items[0] = { ...items[0], retained: [...(items[0].retained ?? []), entry] };
    app.actions.solidCobaltStructure(items, item.id);
    await app.binding.whenIdle();
    if (state.items[0] !== items[0] || state.inspector) {
      return;
    }
  }
  return app.actions.solidCobaltExplore(entry.id, null, { id: item.id });
}
