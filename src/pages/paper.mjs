import { loadFaces } from './fonts.mjs';
import { sameValue } from '../history/edits.mjs';
import { placementPlan } from './placement.mjs';
import { resultBinding } from '../calculation/values.mjs';
import { runningContent } from './running-text.mjs';
import { marginCells, pageField } from './counters.mjs';
import { positionMargin } from './margins.mjs';
import { isPassage } from '../blocks/sections.mjs';
import {
  styleName, readStyles, editorDeclarations, paperSize, printRule
} from './styles.mjs';

const pixelsPerMm = 96 / 25.4;

function paperStyle(paper, writing, state, sheets) {
  // Start at the fitted width, even on the first frame after a change.
  // The reader can also choose full size without changing the saved page.
  const fit = state.fitPaper ?? true;
  const fullWidth = paper.width * pixelsPerMm;
  const zoom = fit && writing?.clientWidth
    ? Math.min(1, writing.clientWidth / fullWidth) : 1;
  // Keep the entire scroll range while SimplyFlow replaces the old
  // sheets. The body alone may occupy only a few lines of the last one.
  const height = sheets.at(-1)?.bottom;
  return '--solid-paper-width:' + paper.width + 'mm;--solid-paper-margin:' +
    paper.margin + 'mm;--solid-paper-zoom:' + zoom +
    (height ? ';min-height:' + height + 'px' : '');
}

function showPageValues(app, numbers, total) {
  const values = {};
  for (const [index, item] of app.runtime.items.entries()) {
    if (!isPassage(item.kind)) {
      continue;
    }
    for (const { tag } of item.value.annotations) {
      const result = resultBinding(tag);
      const field = pageField(result?.id);
      if (field) {
        const number = result.id === 'pageNr' ? numbers[index - 1] : total;
        const text = String(number ?? '—');
        const label = field.name + ' · ' + (number ?? 'No paged view');
        values['r' + result.instance] = {
          'data-result': text, title: label, 'aria-label': label, role: 'img'
        };
      }
    }
  }
  if (!app.api.sameValue(app.data.solidCobaltPageValues, values)) {
    app.data.solidCobaltPageValues = values;
  }
}

// The editor remains one ordered list. Paper is a background, so a change
// in pagination never moves an editor node or resets the user's selection.
export function present(app) {
  const { items } = app.runtime;
  const title = items[0];
  const rules = readStyles(title.stylesheet);
  loadFaces(app, title.stylesheet);
  const typeset = title.stylesheet || items.some(item => item.paragraph || item.level);
  const page = rules['@page'];
  const paper = paperSize(page);
  const writing = paper && app.container.querySelector('.solid-cobalt-writing');
  app.runtime.pageObserver?.disconnect();
  app.runtime.pageNumbers = [];
  app.data.solidCobaltPrintRule = printRule(page, title);
  app.data.solidCobaltPaper = {
    'data-continuous': title.stylesheet && !paper ? '' : null,
    'data-typeset': typeset ? '' : null,
    'data-pages': paper ? '' : null,
    'data-running-view': paper && (title.headerCells || title.footerCells) ? '' : null,
    style: paper ? paperStyle(paper, writing, app.runtime, app.data.solidCobaltSheets)
      : null
  };
  // During reflow keep the old sheets and gaps until the new
  // measurements arrive. Collapsing them would scroll page two away.
  if (!paper) {
    app.actions.solidCobaltEndMargin();
    showPageValues(app, []);
    app.data.solidCobaltSheets = [];
  }
  for (const [index, row] of app.data.solidCobaltBody.entries()) {
    const item = items[index + 1];
    const heading = item.kind === 'heading';
    const role = styleName(item);
    row.attributes['data-paragraph'] = isPassage(item.kind) ? role : null;
    row.attributes['data-page-break'] = item.pageBreak ? '' : null;
    if (!paper) {
      row.attributes['data-page-start'] = null;
      row.attributes.style = null;
    }
    row.typography = {
      title: app.runtime.reader ? null : 'Block tools: Ctrl+Space',
      role: heading ? 'heading' : app.runtime.reader ? null : 'textbox',
      'aria-level': heading ? String(item.level) : null,
      'aria-label': heading || app.runtime.reader ? null : 'Rich text block',
      'aria-multiline': heading || app.runtime.reader ? null : 'true',
      style: typeset ? editorDeclarations(rules[role] ?? rules.body) : null
    };
  }
}

// Read the first and last body blocks before projecting the running cells.
// Labels never become body inputs. Resize can request another batch after
// a table caption changes height, but that caption has no page coordinates.
export function showLabels(app, pages = app.data.solidCobaltSheets) {
  const { items, calculations, pageNumbers } = app.runtime;
  if (!items) {
    return;
  }
  const title = items[0];
  const plan = placementPlan(items, pageNumbers ?? [], app.data.solidCobaltInline);
  const batch = plan.calls.length ? calculations?.place(plan.calls) : null;
  const problems = new Set();
  function label(key, name) {
    const result = batch?.results.get(key);
    if (!result || result.error) {
      problems.add(name);
    }
    return result?.text ?? (batch?.pending ? '…' : '[' + name + ']');
  }
  for (const row of app.data.solidCobaltBody) {
    if (row.attributes['data-kind'] === 'table') {
      row.gridName = title.tableLabel ? label(row.id, title.tableLabel) : '';
    }
  }
  fillMargins(title, pages, plan.pages, label, Boolean(app.runtime.reader));
  app.runtime.labelsPending = Boolean(batch?.pending);
  app.runtime.labelProblems = [...problems];
}

