import { render } from '@muze-labs/cobalt-rich-text-note';
import { cellFragment } from '../pages/running-text.mjs';
import { comparisonFigures } from '../calculation/records.mjs';
import { solidConfirm } from '@muze-labs/solid-design';
import { planCompaction, planBranchRemoval } from '../history/compact.mjs';
import styles from './review.css' with { type: 'text' };
import { describeSteps, revisionRows } from '../history/map.mjs';
import { differences, reading } from '../history/compare.mjs';
import { definitionChanges } from '../history/definitions.mjs';
import { lineReview } from '../history/lines.mjs';
import { addRanges } from '../history/inline-changes.mjs';

export const solidCobaltReview = {
  styles: { 'solid-cobalt-review': styles },
  components: { solidConfirm },
  api: { planCompaction, planBranchRemoval, describeSteps, revisionRows, differences,
    reading, addRanges, comparisonFigures, definitionChanges, lineReview },
  events: {
    solidCobaltMirror: {
      subscribe(notify) {
        this.container.addEventListener('scroll', notify, true);
        return () => this.container.removeEventListener('scroll', notify, true);
      },
      action: 'solidCobaltMirror'
    }
  },
  commands: {
    solidCobaltFilterHistory(input) {
      this.runtime.historyList.state.options.revisions = input.checked;
    },
    solidCobaltCompact() {
      const plan = this.api.planCompaction(this.runtime.timeline);
      if (!plan.removed) {
        this.runtime.host.notify('No older steps to remove. Recent edits on every branch are kept.');
        return;
      }
      return this.actions.solidCobaltReviewRemoval(plan);
    },
    solidCobaltRemoveBranch(element, value) {
      const plan = this.api.planBranchRemoval(this.runtime.timeline, Number(value));
      const tip = this.data.solidCobaltSteps.find(row => row.id === String(value));
      if (plan && tip) {
        return this.actions.solidCobaltReviewRemoval(plan, tip);
      }
    },
    solidCobaltCompareEdit(element, value) {
      if (value.startsWith('urn:')) {
        return this.commands.call('solidCobaltCompare', element, value);
      }
      const id = Number(value);
      const blocks = this.api.blocksAt(this.runtime.timeline, id);
      this.actions.solidCobaltCompare({ edit: id, blocks, links: [] });
    },
    solidCobaltDraft() {
      this.actions.solidCobaltReading('draft');
    },
    solidCobaltFixed() {
      this.actions.solidCobaltReading('fixed');
    },
    solidCobaltNextChange() {
      this.actions.solidCobaltJump(1);
    }
  },
  actions: {
    async solidCobaltReviewRemoval({ keep, removed }, tip) {
      const state = this.runtime;
      const { timeline, documents, reference } = state;
      const revision = documents.revision;
      const close = reference?.edit && !keep.has(reference.edit);
      const count = removed + (removed === 1 ? ' step' : ' steps');
      const message = tip
        ? 'Permanently remove ' + count + ' from this device? This branch ends ' +
          'with ' + [tip.label, tip.excerpt].filter(Boolean).join(' · ')
        : 'Permanently remove ' + count + ' from this device? ' +
          keep.size + ' steps will remain.';
      const detail = tip
        ? 'The shared fork, kept revisions and other branches will stay.'
        : 'Keep the current draft, all revisions and every edit since ' +
          'the last fork or revision on each branch. Fork revisions stay local.';
      const accepted = await this.actions.solidConfirm({
        title: tip ? 'Remove branch?' : 'Compact history?',
        message,
        detail: detail + (close ? ' The compared step will be removed and Compare will close.' : '') +
          ' This cannot be undone.',
        confirmLabel: tip ? 'Remove branch' : 'Compact', danger: true
      });
      if (!accepted || documents !== state.documents || state.panel !== 'history') {
        return;
      }
      await this.actions.solidCobaltRun(async docs => {
        if (docs.revision !== revision || docs.timeline !== timeline) {
          throw new Error('review: History changed. Review it again.');
        }
        const ids = await docs.compact(keep);
        state.timeline = docs.timeline;
        const colours = new Map();
        for (const [before, after] of ids) {
          colours.set(after, state.editColours.get(before));
        }
        state.editColours = colours;
        if (close) {
          this.actions.solidCobaltHideComparison();
        }
        else if (reference?.edit) {
          reference.edit = ids.get(reference.edit);
        }
      }, tip ? 'Removing branch…' : 'Compacting history…', {
        rewriteHistory: true,
        historyFocus: tip ? '[aria-current=step]' : '[data-simply-command=solidCobaltCompact]'
      });
    },
    async solidCobaltFocusStep(id) {
      await this.binding.whenIdle();
      if (this.runtime.panel !== 'history') {
        return;
      }
      const button = this.container.querySelector('[data-step="' + id + '"]');
      button?.focus({ preventScroll: true });
    },
    solidCobaltMirror(event) {
      const field = event.target;
      if (field.matches?.('textarea.solid-cobalt-source')) {
        field.previousElementSibling.scrollTop = field.scrollTop;
        field.previousElementSibling.scrollLeft = field.scrollLeft;
      }
    },
    solidCobaltHistoryModel() {
      const list = simply.model({ data: [], options: { revisions: false } });
      const { revisionRows } = this.api;
      list.addEffect(function (input) {
        return simply.effect(() => this.state.options.revisions
          ? revisionRows(input.current) : input.current);
      });
      this.runtime.historyList = list;
      simply.effect(() => {
        this.data.solidCobaltSteps = list.view.current;
      });
    },
    async solidCobaltMap() {
      const { timeline, reference, revisionIndex, editColours } = this.runtime;
      const pane = this.container.querySelector('#solid-cobalt-history .solid-side-content');
      // Rebinding the list can briefly shrink the scrollable content.
      const offset = pane.scrollTop;
      const book = this.runtime.documents.book;
      const base = book?.working ? book.current.parent : null;
      this.runtime.historyList.state.data = this.api.describeSteps(timeline,
        reference, revisionIndex, editColours, base);
      if (offset) {
        await this.binding.whenIdle();
        pane.scrollTop = offset;
      }
    },
    solidCobaltCompare(step) {
      const state = this.runtime;
      state.timeline.finish();
      state.comparisonTrigger = state.panel ? state.panelTrigger : state.returnTo;
      const reader = this.container.querySelector('.solid-cobalt-reader');
      const width = reader.clientWidth / parseFloat(getComputedStyle(
        document.documentElement).fontSize);
      if (state.panel && (width <= 46 || reader.inert)) {
        this.actions.solidCobaltPanel(null);
      }
      const number = state.revisionIndex?.get(step.id)?.number;
      const station = this.data.solidCobaltSteps.find(row =>
        row.id === String(step.edit));
      const label = station
        ? [station.description || station.label, station.excerpt].filter(Boolean).join(' · ')
        : [number ? 'Revision ' + number : 'Linked version',
          step.description, step.author].filter(Boolean).join(' · ');
      state.reference = {
        edit: step.edit, revision: step.id,
        items: this.api.asBlocks(step.blocks ?? step.markdown)
      };
      if (state.panel === 'history') {
        this.actions.solidCobaltMap();
      }
      this.data.solidCobaltReference = label;
      const links = step.links.map(link =>
        (link.at ? 'Citation ' + link.at + ' in ' : 'Live link to ') +
        link.target).join('\n');
      this.data.solidCobaltDetails = links;
      const reference = state.reference;
      this.api.comparisonFigures(state.documents, reference.items).then(figures => {
        if (state.reference === reference) {
          this.data.solidCobaltDetails = [links, figures].filter(Boolean).join('\n');
          this.actions.solidCobaltHighlight();
        }
      });
      this.actions.solidCobaltReading('fixed');
      this.actions.solidCobaltRefreshComparison();
      if (!state.busy) {
        state.focusTarget = '[data-comparison]';
        this.actions.solidCobaltFocus();
      }
    },
    async solidCobaltReading(side) {
      if (!this.runtime.reference) {
        return;
      }
      this.actions.solidCobaltClearInspector();
      this.data.solidCobaltReading = { 'data-reading': side };
      this.data.solidCobaltDraftTab = { 'aria-pressed': String(side === 'draft') };
      this.data.solidCobaltFixedTab = { 'aria-pressed': String(side === 'fixed') };
      await this.binding.whenIdle();
      if (this.runtime.reference) {
        this.actions.solidCobaltJump(0);
      }
    },
    async solidCobaltRefreshComparison() {
      const { items, reference } = this.runtime;
      if (!reference) {
        return;
      }
      const blocks = this.api.differences(items, reference.items);
      const byId = new Map(blocks.map(change => [change.id, change]));
      const definitions = this.api.definitionChanges(reference.items, items);
      const cells = (name, row) => (row ?? []).map((cell, index) =>
        [name, index + 1, cell.align, cell.weight,
          cell.fields ? 'Fields' : 'Text', render(cellFragment(cell))].join(' · '));
      const layout = title => [
        ...(title.explanationStyle ? ['Explanation · ' + title.explanationStyle] : []),
        ...(title.tableLabel ? ['Table label · ' + title.tableLabel] : []),
        ...cells('Header', title.headerCells), ...cells('Footer', title.footerCells),
        (title.headerFields ? 'Header fields' : 'Header') + ' · ' + (title.header ?? ''),
        (title.footerFields ? 'Footer fields' : 'Footer') + ' · ' + (title.footer ?? ''),
        'Page numbers · ' + (title.numbered ? 'on' : 'off'), title.stylesheet,
        ...(title.formats ?? []),
        ...(title.templateTarget ? [title.templateTarget, title.templateRevision] : [])
      ].join('\n');
      const old = layout(reference.items[0]);
      const current = layout(items[0]);
      if (old !== current) {
        definitions.unshift({ id: 'layout', label: 'Typography and pages',
          old: { text: old }, current: { text: current } });
      }
      this.data.solidCobaltDefinitionChanges = definitions.map(change =>
        this.api.lineReview(change, 'Reference', 'Draft'));

      // Keep highlights on all visible copies. Navigate to the before
      // and after pair just once per changed calculation.
      const changes = definitions.map(({ id, label }) => ({
        id: 'definition:' + id, definition: id, label
      }));
      const named = new Map(changes.map(change => [change.definition, change]));
      for (const block of blocks) {
        const item = block.item ?? block.before;
        const change = item.kind === 'calculation' &&
          named.get(item.definition ?? item.id);
        if (change) {
          change.block ??= item.id;
        }
        else {
          changes.push(block);
        }
      }
      reference.changes = changes;
      this.data.solidCobaltNext = { disabled: changes.length ? null : '' };
      this.actions.solidCobaltJump(0, false);
      const names = new Map(this.api.definitions(reference.items)
        .map(item => [item.id, item.value.name]));
      this.data.solidCobaltFixed = reference.items.map(item =>
        this.api.reading(item, byId.get(item.id), names));
      this.data.solidCobaltComparison = { hidden: null };
      this.actions.solidCobaltMarkBlocks(byId);
      this.actions.solidCobaltColour(reference.items.some(item =>
        item.kind === 'calculation' || item.retained?.some(row => row.kind === 'calculation')));
      await this.binding.whenIdle();
      if (reference !== this.runtime.reference || changes !== reference.changes) {
        return;
      }
      if (CSS.highlights) {
        const marks = new Highlight();
        for (const change of blocks) {
          const field = this.runtime.editors.get(change.id)?.element;
          if (!field || !change.draft.length) {
            continue;
          }
          const target = field.matches('textarea')
            ? field.parentElement.querySelector('.solid-cobalt-mirror') : field;
          if (target) {
            if (field.matches('textarea')) {
              target.scrollTop = field.scrollTop;
            }
            this.api.addRanges(marks, target, change.draft);
          }
        }
        CSS.highlights.set('solid-cobalt-draft', marks);
      }
    },
    solidCobaltMarkBlocks(byId) {
      const title = this.data.solidCobaltTitle;
      const mark = id => byId.get(id)?.item ? 'added' : null;
      title['data-change'] = mark(title['data-block-id']);
      for (const row of this.data.solidCobaltBody) {
        row.attributes['data-change'] = mark(row.id);
        const item = byId.get(row.id)?.item;
        row.mirror = ['markdown', 'calculation'].includes(item?.kind) ? item.value.text : '';
      }
    },
    solidCobaltJump(delta, reveal = true) {
      const reference = this.runtime.reference;
      if (!reference?.changes?.length) {
        this.data.solidCobaltCount = 'No differences';
        return;
      }
      const index = reference.changes.findIndex(change => change.id === reference.at);
      const next = index < 0 ? 0 : (index + delta) % reference.changes.length;
      const change = reference.changes[next];
      reference.at = change.id;
      this.data.solidCobaltCount = (next + 1) + ' of ' +
        reference.changes.length + ' · ' + change.label;
      if (!reveal) {
        return;
      }
      const block = change.block ?? change.id;
      const draft = this.runtime.editors.get(block)?.element;
      if (this.runtime.folded?.has(block)) {
        this.actions.solidCobaltExplanations(block);
        this.binding.whenIdle().then(() => draft?.scrollIntoView({ block: 'nearest' }));
      }
      const fixed = this.container.querySelector(change.definition
        ? '.solid-cobalt-fixed [data-change-id="' + CSS.escape(change.definition) + '"]'
        : '[data-reference-id="' + CSS.escape(change.id) + '"]');
      if (delta && change.definition && fixed && !fixed.getClientRects().length) {
        return this.actions.solidCobaltReading('fixed');
      }
      for (const element of [draft, fixed]) {
        element?.scrollIntoView({ block: 'nearest' });
      }
    },
    solidCobaltHideComparison() {
      const state = this.runtime;
      if (!state.reference) {
        return;
      }
      state.reference = null;
      this.actions.solidCobaltHighlight();
      state.comparisonTrigger = null;
      CSS.highlights?.delete('solid-cobalt-draft');
      this.actions.solidCobaltMarkBlocks(new Map());
      this.data.solidCobaltReading = { 'data-reading': null };
      this.data.solidCobaltComparison = { hidden: '' };
      this.data.solidCobaltFixed = [];
      this.data.solidCobaltDefinitionChanges = [];
      this.data.solidCobaltReference = '';
      this.data.solidCobaltDetails = '';
      if (state.panel === 'history') {
        this.actions.solidCobaltMap();
      }
    }
  }
};
