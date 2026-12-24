# System notebooks, tools and new views

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## 4. Lend the method and add an unforeseen operation

**Can another person make the environment do something we left out?**

Run the existing [handoff study][handoff] before expanding it. A reviewer
borrows a writer's comparison, adapts it to show what was tested and sends
the variation back. Check the exported data for private references, labels,
examples and settings. Compare the effort with written instructions.

Then freeze the editor and ask someone else to choose a new operation.
Allow them to use AI to find, combine or implement what they need.
Distinguish rearranging built-in features from introducing new behaviour.
Try replacing the provider and reopening without it.

**Decision.** Record what the contributor could do independently, what
required a private API or a change to the editor, and what stayed useful
after removal. Promote an agreement into shared infrastructure only when
independent uses show what they actually need in common.

## Can a notebook become a SimplyFlow web app?

[Maintainer question, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-273.md).
Take the project quotation notebook. Could its author turn it into a
working quotation app that cooperates fully with Solid Workbench?
Try choosing a customer in Contacts, editing line items, saving the
quotation through Files and reopening it from the workspace.

- Map named values, computations and functions to SimplyFlow data,
  actions and commands. Try a SimplyFlow model for sorting and filtering
  line items while preserving their identities. Can the author arrange
  editable views and change the calculation back in the notebook?
- Try launching the app independently and from Workbench. Test both
  requesting and offering capabilities, opening a specific quotation,
  returning the result, shared preferences, offline edits and reconnect.
- Let a second person use the app with their own data. Inspect what
  code, assets, data and permissions it needs. Keep private notebook
  history and the author's grants out of the app. What must be reviewed
  when a new notebook revision changes the app?

