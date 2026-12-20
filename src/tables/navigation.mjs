import { textView } from '../navigation/movement.mjs';

// Keep the native field and focus when switching between navigation and
// editing, as in the field-note study. The input event owns live history.
export function navigation(element, state, editorFor) {
  let editing;
  const table = element.querySelector('table');
  const caption = table.querySelector('[data-part=table]');
  const captionView = () => textView(caption, editorFor(caption));

  // Gutter controls and the row formula button are outside the data grid.
  function cells(row) {
    return [...row.querySelectorAll(
      '[data-part=column], [data-part=computed-label], [data-part=cell], td[data-step] button'
    )];
  }

  function enterRow(row, key, x) {
    const fields = cells(row);
    const target = key === 'ArrowRight' ? fields[0]
      : fields.find(field => field.closest('th,td').getBoundingClientRect().right > x);
    (target ?? fields.at(-1))?.focus();
  }

  function edit(field, replace = false) {
    if (field.type === 'checkbox' || field === editing) {
      return;
    }
    editing = field;
    state.timeline.finish();
    const cell = editorFor(field);
    if (cell) {
      field.removeAttribute('readonly');
      field.setAttribute('aria-readonly', 'false');
      if (replace) {
        cell.focus(0, cell.getLength());
      }
      return;
    }
    field.readOnly = false;
    if (replace) {
      field.select();
    }
  }

  function finish(field) {
    if (editing !== field) {
      return;
    }
    editing = null;
    // Input already recorded the edit. Only Undo should reverse it.
    state.timeline.finish();
    if (editorFor(field)) {
      field.setAttribute('readonly', '');
      field.setAttribute('aria-readonly', 'true');
      return;
    }
    field.readOnly = true;
    field.setSelectionRange(0, 0);
  }

  function horizontal(field, step) {
    const fields = [...table.querySelectorAll('[data-part=cell]')];
    return fields[fields.indexOf(field) + step];
  }

  function keydown(event) {
    const field = event.target;
    const key = event.key;
    if (key === 'Enter' && event.shiftKey && editorFor(field)) {
      edit(field);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'v') {
      edit(field, true);
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) {
      return;
    }
    if (key === 'Tab' && field.dataset.part === 'cell') {
      if (field.reportValidity?.() === false) {
        event.preventDefault();
        return;
      }
      const next = horizontal(field, event.shiftKey ? -1 : 1);
      if (next) {
        event.preventDefault();
        next.focus();
        edit(next, true);
      }
      return;
    }
    if (field === editing) {
      if (key === 'Escape' || key === 'Enter') {
        event.preventDefault();
        if (key === 'Escape' || field.reportValidity?.() !== false) {
          if (field.validity?.customError) {
            // Use the same last valid number as on blur.
            field.dispatchEvent(new Event('change', { bubbles: true }));
          }
          finish(field);
        }
      }
      return;
    }
    if (key === 'Enter' || key === 'F2') {
      event.preventDefault();
      if (field.type === 'checkbox') {
        field.click();
      }
      else {
        edit(field);
        const cell = editorFor(field);
        if (cell) {
          cell.focus(cell.getLength());
        }
        else {
          field.setSelectionRange(field.value.length, field.value.length);
        }
      }
    }
    else if (key.length === 1 || key === 'Backspace' || key === 'Delete') {
      edit(field, true);
    }
  }

  return {
    element, edit, finish, keydown,
    isEditing: field => field === editing,
    caretX() {
      if (document.activeElement === caption) {
        return captionView().caretX();
      }
      const rect = document.activeElement.getBoundingClientRect();
      return rect.left + rect.width / 2;
    },
    move(key, x) {
      const field = document.activeElement;
      if (field === editing) {
        return;
      }
      const rows = table.rows;
      if (field === caption) {
        const move = captionView().move(key, x);
        if (move === 'exit' && key === 'ArrowUp') {
          enterRow(rows[rows.length - 1], key, x);
          return 'moved';
        }
        return move;
      }
      const row = field.closest('tr');
      if (!row) {
        return 'exit';
      }
      const backwards = key === 'ArrowUp' || key === 'ArrowLeft';
      const step = backwards ? -1 : 1;
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const fields = cells(row);
        const column = field.matches('th button') ? 0 : fields.indexOf(field);
        const adjacent = fields[column + step];
        if (adjacent) {
          adjacent.focus();
          return 'moved';
        }
      }
      const next = rows[row.rowIndex + step];
      if (next) {
        enterRow(next, key, x);
        return 'moved';
      }
      if (key === 'ArrowDown' && !caption.hidden) {
        captionView().enter(key, x);
        return 'moved';
      }
      return 'exit';
    },
    enter(key, x) {
      if (key === 'ArrowUp' && !caption.hidden) {
        captionView().enter(key, x);
        return;
      }
      const rows = table.rows;
      // Automatic column names only appear once the table is active.
      const first = table.tHead.getClientRects().length ? 0 : 1;
      enterRow(rows[key === 'ArrowLeft' ? rows.length - 1 : first], key, x);
    }
  };
}
