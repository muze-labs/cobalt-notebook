import { roleOf, sourceVersion } from './records.mjs';
import { decision } from './decisions.mjs';
import { applyChanges } from './changes.mjs';

function programs(code, previous) {
  const rows = [];
  for (const [id, rule] of code ?? []) {
    const old = previous?.get(id);
    const label = rule.role + ' ' + rule.name;
    const same = old && old.text === rule.text && old.name === rule.name &&
      old.role === rule.role;
    let summary = label;
    if (previous && !same) {
      summary += old ? ' · changed' : ' · new';
    }
    const before = old && !same
      ? 'Previously reviewed · ' + old.role + ' ' + old.name + '\n' + old.text : '';
    rows.push({ summary, text: rule.text, before });
  }
  for (const [id, old] of previous ?? []) {
    if (!code.has(id)) {
      rows.push({ summary: old.role + ' ' + old.name + ' · removed',
        text: '', before: 'Previously reviewed\n' + old.text });
    }
  }
  return rows;
}

function importRows(review, running, sourceAddress) {
  const rows = [{
    id: '', name: 'This notebook', source: '',
    open: { hidden: '', href: null }, label: '',
    status: running ? 'Calculations enabled' : 'Calculations off',
    programs: programs(review.local), links: [], controls: { hidden: '' },
    functions: { hidden: '' }, caller: '', session: { hidden: '' }, follow: '', hint: ''
  }];
  for (const source of review.sources) {
    const { link, group, active, update, previous } = source;
    const aliases = new Set(group.map(item => '$.' + item.alias));
    const caller = active && previous.scope === 'caller';
    const scope = caller ? 'Can also use this notebook' : 'Runs in its own notebook';
    const status = active ? scope : 'Inactive';
    const session = active && running && !link.at && source.code.size &&
      group.some(item => item.role !== 'number');
    const hint = source.live
      ? 'Stopping restores the last approved code.'
      : 'Use this draft and run edits from other tabs until you stop or reload.';
    rows.push({
      id: link.id, name: [...aliases].join(', '),
      open: sourceAddress(link, source.copy), label: 'Open $.' + link.alias,
      source: source.description ?? (link.location || link.target),
      status: source.error || (update ? 'Update available · ' + status : status),
      session: { hidden: session ? null : '' }, hint,
      follow: source.live ? 'Stop following edits' : 'Follow edits this session',
      caller: caller ? 'Remove caller access' : 'Allow caller access',
      controls: { hidden: active ? null : '' },
      functions: { hidden: group.some(item => item.role === 'function') ? null : '' },
      programs: programs(source.code, update ? previous.code : null),
      links: group.map(item => ({
        id: item.id, name: '$.' + item.name, role: item.role
      }))
    });
  }
  return rows;
}

function describe(changes) {
  return changes.map(item => item.name + ' · ' +
    (item.before === undefined ? '' : item.before + ' → ') +
    (item.from ? 'Link to ' + item.from : item.number)).join('\n');
}

