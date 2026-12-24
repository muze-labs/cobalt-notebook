import { mountTextEditor } from '../blocks/text-editor.mjs';
import { render } from '@muze-labs/cobalt-rich-text-note';
import { columnHeading } from './data.mjs';
import { navigation } from './navigation.mjs';
import { showChoices } from './choices.mjs';
import { grid } from './view.mjs';

export { navigation };

export function editTableText(field, fragment, reader) {
  if (field.closest('th, td')) {
    field.setAttribute('readonly', '');
    field.setAttribute('aria-readonly', 'true');
  }
  const editor = mountTextEditor(field, structuredClone(fragment));
  if (reader) {
    field.contentEditable = 'false';
    field.setAttribute('aria-readonly', 'true');
  }
  return editor;
}

export function project(value, mode, id, reader, items = []) {
  const { name, columns, rows, caption } = value;
  const view = grid(name, columns, rows, true);
  if (reader) {
    view.captionField.reading = render(caption);
    // The first cell in each row is the row selector.
    for (const [j, column] of columns.entries()) {
      view.gridColumns[j + 1].heading.reading = render(columnHeading(column));
      if (column.type === 'text') {
        for (const [i, row] of rows.entries()) {
          view.gridRows[i].cells[j + 1].rich.reading = render({
            text: row.cells[j] ?? '', annotations: row.marks?.[column.id] ?? []
          });
        }
      }
    }
  }
  else {
    showChoices(view, value, items);
  }
  return view;
}

export function mount(row, item, state, binding) {
  const element = row.querySelector('.solid-cobalt-grid');
  const cells = new Map();
  // The caption is in the static template. Reverse navigation can
  // reach it before the nested lists have finished binding.
  const caption = element.querySelector('.solid-cobalt-table-caption');
  if (!state.reader && !element.hasAttribute('data-table-id')) {
    cells.set(caption, editTableText(caption, item.value.caption, state.reader));
  }
  let destroyed = false;
  binding.whenIdle().then(() => {
    if (destroyed) {
      return;
    }
    if (state.reader) {
      for (const input of element.querySelectorAll('input')) {
        input.disabled = true;
      }
      return;
    }
    for (const field of element.querySelectorAll('[data-part=column]')) {
      const column = item.value.columns[field.dataset.column];
      cells.set(field, editTableText(field, columnHeading(column), state.reader));
    }
    for (const field of element.querySelectorAll('.solid-cobalt-cell[data-part]')) {
      const row = item.value.rows[field.dataset.row];
      const index = Number(field.dataset.column);
      const id = item.value.columns[index].id;
      const annotations = structuredClone(row.marks?.[id] ?? []);
      const fragment = { text: row.cells[index], annotations };
      cells.set(field, editTableText(field, fragment, state.reader));
    }
  });
  return {
    // The rich text controller treats this as one atomic block.
    element, readOnly: true,
    navigation: navigation(element, state, field => cells.get(field)),
    getType: () => 'table',
    syncFragment(part, i, j, fragment) {
      const field = part === 'table' ? caption : part === 'column'
        ? element.querySelectorAll('[data-part=column]')[j]
        : element.querySelector('tbody').rows[i].cells[j + 1]
          .querySelector('.solid-cobalt-cell');
      cells.get(field)?.setValue(structuredClone(fragment));
    },
    get cell() { return cells.get(this.lastField); },
    getSelection() { return this.cell?.getSelection() ?? null; },
    getCaretClientRect() {
      const anchor = this.cell?.element ?? element.querySelector('table');
      return anchor.getBoundingClientRect();
    },
    isComposing() { return this.cell?.isComposing() ?? false; },
    getCommandState(command, offset) {
      return this.cell?.getCommandState(command, offset);
    },
    applyCommand(command, range, value) {
      return this.cell.applyCommand(command, range, value);
    },
    async focus(start, end) {
      if (this.cell && start !== undefined) {
        if (this.lastField.closest('td, th')) {
          this.navigation.edit(this.lastField);
        }
        this.cell.focus(start, end);
        return;
      }
      const point = state.tableFocus;
      state.tableFocus = null;
      // The block mounts before its nested SimplyFlow cell lists.
      await binding.whenIdle();
      if (destroyed || !element.isConnected ||
          (state.active !== item.id && state.inspectedTable?.editor !== this)) {
        return;
      }
      if (element.contains(document.activeElement)) {
        return;
      }
      const here = point && point.id === (element.dataset.tableId ?? item.id);
      if (here && point.part === 'column') {
        const heading = cells.get(element.querySelectorAll('[data-part=column]')[point.column]);
        if (heading) {
          heading.focus(heading.getLength());
          return;
        }
      }
      if (here && point.part === 'table') {
        const caption = cells.get(element.querySelector('.solid-cobalt-table-caption'));
        caption.focus(caption.getLength());
        return;
      }
      const table = element.querySelector('table');
      const target = here &&
        table.tBodies[0].rows[point.row]?.cells[point.column + 1]?.querySelector('[data-part=cell]');
      const first = element.querySelector('[data-part=cell]') ??
        element.querySelector('[data-part=column], .solid-cobalt-grid-trigger');
      const previous = this.lastField;
      const restore = previous?.isConnected && previous.checkVisibility() && previous;
      (target || restore || first)?.focus();
    },
    destroy() {
      destroyed = true;
      for (const editor of cells.values()) {
        editor.destroy();
      }
      cells.clear();
    }
  };
}