function fillMargins(title, pages, edges, lookup, reading) {
  const locked = reading || title.templateTarget;
  for (const [index, sheet] of pages.entries()) {
    for (const side of ['header', 'footer']) {
      const cells = marginCells(title, side).map((cell, column) => {
        const section = edges[index]?.[side].sectionTitle;
        const { text, html } = runningContent(cell, index + 1, pages.length,
          section, name => lookup(side + (index + 1) + ':' + name, name));
        const part = column ? ' cell ' + (column + 1) : '';
        const label = 'Edit ' + side + part + ' on page ' + (index + 1);
        return {
          html,
          control: {
            style: 'flex:' + cell.weight + ' 1 0%;text-align:' + cell.align,
            'data-index': String(index), 'data-column': String(column),
            disabled: locked ? '' : null,
            tabindex: index ? '-1' : null,
            'aria-label': locked ? text : label,
            'aria-description': locked ? null : text,
            title: locked ? null : label
          }
        };
      });
      if (!sameValue(sheet[side], cells)) {
        sheet[side] = cells;
      }
    }
  }
}

// Running lines occupy reserved space. Editing one cannot change the
// body breaks. Update the cells in the same binding pass so an immediate
// Escape returns focus to the new cell, even after removing a column.
export function refreshMargins(app, title) {
  const page = readStyles(title.stylesheet)['@page'];
  app.data.solidCobaltPrintRule = printRule(page, title);
  app.data.solidCobaltPaper['data-running-view'] =
    title.headerCells || title.footerCells ? '' : null;
  showLabels(app);
  positionMargin(app, app.data.solidCobaltSheets);
}

export function paginate(app) {
  const state = app.runtime;
  state.pageObserver?.disconnect();
  if (!state.items || state.mounting) {
    return;
  }
  const title = state.items[0];
  const page = paperSize(readStyles(title.stylesheet)['@page']);
  if (!page) {
    return;
  }
  const sheet = app.container.querySelector('.solid-cobalt-sheet');
  const writing = sheet.parentElement;
  const blocks = Array.from(sheet.querySelectorAll('li[data-block-id]'));
  const observer = new ResizeObserver(() => {
    if (state.pageObserver !== observer || !sheet.offsetWidth ||
        window.matchMedia('print').matches || state.printing) {
      return;
    }
    const margin = page.margin * pixelsPerMm;
    const usable = page.height * pixelsPerMm - 2 * margin;
    const heights = blocks.map(block => block.hasAttribute('data-folded')
      ? 0 : parseFloat(getComputedStyle(block).height));
    const pages = [];
    const numbers = [];
    let top = 0;
    let used = 0;
    function finishPage() {
      const height = Math.max(used, usable) + 2 * margin;
      pages.push({
        box: { style: 'top:' + top + 'px;height:' + height + 'px;' +
          '--solid-print-top:' + pages.length * page.height + 'mm;' +
          '--solid-print-height:' + page.height + 'mm' },
        top, bottom: top + height
      });
      top += height + 24;
    }
    for (const [index, block] of blocks.entries()) {
      const next = blocks[index + 1];
      let needed = heights[index];
      if (next && block.dataset.kind === 'heading' &&
          !next.hasAttribute('data-page-break')) {
        needed += heights[index + 1];
      }
      const manual = !block.hasAttribute('data-folded') &&
        block.hasAttribute('data-page-break');
      let gap = 0;
      if (used && (manual || used + needed > usable)) {
        gap = Math.max(usable - used, 0) + 2 * margin + 24;
        finishPage();
        used = 0;
      }
      const attrs = app.data.solidCobaltBody[index].attributes;
      // Print the same break even if the browser would fit the last
      // line by dropping the trailing paragraph spacing.
      attrs['data-page-start'] = gap ? '' : null;
      attrs.style = gap ? 'margin-top:' + gap + 'px' : null;
      numbers.push(pages.length + 1);
      used += heights[index];
    }
    finishPage();
    state.pageNumbers = numbers;
    showPageValues(app, numbers, pages.length);
    showLabels(app, pages);
    positionMargin(app, pages);
    // Resize notifications can describe the same layout. Keep focused
    // margin controls mounted when nothing has moved.
    if (!app.api.sameValue(app.data.solidCobaltSheets, pages)) {
      app.data.solidCobaltSheets = pages;
    }
    app.data.solidCobaltPaper.style = paperStyle(page, writing, state, pages);
  });
  state.pageObserver = observer;
  for (const block of blocks) {
    observer.observe(block);
  }
  observer.observe(writing);
}
