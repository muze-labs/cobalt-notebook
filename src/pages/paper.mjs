import { isPassage } from '../blocks/sections.mjs';
import {
  styleName, readStyles, editorDeclarations, paperSize, printRule
} from './styles.mjs';

const pixelsPerMm = 96 / 25.4;

function paperStyle(paper, writing, state) {
  // Start at the fitted width, even on the first frame of a preview.
  // The reader can also choose full size without changing the saved page.
  const fit = state.layoutEdit?.fit ?? state.fitPaper ?? true;
  const fullWidth = paper.width * pixelsPerMm;
  const zoom = fit && writing?.clientWidth
    ? Math.min(1, writing.clientWidth / fullWidth) : 1;
  return '--solid-paper-width:' + paper.width + 'mm;--solid-paper-margin:' +
    paper.margin + 'mm;--solid-paper-zoom:' + zoom;
}

// The editor remains one ordered list. Paper is a background, so a change
// in pagination never moves an editor node or resets the user's selection.
export function present(app) {
  const { items } = app.runtime;
  const title = app.runtime.layoutEdit?.preview ?? items[0];
  const rules = readStyles(title.stylesheet);
  const typeset = title.stylesheet || items.some(item => item.paragraph || item.level);
  const page = rules['@page'];
  const paper = paperSize(page);
  const writing = paper && app.container.querySelector('.solid-cobalt-writing');
  app.runtime.pageObserver?.disconnect();
  app.data.solidCobaltPrintRule = printRule(page, title);
  app.data.solidCobaltPaper = {
    'data-typeset': typeset ? '' : null,
    'data-pages': paper ? '' : null,
    style: paper ? paperStyle(paper, writing, app.runtime) : null
  };
  // During a preview keep the old sheets and gaps until the new
  // measurements arrive. Collapsing them would scroll page two away.
  if (!paper) {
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
      role: heading ? 'heading' : 'textbox',
      'aria-level': heading ? String(item.level) : null,
      'aria-label': heading ? null : 'Rich text block',
      'aria-multiline': heading ? null : 'true',
      style: typeset ? editorDeclarations(rules[role] ?? rules.body) : null
    };
  }
}

export function paginate(app) {
  const state = app.runtime;
  state.pageObserver?.disconnect();
  if (!state.items || state.mounting) {
    return;
  }
  const title = state.layoutEdit?.preview ?? state.items[0];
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
    const heights = blocks.map(block => parseFloat(getComputedStyle(block).height));
    const pages = [];
    let top = 0;
    let used = 0;
    function finishPage() {
      const height = Math.max(used, usable) + 2 * margin;
      pages.push({
        box: { style: 'top:' + top + 'px;height:' + height + 'px' },
        header: title.header ?? '', footer: title.footer ?? '',
        number: title.numbered ? String(pages.length + 1) : ''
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
      const manual = block.hasAttribute('data-page-break');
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
      used += heights[index];
    }
    finishPage();
    app.data.solidCobaltSheets = pages;
    app.data.solidCobaltPaper.style = paperStyle(page, writing, state) +
      ';min-height:' + (top - 24) + 'px';
  });
  state.pageObserver = observer;
  for (const block of blocks) {
    observer.observe(block);
  }
  observer.observe(writing);
}
