import { openPair } from './notebook/linked-views.mjs';
import { muzeSolidNotebookCollections as host } from './collections.mjs';
import categories from './category-list.html?template' with { type: 'text' };
import { DocumentCollection }
  from '@muze-labs/solid-app-data/document-collection.mjs';
import { CollectionPreference }
  from '@muze-labs/solid-app-data/collection-preference.mjs';
import { resolveResource }
  from '@muze-labs/solid-app-data/resource-resolution.mjs';
import { readLaunchContext, readFragmentRoute, writeFragmentRoute }
  from '@muze-labs/solid-app-data/launch.mjs';

// Keep the host's collection controls. Its editor, draft lookup and
// physical file operations belong to the original Notebook application.
export const solidCobaltLibrary = {
  templates: host.templates,
  styles: host.styles,
  components: {
    ...host.components,
    muzeSolidCollectionBrowser: {
      ...host.components.muzeSolidCollectionBrowser,
      templates: { 'muze-solid-collection-browser': categories }
    }
  },
  api: {
    DocumentCollection, CollectionPreference, resolveResource,
    readLaunchContext, readFragmentRoute, writeFragmentRoute,
    muzeSolidCollectionBrowser: {
      ...host.api.muzeSolidCollectionBrowser,
      entryAction: 'muzeSolidNotebookCollectionEntry'
    },
    muzeSolidRegisteredDocument: {
      collectionType: host.api.muzeSolidRegisteredDocument.collectionType,
      label: 'Notebook',
      type: 'urn:muze:cobalt:trial:Notebook'
    }
  },
  events: {
    muzeSolidNotebookNavigation: host.events.muzeSolidNotebookNavigation,
    muzeSolidNotebookEntryClose: host.events.muzeSolidNotebookEntryClose
  },
  commands: {
    muzeSolidNotebookCollectionTools: host.commands.muzeSolidNotebookCollectionTools,
    muzeSolidNotebookCreateCollection: host.commands.muzeSolidNotebookCreateCollection,
    muzeSolidNotebookOpenCollection: host.commands.muzeSolidNotebookOpenCollection,
    muzeSolidNotebookDefaultCollection: host.commands.muzeSolidNotebookDefaultCollection,
    muzeSolidNotebookSyncCollection: host.commands.muzeSolidNotebookSyncCollection,
    muzeSolidNotebookRenameCollection: host.commands.muzeSolidNotebookRenameCollection,
    muzeSolidNotebookCollectionDestination: host.commands.muzeSolidNotebookCollectionDestination,
    muzeSolidNotebookCollectionFilter: host.commands.muzeSolidNotebookCollectionFilter,
    solidCobaltNewCategory() {
      const dialog = this.container.querySelector('.solid-cobalt-new-category');
      dialog.querySelector('form').reset();
      this.data.solidCobaltCategoryError = '';
      return this.actions.solidOpenDialog(dialog);
    },
    async muzeSolidNotebookCollectionCreateGroup(form) {
      this.data.solidCobaltCategoryError = '';
      const created = await host.commands.muzeSolidNotebookCollectionCreateGroup
        .call(this, form);
      if (created) {
        await this.actions.solidCloseDialog(form.closest('dialog'));
      }
      else {
        this.data.solidCobaltCategoryError = this.runtime.problem;
      }
    },
    muzeSolidNotebookCollectionEntry(element, id) {
      this.runtime.collectionEntry = id;
      this.actions.solidCobaltProjectCategories();
      return host.commands.muzeSolidNotebookCollectionEntry.call(this, element, id);
    },
    solidCobaltCategories(element) {
      const { collection, documents, host } = this.runtime;
      const address = documents.url || documents.target;
      const entry = collection?.state().entries.find(item =>
        !item.deleted && item.document === address);
      if (!entry) {
        host.notify(address
          ? 'Use Notebooks → Options → Add current notebook to choose categories.'
          : 'Save to Pod first, then add the notebook to a collection.');
        return;
      }
      return this.commands.call('muzeSolidNotebookCollectionEntry', element, entry.id);
    },
    solidCobaltMembership(input, group) {
      const checked = input.checked;
      const id = this.runtime.collectionEntry;
      return this.actions.muzeSolidNotebookEditCollection(collection => {
        const entry = this.actions.muzeSolidNotebookCollectionEntry(id);
        const groups = new Set(entry.groups);
        if (checked) {
          groups.add(group);
        }
        else {
          groups.delete(group);
        }
        return collection.setGroups(id, [...groups]);
      });
    },
    muzeSolidNotebookCollectionAdd: host.commands.muzeSolidNotebookCollectionAdd,
    muzeSolidNotebookCollectionAddCurrent: host.commands.muzeSolidNotebookCollectionAddCurrent,
    muzeSolidNotebookCollectionRemove: host.commands.muzeSolidNotebookCollectionRemove,
    muzeSolidNotebookCollectionNew() {
      return this.actions.solidCobaltRun(() =>
        this.actions.solidCobaltCreate(), 'Starting a notebook…');
    },
    muzeSolidNotebookCollectionSelect(element, id) {
      return this.actions.solidCobaltRun(() => {
        const entry = this.actions.muzeSolidNotebookCollectionEntry(id);
        return this.actions.solidCobaltOpenAddress(entry.document, entry);
      }, 'Opening notebook…');
    },
    muzeSolidNotebookCollectionRefresh() {
      return this.actions.solidCobaltRun(async docs => {
        const entry = this.actions.muzeSolidNotebookCollectionEntry(
          this.runtime.collectionEntry);
        await docs.load(this.runtime.host.requireSession(), entry.document);
        await this.actions.muzeSolidNotebookCloseCollectionDialogs();
        this.actions.solidCobaltShowEditor();
        await this.runtime.collection.updateSummary(entry.id, docs.title);
      }, 'Opening a separate Pod copy…');
    },
    solidCobaltOverview() {
      return this.actions.solidCobaltRun(async () => {
        await this.actions.solidCobaltFlush();
        try {
          if (!this.runtime.collection && !this.runtime.collectionUrl) {
            await this.actions.muzeSolidNotebookEnsureDefaultCollection();
          }
        }
        finally {
          this.actions.muzeSolidNotebookShowOverview();
        }
      }, 'Returning to notebooks…');
    },
    muzeSolidNotebookCategories() {
      if (!this.runtime.collection) {
        this.runtime.host.notify('Open or create a collection in Options to use categories.');
        return;
      }
      this.actions.muzeSolidNotebookShowCategories();
      const button = this.container.querySelector('.solid-cobalt-categories button');
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
    solidCobaltDevice() {
      const copies = this.runtime.documents.entries();
      if (!copies.length) {
        this.runtime.host.notify('No copies saved in this browser for this account yet.');
        return;
      }
      return this.actions.solidCobaltChooseCopy(copies);
    },
    solidCobaltChoose(element, id) {
      return this.actions.solidCobaltRun(async docs => {
        await docs.select(id);
        await this.actions.solidCloseDialog(
          this.container.querySelector('.solid-cobalt-chooser'));
        this.actions.solidCobaltShowEditor();
      }, 'Opening working copy…');
    }
  },
  actions: {
    muzeSolidNotebookChooseResource: host.actions.muzeSolidNotebookChooseResource,
    muzeSolidNotebookRequireCollection: host.actions.muzeSolidNotebookRequireCollection,
    muzeSolidNotebookCollectionEntry: host.actions.muzeSolidNotebookCollectionEntry,
    muzeSolidNotebookCloseCollectionDialogs: host.actions.muzeSolidNotebookCloseCollectionDialogs,
    muzeSolidNotebookEnsureDefaultCollection: host.actions.muzeSolidNotebookEnsureDefaultCollection,
    muzeSolidNotebookShowCategories: host.actions.muzeSolidNotebookShowCategories,
    solidCobaltProjectCategories() {
      const { collectionEntry, collectionGroups, collection } = this.runtime;
      const entry = collection?.state().entries.find(item =>
        item.id === collectionEntry && !item.deleted);
      this.data.solidCobaltCategories = entry
        ? collectionGroups.view.current.map(group => ({
          id: group.id, title: group.title,
          toggle: { checked: entry.groups.includes(group.id) ? '' : null }
        })) : [];
    },
    muzeSolidNotebookRestoreEntryFocus() {
      this.runtime.collectionEntry = null;
      this.data.solidCobaltCategories = [];
      if (!this.runtime.overview) {
        this.container.querySelector('[popovertarget="solid-cobalt-more"]').focus();
        return;
      }
      if (this.runtime.overview && this.runtime.collectionList) {
        const dialog = this.container.querySelector(
          '.muze-solid-notebook-collection-dialog');
        if (dialog.open) {
          dialog.querySelector('.swb-dialog-title').focus();
        }
      }
    },
    muzeSolidNotebookEditCollection: host.actions.muzeSolidNotebookEditCollection,
    muzeSolidNotebookReport(message, kind) {
      if (kind === 'attention') {
        this.runtime.host.notify(message);
      }
    },
    async muzeSolidNotebookCollectionRun(work) {
      const result = await this.actions.solidCobaltRun(work,
        'Updating collection…');
      this.actions.muzeSolidNotebookProjectCollection();
      if (!result && this.runtime.problem) {
        this.data.muzeSolidNotebookCollectionMessage = this.runtime.problem;
      }
      return result;
    },
    async muzeSolidNotebookUseCollection(url, options) {
      const state = this.runtime;
      const owner = state.documents.owner;
      const collection = new this.api.DocumentCollection({
        url, owner, session: state.host.session
      });
      await collection.open(options);
      if (state.host.selectedWebId !== owner) {
        throw new Error('library: The selected account changed.');
      }
      if (url !== state.collectionUrl) {
        state.collectionList.state.options.group = '';
        state.collectionList.state.options.search = '';
        this.data.muzeSolidNotebookCollectionSearch = '';
      }
      state.collection = collection;
      state.collectionUrl = url;
      state.collectionFailure = null;
      this.actions.muzeSolidNotebookProjectCollection();
    },
    muzeSolidNotebookProjectCollection({ preserveTitleInput = false } = {}) {
      if (this.runtime.host.standalone) {
        return;
      }
      const state = this.runtime;
      const collection = state.collection;
      const view = collection?.state();
      if (!preserveTitleInput) {
        this.data.muzeSolidNotebookCollectionName = { value: view?.title || '' };
      }
      this.data.muzeSolidNotebookCollectionVisibility = {
        hidden: collection ? null : ''
      };
      if (state.overview) {
        state.host.view.data.muzeSolidUiTitle = view?.title || 'Notebooks';
      }
      this.data.muzeSolidNotebookCollectionMessage =
        collection?.error?.message || (collection
          ? collection.dirty ? 'Changes on this device. Sync to update the Pod.'
            : 'Collection saved on the Pod.'
          : 'Open or create a collection. Local notebooks remain available.');
      const byAddress = new Map();
      for (const copy of state.documents.entries()) {
        const address = copy.url || copy.target;
        if (!byAddress.has(address)) {
          byAddress.set(address, []);
        }
        byAddress.get(address).push(copy);
      }
      state.collectionList.state.data = (view?.entries ?? []).map(entry => {
        const copies = byAddress.get(entry.document) || [];
        const pending = copies.find(copy => copy.target);
        const changed = copies.find(copy => copy.dirty);
        return {
          ...entry, title: pending?.title || entry.title,
          detail: copies.length > 1 ? copies.length + ' working copies'
            : changed ? 'Draft on this device' : '',
          entryActionVisibility: { hidden: null },
          entryActionAttributes: {
            'aria-label': 'Categories for ' + (pending?.title || entry.title),
            title: 'Categories'
          },
          actionAttributes: {
            'aria-label': 'Actions for ' + (pending?.title || entry.title)
          }
        };
      });
      state.collectionGroups.state.data = view?.groups ?? [];
      if (state.collectionEntry) {
        this.actions.solidCobaltProjectCategories();
      }
    },
    async solidCobaltCreate() {
      const { collection, documents, collectionList } = this.runtime;
      if (!collection) {
        await documents.start();
        this.actions.solidCobaltShowEditor();
        return;
      }
      await documents.newMember(collection.state().destination);
      this.actions.solidCobaltShowEditor();
      const entry = await collection.addDocument({
        document: documents.target, title: documents.title, kind: 'cobalt.notebook',
        managed: true
      });
      const category = collectionList.state.options.group;
      if (category) {
        await collection.setGroups(entry, [category]);
      }
    },
    async solidCobaltOpenAddress(address, entry, selected) {
      const { documents, host, collection } = this.runtime;
      const matches = documents.matches(address);
      const choice = matches.find(copy => copy.id === selected);
      if (!choice && matches.length > 1) {
        return this.actions.solidCobaltChooseCopy(matches);
      }
      if (matches.length) {
        await documents.select((choice || matches[0]).id);
      }
      else {
        const session = host.requireSession();
        const result = await session.perform(() =>
          this.api.resolveResource(session.client, address),
        { interactive: false });
        if (result.status !== 'available') {
          throw new Error('library: This file was deleted. Its link is retained.');
        }
        await documents.load(session, result.current);
        if (entry && result.current !== address && !result.temporary) {
          await collection.repairReference(entry.id, result.current);
        }
      }
      this.actions.solidCobaltShowEditor();
    },
    async solidCobaltChooseCopy(copies) {
      this.data.solidCobaltCandidates = copies.map(copy => ({
        ...copy,
        description: (copy.dirty ? 'Local changes' : 'Saved copy') +
          ' · ' + (copy.url || copy.target || 'Only in this browser') +
          ' · ' + copy.shortId
      }));
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(
        this.container.querySelector('.solid-cobalt-chooser'));
    },
    solidCobaltShowEditor() {
      this.runtime.overview = false;
      if (this.runtime.items && !this.runtime.calculations &&
          this.runtime.workingCopy === this.runtime.documents.id) {
        this.actions.solidCobaltRefreshResults();
      }
      this.runtime.openReader = this.api.readFragmentRoute(location.href,
        ['view']).values.view === 'read';
      this.data.solidCobaltEditing = { hidden: null };
      this.data.solidCobaltOverview = { hidden: '' };
      this.data.muzeSolidNotebookOverviewVisibility = { hidden: '' };
    },
    muzeSolidNotebookShowOverview() {
      const state = this.runtime;
      this.actions.solidCobaltPanel(null);
      this.actions.solidCobaltHideComparison();
      this.actions.solidCobaltStopCalculations();
      state.overview = true;
      this.actions.solidCobaltCloseCorner();
      state.pendingCaret = null;
      this.actions.muzeSolidNotebookResetTools();
      this.actions.muzeSolidNotebookProjectCollection();
      this.data.solidCobaltEditing = { hidden: '' };
      this.data.solidCobaltOverview = { hidden: null };
      this.data.muzeSolidNotebookOverviewVisibility = { hidden: null };
      document.title = state.host.view.data.muzeSolidUiTitle;
      this.actions.muzeSolidNotebookCollectionRoute();
      const address = state.documents.url || state.documents.target;
      const member = state.collectionList.view.current.find(entry =>
        entry.document === address);
      state.focusTarget = member
        ? '[data-muze-solid-collection-entry="' + CSS.escape(member.id) + '"]'
        : '.muze-solid-collection-browser-link';
    },
    muzeSolidNotebookCollectionLink(document = '', create = false,
      category = this.runtime.collectionList.state.options.group) {
      return this.api.writeFragmentRoute(location.href, {
        webid: this.runtime.documents?.owner,
        resource: this.runtime.collectionUrl,
        example: '', view: '', category, document, create: create ? 'notebook' : '', draft: ''
      });
    },
    muzeSolidNotebookCollectionRoute() {
      this.actions.solidCobaltRoute(this.actions.muzeSolidNotebookCollectionLink());
    },
    solidCobaltEditorRoute() {
      if (this.runtime.host.standalone) {
        return;
      }
      const { documents, collection } = this.runtime;
      const address = documents.url || documents.target;
      const member = collection?.state().entries.find(entry =>
        !entry.deleted && entry.document === address);
      const url = member
        ? this.actions.muzeSolidNotebookCollectionLink(address)
        : this.api.writeFragmentRoute(location.href, {
          resource: documents.url, webid: documents.owner,
          draft: documents.url ? '' : documents.id,
          category: '', document: '', create: ''
        });
      this.actions.solidCobaltRoute(this.api.writeFragmentRoute(url, {
        example: Object.values(this.runtime.linkedCopies ?? {}).includes(documents.id)
          ? 'linked' : '',
        view: this.runtime.reader ? 'read' : ''
      }), documents.id);
    },
    solidCobaltRoute(url, copy = '') {
      if (this.runtime.pendingNavigation) {
        return;
      }
      const state = { ...history.state, solidCobaltCopy: copy };
      if (this.runtime.navigating || location.href === url) {
        history.replaceState(state, '', url);
      }
      else {
        history.pushState(state, '', url);
      }
    },
    async muzeSolidNotebookNavigate() {
      const state = this.runtime;
      if (state.busy) {
        state.pendingNavigation = true;
        return;
      }
      state.navigating = true;
      try {
        await this.actions.solidCobaltRun(async () => {
          if (!state.overview) {
            await this.actions.solidCobaltFlush();
          }
          await this.actions.solidCobaltReadRoute();
        }, 'Opening notebooks…');
      }
      finally {
        state.navigating = false;
      }
    },
    async solidCobaltReadRoute() {
      const state = this.runtime;
      const { documents } = state;
      const { webId, resource } = this.api.readLaunchContext(location.href);
      const { values } = this.api.readFragmentRoute(location.href,
        ['document', 'category', 'draft', 'create', 'example']);
      const selected = history.state?.solidCobaltCopy;
      if (state.host.launchError) {
        throw new Error('library: ' + state.host.launchError);
      }
      if (webId && webId !== documents.owner) {
        throw new Error('library: Switch to the linked account to open this address.');
      }
      if (!resource && ['linked', 'buttons', 'club', 'studio', 'muze', 'styleguide', 'invoice'].includes(values.example)) {
        await openPair(this, values.draft, values.example);
        return;
      }
      if (!resource && values.draft) {
        await documents.select(values.draft);
        this.actions.solidCobaltShowEditor();
        return;
      }
      if (resource && !values.document && documents.matches(resource).length) {
        return this.actions.solidCobaltOpenAddress(resource, null, selected);
      }
      if (resource) {
        if (resource !== state.collection?.url) {
          try {
            await this.actions.muzeSolidNotebookUseCollection(resource);
          }
          catch (error) {
            if (values.document || values.category || values.create) {
              throw error;
            }
            // Workbench also sends bare resource links to individual files.
            return this.actions.solidCobaltOpenAddress(resource, null, selected);
          }
        }
      }
      else {
        await this.actions.muzeSolidNotebookEnsureDefaultCollection();
      }
      state.collectionList.state.options.group = values.category;
      this.actions.muzeSolidNotebookProjectCollection();
      if (values.create === 'notebook') {
        return this.actions.solidCobaltCreate();
      }
      const entry = state.collection?.state().entries.find(item =>
        !item.deleted && item.document === values.document);
      if (entry) {
        return this.actions.solidCobaltOpenAddress(entry.document, entry, selected);
      }
      this.actions.muzeSolidNotebookShowOverview();
      if (values.document) {
        this.actions.solidCobaltWarn(
          'This notebook is no longer in the collection. Open the file separately.');
      }
    },
    async solidCobaltInitializeLibrary() {
      const state = this.runtime;
      state.collection = null;
      state.collectionUrl = '';
      state.collectionPreference = new this.api.CollectionPreference({
        owner: state.documents.owner, app: 'urn:muze:solid-app:notebook',
        session: state.host.session
      });
      const { entries, groups } = this.actions.muzeSolidCollectionInitialize();
      state.collectionList = entries;
      state.collectionGroups = groups;
      entries.state.options.search = '';
      entries.state.options.group = '';
      this.data.muzeSolidNotebookCollectionSearch = '';
      this.actions.solidCobaltPanel(null);
      this.actions.solidCobaltStopCalculations();
      state.overview = true;
      this.actions.solidCobaltCloseCorner();
      this.data.solidCobaltEditing = { hidden: '' };
      this.data.solidCobaltOverview = { hidden: null };
      this.data.muzeSolidNotebookOverviewVisibility = { hidden: null };
      this.actions.muzeSolidNotebookProjectCollection();
      await this.actions.muzeSolidNotebookNavigate();
    }
  }
};
