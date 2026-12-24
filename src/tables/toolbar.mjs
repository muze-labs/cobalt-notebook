// The same block toolbar owns floating and docked controls. Only offer
// commands that work with the current table selection.
export const tableToolbar = {
  label: 'Table tools',
  state: 'solidCobaltTableToolState',
  tools: [
    { id: 'TextColumn', label: 'Text', icon: 'type',
      command: 'solidCobaltColumnType', value: 'text' },
    { id: 'NumberColumn', label: 'Number', icon: 'hash',
      command: 'solidCobaltColumnType', value: 'number' },
    { id: 'BooleanColumn', label: 'True/false', icon: 'check-square',
      command: 'solidCobaltColumnType', value: 'boolean' },
    { id: 'ChoiceColumn', label: 'Choices', icon: 'list',
      command: 'solidCobaltChoiceSource' },
    { id: 'AddRow', label: '+ Row', icon: 'plus', command: 'solidCobaltAddRow' },
    { id: 'AddColumn', label: '+ Column', icon: 'plus', command: 'solidCobaltAddColumn' },
    { id: 'Copy', label: 'Copy', icon: 'copy', command: 'solidCobaltCopyCells' },
    { id: 'Cut', label: 'Cut', icon: 'scissors', command: 'solidCobaltCutCells' },
    { id: 'Clear', label: 'Clear', icon: 'delete', command: 'solidCobaltClearCells' },
    { id: 'ShrinkRow', label: '− Row', icon: 'minus', command: 'solidCobaltShrinkRow' },
    { id: 'ShrinkColumn', label: '− Column', icon: 'minus', command: 'solidCobaltShrinkColumn' },
    { id: 'NameTable', label: 'Name table', icon: 'tag', command: 'solidCobaltNameTable' },
    { id: 'HideTable', label: 'Hide table', icon: 'eye-off', command: 'solidCobaltHideTable' }
  ]
};

export function tableToolState(tool, editor, range) {
  if (!tableToolbar.tools.some(entry => entry.id === tool.id)) {
    if (!editor.cell || !range || range.start === range.end) {
      return { disabled: '', 'aria-pressed': 'false' };
    }
    return this.api.richToolState.call(this, tool, editor.cell, range);
  }
  const view = this.data.solidCobaltBody.find(entry => entry.id === this.runtime.active);
  const item = this.runtime.items.find(block => block.id === view?.id);
  return dataToolState(tool, view, item?.value.columns);
}

export const inspectorTools = [
  { id: 'Select', label: 'Select', command: 'solidCobaltSelectCells' },
  ...tableToolbar.tools.filter(tool => tool.id !== 'HideTable')
];

export function updateInspectorTools(view) {
  if (!view.gridState['data-table-id']) {
    return;
  }
  const columns = view.gridColumns.slice(1);
  for (const tool of view.tableTools) {
    tool.attributes = dataToolState(tool, view, columns);
    if (tool.id === 'ChoiceColumn') {
      tool.label = columns[view.targetColumns[0]]?.choiceLabel ?? 'Choices';
    }
  }
}

function dataToolState(tool, view, columns) {
  if (tool.id === 'Select') {
    return view.selectMode;
  }
  if (!view?.gridRows) {
    return { disabled: '', hidden: '' };
  }
  if (tool.id === 'ChoiceColumn') {
    const column = columns[view.targetColumns[0]];
    const label = view.gridColumns[view.targetColumns[0] + 1]?.choiceLabel;
    return {
      disabled: !view.selecting && column?.type === 'text' ? null : '',
      'aria-pressed': String(Boolean(column?.choicesFrom)),
      title: label ? 'Choices from ' + label : 'Choose a source column'
    };
  }
  if (tool.command === 'solidCobaltColumnType') {
    const column = columns[view.targetColumns[0]];
    const enabled = column && !view.selecting;
    return {
      disabled: enabled ? null : '',
      'aria-pressed': String(column?.type === tool.value && !column?.choicesFrom),
      title: enabled ? column.key + ' · ' + tool.label : 'Choose a column first'
    };
  }
  if (['Copy', 'Cut', 'Clear'].includes(tool.id)) {
    return view.selectionActions;
  }
  if (tool.id === 'ShrinkRow' || tool.id === 'ShrinkColumn') {
    const target = tool.id === 'ShrinkRow' ? view.shrinkRow : view.shrinkColumn;
    return { ...target, hidden: view.selecting && target.disabled === '' ? '' : null };
  }
  return {
    disabled: tool.id === 'AddRow' ? view.addRow.disabled : null,
    hidden: view.selecting ? '' : null
  };
}
