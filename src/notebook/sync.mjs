// A successful connection can also be public, with no authorization.
// Automatic writes require the account that owns this working copy.
export function canSync(host, docs) {
  const session = host.session;
  return Boolean(docs?.requested && !docs.blocked && (docs.url || docs.target) &&
    docs.owner === host.selectedWebId && session?.webId === docs.owner &&
    !session.disconnected && host.connection?.permitsPodRequests &&
    (session.hasUsableAccessToken || session.hasStoredAuthorization));
}

export function syncDelay(first, now) {
  return Math.max(0, Math.min(3000, first + 30000 - now));
}

export const solidCobaltSync = {
  api: { canSync, syncDelay },
  events: {
    solidCobaltOnline: {
      target() {
        return window;
      },
      type: 'online',
      action: 'solidCobaltSchedule'
    }
  },
  actions: {
    solidCobaltRevisionStatus() {
      const docs = this.runtime.documents;
      let status = 'Edits stay local until you keep a revision or save.';
      if (docs.requested) {
        status = docs.blocked ? 'Revision kept locally. Pod sync paused.'
          : 'Revision kept locally. Pod sync pending.';
      }
      else if (!docs.url && !docs.target) {
        status = this.runtime.host.standalone
          ? 'Changes stay in this tab. Keep a copy to save them.'
          : 'Revisions stay on this device. Choose Save to set a destination.';
      }
      else if (docs.url && docs.book && !docs.book.working) {
        status = 'Latest revision on the Pod. Further edits stay local.';
      }
      this.data.solidCobaltRevisionStatus = status;
    },
    async solidCobaltConflict(documents) {
      documents.blocked = 'The Pod copy changed. Automatic sync paused. ' +
        'Reload the Pod copy separately or choose Save as.';
      this.actions.solidCobaltCancelTimer();
      try {
        await documents.persist();
      }
      catch {
        this.runtime.host.notify('Could not store the sync warning on this device.');
      }
      return documents.blocked;
    },
    solidCobaltCancelTimer() {
      const state = this.runtime;
      clearTimeout(state.syncTimer);
      state.syncTimer = null;
      state.firstChange = null;
    },
    solidCobaltSchedule() {
      const state = this.runtime;
      if (!state.documents || !this.api.canSync(state.host, state.documents)) {
        this.actions.solidCobaltCancelTimer();
        return;
      }
      const now = performance.now();
      state.firstChange ??= now;
      clearTimeout(state.syncTimer);
      state.syncTimer = setTimeout(() => {
        if (state.composing || state.busy || state.syncing) {
          state.syncTimer = setTimeout(() => this.actions.solidCobaltSchedule(), 500);
          return;
        }
        this.actions.solidCobaltFlush();
      }, this.api.syncDelay(state.firstChange, now));
    },
    async solidCobaltSend(session, address) {
      const state = this.runtime;
      const { documents, host } = state;
      const saved = await documents.syncDraft(session, address, {
        canApply: () => !state.composing && !state.structuring &&
          !state.mounting && state.documents === documents &&
          host.session === session && host.selectedWebId === documents.owner,
        applied: () => {
          const active = state.active;
          const editor = state.editors.get(active);
          const writing = editor?.element === document.activeElement;
          const offset = editor?.getSelection()?.end ?? 0;
          this.actions.solidCobaltStopCalculations();
          state.items = structuredClone(documents.draft);
          const focus = writing && state.items.some(item => item.id === active);
          this.actions.solidCobaltDraw(focus ? active : null, offset);
          this.actions.solidCobaltProject();
        }
      });
      if (saved.merged) {
        host.notify('Merged Pod changes. You can undo this in History.');
      }
      return saved;
    },
    async solidCobaltFlush() {
      const state = this.runtime;
      this.actions.solidCobaltCancelTimer();
      if (state.syncing) {
        return state.syncing;
      }
      const { host, documents } = state;
      if (!this.api.canSync(host, documents)) {
        return;
      }
      const session = host.session;
      const copy = documents.id;
      const current = () => documents === state.documents &&
        documents.id === copy && host.selectedWebId === documents.owner &&
        host.session === session;
      // Do not run through the foreground command lock. The user may
      // keep typing and the receipt only acknowledges the captured edit.
      state.syncing = (async () => {
        try {
          await documents.pending;
          if (!current() || !this.api.canSync(host, documents)) {
            return;
          }
          const { address, title } = await documents.syncKept(session);
          if (!current()) {
            return;
          }
          await this.actions.solidCobaltSyncMember(address, title);
          this.actions.solidCobaltRevisionStatus();
          if (current() && state.overview) {
            this.actions.muzeSolidNotebookProjectCollection();
          }
        }
        catch (error) {
          if (!current()) {
            return;
          }
          const conflict = error.status === 412 || error.status === 409 ||
            error.code === 'document_conflict' || error.code === 'document_exists' ||
            error.message === 'document-session: A document already exists there.';
          if (conflict) {
            await this.actions.solidCobaltConflict(documents);
          }
          this.actions.solidCobaltRevisionStatus();
          if (documents.blocked) {
            this.actions.solidCobaltWarn(documents.blocked);
          }
          else if (state.panel !== 'history') {
            host.notify('Revision kept locally. Reconnect to retry sync.');
          }
        }
      })();
      try {
        await state.syncing;
      }
      finally {
        state.syncing = null;
      }
    },
    async solidCobaltSyncMember(address, title) {
      const { collection } = this.runtime;
      const member = collection?.state().entries.find(entry =>
        !entry.deleted && entry.document === address);
      if (!member) {
        return;
      }
      try {
        if (member.title !== title) {
          await collection.updateSummary(member.id, title);
        }
        if (collection.dirty) {
          await collection.sync();
        }
      }
      catch (error) {
        this.actions.solidCobaltWarn('Notebook saved. Retry collection ' +
          'sync from Collection options. ' + error.message);
      }
    }
  }
};
