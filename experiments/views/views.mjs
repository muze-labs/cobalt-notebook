import ticketSource from './ticket.html';
import tableSource from './table.html';
import { app } from '@muze-labs/simplyflow/app';
import { connect } from './native.mjs';
import { example } from './standalone.mjs';
import { stylesheet } from './source.mjs';
import { themeFrom, restyle, defaults } from './theme.mjs';
import { sections, validate, highlight, previewSheet } from './css.mjs';

const native = window.frameElement?.classList.contains('solid-cobalt-linked-view');
const launch = native ? connect(parent.solidCobaltApp) : Promise.resolve(example());
launch.then(start).catch(error => {
  app({ container: document.body, data: {
    warning: error.message, guide: { hidden: '' }, report: { hidden: '' }
  } });
});

function start(pair) {
  const { sales } = pair;
  const friday = sales.find(row => row.day === 'Friday');
  const saturday = sales.find(row => row.day === 'Saturday');
  const estimate = { ...saturday, free: 0, price: 4 };
  const storageKey = 'cobalt.views.' + pair.key;
  const page = document.querySelector('main');
  const slider = page.querySelector('#cn-radius');
  const heading = page.querySelector('#cn-heading');
  const guests = page.querySelector('#cn-guests');
  const disabled = when => ({ disabled: when ? '' : null });
  const validCount = n => Number.isInteger(n) && n >= 0 && n <= saturday.visits;
  const radius = page.querySelector('#cn-live-radius');
  const font = page.querySelector('#cn-font');
  const colours = page.querySelectorAll('[name=cn-colour]');
  let studio = location.hash === '#studio';
  let busy = false;
  let original = stylesheet(pair.markdown);
  const names = [...sections(original).keys()];
  let problem = '';
  let paused = false;
  let unfinished;
  const state = {
    draft: original, applied: pair.applied,
    previous: pair.previous, restore: pair.restore, free: saturday.free, heading: 'Paying visitors'
  };
  let warning = '';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && validCount(saved.free) && typeof saved.heading === 'string') {
      state.free = saved.base === saturday.free ? saved.free : saturday.free;
      state.heading = saved.heading.slice(0, 32);
      if (!native && typeof saved.draft === 'string' && typeof saved.applied === 'string') {
        validate(saved.draft);
        validate(saved.applied);
        state.applied = saved.applied;
        state.draft = saved.draft;
        if (typeof saved.previous === 'string') {
          validate(saved.previous);
          state.previous = saved.previous;
        }
      }
      else if (native && saved.original === original && saved.applied === pair.applied) {
        validate(saved.draft);
        state.draft = saved.draft;
      }
    }
  }
  catch {
    warning = 'Could not restore this device’s trial. Showing the original.';
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...state, original, base: saturday.free }));
    }
    catch {
      reader.data.warning = 'Storage unavailable. Changes last only until you close this page.';
    }
  }

  let guideStyle;
  let reportStyle;
  function paint() {
    if (paused) {
      document.adoptedStyleSheets = [];
      return;
    }
    const current = studio ? state.draft : state.applied;
    if (guideStyle?.css !== state.draft) {
      validate(state.draft);
      guideStyle = { css: state.draft, sheet: previewSheet(state.draft, 'guide') };
    }
    if (reportStyle?.css !== current) {
      if (current !== state.draft) {
        validate(current);
      }
      reportStyle = { css: current, sheet: previewSheet(current, 'weekend') };
    }
    document.adoptedStyleSheets = [guideStyle.sheet, reportStyle.sheet];
  }

  function preview() {
    try {
      paint();
    }
    catch (error) {
      paused = true;
      problem = error.message;
      document.adoptedStyleSheets = [];
    }
    const sheet = state.draft;
    const matches = state.applied === sheet;
    const { label } = themeFrom(sheet);
    const pin = themeFrom(state.applied).label;
    const status = paused ? 'CSS paused' : busy ? 'Saving…' :
      matches ? 'Using saved styles' : 'Live preview';
    const parts = sections(sheet);
    return {
      guide: { hidden: !studio && weekend ? '' : null },
      report: { hidden: !studio && !weekend ? '' : null },
      radiusLabel: label, pin,
      edition: 'Weekend button radius is ' + pin + '. ' +
        (matches ? 'Styles match.' : 'Preview only.'),
      pauseLabel: paused ? 'Resume CSS' : 'Pause CSS',
      liveStatus: problem || status, cssStatus: problem || status,
      undoState: disabled(!state.previous || busy || problem),
      applyState: disabled(busy || matches || problem),
      rule: '--ds-button-radius: ' + label.replace(/^(\d+) px$/, '$1px') + ';',
      sheet, buttons: parts.get('buttons'), colors: parts.get('colors'),
      typography: parts.get('typography'), tables: parts.get('tables'),
      forms: parts.get('forms'), space: parts.get('space'),
      ...unfinished
    };
  }

  function showDraft() {
    const theme = themeFrom(state.draft);
    slider.value = radius.value = String(theme.radius);
    font.value = theme.face;
    for (const input of colours) {
      input.checked = input.value === theme.colour;
    }
  }

  function receipts(row) {
    const paid = row.visits - row.free;
    return { ...row, paid, amount: paid * row.price };
  }

  function display(row) {
    return { ...row, price: '€' + row.price, total: '€' + row.amount };
  }

  function ticket(label, row) {
    return { ...display(row), label, seats: Array.from({ length: row.visits },
      (_, index) => ({ mark: { 'data-free': index >= row.paid ? '' : null } })) };
  }

  function placements() {
    const offer = receipts({ ...saturday, free: state.free });
    const first = receipts(friday);
    const total = '€' + (first.amount + offer.amount);
    const rows = [display(first), display(offer)];
    return {
      tickets: [ticket('Original estimate', receipts(estimate)),
        ticket('Youth club offer', offer)],
      sampleTables: [{ caption: 'Admissions', heading: state.heading || 'Paid', rows, total }],
      reportTables: [{ caption: 'Weekend sales', heading: 'Tickets', rows, total }],
      story: 'Saturday takes €' + offer.amount + ' from ' + offer.paid +
        ' paying visitors. The weekend brings in ' + total + '.',
      feedback: offer.paid + ' paid · €' + offer.amount + ' on Saturday',
      inviteState: disabled(state.free === saturday.visits),
      removeState: disabled(state.free === 0)
    };
  }

  function download(filename, text, type) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type }));
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  const ticketComponent = {
    actions: {
      cnGuests(count) {
        if (!validCount(count)) {
          this.data.feedback = 'Enter a whole number from 0 to 60.';
          return;
        }
        state.free = count;
        guests.value = String(count);
        Object.assign(this.data, placements());
        save();
      }
    },
    commands: {
      cnInvite() { this.actions.cnGuests(state.free + 1); },
      cnRemove() { this.actions.cnGuests(state.free - 1); },
      cnReset() { this.actions.cnGuests(saturday.free); }
    }
  };

  const guideComponent = {
    actions: {
      cnPreview(change) {
        if (problem || busy) {
          showDraft();
          return;
        }
        setDraft(restyle(state.draft, change));
      },
      async cnAdopt(undo = false) {
        if (busy || problem || (undo && !state.previous) ||
            (!undo && state.applied === state.draft)) {
          return;
        }
        const css = undo ? state.previous : state.draft;
        this.data.warning = '';
        busy = true;
        Object.assign(this.data, preview());
        try {
          const revision = native ? await pair.apply(css, undo && state.restore) : null;
          state.previous = undo ? null : state.applied;
          state.restore = revision;
          state.applied = css;
          if (native && !undo) {
            original = css;
          }
          setDraft(undo && studio ? css : state.draft);
        }
        catch (error) {
          this.data.warning = error.message;
        }
        finally {
          busy = false;
          Object.assign(this.data, preview());
        }
      },
      async cnExport(filename, text) {
        download(filename, await text, 'text/turtle');
      }
    },
    commands: {
      cnOriginal() { this.actions.cnPreview({ radius: 2 }); },
      cnDefaults() { this.actions.cnPreview(defaults); },
      cnPauseStyles() {
        paused = !paused;
        Object.assign(this.data, preview());
      },
      cnRevert() {
        if (!busy) {
          setDraft(state.applied);
        }
      },
      cnApply() { return this.actions.cnAdopt(); },
      cnUndo() { return this.actions.cnAdopt(true); },
      cnEditGuide() { return !busy && pair.edit('guide'); },
      cnEditWeekend() { return !busy && pair.edit('weekend'); },
      cnCSS() {
        const licence = pair.markdown.split('## Licence\n\n')[1] ?? '';
        download('the-ds.css', '/* ' + licence + ' */\n' + state.draft, 'text/css');
      },
      cnGuide() {
        return this.actions.cnExport('the-ds.ttl', pair.guideSource(state.draft));
      },
      cnPinned() {
        return this.actions.cnExport('weekend-styles.ttl', pair.guideSource(state.applied));
      },
      cnReport() {
        return this.actions.cnExport('weekend-tickets.ttl', pair.reportSource(state.applied));
      }
    }
  };

  const palette = [
    ['Primary', 'primary'], ['Support', 'support'], ['Mist', 'grey-0'],
    ['Silver', 'grey-30'], ['Slate', 'grey-70'], ['Ink', 'grey-90']
  ];
  let weekend = false;
  const reader = app({
    container: document.body,
    onError(error) {
      console.error(error);
      reader.data.warning = error.message;
    },
    components: { cnTickets: ticketComponent, cnStyles: guideComponent },
    data: {
      ticketSource, tableSource,
      warning, title: pair.title, nativeOnly: { hidden: native ? null : '' },
      guideTitle: pair.guideTitle ?? 'The DS',
      guideIntro: pair.guideIntro ?? 'A living style guide for Cobalt Notebook. Explore the rules, change a detail and see it in a real notebook.',
      intro: pair.intro ?? 'Can twelve guests come for free? Compare two ways to fill the same 60 seats on Saturday.',
      calculation: 'paid = visits − free\nsales = paid × price\nweekend = Friday sales + Saturday sales',
      swatches: palette.map(([label, name]) => ({
        label, token: '--ds-' + name, paint: { style: 'background:var(--ds-' + name + ')' }
      })),
      steps: ['-d4', '-d2', '', '-x2', '-x3', '-x4'].map(suffix => ({
        token: '--ds-space' + suffix, bar: { style: 'width:var(--ds-space' + suffix + ')' }
      })),
      ...preview(), ...placements()
    }
  });

  const editors = page.querySelectorAll('.cn-code');
  function syncEditor(editor) {
    const input = editor.querySelector('textarea');
    const text = reader.data[editor.dataset.editor] ?? '';
    if (input.value !== text) {
      input.value = text;
    }
    input.setAttribute('aria-invalid', String(Boolean(problem)));
    const pre = editor.querySelector('pre');
    reader.binding.whenIdle().then(() => {
      if (editor.open) {
        highlight(pre, 'cn');
        pre.scrollTo(input.scrollLeft, input.scrollTop);
      }
    });
  }

  function setDraft(css) {
    problem = '';
    unfinished = null;
    state.draft = css;
    showDraft();
    Object.assign(reader.data, preview());
    for (const editor of editors) {
      if (editor.open) {
        syncEditor(editor);
      }
    }
    save();
  }

  for (const editor of editors) {
    const input = editor.querySelector('textarea');
    const pre = editor.querySelector('pre');
    const name = editor.dataset.editor;
    editor.addEventListener('toggle', () => {
      if (editor.open) {
        syncEditor(editor);
      }
    });
    input.addEventListener('scroll', () => pre.scrollTo(input.scrollLeft, input.scrollTop));
    input.addEventListener('input', () => {
      const text = input.value;
      try {
        validate(text);
        const parts = sections(state.draft);
        parts.set(name, text);
        const css = name === 'sheet' ? text : [...parts.values()].join('\n');
        if ([...sections(css).keys()].join() !== names.join()) {
          throw new Error('Keep each file heading in its original place.');
        }
        setDraft(css);
      }
      catch (error) {
        problem = error.message + ' Showing the last valid CSS.';
        unfinished = { [name]: text };
        Object.assign(reader.data, preview());
        syncEditor(editor);
      }
    });
  }

  showDraft();
  guests.value = String(state.free);
  heading.value = state.heading;
  for (const input of [slider, radius]) {
    input.addEventListener('input', () => reader.actions.cnPreview({ radius: input.valueAsNumber }));
  }
  for (const input of colours) {
    input.addEventListener('change', () => reader.actions.cnPreview({ colour: input.value }));
  }
  font.addEventListener('change', () => reader.actions.cnPreview({ face: font.value }));
  guests.addEventListener('input', () => reader.actions.cnGuests(guests.valueAsNumber));
  heading.addEventListener('input', () => {
    state.heading = heading.value;
    reader.data.sampleTables[0].heading = state.heading || 'Paid';
    save();
  });

  async function navigate() {
    studio = location.hash === '#studio';
    const target = document.getElementById(location.hash.slice(1)) ?? page.querySelector('#guide');
    weekend = target.closest('article')?.id === 'weekend';
    Object.assign(reader.data, preview());
    reader.data.layout = { 'data-paired': studio ? '' : null };
    reader.data.guideLink = { 'aria-current': !studio && !weekend ? 'page' : null };
    reader.data.reportLink = { 'aria-current': !studio && weekend ? 'page' : null };
    reader.data.studioLink = { 'aria-current': studio ? 'page' : null };
    document.title = (weekend ? reader.data.title : reader.data.guideTitle) + ' · Cobalt Notebook';
    await reader.binding.whenIdle();
    if (target.matches('article')) {
      if (location.hash) {
        target.querySelector('h1').focus({ preventScroll: true });
      }
      window.scrollTo(0, 0);
    }
    else {
      target.scrollIntoView();
    }
  }
  page.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!studio || !link || event.metaKey || event.ctrlKey) {
      return;
    }
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      event.preventDefault();
      if (link.classList.contains('cn-css-link')) {
        const editor = target.querySelector('.cn-code');
        editor.open = true;
        syncEditor(editor);
        editor.querySelector('textarea').focus({ preventScroll: true });
        target.closest('article').scrollTop = editor.offsetTop;
        return;
      }
      target.closest('article').scrollTop = target.matches('article') ? 0 : target.offsetTop;
      target.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', navigate);
  navigate();
}
