# Cobalt Notebook research roadmap

> Enhance our shared ability to think, human and AI alike.
>
> What if you could start by writing and never have to leave to build something?
>
> At every point along the way, can you stop learning and still have
> useful, complete software?

## Lessons learned

[What can the writer understand after making a change?](../.spiral/lessons/LES-20261224-8K23W-650.md)
· Exploring alternatives in short films, naming and renaming, and
making the rules behind a change visible and editable.

## Design direction

**[Learning to ask questions](roadmap/direction.md#learning-to-ask-questions)** ·
When a writer’s intentions conflict with a tool’s assumptions, can the
writer see what follows and decide what to do, even if the tool itself
needs to change?

**[From writing to programming](roadmap/direction.md#from-writing-to-programming)** · The
gentle slope is a standing design principle. Each small improvement to
someone’s work should need only a little more knowledge. Someone who
only ever reads a quotation and checks the total deserves an excellent
tool for that job.

You write “Tickets cost €5 each.” You use that price in a budget, then
turn part of the plan into a registration form. Later, someone asks why
you chose €5. Can you follow the price back to the reasoning, try a
different figure and explain your decision in the same notebook?

## Start here

Read [Decisions](roadmap/constraints.md) and [Now](roadmap/now.md).
Use the topic that touches the request. The studies below mix open
questions with context from earlier trials. Check the linked source
before treating a proposal as settled.

## Open questions

| When working on | Follow |
| --- | --- |
| Writing and editing | [Paragraphs, links and selections](roadmap/editing.md) · [Forms toolbar](roadmap/editing.md#forms-in-the-floating-toolbar) · [Layout and print](roadmap/layout.md) |
| JavaScript | [Console, errors and controls](roadmap/console.md) · [Calculations and document access](roadmap/calculations.md) · [Modules and navigation](roadmap/code.md) |
| Presentation | [View architecture and The DS style guide](notebook-views.md) |
| Data | [Define a type](roadmap/values.md#define-a-type-while-writing) · [Names and validation](roadmap/values.md) · [Tables and cell explanations](roadmap/tables.md) · [Views and placements](roadmap/views.md) |
| Extending Notebook | [System notebooks and Table](roadmap/systems.md) · [Actions and stale edits](roadmap/development.md) |
| Private services | [Secrets and APIs](roadmap/secrets.md) · [Stock portfolio](roadmap/demos.md#a-stock-portfolio) · [Certified calculations](roadmap/publishing.md#certified-calculations-as-a-service) |
| Active reading | [Private margin notes](roadmap/links.md#keep-private-notes-on-any-notebook) · [Reading alongside a personal notebook](roadmap/links.md#read-alongside-a-personal-notebook) |
| Reusing work | [Notebook as an index](roadmap/links.md#use-a-notebook-as-an-index) · [Linked notebooks and passages](roadmap/links.md) · [Provenance and corrections](roadmap/provenance.md) |
| History | [Undo, Redo and recovery](roadmap/history.md) · [Compare, branch and merge](roadmap/versions.md) |
| Exchange | [Files, identity and templates](roadmap/distribution.md) · [Collaboration and review](roadmap/collaboration.md) · [Publishing and commercialisation](roadmap/publishing.md) |
| Delivery | [Startup, installation and offline use](roadmap/startup.md) · [Workbench and Knowledge Centre](roadmap/workbench.md) |
| Security | [Sensitive work](roadmap/security.md#when-working-on-a-sensitive-area) · [Independent OWASP architecture review](roadmap/security.md#independent-owasp-architecture-review) |
| Planning | [Purpose](roadmap/direction.md) · [Demos and architecture](roadmap/demos.md) · [How we decide](roadmap/decisions.md) · [Independent review](independent-design-review.md) |

## Archive

Look here when tracing evidence. [Research status](cobalt-research-status.md)
links the cycle records and reader questions. [Demo milestones](roadmap/milestones.md)
preserve the earlier sequence through cycle 474. The [research trail](roadmap/trail.md)
collects sources.

## Keeping it short

Keep Now to one page and decisions to two. Replace finished work with
the next question. Move resolved experiments to research status or link
their Spiral records. Leave only the remaining question and the context
needed to test it in the topic. Add a constraint only when Auke confirms
a decision, with a link to the source.

<details>
<summary>Earlier section links for citations in Spiral records</summary>

**Purpose and design principles**

#### [From writing to programming](roadmap/direction.md#from-writing-to-programming)

#### [From a household budget to a scientific paper](roadmap/direction.md#from-a-household-budget-to-a-scientific-paper)

#### [Direction](roadmap/direction.md#direction)

#### [Question inherited assumptions](roadmap/direction.md#question-inherited-assumptions)

#### [What should feel familiar in Cobalt?](roadmap/direction.md#what-should-feel-familiar-in-cobalt)

#### [How does the work change character?](roadmap/direction.md#how-does-the-work-change-character)

#### [Where we are starting](roadmap/direction.md#where-we-are-starting)

#### [First experiments](roadmap/direction.md#first-experiments)

**Console, diagnostics and interactive functions**

#### [Try this in a contextual console](roadmap/console.md#try-this-in-a-contextual-console)

#### [Could the conversation itself be a notebook?](roadmap/console.md#could-the-conversation-itself-be-a-notebook)

#### [Interactive functions](roadmap/console.md#interactive-functions)

#### [What does this control do?](roadmap/console.md#what-does-this-control-do)

#### [Where does the author still need Cobalt’s developers?](roadmap/console.md#where-does-the-author-still-need-cobalts-developers)

#### [Explain a failed calculation in Inspector](roadmap/console.md#explain-a-failed-calculation-in-inspector)

#### [Follow a figure to its inputs](roadmap/console.md#follow-a-figure-to-its-inputs)

**Developing Notebook and checking edits**

#### [Develop Cobalt with Cobalt](roadmap/development.md#develop-cobalt-with-cobalt)

#### [How can a caller tell whether an edit still applies?](roadmap/development.md#how-can-a-caller-tell-whether-an-edit-still-applies)

**Solid Workbench and the Knowledge Centre**

#### [Muze Knowledge Centre](roadmap/workbench.md#muze-knowledge-centre)

#### [A first notebook for Solid Workbench](roadmap/workbench.md#a-first-notebook-for-solid-workbench)

#### [Align Notebook with Solid Workbench](roadmap/workbench.md#align-notebook-with-solid-workbench)

#### [Review Notebook against WP8 and Solid Design](roadmap/workbench.md#review-notebook-against-wp8-and-solid-design)

#### [Workbench follow-ups after cycle 160](roadmap/workbench.md#workbench-follow-ups-after-cycle-160)

#### [Browsing all articles](roadmap/workbench.md#browsing-all-articles)

#### [Adding a quality check in a notebook](roadmap/workbench.md#adding-a-quality-check-in-a-notebook)

#### [Can a project teach Muze something?](roadmap/workbench.md#can-a-project-teach-muze-something)

#### [Where we begin](roadmap/workbench.md#where-we-begin)

**Identity, files and templates**

#### [Who decides whether this is the same notebook?](roadmap/distribution.md#who-decides-whether-this-is-the-same-notebook)

#### [One notebook, one resource](roadmap/distribution.md#one-notebook-one-resource)

#### [Use, learn and borrow](roadmap/distribution.md#use-learn-and-borrow)

#### [What should a saved copy include?](roadmap/distribution.md#what-should-a-saved-copy-include)

#### [Can the notebook open as a web page?](roadmap/distribution.md#can-the-notebook-open-as-a-web-page)

#### [Every new notebook starts from a template](roadmap/distribution.md#every-new-notebook-starts-from-a-template)

**Demos and architecture review**

#### [From a blank page to a working notebook](roadmap/demos.md#from-a-blank-page-to-a-working-notebook)

#### [Independent design review](roadmap/demos.md#independent-design-review)

#### [Architecture review after the working demo](roadmap/demos.md#architecture-review-after-the-working-demo)

**Borrowing, provenance and corrections**

#### [Can a language live entirely in a linked notebook?](roadmap/provenance.md#can-a-language-live-entirely-in-a-linked-notebook)

#### [Explore and prune the provenance chain](roadmap/provenance.md#explore-and-prune-the-provenance-chain)

#### [Provable provenance](roadmap/provenance.md#provable-provenance)

#### [Who needs to know about a correction?](roadmap/provenance.md#who-needs-to-know-about-a-correction)

#### [Where would you look for a copy?](roadmap/provenance.md#where-would-you-look-for-a-copy)

**Startup, installation and optional blocks**

#### [Load block types when a writer needs them](roadmap/startup.md#load-block-types-when-a-writer-needs-them)

#### [Load History and the inspector on demand](roadmap/startup.md#load-history-and-the-inspector-on-demand)

#### [Install Cobalt Notebook as a PWA](roadmap/startup.md#install-cobalt-notebook-as-a-pwa)

#### [Run Cobalt Notebook on Windows, Linux and macOS](roadmap/startup.md#run-cobalt-notebook-on-windows-linux-and-macos)

#### [Keyboard shortcuts for blocks and contacts](roadmap/startup.md#keyboard-shortcuts-for-blocks-and-contacts)

#### [Optional blocks and front matter](roadmap/startup.md#optional-blocks-and-front-matter)

#### [Restore icons in a new offline tab](roadmap/startup.md#restore-icons-in-a-new-offline-tab)

**Page layout, templates and print**

#### [Zoom fixed pages when the window changes](roadmap/layout.md#zoom-fixed-pages-when-the-window-changes)

#### [Typesetting a live notebook](roadmap/layout.md#typesetting-a-live-notebook)

#### [Can someone else design the whole interface?](roadmap/layout.md#can-someone-else-design-the-whole-interface)

#### [Page layouts and linked panes](roadmap/layout.md#page-layouts-and-linked-panes)

#### [Change document settings directly and undo them](roadmap/layout.md#change-document-settings-directly-and-undo-them)

#### [Which parts of the page belong to the author?](roadmap/layout.md#which-parts-of-the-page-belong-to-the-author)

#### [Let a template describe the flow of pages](roadmap/layout.md#let-a-template-describe-the-flow-of-pages)

#### [Edit the header and footer on the page](roadmap/layout.md#edit-the-header-and-footer-on-the-page)

#### [Compare the editor, PDF and paper](roadmap/layout.md#compare-the-editor-pdf-and-paper)

**Paragraphs, links and inline editing**

#### [When should actions sit inline or in a button bar?](roadmap/editing.md#when-should-actions-sit-inline-or-in-a-button-bar)

#### [Which distinctions earn a place in the system?](roadmap/editing.md#which-distinctions-earn-a-place-in-the-system)

#### [Paragraph breaks and cursor positions](roadmap/editing.md#paragraph-breaks-and-cursor-positions)

#### [What should a link to a paragraph follow?](roadmap/editing.md#what-should-a-link-to-a-paragraph-follow)

#### [When does an empty paragraph need an identity?](roadmap/editing.md#when-does-an-empty-paragraph-need-an-identity)

#### [Leave empty blocks blank](roadmap/editing.md#leave-empty-blocks-blank)

#### [Cut a selection across a computed value](roadmap/editing.md#cut-a-selection-across-a-computed-value)

#### [Move the cursor across an inline value](roadmap/editing.md#move-the-cursor-across-an-inline-value)

#### [Select an inline embed from the keyboard](roadmap/editing.md#select-an-inline-embed-from-the-keyboard)

**Calculations and the document in JavaScript**

#### [1. Keep that calculation working](roadmap/calculations.md#1-keep-that-calculation-working)

#### [Reactive calculations](roadmap/calculations.md#reactive-calculations)

#### [The current notebook in JavaScript](roadmap/calculations.md#the-current-notebook-in-javascript)

#### [Could a notebook read itself?](roadmap/calculations.md#could-a-notebook-read-itself)

#### [Should local calculations run when a notebook opens?](roadmap/calculations.md#should-local-calculations-run-when-a-notebook-opens)

#### [What does an explicit linked call authorize?](roadmap/calculations.md#what-does-an-explicit-linked-call-authorize)

**Modules, code navigation and reuse**

#### [Code blocks are optional](roadmap/code.md#code-blocks-are-optional)

#### [Can modules make a large notebook easier to navigate?](roadmap/code.md#can-modules-make-a-large-notebook-easier-to-navigate)

#### [Write a complete JavaScript module in a notebook](roadmap/code.md#write-a-complete-javascript-module-in-a-notebook)

#### [Explain a definition without surrounding prose](roadmap/code.md#explain-a-definition-without-surrounding-prose)

#### [What can this notebook do and can I build on it?](roadmap/code.md#what-can-this-notebook-do-and-can-i-build-on-it)

#### [Where is this definition used?](roadmap/code.md#where-is-this-definition-used)

#### [Is anything missing or unused?](roadmap/code.md#is-anything-missing-or-unused)

#### [Can I review just the code that changed in a linked notebook?](roadmap/code.md#can-i-review-just-the-code-that-changed-in-a-linked-notebook)

#### [Reading calculation code](roadmap/code.md#reading-calculation-code)

#### [Switch between a feature and a layer](roadmap/code.md#switch-between-a-feature-and-a-layer)

**Naming, editing and validating values**

#### [Which types can a named value have?](roadmap/values.md#which-types-can-a-named-value-have)

#### [Names and labels](roadmap/values.md#names-and-labels)

#### [Can I rename a value or function and keep its uses working?](roadmap/values.md#can-i-rename-a-value-or-function-and-keep-its-uses-working)

#### [Autocomplete in calculations](roadmap/values.md#autocomplete-in-calculations)

#### [Describe and validate a marked value](roadmap/values.md#describe-and-validate-a-marked-value)

#### [Check a column against another value in the row](roadmap/values.md#check-a-column-against-another-value-in-the-row)

#### [Edit one named value in several places](roadmap/values.md#edit-one-named-value-in-several-places)

**Views, placements and inspecting results**

#### [How should a value appear?](roadmap/views.md#how-should-a-value-appear)

#### [One value, several views](roadmap/views.md#one-value-several-views)

#### [Can a notebook make an interface for the question at hand?](roadmap/views.md#can-a-notebook-make-an-interface-for-the-question-at-hand)

#### [Insert a calculated result as a block](roadmap/views.md#insert-a-calculated-result-as-a-block)

#### [Show the result with or without code](roadmap/views.md#show-the-result-with-or-without-code)

#### [Inspect an object](roadmap/views.md#inspect-an-object)

**Tables, cell explanations and data sources**

#### [Lists and records as named values](roadmap/tables.md#lists-and-records-as-named-values)

#### [From a document table to a spreadsheet](roadmap/tables.md#from-a-document-table-to-a-spreadsheet)

#### [Table styles](roadmap/tables.md#table-styles)

#### [Can a report use another notebook’s table?](roadmap/tables.md#can-a-report-use-another-notebooks-table)

#### [Inspect a calculated cell](roadmap/tables.md#inspect-a-calculated-cell)

#### [How much checking does a calculation need?](roadmap/tables.md#how-much-checking-does-a-calculation-need)

#### [Business rules and invariants](roadmap/tables.md#business-rules-and-invariants)

#### [Typed table cells and inline calculations](roadmap/tables.md#typed-table-cells-and-inline-calculations)

#### [Data-driven notebooks](roadmap/tables.md#data-driven-notebooks)

#### [Can a notebook query a service I approve?](roadmap/tables.md#can-a-notebook-query-a-service-i-approve)

**Recovering a thought, Undo and Redo**

#### [2. Recover the thought that changed my mind](roadmap/history.md#2-recover-the-thought-that-changed-my-mind)

#### [Scrub notebook history](roadmap/history.md#scrub-notebook-history)

#### [Can I undo several changes without reopening the menu?](roadmap/history.md#can-i-undo-several-changes-without-reopening-the-menu)

#### [Which branch should Redo follow?](roadmap/history.md#which-branch-should-redo-follow)

#### [Can I find inspector changes in History?](roadmap/history.md#can-i-find-inspector-changes-in-history)

#### [What should History show by default?](roadmap/history.md#what-should-history-show-by-default)

#### [When was this step written?](roadmap/history.md#when-was-this-step-written)

**Shared passages and linked notebooks**

#### [3. Use the same passage in two places](roadmap/links.md#3-use-the-same-passage-in-two-places)

#### [Can the knowledge base itself be a notebook?](roadmap/links.md#can-the-knowledge-base-itself-be-a-notebook)

#### [Names for linked notebooks](roadmap/links.md#names-for-linked-notebooks)

#### [Importing capabilities from other notebooks](roadmap/links.md#importing-capabilities-from-other-notebooks)

**System notebooks, tools and new views**

#### [4. Lend the method and add an unforeseen operation](roadmap/systems.md#4-lend-the-method-and-add-an-unforeseen-operation)

#### [Can a notebook become a SimplyFlow web app?](roadmap/systems.md#can-a-notebook-become-a-simplyflow-web-app)

#### [Programming with system notebooks](roadmap/systems.md#programming-with-system-notebooks)

#### [What can we learn from Glamorous Toolkit?](roadmap/systems.md#what-can-we-learn-from-glamorous-toolkit)

#### [Discover a third use](roadmap/systems.md#discover-a-third-use)

#### [Can Style Guide define the Component block?](roadmap/systems.md#can-style-guide-define-the-component-block)

#### [Can a notebook define the table view used by Notebook itself?](roadmap/systems.md#can-a-notebook-define-the-table-view-used-by-notebook-itself)

#### [Editing an unforeseen view](roadmap/systems.md#editing-an-unforeseen-view)

#### [Move from prose through a grid and back](roadmap/systems.md#move-from-prose-through-a-grid-and-back)

**Comparing versions, branching and merging**

#### [Compare two versions while writing](roadmap/versions.md#compare-two-versions-while-writing)

#### [Finding a change and navigating the reference](roadmap/versions.md#finding-a-change-and-navigating-the-reference)

#### [Should two tracks meet again?](roadmap/versions.md#should-two-tracks-meet-again)

#### [Can I merge a returned notebook copy?](roadmap/versions.md#can-i-merge-a-returned-notebook-copy)

**Sharing, collaboration and editorial review**

#### [Share a whole notebook](roadmap/collaboration.md#share-a-whole-notebook)

#### [Can we collaborate without agreeing on one version?](roadmap/collaboration.md#can-we-collaborate-without-agreeing-on-one-version)

#### [Could Help be a Cobalt notebook?](roadmap/collaboration.md#could-help-be-a-cobalt-notebook)

#### [How can a newcomer tell what will happen?](roadmap/collaboration.md#how-can-a-newcomer-tell-what-will-happen)

#### [Whose work am I continuing?](roadmap/collaboration.md#whose-work-am-i-continuing)

#### [How should a Solid inbox work across devices?](roadmap/collaboration.md#how-should-a-solid-inbox-work-across-devices)

#### [Can a conversation explain a revision?](roadmap/collaboration.md#can-a-conversation-explain-a-revision)

#### [When is a revision ready for editorial approval?](roadmap/collaboration.md#when-is-a-revision-ready-for-editorial-approval)

#### [Why did the same lesson get a different review?](roadmap/collaboration.md#why-did-the-same-lesson-get-a-different-review)

#### [Does this history help or hinder collaborative editing?](roadmap/collaboration.md#does-this-history-help-or-hinder-collaborative-editing)

**Publishing articles, forms and programs**

#### [Which history travels with a published notebook?](roadmap/publishing.md#which-history-travels-with-a-published-notebook)

#### [Can Muze publish an article and keep the working notebook?](roadmap/publishing.md#can-muze-publish-an-article-and-keep-the-working-notebook)

#### [5. Publish a form from a private document](roadmap/publishing.md#5-publish-a-form-from-a-private-document)

#### [Can we publish a program from a notebook?](roadmap/publishing.md#can-we-publish-a-program-from-a-notebook)

#### [Commercialisation](roadmap/publishing.md#commercialisation)

**Planning and evaluating a study**

#### [How we decide](roadmap/decisions.md#how-we-decide)

#### [Outside review for cycle planning](roadmap/decisions.md#outside-review-for-cycle-planning)

**Sources and research trail**

#### [Research trail](roadmap/trail.md#research-trail)

**Demo milestones and earlier priorities**

#### [Next cycle independent design review](roadmap/demos.md#independent-design-review)

</details>
