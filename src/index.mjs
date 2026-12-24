import '@muze-labs/solid-app-data/simply-runtime.mjs';
import { shell } from '@muze-labs/solid-app-ui';
import { prepareDefinition, exposeDefinition }
  from '@muze-labs/solid-app-data/definition.mjs';
import { WorkspaceBroker } from '@muze-labs/solid-app-data/workspace-broker.mjs';
import { browseCapability, selectionUrl }
  from '@muze-labs/solid-app-data/capabilities.mjs';
import { launchUrl } from '@muze-labs/solid-app-data/launch.mjs';
import account from './account-view.html?template' with { type: 'text' };
import { editorModules, installShell } from './blocks/block-types.mjs';
import calculationSource from './calculation/editor.mjs?source';
import engineSource from './calculation/engine.mjs?source';
import typesSource from './blocks/block-types.mjs?source';
import designSource from './blocks/design-editor.mjs?source';
import markdownSource from './blocks/markdown-editor.mjs?source';
import richSource from './blocks/rich-editor.mjs?source';
import { codePreferences, codeStyle } from './code-preferences.mjs';
import { Books } from './notebook/books.mjs';
import * as components from './features.mjs';
import sources from './features.mjs?entries';
import blocksSource from './blocks/blocks.mjs?source';
import previewSource from './blocks/preview.mjs?source';
import booksSource from './notebook/books.mjs?source';
import notebookSource from './notebook/document.mjs?source';

const host = shell({ acceptLaunch: true, toastMessages: true,
  templates: { account } });
