import { isPassage } from '../blocks/sections.mjs';

const side = 8;
const size = index => ({
  width: index % side + 1, height: Math.floor(index / side) + 1
});

function label(index) {
  const { width, height } = size(index);
  return width + (width === 1 ? ' column × ' : ' columns × ') +
    height + (height === 1 ? ' row' : ' rows');
}

function highlight(app, index) {
  if (app.runtime.tableSize === index) {
    return;
  }
  app.runtime.tableSize = index;
  app.data.solidCobaltSizeLabel = label(index);
  const { width, height } = size(index);
  for (const [i, entry] of app.data.solidCobaltSizes.entries()) {
    const cell = size(i);
    entry.square['data-lit'] = cell.width <= width && cell.height <= height ? '' : null;
    entry.square.tabindex = i === index ? '0' : '-1';
  }
}

export async function openPicker() {
  const state = this.runtime;
  const item = state.items.find(row => row.id === state.active);
  state.tablePoint = null;
  if (isPassage(item?.kind)) {
    const field = this.api.insertionPoint(state, state.range);
    if (!field) {
      state.host.notify('Place the cursor in text, outside a named number.');
      return;
    }
    state.tablePoint = field;
  }
  const picker = this.container.querySelector('#solid-cobalt-size');
  if (!this.data.solidCobaltSizes.length) {
    this.data.solidCobaltSizes = Array.from({ length: side * side }, (_, i) =>
      ({ id: String(i), square: { 'aria-label': label(i) } }));
  }
  this.runtime.tableDrag = null;
  highlight(this, side + 1);
  await this.binding.whenIdle();
  picker.showPopover();
  picker.querySelector('[tabindex="0"]').focus();
}

export function chooseSize(button, id) {
  const picker = button.closest('[popover]');
  if (!picker.matches(':popover-open')) {
    return;
  }
  picker.hidePopover();
  const field = this.runtime.tablePoint;
  this.runtime.tablePoint = null;
  return this.actions.solidCobaltInsert('table', '', false, { field, ...size(Number(id)) });
}

export function pickerEvent(app, event, grid) {
  const buttons = [...grid.querySelectorAll('button')];
  const index = buttons.indexOf(event.target);
  if (event.type === 'keydown') {
    const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: side, ArrowUp: -side };
    if (!Object.hasOwn(steps, event.key)) {
      return;
    }
    event.preventDefault();
    const next = index + steps[event.key];
    if (buttons[next] && (Math.abs(steps[event.key]) === side ||
        size(index).height === size(next).height)) {
      buttons[next].focus();
    }
    return;
  }
  if (event.type === 'focusin') {
    highlight(app, index);
    return;
  }
  if (!event.isPrimary) {
    return;
  }
  if (event.type === 'pointerdown' && event.button === 0) {
    app.runtime.tableDrag = event.pointerId;
    grid.setPointerCapture(event.pointerId);
  }
  if (event.type === 'pointercancel') {
    app.runtime.tableDrag = null;
    return;
  }
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const target = buttons.indexOf(hit);
  if (target >= 0) {
    highlight(app, target);
  }
  if (event.type === 'pointerup' && event.pointerId === app.runtime.tableDrag) {
    app.runtime.tableDrag = null;
    if (target >= 0) {
      app.commands.call('solidCobaltChooseSize', hit, String(target));
    }
  }
}
