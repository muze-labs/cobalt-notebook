const fields = ['species', 'count', 'place'];

export function initialObservations() {
  return [
    { species: 'Grey heron', count: '2', place: 'Reed bed' },
    { species: 'Mallard', count: '17', place: 'Shallows near the old landing' },
    { species: 'Great crested grebe', count: '5', place: '' }
  ];
}

export function validObservations(rows) {
  return Array.isArray(rows) && rows.length === 3 &&
    rows.every(row => fields.every(name => typeof row[name] === 'string'));
}

// Only this view knows how cell identities map to the fixed sample rows.
export function observationParts(rows) {
  const parts = {};
  rows.forEach((row, index) => {
    fields.forEach((field, column) => {
      const address = String.fromCharCode(65 + column) + (index + 1);
      parts[address] = { row: index, field, value: row[field] };
    });
  });
  return parts;
}

// Cells own their two modes. A readonly textarea is a navigation stop.
// The same control becomes a native text editor without losing focus.
export function tableView(element, data, bindings, describe, changes) {
  const rows = Array.from(element.tBodies[0].rows, row =>
    Array.from(row.querySelectorAll('textarea')));
  const cells = rows.flat();
  const columns = Array.from(element.tHead.rows[0].cells, th => th.textContent);
  const parts = observationParts(data);
  const addresses = Object.keys(parts);
  let original;
  let active = cells[0];

  function location(cell) {
    return {
      row: cell.closest('tr').sectionRowIndex,
      column: cell.closest('td').cellIndex
    };
  }
  function report(cell) {
    const address = addresses[cells.indexOf(cell)];
    if (cell.readOnly) {
      describe('Cell ' + address, 'Arrows move · Enter edits · Tab leaves', 'Selected');
    }
    else {
      describe('Editing ' + address, 'Enter keeps · Escape cancels', 'Editing');
    }
  }
  function edit(cell, select = false) {
    if (cell.readOnly) {
      changes.finish();
      original = cell.value;
      cell.readOnly = false;
      if (select) {
        cell.select();
      }
      report(cell);
    }
  }
  function finish(cell, cancel = false) {
    if (cancel) {
      cell.setRangeText(original, 0, cell.value.length, 'end');
      cell.dispatchEvent(new Event('input', { bubbles: true }));
    }
    changes.finish();
    cell.readOnly = true;
    cell.setSelectionRange(0, 0);
    if (document.activeElement === cell) {
      report(cell);
    }
  }

  for (const cell of cells) {
    const { row, column } = location(cell);
    cell.setAttribute('aria-label', columns[column] + ', row ' + (row + 1));
    cell.setAttribute('aria-describedby', 'cn-instructions');
    cell.addEventListener('focus', () => {
      active.tabIndex = -1;
      active = cell;
      changes.select(addresses[cells.indexOf(cell)]);
      active.tabIndex = 0;
      report(cell);
    });
    cell.addEventListener('blur', () => {
      if (!cell.readOnly) {
        changes.select(addresses[cells.indexOf(cell)], cell.selectionStart, cell.selectionEnd);
      }
      finish(cell);
    });
    // A neighbouring wrapped value can make the row taller than the field.
    cell.closest('td').addEventListener('click', () => {
      edit(cell);
      cell.focus();
    });
    cell.addEventListener('input', () => {
      // Update the projection and history together. A delayed second
      // DOM read can otherwise write an old value back after Undo.
      const field = fields[column];
      bindings[row][field] = cell.value;
      data[row][field] = cell.value;
      changes.record(addresses[cells.indexOf(cell)], cell.value, true);
    });
    cell.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229 ||
          event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }
      if (!cell.readOnly) {
        if (event.key === 'Escape' || (event.key === 'Enter' && !event.shiftKey)) {
          event.preventDefault();
          finish(cell, event.key === 'Escape');
        }
        return;
      }
      if (event.key === 'Enter' || event.key === 'F2') {
        event.preventDefault();
        edit(cell);
        cell.setSelectionRange(cell.value.length, cell.value.length);
      }
      else if (event.key.length === 1 || event.key === 'Backspace' ||
               event.key === 'Delete') {
        edit(cell, true);
      }
    });
  }
  active.tabIndex = 0;

  return {
    element,
    apply(values, focusPart) {
      for (const address of addresses) {
        const { row, field } = parts[address];
        const cell = cells[addresses.indexOf(address)];
        if (!cell.readOnly) {
          finish(cell);
        }
        data[row][field] = values[address];
        bindings[row][field] = values[address];
        if (address === focusPart) {
          cell.focus();
        }
      }
    },
    caretX() {
      const rect = active.getBoundingClientRect();
      return rect.left + rect.width / 2;
    },
    move(key) {
      if (!active.readOnly) {
        return;
      }
      const { row, column } = location(active);
      let destination;
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        destination = rows[row + (key === 'ArrowUp' ? -1 : 1)]?.[column];
      }
      else {
        const delta = key === 'ArrowLeft' ? -1 : 1;
        destination = cells[cells.indexOf(active) + delta];
      }
      if (!destination) {
        return 'exit';
      }
      destination.focus();
      return 'moved';
    },
    enter(key, x) {
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const cell = key === 'ArrowLeft' ? cells.at(-1) : cells[0];
        cell.focus();
        return;
      }
      const edge = key === 'ArrowUp' ? rows.at(-1) : rows[0];
      const cell = edge.find(item => x < item.getBoundingClientRect().right);
      (cell || edge.at(-1)).focus();
    }
  };
}
