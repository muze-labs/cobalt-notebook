import { canUseTemplate } from '../pages/formats.mjs';
import template from './editor.html?template' with { type: 'text' };
import styles from './editor.css' with { type: 'text' };

export const solidCobaltEditor = {
  templates: { 'solid-cobalt-editor': template },
  styles: { 'solid-cobalt-editor': styles },
  events: {
    solidCobaltMenus: {
      target() {
        return this.container;
      },
      type: 'click',
      action: 'solidCobaltCloseMenu'
    },
    solidCobaltEscape: {
      target() {
        return this.container;
      },
      type: 'keydown',
      action: 'solidCobaltEscape'
    },
    solidCobaltDragScroll: {
      subscribe(notify) {
        const rows = this.container.querySelectorAll('[data-solid-cobalt-drag-scroll]');
        const events = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
        const listeners = new AbortController();
        for (const row of rows) {
          for (const type of events) {
            row.addEventListener(type, notify, { signal: listeners.signal });
          }
        }
        return () => listeners.abort();
      },
      action: 'solidCobaltDragScroll'
    },
    solidCobaltLayout: {
      subscribe(notify) {
        const observer = new ResizeObserver(notify);
        observer.observe(this.container.querySelector('.solid-cobalt-workspace'));
        return () => observer.disconnect();
      },
      action: 'solidCobaltPanelLayout'
    },
    // SimplyFlow may still be applying inert/hidden when the action returns.
    solidCobaltReady: {
      subscribe(notify) {
        const observer = new MutationObserver(notify);
        observer.observe(this.container, {
          subtree: true, attributes: true,
          attributeFilter: ['inert', 'hidden', 'data-block-id', 'data-kind']
        });
        return () => observer.disconnect();
      },
      action: 'solidCobaltFocus'
    },
    solidCobaltInput: {
      target() {
        return this.container;
      },
      type: 'input',
      action: 'solidCobaltInput'
    }
  },
  commands: {
    solidCobaltHistory(element) {
      this.runtime.panelTrigger = element;
      const open = this.runtime.panel === 'history';
      return this.actions.solidCobaltPanel(open ? null : 'history');
    },
    solidCobaltLocal() {
      this.runtime.panelTrigger = this.container.querySelector(
        '[popovertarget="solid-cobalt-more"]');
      return this.actions.solidCobaltPanel('local');
    },
    async solidCobaltDismiss() {
      const trigger = this.runtime.panelTrigger;
      this.actions.solidCobaltPanel(null);
      await this.binding.whenIdle();
      if (!this.runtime.panel) {
        trigger?.focus();
      }
    },
    solidCobaltOpen() {
      return this.actions.solidCobaltFile('open');
    },
    async solidCobaltSave() {
      if (this.runtime.host.standalone) {
        this.runtime.host.standalone.save();
        return;
      }
      const docs = this.runtime.documents;
      const address = docs.url || docs.target;
      if (!address) {
        return this.actions.solidCobaltFile('save');
      }
      this.data.solidCobaltAddress = address;
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(
        this.container.querySelector('.solid-cobalt-destination'));
    },
    async solidCobaltDestination(button, mode) {
      const docs = this.runtime.documents;
      await this.actions.solidCloseDialog(button.closest('dialog'));
      if (docs === this.runtime.documents &&
          (docs.url || docs.target) === this.data.solidCobaltAddress) {
        return this.actions.solidCobaltFile(mode);
      }
    },
    solidCobaltSaveAs() {
      return this.actions.solidCobaltFile('copy');
    },
    solidCobaltKeep() {
      const dialog = this.container.querySelector('.solid-cobalt-keep');
      dialog.querySelector('form').reset();
      this.runtime.keepStep = this.runtime.timeline.current();
      return this.actions.solidOpenDialog(dialog);
    },
    async solidCobaltConfirmKeep(form) {
      const description = form.elements.description.value;
      const step = this.runtime.keepStep;
      await this.actions.solidCloseDialog(form.closest('dialog'));
      if (this.runtime.panel !== 'history') {
        return;
      }
      return this.actions.solidCobaltRun(async docs => {
        if (step !== this.runtime.timeline.current()) {
          throw new Error('editor: The draft changed. Review it before keeping.');
        }
        await docs.keep({ description });
        if (docs.requested && this.api.canSync(this.runtime.host, docs)) {
          await this.actions.solidCobaltFlush();
        }
      }, 'Keeping revision…', {
        historyFocus: '[data-simply-command=solidCobaltKeep]'
      });
    },
    solidCobaltSelect(element, id) {
      return this.actions.solidCobaltRun(docs => docs.select(id), 'Opening…');
    },
    solidCobaltBranch(element, id) {
      return this.actions.solidCobaltRun(docs => docs.branch(id), 'Continuing…');
    },
    async solidCobaltBorrow(element, id) {
      const asTemplate = element.hasAttribute('data-invoice') ? 'invoice' :
        element.hasAttribute('data-solid-cobalt-template');
      // Reserve the tab while the user gesture is still active.
      const tab = window.open('', '_blank');
      if (!tab) {
        this.runtime.host.notify('Allow new tabs to borrow this revision.');
        return;
      }
      tab.opener = null;
      const opened = await this.actions.solidCobaltRun(async docs => {
        const copy = await new this.api.Books(docs.owner).open({ start: false });
        await docs.borrow(id, copy, asTemplate);
        if (tab.closed) {
          this.runtime.host.notify('The borrowed notebook is in Local copies.');
          return;
        }
        const address = new URL(location.pathname, location.origin);
        tab.location.replace(this.api.writeFragmentRoute(address.href, {
          webid: docs.owner, draft: copy.id
        }));
      }, 'Opening a copy in a new tab…', {
        historyFocus: '[data-revision="' + CSS.escape(id) + '"] ' +
          (asTemplate === 'invoice' ? '[data-invoice]' :
            asTemplate ? '[data-solid-cobalt-template]' :
            '[data-solid-cobalt-borrow]')
      });
      if (!opened && !tab.closed) {
        tab.close();
      }
    },
    solidCobaltLink(element, id) {
      return this.actions.solidCobaltRun(docs => docs.link(id, false), 'Linking…');
    },
    solidCobaltCite(element, id) {
      return this.actions.solidCobaltRun(docs => docs.link(id, true), 'Citing…');
    },
    solidCobaltCompare(element, id) {
      const docs = this.runtime.documents;
      this.actions.solidCobaltCompare(docs.book.revisions.get(id));
    },
    solidCobaltClose() {
      this.runtime.comparisonTrigger?.focus();
      this.actions.solidCobaltHideComparison();
    },
    solidCobaltFollow(element, key) {
      const { link, id } = this.runtime.choices.get(key);
      return this.actions.solidCobaltRun(async docs => {
        const step = await docs.resolve(link, id);
        this.actions.solidCobaltCompare(step);
      }, 'Reading reference…', { reading: true });
    }
  },
  actions: {
    solidCobaltWarn(message) {
      this.runtime.problem = message;
      this.runtime.host.notify(message, { persistent: true });
    },
    solidCobaltCloseMenu(event) {
      if (event.target.matches('.solid-cobalt-workspace') && this.runtime.panel) {
        this.commands.call('solidCobaltDismiss');
        return;
      }
      const item = event.target.closest('.solid-menu-item');
      if (item && !item.hasAttribute('data-solid-cobalt-repeat')) {
        item.closest(':popover-open')?.hidePopover();
      }
    },
    solidCobaltEscape(event) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
          event.target.closest('[data-table-id]') ||
          this.container.querySelector('dialog[open], :popover-open')) {
        return;
      }
      if (event.target.closest('.solid-cobalt-inspector')) {
        // Other code fields reserve Escape for leaving with Tab.
        if (this.runtime.inspector?.component || !event.target.matches('textarea')) {
          event.preventDefault();
          this.commands.call('solidCobaltDismissInspector');
        }
      }
      else if (this.runtime.panel) {
        event.preventDefault();
        this.commands.call('solidCobaltDismiss');
      }
    },
    solidCobaltDragScroll(event) {
      const row = event.currentTarget;
      if (event.pointerType !== 'mouse' || row.scrollWidth <= row.clientWidth) {
        return;
      }
      if (event.type === 'pointerdown') {
        if (event.button !== 0) {
          return;
        }
        event.target.setPointerCapture(event.pointerId);
        this.runtime.scrollDrag = {
          id: event.pointerId, x: event.clientX, left: row.scrollLeft
        };
        return;
      }
      const drag = this.runtime.scrollDrag;
      if (!drag || drag.id !== event.pointerId) {
        return;
      }
      if (event.type !== 'pointermove' || !(event.buttons & 1)) {
        this.runtime.scrollDrag = null;
        return;
      }
      const distance = drag.x - event.clientX;
      if (!drag.moved && Math.abs(distance) >= 5) {
        // Release over the row so a drag never clicks its original button.
        row.setPointerCapture(event.pointerId);
        drag.moved = true;
      }
      if (drag.moved) {
        row.scrollLeft = drag.left + distance;
      }
    },
    solidCobaltPanelLayout() {
      const state = this.runtime;
      const layout = this.container.querySelector('.solid-cobalt-workspace');
      if (!layout.clientWidth) {
        return;
      }
      const root = layout.ownerDocument.documentElement;
      const rem = parseFloat(getComputedStyle(root).fontSize);
      const width = layout.clientWidth / rem;
      const wasWide = state.narrow === false;
      state.narrow = width < 46;
      // History takes 21rem alongside the 46rem page and inspector split.
      state.roomForBoth = width >= 67;
      const fold = state.narrow && wasWide && !state.busy;
      const inspecting = state.inspector && !state.inspectorFolded;
      if (state.panel === 'history' && (fold || (inspecting && !state.roomForBoth))) {
        this.actions.solidCobaltFold('history');
      }
      // A soft keyboard or rotation within the overlay layout should
      // leave a deliberately opened drawer alone.
      if (fold && inspecting) {
        this.actions.solidCobaltFold('inspector');
      }
      if (!state.narrow) {
        if (state.inspectorFolded) {
          this.actions.solidCobaltRestoreInspector();
        }
        if (state.historyFolded && (!state.inspector || state.roomForBoth)) {
          this.actions.solidCobaltPanel('history', false);
        }
      }
      this.actions.solidCobaltDraftAccess();
      // The shared layout overlays the canvas on small screens.
      // A folded drawer may still be visible until the next binding turn.
      const panel = state.panel && layout.querySelector('.solid-side:not([hidden])');
      const overlay = panel && getComputedStyle(panel).position === 'absolute';
      this.data.solidCobaltCanvas = { inert: overlay ? '' : null };
    },
    async solidCobaltFold(name) {
      const panel = this.container.querySelector('#solid-cobalt-' + name);
      const focused = panel.contains(panel.ownerDocument.activeElement);
      if (name === 'history') {
        this.actions.solidCobaltPanel(null);
        this.runtime.historyFolded = true;
      }
      else {
        // A later switch cannot read scroll offsets from a hidden editor.
        this.runtime.componentSources?.remember();
        this.actions.solidCobaltInspectorVisible(false);
        this.runtime.inspectorFolded = true;
      }
      await this.binding.whenIdle();
      if (focused && panel.hidden && panel.ownerDocument.activeElement === panel.ownerDocument.body) {
        this.container.querySelector('[data-solid-side-toggle][aria-controls="' +
          panel.id + '"]').focus();
      }
    },
    async solidCobaltPanel(name, focus = true) {
      if (name && this.runtime.layoutEdit) {
        this.actions.solidCobaltCloseLayout();
      }
      const paired = name === 'history' && this.runtime.roomForBoth;
      if (name && this.runtime.inspector && !paired) {
        this.actions.solidCobaltClearInspector();
      }
      this.runtime.historyFolded = false;
      this.runtime.panel = name;
      if (name === 'history') {
        this.runtime.timeline.finish();
        this.actions.solidCobaltUndoState();
      }
      this.data.solidCobaltHistoryToggle = {
        'aria-expanded': String(name === 'history')
      };
      this.data.solidCobaltHistoryPanel = { hidden: name === 'history' ? null : '' };
      this.data.solidCobaltLocalPanel = { hidden: name === 'local' ? null : '' };
      if (!name) {
        this.data.solidCobaltCanvas = { inert: null };
        return;
      }
      await this.binding.whenIdle();
      if (this.runtime.panel === name) {
        this.actions.solidCobaltPanelLayout();
        if (focus) {
          this.container.querySelector('#solid-cobalt-' + name).focus();
        }
      }
    },
    async solidCobaltStart() {
      const host = this.runtime.host;
      host.beforeAccountLeave = async () => {
        if (this.runtime.busy) {
          throw new Error('editor: Wait for the notebook operation.');
        }
        await this.runtime.collectionEdit;
        this.actions.solidCobaltCancelTimer();
        await this.runtime.syncing;
        await this.runtime.documents?.persist();
      };
      host.manage?.({
        capabilities: [], getState: () => null,
        canClose: async () => {
          try {
            await host.beforeAccountLeave();
            return { allowed: true };
          }
          catch {
            return { allowed: false };
          }
        }
      });
      host.onConnect = () => this.actions.solidCobaltAccount();
      this.actions.solidCobaltInitialize();
      this.actions.solidCobaltHistoryModel();
      await this.binding.whenIdle();
      this.eventBindings.start();
      await host.ready;
      await this.actions.solidCobaltAccount();
    },
    async solidCobaltAccount() {
      const { host, documents } = this.runtime;
      const owner = host.selectedWebId;
      if (documents && documents.owner === owner) {
        if (this.runtime.collectionPreference) {
          this.runtime.collectionPreference.session = host.session;
        }
        if (this.runtime.collection) {
          this.runtime.collection.session = host.session;
        }
        this.actions.solidCobaltSchedule();
        return;
      }
      this.actions.solidCobaltPanel(null);
      this.actions.solidCobaltCancelTimer();
      this.actions.solidCobaltStopCalculations();
      this.runtime.overview = true;
      this.actions.solidCobaltCloseCorner();
      host.view.data.muzeSolidUiTitle = 'Notebook';
      this.runtime.collection = null;
      this.runtime.collectionUrl = '';
      this.runtime.collectionPreference = null;
      this.data.solidCobaltCandidates = [];
      for (const dialog of this.container.querySelectorAll('dialog[open]')) {
        await this.actions.solidCloseDialog(dialog);
      }
      this.runtime.linkedCopies = null;
      this.data.solidCobaltLinkedView = { hidden: '', src: null };
      this.runtime.documents = null;
      this.runtime.focusTarget = null;
      this.runtime.choices = new Map();
      this.runtime.returnTo = null;
      this.data.solidCobaltPage = { hidden: '' };
      this.data.solidCobaltPrompt = { hidden: owner ? '' : null };
      this.runtime.problem = '';
      this.actions.solidCobaltHideComparison();
      this.actions.solidCobaltClear();
      this.runtime.reader = null;
      this.runtime.items = null;
      this.runtime.timeline = null;
      this.runtime.revisionIndex = null;
      this.runtime.workingCopy = null;
      this.runtime.pendingCaret = null;
      this.runtime.layoutEdit = null;
      this.runtime.fitPaper = true;
      this.runtime.blockEdit = null;
      this.data.solidCobaltStylePanel = { hidden: '' };
      this.container.querySelector('.solid-cobalt-setup form')?.reset();
      this.data.solidCobaltSheets = [];
      this.data.solidCobaltPrintRule = '';
      this.data.solidCobaltBody = [];
      this.data.solidCobaltTitle = {};
      this.data.solidCobaltReadTitle = '';
      document.title = 'Notebook';
      this.data.solidCobaltCopies = [];
      this.runtime.historyList.state.data = [];
      this.data.solidCobaltLinks = [];
      this.data.solidCobaltOrigin = [];
      if (!owner) {
        return;
      }
      try {
        // Opening the last draft here can block the whole overview. Let
        // navigation select the requested notebook once controls are ready.
        const docs = new this.api.Books(owner, host.standalone?.store);
        await docs.refreshIndex();
        if (owner !== host.selectedWebId || this.runtime.documents) {
          return;
        }
        docs.onShelfChange = id => this.runtime.channel?.postMessage(id);
        this.runtime.documents = docs;
        if (host.standalone) {
          await docs.start(host.standalone.source);
          this.actions.solidCobaltShowEditor();
          this.runtime.openReader = true;
          await this.actions.solidCobaltPrepare(docs.draft);
          this.actions.solidCobaltProject();
        }
        else {
          await this.actions.solidCobaltInitializeLibrary();
        }
        this.data.solidCobaltPage = { hidden: null };
        await this.binding.whenIdle();
        if (this.runtime.overview) {
          this.actions.solidCobaltFocus();
          this.container.querySelector('.muze-solid-collection-browser-details')
            ?.scrollIntoView({ block: 'nearest', inline: 'start' });
        }
      }
      catch (error) {
        if (owner === host.selectedWebId) {
          this.actions.solidCobaltWarn(error.message);
        }
      }
    },
    async solidCobaltRun(operation, message, options = {}) {
      const { reading, historyFocus, rewriteHistory } = options;
      const { host, documents } = this.runtime;
      if (this.runtime.busy || !documents ||
          documents.owner !== host.selectedWebId) {
        return;
      }
      if (this.runtime.composing) {
        host.notify('Finish composing text first.');
        return;
      }
      if (this.runtime.panel && !historyFocus) {
        this.actions.solidCobaltPanel(null);
      }
      this.runtime.focusTarget = null;
      this.runtime.timeline?.finish();
      this.runtime.busy = true;
      this.runtime.returnTo = document.activeElement;
      this.data.solidCobaltLock = { inert: '' };
      this.runtime.problem = '';
      host.notify(message, { progress: true });
      let success = false;
      try {
        this.actions.solidCobaltCancelTimer();
        await this.runtime.syncing;
        await this.runtime.collectionEdit;
        if (!rewriteHistory) {
          await documents.persist();
        }
        await operation(documents);
        if (!reading && !this.runtime.overview &&
            this.runtime.documents === documents &&
            (this.runtime.workingCopy !== documents.id ||
              !this.api.sameValue(this.runtime.items, documents.draft))) {
          await this.actions.solidCobaltPrepare(documents.draft);
        }
        success = true;
      }
      catch (error) {
        if (error.status === 412 || error.code === 'document_conflict') {
          this.actions.solidCobaltWarn(this.runtime.overview
            ? 'The collection changed on the Pod. Your local changes are retained.'
            : await this.actions.solidCobaltConflict(documents));
        }
        else if (error.message.startsWith('collection-preference: Connect')) {
          this.actions.solidCobaltWarn(
            'No default collection available. Start locally or open a collection in Options.');
        }
        else if (error.code !== 'cancelled') {
          this.actions.solidCobaltWarn(error.message);
        }
      }
      finally {
        host.clearProgress();
        this.runtime.busy = false;
        this.data.solidCobaltLock = { inert: null };
        if (this.runtime.documents === documents && !reading) {
          this.actions.muzeSolidNotebookProjectCollection();
          if (!this.runtime.overview) {
            this.actions.solidCobaltProject();
            if (success && !rewriteHistory) {
              if (documents.blocked && !this.runtime.problem) {
                this.actions.solidCobaltWarn(documents.blocked);
              }
              this.actions.solidCobaltSchedule();
              this.actions.solidCobaltEditorRoute();
            }
          }
        }
      }
      if ((reading || rewriteHistory) && documents === this.runtime.documents &&
          !this.runtime.overview) {
        this.actions.solidCobaltSchedule();
      }
      if (this.runtime.pendingNavigation) {
        this.runtime.pendingNavigation = false;
        return this.actions.muzeSolidNotebookNavigate();
      }
      // History rows can be replaced when the lock lifts. Wait for
      // their final bindings before putting focus back in the panel.
      if (historyFocus) {
        await this.binding.whenIdle();
        if (this.runtime.panel !== 'history') {
          return success;
        }
      }
      if (this.runtime.overview && this.runtime.focusTarget) {
        await this.binding.whenIdle();
        this.actions.solidCobaltFocus();
      }
      if (documents === this.runtime.documents && !this.runtime.overview) {
        if (historyFocus) {
          this.runtime.focusTarget = historyFocus;
        }
        else if (reading && success) {
          this.runtime.focusTarget = '[data-comparison]';
        }
        else if (this.runtime.mounting) {
          this.runtime.focusWriting = true;
        }
        else {
          const id = this.runtime.active;
          this.runtime.pendingCaret = { id, offset: this.runtime.range?.end ?? 0 };
        }
        this.actions.solidCobaltFocus();
      }
      return success;
    },
    solidCobaltFocus() {
      if (!this.runtime.overview) {
        this.actions.solidCobaltMount();
      }
      if (this.runtime.reader && !this.runtime.overview) {
        this.runtime.pendingCaret = null;
        return;
      }
      const caret = this.runtime.pendingCaret;
      if (caret && !this.runtime.mounting && !this.runtime.overview) {
        this.actions.solidCobaltPlace(caret.id, caret.offset);
      }
      if (!this.runtime.focusTarget) {
        return;
      }
      const target = this.container.querySelector(this.runtime.focusTarget);
      if (target && !this.runtime.busy && target.getClientRects().length &&
          !target.closest('[inert], [hidden]')) {
        target.focus();
        this.runtime.focusTarget = null;
        if (this.runtime.overview) {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    },
    solidCobaltFile(mode) {
      const open = mode === 'open';
      return this.actions.solidCobaltRun(async docs => {
        const host = this.runtime.host;
        const session = host.requireSession();
        const address = docs.url || docs.target;
        const pick = mode !== 'save' || !address;
        const name = docs.title
          .replace(/[\\/#]/g, '').trim().slice(0, 60);
        const url = pick ? await this.actions.muzeSolidNotebookChooseResource(
          open ? 'open' : 'save', open ? '' : (name || 'Notebook') + '.ttl',
          open ? 'Open notebook' : 'Save notebook as'
        ) : address;
        if (!url || session !== host.session || docs.owner !== host.selectedWebId) {
          return;
        }
        if (new URL(url).pathname.endsWith('/')) {
          throw new Error('editor: Choose a file.');
        }
        if (open) {
          await docs.load(session, url);
          this.actions.solidCobaltShowEditor();
        }
        else if (address && url !== address) {
          await docs.checkpoint(true);
          try {
            await docs.saveCopy(session, url);
          }
          catch (error) {
            // A race at a new destination must not block the original.
            if (error.status === 412 || error.code === 'document_conflict') {
              throw new Error('editor: That name was just taken. Choose another.');
            }
            throw error;
          }
          host.notify('Opened the new copy. The original is unchanged.');
        }
        else {
          const saved = await this.actions.solidCobaltSend(session, url);
          await this.actions.solidCobaltSyncMember(saved.address, saved.title);
        }
      }, open ? 'Opening notebook…' : 'Saving notebook…');
    },
    solidCobaltProject() {
      const docs = this.runtime.documents;
      const { book, draft } = docs;
      if (this.runtime.workingCopy !== docs.id) {
        this.actions.solidCobaltHideComparison();
      }
      if (this.runtime.openReader !== undefined ||
          this.runtime.workingCopy !== docs.id ||
          (docs.timeline && docs.timeline !== this.runtime.timeline) ||
          !this.api.sameValue(this.runtime.items, draft)) {
        this.actions.solidCobaltReset();
      }
      this.actions.solidCobaltRevisionStatus();
      this.actions.solidCobaltHeading();
      // RDF membership has no order. Walk each ancestry once so a
      // revision always appears after its parent, even after a Pod rewrite.
      const steps = [];
      const seen = new Set();
      for (const revision of book?.revisions.values() ?? []) {
        if (revision.id === book.working) {
          continue;
        }
        const path = [];
        let step = revision;
        while (step && !seen.has(step.id)) {
          path.push(step);
          seen.add(step.id);
          step = book.revisions.get(step.parent);
        }
        steps.push(...path.reverse());
      }
      this.runtime.revisionIndex = new Map(steps.map((step, i) => [step.id, {
        hasDesigns: canUseTemplate(step.blocks),
        hasInvoice: Boolean(step.blocks?.[0]?.invoiceStart),
        number: i + 1, parent: step.parent, author: step.author,
        description: step.description ?? '',
        excerpt: this.api.plainText(step.blocks ?? step.markdown).trim().slice(0, 100)
          || '(empty)'
      }]));
      this.actions.solidCobaltUndoState();
      this.actions.solidCobaltRefreshComparison();
      const copies = docs.entries();
      this.data.solidCobaltCopies = copies.map(copy => ({
        ...copy, title: copy.title + (copy.id === docs.id ? ' · Open' : ''),
        location: (copy.url || 'Local copy') + ' · ' + copy.shortId
      }));
      this.actions.solidCobaltProjectLinks(copies);
    },
    solidCobaltProjectLinks(copies) {
      const { book, parent } = this.runtime.documents;
      const links = book?.revisions.get(parent)?.links ?? [];
      this.runtime.choices = new Map();
      const project = link => {
        const choices = [];
        for (const copy of copies) {
          if (copy.notebook === link.target) {
            const key = crypto.randomUUID();
            this.runtime.choices.set(key, { link, id: copy.id });
            const label = link === book.source
              ? 'Compare with ' + copy.title + ' · ' + copy.shortId
              : copy.title + ' · ' + (copy.url || 'Local copy') + ' · ' + copy.shortId;
            choices.push({ id: key, label });
          }
        }
        if (link === book.source) {
          return {
            notebook: link.target, revision: link.at, choices,
            hint: choices.length ? '' : 'Open a matching copy to compare.'
          };
        }
        const kind = link.at ? 'Citation' : 'Live link';
        return {
          label: kind + (choices.length ? '' : ' · Open a matching copy'),
          address: link.target + (link.at ? ' · ' + link.at : ''),
          choices
        };
      };
      this.data.solidCobaltLinks = links.map(project);
      this.data.solidCobaltOrigin = book?.source ? [project(book.source)] : [];
    },
    cleanup() {
      this.actions.solidCobaltCancelTimer();
      this.runtime.pickerBroker?.dispose();
    }
  }
};