const shellReady = host.standalone ? Promise.resolve(true) : installShell();
const ui = simply.app(prepareDefinition({
  container: host.main.querySelector('[data-cobalt-app]'),
  components,
  api: { Books, WorkspaceBroker, browseCapability, launchUrl, selectionUrl },
  runtime: { host, modules: editorModules(shellReady) },
  data: {
    muzeSolidNotebookOverviewVisibility: { hidden: '' },
    muzeSolidNotebookCollectionVisibility: { hidden: '' },
    muzeSolidCollectionEntries: [], muzeSolidCollectionManagementEntries: [],
    muzeSolidCollectionCategories: [], muzeSolidCollectionGroups: [],
    muzeSolidCollectionEntryGroups: [], solidCobaltCandidates: [],
    solidConfirm: {
      context: '', title: '', message: '', detail: '', detailState: { hidden: '' },
      confirmLabel: 'Confirm', cancelLabel: 'Cancel',
      accept: { class: 'solid-button solid-confirm-accept' }
    },
    solidCobaltCategoryError: '',
    solidCobaltFiles: [], solidCobaltDesignSources: [], solidCobaltTabs: [], solidCobaltTabPanel: {}, solidCobaltNotebookTab: { hidden: '' },
    solidCobaltValues: [], solidCobaltValuesHelp: '', solidCobaltHasRules: { hidden: '' },
    solidCobaltWrap: codeStyle(codePreferences()),
    solidCobaltScopeLabel: '', solidCobaltScopeOption: { hidden: '' },
    solidCobaltOfferedFormats: '',
    solidCobaltFilename: '', solidCobaltFileOption: { hidden: '' },
    solidCobaltComponentSize: {}, solidCobaltDownload: { hidden: '' },
    solidCobaltSide: { hidden: '' }, solidCobaltComponent: [], solidCobaltPane: [],
    solidCobaltColumnDetail: [],
    solidCobaltTrialResults: [], solidCobaltTrialMessage: '',
    solidCobaltActionNames: [], solidCobaltActionError: '',
    solidCobaltDestinations: [], solidCobaltActionSources: [],
    solidCobaltActionChoices: [], solidCobaltArguments: [],
    solidCobaltActionDescription: '', solidCobaltButtonError: '',
    solidCobaltArgumentField: {}, solidCobaltFixedAmount: {},
    solidCobaltFieldOptions: [],
    solidCobaltExampleCall: '', solidCobaltPositions: [], solidCobaltControlError: '',
    solidCobaltConsoleAvailable: { hidden: '', 'aria-expanded': 'false' },
    solidCobaltConsolePanel: { hidden: '' },
    solidCobaltAbove: [], solidCobaltBelow: [],
    solidCobaltHeading: [], solidCobaltStation: {},
    solidCobaltTrail: [], solidCobaltProviders: [],
    solidCobaltOpenSource: { hidden: '' }, solidCobaltSourceLabel: '',
    solidCobaltInline: {}, solidCobaltInsertChoices: [],
    solidCobaltInsertError: '', solidCobaltInsertHelp: '',
    solidCobaltCatalogue: { hidden: '' }, solidCobaltExpandLabel: 'Expand',
    solidCobaltHeadingUp: { hidden: '', disabled: '' },
    solidCobaltHeadingDown: { hidden: '', disabled: '' },
    solidCobaltChoices: [], solidCobaltBlockMenu: { hidden: '' },
    solidCobaltFigureTools: [],
    solidCobaltLinkExplanation: { hidden: '' },
    solidCobaltRemoveExplanation: { hidden: '' },
    solidCobaltAddExplanation: { hidden: '' }, solidCobaltExplainedFigures: [],
    solidCobaltPassageOptions: { hidden: '' },
    solidCobaltRunLabel: 'Run', solidCobaltRunIcon: {}, solidCobaltDivider: {},
    solidCobaltConsoleDivider: {}, solidCobaltConsoleTokens: [],
    solidCobaltAddNumber: { hidden: '' }, solidCobaltInitialValue: { hidden: '' },
    solidCobaltInitialNumber: {}, solidCobaltInitialText: { hidden: '' },
    solidCobaltInitialBoolean: { hidden: '' }, solidCobaltNameSubmit: 'Use name',
    solidCobaltAddRule: { hidden: '' }, solidCobaltAddLink: { hidden: '' },
    solidCobaltReviewLinks: { hidden: '' }, solidCobaltPlacementButton: { hidden: '' },
    solidCobaltPlacementLabel: '', solidCobaltManagement: [],
    solidCobaltHelpButton: {}, solidCobaltMoreButton: { hidden: '' },
    solidCobaltSuggestions: [], solidCobaltColumnLabel: 'Type',
    solidCobaltColumnChoices: [], solidCobaltColumnChoiceTitle: '',
    solidCobaltSizes: [], solidCobaltSizeLabel: '',
    solidCobaltNameTitle: '', solidCobaltNameHint: '', solidCobaltNameInput: { required: '' },
    solidCobaltNumber: '', solidCobaltNameError: '',
    solidCobaltLinkReview: { hidden: '' },
    solidCobaltImports: [], solidCobaltMembers: [],
    solidCobaltReviewError: '', solidCobaltAllow: { hidden: '', disabled: '' },
    solidCobaltImportError: '', solidCobaltMemberError: '', solidCobaltImportHint: '',
    solidCobaltSources: [], solidCobaltLinkError: '',
    solidCobaltAddress: '', solidCobaltCategories: [],
    solidCobaltLinkedView: { hidden: '', src: null },
    solidCobaltReaderBar: { hidden: '' },
    solidCobaltReaderUndo: { disabled: '' }, solidCobaltReaderRedo: { disabled: '' },
    solidCobaltOverview: { hidden: '' }, solidCobaltEditing: { hidden: '' },
    solidCobaltHistoryPanel: { hidden: '' }, solidCobaltLocalPanel: { hidden: '' },
    solidCobaltInspectToggle: { 'aria-expanded': 'false' },
    solidCobaltCanvas: {}, solidCobaltUnderInspector: {},
    solidCobaltHistoryToggle: { 'aria-expanded': 'false' },
    solidCobaltMargin: { hidden: '' }, solidCobaltMarginLabel: {},
    solidCobaltNumberOption: {},
    solidCobaltMarginLeft: {}, solidCobaltMarginCenter: {}, solidCobaltMarginRight: {},
    solidCobaltMarginGrow: {}, solidCobaltMarginShrink: {},
    solidCobaltMarginRemove: {}, solidCobaltPageValues: {},
    solidCobaltSheets: [], solidCobaltPaper: {}, solidCobaltPrintRule: '',
    solidCobaltFontFaces: '',
    solidCobaltStyleExample: { hidden: '' }, solidCobaltExampleText: '',
    solidCobaltTableLabels: [],
    solidCobaltExampleType: {}, solidCobaltStyles: [], solidCobaltStylePanel: { hidden: '' },
    solidCobaltTemplateInfo: { hidden: '' }, solidCobaltDesignTools: {},
    solidCobaltTemplateFunctions: '',
    solidCobaltTemplateName: '', solidCobaltTemplateStatus: '',
    solidCobaltTemplateAddress: { hidden: '' }, solidCobaltTemplateUpdate: { hidden: '' },
    solidCobaltKeepDesign: {}, solidCobaltRemoveDesigns: { hidden: '' },
    solidCobaltFormats: [], solidCobaltFormatSummary: '',
    solidCobaltLayoutFormats: { hidden: '' },
    solidCobaltLayoutTabs: [], solidCobaltLayoutTypography: { hidden: '' },
    solidCobaltLayoutCSS: { hidden: '' }, solidCobaltLayoutPage: { hidden: '' },
    solidCobaltBlockStyles: [], solidCobaltLevels: [],
    solidCobaltStyleError: '',
    solidCobaltFlowHint: {}, solidCobaltPaperOptions: { hidden: '' },
    solidCobaltTitle: {}, solidCobaltReadTitle: '', solidCobaltBody: [],
    solidCobaltUndoState: {}, solidCobaltRedoState: {}, solidCobaltSteps: [],
    muzeSolidNotebookStatus: '', muzeSolidNotebookBusy: { disabled: null },
    muzeSolidNotebookLinkDraft: { value: '' },
    muzeSolidNotebookBlockTools: [], solidCobaltWindowTools: [],
    solidCobaltTextTools: [], solidCobaltValuesTools: [],
    solidCobaltTypeTools: [], solidCobaltTypeGroup: { hidden: '' },
    solidCobaltTypeToggle: { hidden: '', disabled: '' },
    solidCobaltTableTools: [], solidCobaltTableGroup: { hidden: '' },
    solidCobaltTableToggle: { hidden: '', disabled: '' },
    solidCobaltSelectToggle: { hidden: '', disabled: '' },
    solidCobaltAlignToggle: { hidden: '' }, solidCobaltAlignGroup: { hidden: '' },
    solidCobaltCellToggle: { hidden: '' }, solidCobaltCellGroup: { hidden: '' },
    solidCobaltTextToggle: { 'aria-expanded': 'false' },
    solidCobaltValuesToggle: { 'aria-expanded': 'false' },
    solidCobaltTextGroup: { hidden: '' }, solidCobaltValuesGroup: { hidden: '' },
    solidCobaltToolbar: { inert: '', 'aria-hidden': 'true' },
    muzeSolidNotebookBlockToolbar: {
      style: 'visibility:hidden;', inert: '', 'aria-hidden': 'true'
    },
    solidCobaltPrompt: { hidden: null },
    solidCobaltPage: { hidden: '' }, solidCobaltLock: { inert: null },
    solidCobaltCopies: [], solidCobaltLinks: [], solidCobaltOrigin: [],
    solidCobaltDefinitionChanges: [],
    solidCobaltReference: '', solidCobaltDetails: '', solidCobaltFixed: [],
    solidCobaltReading: {}, solidCobaltDraftTab: {}, solidCobaltFixedTab: {},
    solidCobaltNext: {}, solidCobaltCount: '',
    solidCobaltComparison: { hidden: '' }
  }
}));
exposeDefinition(ui, sources);
ui.definition.modules = {
  calculation: { sourceUrl: calculationSource,
    origin: 'apps/notebook/src/calculation/editor.mjs' },
  engine: { sourceUrl: engineSource,
    origin: 'apps/notebook/src/calculation/engine.mjs' },
  types: { sourceUrl: typesSource,
    origin: 'apps/notebook/src/blocks/block-types.mjs' },
  design: { sourceUrl: designSource,
    origin: 'apps/notebook/src/blocks/design-editor.mjs' },
  markdown: { sourceUrl: markdownSource,
    origin: 'apps/notebook/src/blocks/markdown-editor.mjs' },
  rich: { sourceUrl: richSource,
    origin: 'apps/notebook/src/blocks/rich-editor.mjs' },
  blocks: { sourceUrl: blocksSource,
    origin: 'apps/notebook/src/blocks/blocks.mjs' },
  preview: { sourceUrl: previewSource,
    origin: 'apps/notebook/src/blocks/preview.mjs' },
  books: { sourceUrl: booksSource,
    origin: 'apps/notebook/src/notebook/books.mjs' },
  notebook: { sourceUrl: notebookSource,
    origin: 'apps/notebook/src/notebook/document.mjs' }
};
host.inspectApp = ui;
host.view.data.muzeSolidUiTitle = 'Notebook';
host.view.data.muzeSolidUiHeader = {
  ...host.view.data.muzeSolidUiHeader,
  'data-muze-solid-ui-header-layout': 'compact'
};
simply.installEvents(ui);
globalThis.solidCobaltApp = ui;
await ui.actions.solidCobaltStart();

if (!await shellReady) {
  host.notify('Offline reopening is unavailable on this device.');
}
