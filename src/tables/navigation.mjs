import { textView } from '../navigation/movement.mjs';

// Keep the native field and focus when switching between navigation and
// editing, as in the field-note study. The input event owns live history.
export function navigation(element, state, cellsByField) {
  let editing;
  const table = element.querySelector('table');
  const rows = table.tBodies[0].rows;
  const caption = table.querySelector('[data-part=table]');
  const captionView = () => textView(caption, cellsByField.get(caption));

  function enterRow(row, key, x) {
    const edge = cells(row);
    const target = key === 'ArrowRight' ? edge[0]
      : edge.find(field => field.getBoundingClientRect().right > x);
    (target ?? edge.at(-1))?.focus();
  }
  const cells = row => [...row.querySelectorAll('[data-part=cell]')];
  const all = () => [...table.querySelectorAll('[data-part=cell]')];

  function edit(field, replace = false) {
    if (field.type === 'checkbox' || field === editing) {
      return;
    }
    editing = field;
    state.timeline.finish();
    const cell = cellsByField.get(field);
    if (cell) {
      field.removeAttribute('readonly');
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
    if (cellsByField.has(field)) {
      field.setAttribute('readonly', '');
      return;
    }
    field.readOnly = true;
    field.setSelectionRange(0, 0);
  }

  function horizontal(field, step) {
    const fields = all();
    return fields[fields.indexOf(field) + step];
  }

  function keydown(event) {
    const field = event.target;
    const key = event.key;
    if (key === 'Enter' && event.shiftKey && cellsByField.has(field)) {
      edit(field);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'v') {
      edit(field, true);
    }
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) {
      return;
    }
    if (key === 'Tab') {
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
        const cell = cellsByField.get(field);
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
      if (field === caption) {
        const move = captionView().move(key, x);
        if (move === 'exit' && key === 'ArrowUp' && rows.length) {
          enterRow(rows[rows.length - 1], key, x);
          return 'moved';
        }
        return move;
      }
      const i = Number(field.dataset.row);
      const j = Number(field.dataset.column);
      if (key === 'ArrowDown' && i === rows.length - 1 && !caption.hidden) {
        captionView().enter(key, x);
        return 'moved';
      }
      const step = key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1;
      const vertical = key === 'ArrowUp' || key === 'ArrowDown';
      const next = vertical ? rows[i + step] && cells(rows[i + step])[j]
        : horizontal(field, step);
      if (!next) {
        return 'exit';
      }
      next.focus();
      return 'moved';
    },
    enter(key, x) {
      if (key === 'ArrowUp' || !rows.length) {
        captionView().enter(key, x);
        return;
      }
      enterRow(rows[key === 'ArrowLeft' ? rows.length - 1 : 0], key, x);
    }
  };
}
