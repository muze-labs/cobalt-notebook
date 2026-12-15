import template from './editor.html?template' with { type: 'text' };
import styles from './editor.css' with { type: 'text' };
import { diffWordsWithSpace } from 'diff';

export const solidCobaltEditor = {
  templates: { 'solid-cobalt-editor': template },
  styles: { 'solid-cobalt-editor': styles },
  api: { diffWordsWithSpace },
  events: {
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
    solidCobaltNew() {
      return this.actions.solidCobaltRun(docs => docs.start(), 'Starting…');
    },
    solidCobaltOpen() {
      return this.actions.solidCobaltFile('open');
    },
    solidCobaltSave() {
      return this.actions.solidCobaltFile('save');
    },
    solidCobaltSaveAs() {
      return this.actions.solidCobaltFile('copy');
    },
    solidCobaltKeep() {
      return this.actions.solidCobaltRun(docs => docs.keep(), 'Keeping revision…');
    },
    solidCobaltSelect(element, id) {
      return this.actions.solidCobaltRun(docs => docs.select(id), 'Opening…');
    },
    solidCobaltBranch(element, id) {
      return this.actions.solidCobaltRun(docs => docs.branch(id), 'Continuing…');
    },
    solidCobaltBorrow(element, id) {
      return this.actions.solidCobaltRun(docs => docs.borrow(id), 'Borrowing…');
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
      this.runtime.returnTo?.focus();
      this.actions.solidCobaltHideComparison();
    },
    solidCobaltFollow(element, key) {
      const { link, id } = this.runtime.choices.get(key);
      return this.actions.solidCobaltRun(async docs => {
        const step = await docs.resolve(link, id);
        this.actions.solidCobaltCompare(step);
      }, 'Reading reference…', true);
    }
  },
  actions: {
    async solidCobaltStart() {
      const host = this.runtime.host;
      host.beforeAccountLeave = async () => {
        if (this.runtime.busy) {
          throw new Error('editor: Wait for the notebook operation.');
        }
        await this.runtime.documents?.persist();
      };
      host.manage({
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
      await this.binding.whenIdle();
      this.eventBindings.start();
      await host.ready;
      await this.actions.solidCobaltAccount();
    },
    async solidCobaltAccount() {
      const { host, documents } = this.runtime;
      const owner = host.selectedWebId;
      if (documents && documents.owner === owner) {
        return;
      }
      this.runtime.documents = null;
      this.runtime.focusTarget = null;
      this.runtime.choices = new Map();
      this.runtime.returnTo = null;
      this.data.solidCobaltLocation = '';
      this.data.solidCobaltStatus = '';
      this.data.solidCobaltPage = { hidden: '' };
      this.data.solidCobaltPrompt = { hidden: owner ? '' : null };
      this.data.solidCobaltProblem = '';
      this.actions.solidCobaltHideComparison();
      this.actions.solidCobaltClear();
      this.runtime.items = null;
      this.runtime.timeline = null;
      this.runtime.workingCopy = null;
      this.runtime.pendingCaret = null;
      this.data.solidCobaltBody = [];
      this.data.solidCobaltTitle = {};
      this.data.solidCobaltReadTitle = '';
      document.title = 'Notebook';
      this.data.solidCobaltCopies = [];
      this.data.solidCobaltHistory = [];
      this.data.solidCobaltLinks = [];
      if (!owner) {
        return;
      }
      try {
        const docs = await new this.api.Books(owner).open();
        await this.actions.solidCobaltPrepare(docs.draft);
        if (owner !== host.selectedWebId || this.runtime.documents) {
          return;
        }
        this.runtime.documents = docs;
        this.actions.solidCobaltProject();
        this.data.solidCobaltPage = { hidden: null };
      }
      catch (error) {
        if (owner === host.selectedWebId) {
          this.data.solidCobaltProblem = error.message;
        }
      }
    },
    async solidCobaltRun(operation, message, reading = false) {
      const { host, documents } = this.runtime;
      if (this.runtime.busy || !documents ||
          documents.owner !== host.selectedWebId) {
        return;
      }
      if (this.runtime.composing) {
        host.notify('Finish composing text first.');
        return;
      }
      this.runtime.timeline.finish();
      this.runtime.busy = true;
      this.runtime.returnTo = document.activeElement;
      this.data.solidCobaltLock = { inert: '' };
      this.data.solidCobaltProblem = '';
      host.notify(message, { progress: true });
      let success = false;
      try {
        await documents.persist();
        await operation(documents);
        if (!reading && this.runtime.documents === documents &&
            (this.runtime.workingCopy !== documents.id ||
              !this.api.sameValue(this.runtime.items, documents.draft))) {
          await this.actions.solidCobaltPrepare(documents.draft);
        }
        success = true;
      }
      catch (error) {
        if (error.status === 412 || error.code === 'document_conflict') {
          this.data.solidCobaltProblem = 'The Pod copy changed. Your draft is ' +
            'on this device. Open the Pod copy separately or use Save as.';
        }
        else if (error.code !== 'cancelled') {
          this.data.solidCobaltProblem = error.message;
        }
      }
      finally {
        host.clearProgress();
        this.runtime.busy = false;
        this.data.solidCobaltLock = { inert: null };
        if (this.runtime.documents === documents && !reading) {
          this.actions.solidCobaltProject();
        }
      }
      if (documents === this.runtime.documents) {
        if (reading && success) {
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
    },
    solidCobaltFocus() {
      this.actions.solidCobaltMount();
      const caret = this.runtime.pendingCaret;
      if (caret && !this.runtime.mounting) {
        this.actions.solidCobaltPlace(caret.id, caret.offset);
      }
      if (!this.runtime.focusTarget) {
        return;
      }
      const target = this.container.querySelector(this.runtime.focusTarget);
      if (target && !target.closest('[inert], [hidden]')) {
        this.runtime.focusTarget = null;
        target.focus();
      }
    },
    solidCobaltFile(mode) {
      const open = mode === 'open';
      return this.actions.solidCobaltRun(async docs => {
        const host = this.runtime.host;
        const session = host.requireSession();
        const pick = mode !== 'save' || !docs.url;
        const name = this.api.plainText(docs.draft).trim().split('\n')[0]
          .replace(/[\\/#]/g, '').trim().slice(0, 60);
        const url = pick ? await this.actions.muzeSolidNotebookChooseResource(
          open ? 'open' : 'save', open ? '' : (name || 'Notebook') + '.ttl',
          open ? 'Open notebook' : 'Save notebook as'
        ) : docs.url;
        if (!url || session !== host.session || docs.owner !== host.selectedWebId) {
          return;
        }
        if (new URL(url).pathname.endsWith('/')) {
          throw new Error('editor: Choose a file.');
        }
        if (open) {
          await docs.load(session, url);
        }
        else {
          await docs.keep();
          await docs.save(session, url, pick);
          host.notify('Notebook saved to Pod.');
        }
      }, open ? 'Opening notebook…' : 'Saving notebook…');
    },
    solidCobaltProject() {
      const docs = this.runtime.documents;
      const { book, parent, draft } = docs;
      this.actions.solidCobaltHideComparison();
      if (this.runtime.workingCopy !== docs.id ||
          !this.api.sameValue(this.runtime.items, draft)) {
        this.actions.solidCobaltReset();
      }
      this.data.solidCobaltLocation = docs.url || 'On this device';
      this.data.solidCobaltStatus = docs.dirty
        ? 'Local changes' : 'Saved on Pod';
      // RDF membership has no order. Walk each ancestry once so a
      // revision always appears after its parent, even after a Pod rewrite.
      const steps = [];
      const seen = new Set();
      for (const revision of book?.revisions.values() ?? []) {
        const path = [];
        let step = revision;
        while (step && !seen.has(step.id)) {
          path.push(step);
          seen.add(step.id);
          step = book.revisions.get(step.parent);
        }
        steps.push(...path.reverse());
      }
      const numbers = new Map(steps.map((step, i) => [step.id, i + 1]));
      this.data.solidCobaltHistory = steps.map(step => ({
        id: step.id,
        label: 'Revision ' + numbers.get(step.id) +
          (step.parent ? ' from ' + numbers.get(step.parent) : '') +
          (step.id === parent ? ' · Editing' : ''),
        author: step.author,
        excerpt: this.api.plainText(step.blocks ?? step.markdown).trim().slice(0, 100) || '(empty)'
      }));
      const copies = docs.entries();
      this.data.solidCobaltCopies = copies.map(copy => ({
        ...copy, title: copy.title + (copy.id === docs.id ? ' · Open' : ''),
        location: (copy.url || 'Local copy') + ' · ' + copy.shortId
      }));
      const links = [...(book?.revisions.get(parent)?.links ?? [])];
      if (book?.source) {
        links.unshift(book.source);
      }
      this.runtime.choices = new Map();
      this.data.solidCobaltLinks = links.map(link => {
        const choices = [];
        for (const copy of copies) {
          if (copy.notebook === link.target) {
            const key = crypto.randomUUID();
            this.runtime.choices.set(key, { link, id: copy.id });
            choices.push({ id: key, label: copy.title + ' · ' +
              (copy.url || 'Local copy') + ' · ' + copy.shortId });
          }
        }
        const kind = link === book.source ? 'Origin'
          : link.at ? 'Citation' : 'Live link';
        return {
          label: kind + (choices.length ? '' : ' · Open a matching copy'),
          address: link.target + (link.at ? ' · ' + link.at : ''),
          choices
        };
      });
    },
    solidCobaltCompare(step) {
      if (!this.runtime.busy) {
        this.runtime.returnTo = document.activeElement;
      }
      const draft = this.api.comparisonText(this.runtime.documents.draft);
      const reference = this.api.comparisonText(step.blocks ?? step.markdown);
      const parts = this.api.diffWordsWithSpace(reference, draft,
        { maxEditLength: 512 }) ?? [
        { removed: true, value: reference }, { added: true, value: draft }
      ];
      this.data.solidCobaltReference = step.author + ' · ' + step.id;
      const links = step.links.map(link =>
        (link.at ? 'Citation ' + link.at + ' in ' : 'Live link to ') + link.target);
      this.data.solidCobaltDetails = links.join('\n');
      this.data.solidCobaltPieces = parts.map(part => ({
        text: part.value,
        change: { 'data-change': part.added ? 'added'
          : part.removed ? 'removed' : null },
        label: part.added ? 'Added ' : part.removed ? 'Removed ' : ''
      }));
      this.data.solidCobaltComparison = { hidden: null };
      if (!this.runtime.busy) {
        this.runtime.focusTarget = '[data-comparison]';
        this.actions.solidCobaltFocus();
      }
    },
    solidCobaltHideComparison() {
      this.data.solidCobaltComparison = { hidden: '' };
      this.data.solidCobaltPieces = [];
      this.data.solidCobaltReference = '';
      this.data.solidCobaltDetails = '';
    },
    cleanup() {
      this.runtime.pickerBroker?.dispose();
    }
  }
};