Compare with [publishing a form](publishing.md#5-publish-a-form-from-a-private-document).
Where does the author first need to understand application development?

## Write Cobalt in Cobalt

[Maintainer proposal, 22 December](../../.spiral/sources/SRC-20261222-8K23W-490.md).
How much of Cobalt can we move into notebooks? Start with the
[Table view](#can-a-notebook-define-the-table-view-used-by-notebook-itself).
Read, edit, compare revisions and share a system notebook just like
any other notebook. What changes is where its own code runs. Once
enabled as part of Cobalt, it runs in the browser’s native JavaScript
engine with all the privileges available to the app.

**Standard JavaScript modules.** [Webstrates discussion](trail.md#webstrates).
Support a module as a system notebook format. Try developing and testing
the same Table module in Cobalt and an external editor with Git, npm,
npx and editor plugins. Can a developer move between them without
maintaining two sources? Keep permission to run privileged code explicit.

**Reactive updates.** Use SimplyFlow and Solid Workbench to update all
affected results when data or code changes. Replace a running Table
view during an edit, then undo the replacement. Check the active revision,
the unfinished edit and whether an old event handler still fires.

**Adding a system notebook.** Try opening a colleague’s Table notebook
to read its code. Separately, choose to add it to Cobalt. Before any
privileged code runs, show the source and revision and warn the reader
in concrete terms.

> Add this system notebook to Cobalt? Its code can read and change
> other work open in Cobalt and send data over the network. Only add
> code you trust.

Can the reader decline and continue inspecting the notebook? Try
approving one revision, then receiving an update or editing it locally.
How should someone review the change before enabling the new code?

**Dependencies and startup.** Let a notebook declare which system
notebooks it needs using the [existing import proposal](links.md#importing-capabilities-from-other-notebooks).
A declaration requests a dependency. Only the user can enable it.
Try three cases with Table installed locally.

1. Open a letter without tables. Leave Table unloaded.
2. Open the weekend report. Load Table and its required dependencies
   on demand. Keep the report’s own calculations isolated, even when
   Table displays their results.
3. Mark Table as **core** for this user. Load it at every startup,
   even for the letter. Remove it from core and repeat the first test.

Compare startup cost with [optional blocks](startup.md#load-block-types-when-a-writer-needs-them).
Try a missing dependency offline, a dependency cycle and a broken core
notebook. Can the reader still open their work, see what is unavailable
and start Cobalt with extensions disabled to repair the problem?
Record what code must remain outside notebooks to make that possible.

## What must still work when all the notebooks fail?

[Claude’s suggested tests](../../.spiral/sources/SRC-20261222-8K23W-491.md).
Distinguish the **built-in core** needed for recovery from the **core
notebooks** a user chooses to load at startup. Try starting offline
with every system notebook missing or broken. Open a notebook, read it,
edit plain text, undo the edit and restore a working revision without
running the broken code. Check that unfamiliar blocks survive.

**Safe mode.** Check a URL parameter before loading any system notebook,
including user-selected core notebooks. Provide a bookmarklet that
reopens the same document with that parameter. Test the direct URL
even when the editor cannot start. Opening in safe mode should leave
the saved document and startup choices intact.

Try moving work out of the host in order of the authority it needs.

1. **Share a calculation.** Replace the [two copies of `arithmetic`](../../demos/README.md#the-rehearsal-plan)
   with links to one pinned revision of an ordinary notebook. Change
   `×` to `times` once. Let the rehearsal adopt the update while the
   weekend stays reproducible. Then update the weekend without copying
   code. Can both still explain their results offline?
2. **Describe a read-only view.** Try Table with entered and computed
   records. Reuse the same view description for a History summary.
   What can ordinary notebook code describe without browser privileges?
   Identify which rendering operations actually need a trusted provider.
3. **Propose a cell edit.** Identify the source row and field independently
   of display order. Have the receiving action [check the draft and step](development.md#how-can-a-caller-tell-whether-an-edit-still-applies)
   when applying the proposal. Delay it, edit the draft and verify refusal.
   For an aggregate, open the inputs instead of guessing where to write.

After each trial, list the host rules removed, the general operations
added and any special cases left behind. Measure cold loading separately.
Can a second notebook use the same operations without changing the host?
Check the [independent review’s reuse test](../independent-design-review.md#the-programmers-task).

## Editors supplied by system notebooks

[Auke deferred this to a later cycle](../../.spiral/sources/SRC-20261224-8K23W-657.md).
An author should be able to change an existing editor in a system
notebook or supply another editor from a separate system notebook.
Today Types chooses among HTML, CSS, JSON and Text in Cobalt.

A possible first trial is to use the same source with two editors.
How does the author decide to trust an editor? If it disappears,
can the author still read and edit the original source safely?

## Programming with system notebooks

**Can I try a calculation someone sends me without giving their code
access to my other work?**

[Maintainer proposal, 15 December 2026](../../.spiral/sources/SRC-20261215-8K23W-135.md).
Let the writer choose a system notebook that supplies a compiler or
interpreter, standard libraries and runnable examples. Can people inspect,
adapt and share the language itself as they would any other notebook?
Try WebAssembly (Wasm) for an interpreter such as QuickJS and, where
useful, as a compilation target. Let Cobalt mediate access to browser
capabilities for programs written in every language, including JavaScript.
The [privileged interpreter](#write-cobalt-in-cobalt) runs as part of
Cobalt. The ordinary program it interprets stays isolated.

1. **Borrow the [ticket budget](calculations.md#1-keep-that-calculation-working).**
   Read the prose, program and last recorded result without downloading
   a runtime or running code. Choose to run it with just the named
   inputs. Try the existing formula language and JavaScript in separate
   system notebooks. Do both give €250, then €150 with 20 free places?
   Change the price offline with a locally supplied language. Repeat
   with an optional language that is missing on a second device. Can
   the reader tell when the recorded result is out of date?
2. **Choose what to allow.** In a [shared event plan](collaboration.md#share-a-whole-notebook),
   let a program count guests. Can the organiser allow this once, for
   this document or across documents, then inspect and revoke the grant?
   Try disclosing the count alone. Separately request the names, an edit
   to the plan and permission to send data to a destination. Check what
   can leave the notebook when permissions combine. Refuse each request
   and check that the budget still works.
3. **Change the code.** Keep grants local to the person who made them.
   Choosing a language gives no program permission to read private data.
   Try a borrowed copy, a revised program and a changed library or
   compiler. Which grants, if any, should survive? Trace a changed result
   back to the inputs, program and system notebook revisions. Test the
   same isolation for locally written code. Limit memory and execution
   time and check that stopping a runaway program preserves the draft.

**What does isolation cost?** A local Node 24 probe with QuickJS/Wasm
0.32.0 took about 26 ms to load and run the first formula from disk and
1.7 µs per repeat. Summing 10,000 numbers took 0.57 ms against 0.009 ms
in native JavaScript, or 1.96 ms including a copy through JSON. The
browser runtime and loader added about 246 KB gzipped. Repeat in a phone
browser. Measure time to read, first run over a slow connection, offline
restart and feedback while editing. Compare passing values in batches
with repeated calls across the boundary.

**Decision.** Can a reader predict what a borrowed program can do and
verify that refusing access works? Ask an independent contributor to add
a third language without changing Cobalt. Record which primitives they
needed and where isolation or delay got in the way.

## What can we learn from Glamorous Toolkit?

[Future study proposed by the maintainer](../../.spiral/sources/SRC-20261214-8K23W-91.md).
Explore [Glamorous Toolkit](https://gtoolkit.com/) hands-on. Which of
its ideas about making tools while investigating a question would help
someone who came to Notebook to write?

Try the same question in both environments. *Why did the event surplus
fall by €100 when attendance stayed the same?*

1. **Start with the result.** Study how the [Inspector][gt-inspector]
   offers views, searches and actions for the object at hand. In
   Notebook, select the total. Can the organiser follow it to the
   change that gave 20 visitors free entry at €5 a ticket?
2. **Make a tool for one question.** Try a [one-off analysis][gt-once]
   comparing paying visitors with total attendance across revisions.
   Is it worth making even if the organiser only uses it once?
3. **Keep the explanation alive.** Explore how [Lepiter][gt-lepiter]
   combines different editors on linked pages and how a [project
   diary][gt-diary] can become documentation. Can the organiser keep
   a runnable example beside the decision, then let a colleague try a
   different ticket price without changing the historical explanation?

Compare the effort with tracing the figures by hand. Record what the
writer could do unaided, what required programming and which ideas
fit [ordinary notebook blocks](startup.md#optional-blocks-and-front-matter).
What, if anything, would need to change in Notebook itself?

## Discover a third use

**Can two people independently invent different solutions to different
problems, and can the environment discover that together they constitute
a useful solution to a third problem?**

Let two people solve their own problems without seeing each other’s
work or knowing about the third problem. Keep the versions they made.
Ask a third person to bring a real task and say how they would recognise
a useful answer. Give Notebook access only to material each person
chooses to share. Leave the choice of tools and how to connect them to
the environment.

For a rehearsal, a photographer predicts daylight hours at a location.
A musician finds gaps shared by everyone in a rehearsal calendar. A
walking group wants a 90-minute slot when everyone can finish before
dark. Can Notebook suggest using daylight as one more constraint on
availability? Include a plausible distraction that returns the total
hours of daylight. Nine hours of light tells us little about a walk
starting at 17:00. Try a day with no suitable slot too.

Compare what Notebook discovers from examples alone, from declared
inputs and outputs, and with an assistant reading the shared explanations.
First give it the third person’s question. Then try a separate case
where the opportunity is only implicit in their notes. Can it surface
a useful suggestion without being asked to combine anything?

**Decision.** Before running anything, can the third person inspect the
proposed connection, its assumptions and both sources? Check the result
against their own examples. Record false suggestions, missed opportunities
and every hint, manual conversion or change to either original. Repeat
with independently made tools and a task chosen after they were built.
The rehearsal alone would show that a known combination works.

## Can Style Guide define the Component block?

Research note, 24 December 2026. **The DS and Muze are both style
guides.** Both need Component to author design elements. An actual
invoice uses the resulting design. Can someone edit the invoice details
and print it offline without installing the editor used to design it?

### What happens today

I tried two different failures on disposable copies of the native trial.
They exercise different parts of the implementation.

1. In two fresh Chrome contexts, open Muze. In the second, abort requests
   for `**/blocks/design.min.js`, including the worker request. Two rendered
   specimens become two unavailable blocks. The prose remains readable.
   The [loader](../../src/notebook/writing.mjs) already tolerates a missing
   editor. The preview currently lives inside that editor. The [demo
   installer](../../src/notebook/linked-views.mjs) also fetches all three
   notebooks for Muze. A pin alone does not demonstrate independence.
2. In an isolated Node process using the prepared Workbench modules,
   temporarily remove `design` from the [type registry](../../src/blocks/block-types.mjs).
   Open each seed, edit a prose paragraph, call `revise`, restore the
   registry and reopen. All original Component blocks compared equal,
   including their data. This exercises a new revision in the same graph.
   Deriving a different notebook without the registration failed in every
   case. Unknown blocks can refer back to a parent in the current graph,
   but [copying them into a new graph](../../src/blocks/blocks.mjs) is refused.
   These probes did not test arbitrary unfamiliar RDF or history compaction.

| Starting notebook | Component blocks | In a new notebook via Use as template | Reason |
| --- | ---: | ---: | --- |
| Style Guide | 2 | 2 | Cover and palette copied with the layout |
| The DS | 27 | 1 | A new Component holds just the CSS import |
| Muze | 2 | 2 | Page formats travel with the body |

The [styles-only branch](../../src/blocks/blocks.mjs) creates the import
block even before inserting an example. [Insert copy](../../demos/styleguide/design-editor.mjs)
creates another Component for the HTML and sample data. The DS offers
seven named examples. Hiding Component from the insert menu would leave
both dependencies in place.

### A boundary to try

Treat the ability to **define a component** separately from the ability
to **use a named result**. Start with the Muze signature on an invoice.

| Owner | Responsibility |
| --- | --- |
| Cobalt | Read and preserve native data, identify blocks, resolve pinned references, host SimplyFlow views and commands, enforce execution permissions, provide the Inspector surface, focus, history, undo and recovery |
| Style Guide | Define Component and its insert action, source fields, specimen, editing tools, rule navigation, diagnostics, template naming and publication of styles and examples |
| The DS | Use a particular Component definition while editing. Offer the ordered public CSS, named HTML, supported data fields and required assets at a kept revision |
| Muze | Use Component from Style Guide and the design elements from The DS. Author the Muze signature, brand overrides and invoice layout |
| Invoice | Use the Muze invoice layout and rendered signature. Keep customer, line items and amounts editable as document data |

Try two independent links into Muze. One selects the authoring tools
from Style Guide. The other selects the design elements from The DS.
This lets both guides use Component even if The DS never re-exports
it. Muze can update its authoring tools independently of its design
dependencies. A notebook's choice of paper size cannot determine which
tools it needs.

The existing Muze fixture is a proposal example. Deriving from it today
copies **Muze signature**, **Proposal actions** and the pinned link to
The DS. An invoice needs a chosen layout with placed results. Merely
hiding the Component command would still leave those authoring blocks
in the document.

**Where to put the code.** Try an ordinary JavaScript module with
SimplyFlow HTML, styles, named commands and actions, stored as editable
sources in Style Guide. Let each guide refer to the providing notebook,
definition identity and exact kept revision. Resolve names in the
receiving notebook. Do not register Component globally just because
Style Guide is open in another tab. Keep the module itself readable in
ordinary source blocks. It must be possible to repair a broken Component
without instantiating one.

The existing [registration](../../src/blocks/block-types.mjs) combines
storage and loading. [Insert](../../src/blocks/insert-menu.mjs), the
[document body](../../src/notebook/writing.html), [Inspector](../../src/calculation/inspector.html),
[dependency traversal](../../src/calculation/inspector.mjs), [history
labels](../../src/history/map.mjs) and [template rules](../../src/pages/formats.mjs)
also know about this type. Move each decision behind a contribution the
host can apply to the active document. Test retiring the old built-in
path as each part moves. Avoid handing a module the entire running app
merely to register a field or propose an edit.

**What travels.** At Keep, try producing a public description of the
selected results from the same sources used by preview. Include the
ordered CSS, licensed assets, named markup and field defaults. Omit
guide-only material, Inspector code, private history and grants. Keep a
native reference to the source revision for comparison and adoption.
Store the imported result locally so reopening works without the source
notebook. A source change should require rebuilding the offered result
and explicit adoption. A byte-identical result should leave consumers
untouched. Check that the generated result cannot silently get out of
step with the revision it describes.

A styles-only consumer needs a stylesheet reference at document level.
A button can then be an ordinary placement of a named view with local
values. Start with a label and no behaviour. Test static HTML and CSS
before data-bound examples. Keep preview content isolated from the
Workbench shell. A working command requires its own implementation and
authority. If an example still needs Component to render, either declare
that dependency for a deliberate import or explain why this example
cannot be offered independently. Never silently include the authoring
module. A visual snapshot alone would lose the ability to edit the label.

**How far can we go?** Try having the host interpret the editable
description first. Move a real operation next, such as finding the
definition of a CSS property. List every special case still in the host.
If direct native integration is necessary, compare an explicitly enabled
[system notebook](#write-cobalt-in-cobalt). A privileged JavaScript
module can access the host. Document scoping controls discovery and
lifetime, not security. Reading, using a template or opening an example
must never approve code. Test refusal, changed revisions, replacement,
cleanup and recovery with the provider disabled.

### Smallest decisive experiment

1. In Muze, use Component to design a signature and place it on an
   invoice layout. Create an invoice from that layout. Open it in a
   fresh installation with the chosen design assets and no Component
   provider. Edit a line item, undo, keep, reopen offline and print.
   Verify the signature and branding survive with zero Component blocks
   in the invoice, zero authoring modules in its package and no request
   for Style Guide.
2. Open Muze and the invoice side by side. Change an Inspector field
   in Style Guide and let Muze adopt it independently of The DS. The
   invoice should remain identical. Change a colour in The DS and let
   Muze adopt it. Verify the existing invoice keeps its pinned design
   while a new invoice can use the updated Muze revision.
3. Disable the provider in a guide. Edit prose, inspect the raw block data, save and
   restore the prior provider offline. Test a new copy, history recovery
   and compaction separately. Ensure keyboard and phone editing work
   throughout. Compare ordinary and privileged implementations on which
   host changes they require.

Two useful precedents are the separate editor and front-end assets in
[WordPress block metadata](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/)
and the independent startup path in [TiddlyWiki safe mode](https://tiddlywiki.com/static/SafeMode.html).
The additional test for Cobalt is whether a second author can use and
adapt the product of a tool without inheriting the tool.

## Can a notebook define the table view used by Notebook itself?

[Roadmap discussion](../../.spiral/sources/SRC-20261220-THNM9-1.md#tables-defined-by-a-notebook).
Try shipping a Table system notebook with the app from the start.
Can Ticket sales and Paying visitors use its shared code and views?
From a cell, inspect both the calculation in the report and the view
that decides how to present the answer. Follow each to its source.

Try moving one rule at a time. Start with a style and how a heading
is displayed. Then try navigation between rows, the choice between
editing and inspecting a cell, and which actions the toolbar offers.
Which rules can be ordinary functions? What must a view be able to
declare about structure, bindings, keyboard commands and focus?
Keep the sales checks and column calculations in the weekend notebook.

Try a local change to the Table notebook. Reuse its view in an unrelated
report without changing the app. Can the writer preview the effect,
pin a revision, switch back and undo a data edit independently? Compare
a shared view with a private variant. Record what still needs special
handling in the host and why. Use the [independent review's reuse test](../independent-design-review.md#the-programmers-task)
and the [cleanup discussion](demos.md#architecture-review-after-the-working-demo) as starting points.

Test the smallest host that can open the Table notebook itself with
its view missing, broken or disabled. Keep a plain way to inspect and
repair it without a working table. Check cold offline use, a keyboard
round trip, phone editing and print. Compare a host-managed view with a
[privileged Table implementation](#write-cobalt-in-cobalt). In both
cases, referencing a view must leave ordinary notebook code without
direct DOM or network access. Compare with
[loading installed block types](startup.md#load-block-types-when-a-writer-needs-them).

## Editing an unforeseen view

Keep Notebook unchanged. Ask a contributor to supply an editable view
through [Workbench capabilities][views]. For example, put a seating plan
between the opening budget and a paragraph about the venue. Write up to
the plan, move a table, then continue typing after the plan. Repeat from
the other direction. Can someone do this on a phone and by keyboard,
and tell where focus went with a screen reader?

Try treating the view as one item when selecting across it. Inside it,
let the provider decide what a selection means. Test whether a writer
can select the plan as a whole, enter it directly and leave it without
losing their place. Avoid requiring a seating plan to implement text
offsets, word selection or paragraph splitting.

Change the surrounding prose while the plan has an unfinished edit.
Check that the edit survives. Ask what Undo should affect, where the
change will be saved and whether removing the view would delete the
source. Compare a plan owned by the note with a view onto a shared plan.
Try a read-only source and an unavailable provider. The surrounding
prose and the reference must remain usable.

Record which interactions needed cooperation from the provider. Compare
with [Presenter's embedded editor][regions], which can return a draft to
its host. Keep the choice of editing surface open.

## Move from prose through a grid and back

The [Cobalt Note example][mixed] already moves between rich text, code,
an image and its caption. Its [controller][movement] remembers the
horizontal position the writer is aiming for across short lines. Preserve
that behaviour when a table or spreadsheet is in the way.

**Observed on 12 December 2026.** In a local Chrome run at 1080 × 960,
repeated Down from offset 15 in the first note passed through all three
code lines and the image, then stayed at caption offset 0. From offset 55
it reached caption offset 8 and continued into the following prose.
The [image adapter][image-adapter] uses offset 1 for both the far side of
the image and the beginning of the caption. Its last-line check rejects
both. Test both positions separately.

**[Navigation trial](../../.spiral/cycles/CYC-20261212-N7ZGG-1.md).**
[Try the study](../../README.md#move-through-an-editable-document) with a
small editable table before the last paragraph.
Approach it from above and below. Enter the nearest column on the facing
row. Move vertically through the cells and continue into prose at the
original horizontal position. Try an empty cell, a wrapped value and a
row much taller than its neighbour. Reverse direction and check the route.

Compare moving between cells with moving the caret inside a cell. In the
same cell, Left might move to the previous cell or move one character.
Can the view handle local movement and ask the notebook for help only
when leaving it? Exercise Shift+Arrow, composition, touch and keyboard
focus. Can someone tell what typing would change, including with a screen
reader? Record whether the notebook needed any knowledge of rows or cells.

**[Accepted keyboard behaviour](../../.spiral/evidence/ACC-20261212-N7ZGG-7.md).**
Let the focused view handle movement until it reaches an edge. Hand off
to the neighbour in document order, preserving the intended horizontal
position through short lines. The destination chooses where to enter.
For a table, distinguish selecting a cell from editing its contents.
The notebook does not need to understand row or column geometry.
Try this with another provider and review real IME and screen-reader use
before settling a shared interface.

**Editable column headings.** In the table implementation, let writers
edit headings in place by keyboard or touch, just as they edit cells.
Rename *Count* to *Birds seen*, return to the cells and reload. Check
that the new heading persists and screen readers announce it for the
column. If the column has a linked-data mapping, test whether the writer
can rename it while keeping its property and datatype, then deliberately
change the mapping in a separate step.

**History across views.** The maintainer expects one chronological undo
and redo history for the document, including edits inside embedded views.
In a later trial, change a cell, write a sentence and undo twice. Then
undo just the cell change while keeping the sentence. After undoing and
taking a different direction, find and recover the earlier branch. What
if the sentence refers to the previous cell value, or the shared source
has since changed? Record which consequences need review. The navigation
trial can proceed independently of this history experiment.

**[Accepted field note trial](../../.spiral/cycles/CYC-20261213-8K23W-18.md),
13 December 2026.** [Try the two counts](../../README.md#reconsider-an-edit-across-views).
A writer can reverse a cell edit while keeping a sentence that refers to
the old count. Does the writer notice the discrepancy? Following
[maintainer review](../../.spiral/sources/SRC-20261213-8K23W-24.md), Reopen
moves to the original step. An edit there creates a new branch. Can they recover
both explanations after a branch, a revision and compaction? The
[automated observations](../../.spiral/evidence/EVD-20261213-8K23W-22.md)
document recovery. The [maintainer accepted the full trial](../../.spiral/evidence/ACC-20261213-8K23W-28.md).
How other writers understand those choices remains open. The later
[merge study](versions.md#should-two-tracks-meet-again) tested paragraph identity
in the opening and closing prose.

[handoff]: ../cobalt-handoff-study.zip
[views]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/design/solid-workbench-embedded-app-views-design.md
[regions]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/presenter/src/components/regions.mjs
[mixed]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/example-app/notebook.html
[movement]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/notebook/src/notebook.ts
[image-adapter]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/image-note/src/index.ts#L222-L247
[gt-inspector]: https://book.gtoolkit.com/what-is-glamorous-toolkit--2tbpqa98apus4jnjk6bt9r8k8
[gt-once]: https://book.gtoolkit.com/throwaway-analysis-tool-98p0539szb7yufog2o59b7pf9
[gt-lepiter]: https://book.gtoolkit.com/lepiter--a-single-starting-point-for-scrip-2sslgxkw1agkq7liw4heoqycp
[gt-diary]: https://book.gtoolkit.com/project-diary-dyquv1ad359wsnwasp6hwkgcj