export const solidCobaltImports = {
  api: { importRows, decision,
    roleOf, sourceVersion, applyChanges, describe },
  actions: {
    solidCobaltEndLinkReview() {
      const view = this.runtime.inspector;
      if (!view?.linkReview) {
        return;
      }
      view.codeReview = null;
      this.data.solidCobaltLinkReview = { hidden: '' };
      this.data.solidCobaltAllow = { disabled: '', hidden: '' };
      this.data.solidCobaltImports = [];
    },

    async solidCobaltReturnFromReview() {
      const state = this.runtime;
      const { returning, fromList } = state.inspector;
      if (returning) {
        this.actions.solidCobaltEndLinkReview();
        state.inspector = returning;
        returning.current = null;
        this.data.solidCobaltCatalogue = { hidden: '' };
        this.data.solidCobaltValues = [];
        this.data.solidCobaltProviders = [];
        this.data.solidCobaltPane = [{}];
        return this.actions.solidCobaltInspectRefresh(true);
      }
      if (fromList) {
        return this.actions.solidCobaltCatalogue({ tab: fromList });
      }
      return this.commands.call('solidCobaltDismissInspector');
    },

    async solidCobaltFocusReview(view, sourceId) {
      await this.binding.whenIdle();
      if (this.runtime.inspector !== view) {
        return;
      }
      const index = this.data.solidCobaltImports.findIndex(row => row.id === sourceId);
      const source = this.container.querySelectorAll('.solid-cobalt-code-review')[index];
      if (source) {
        source.open = true;
        source.querySelector('summary').focus();
      }
    },

    async solidCobaltReviewCode() {
      const state = this.runtime;
      const { items, calculations, host, inspector } = state;
      if (!inspector?.linkReview) {
        return;
      }
      inspector.codeReview = null;
      this.data.solidCobaltReviewError = '';
      this.data.solidCobaltAllow = { disabled: '', hidden: '' };
      this.data.solidCobaltImports = [];
      if (!calculations) {
        return;
      }
      host.notify('Checking linked notebooks…', { progress: true });
      try {
        const review = await calculations.access.reviewAll(items);
        if (!calculations.current() || state.inspector !== inspector) {
          return;
        }
        if (items !== state.items) {
          this.data.solidCobaltReviewError =
            'This notebook changed. Open the review again.';
          return;
        }
        inspector.codeReview = review;
        const running = calculations.running();
        this.data.solidCobaltImports = this.api.importRows(review, running,
          this.actions.solidCobaltSourceAddress);
        this.actions.solidCobaltColour(review.local.size || review.sources.length);
        const missing = review.sources.some(source => source.error);
        const pending = review.sources.some(source => !source.active || source.update);
        const empty = !review.local.size && !review.sources.length;
        this.data.solidCobaltAllow = {
          hidden: empty || (running && !pending) ? '' : null,
          disabled: missing ? '' : null
        };
        if (missing) {
          this.data.solidCobaltReviewError =
            'Check the unavailable links before allowing all code.';
        }
      }
      finally {
        host.clearProgress();
      }
    },

    async solidCobaltApplyReview(sourceId) {
      const state = this.runtime;
      const { calculations, items, inspector, host } = state;
      const codeReview = inspector?.codeReview;
      if (!codeReview || !calculations?.current() || state.approving) {
        return;
      }
      state.approving = true;
      const current = calculations.review();
      const reviewing = () => state.inspector === inspector &&
        inspector.codeReview === codeReview;
      host.notify('Checking code…', { progress: true });
      try {
        const valid = () => reviewing() && current() && items === state.items;
        if (sourceId) {
          const shown = codeReview.sources.find(item => item.link.id === sourceId);
          if (!shown?.active || !calculations.running()) {
            host.clearProgress();
            return;
          }
          await calculations.access.followEdits(shown, valid);
        }
        else {
          await calculations.access.approveAll(codeReview, items, valid);
        }
        if (calculations.current()) {
          host.clearProgress();
          if (sourceId) {
            await calculations.refresh();
          }
          else {
            await calculations.resume();
          }
          if (reviewing()) {
            await this.actions.solidCobaltReturnFromReview();
          }
        }
      }
      catch (error) {
        host.clearProgress();
        if (calculations.current() && reviewing()) {
          await this.actions.solidCobaltReviewCode();
          if (state.inspector === inspector) {
            this.data.solidCobaltReviewError = error.message;
            if (sourceId) {
              await this.actions.solidCobaltFocusReview(inspector, sourceId);
            }
          }
        }
      }
      finally {
        if (!calculations.current()) {
          host.clearProgress();
        }
        state.approving = false;
      }
    },

    async solidCobaltDecide(link, action) {
      const { calculations, documents, host, channel, inspector } = this.runtime;
      const current = calculations.review();
      const stillCurrent = () => current() && inspector === this.runtime.inspector;
      const store = this.api.decision(documents, link);
      host.notify('Checking the linked notebook…', { progress: true });
      try {
        const previous = await store.read();
        if (!stillCurrent() || !previous.copy) {
          return;
        }
        let next;
        if (action === 'revoke') {
          next = { scope: 'off' };
        }
        else if (previous.scope === 'caller') {
          next = { ...previous, scope: 'own' };
        }
        else {
          const source = await calculations.access.inspect(link, previous, previous.copy);
          if (!stillCurrent() || !source.active) {
            return;
          }
          host.clearProgress();
          const ok = await this.actions.solidConfirm({
            title: 'Let $.' + link.alias + ' use this notebook?',
            message: source.version.description,
            detail: 'Functions called by a local name can also read values and call ' +
              'functions in this notebook. Saving changes still needs approval.',
            confirmLabel: 'Allow access', focus: 'cancel'
          });
          if (!ok || !stillCurrent()) {
            return;
          }
          next = { ...previous, scope: 'caller' };
        }
        await store.save(next);
        channel?.postMessage({ type: 'linked', copy: documents.id });
        if (calculations.current()) {
          await calculations.refresh();
          if (this.runtime.inspector === inspector) {
            await this.actions.solidCobaltReviewCode();
          }
        }
      }
      catch (error) {
        host.notify(error.message);
      }
      finally {
        host.clearProgress();
      }
    },

    solidCobaltSendChanges(changes) {
      const { host, channel, calculations, items } = this.runtime;
      const { members } = this.api.planFor(items);
      const edits = changes.map(change => {
        const link = members.find(item => item.name === change.name);
        const grant = calculations.access.grants.get(link?.id);
        if (!grant || link.role !== 'number' || link.at) {
          throw new Error('imports: Check access to the live number.');
        }
        return { copy: grant.copy, member: link.member, target: link.target,
          name: link.input, before: change.before, number: change.number };
      });
      const { copy, target } = edits[0];
      if (!channel || edits.some(edit => edit.copy !== copy || edit.target !== target)) {
        throw new Error('imports: Open one linked notebook in another tab.');
      }
      // The shelf channel carries only a request to connect. Send the
      // numbers after the destination confirms it has this copy open.
      const request = crypto.randomUUID();
      const reply = new BroadcastChannel(copy + '/' + request);
      host.notify('Looking for the open notebook…', { progress: true });
      const timer = setTimeout(() => {
        reply.close();
        host.clearProgress();
        host.notify('Open the source notebook in another tab and try again.');
      }, 4000);
      reply.onmessage = event => {
        if (event.data !== 'ready') {
          return;
        }
        clearTimeout(timer);
        host.clearProgress();
        if (calculations.current() && this.runtime.items === items &&
            [...calculations.proposals.values()].includes(changes)) {
          reply.postMessage(edits);
          host.notify('Review these changes in the source notebook.');
        }
        reply.close();
      };
      channel.postMessage({ type: 'review', copy, target, request });
    },

    solidCobaltReceiveChanges({ copy, target, request }) {
      const state = this.runtime;
      const { documents, host, items } = state;
      const active = () => documents && state.documents === documents &&
        documents.id === copy && documents.book?.id === target &&
        documents.owner === host.selectedWebId && items === state.items &&
        !state.busy && !state.overview && !state.mounting && !state.composing;
      if (!active()) {
        return;
      }
      const reply = new BroadcastChannel(copy + '/' + request);
      const timer = setTimeout(() => reply.close(), 5000);
      reply.onmessage = async event => {
        clearTimeout(timer);
        reply.close();
        const edits = event.data;
        const values = this.api.definitions(items);
        if (!active() || !Array.isArray(edits) || edits.some(edit =>
          edit.origin || edit.from || !Number.isFinite(edit.before) ||
          !Number.isFinite(edit.number) || !values.some(item =>
            item.kind === 'number' && item.id === edit.member &&
            item.value.name === edit.name))) {
          return;
        }
        const ok = await this.actions.solidConfirm({
          title: 'Allow changes from another notebook?',
          message: this.api.describe(edits),
          detail: 'These changes become part of this draft and may sync.',
          confirmLabel: 'Allow changes', focus: 'cancel'
        });
        if (ok && active()) {
          try {
            this.actions.solidCobaltStructure(this.api.applyChanges(items, edits), state.active);
          }
          catch (error) {
            host.notify(error.message);
          }
        }
      };
      reply.postMessage('ready');
    }
  },
  commands: {
    async solidCobaltLinked(element, sourceId) {
      const state = this.runtime;
      const previous = state.inspector;
      const inside = element?.closest('.solid-cobalt-inspector');
      const view = this.api.inspectorPosition(state, inside ? null : element);
      view.linkReview = true;
      if (inside && previous?.current) {
        view.returning = previous;
      }
      if (inside && previous?.list) {
        view.fromList = previous.list.state.options.tab;
      }
      state.timeline.finish();
      state.inspector = view;
      this.actions.solidCobaltSourceLink(null);
      this.actions.solidCobaltOrient('Notebooks');
      this.actions.solidCobaltInspectorVisible(true);
      this.data.solidCobaltCatalogue = { hidden: '' };
      this.data.solidCobaltLinkReview = { hidden: null };
      this.data.solidCobaltPane = [];
      this.data.solidCobaltPrevious = [];
      this.data.solidCobaltTrail = view.returning ?
        [{ id: 'return', name: view.returning.current.path }] : [];

      const loading = this.actions.solidCobaltReviewCode();
      await this.binding.whenIdle();
      if (state.inspector === view) {
        this.container.querySelector('#solid-cobalt-linked-title').focus();
      }
      await loading;
      if (sourceId && state.inspector === view) {
        await this.actions.solidCobaltFocusReview(view, sourceId);
      }
      this.actions.solidCobaltHighlight();
    },

    solidCobaltAllowAll() {
      return this.actions.solidCobaltApplyReview();
    },

    solidCobaltFollowEdits(element, id) {
      if (id) {
        return this.actions.solidCobaltApplyReview(id);
      }
    },

    async solidCobaltPickProvider(form) {
      const state = this.runtime;
      const { shelf, items } = state.linking;
      const alias = form.elements.alias.value.trim();
      const id = form.elements.copy.value;
      const pin = form.elements.pin.checked;
      const entries = this.api.definitions(items);
      if (!this.api.validName(alias) || entries.some(entry => entry.value.name === alias)) {
        this.data.solidCobaltImportError = 'Choose an unused name using letters, digits and underscores.';
        return;
      }
      state.host.notify('Finding values and functions…', { progress: true });
      try {
        const { book, url } = await shelf.read(id);
        if (!book || (pin && book.working)) {
          throw new Error('imports: Keep a revision in the source notebook first.');
        }
        const link = { alias, target: book.id, location: url || '',
          at: pin ? book.current.id : '' };
        const previous = entries.filter(entry => entry.value.alias === alias);
        if (previous.some(({ value }) => value.target !== link.target ||
            value.at !== link.at || value.location !== link.location)) {
          throw new Error('imports: That name already points to a different source.');
        }
        const version = await this.api.sourceVersion(state.documents, link, id);
        if (items !== state.items) {
          return;
        }
        const choices = this.api.definitions(version.items).filter(entry =>
          ['number', 'calculation'].includes(entry.kind) &&
          this.api.validName(entry.value.name) &&
          !previous.some(old => old.value.input === entry.value.name));
        if (!choices.length) {
          throw new Error('imports: No more names to link. Add a number or function to the source.');
        }
        state.importing = { choices, link, items };
        this.data.solidCobaltMembers = choices.map(entry => ({
          choice: { value: entry.id },
          label: alias + '.' + entry.value.name + ' · ' + this.api.roleOf(entry)
        }));
        this.data.solidCobaltMemberError = '';
        this.data.solidCobaltImportHint = 'From ' + version.description;
        await this.actions.solidCloseDialog(form.closest('dialog'));
        const dialog = this.container.querySelector('.solid-cobalt-members');
        await this.binding.whenIdle();
        dialog.querySelector('form').reset();
        return this.actions.solidOpenDialog(dialog);
      }
      catch (error) {
        this.data.solidCobaltImportError = error.message;
      }
      finally {
        state.host.clearProgress();
      }
    },

    async solidCobaltImportMembers(form) {
      const state = this.runtime;
      const { choices, link, items } = state.importing;
      const selected = new Set(new FormData(form).getAll('member'));
      const next = structuredClone(items);
      const retained = next[0].retained ??= [];
      for (const entry of choices) {
        if (!selected.has(entry.id)) {
          continue;
        }
        const input = entry.value.name;
        const name = link.alias + '.' + input;
        if (retained.some(item => item.value.name === name)) {
          this.data.solidCobaltMemberError = 'The source has duplicate names.';
          return;
        }
        const value = { name, ...link, input, member: entry.id, role: this.api.roleOf(entry) };
        retained.push({ id: 'urn:uuid:' + crypto.randomUUID(), kind: 'import', value });
      }
      if (!selected.size) {
        this.data.solidCobaltMemberError = 'Choose at least one name.';
        return;
      }
      await this.actions.solidCloseDialog(form.closest('dialog'));
      state.importing = null;
      if (state.items === items && !state.busy) {
        this.actions.solidCobaltStructure(next, state.active);
        if (state.items !== next) {
          return;
        }
        return this.commands.call('solidCobaltLinked');
      }
    },

    solidCobaltReviewProvider(element, id) {
      const { members } = this.api.planFor(this.runtime.items);
      const link = members.find(entry => entry.id === id && entry.kind === 'import');
      if (link) {
        return this.actions.solidCobaltDecide(link, element.dataset.action);
      }
    },

    async solidCobaltReviewChanges(element, id) {
      const { calculations, items, host } = this.runtime;
      const changes = calculations.proposals.get(id);
      if (!changes) {
        return;
      }
      const linked = changes[0].name.includes('.');
      const ok = await this.actions.solidConfirm({
        title: linked ? 'Send changes to the open source?' : 'Change this notebook?',
        message: this.api.describe(changes),
        detail: 'These edits may include private values. Saved changes can sync and be shared.',
        confirmLabel: linked ? 'Send for review' : 'Allow changes', focus: 'cancel'
      });
      if (!ok || !calculations.current() || items !== this.runtime.items ||
          changes !== calculations.proposals.get(id)) {
        return;
      }
      try {
        if (linked) {
          return this.actions.solidCobaltSendChanges(changes);
        }
        const next = this.api.applyChanges(items, changes);
        this.actions.solidCobaltStructure(next, this.runtime.active);
      }
      catch (error) {
        host.notify(error.message);
      }
    }
  }
};
