# Cobalt Notebook research roadmap

> Enhance our shared ability to think, human and AI alike.
>
> What if you could start by writing and never have to leave to build something?
>
> At every point along the way, can you stop learning and still have
> useful, complete software?

**[From writing to programming](#from-writing-to-programming)** · The
gentle slope is a standing design principle. Each small improvement to
someone’s work should need only a little more knowledge. Someone who
only ever reads a quotation and checks the total deserves an excellent
tool for that job.

You write “Tickets cost €5 each.” You use that price in a budget, then
turn part of the plan into a registration form. Later, someone asks why
you chose €5. Can you follow the price back to the reasoning, try a
different figure and explain your decision in the same notebook?

*21 December 2026 · [Research status](cobalt-research-status.md) · [Cycle 329 accepted](../.spiral/evidence/ACC-20261219-8K23W-382.md) · [Tables as data and views](../README.md#write-a-table-and-inspect-its-data) · [Print follow-up](#compare-the-editor-pdf-and-paper)*

**[Review accepted](../.spiral/evidence/ACC-20261219-8K23W-390.md)** · [What does €540 mean?](independent-design-review.md) · [Cycle 385](#independent-design-review) · [Claude’s outside review](#outside-review-for-cycle-planning)

**[Cycle 391 accepted](../.spiral/evidence/ACC-20261219-8K23W-399.md)** · [The €540 weekend](../demos/README.md).
The report explains two ways to earn €540 and withholds receipts
when a count is missing. Adding Sunday worked. Readers can now
[trace Saturday’s €240](#inspect-a-calculated-cell) through 48 paid
admissions to 60 visits and 12 free places.

**[The rehearsal plan](../demos/README.md#the-rehearsal-plan)** uses
the same [editable explanations](../.spiral/evidence/ACC-20261220-THNM9-8.md).
The [Inspector](../.spiral/evidence/ACC-20261220-THNM9-13.md) lets a reader
follow and edit a definition. [Folding shared inputs](../.spiral/evidence/ACC-20261220-THNM9-18.md)
now gives the same result whichever route the reader took.

**[Cycle 400 accepted](../.spiral/evidence/ACC-20261221-8K23W-410.md)**.
We removed the decorative calculation marker. The wider
[print review](#which-parts-of-the-page-belong-to-the-author) remains open.

**[Cycle 414 accepted](../.spiral/evidence/ACC-20261221-8K23W-419.md) · [Develop Cobalt with Cobalt](#develop-cobalt-with-cobalt).**
[The missing branch](../demos/README.md#the-missing-branch) records a
change of mind in four revisions. A direct caller reproduced a prose
edit and also overwrote newer work with a stale request.
[How can a caller tell whether an edit still applies?](#how-can-a-caller-tell-whether-an-edit-still-applies)

**[Cycle 422 accepted](../.spiral/evidence/ACC-20261221-8K23W-450.md) · [A quotation I can question](independent-design-review.md#three-demos-in-order).**
The [workshop quotation](../demos/README.md#workshop-quotation) lets a
reader try a different rate in a private copy and keep the original offer.
The client letter can adopt a newer template design without changing its
wording or fee. Compare with the curriculum review before generalising.

**[Cycle 452 accepted](../.spiral/evidence/ACC-20261221-8K23W-463.md) · [Could a notebook read itself?](#could-a-notebook-read-itself)**
[Harbour voices](../demos/README.md#harbour-voices) builds a contents
table, follows a rate to two passages and lists its own functions.

**[Cycle 465 accepted](../.spiral/evidence/ACC-20261221-8K23W-473.md) · [Where am I?](cobalt-placement-context.md#where-am-i-in-this-document)**
The [field guide](../demos/README.md#harbour-voices-field-guide) numbers
two appearances of one table and uses the pinned template’s footer
function with the guide’s customer, section and page. Compare the
continuous revision with the two-page version.

**[Cycle 474 accepted](../.spiral/evidence/ACC-20261222-8K23W-486.md) · [Try this](#try-this-in-a-contextual-console)**
[Compare the rate and hours reports](cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
without editing the offer. Can a reader find the trial and tell which
answer will survive closing it?

**Priority while building demos.** [Carry the known technical debt](../.spiral/sources/SRC-20261219-8K23W-384.md)
until several different notebooks are working. Use the design review to
choose what the demos should test. Defer broad refactoring, including
splitting the sidebars into separate apps, until we can compare the demos.

**[Following the design review](../.spiral/sources/SRC-20261217-8K23W-268.md)**

1. Follow [uses of a definition](#where-is-this-definition-used) in code and prose.
2. Improve [writing around inline values](#cut-a-selection-across-a-computed-value)
   and the floating formatting toolbar.
3. Make [inspector edits visible in History](#can-i-find-inspector-changes-in-history)
   and [compare changed code](#can-i-review-just-the-code-that-changed-in-a-linked-notebook).
4. Build a [complete example](#from-a-blank-page-to-a-working-notebook)
   from a blank page through to a finished document.
5. Once several different notebooks work together as a demo,
   [review the architecture and revisit design choices](#architecture-review-after-the-working-demo).

Revisit [startup cost](#load-history-and-the-inspector-on-demand) as measurements warrant.

Years of writing have left useful thoughts scattered across files, HackMD
and abandoned projects. A passage survives in one place, the experiment it
prompted in another. Often the hardest thing to recover is why the result
changed the writer's mind.

For the first Muze trial, bring earlier guidance into today's work,
question it, try an experiment and keep what mattered. Then give the same
facilities to someone with an entirely different purpose. What can they
make without asking us to change Notebook?

[From writing to programming](#from-writing-to-programming) ·
[From a household budget to a scientific paper](#from-a-household-budget-to-a-scientific-paper) ·
[One notebook, one resource](#one-notebook-one-resource) ·
[Develop Cobalt with Cobalt](#develop-cobalt-with-cobalt) ·
[Identity and exchange](#who-decides-whether-this-is-the-same-notebook) ·
[Publication history](#which-history-travels-with-a-published-notebook) ·
[Distribution options](#what-should-a-saved-copy-include) ·
[Use, learn and borrow](#use-learn-and-borrow) ·
[Open a notebook as HTML](#can-the-notebook-open-as-a-web-page) ·
[Complete examples](#from-a-blank-page-to-a-working-notebook) ·
[WP8 and Solid Design review](#review-notebook-against-wp8-and-solid-design) ·
[Undo and Redo](#can-i-undo-several-changes-without-reopening-the-menu) ·
[Workbench follow-ups](#workbench-follow-ups-after-cycle-160) ·
[Borrowing and provenance](#explore-and-prune-the-provenance-chain) ·
[Provable provenance](#provable-provenance) ·
[Publication, corrections and privacy](#who-needs-to-know-about-a-correction) ·
[Discovery through people and organisations](#where-would-you-look-for-a-copy) ·
[Where we begin](#where-we-begin) ·
[Question inherited assumptions](#question-inherited-assumptions) ·
[Familiar conventions](#what-should-feel-familiar-in-cobalt) ·
[How work evolves](#how-does-the-work-change-character) ·
[History and inspector on demand](#load-history-and-the-inspector-on-demand) ·
[Install Notebook](#install-cobalt-notebook-as-a-pwa) ·
[Desktop executables](#run-cobalt-notebook-on-windows-linux-and-macos) ·
[Keyboard shortcuts for blocks and contacts](#keyboard-shortcuts-for-blocks-and-contacts) ·
[Blocks and front matter](#optional-blocks-and-front-matter) ·
[WYSIWYG, inspection and print](#typesetting-a-live-notebook) ·
[Notebook manifests and reuse](#what-can-this-notebook-do-and-can-i-build-on-it) ·
[First experiments](#first-experiments) ·
[Named values](#edit-one-named-value-in-several-places) ·
[JavaScript modules](#write-a-complete-javascript-module-in-a-notebook) ·
[Lists and records](#lists-and-records-as-named-values) ·
[Typed table cells and inline calculations](#typed-table-cells-and-inline-calculations) ·
[Data-driven notebooks](#data-driven-notebooks) ·
[Generate an interactive view](#can-a-notebook-make-an-interface-for-the-question-at-hand) ·
[Network access and SLO](#can-a-notebook-query-a-service-i-approve) ·
[History view](#what-should-history-show-by-default) ·
[History timestamps](#when-was-this-step-written) ·
[Scrubbing history](#scrub-notebook-history) ·
[Knowledge base](#can-the-knowledge-base-itself-be-a-notebook) ·
[Sharing notebooks](#share-a-whole-notebook) ·
[Programming with system notebooks](#programming-with-system-notebooks) ·
[Importing capabilities](#importing-capabilities-from-other-notebooks) ·
[Glamorous Toolkit](#what-can-we-learn-from-glamorous-toolkit) ·
[Collaboration](#can-we-collaborate-without-agreeing-on-one-version) ·
[Muze articles](#can-muze-publish-an-article-and-keep-the-working-notebook) ·
[Curriculum development](#why-did-the-same-lesson-get-a-different-review) ·
[Notebook as a web app](#can-a-notebook-become-a-simplyflow-web-app) ·
[Public views](#5-publish-a-form-from-a-private-document) ·
[Literate programming](#can-we-publish-a-program-from-a-notebook) ·
[Commercialisation](#commercialisation) ·
[How we decide](#how-we-decide) ·
[Research trail](#research-trail)

## From writing to programming

[Design direction, 21 December 2026](../.spiral/sources/SRC-20261221-8K23W-470.md).
Can someone become an application developer through a succession of
individually useful improvements to their everyday work?

Ask three questions of each new capability.

1. What useful task can the person finish today, even if they stop here?
2. Can they discover how it works from the part of their work they care about?
3. Can they make one change without rebuilding their work or learning
   how the whole application works?

Follow [one organiser’s work](#how-does-the-work-change-character) from
a sentence about ticket prices to a working budget and a registration
form. Let them stop, go back or borrow someone else’s solution at any
point. Watch where a small request suddenly requires a programmer.

[EuroPARC’s Buttons](cobalt-conversation-review.md#let-people-start-from-something-they-can-change)
suggests a way to test this with two people. Give a colleague a useful
control. Can they change its label, then its default, then its behaviour?
Record the first change for which they need the original author.

### Try this in a contextual console

In [Harbour voices](../demos/README.md#harbour-voices), a reader has
checked which parts of the offer depend on the hourly rate. Now they
want to ask the same question about hours. Can they start from the
report they just read?

**[Console first](../.spiral/sources/SRC-20261221-8K23W-479.md).**
[Cycle 474](../.spiral/cycles/CYC-20261221-8K23W-474.md) replaced its
early comparison dialog with a private console that stays open while
the reader works. **Try this** in Inspector opens or focuses
that same console and copies the selected code into its editable
prompt. Leave evaluation to the reader. Preserve any unfinished input.

[Put the console in Inspector](../.spiral/sources/SRC-20261222-8K23W-481.md)
so that resizing it leaves the notebook height alone. Let it follow
Inspector in the [window experiment](../.spiral/sources/SRC-20261219-8K23W-373.md).
Compare a [growing prompt](../.spiral/sources/SRC-20261222-8K23W-482.md)
with the fixed two lines. Can the reader follow the
[vertical history](../.spiral/sources/SRC-20261222-8K23W-483.md)
and recall the right expression after several similar attempts?

[Keep editing at the bottom](../.spiral/sources/SRC-20261222-8K23W-485.md).
Let the expression become part of the history with its answer beneath
it. Leave the earlier pair intact when the reader recalls code. Try
six lines of preview for long expressions. Can readers tell which code
they can edit, and find the answer when they expand a long entry?

Start with `$.reportFor("rate")`. Change one word to get
`$.reportFor("hours")`. Can someone who has never used a REPL find
**Run**, compare both answers and recover from a misspelt name?
Try Enter to run, Shift+Enter for another line and arrow keys to recall
earlier inputs. Keep a way to recall and rerun by touch. Compare hiding
the console with explicitly clearing its private session. Keep the
experiments out of the notebook’s Undo history, saves and sync.
Can the reader [inspect a row](#inspect-an-object), follow it to a
passage and [see how the function works](#where-is-this-definition-used)?

Borrow [JupyterLab’s recall of past evaluations and Wolfram’s editable
handoff from chat to code](cobalt-conversation-review.md#let-the-reader-move-between-conversation-and-code).
Return to the *Hours* call after trying *Rate*. Change it and run again.
Can the reader distinguish the earlier answer from the new one if the
notebook has changed?

Compare this with [borrowing a private copy](independent-design-review.md#3-let-readers-try-something-without-editing-the-shared-source).
Can the reader compare the answers more easily? When is a separate
copy still useful? Check that dismissing it leaves the draft, history and synced
document untouched. If the reader wants to keep something, distinguish
a fixed answer from a calculation that will follow later edits.

Keep QuickJS evaluation isolated. Start from the notebook’s definitions
and a snapshot of the relevant inputs. Opening Inspector must respect
Stop. Trying an expression must leave permissions unchanged and keep
proposed edits separate from applying them.

### Could the conversation itself be a notebook?

**Later experiment.** First test [reusable views](#interactive-functions).
Can the conversation then reuse the console’s expressions, results and
controls without a separate way to render custom interfaces?

[Auke proposed using the console for AI input](../.spiral/sources/SRC-20261222-8K23W-485.md)
when a line fails to parse as code. Can an assistant explain a missing
parenthesis and offer a corrected call the reader can recall? Compare
that with an ordinary question that happens to parse as JavaScript.
Before connecting a service, test how the reader can see and override
the destination and keep private code local. A parse error alone says
nothing about permission to share. The current console stays local.

[Design proposal](cobalt-conversation-notebook.md) ·
[Earlier research and products](cobalt-conversation-review.md) ·
[Discussion](../.spiral/sources/SRC-20261221-8K23W-478.md)

The [private comparison](cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
works. Auke questioned how someone unfamiliar with a console would
find their next step. Try opening a temporary notebook beside the offer
with the selected call and its answer. Can someone ask a question,
edit a proposed control and continue from their own edit? Compare
working alone, asking an AI and inviting a colleague.

[Why Johnny Can’t Prompt](cobalt-conversation-review.md#let-people-start-from-something-they-can-change)
raises a similar question about an empty chat box. Offer one working
example people can change without composing a prompt. Then borrow
[Data Formulator 2’s threads and AI Chains’ editable intermediate results](cobalt-conversation-review.md#make-the-point-of-departure-visible).
Let the reader change *Rate* to *Hours*, rename the prompt and ask for
a diagram. Which version did the assistant see? Does the diagram use
*Hours* and preserve the reader’s wording?

Use the [interactive function](#interactive-functions) below as a test.
Can the reader keep the tool without taking the conversation along,
or keep just the reasoning behind a change? Show separately what an
assistant would receive and what a future reader would receive.
The sidebar, console and document could offer different views of the
same work. Test that idea against the simpler selector first.

### Interactive functions

When exploring reusable views, try [explicit Cobalt fragment
results](../.spiral/sources/SRC-20261222-8K23W-481.md). Keep ordinary
strings literal, including whitespace and HTML-like text. Can the same
formatted answer appear in the notebook and the console?

Can the reader turn the working call into a control a colleague can
use without typing code? Try a labelled choice of *Rate* or *Hours*
and a **Show report** button. Let the author choose the prompt, argument,
default and where to show the answer. Keep `reportFor` callable from
ordinary code. Change the function once and check both uses.

[DynaVis and Livebook Smart Cells](cobalt-conversation-review.md#turn-a-repeated-question-into-a-control)
suggest two experiments. Let a repeated question become a reusable
control, then show the code behind it. The [tested jaqt query](cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
finds rate, hours and interviews. Ask whether the reader means numbers
mentioned in the rules or numbers read on this run. Try editing the call
beyond what the selector can express. Can the writer keep the edit?

Compare a generated control with a [view the author can edit](#can-a-notebook-make-an-interface-for-the-question-at-hand).
Can they change the wording, put two results side by side and eventually
[publish a form](#5-publish-a-form-from-a-private-document) without
rewriting the calculation? Keep each visitor’s trial inputs private.

### What does this control do?

Try inspecting the button, a keyboard shortcut and a toolbar command
without activating them. Can a reader follow the command to the
SimplyFlow action, see what arguments it receives and predict what
will change? Compare with the [same action requested by an AI](#develop-cobalt-with-cobalt).
Keep discovery separate from permission to act. Can a reader start
with [Help for that control](#could-help-be-a-cobalt-notebook) and
follow a worked example to the relevant definition?

Compare the [Workbench assistant example](cobalt-conversation-review.md#work-we-can-reuse)
with the [two stale calls](../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls).
Show which inputs would reach the assistant. Switch drafts after preview
and before delivery. Can the receiving action detect the change?

Try recording the actions that made a report, changing one argument
and replaying them in a private copy. Preview the targets and effects.
[Change the draft before replay](#how-can-a-caller-tell-whether-an-edit-still-applies).
Can the author recognise a stale target, recover and undo the result?

### Where does the author still need Cobalt’s developers?

In the [field guide](../demos/README.md#harbour-voices-field-guide),
the author can change `tableLabel(here)` and follow **Used by** to
either table. Moving the label above the table still requires editing
[Cobalt’s stylesheet](../src/tables/grid.css). Can the author follow
the caption to its view, change that design in a [Table notebook](#can-a-notebook-define-the-table-view-used-by-notebook-itself)
and reuse it in another report? Check that the data, keyboard editing
and printed result survive the change.

**[Sequence](../.spiral/sources/SRC-20261221-8K23W-472.md)
[refined on 21 December](../.spiral/sources/SRC-20261221-8K23W-479.md).**
Try the console first, then an interactive function. Reuse its view
in another notebook. Test the same approach on the Table notebook.
Return to [AI conversation](#could-the-conversation-itself-be-a-notebook)
once an answer can include a working control that the reader can edit
and keep elsewhere. Revisit the order after each trial and compare with
the [curriculum review](independent-design-review.md#three-demos-in-order)
before generalising.

## From a household budget to a scientific paper

**Aspirational goal · 20 December 2026.** A household budget, a weekend
ticket report and an executable scientific paper should feel like the
same kind of document. Can Notebook support mathematics as ambitious as
a Mathematica notebook while keeping it easy to ask
[where Saturday’s €240 came from](#inspect-a-calculated-cell)?

Imagine reading a paper that gives the kinetic energy of a moving body
as 1,000 J. Select the result to see the typeset equation *E* = ½*mv*²
and the substitution of 80 kg and 5 m/s. Follow *v* to the measurement
that supplied it. Try doubling the speed in a private copy. The energy
rises to 4,000 J, the graph updates and the published paper stays intact.

Let authors choose how to write an expression, how to evaluate it and
how to explain it to readers. A formula, a worked derivation and a graph
could be views of one calculation. Could specialists publish reusable
notebooks for mathematical notation, symbolic algebra and plotting
that readers can inspect and adapt in turn?

This is a long-term ambition. The choice of notation, rendering tools
and computation engines remains open. See the
[language research question](#can-a-language-live-entirely-in-a-linked-notebook)
for the comparison to make once several demos are working.

## Develop Cobalt with Cobalt

[Chosen on 21 December](../.spiral/sources/SRC-20261221-8K23W-415.md) ·
[Cycle 414](../.spiral/cycles/CYC-20261221-8K23W-414.md)

[The missing branch](../demos/README.md#the-missing-branch) reconstructs
[the history a publisher can leave out](#which-history-travels-with-a-published-notebook).
Read the first answer, compare Noor’s counterexample and try the final
question. Can a returning reader explain what changed our minds?

[Cycle 414 findings](../.spiral/evidence/EVD-20261221-8K23W-417.md).
Typing and a direct action produced identical content in independent
revisions with the same parent. Both survived Undo, Redo and offline
reload. Typing recorded a change to one part. The caller read internal
state, replaced the whole block list and needed a local callback to keep
a revision. A broker message cannot carry that function.

**One set of actions.** [Auke’s direction](../.spiral/sources/SRC-20261221-8K23W-413.md#source-files-the-roadmap-and-ai)
is to let an AI use the same SimplyFlow actions as other callers.
The [running app](../src/index.mjs) exposes its actions. Today
[block insertion](../src/notebook/writing.mjs) uses the active block and
[creating a value](../src/calculation/inspector.mjs) expects the Inspector
list. Find out which operations require a person to be looking at a
particular view. Keep the same validation, permission checks, attribution,
Undo and recovery regardless of who initiates an edit.

**AI co-authorship.** In the [decision experiment](../.spiral/evidence/EVD-20261221-8K23W-417.md)
both routes recorded the same WebID. Try [Auke’s proposal](../.spiral/sources/SRC-20261221-8K23W-418.md)
to follow our Git convention. Keep the human author and credit the AI
as a co-author on the revision they worked on together. Can the editor
review that credit when keeping a revision? Try accepting an AI edit,
undoing it completely and keeping only the human changes.

**Possible follow-ups.** Try a small capability over the existing
Workbench broker’s message channel. Let the app describe the operations
it offers, check the caller’s grant and target revision, then invoke the
existing action. Discovery grants no access. Try a revoked grant and a
changed selection. Compare with the [Workbench proposal](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-ai-composition-design.md#a-small-contract-for-reads-and-actions).
Use the observed gaps to decide whether a skill would help an AI discover
and use these operations. The broker interface and skill remain proposals.

### How can a caller tell whether an edit still applies?

[Two stale calls](../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls)
overwrote newer typing and copied content into a different notebook.
Checking the notebook ID, local draft ID, draft version and current
history step at the call site stopped both. The last kept revision
alone missed newer typing. The action itself still accepts stale input.

**Research the caller-side check.** Which of those four values must a
caller capture when reading? Try two drafts of the same notebook, an
edit followed by Undo, a branch switch and a reload. Include an
unchanged draft so a valid edit still succeeds exactly once.

Delay a broker message after the caller checks the draft. Change the
target before delivery. Compare checking at the caller with checking
again inside Notebook when applying the edit. Can a stale request return
a clear reason and let the caller reread and retry while preserving both
drafts, their histories and the writer’s selection?

## Muze Knowledge Centre

Our [first practical goal](../.spiral/sources/SRC-20261215-8K23W-106.md)
is to help Muze teams learn from each other across repositories. Each
project adopts parts of Spiral Developer and adapts them as it goes.
Someone starting the next project has to rediscover which parts helped
and why. Can they borrow a practice, try it under pressure and give
something useful back in the course of doing their job?

Make the centre itself [an editable notebook](#can-the-knowledge-base-itself-be-a-notebook).
Give it a central site where people **explicitly share** work and
explain why it belongs. A colleague can arrange the same material
differently. A customer can start with a collection we share together.
Adding a link grants no access. Making a private copy sends no notice
to the source or the centre.

**[First version accepted on 15 December 2026](../.spiral/evidence/ACC-20261215-8K23W-130.md).**
An article can enter the centre with only its text. Search ranks matches
by relevance and uses quality to break ties. Each reader has favourites
and up to ten suggestions. A review covers one revision. A new edit or
the passing of its review date can bring an article back to the list.
The [local checks](../.spiral/evidence/EVD-20261215-8K23W-127.md)
used three simulated readers in one browser. Does this small prompt
help a team keep guidance useful over time?

### A first notebook for Solid Workbench

[Cycle 131](../.spiral/cycles/CYC-20261215-8K23W-131.md) brings editing,
branching, comparison, links and borrowing together in a notebook a
writer can save to a Solid Pod and reopen offline from a cached copy.
Develop it in cobalt-notebook and use the integration to learn which
parts need a separate npm library. The [maintainer](../.spiral/sources/SRC-20261215-8K23W-132.md)
left sharing, inboxes, access management and sending copies for later
work in solid-workbench.

The [first trial](../.spiral/evidence/EVD-20261215-8K23W-142.md) let
the writer sign in but provided only a Markdown field. Start with Cobalt
rich text and let the writer insert other blocks. For a
[Markdown block](../.spiral/sources/SRC-20261215-8K23W-141.md), let the
writer switch between editing the source, reading the rendered result
and seeing both side by side. Can they return to the same place in
the source without adding a step to undo?

The [combined trial](../.spiral/evidence/EVD-20261215-8K23W-146.md)
now supports those three views. Try changing Markdown and then a later
paragraph. Can a writer undo only the Markdown edit and recognise both
branches when opening the file from a second device?

**[Trial accepted on 16 December 2026](../.spiral/evidence/ACC-20261216-8K23W-159.md).**
The [cleaned build](../.spiral/evidence/EVD-20261216-8K23W-156.md)
keeps the editor separate from the standalone studies. A cached draft
can reopen offline and a mixed notebook can return from a Pod with
both branches intact. Permanent integration remains open.

### Align Notebook with Solid Workbench

[Near-term follow-up requested on 16 December](../.spiral/sources/SRC-20261216-8K23W-157.md).
Plan a separate cycle after the first Notebook trial. The maintainer
found that the current editor looks out of place in Workbench. The
[study cleanup](../.spiral/evidence/EVD-20261216-8K23W-156.md) left
this question open.

Include the [collection workflow](../.spiral/sources/SRC-20261216-8K23W-158.md)
in this review. The previous Workbench Notebook normally opened on a
collection overview. The Cobalt trial opens the editor and offers a file
picker and local working copies. Compare the earlier implementation with
the [Workbench collection design](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-collections-design.md).

Can a writer start in their default collection, find a notebook by title
or category, create one without choosing a path and return to the same
view after editing? Check switching collections, adding an existing file,
opening a direct link and removing a reference while keeping the file.
Try offline edits, reconnection and opening the collection on a second
device. Distinguish locally available drafts from membership recorded in
a separate collection resource. Identify which Workbench components can
support the mixed editor and record any integration gaps.

#### Review Notebook against WP8 and Solid Design

[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-253.md).
Can a writer move from a Workbench app into Notebook and find the
commands they need without learning another set of conventions?

[Cycle 267 accepted](../.spiral/evidence/ACC-20261217-8K23W-282.md).
The trial covered the inspector and calculation
controls introduced in cycle 246. Writers can open both panels when
space permits and return to the same inspection trail after resizing.
The next sections keep the original questions for wider usability tests.
Preserve the behaviour verified in the functional review, including
keyboard focus, navigation and the distinction between inspecting
code and granting permission to run it.

Use the [Windows Phone 8 Design Library][wp8] for the original guidance
on typography, spacing, motion, navigation and command placement.
Compare the [Solid Design Notebook example][design-notebook] and its
[component guide][design-components] with the components actually
shipped in Workbench. Check where Solid Design has adapted WP8 for
the web, especially text contrast in light and dark themes.

Compare Notebook with apps already using the
[Workbench design](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-design-rollout.md).
Start on a phone. Open a file, edit rich text and Markdown, compare
revisions and save. Align the toolbar, account corner, panels, controls
and feedback with shared components. Check focus, reflow, zoom, themes
and assistive technology, then repeat on desktop.

Try creating an inline calculation, reopening it from the sentence,
following a dependency and returning to the list and the same sentence.
Check how much room the side panel leaves for reading and writing code
and how expanded code blocks fit the page. Can a reader inspect linked
code without accidentally approving it? Check the main toolbar placement for
[repeated Undo and Redo](#can-i-undo-several-changes-without-reopening-the-menu)
against the space and touch targets available on the phone command bar.

**[Consistent toolbar placement and behaviour](../.spiral/sources/SRC-20261219-8K23W-374.md).**
The wrapping controls for hidden tables in Inspector → Values are provisional.
Before repeating this pattern, compare the same tasks in a visible table
and in Inspector. Change a column type, select rows and undo a deletion.
Where do users look for the command, and where does focus return?

Start with Workbench’s bottom list commands, pane actions and single set
of controls for an embedded editor. Compare Notebook’s floating and docked
tools with those conventions on a phone and desktop. Define when each
surface applies and how it handles selection, overflow and keyboard access.
Prefer existing shared components. Document any unmet need before adding
a custom control, and check whether other apps share it.

[Try a single contextual toolbar](../.spiral/sources/SRC-20261221-8K23W-447.md)
for paragraphs and running text. Check that opening a group leaves the
main row still and that docking follows the writer between contexts.
Then explore how a notebook-defined view could contribute command groups
while the editor manages placement, focus and dismissal.

**[Try a Block subtoolbar](../.spiral/sources/SRC-20261221-8K23W-449.md).**
The **Block** button in the text toolbar opens a dialog. Try opening a
second row like **Text** and **Align**. Check block type, heading level,
indentation, style and starting a block on a new page. Keep the selection
and main row in place, both floating and docked. If the dialog stays,
fix its styling to match the shared Workbench dialogs.

**[Review the Insert value chooser](../.spiral/sources/SRC-20261219-8K23W-375.md).**
Try finding a named table among many values on a phone and by keyboard.
Can writers tell which choices insert inline and which split the passage?
Check whether a shared Workbench picker can cover typing and browsing.

**[Open Inspector in a separate window](../.spiral/sources/SRC-20261219-8K23W-373.md).**
Keep the notebook visible while inspecting or editing its sources on a
second screen. Explore a shared local draft and undo history, live updates
in both windows and returning focus when the window closes. Keep the
in-page Inspector available on phones and when a window cannot open.

**History and Inspector on opposite sides.**
[Maintainer feedback](../.spiral/sources/SRC-20261217-8K23W-268.md).
[Keep both panels open](../.spiral/sources/SRC-20261217-8K23W-276.md)
when they fit beside the page. Narrow the window and try History and
Inspect over the notebook. Can the writer reopen a panel from a floating
control without losing their place? Check the separate
[overlapping command bars](../.spiral/sources/SRC-20261217-8K23W-280.md) and
[long titles beside the account controls](../.spiral/sources/SRC-20261217-8K23W-278.md).

**Align stacked code on narrow screens.**
[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-264.md).
Follow a function call with the inspector narrow enough to stack the
two code views. Align the gutters and the start of the code in the
read-only caller and the callee below it. Check both an editable local
function and a read-only function from a linked notebook. Repeat with
larger text and a warning in the gutter.

**Scrolling floating toolbar with collapsible subtoolbars.**
[Maintainer proposal, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-261.md).
Keep each toolbar row on one line. When its commands no longer fit,
let the row scroll horizontally. Reuse the inspector's
[mouse drag gesture](../.spiral/sources/SRC-20261217-8K23W-277.md)
on overflowing rows. Verify that dragging preserves the selection and
releasing the mouse does not apply formatting. Give each subtoolbar a toggle button
in the row immediately above it. The button should show and announce
whether the subtoolbar is expanded.

Start with the [existing designs Auke identified](../.spiral/sources/SRC-20261217-8K23W-262.md).
Review SimplyEdit’s [mouse and touch scrolling](https://gitlab.muze.nl/muze/simple-edit/-/blob/43d32ca75f74dd4b171022d2505bb94bc9c50bbe/simply/plugin.toolbar-scroll.html)
and [Text, Style, Align and Insert toggles](https://gitlab.muze.nl/muze/simple-edit/-/blob/43d32ca75f74dd4b171022d2505bb94bc9c50bbe/simply/toolbar.simply-text.html).
Trace the [earlier SimplyFlow toolbar](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/packages/edit/src/toolbars.mjs)
through to its [selection and keyboard behaviour](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/docs/reference/edit.md#toolbar-behavior)
and [expandable Link subtoolbar](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/packages/simplyedit/src/toolbar.mjs).
Check which behaviours Notebook can reuse through the editor API and
which still need work for narrow screens.

On a narrow screen, select text, scroll to a toggle, expand its
subtoolbar and apply formatting. Check that the selection survives,
keyboard focus scrolls into view and collapsed commands leave the tab
order. Repeat with touch and at increased text size.

**Floating toolbar after resizing.**
[Reported 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-260.md).
With the notebook and inspector side by side, select text in the
notebook. Narrow the window until only the inspector is visible.
The floating formatting toolbar stays over the inspector. Hide it
when the page disappears and keep its commands out of the tab order.
Widen the window again and check that the toolbar only appears for
a visible selection.

Capture the same tasks side by side at phone and desktop widths. Record
which shared patterns to reuse, where Notebook needs different behaviour
and why, and which gaps belong in Solid Design or Workbench.

Review the JavaScript, templates, CSS and host integration against the
then-current [engineering rules](https://github.com/muze-labs/solid-workbench/blob/main/AGENTS.md),
[moldable app requirements](https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md)
and [styling guide](https://github.com/muze-labs/solid-workbench/blob/main/design/Browser-Styling-Guide-for-AI.md).
Trace SimplyFlow rendering, editable features, component boundaries,
CSS layers and theme variables. Record gaps, fixes and any changes
needed in Workbench itself. Verify offline recovery and download cost
alongside the visual and keyboard review.

### Workbench follow-ups after cycle 160

[Maintainer proposals, 16 December](../.spiral/sources/SRC-20261216-8K23W-186.md)
and [local notebooks](../.spiral/sources/SRC-20261216-8K23W-187.md).
These are candidates for a later cycle. Try them first on a phone.

1. **Local notebooks.** Add a default category in the overview and
   remove the Local copies button and dialog. Include unsynced drafts,
   borrowed notebooks and copies available offline to this account.
   Keep two working copies at the same address distinguishable. Make
   opening, linking and citing possible after the move. Check that
   switching accounts hides the previous account's drafts and that
   browsing this category adds nothing to a shared collection.
2. **Full and short History.** Offer one map with a clear choice between
   every edit and just revisions and branch heads. Keep the separate
   Kept revisions section out. The trial already combines the lists.
   Its Only show revisions filter also shows the opening and current
   step. Try switching views while partway down a branch. Can the writer
   still locate the current step, follow forks and reach revisions saved
   on another device? Keep filtering independent of compaction.
3. **Recognisable revisions.** Extend the Keep dialog, which already
   accepts a description, to show the author alongside it. Make revisions
   easy to pick out in full History, even without a description or colour.
   Check whose name appears when someone keeps a borrowed revision.
4. **Save as or Fork.** Remove Save to Pod from the normal editing
   workflow. Connected notebooks with a destination already sync
   automatically. Keep an explicit way to choose the first destination
   for a local notebook. Try Save as for an independent copy and clarify
   whether Fork would create a new identity with ancestry like Borrow.
   Verify which file receives the next edit and which collection links
   survive cancellation, an occupied name or a change of folder.
5. **Unexpected Pod conflicts.** The maintainer has seen “The Pod copy
   changed” in multiple apps. Follow the
   investigation in the [Workbench roadmap](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md).
   Include a notebook edited from one tab with no known second writer.
   Preserve the draft and the conflicting copy throughout the trial.
6. **[Collection names and switching](../.spiral/sources/SRC-20261216-8K23W-188.md).**
   Revisit Options alongside Documents, Presenter and Launcher's
   workspace switcher. Start in **Notebooks**. Create a collection
   named **Field notes** and switch to it. The app should say
   **Field notes**. Opening **Bird count** should show that title.
   Returning should restore **Field notes**. Switch back to
   **Notebooks** without changing the default. Check rename, Back,
   reload and offline return. In the trial the overview already
   [reads the collection title](../src/library.mjs), but the host
   [starts additional collections as Notebooks](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/collections.mjs#L83).
   Make naming and switching easy to find. Remove the duplicate
   Documents in this view list from Options while keeping each
   notebook's actions reachable from the overview.
7. **[Dock the floating toolbar at the bottom](../.spiral/sources/SRC-20261216-8K23W-201.md).**
   Dock currently puts the rich text tools at the top. Try docking them
   alongside the bottom toolbar. Select text near the bottom of a phone
   screen with the keyboard open. Check that the selection stays visible,
   the tools remain reachable and Float restores the previous behavior.
8. **[Move a notebook to Trash](../.spiral/sources/SRC-20261219-8K23W-360.md).**
   Offer full notebook deletion from the overview. Distinguish unchecking
   a category, removing a collection link and moving the actual Pod file
   to Trash. Show the title and storage location, including the impact
   on other collections and linked notebooks. Use Solid Workbench Files’
   existing trash and restore workflow. Leave permanent erasure to Files.
   Test offline queuing, reconnection, permission failure, unsynced edits
   and restoration when the original path is occupied. Prevent a local
   copy from silently recreating a trashed resource. Decide separately
   how to discard a draft that has never been saved to a Pod.

### Browsing all articles

In the [knowledge centre trial](../README.md#try-the-muze-knowledge-centre),
the [maintainer](../.spiral/sources/SRC-20261215-8K23W-128.md) found
the worklist, search and favourites useful. Leave the extended
**All articles** view for a later cycle.

Try finding an article when you remember roughly when it changed, or
what it was about, but none of the words in its title. Explore browsing
by date and by tag. Which dates help readers find their way back?
Can they still find articles that nobody has tagged?

### Adding a quality check in a notebook

The [first version](../README.md#try-the-muze-knowledge-centre) lets
a team choose from built-in checks. The [maintainer proposed](../.spiral/sources/SRC-20261215-8K23W-129.md)
extending the defaults through a linked notebook.

For example, a project might ask “Has a second person tried the
example?” Start by writing down what counts as evidence. Can the team
add this criterion to its own reviews while keeping Muze’s defaults?

Later, try writing the code for the check and the block that shows
its result in the notebook itself. Can a colleague inspect the rule,
change the view and try it on an article without changing the editor?
What remains readable if the code never runs? This gives us a practical
case for [authoring a new view](#editing-an-unforeseen-view).

### Who decides whether this is the same notebook?

[Decisions of 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md#continuity-and-exchange).
The editor decides whether a copy continues the same work. Two editors
can legitimately maintain divergent continuations under one identity.
Neither has exclusive authority by virtue of that identity. Readers choose
which copies to follow or combine. Ancestry describes how the work arose.

Giving someone a copy is publishing to an audience of one. Exchange
independent copies and merge changes by default. Granting access to a
living Solid resource is a separate choice. Neither the size of the
audience nor the exchange mechanism decides identity.

For a fresh start the editor can choose a new notebook identity,
select the history to include and assign fresh identifiers to revisions
and elements. Remap references inside the copy and preview which links
to other work will cease to resolve. Fresh IDs alone cannot conceal
recognisable content. Preserve required credit and check
[template terms](cobalt-commercialisation.md#templates-and-read-only-editions).

### One notebook, one resource

[First boundary](../.spiral/sources/SRC-20261215-8K23W-107.md) ·
[Try three Turtle files](../README.md#try-the-muze-knowledge-centre-experiment)

Keep the content, identity, authorship, links and retained history of
one notebook together as native linked data in one Turtle resource.
A notebook may contain Markdown. Keep the edit history usable with
just this file, even when it lives in a Git repository and someone
takes it out. Defer externally edited Markdown until we can account
for edits made outside Notebook. Linked notebooks keep their own histories.

| What the writer does | What to keep | What to try |
| --- | --- | --- |
| Move a file | The notebook and revision identities | Put a different notebook at the old location. Refuse a silent substitution. |
| Follow current guidance | The intended notebook and a way to find it | Offer two divergent copies. Can the reader tell which one they are following? |
| Cite guidance used in a review | The notebook and the exact revision | Change the guidance. Recover the old wording or show that the revision is unavailable. |
| Continue the same work | An independent copy with the same notebook identity | Edit offline and [review a returned change](#can-i-merge-a-returned-notebook-copy). |
| Use a revision as a template when permitted | A new identity, the chosen state, its attribution and an exact reference to its origin | Start with no earlier steps. Disconnect and keep working. Ask for earlier history only when exploring further back. |

**[Accepted on 15 December](../.spiral/evidence/ACC-20261215-8K23W-114.md).**
Each notebook could be moved, edited and reopened on its own. Its
links survived even when their targets were unavailable.
In the [local trial](../.spiral/evidence/EVD-20261215-8K23W-112.md)
the project reopened with the reviewed wording and its own edit while
the source was absent. The centre could link to both current and
reviewed guidance. Each copy records its own selected revision. There
is no global current version. The trial supplies the copy by hand.
How could a reader [find other copies](#where-would-you-look-for-a-copy)
and decide which to follow?

**[Borrowing a practice accepted](../.spiral/evidence/ACC-20261215-8K23W-122.md) · 15 December 2026.**
In the [browser trial](../README.md#borrow-a-practice-in-the-browser),
two teams changed the same practice. A reader can see where the copies
diverged, compare any two retained steps and borrow either one. A live
link lets them choose a copy. A citation leads back to the exact words
reviewed. The [project reopened offline](../.spiral/evidence/EVD-20261215-8K23W-119.md#final-check-against-the-borrowing-goal)
with its own history and attribution. Without the source, the origin
shows two UUIDs. What would help a reader recognise it months later?
Revisit how much detail to show once we see longer histories in use.

Try opening yesterday's centre after one of its sources changes. Can a
reader distinguish what the centre linked to, what they saw then and
what is available now? A live link alone cannot recover yesterday's
reading. If a source disappears, access changes or history is compacted,
keep the local work and the unresolved reference. Never infer common
ancestry from a matching filename or silently replace a missing citation.

Include copyright, attribution and licence information in
[front matter](#optional-blocks-and-front-matter). Can someone inspect
the terms recorded at the revision they used after a source changes?
Distinguish reading, continuing privately, offering an edit and publishing.
Try combining two sources with different or missing terms. Show what is
known and what the writer still needs to establish before sharing.

### Use, learn and borrow

[Maintainer priority, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-235.md).
Before studying sales, put a working notebook in someone else's hands.
Can they do something useful, learn from the author and make part of the
work their own without becoming a power user?

1. **Use it.** Give an organiser the [ticket report](#data-driven-notebooks).
   Ask them to change a price and use the result. Try a phone, a keyboard
   and a screen reader. Can they read the last figures with code disabled?
2. **Learn from it.** Ask why two reports disagree about Saturday's
   takings. Can the reader find the rule about complimentary tickets,
   explain it and predict what a change will do?
3. **Borrow from it.** Let them [take the method into a new event](cobalt-data-driven-notebooks.md#5-can-a-second-organiser-borrow-the-method).
   Can they adapt it independently, credit the source and leave both
   the original and its private records alone?

#### What should a saved copy include?

[Three choices, 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md#distribution-and-templates).
Choose packaging independently of identity, selected history and who
receives the copy. These are design goals to test.

| Save as | What travels | What the recipient needs |
| --- | --- | --- |
| Minimal | Notebook with online links to referenced assets and notebooks | A Cobalt reader and access to any uncached dependencies |
| Self-contained | Notebook, referenced notebooks, assets and required dependencies, without the editor | Installed Cobalt to edit. Aim for ordinary browser reading and printing. |
| Archive | Everything in the self-contained copy plus the editor and everything needed to read and edit offline | A compatible environment to open the archive |

Start with complete dependencies, including transitive ones. Handle cycles
and retain different required revisions. Defer tree shaking until the cost
justifies it. Preview exactly what travels, including private material in
dependencies. If a dependency cannot be included, explain why before the
writer chooses another format or cancels. Packaging conveys no extra
permissions to run code, use a template or publish someone else’s work.

**What needs to travel?** Extend the [single Turtle file trial](#one-notebook-one-resource)
with an image, CSV, JSON, linked data and a custom view. Try a Pod folder
with a Turtle entry point and the same files in a downloadable `.cobalt`
ZIP. Move the copy and compare the table, images, accessible reading order
and calculations in two readers. If a reader lacks the view, what can the
recipient still understand and borrow? Keep the simple Turtle case working.

Compare a self-contained download with a smaller copy that retrieves
published dependencies from an archive by notebook and revision identity.
Try another archive, an unavailable revision and a fresh device offline.
Check whether the reader can tell what is missing and which version they
used. A link to an ancestor need not bring along its entire history.

Record where each person needed the author, an AI or a change to the editor.
Use these observations to decide what still needs work before starting
[commercial research](#commercialisation).

#### Can the notebook open as a web page?

[Maintainer question, 18 December 2026](../.spiral/sources/SRC-20261218-8K23W-312.md).
Send someone the [project quotation](#from-a-blank-page-to-a-working-notebook)
as one file. Can they read and print it in a browser, then open that
same file in an installed copy of Cobalt while fully offline?

First measure the cost of making the self-contained copy readable and
printable as ordinary HTML with scripts and networking off. Prefer this
by default if the extra bytes and time are modest. Compare it with the
earlier remote bootstrap experiment below. Label any network requirement
before the reader opens the file.

Keep the notebook data and the assets needed to read it in the file.
Try a small bootstrap script followed by the exact `.cobalt` ZIP,
encoded as [base64](https://www.rfc-editor.org/rfc/rfc4648#section-4)
inside an [HTML data block](https://html.spec.whatwg.org/multipage/scripting.html#the-script-element)
such as `<script type="application/zip" id="cobalt-package">`. Test two
ways to open the same bytes.

1. **Remote bootstrap comparison.** The first open may need a connection.
   Let the bootstrap load the reader and ZIP decoder from remote URLs.
   Try a downloaded HTML file and a hosted page. Measure the file size,
   extra downloads and time to first readable text. What does the reader
   see if the bootstrap URL is unavailable?
2. **Installed Cobalt.** Install Cobalt, disconnect, then bring in a
   notebook this device has never opened. Use the installed reader to
   extract the package and open its Turtle entry point directly. Check
   that it works without running the HTML bootstrap, making network
   requests, converting the file or relying on a cached copy of the
   notebook.

On a phone and a desktop, compare the text, images, last calculated
figures and printed pages in both readers. Can each recover the original
ZIP byte for byte? Keep running notebook calculations a separate choice.

- With scripts disabled, could the HTML still show a static letter?
- Can ordinary ZIP tools also open the very same file directly? Test
  that separately. The base64 version needs decoding first. Compare
  the two approaches using binary images and text containing a literal
  `</script>`. Check that no archive bytes appear as page content.

#### Every new notebook starts from a template

[Decision, 21 December](../.spiral/sources/SRC-20261221-8K23W-421.md).
The Cobalt Notebook editor ships with the basic template. A blank
page is what that template gives the writer. Try opening **New notebook**
directly into that page offline, with no template chooser in the way.

Let the template guide the writing and define the design choices
available in Document settings. Keep viewing preferences such as fitting
the page to the screen with the reader. A notebook author should
eventually be able to supply a specialised editor without requiring a
new release of Cobalt Notebook.

[One notebook supplies the template](../.spiral/sources/SRC-20261221-8K23W-427.md).
A template may have its own template. Show the writer just the immediate
one. Choose a format in the letter and open the template in a separate
tab to change its designs. Keep other linked libraries separate.

[Pin the chosen revision by default](../.spiral/sources/SRC-20261221-8K23W-428.md).
When a later revision is available, offer it in Document settings.
Let the writer review the change or keep the current design. Reopening
an old quotation should reproduce the original design offline.

Use successive demos to discover what authors need from blocks, views,
sidebars and code libraries. Test whether a sidebar can be an ordinary
view displayed beside the document. Record each change to the editor
that the template author could not yet make independently.

#### From a blank page to a working notebook

[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-258.md).
Build a few complete notebooks that people can use as they stand.
Give each its own [typography and layout](#typesetting-a-live-notebook).
Keep the actual editing history from the blank page through the
finished interactive document. Can a reader learn how to make one
by stepping back through the work?

Possible examples include the following.

- **A project quotation.** Start with a letter to a client. Name the
  hours and rate, calculate the fee and lay out a printable quotation.
  Let the reader change the estimate and see the new total in the letter.
  Start the quotation template on the basic blank page and retain its
  design history. Then try writing a client letter from that template.
  Can the template offer A4 and Letter with matching margins and
  letterhead placement? Check the printed offer in both formats.
- **An event report.** Start with the organiser’s question about sales.
  Bring in [ticket records](#data-driven-notebooks), explain the rule for
  complimentary tickets and let the reader compare days in the report.
- **A curriculum proposal.** Start with a learning objective. Reuse
  [SLO curriculum data](#can-a-notebook-query-a-service-i-approve) and
  let a teacher explore which objectives a proposed unit covers.

Keep named revisions at the points where the document gains a new
ability or changes its appearance. Explain why the author made each
choice. Let a reader compare an early paragraph with the finished
page, inspect the first calculation, follow the styling changes and
borrow an intermediate version to try a different approach. Check that
the original still works and its history remains intact.

#### Independent design review

[Read the comparison](independent-design-review.md) and
[reproduce the engine checks](../.spiral/evidence/EVD-20261219-8K23W-387.md).
The review asks which uses of a value should follow edits, preserve
an earlier statement or let a reader try an alternative privately.
It uses existing studies and published accounts. Participant work
remains for later. We tried the [€540 weekend](../demos/README.md) first.

[Requested during the table experiment](../.spiral/sources/SRC-20261219-8K23W-333.md).
Immediately after the table cycle, use today's app to test the goals
and roadmap themselves. Walk through real author and reader tasks.
Trace where the UI, data, execution, history and sharing models demand
extra concepts or repeated work. Question decisions by both Auke and Kit.
Identify which assumptions earned their place and which ones to challenge.

Compare earlier local experiments, sibling libraries, published research
and working systems, including literate and reactive notebooks, spreadsheets,
moldable tools, hypermedia and local-first editing. Cite primary sources,
look for counterexamples and explain where analogies break down.
For each strong opportunity compare removing a concept, simplifying the
existing design and adopting a more expressive abstraction. Demonstrate
each promising alternative with a concrete task, including failures,
privacy, offline use, accessibility and cost to authors. Rank recommendations
by impact, evidence and reversibility. Propose small discriminating experiments
and roadmap changes for discussion before committing to a redesign.

Use [document tables and spreadsheets](#from-a-document-table-to-a-spreadsheet)
as one concrete test of where an abstraction helps the writer.
Include the [toolbar consistency review](../.spiral/sources/SRC-20261219-8K23W-374.md)
when comparing table editing on the page and in Inspector.

Compare our findings with [Claude’s outside review](#outside-review-for-cycle-planning).
Try editing one price in several sentences and hiding its last appearance.
Would storing the price once simplify that task while preserving direct
editing, partial formatting, copy and Undo? Compare the costs with the
shared table we can already edit from Inspector.

Keep the later demo review as a chance to retest the conclusions across
several notebooks and decide what warrants extraction.

#### Architecture review after the working demo

[Maintainer request, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-328.md).
Start this review when we can demonstrate the features through several
different working notebooks. Use those notebooks as concrete examples
throughout the review. Pick a change an author might reasonably want
in each one and trace what it takes to make it.

[Discuss cleanup after the computed table cycle](../.spiral/sources/SRC-20261220-THNM9-1.md#discuss-cleanup-after-the-computed-table-cycle).
Compare the two table trials with ordinary tables. Which exceptions
can disappear if selection, editing and inspection follow the same
rules? Review the weekend-specific query recognition and source links
before choosing a common design. The [rehearsal trial](../.spiral/cycles/CYC-20261220-THNM9-4.md)
tests whether the same host can explain unrelated reports. Compare the
cost of recognising author code with the earlier explicit step records
before choosing a longer-term contract.

Revisit the [decision to carry technical debt](../.spiral/sources/SRC-20261219-8K23W-384.md).
As we build each demo, note where a task stalled, what workaround it
needed and whether the same cost appeared in another notebook. Compare
those observations with [Claude’s ranking](#outside-review-for-cycle-planning)
to decide which changes would help and which can wait.

- **What belongs in a shared library?** Identify who else needs the
  same behaviour, which existing library could provide it and what a
  caller would have to understand. Compare that with keeping the code
  in Notebook. Look for assumptions specific to one example that could
  move into its template or a linked notebook.
- **What can we simplify or remove?** Look for duplicated state,
  conversion steps, special cases and layers that make a small change
  hard to follow. Try the simplest promising change against the demos.
  Check whether it makes the code easier to read and alter and whether
  it moves work elsewhere.
- **Which of Auke’s decisions introduced complexity?** Revisit the
  original requests with Auke. For each costly choice, explain the
  user need behind it and point to the code, tests or interactions it
  made necessary. Separate costs of the decision from costs of our
  implementation. Compare a simpler implementation of the same choice
  with a different design that serves the underlying need. Spell out
  what users would gain or lose and which constraints could be relaxed.

Record the strongest examples and recommend what to keep, remove,
simplify, share or reconsider with Auke. Check the alternatives against
the same author tasks, including offline use and keyboard access. Use
the findings to choose follow-up work.

#### Can a language live entirely in a linked notebook?

**Research direction agreed 20 December 2026.** First build several
working demos or templates in different problem domains. The
[proposed demos](independent-design-review.md#three-demos-in-order)
include ticket receipts, a quotation and a curriculum review. Keep
examples of rules their authors found hard to express or explain.
Use those examples to choose a language experiment during the
[architecture review](#architecture-review-after-the-working-demo).

Take inspiration from the STEPS work on small languages for particular
problems. Could a domain expert express a rule in familiar terms and
still let a reader inspect how it works? For example, where would an
author say when to round a monetary amount, or what counts as meeting
a learning objective?

Compare the same change in ordinary JavaScript with an
[authored explanation](../demos/README.md#edit-how-the-calculation-is-explained),
a composable library like JAQT and a small custom notation. Keep the
choice of interpretation or compilation open. Record the time, code,
new concepts and debugging each approach costs the language author.
Can a document author read the rule, correct a mistake and explain
the result? How much work does the next rule take?

Try keeping the notation, evaluation, diagnostics and explanation
together in a separate notebook. Link to it from a template, then
extend one rule in another notebook without editing the original.
Can both versions coexist? Can readers follow an expression back to
the exact definitions used, including offline? Record every change
needed in Notebook itself and what remains readable if the language
is unavailable. Use that evidence to decide where a language earns
its cost.

**Edit a notebook-defined language.** Give a notebook that defines a
language a way to supply syntax highlighting and syntax checking for
that same revision. Try it in both the editor and Inspector. Can the
author spot a missing closing bracket, jump to the right character
and correct it without running the calculation? Include incomplete
expressions, expected token spans and error locations in the language
tests. Check that the source stays readable when the language is
unavailable or the reader has not enabled its code.

**Test the definitions a notebook provides.** When a notebook supplies
a language, type, operation, rule, explanation or view, include runnable
test cases with that revision. Give each case inputs and an independently
worked expected result or diagnostic. Cover ordinary use, boundary cases
and invalid input. Check what the reader sees and can do. For example,
the two 12s in the [rehearsal plan](../demos/README.md#the-rehearsal-plan)
must each open the right calculation and highlight different source cells.

Keep validation of a document's data distinct from tests of the validator
itself. Can an author deliberately break a rule, see which cases fail and
compare expected and actual outcomes? When extending a notebook or trying
a dependency update, rerun the original cases alongside the new ones.
Make intentional changes in behaviour explicit. Show which revisions were
tested and distinguish a pass from tests that failed, could not run or
have become stale. Respect the reader's execution permissions.

As part of this comparison, [consider a **Language** pivot](../.spiral/sources/SRC-20261220-THNM9-5.md#inspector-labels)
in Inspector. Could authors browse reusable operations and their
explainers together? How would they identify an ordinary function as
an operation? Keep **Explanation** on the cell so a reader can reach
its analyser directly. **Uses** and **Used by** describe dependencies.

### Explore and prune the provenance chain

[Maintainer direction, 16 December 2026](../.spiral/sources/SRC-20261216-8K23W-183.md).
Borrow starts a new notebook and keeps the full known chain of origins.
Each link identifies the source notebook, the exact revision used and
its recorded author. The new notebook has its own editing history.
Anyone who receives the file can read the retained provenance.

Suppose four teams successively adapt a release checklist. The fourth
team has only its own file. Try these two future capabilities.

- **Explore the chain.** Follow the direct origin back through the
  earlier adaptations. Show which exact revisions are available and
  which have only their identifiers and attribution. Bring one file
  back under a different name. Can the reader compare the borrowed
  wording with that revision, even if its author has written more?
- **Prune the chain.** Let the writer keep the full chain, just the
  direct ancestor, or a chosen portion in between. Also consider
  [removing the relationship](../.spiral/sources/SRC-20261216-8K23W-182.md)
  entirely. Preview what another reader could learn. Check that
  omissions never imply a direct relationship that did not exist.

Try pruning in the fourth notebook, then borrow it again. Inspect the
resulting file offline. Did the source notebooks stay intact? Can an
omitted ancestor reappear through a link or an older saved version?
Decide how to explain the limits of removal for copies already shared.

### Provable provenance

[Clarified question, 16 December 2026](../.spiral/sources/SRC-20261216-8K23W-185.md).
I have a notebook with a recorded ancestor. Can I prove that a
notebook someone gives me now is that ancestor, even after it changed?

Start with a project notebook borrowed from revision 7 of Muze’s
release checklist. Months later a colleague brings a renamed checklist
at revision 12. Use the evidence kept by the project at borrowing time
as the starting point. Ask three questions separately.

1. Does this candidate contain the exact revision 7 that I borrowed?
2. Does its current revision descend from that revision, or did the
   current branch diverge earlier?
3. If two copies pass the first check, what can I establish about
   their shared past and what remains a choice about which to follow?

In a [reader probe](../.spiral/evidence/EVD-20261216-8K23W-164.md#checking-a-candidate-ancestor),
a later copy and a copy on a different branch both resolved the pinned
revision. Today the reader checks notebook and revision IDs. It has no
independent check of the contents behind those IDs.

Try recording a fingerprint of each exact source revision at Borrow.
Which content, identities, attribution, links and parent references
should it cover? A move, a change in Turtle statement order or new
edits should leave the earlier evidence usable. Test an altered
revision carrying the same identifiers, identical wording under a
different identity, and a candidate missing revision 7. Distinguish
a mismatch from insufficient evidence.

Try [RDF canonicalization](https://www.w3.org/TR/rdf-canon/) on just
the statements that define revision 7. Check the result against the
fingerprint already trusted in the project notebook. Then try linking
each later revision to its parents by fingerprint, as in
[Git commits](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects).
Can we trace revision 12 back to 7 and detect a broken link?

Give two people copies of revision 7 and have both continue independently.
Both can demonstrate a shared past. If the reader also needs to know
which continuation the original team stands behind, what evidence
from that team would they need?

Repeat offline with a more distant ancestor and no intermediate files.
If the candidate has compacted its history, what evidence would it
have to retain? What can older notebooks containing only identifiers
establish? Keep this check separate from choosing a preferred copy.

### Who needs to know about a correction?

[Reader choice, 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md#corrections).
Each reader chooses whom to trust for corrections. A future advisory
service could be offered by default. Readers can add or remove any
source, including defaults. Trusting a notice leaves the decision to
apply a fix with the reader.

Derive warnings locally from provenance, linked notebooks and available
advisories. Publishing does not embed the sender’s warnings. Different
readers may see different warnings. Show when checks are incomplete
because links, source evidence or notices are missing. Before printing,
alert the reader to warnings and let them choose whether to include them.
Try reproducing an original edition both ways without modifying it.


[Two proposals for discussion](../.spiral/sources/SRC-20261221-8K23W-412.md)
extend the [weekend report](../demos/README.md). Six months later,
a committee opens its saved €540 report. Someone at the door says
thirteen guests came in free on Saturday. The report counted twelve.
Can the committee check the €535 alternative without exposing the
person who raised the question?

**[Who stands behind this number?](cobalt-private-resolver-and-publishing.md)**
asks how a reader can connect a published claim to local copies and
later corrections. Try a separate correction file offline with code
disabled. Show why the Saturday receipts and committee summary need
attention while Friday’s total and the original plan stand. Can a
reader tell a reported correction from a recalculated result, try it
on a branch and still inspect the original?

**[Who gets to know who asked?](cobalt-privacy-and-reputation.md)**
tests what that process reveals. Give three readers different private
recommendations. Compare their exports and ask what the organiser could
infer if only one person worked at the door. Withdraw a recommendation.
Can a reader explain yesterday’s decision without relying on it today?

Start locally. Before trying remote notices, compare what leaves the
device with what the author expected to disclose. Check whether a
reader can look for a correction without revealing which report they
read. Revisit [sharing history](#which-history-travels-with-a-published-notebook)
and [publishing a private document](#5-publish-a-form-from-a-private-document)
with the same example.

### Where would you look for a copy?

[Research direction, 15 December 2026](../.spiral/sources/SRC-20261215-8K23W-113.md).
In the [three-file example](../README.md#try-the-muze-knowledge-centre-experiment),
the link from *Muze* to *Project* gives only a URN. Give Ada and Ben
that same link. Can the people and organisations each knows supply a
useful starting point for discovery without either reader having to
assemble a list of places to search?

1. **One Pod.** Start with a local index of identities and the resources
   that contain them. Move a copy, put another notebook at its old URL
   and disconnect. Can the reader still find a cached copy and tell
   which locations need checking?
2. **An organisation.** Give Ada a colleague whose public profile points
   to Muze's index. Give Ben a different route through a project partner.
   Let the indexes list independently edited copies of *Project* that
   their owners chose to share. Show how each result was found. Can
   the readers compare copies and choose where to read or write?
3. **The wider web.** Follow public links between organisations. Try
   overlapping networks, loops, stale entries and a new reader with
   few contacts. Bound the number of requests and the time spent.
   Can readers see where the search stopped and choose to widen it?

Keep the reader's contacts private. Compare building a local map of
advertised indexes in advance with looking them up during a search.
Check which services learn the requested identity or can infer a
relationship. A local miss must never automatically send a private
identifier to a wider audience. Knowing someone, trusting their
recommendations and having access to a copy are separate matters.

**Decision.** Repeat with a hand-picked list of indexes and with a
specific revision only one copy retains. Compare useful copies found,
missed revisions, requests, bytes and time to the first readable result.
What does the network add? Where would a directory such as the
[W3DS Registry][w3ds-registry] help locate an index? Could the same
approach find other RDF subjects in a Pod?

### Can a project teach Muze something?

Use invented guidance first. A team has written “Check that the document
opens after saving.” One project discovers that an open browser tab can
hide a failed save. Another has a review tomorrow.

1. **Take it along.** Start a project notebook from the reviewed
   guidance. Add “Close the tab and reopen the saved file offline.”
   Leave a project-specific example in a separate private notebook.
   Move the file between repositories and reopen it without the centre.
2. **Offer one improvement.** Compare against the starting revision.
   Let the team review and merge the useful change, keeping the local
   example private. Check the actual disclosure, including old steps.
   Can both teams explain who found the problem and why the rule changed?
3. **Meet the next reader.** When the second project next uses the
   guidance, show what changed since its last review. Let the reader
   try it, adopt it, defer it or explain a deliberate difference.
   Reopen the document. Does the same decision demand attention again?
4. **Test the cost.** Compare with today's repository instructions.
   Record time spent finding the reason, duplicate writing, missed
   corrections and interruptions. Try an occasional review for neglected
   documents. Keep it only if the useful corrections justify the effort.

Try the [curriculum review](#why-did-the-same-lesson-get-a-different-review)
with another team. Can they adapt the method and keep working independently?
Use fictional material until a team chooses what to share. Return to this
example when studying [commercialisation](#commercialisation).

### Where we begin

Make the ambition in *Emergence*, especially *Where We Begin*, practical.
Can someone join another person **at the point where they got stuck**?
Try an invitation that brings along a particular comparison and the open
question. Let the recipient change either attempt, keep both visible
and show a third possibility. Try it with an invited AI while the human
edits directly. Can either participant leave and return to what the other
meant? Can they disagree without one version displacing the other?

Follow a trail across notebooks as in [Bush's essay](https://www.w3.org/History/1945/vbush/vbush7.shtml).
Try changing the tools in the course of using them, as in
[Engelbart's demonstration](https://www.dougengelbart.org/mousesite/1968Demo.html).
Later, try [recognising a third use](#discover-a-third-use) for solutions
from different projects, with access only to work people offer.

Keep experiments easy to leave behind. At each step ask what someone
can now do independently, what the experiment cost to review and what
it taught us to change about the next step or the destination.

## Direction

- **Let the work change character.** A writer can start with a sentence,
  add a budget, invite a collaborator and run an event. Different parts
  of the same notebook may serve different purposes at the same time.
  [Follow what the writer actually changes](#how-does-the-work-change-character)
  and ask when they need to leave the environment.
- **A document is an experience.** Someone can read, write and rearrange
  material as a continuous whole. How it is stored, distributed or shared
  is a separate concern. A document can refer to all of its contents.
- **Let the writer choose what appears on the page.** A report can use
  a calculation and a tutorial can show its code. Can the writer
  [typeset either document](#typesetting-a-live-notebook) in Notebook
  and recognise the same page in a PDF or on paper?
- **[Publish an independent copy](#share-a-whole-notebook) by default.**
  Grant Solid access separately. When
  different parts need different audiences, split them into sub-notebooks.
  Each is a separate resource that the writer can share independently.
- **Plain text is a valid Cobalt document.** A [notebook](#one-notebook-one-resource)
  can hold that text together with its history. Keep plain text readable
  in an ordinary text editor. Give unannotated text a useful default
  interpretation. Use annotations for exceptions and additional meaning.
  [Paragraph breaks](#paragraph-breaks-and-cursor-positions) give us a
  small test of this principle.
- **Let meaning arrive late.** People can recognise a significant moment
  after it has passed. Keep enough working history to reconsider it.
  Let them mark a revision, optionally explain why, and compact the rest.
  They can later [remove a saved revision](#scrub-notebook-history)
  and still reconstruct the revisions they choose to keep.
- **Let behaviour arrive late too.** A useful answer can become a calculation,
  a control or a tool someone else adapts. When an assistant helps, can
  people still inspect, correct and reuse what they made after it leaves?
- **Help people [use, learn and borrow](#use-learn-and-borrow).** First
  see what someone can do with another person's work. Later, ask how
  [independent publishers and library authors](#commercialisation)
  could earn a living helping them.
- **Invite an AI to collaborate.** An [invited AI](../.spiral/sources/SRC-20261214-8K23W-93.md)
  should be able to do anything a person can do with the same permissions.
  Keep each participant's contributions identifiable so anyone with
  access to the history can revisit them.
- **Publish a different view.** Let an author offer a working form and a
  result page at a public address while keeping the source document private.
  Visitors supply their own values. The author can keep developing the
  calculation in the document where it began.
- **Leave room for independent invention.** Someone outside the project
  should be able to contribute a new interpretation, operation or view.
  The person doing the work decides which tools can see or change it.
  Can Notebook [discover a third use](#discover-a-third-use) for two
  independently invented solutions?
- **Edit embedded content in place wherever possible.** A writer should
  be able to move from prose into a view and continue writing after it
  as part of one document, even when the view was invented after Notebook
  shipped. [Test this with an independent contributor](#editing-an-unforeseen-view).
- **Work within Solid and target Solid Workbench.** Use stable URLs to find
  resources and persistent identifiers to recognise what they describe.
  Reuse Cobalt in its various forms as experimental material. Keep the
  choice of app, package boundaries and shared vocabulary open.

Spiral guides our investigation. A writer may want a causal history as
precise as Spiral's, or just a few notes in the margin. Both should be
ordinary uses of the environment.

## Question inherited assumptions

For each familiar convention, ask what problem it solved. Does that
constraint still hold? What would break if we removed the convention?
Compare the alternatives on the same task, including the effort of
understanding and correcting them.

| Assumption to challenge | A way to find out |
| --- | --- |
| A person must choose a file, location and structure before writing. | Start offline with a sentence. Reload, find it again, and decide later where to keep or share it. |
| A calculation needs a cell. | Build the same budget with named cells, individually selected numbers and a rule that recognises numbers. Change the wording. Which mistakes can the writer see and repair? |
| Publishing a document means showing people what the author sees. | Start with the result the visitor wants. Can the author turn the inputs it depends on into questions, without rebuilding the calculation or exposing the working notes? |
| Text must be divided before its parts can have meaning. | Mark a scene and a day that overlap. Let two readers disagree about a speaker without editing the manuscript. |
| A document has one order and one home. | Read dialogue in story order across two sources. Repeat one passage, reorder the entries and remove one. Check what the reader expects to happen to the sources. |
| The current wording tells us what survived an edit. | Delete either occurrence from `go go`. Both edits can leave `go`. Can a note on the second occurrence tell the difference? |
| Saving, keeping a revision and publishing history are one decision. | Recover a draft after a crash, mark an earlier attempt, then share only the current result. Inspect the actual material disclosed. |
| The application author must anticipate each new behaviour. | Hold the editor fixed. Have another person add something the editor has never offered. Record every change they need from us. |
| AI makes a tool easier to understand. | Supply a plausible answer based on a wrong assumption. Compare finding and fixing it with and without AI. |

### What should feel familiar in Cobalt?

[Research note](cobalt-familiar-conventions.md) ·
[Three proposed trials](cobalt-familiar-conventions.md#three-trials-that-could-change-the-design)

Give a spreadsheet user a weekend report with the wrong ticket price.
After correcting Saturday’s price from €4 to €5, can they explain why
the total went from €540 to €600? Ask them to put Friday’s revenue
in a sentence, then try the same technique in an unrelated quotation
without help.

Try [a spreadsheet between paragraphs](cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs).
Let the writer point to a cell and inspect the JavaScript that appears.
When they point to a total, can they find both the calculation behind
it and, if shared, the revision where the author first made it work?

### How does the work change character?

[Maintainer question, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-89.md).
Can someone keep working on the material they already have as their
purpose changes? Follow one event over time. Give the organiser the
next problem only when it arises. Let them choose how to solve it.

- **Can we afford it?** Turn estimates in the opening note into a
  [working budget](#1-keep-that-calculation-working). Compare venues
  in a table. Let a colleague try a different attendance figure in
  their own copy and bring back the reasoning behind their choice.
- **Who is coming?** Use part of the plan to [collect registrations](#5-publish-a-form-from-a-private-document).
  Compare the responses with the estimate. Can the organiser still
  explain why they booked that venue when attendance was uncertain?
- **What did we learn?** Close registration, write an evaluation and
  [publish an account](#can-muze-publish-an-article-and-keep-the-working-notebook).
  Keep the private discussion and responses out of the article. Can a
  colleague recover the assumptions behind the published figures?
- **Would we do it again?** Remove a control, turn the calculation back
  into an editable explanation and try a different rule. Can the writer
  revisit the earlier working version and reuse the method for another
  event without carrying over the guest list?

**What have others already solved?** Repeat one transition using a
familiar combination of tools. Record each time someone retypes data,
rebuilds a relationship or loses the explanation behind a decision.
Where did switching tools help? Where did the writer need a programmer?
Try a second kind of work chosen by someone outside the project.

| Earlier work | Question to take into the trial |
| --- | --- |
| [Personal Dynamic Media][dynamic-media] and [HyperCard][hypercard] | How far can someone go from using a tool to changing its behaviour in the same environment? |
| [Shipman and McCall's incremental formalisation][hos] | When does a remark become useful as structured data? Can the writer correct a suggested interpretation in place? |
| [Org agendas][org-agenda] and [Org Babel][org-babel] | Can an entry stay in its original context while also driving a task list, an analysis and a publication? |
| [Webstrates][webstrates] and [Codestrates][codestrates] | Can collaborators change the tools they are using from within their shared work? |
| [Explorable Explanations][explore], [Potluck][potluck] and [Embark][embark] | What makes it easy to question an assumption, add behaviour or replace a fragile text recognition rule? |
| [Coda's conference case study][coda-event] | Which parts of the organisers’ work could attendees use directly? What preparation and separate views did that take? |

### Load block types when a writer needs them

[Maintainer proposal](../.spiral/sources/SRC-20261216-8K23W-147.md) ·
[First measurement](../.spiral/evidence/EVD-20261216-8K23W-148.md)

Open a prose notebook, add Markdown twice and reopen offline. Can each
type load once on first use, including when opening an existing draft?
A type used only in an earlier revision should wait until the reader
needs that view. Check the worker's downloads as well as page requests.

Try an unknown type in a shared file and a known type missing offline.
Can the reader keep writing around it and save without losing its data?
Keep the choice of trusted module with the installed application.
Measure first edit, first use of each type and the complete download
separately. Check the [offline distribution of system notebooks](#importing-capabilities-from-other-notebooks)
as a separate requirement.

[Cycle 131 trial](../.spiral/evidence/EVD-20261216-8K23W-152.md)
loads Markdown on demand and shares the rich editor between title and
prose. First edit saved 18938 compressed script bytes. The complete
graph still exceeds the advisory target. Check the registry with a
second optional type and review the offline fallback with writers.

### Load History and the inspector on demand

[Maintainer proposal, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-255.md).
Can someone start writing without initialising the full History view
or the inspector? Try two separate components. Load each into the editor
when the writer first opens it, including via a result in prose or a
keyboard command. Reuse it on subsequent visits.

[Auke highlighted](../.spiral/sources/SRC-20261219-8K23W-383.md)
a second approach from [Claude’s review](claude-notebook-architecture-review.md#5-separate-panels-not-one-app-object).
Compare a lazily loaded component with a separate SimplyFlow app mounted
in its own container in the same window. Try History first. Let it own
its filters, selection and commands. Give it access to the current
timeline and a way to request a change. Keep one document and one undo
history. Can we do this without sharing the editor’s entire runtime?

Edit before opening History, undo from the editor, then open History
and check the current step. Switch notebooks during loading. Check that
the panel follows the right document and that shortcuts run once with
focus on either side. Use the result to judge whether Inspector would
benefit from the same boundary.

Keep recording edits, Undo, Redo, recovery and ordinary document display
available independently. Check that opening one view never starts the
other and that visible code can still use syntax help without opening
the inspector. Show loading progress and keep the original selection.

Both views are core parts of Notebook. Include both in the offline
installation and update them with the matching application version.
Defer loading and initialising each component in the running editor
until first use. Finish the installation, disconnect before opening
either view, restart and open both for the first time. Repeat in the
opposite order. Verify that both work without a connection, that the
draft survives and that inspection grants no access to code.

Compare with the [inspector trial](../.spiral/evidence/EVD-20261217-8K23W-250.md)
on a slow phone connection. Measure cold first edit, the first useful
interaction in each view, repeat visits, offline install and all requests
including shared assets. Report the full compressed JavaScript graph
against the 200000-byte advisory alongside the startup saving.

### Install Cobalt Notebook as a PWA

[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-256.md).
Include Notebook in the [Solid Workbench PWA rollout](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md#explicit-pwa-support-in-every-app).
Install it directly on a phone and a desktop. Launch from the app icon,
follow a notebook link and return to the same collection. After a
complete installation, disconnect and start the app again. Create a
notebook, edit it and open [History and the inspector](#load-history-and-the-inspector-on-demand)
for the first time. Distinguish installed features from linked data
that has never been on this device. Test an update with an unsynced
draft and a second window open. Check recovery after sign-in expires.

### Run Cobalt Notebook on Windows, Linux and macOS

[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-256.md).
Provide a desktop executable for each platform. Try Electron first and
record the packaging, download, memory, accessibility and maintenance
costs before choosing the runtime. Share the editor and notebook format
with the web app. Keep notebook code inside its existing execution
boundary, with no inherited filesystem, process or host access.

Install on a clean machine, launch offline, double-click a local
`.cobalt` file and follow a linked function into a second tab or window.
Compare the same document in the PWA. Try opening, saving a copy,
recovery after interruption, a Pod sign-in and a conflicting edit.
Check file associations, signing, updates and removal on all three
platforms. Verify that upgrading preserves unsynced work and that
moving a notebook never transfers another person's grants.

### Keyboard shortcuts for blocks and contacts

[Maintainer proposal, 16 December 2026](../.spiral/sources/SRC-20261216-8K23W-172.md).

| Type | While writing | To enter the character itself |
| --- | --- | --- |
| `/` | Open the active block’s **+** menu and move keyboard focus into it. | Type `//` for one `/`. |
| `@` | Start contact autocomplete using the address books available in the current workspace. | Type `@@` for one `@`. |

Let a block editor suppress either shortcut. A code editor could
leave both characters alone so that `//` still starts a comment.

Try typing `//` after the menu takes focus. Does one slash appear at
the original caret? Try `@` with several address books, with none
available and offline. Can the writer still enter an email address
and a URL without accidentally choosing a contact or inserting a block?

### Optional blocks and front matter

[Maintainer direction, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-90.md).
Let writers add familiar office elements such as tables, spreadsheets
and charts as optional blocks. Offer interactive elements such as a
tabbed view or a dialog in the same way. A plain note needs none of them.

**Can the organiser rearrange the event plan as it grows?** Put the
programme and budget on separate tabs. Move the ticket price and a
short explanation into a dialog opened from the budget. Change the
[named price](#edit-one-named-value-in-several-places) there and check
the total. Try this on a phone and with a keyboard and screen reader.
Can the writer close the dialog, return to their place and later put
everything back on one page without rebuilding the calculation?

**What belongs behind the page?** Give each notebook front matter for
metadata, hidden by default. Let the writer reveal it and use any block
they could use in the body, including tabs, dialogs and
[views contributed later](#editing-an-unforeseen-view). Move the budget
and its assumptions there while writing the event report. Keep the
total in the report. After reopening offline, can the writer follow
that figure to its inputs, correct one and hide the front matter again?

**Who wrote this, and when?** Alongside the writer’s own blocks, derive
authors, creation date and last edit date from the notebook’s history.
Let the reader inspect the revisions behind each answer. Try a
[copy with a second author](#whose-work-am-i-continuing) and a revision
with missing attribution. Can the reader tell whose work they are
seeing, which dates belong to the original and where evidence is missing?

For the [published article](#can-muze-publish-an-article-and-keep-the-working-notebook),
let the editor choose a byline and publication date independently.
Hiding front matter changes the reading view. Check separately what a
recipient can access and which blocks and derived details the exported
article actually contains.

### Typesetting a live notebook

[Maintainer direction, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-244.md).
[Keep digital, interactive and responsive formats first](../.spiral/sources/SRC-20261221-8K23W-434.md).
Start the next template example with a useful interaction in continuous
flow on a phone. Try the same content on a wider screen and with a
keyboard. Keep reading order, named values and actions independent
of a particular page or viewport. Page-specific features belong to an
optional view of that content.

[The aim is a native digital document](../.spiral/sources/SRC-20261219-8K23W-318.md).
Design for reading, editing, exploring and running it on screen first.
Support print with a legible representation of the same content. A
paper size should never be a prerequisite for designing an interaction.

Could someone who usually finishes a report in a word processor write,
calculate, typeset and print it in Notebook without a second layout pass?
Try a WYSIWYG page view in the editor itself.

#### Can someone else design the whole interface?

[Long-term direction, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-319.md).
An author should eventually be able to create any website or web app
layout they need. The layout can govern the whole experience, including
navigation between views. Keep a plain notebook useful on its own.
Let people supply specialised layouts and behaviour through templates
they write or borrow, with custom code in a template or a linked notebook.

**Try it with two authors.** One person designs an event programme with
a timetable, session details and a personal itinerary. Another borrows
the template, connects their own sessions and changes the layout for a
festival. Can they do this without a new Notebook release? Can they
switch back to the working document, change a session once and see the
same change in the programme and its printable schedule?

Give the second author a template update. Can they inspect what runs,
review changed permissions, keep local alterations and decline the
update? Try opening offline or with code disabled. Preserve the source
material and the author's ability to choose a different view.

Use [columns and linked panes](#page-layouts-and-linked-panes) to
discover which capabilities a plain notebook needs. Compare a borrowed
template with a [generated interface](#can-a-notebook-make-an-interface-for-the-question-at-hand)
and [a contributed view inside prose](#editing-an-unforeseen-view).
Which parts can all three reuse?

#### Page layouts and linked panes

[Maintainer request, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-318.md).
Let the author choose different layouts within a notebook. Try three
ways to use columns in an event report.

- **[Responsive side-by-side blocks](../.spiral/sources/SRC-20261219-8K23W-345.md).**
  Ask someone to put the venue address beside a map. Can they find
  Columns as easily as Table in the + menu? Let them arrange existing
  blocks side by side and return to one column without losing edits.
  Keep each group independent as its content grows. When space runs
  out on a phone, in a narrow pane or at high zoom, stack the groups
  in reading order without horizontal scrolling. Check keyboard focus,
  screen-reader order and print. The layout should introduce no table
  semantics, row numbers or calculation data. A real sales table inside
  a column keeps all three where appropriate.
- **Flowing columns.** Start with a full-width title. Let the story
  flow down the first column and continue at the top of the second.
  Return to full width for the sales table. Change a paragraph and
  check reading order, keyboard selection, page breaks and print.
- **List–detail split.** List sessions on the left. Selecting a session
  drives the right pane, showing its description, ticket sales and
  calculated revenue. Can the author choose the list and connect the
  detail fields once, then reuse the layout for every session?

On a phone, try a single reading column and a list that opens a detail
view. Return to the same item, scroll position and keyboard focus.
Check that a screen reader announces the new selection. Edit a session
offline, switch sessions, reorder the list and reopen the notebook.
Keep edits attached to the right session. What should happen if the
selection disappears?

**Print study.** Try expanding the list into a complete report in list
order. Use each session title as a heading followed by its details
and calculated results. Omit navigation controls. Keep headings with
their content and let long entries continue across pages. Offer the
selected session alone as an explicit alternative. Can a reader tell
what the printout covers without access to the interactive document?
Check that printing leaves the selection, edits and layout intact.

#### Code blocks are optional

[Reader workflow](../.spiral/sources/SRC-20261219-8K23W-354.md).
Try reading a finished report on a phone and on paper. Keep the
supporting data and calculations available through Inspector without
requiring the author to show all of them in the report. Start at a
displayed number, trace its formula, inputs and named rows, and return
to the same sentence. Distinguish a recorded result from a live one.
Check that hiding a placement does not imply privacy or change access.

The notebook holds definitions. The writer chooses where each one appears,
if at all. Start a quotation with “Two hours of work will cost **€200**.”
Create the calculation at the caret and edit it beside the page. Leave
only the result in the sentence. Repeat it in a table. In a section
explaining the estimate, insert the same calculation as a code block.
Change the rate once and check both figures. Remove the explanation,
reopen offline and find the calculation again through the figure.
Can the writer do this without copying the formula or losing its identity?

#### Can modules make a large notebook easier to navigate?

[Maintainer request, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-272.md).
Group related values, calculations and functions in modules within one
notebook. Try a quotation with Labour, Materials and Tax. Can a writer
browse Tax across the three pivots, follow a dependency into Labour
and return to the same group? Keep ungrouped definitions easy to find.

Start with organisation alone. Moving or renaming a group should
preserve existing names, references and results. Keep one notebook,
with no additional imports, execution boundaries or approvals.

#### Write a complete JavaScript module in a notebook

[Preferred first trial](cobalt-literate-programming.md#start-with-an-existing-javascript-file).
Keep an ordinary JavaScript file authoritative and put the explanation,
examples and tests alongside it in a companion notebook if maintaining
the connection stays simple. Compare with authoring a module inside
Notebook and generating a module from selected definitions.


[Auke’s request, 21 December 2026](../.spiral/sources/SRC-20261221-8K23W-411.md).
Let a writer create and edit a complete JavaScript module as part of the
notebook. Keep this separate from grouping definitions for navigation.

Try writing a tax module alongside the quotation. Import a rounding
function, keep a helper private and export two functions. Can a calculation
use an export and can a reader follow the figure back to the module in
Inspector? Edit the helper, undo the edit and reopen a kept revision
offline. Check that the source, including comments, survives intact.

Explore how imports resolve, which dependencies travel with the notebook
and what the reader reviews before running code. Try a missing import and
a syntax error. Can the reader still open the document, inspect the source
and repair it without running the module?

#### Explain a definition without surrounding prose

[Maintainer suggestion, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-257.md).
Try an optional description attached to each function, value or
calculation. A reader opens a notebook with no explanation on the page.
Can they tell that `rate` means euros per hour excluding VAT, how to call
`cost(hours)` and where `total` rounds the result?

Show a short explanation in the inspector and try a first line in the
list. Keep one description across every occurrence and when the code
block is hidden. Compare an author’s explanation with a reader’s own
note. Which should appear in a linked notebook, travel with a borrowed
definition or print with an explanatory block? Check offline editing,
Undo, revisions, attribution and private notes. Editing an explanation
should never require changing or running the code.

#### Explain a failed calculation in Inspector

[Weekend review](../.spiral/sources/SRC-20261219-8K23W-398.md) ·
[QuickJS and SimplyFlow trials](../.spiral/evidence/EVD-20261219-8K23W-393.md#which-figure-needs-attention).

Try the approach Auke used for SimplyStore’s jaqt queries first. Show
the JavaScript error name and message just below the calculation code
in Inspector. Point to the failing expression when the location can be
mapped to the writer’s code. Keep the report readable. Preserve the
existing explanation for access, time and memory limits. Treat thrown
values as untrusted. Keep diagnostics bounded, plain text and local to
that run. Check exceptions that echo private inputs, custom throws,
linked functions, stale results and correction with a keyboard.

Keep the error visible. Offer **Stack trace** below it, collapsed by
default. Start at the failure and work back to the calculation. Can the
reader open each available definition at the calling line, then return
with Back? Show only locations we can verify against that run. Use the
existing Inspector navigation and respect current access to linked code.
Check the disclosure on a phone, with a keyboard and a screen reader.

Try [three nested calls](../.spiral/evidence/EVD-20261219-8K23W-393.md#following-a-failure-through-named-functions).
Preserve the original exception when a call crosses QuickJS contexts.
Leave out internal wrappers and earlier successful calls. Keep the
separate **Uses** list for inputs and other functions the calculation read.

Try a blank in each of two rows. A stack can identify the same line
for both. A signal read may just be copying the table. Follow a known
input to its source. Label candidates honestly when the cause is
uncertain. Try the simplest useful message before paying to record
every read. Do not replay a calculation to diagnose it.

#### Follow a figure to its inputs

**Where should Inspector resume?** In the [rehearsal plan](../demos/README.md#the-rehearsal-plan),
start at the 12 minutes for Chords, follow the four remaining exercises
and select the two already done in the practice log. Reopen Inspector.
On 21 December, Chrome at 360 × 800 showed the last step, 6 − 2 = 4,
with Chords · minutes still marked as the starting point. The
[rehearsal check](../test/rehearsal-browser.mjs) expects 4 × 3 min = 12 min.
Compare both returns by touch and keyboard before deciding which step
should have focus.

When the writer links or selects a value, calculation or function, try
opening an inspector to the right of the page. Show the definition,
current value, inputs and where it is used. List the functions it calls.
Selecting one opens the next pane to the right. Follow calls inside
functions too. Keep a breadcrumb trail back to the original sentence.

Try the [two rates](../README.md#try-a-linked-function). Follow
**€200 → cost → Rates.bar(2) → Rates.rate (€100)**. Now call the same
function by a local name with a local rate of €150. Can the reader
explain why the result is €300 and identify which rate an edit would
change? Can they [learn and borrow](#use-learn-and-borrow) the method
without changing the original? Keep inspection separate from granting
access, running code and approving edits.

On a phone, try one pane at a time with the same trail. Check that Back
restores the selection and reading position with touch, keyboard and a
screen reader. On a wide screen, can opening another pane leave the
typeset page and its line breaks intact?

#### What can this notebook do and can I build on it?

[Maintainer proposal, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-254.md).
Try **This notebook** and **Linked notebooks** in the inspector alongside
**All calculations**. Let a reader start from the whole document or
follow `$.Math.round()` to the same entry for `$.Math`. Can they answer
three questions without reading code?

1. **What am I using?** Show this notebook's manifest and list every
   linked notebook, including links unused by the current calculation.
   Open each manifest by name. Identify the author, the revision used
   and any newer local draft. Trace indirect links back to the notebook
   that introduced them. Keep missing sources visible offline.
2. **What have I allowed?** Put each manifest's requests beside the
   capabilities the reader has accepted for that notebook and revision.
   Show what is still pending, refused or revoked. Try a library that
   runs in its own notebook and an update requesting access to the
   caller or [a named service](#can-a-notebook-query-a-service-i-approve).
   Can the reader explain what data could leave, find the decision and
   change it? Opening the inspector grants nothing. Keep personal
   decisions local when sharing or borrowing.
3. **Can I create a notebook from this one?** Show the licence and
   explain in plain language what the reader may copy, adapt and share.
   Try **Create notebook from this one** with a template that permits
   adaptation but uses a library that must stay linked. Preview what
   comes along, what stays linked and what credit is due. Identify
   missing terms or restrictions before the reader starts a new work.

Ask a second writer to [borrow the method](#use-learn-and-borrow) on a
phone, then reopen offline. Can they identify the source, keep private
records out of the copy and tell which permissions they must decide for
themselves? Leave sales and [disclosure dates](cobalt-commercialisation.md#what-becomes-public-and-when)
to the separate commercial study.

#### Change document settings directly and undo them

[Auke prefers the interaction used in other sidebars](../.spiral/sources/SRC-20261221-8K23W-409.md).
[CYC422 introduced direct changes](../.spiral/sources/SRC-20261221-8K23W-429.md).
Each valid change in Document settings now takes effect immediately. Closing the
sidebar keeps the edits. Undo and Redo work as they do in the document.

With the [basic template](#every-new-notebook-starts-from-a-template),
try changing the paper size and adjusting a margin independently.
With the quotation template, try undoing a format change together with
all the layout changes it implies. Avoid a second paper size control
that can contradict the template.

Return to the basic template. Can the
writer undo just the margin, then the paper size, and redo both with
the sidebar closed? Group typing or dragging into one meaningful change.
Keep incomplete input local to its field and explain invalid values.
Distinguish changes to the shared document from local viewing choices
such as fitting the page to the screen. Check what syncs before Undo.

#### Which parts of the page belong to the author?

[Auke’s review of the calculation marker](../.spiral/sources/SRC-20261221-8K23W-408.md)
raises a wider question. Can a reader inspect a figure without changing
what the author chose to put on paper? Editing controls should take up
no space in the document and should never appear in print or PDF.

Try the same quotation three ways. Show just the fee in a sentence,
include the equation below it, then include the function as an explanation.
For each version, open Inspector, fold and reopen the function, select a
value and focus the insertion button. Compare line breaks, page breaks
and printed content before and after each action. Only a deliberate change
to the document should change what the recipient receives.

Review block controls, table tools, fold arrows, highlights and inline
value cues in continuous and paged views. Try a gutter outside the paper
where space permits. Can someone discover and operate the same controls
on a narrow phone, by keyboard and with a screen reader? Check that a
reader can still distinguish authored links and warnings on paper.
Compare the results in the [print study](#compare-the-editor-pdf-and-paper).

#### Let a template describe the flow of pages

[Page flow proposal](../.spiral/sources/SRC-20261221-8K23W-434.md).
For a template that offers paged output, try **cover → left → right →
close**. Repeat the left and right pair while the body continues.
Allow optional section openers. Explore which side follows an opener,
when to leave a page blank, and whether a cover or close counts towards
the displayed total. Test a short document, several sections and
reflow after an edit. Define the sequence in the template. Preserve
the same logical sections and interactive content in a responsive
view with no fixed pages or blank spacers. Defer implementation until
a concrete example needs it.

#### Edit the header and footer on the page

[Auke’s proposal](../.spiral/sources/SRC-20261221-8K23W-430.md) ·
[Feasibility check](../.spiral/evidence/EVD-20261221-8K23W-425.md#running-text-feasibility) ·
[Inline editing trial](../demos/README.md#add-page-counters)

[The template defines the view](../.spiral/sources/SRC-20261221-8K23W-437.md).
Use [Flexbox](../.spiral/sources/SRC-20261221-8K23W-438.md) as the first
example. A template author can compose a row, set each cell’s share
of the width and align its contents. Keep the text on one line and
[show an ellipsis](../.spiral/sources/SRC-20261221-8K23W-439.md)
when it runs out of space. Keep the full source available. Test an
entirely different division without changing the app. Explore how the
same authored layout can be reused by an interactive view.

Use [Cobalt in each cell](../.spiral/sources/SRC-20261221-8K23W-445.md)
and [outline the cells while editing](../.spiral/sources/SRC-20261221-8K23W-446.md).
Keep the same text selection and formatting commands as body prose.
Open a single inline editor in the template from the margin of
any page, including an empty one, or from a keyboard command in Page
setup. Keep focus when the page reflows. Show the result on every page.
Keep the linked letter on its chosen revision. Undo a typing group.
Confirm the editor and its controls stay out of print.

Use the [floating toolbar and Insert value](../.spiral/sources/SRC-20261221-8K23W-441.md)
in the template. Offer **Page number** and **Page count** as
[layout fields](../.spiral/sources/SRC-20261221-8K23W-444.md).
Resolve each placement after layout. Reserve calculation notation for
names available in Inspector and to scripts.
Keep fields distinct from literal words and preserve older notebooks.
Compare a two-page template on screen and in the PDF after inserting a
page.

[A running footer](cobalt-placement-context.md#a-running-footer) is one
possible use of [placement context](#could-a-notebook-read-itself).
Try a page that starts mid-section and changes section halfway down.
Would a reader expect the header to name the first section on the page
and the footer to name the last?
Test a continuation page, multiple levels and a heading pushed to
the next page by its following paragraph. Check printed breaks before
promising the same heading in the editor and on paper.

#### Compare the editor, PDF and paper

[Print review, 19 December](../.spiral/sources/SRC-20261219-8K23W-323.md) ·
[Browser comparison](../.spiral/evidence/EVD-20261218-8K23W-309.md#print-review-19-december).
Auke missed the header and footer in print preview. Test the actual
print dialog and saved PDF in several browsers. Verify the authored
header, footer and page number on every page, separately from any
date, title or URL the browser adds. Check for stray carets. Try a
print layout that keeps running content when the browser drops CSS
margin boxes. Check for duplicates where the browser supports them.
Keep the digital document editable and usable without a print engine.

Typeset a two-page quotation with a logo, a table near a page break
and a total. Use the same paper size and margins in all three views.
Change a figure so a line wraps. Compare fonts, line and page breaks,
image placement, table rows and totals. Record anything the writer has
to fix by hand. Repeat with the explanation included. The code block
belongs on the page only when the author put it there. Inspectors,
selection marks and editing controls stay off the printed page.

Try printing offline with a missing font or an unavailable linked value.
Can the writer see the problem before sending the PDF? Check that a
recipient can read the figures without running code and that the PDF
contains only the intended material. Hiding a definition on the page
does not make it private when sharing the editable notebook.

### Which distinctions earn a place in the system?

Look for choices made by different people, at different times, for
different reasons. The following are questions to investigate before
naming primitives or defining APIs.

**Identity and location.** Within a known context, can a reference name
only the material? Across contexts, can a link supply where to look and
what identity to expect there? Two copies can identify the same work and
contain different revisions. What tells a reader which one to follow, and
an editor where to write? Try this without a global resolver. A matching
identifier alone cannot establish ancestry or authority.

**When does a copy become a separate work?** Could an author decide
this after working independently for some time? Try giving the derived
notebook a new identity while recording which revision it came from.
[Follow the authors through a split](#whose-work-am-i-continuing)
and through a subsequent contribution back to the source.

[Keep the identities of the contents](../.spiral/sources/SRC-20261213-8K23W-62.md)
when the notebook acquires a new identity. A paragraph or calculation
can have different revisions in each notebook. Keep its identity through
ordinary edits until a material change. For a [paragraph split or join](#what-should-a-link-to-a-paragraph-follow),
give each result a new identity and trace it to its predecessors.
What other changes warrant a new identity for the element itself?

**Observation and interpretation.** An editor may know which characters
were replaced. A reader decides whether the change addresses an objection.
A run can record its inputs and output. Only later might the writer say
that it disproved an assumption. Can those interpretations change while
the original evidence stays available?

**Working history and retained history.** Which decisions are irreversible
once information is discarded? A compact record may reconstruct exact text
while losing the order of edits. Determine which promises survive compaction
for a quotation, a live reference and a selection made between revisions.
What happens to unmarked work after weeks away?

**Behaviour and use.** Can a calculation, its inputs, its current display
and a person's private return point change independently? Can a tool be
lent without its author's material? Can it be replaced without having to
recreate the work?

### Paragraph breaks and cursor positions

Can we preserve both the blank line a reader sees in plain text and the
writer's choice between Enter and Shift+Enter? Try the following convention.
In plain text, Enter creates a paragraph break stored as two newlines. Shift+Enter
creates one line break stored as one newline. Offer derived paragraphs to
queries just like explicit annotations.

| Writer's actions between A and B | Plain text | Cursor positions between A and B |
|---|---|---|
| Enter | `A\n\nB` | Before and after the break |
| Shift+Enter twice | `A\n\nB` | Also between the two breaks |
| Enter twice | `A\n\n\n\nB` | Also inside the empty paragraph |

**Candidate encoding.** Read unmarked newlines in pairs from the left,
with a final single newline interpreted as a line break. If this would
change the writer's intent, mark the individual line breaks in that run
with an annotation. A marked newline cannot form part of a pair. This
also distinguishes Shift+Enter followed by Enter from the reverse order.
The pairing rule is a hypothesis. Plain text alone cannot recover every
choice once the exception annotations are removed.

**Test the edit that creates ambiguity.** Type `A`, Shift+Enter, `X`,
Shift+Enter, `B`. Delete only `X`. Neither original line break needed
an exception, but now they touch. Can the cursor stay at `A\n|\nB`
through save, reload and undo? Compare with pressing Enter once between
`A` and `B`, where the cursor should cross the whole break in one step.
Try this with both flat ranges and a rope. Check the rendered caret,
plain text and paragraph query results separately.

### What should a link to a paragraph follow?

On 13 December 2026 the maintainer proposed revisiting separate paragraphs
for larger documents. This is a question for a later trial. Can Notebook
order independently identified entries in a linked data graph, with Cobalt
editing the prose and other editors responsible for tables, images or code?
Several entries can live in one file. A table could sit between paragraphs
without either paragraph having to represent it.

In [Workbench Notebook][paragraph-keys], Enter splits a prose block.
The [first part keeps the ID][paragraph-split] and the [second gets a
new UUID][paragraph-graph]. Try linking to a paragraph, then pressing
Enter at its very start. The original ID now names an empty block.

**Maintainer proposal, 13 December 2026.** Keep a paragraph's identity
for as long as it remains discernible as the same paragraph. Record each
split or join in the history, identifying its inputs and outputs in order.
Where to keep this history remains open.

**Confirmed Enter behaviour for the proposed model.** At the start or
end of a paragraph, Enter inserts a new empty paragraph and preserves
the existing paragraph's identity. This keeps links stable as the writer
adds paragraphs around it. Enter with text on both sides of the caret
splits the paragraph and gives both parts new identities.

| Action | Paragraphs afterwards | History |
| --- | --- | --- |
| Correct a word in A | A | The wording of A changed |
| Press Enter at the start of A | New empty paragraph, then A | Inserted before A |
| Press Enter at the end of A | A, then a new empty paragraph | Inserted after A |
| Press Enter inside A | B and C, both new | A split into B and C |
| Join B and C | D, also new | B and C merged into D |

Even if D reads exactly like A, the two operations explain how D came
about. Compare joining B and C with undoing the split. Should undo bring
back A and redo bring back B and C?

Follow a link to A and a quotation from its last sentence through these
edits. The history identifies both successors. What evidence would let
the reader follow the quotation into C alone? Repeat after compaction
and check which claims the retained history still supports.

Compare this with [paragraphs derived from text](#paragraph-breaks-and-cursor-positions)
where links can name annotated ranges. In both versions, split a paragraph
in the middle, insert a table, select across it, move it and join the
paragraphs again. Undo and reload. Check the caret and selection alongside
the link destination. Can a reader tell what happened to the reference?
What did Notebook need to know about each editor to make that work?

What happens to a [comment on a passage](#can-a-conversation-explain-a-revision)
when the paragraph splits or disappears? Can the reader still visit
the original without assuming the comment applies to both successors?

#### When does an empty paragraph need an identity?

[Open question for a later trial](../.spiral/sources/SRC-20261213-8K23W-59.md).
Would waiting until the first text or link to assign an identity reduce
the history worth keeping? Try pressing Enter at the end of A and then
Backspace. Can A keep its identity and the writer still undo each action
without recording a new paragraph and a join in the retained history?

Compare a newly inserted blank with an existing, linked paragraph whose
text the writer deletes. When would delaying or losing an identity make
it harder to follow the link, undo an edit or merge two copies?

## Where we are starting

Three observations from the initial investigation help narrow the search.

- In *Programming for Wizards*, [a chapter rename][rename] changed the page
  URLs of 16 chapters. All 669 passage targets on those pages retained
  their local IDs. We have yet to test how a reader recovers an old note.
- In an in-memory Workbench Notebook trial, **Save As** preserved document
  and block UUIDs. After one copy was edited, the same IDs led to different
  words at the two URLs. The exercise used simulated storage.
- The supplied range and revision suites passed 31 local tests. One pair
  of examples shows that two edit sequences can compact to the same record
  while implying different answers about which words belong to a passage.
  Capturing real editor operations and understanding the writer's intent
  remain separate research problems.

## First experiments

How far can someone go from writing a thought to making a working tool,
without having to decide when they started developing software?

The maintainer [accepted experiment 1](../.spiral/evidence/ACC-20261212-8K23W-8.md).
The assistant asked what `120` meant, and the prototype had nowhere to
answer. This connects two questions. How can the writer and assistant
work out the meaning together? Which parts of that discussion should
survive a revision? The second cycle established a [keyboard navigation
pattern](#move-from-prose-through-a-grid-and-back) for embedded views.

[Try the study](../README.md) before reading the expected results below.

### 1. Keep that calculation working

**Can AI help a writer turn existing prose into a tool they understand?**

Start with the opening budget from the [Solid Design Notebook example][budget].
The example already illustrates reactive values, code and views with a
stand-in evaluator. Here the writer begins several steps earlier.

> We're expecting 120 visitors. Tickets cost €5 each. The print lab will
> cost us €350. How much is left for drinks?

1. Select the paragraph and ask an assistant. Show exactly what would go
   to which provider. Use synthetic material. The [Keep this study][keep]
   already offers a manual exchange for trying a real assistant before
   the Workbench integration exists.
2. Ask **Keep that calculation working**. Let the writer inspect which
   words supplied each value, the rule and the result. At one ticket per
   visitor, `120 × €5 − €350` gives **€250**. Let them correct or decline
   the proposal before keeping it.
3. Add “20 visitors get in free.” Does the writer notice that the old
   calculation is still plausible? Can they amend it to get **€150**?
   Compare with doing the task directly using named values.
4. Try 80 visitors with the same 20 free places, leaving the original
   estimate intact. The result is **−€50**. Ask the writer to return to
   the original estimate, explain the difference and keep a description
   of the assumption that changed.
5. Disconnect the assistant, reload offline and change the ticket price.
   Remove the calculation. Check that the paragraph remains ordinary,
   editable prose.

**First trial.** Use the paragraph, an assistant conversation and a simple
editable calculation. Ask the participant to predict the result before
each change. Record where they switch tools or need help. Try a second
paragraph of their choosing before designing an editor extension. A
manual exchange can test comprehension. It leaves seamless interaction
and automatic tracking of edits unproven.

Begin with arithmetic and explicit references. A suggestion can describe
an operation supported by the environment. Opening a document or receiving
a suggestion must never execute supplied code, transmit other material or
apply a write. Exercise a stale selection and a missing provider. Distinguish
an AI-authored calculation that runs locally from a request that needs a
model every time.

**Follow-up from the [first exchange](../.spiral/sources/SRC-20261212-8K23W-7.md).**
Start an interactive discussion about `120`. Let the assistant ask what
it means. Can the writer answer directly, or allow the named provider to
read the current document through a Workbench capability? Try a per-document
decision and a user-chosen default. Check that the discussion can continue
after a refusal and can end without a calculation. Keep accepting a proposed
rule separate from allowing a read.

In the [pair trial](../.spiral/evidence/EVD-20261212-8K23W-14.md),
the writer had already decided that a pair meant two. The first brief
lost that decision. The revised brief could include it while keeping
the reason private. In a [follow-up discussion](#could-the-conversation-itself-be-a-notebook),
try 161 visitors with 20 free places. Does the assistant ask how to
charge for the last unpaired visitor before offering a tool?

**Can an interpretation itself become an explicitly identified input?**
The [maintainer's review](../.spiral/sources/SRC-20261212-N7ZGG-6.md)
revisited the two actual AI exchanges. A clarification question exposed
the need for discussion. Three independent changes to the opening note
also expose the limits of counting unused numbers. Replaying the changes
locally with the accepted calculation code reproduced all three previews.

| Change after recapture | Preview | Expected | Unused input warning |
|---|---:|---:|---|
| 20 visitors arrive by bus | €250 | €250 | Yes |
| 20 visitors get in free | €250 | €150 | Yes |
| Tickets cost €5 per pair of visitors | €250 | −€50 | No |

The warning tells us whether an extracted number was used. The word
*pair* changes the unit of sale without adding a numeral. The current
parser rejects a literal divisor of 2 because it only accepts named
inputs. Repeating an input in a formula would hide the reason for the
factor of two.

Try selecting *pair* and giving this interpretation its own identity.
Call it `visitorsPerTicket`, with value 2. Record the passage and its
revision, who proposed the interpretation, who confirmed it and any
exchange the writer chooses to keep. Can the writer follow
`visitors / visitorsPerTicket * ticket - printing` back to that word,
change their interpretation and still reproduce the earlier result
offline? Replace *pair* with *group*. Does the old interpretation deserve
review? Try 121 visitors too. Knowing how many make a pair leaves the
price for an unpaired visitor undecided. Once the organiser decides,
can they [keep the example as a test and publish the rule](#can-we-publish-a-program-from-a-notebook)?

**Follow-up review, 12 December 2026.** Replaying Claude's reported
cases against `0820836` exposed four separate decisions.

- **Which input survived?** Swapping the first two sentences proposes
  5 visitors and a €120 ticket. Multiplication hides the mistake at €250.
  Swapping the ticket and printing sentences instead gives €41,995.
  The app pauses on edit, but the review draft reuses names by position.
  Require a supported link to the original passage or invite the writer
  to reassign the name. Check each binding as well as the result.
- **What counts as a number?** The extractor reads `3-4` as 3 and −4,
  splits `2026-12-12` into three signed inputs and treats `€1,500` as
  €1.50. Test ambiguous grouping and decimal conventions alongside
  genuine negative amounts. Let the writer see the interpretation.
- **Can a writer recover a draft?** In Chrome, both a malformed saved
  record and a single failed initial read left saving paused after Reset.
  Test retrying a read, preserving an unreadable record and checking for
  a competing edit before an explicit reset. Keep a recoverable copy of
  the writer's current edits during recovery.
- **Is this a question?** The earlier clarification still reaches the
  arithmetic parser. Test answering it before any rule exists.

**Decision.** Record the first hesitation, wrong answers that went unnoticed,
corrections, help needed and whether the writer could change the rule later.
Separate real model trials from scripted responses. If a separate value
cell is easier to repair, keep that route. If a one-off answer suffices,
find a repeated task where keeping the behaviour earns its cost.

#### Reactive calculations

[Cycle 190 accepted on 16 December 2026](../.spiral/evidence/ACC-20261216-8K23W-220.md).
The [technical trial](../.spiral/evidence/EVD-20261216-8K23W-197.md)
uses `read(name)` for a local value and `read(name, source)` for a value
in another notebook. Readers choose whether to enable the code and
whether to allow each external read. Keep this version as a baseline
for the [next experiment](#the-current-notebook-in-javascript).

**Colleague trial still open.** Give an invented forecast to someone
who normally uses Writer and Calc. Can they trace the annual figure
through the monthly calculation, predict the effect of changing hours,
change them and check the result without AI? Ask a second reader to
adapt the rule from the code alone. Record where either needs help.

#### The current notebook in JavaScript

[Cycle 221](../.spiral/cycles/CYC-20261216-8K23W-221.md) brings named values
and functions from other notebooks into the same report. Try the
[working design for `$`](../.spiral/designs/DES-20261216-8K23W-217.md).
Link last year's notebook once as `lastYear`. Use **Insert value** to put
`lastYear.total` in a sentence. Read the same value as `$.lastYear.total`
in a calculation. Try calling a function from a linked Math notebook
with `$.Math.round($.total - $.lastYear.total)`.

With write permission, `$.hours = 10` [creates an editable number](../.spiral/sources/SRC-20261216-8K23W-218.md)
if the name is new, or updates the existing editable number. Check that
every occurrence and dependent calculation updates. Results stay
read-only. A variable declared with `let` stays local. Try a misspelled
assignment and see whether the writer spots the extra name in the list.

[Borrow a function](../.spiral/cycles/CYC-20261216-8K23W-221.md#calling-a-linked-function)
with `$.bar = $.foo.bar`. The code stays linked to its source. Calling
`$.foo.bar()` uses the values in `foo`, while `$.bar()` uses this notebook’s
values after a separate [caller access decision](../.spiral/sources/SRC-20261216-8K23W-233.md).
The [new direction for explicit calls](#what-does-an-explicit-linked-call-authorize)
revises that requirement.

[Accepted on 17 December](../.spiral/evidence/ACC-20261217-8K23W-238.md).
[Try the two rates](../README.md#try-a-linked-function). Expand a notebook,
then a function or calculation. **Allow all code** covers the report and
its directly linked sources. Saving changes needs separate approval.
Return to the interface later. Can another writer tell which rate each
call uses and what stays available while an update awaits review?

[Cycle 239](../.spiral/cycles/CYC-20261217-8K23W-239.md) shows a live
result directly in the sentence. When a calculation needs access,
**Review linked notebooks** opens the overview from the sentence or
the calculation. Closing the overview leaves permissions unchanged.

[Cycle 246](../.spiral/cycles/CYC-20261217-8K23W-246.md) lets a writer
create a calculation in a sentence and reopen it in the inspector.
Code blocks are optional. Follow a value or function, try another
dependency from the same caller and review linked changes there.
A writer editing both notebooks can follow changes for this session.
The [editor comparison](cobalt-code-editor-review.md) records the
choice of editing controls.

#### Could a notebook read itself?

[A notebook that can read itself](cobalt-placement-context.md) is a
research proposal. The API names and order of experiments are open.
Could the quotation template explain where a rate appears, which figures
it could affect and which calculations actually read it?

Try two ideas separately. A read-only view of the authored notebook
(`document`) could supply the facts for a contents table or a report on
[uses of a definition](#where-is-this-definition-used). A function could
receive its position (`here`) to number repeated tables or supply a
[running title](cobalt-placement-context.md#which-section-is-current).
Can the same definition serve several placements without changing the
meaning of an ordinary shared calculation?

Compare the [array and jaqt versions of the contents table](cobalt-placement-context.md#the-smallest-useful-model).
Try two headings with identical titles. Move one and check that each
entry still points to the right block.

[Try the first experiment](../demos/README.md#harbour-voices).
The [trial](../.spiral/evidence/EVD-20261221-8K23W-455.md) reads one
local draft. [Reading the current document is implicit](../.spiral/sources/SRC-20261221-8K23W-460.md)
when its code runs. When a document explicitly names a template, code
from the pinned template rendering that document should read it in the
same way. This gives no access to other documents using that template.
The [field guide](../demos/README.md#harbour-voices-field-guide)
now resolves explicit label calls at the chosen template revision.
Keep ordinary links, source reads and disclosure separate.
Can a template expose its own views and styles as definitions that a
writer can inspect and alter? Try header and footer cells and page
flow alongside a responsive design. Keep the distinction between the
template’s definitions, the document using them and the placement of
each part. The names and boundaries remain open.

#### Where is this definition used?

[Cycle 284 accepted, 17 December 2026](../.spiral/evidence/ACC-20261217-8K23W-288.md).
[Try the inspector](../README.md#find-where-a-value-is-used).
Following a function keeps the other callers and passages of the
previous definition available. Opening a passage preserves the trail.

Before changing a rate, can a writer see which functions, calculations
and passages might change? In the inspector, follow **Uses** to an
input and **Used by** to a caller. Choose a passage to reveal and
highlight that occurrence. Keep the trail back to the starting point.

Try a **rate** used by **cost**, a **total** that calls **cost**, and
two sentences showing **total**. Can a reader reach either sentence
from the rate? Repeat with a linked function and a local alias that
reads a different rate. Limit the search to this notebook, including
its references to linked definitions.

Distinguish references visible in code from uses observed in a run.
Try a branch that did not run and a name constructed at runtime.
Keep inspection available offline without running code, changing
permissions or claiming that all possible uses have been found.

#### Can I review just the code that changed in a linked notebook?

[Cycle 295](../.spiral/cycles/CYC-20261217-8K23W-295.md) uses the same
line comparison in linked updates and in History, including definitions
that have no visible code block. [Try it in the inspector](../README.md#try-a-linked-function).

[Maintainer question, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-265.md).
Open the update from the inspector. Place the last approved code
on the left and the proposed code on the right. Show only changed
functions and calculations, with just the affected lines aligned.
Label additions and removals in words. Let a reader reveal surrounding
lines when they need context. On a narrow screen, try stacking each
pair of changes under the same name.

Try a one-line change to `$.Math.round()` among many unchanged functions,
a new function and a deletion. Can the reader explain what changed
before deciding whether to accept the update? Keep permission changes
visible separately. Opening the comparison must leave running code and
approvals unchanged.

#### Which types can a named value have?

[Maintainer direction](../.spiral/sources/SRC-20261217-8K23W-301.md).
Cycle 295 starts with Number, Text and True/false. Extend support to
[XML Schema datatypes](https://www.w3.org/TR/xmlschema11-2/#built-in-datatypes)
and internet-native values, including URLs and email addresses. Use
[JSONTag's types](https://github.com/muze-nl/jsontag/blob/efa8b44649a1cc31bbb41f71bf591ec97ce35701/README.md#settype)
for inspiration, including UUIDs, links, phone numbers and colours.

Try a date without a time zone, a meeting time, a timestamp and a
duration. Distinguish a calendar month from a fixed number of hours.
Keep exact decimals and large integers precise. Pair a monetary amount
with its currency and check what happens when currencies differ.

For each type, try entering and correcting it on a phone, using it in a
calculation and showing it in prose. Keep its meaning through History,
offline reload, linked reads and native RDF exchange. Check that changing
the display language preserves the value. Keep opening a URL or composing
an email an explicit action.

#### Names and labels

[Maintainer correction during the design review](../.spiral/sources/SRC-20261219-8K23W-388.md).
A name used in a program is a plain string. Apply JavaScript naming
rules to authored values, calculations, functions, table names, optional
row aliases, column names and local import aliases. A path such as
`$.sales[0].ticketPrice` contains separate names. A human label can be
rich text. A person's name or a day in a cell is data and may contain
spaces and punctuation.

**Proposed experiment.** Keep the column ID for history and references.
Store the rich label and a unique plain name for each authored column.
Offer the name through Inspector and autocomplete. Use it as the actual
record key so the reader can copy a working expression directly.

| Label | Proposed name in this table | Reason |
| --- | --- | --- |
| Empty first heading | `A` | Keep the current automatic name |
| Ticket **price** (€) | `ticketPrice` | Use visible words, ignore markup and punctuation |
| Ticket-price | `ticketPrice2` | Resolve a collision without changing its neighbour |
| 2026 sales | `_2026Sales` | A digit cannot start an identifier |
| Café | `café` | Keep valid Unicode letters |

Try deriving the name on completion of the first meaningful label edit.
Fall back to the next free automatic name for a symbol-only label. Keep
the name stable on reformatting, translation, clearing the label or
reordering. If the automatic letter is already used by a formula, keep
it and offer the derived name via explicit Rename. Include dynamic reads
in the risk assessment. A static scan cannot prove a letter is unused.
Compare with keeping the letter until the author explicitly names the
column. No per-keystroke rewrites or mandatory naming dialogs.

**Which JavaScript rule?** ECMAScript 2026 defines
[IdentifierName](https://tc39.es/ecma262/2026/multipage/ecmascript-language-lexical-grammar.html#sec-names-and-keywords)
for [dot access](https://tc39.es/ecma262/2026/multipage/ecmascript-language-expressions.html#sec-property-accessors).
[Standalone identifiers](https://tc39.es/ecma262/2026/multipage/ecmascript-language-expressions.html#sec-identifiers)
have additional restrictions. For instance, `row.class` is legal and
`const class = 1` is invalid. Try deriving names usable in both contexts
so destructuring also works. Compare `_class` with allowing `class` as a
property. Preserve valid dollar signs, underscores and Unicode names.
Treat length limits and uniqueness as Notebook policy. Keep arbitrary
keys in external records and calculated objects intact.

Test repeated labels, editing an existing column named A, explicit
overrides, Undo, shared views, reload and old files containing keys
with spaces. Compare direct inputs with imported data. Never silently
rename an existing key on read. See the [review findings](independent-design-review.md#names-labels-and-values).

#### Can I rename a value or function and keep its uses working?

[Deferred during cycle 295](../.spiral/sources/SRC-20261217-8K23W-300.md).
Today renaming a function changes its definition and leaves existing
calls untouched. Try renaming a named number and a function from the
inspector. Can the writer check which uses will change and undo the
rename in one step? Explore repeated values, hidden code, direct calls,
literal reads and names built at runtime. Distinguish references to a
local name from a linked notebook's names and unrelated text.

#### Autocomplete in calculations

[Future work](../.spiral/sources/SRC-20261216-8K23W-219.md). Try suggesting
`hours` and `lastYear` when the writer types `$.`, then `total` after
`$.lastYear.`. Use only names the writer can already see offline and
avoid running code to look up suggestions. Can the writer pick a
name by touch or keyboard, dismiss the suggestions and finish typing a
new name without an automatic correction?

#### Describe and validate a marked value

[Roadmap proposal, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-36.md).
Can the writer mark `120` in “We expect 120 visitors” as a value and
describe it later, even without a calculation? Give the marked value
a stable identity. Try adding an integer type and an inclusive range
from 0 to 150. Link the upper limit to the venue's capacity statement.
Allow other linked data too, such as a unit, a description or a source.
Can another view follow these links as the writer edits the number?
Check that editing a rule preserves unfamiliar statements.

- Change `120` to `151`. Explain that the count exceeds the limit of 150.
  Try `12.5` and `many`. Explain that the count needs a whole number.
- Keep what the writer typed. Can they find and understand the warning
  with a keyboard or screen reader without losing their place? Try both
  limits and correct the count to `135`. The warning should clear.
- Lower the limit to 130 without editing the note. Does the warning
  appear? Try Undo and an offline reload with the rules saved locally.

What should a dependent calculation show while the value is invalid?
Can the writer tell that case apart from a lost link to the passage?

#### Check a column against another value in the row

[Weekend review](../.spiral/sources/SRC-20261219-8K23W-398.md).
Let the author specify once that **free** needs a whole number from
zero through **visits** in the same row. Try this alongside the
[demo’s separate checks calculation](../demos/README.md). Can the
writer leave the arithmetic alone? Try −1, 0, 12.5, 60 and 61 against
60 visits. Then lower visits to 11 while free is 12. Either count
could need correction. Show both values and link to both cells.

Keep the draft available for correction. An invalid entry must not
count as valid input, quietly become zero or leave an old total looking
current. Distinguish missing, invalid and unchecked with execution off.
Try the same edit from Inspector, a second view and a paste. Resolve
links by source identity after sorting or filtering. Check undo, offline
reload, keyboard focus and screen reader feedback. Compare with
[validation in prose](#describe-and-validate-a-marked-value).

#### Edit one named value in several places

**[Maintainer direction, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-88.md).**
A named value belongs to the document. Editing it in one place updates
every representation. Removing a representation removes only that
occurrence, even where the writer first named the value. If a calculation
or another part of the document still uses it after the last occurrence
is gone, keep its identity and last value until the writer explicitly
removes the variable. They can show it again anywhere in the document.

**Try the ticket budget.** Ask the writer to predict what will change
before each step. Use 120 paying visitors and €350 printing costs.

1. In “Tickets cost €5 each”, name the price `ticket`. Show the same
   value in a *Price (€)* column and in a sentence in a *Notes* cell.
   Let the column decide whether a value fills each cell or sits within
   prose. Generate the € sign in the sentence and omit it in the price
   column. Check that the writer can edit the amount from all three places.
2. Change the price to 6 in the table. Both sentences should show €6
   and the budget should rise from €250 to €370. Remove the original
   sentence. Change the price to 7 in *Notes*. Check for 7 in *Price*
   and €490 in the budget.
3. Remove both remaining representations. Reload offline. Change the
   visitor count to 100. Does the budget recalculate to €350? Can the
   writer find `ticket` through the formula and insert it in a new
   paragraph, still worth €7, without retyping the price or repairing
   the formula? Try Undo and Redo.
4. Separately, try **Remove named value**. Can the writer see which
   calculations would be affected, cancel safely and recognise a
   missing input after deliberate removal? What should happen when a
   value has neither representations nor remaining uses?

**Can the writer tell what the next keystroke will change?** Try typing
at either edge of a value. Extend the value by default. Compare Escape,
an extra arrow press and a touch action for continuing the prose.
Try an underline or outline with optional shading during editing and
a way to reveal named values while reading. Check with a keyboard and
screen reader whether the current editing target is clear.

Backspace or Delete through the last digit should leave an empty,
editable value everywhere. Selecting a whole representation and deleting
it should warn before removal. Try a selection spanning prose and several
values too. Compare warning about invalid input with preventing it.
Can the writer finish typing a decimal, see what the other views show
during the edit and tell an empty value from zero or a missing variable?

**Compare the same task across tools.** Start with [Notion's typed
columns](https://www.notion.com/en-gb/help/database-properties),
[Observable's synchronised inputs](https://observablehq.com/@observablehq/synchronized-inputs)
and [Coda's personal and shared controls](https://help.coda.io/hc/en-us/articles/39555865536013-Canvas-control-basics).
Compare recognising text in [Potluck][potluck], linking structured
data in [Embark][embark] and varying an assumption in [Tangle](https://worrydream.com/Tangle/).
Record where each approach requires extra work. Can someone distinguish
editing a shared input from trying a private alternative? Compare with
[using the same passage twice](#3-use-the-same-passage-in-two-places).

#### Reading calculation code

[Later work](../.spiral/sources/SRC-20261216-8K23W-210.md). Try a small
language marker and syntax highlighting when the formula is open.
Keep the collapsed view compact. Check that long lines wrap, the caret
stays aligned and the code remains legible without color.

[Auke reports caret drift in Inspector](../.spiral/sources/SRC-20261220-THNM9-1.md#inspector-caret-alignment).
The transparent editor and highlighted code appear to use different
line heights. Open `payingVisitors` and click a character on the first,
middle and last lines. Check that typing and selection land on the
visible text. Compare line height, padding, wrapping and scroll position
across both layers at phone and desktop widths and increased text size.

#### Switch between a feature and a layer

**Maintainer direction, 20 December 2026.** SimplyCode opened a vertical
slice by default so a developer could work on a feature in context.
Its planned horizontal view would have shown the parts of one layer
together. Give Notebook authors both perspectives on the same definitions.

- **Vertical, by feature.** Start with a visible result such as Friday’s
  €300 in Paying visitors. Follow the source row, calculation, operations,
  types, rules, explanation, view and tests that contribute to it. Keep
  the example in sight when a definition comes from a linked notebook.
- **Horizontal, by layer.** From the arithmetic explainer, switch to all
  explainers in the notebook with arithmetic selected. Compare them,
  see which features use each and open any of those uses in context.
  Try the same switch for rules, views and tests.

Can a reader switch back to Friday’s amount with the same Inspector
trail and keyboard focus? If a definition is shared, distinguish
returning to the original example from choosing a different use.
Keep the same editor and Undo history in both views. Test whether the
existing Inspector pivots can provide this navigation.

#### Should local calculations run when a notebook opens?

[Proposed after the computed table trial](../.spiral/sources/SRC-20261220-THNM9-1.md#automatic-calculations-in-a-future-cycle)
and [moved into cycle 452](../.spiral/sources/SRC-20261221-8K23W-461.md).
The [trial](../.spiral/cycles/CYC-20261221-8K23W-452.md) starts local
calculations automatically, including reads of the open draft.
The weekend report showed €540 without a Run prompt. An explicit
**Stop** survived offline reload. Mixed runs still need review.

Add a figure that needs a [remote service](#can-a-notebook-query-a-service-i-approve).
Ask for that access before making contact. Explain what data would
leave and where it would go. Can the reader decline, revoke access
or work offline while unrelated figures keep updating? Check that
granting access refreshes dependent figures.

#### What does an explicit linked call authorize?

[Decision at cycle 452 acceptance](../.spiral/sources/SRC-20261221-8K23W-464.md),
tried for [template labels](../demos/README.md#use-a-function-for-each-occurrence).
General imports and aliases still need implementation. When the current notebook or its explicitly
chosen template calls a linked function, run it without an extra approval.
The receiver determines which values it can read. Calling the function
through a local alias also authorizes access to the caller’s named values.

Try [the two rates](../README.md#try-a-linked-function) without either
prompt. With today’s syntax, `$.foo.bar(2)` should return 200 from the
linked rate and `$.bar(2)` should return 300 from the caller’s rate.
Show which rate each call used. Keep Stop and separate approval for
saving proposed edits. Preserve the distinction between named values
and access to the whole draft.

Merely linking a notebook does not start it. A linked computed result
currently needs an existing local record. Check unused links, changed
source revisions and indirect calls before extending the rule further.

#### How should a value appear?

Try [the same definition in prose, a table and a code block](#code-blocks-are-optional).

[Maintainer direction](../.spiral/sources/SRC-20261216-8K23W-231.md).
Start with JavaScript’s ordinary `String(value)` for a calculation result.
Leave `undefined` without a figure. The same value can appear in the
calculation block and several sentences.

Later, let the writer assign or create a SimplyFlow view template for
a value. Try showing a list of daily revenues as a table. Can the writer
change the presentation without changing the calculation?

#### One value, several views

[Agreed during the weekend demo](../.spiral/sources/SRC-20261219-8K23W-397.md).
A value can exist without appearing on the page. Each placement chooses
a compatible view, including ordinary inline text. Offer a default so
a single action still works. Let Inspector switch between the same views
independently. Try **Insert this view** to place the current representation
at the cursor. Keep the author's view settings with the placement.
Keep personal browsing state local to Inspector. A view change grants
no permission to execute code or edit its source.

For an array, give each view its own SimplyFlow model over the same data.
Use model effects to filter, sort and page. Bind the view to the pipeline
output. Test a report sorted by takings alongside an Inspector in source
order. Move Inspector to page two. The report, source order and weekend
total must stay unchanged. When the writer wants a filtered total, make
the subset explicit in the calculation. Check whether a custom view can
reuse this pipeline without a separate editor block.

A Chrome probe with SimplyFlow Model 0.10.4 used 10,000 synthetic rows
with id and amount equal to the index. Filtering even IDs, sorting by
amount descending and paging by 20 gave a report starting at 9998.
The independent Inspector moved from 0 to 20. The report retained the
same first source object and the input array was unchanged. This tested
the model alone with data already in memory.

For calculated arrays, the [worker projection](../src/calculation/table-result.mjs)
currently declines tables above 500 rows, 64 keys or 4,000 cells. Test
bounded access before rendering. Sorting and filtering a single page
cannot answer a question about the whole result. Preserve the worker
boundary, keep untrusted objects out of the editor and measure the
cost of processing the full input separately from drawing a page.

#### Can a notebook make an interface for the question at hand?

[Maintainer request, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-314.md).
In [How we built Intelligent UI](https://openai.com/index/how-we-built-intelligent-ui/)
OpenAI describes composing interactive answers from familiar syntax,
small UI components with sensible defaults, and isolated JavaScript
execution. Can Cobalt use a similar approach to make a tool for an
emerging question and let the writer keep developing it?

**First trial.** In the existing ticket budget, ask AI to show how the
surplus varies with attendance and ticket price. Give it the names and
types of the relevant values and functions, and a small set of SimplyFlow
bindings and Solid Design components. Try an ordinary HTML template with
labelled input controls, the resulting surplus and a graph. Connect the
view to the existing calculation through Cobalt's named definitions.
Let the organiser experiment with private scenario inputs and deliberately
apply a chosen scenario to the notebook. Can they follow the displayed
result back to the same rule used in the prose?

Compare a hand-written view, a generated view using existing components
and a fixed calculator layout. Ask a second question requiring a different
arrangement, such as comparing two scenarios side by side. Find out which
components can be composed in ways their authors did not anticipate and
which defaults reduce the number of choices the writer or AI must make.
Use the existing HTML and JavaScript conventions before introducing a
new response format or compiler. Measure generation time and output
tokens, cold download and time to the first useful interaction.

**Keep the tool.** Let the author inspect and change its template, bindings
and behaviour, then keep it in a revision. Edit the budget around it and
check that the view, its focus and unfinished input survive. If a later
trial streams a view progressively, preserve that same identity and input
as more of the view arrives. Borrow a test from [interactive answers in
ChatGPT](cobalt-conversation-review.md#turn-a-repeated-question-into-a-control).
Move the attendance slider while a graph is arriving. Check that the
slider keeps its value and focus and the graph uses the chosen count.

Repeat the [earlier proposal to lend someone a comparison](cobalt-compositions.md)
with this tool. Let a second organiser borrow the view and adapt it to
their own budget, without AI or access to the first budget.
Explore whether the same view can become a [published calculator](#5-publish-a-form-from-a-private-document)
or part of a [SimplyFlow web app](#can-a-notebook-become-a-simplyflow-web-app).

Follow the [system notebook execution study](#programming-with-system-notebooks).
Test a generated view with only the inputs and actions explicitly made
available to it. Check the actual isolation of templates and executable
behaviour, including attempts to read other notebook data or access the
network. Keep the saved notebook readable with execution disabled and
when a view provider is unavailable. Test keyboard, screen reader and
phone operation, reload and offline reuse with the required assets cached.

**Decision.** Can a writer obtain a useful interactive explanation, then
understand, change and share it as part of their own work? Can someone
else reuse it without depending on the AI, and without requiring changes
to the host editor? Record the effort, errors, permission decisions and
which primitives earned their place before generalising the interface
system. Compare the result with a static explanation and a hand-built tool.

#### Leave empty blocks blank

[Maintainer request](../.spiral/sources/SRC-20261217-8K23W-302.md).
Remove the “Write here…” placeholder from empty blocks. Check a fresh
notebook, a new paragraph and an emptied block after Undo and reload.
Keep each block labelled for assistive technology and easy to focus.

#### Cut a selection across a computed value

[Cycle 289 accepted, 17 December 2026](../.spiral/evidence/ACC-20261217-8K23W-294.md).
[Try moving a formatted sentence](../README.md#move-and-format-a-sentence-with-a-result)
and changing the calculation. Can you predict which appearances will
still update after a paste?

[Reported 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-259.md).
Select text spanning an inline computed result and press **Ctrl+X**.
Notebook reports “unsupported formatting retained”. Check a result on
its own and a selection that includes words on both sides. Cutting
should remove the selected occurrence and leave the calculation and
other occurrences intact. Check paste and undo with surrounding styles.

#### Restore icons in a new offline tab

[Reported during cycle 289](../.spiral/evidence/EVD-20261217-8K23W-293.md#separate-offline-icon-follow-up).
After a connected visit, open a local notebook in a new tab offline.
Check the visible icons in the editor and both toolbar rows. A reload
in the original tab can hide the problem. Match SVG symbol references
to the installed sprite while preserving integrity checks and excluding
unlisted files and query strings. Check again after reconnecting.

#### Move the cursor across an inline value

[Reported 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-259.md).
Place the cursor immediately to the left of the value. **End** leaves
it there. It takes two presses of **Right Arrow** to cross the value,
with a visible stutter. Try a value at the end of the line, between
words and at a wrap. **End** should reach the visual line end. The earlier
one-press crossing proposal is superseded by the selection stop below.

##### Select an inline embed from the keyboard

[Auke’s direction, 20 December](../.spiral/sources/SRC-20261220-THNM9-1.md#keyboard-inspection-of-inline-results).
Give every inline embed its own selected cursor position. Arrow through
three distinct states in either direction.

1. The caret is before the embed. Typing inserts text before it.
2. The whole embed is selected. Show a visible selection and announce
   the object, its value and the available action.
3. The caret is after the embed. Typing inserts text after it.

Selection alone leaves focus in the document. From the middle position
a shortcut opens the embed’s own controls or Inspector. Return to the
same selected occurrence. Try Enter on Weekend receipts first. Today
Shift-selecting just that result and pressing Enter removes it. Check
that inspection preserves the placement and paragraph. Keep ordinary
Enter on either side, intentional replacement, deletion and Undo.

Check adjacent embeds, line wraps, Shift+Arrow, larger selections and
plain-text copy. As the [design review](independent-design-review.md)
points out, a named number can still have editable digits. Preserve
editing and formatting inside ordinary annotated text.

#### Insert a calculated result as a block

[Demo feedback](../.spiral/sources/SRC-20261219-8K23W-396.md).
Hide the calculation block for `breakdown`. In a paragraph choose
**+ → Insert value → breakdown → Table**. Place its live, read-only
table at the cursor with the code kept in Inspector. Split the paragraph
as for an authored table. Continue a split heading in ordinary prose.
Keep simple inline insertion for `weekend` and offer the compatible
block views beside the inline choice when it makes sense.

Use one calculation and several independent placements. Try a table
in the report and [code with its result](#show-the-result-with-or-without-code)
in a worked example. Edit the source and verify both update. Removing
one placement must leave the others, the calculation and its dependents
intact. Check Undo, keyboard and phone selection, print and offline
reload. Preserve the chosen block view when execution is off or the
result changes shape. Explain an unavailable view in place. Never run
code to populate the chooser.

#### Show the result with or without code

[Demo feedback](../.spiral/sources/SRC-20261219-8K23W-395.md).
Use the same calculation in a report and a worked example. Try a
**Show code** switch beside the current result view choice. Off shows
the result alone. On shows code and result. Keep the table or text
choice independent. Label removal of the entire appearance **Remove
from page** and retain the definition in Inspector.

Compare saving this per placement with the current temporary fold.
Try opening the code to inspect it without changing what other readers
see. Check Undo, keyboard and touch, reload, print and two appearances
of one calculation. Never enable execution by changing presentation.
When no result is available, make the next step clear.

#### Inspect an object

[Standalone proposal](cobalt-inspecting-linked-values.md) ·
[Maintainer request](../.spiral/sources/SRC-20261221-8K23W-462.md).
Can a reader tell when the customer and payer refer to the same
organisation? Compare two records with identical names to two paths
to one record. Follow the link back to the quotation and find the
amount due. Try a read-only offline explorer alongside the supplied
source, with JavaScript, JSON and JSONTag fixtures. Keep opening a
value inert. Decide on integration with Inspector, linked data and
template reflection separately after the trial.

[During the €540 weekend demo](../.spiral/sources/SRC-20261219-8K23W-394.md).
Can the reader follow the weekend total to the actual data behind it?
Keep the report's table on the page. In Inspector, try expanding
`breakdown`, then entry `1`, then `amount`. Compare the 48 paid visits
and €240 with the source record. Show the path `$.breakdown[1].amount`
and make clear that index 1 follows the position.

Try a single record, nested arrays, empty values, missing fields and
keys requiring bracket notation. Distinguish numbers from strings,
false, zero and null. Use the same viewer for the fields of a calculated
table row. Keep calculated results read-only. Link to editable inputs
when known. Compare with the [existing table approach](independent-design-review.md#the-programmers-task)
before adding a new block or command.

Inspect an available data snapshot without running code, invoking
getters or granting access. Limit depth and size, indicate omitted or
cyclic data and explain when only a recorded text result is available.
Check keyboard expansion, spoken labels, narrow screens and offline use.

#### Lists and records as named values

[Maintainer question, 16 December 2026](../.spiral/sources/SRC-20261216-8K23W-207.md).
Can the same **Name value** and **Insert value** actions work for a
list, a record or a list of records? Start with the ticket budget above.

[Try three ways of referring to Saturday’s price](cobalt-familiar-conventions.md#let-the-writer-decide-what-stays-the-same).
Ask which price should follow the second row, which should follow a
named row and which should follow the day labelled Saturday. Have the
writer predict each result before inserting a row, moving it or editing
the day. Check again after reopening offline.

1. **List.** Write “We sold 60 tickets on Friday and 60 on Saturday.”
   Name the two counts together. Sum them in a calculation. Insert
   Saturday’s count in a second sentence, then put Saturday first.
   Does that sentence still follow Saturday? How would the writer
   refer to whichever day comes first instead?
2. **Record.** Give Friday a ticket count and a price. Show just its
   price in a sentence. Can the writer change the price there and see
   Friday’s revenue update? Try a missing price and a free ticket.
3. **List of records.** Give each day its own price. At €5 for Friday
   and €4 for Saturday the total is €540. Change Saturday to €5 and
   check for €600. Can a calculation return the two daily revenues
   as a list, with another calculation reading that list to get the total?

Try reordering on a phone and with a keyboard. Remove a row and compare
that with hiding one appearance in prose. Check warnings for dependent
calculations, Undo, offline reload and recovery from the named values
list. If another notebook needs only Friday’s price, can the reader grant
access to that field alone? Keep the interaction, formula syntax and
native RDF representation open until the examples are understood.

#### From a document table to a spreadsheet

[Uninterrupted editing](../.spiral/sources/SRC-20261219-8K23W-352.md).
Prefer immediate, reversible local edits. Check how often a writer has
to stop, answer a question or dismiss feedback. Can they undo one
complete action, recover its data and continue where they left off?
Keep transient feedback out of the document.

[Review of the first grid](../.spiral/sources/SRC-20261219-8K23W-338.md).
For side-by-side content, offer [responsive columns](#page-layouts-and-linked-panes)
alongside Table in the insertion menu.

The first version shows generated identifiers, row indexes, type
selectors and resize commands even in a simple document. Try writing a
two-column quotation with no visible labels, adding totals and a named
row later, then sharing a clean quotation with a client. Can a reader
tell what they can edit? Can the author find the calculation again?

[Wrapping defaults](../.spiral/sources/SRC-20261219-8K23W-344.md).
Wrap text in document tables. Switch wrapping off when entering a
spreadsheet or virtual table so rows can keep a predictable height.
Restore wrapping for document view and print. Verify that long values
remain accessible in the editor and that switching never truncates data.

#### Table styles

[Roadmap request](../.spiral/sources/SRC-20261220-THNM9-1.md#table-styles).
Try applying one style to Ticket sales and Paying visitors. Can the
writer change borders, spacing, heading emphasis and alignment together?
Compare the result on a phone and in print. Check that navigation,
editing and calculation cues stay legible in each style and disappear
from the printed page.

Compare progressive disclosure at the selected cell, quick presets for
document tables and spreadsheets, and a temporary spreadsheet editing
view independent of the published style. Try changing borders and headers
without changing tools, then exposing indexes and types without changing
the printed document or the view seen by another reader. Test whether
the first row is data or headings. Preserve every cell and its identity
throughout. Verify that a style change leaves references, permissions,
calculation results and the JavaScript data shape intact. Decide which
choices belong to the author, the current user or the active selection
after trying all three approaches on a phone and with the keyboard.

[Heading alignment follow-up](../.spiral/sources/SRC-20261220-THNM9-1.md).
When a column’s values are right-aligned, align its heading to the
same edge. Check authored and computed tables during editing and in print.

#### Can a report use another notebook’s table?

[Requested check](../.spiral/sources/SRC-20261219-8K23W-355.md).
The link picker and reader currently support scalar inputs only. Expose a
named table as a read-only array of records through the same reviewed link,
including when its author hides the grid. Try a live local copy and a kept
revision. Preserve column keys, typed values and nulls. Make missing,
changed and revoked sources clear. Follow a total through Inspector to
the source rows and revision. Check the same result as a table and later
as an accessible bar chart with category and value columns. Keep the
choice of view in the report. Never require source code to run to read
an authored table.

#### Inspect a calculated cell

[Accepted 20 December 2026](../.spiral/evidence/ACC-20261220-THNM9-3.md) ·
[Decisions from the calculated column trial](../.spiral/designs/DES-20261220-THNM9-2.md).
The weekend demo supports following an amount to a paid count and
the original sale. The remaining question is how to carry these
links across different notebooks and transformations.

[Adding Sunday](../.spiral/evidence/EVD-20261219-8K23W-393.md#inspecting-a-successful-result)
worked. Can a reader also select a result cell and understand how that
particular figure was calculated? Try one rule per calculated column
applied to each source row. Adding Sunday should require no copying.

Select Saturday’s **amount** in the original demo. Show the rule,
including rounding, and the actual inputs in Inspector. Follow **48 paid**
in **48 × €5 = €240** to **60 visits − 12 free = 48 paid**. Follow either
count back to its source. Try the same path by touch and keyboard after
adding Sunday and changing the sort order. Can Back restore the cell?

Keep the link to the source row with the calculation. Friday and Saturday
can share an amount, and a view can move rows. For arbitrary JavaScript
that only supplies result values, open the producing calculation and
identify what is known. Never infer a source from matching numbers or
display position. Compare with entering formulas
directly in cells before introducing another calculation system.

The [editable analyser trial](../demos/README.md#edit-how-the-calculation-is-explained)
passes the expression, column results and observed names to a local
function. Can a reader distinguish an authored explanation from evidence
of the exact reads of one invocation? Try branch-dependent calculations
before extending the trial to arbitrary expressions. Compare the cost of
carrying a local copy with linking to a reviewed, versioned notebook.

#### How much checking does a calculation need?

[Question from the computed table trial](../.spiral/sources/SRC-20261220-THNM9-1.md).
Run a copy of the weekend report without `$.checks` alongside the
original. Keep the same sales rows and change one thing at a time.
Try a blank free count, an explicit zero, more free seats than visits,
a missing price, a misspelled field and a function that throws.

For each, record the cell, the weekend total, the message and the
trace back to the source. Can a reader tell which figures are reliable,
find the responsible input or rule, correct it and see the result recover?
Check the printed report too. Include the [plausible €540 from a missing
count](independent-design-review.md#two-saturdays-and-a-missing-number).
Ordinary JavaScript can produce a number without reporting a problem.

Compare no checks, a small shared function, the original rules and
[explicit types](../.spiral/sources/SRC-20261220-THNM9-1.md). Today a
numeric cell accepts finite numbers and stores a blank as null.
Try a required nonnegative integer for attendance and a nonnegative
money amount for price. Can authors reuse those types in another report
without writing checks? Can they still enter an incomplete row, save it
offline and see which totals are waiting on it?

##### Business rules and invariants

[Proposed for the same trial](../.spiral/sources/SRC-20261220-THNM9-1.md).
Keep ordinary JavaScript arithmetic. Can an organiser write a rule in
the report and inspect it in the same way as a calculated figure?

- **Business rule.** Complimentary guests count towards attendance and
  pay nothing. Try changing the policy to half-price guest tickets.
  Which calculations and examples should change with it?
- **Invariant.** For every completed sales row, `free <= visits`.
  Compare a named assertion with a check inside a function. Enter 61
  free guests and 60 visits. Can the reader follow the failed assertion
  to both cells and see which totals it affects?
- **Independent example.** Keep the original Saturday case of 60 visits,
  12 free and €5 per ticket. Change the calculation to charge everyone.
  The counts still satisfy the invariant. Does the [kept example](independent-design-review.md#2-make-an-example-outlive-a-calculation)
  reveal the unexpected €300 instead of €240?

[Future trial proposed by Auke](../.spiral/sources/SRC-20261220-THNM9-1.md#declarative-checks).
Compare the existing issue function with a pattern using
[`@muze-nl/assert/core`](https://github.com/muze-nl/assert).
Try `issues(sale, saleRules)` so a failure leaves the row visible.
Name the reusable checks for counts and money separately from the rule
that free guests cannot exceed visits. Compare a blank count, zero,
61 free out of 60 and two failures in one row. Can the writer find
both operands in Inspector? In a local 0.7.0 trial the failure path
identified free. The numeric limit alone did not identify visits.
Check how the rule can expose both fields without duplicating it.

[Could the rules live in another notebook?](../.spiral/sources/SRC-20261220-THNM9-1.md#a-notebook-for-business-rules)
Let two reports use the same ticket rules. Start at an invalid amount,
follow `$.valid` to the rule and its explanation, and return to the
offending sale. Can a reader tell which version each report used?
Try a policy change in the rules notebook while one report is offline.
Keep the decision and the explanation on the same approved version.
Distinguish unavailable rules from a sale that failed a rule.

Try entering the free count before attendance. Can the reader distinguish
a rule waiting for data from one that failed? Preserve unfinished work
offline. Ask when a violation should warn, withhold a result or prevent
a report being issued. Compare the explanations after Undo and reload.

#### Typed table cells and inline calculations

[Maintainer proposal, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-313.md) ·
[A spreadsheet between paragraphs](cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs)

Let a writer start with an ordinary table and add structure as they need
it. Give each column a default [value type](#which-types-can-a-named-value-have)
that guides input, editing, formatting and alignment for its cells. A
writer can put a different type of value in an individual cell, or return
that cell to the column default. Try a currency column with a text note
in one cell, a zero amount in another and a third cell left empty. Can
the writer inspect each actual type and change the default without
silently losing existing values?

Type `=` in a cell to begin a calculation inline. Try editing the
expression in place, pressing Enter to show its result and reopening it
through the existing calculation Inspector. A compatible result can use
the column's default formatting. Keep the underlying calculation and
typed value available to other calculations and to appearances in prose.
Try entering literal text that begins with `=` as well.

Supply familiar functions within the existing JavaScript calculation
environment. In a table calculation, `col()` returns an ordinary array
of values above the current cell, including computed values. `row()`
does the same for cells to its left. Try optional start and end parameters
following JavaScript's slice conventions. `col(0, 3)` selects the first
three values from that column, within the preceding cells. Try selecting
a specific range by pointing, and inserting its corresponding expression.
Make the selected inputs visible in the Inspector.

Begin with `sum()`, `average()`, `min()`, `max()` and `count()`. The writer
can start with `=sum(col())`, then discover more general expressions such
as `=sum(col().filter(n => n > 100))`. Use ordinary JavaScript arrays
and functions throughout.

| Item | January | February | Total |
|---|---:|---:|---:|
| Hosting | 20 | 30 | 50 |
| Development | 100 | 150 | 250 |
| **Total** | **120** | **180** | **300** |

Set the three numeric columns to a money type in the same currency.
For this example, let `sum()` skip text labels. Enter `=sum(row())` in
each item's Total cell and `=sum(col())` at the foot of each numeric
column. Try making the row calculation a default expression for the
Total column so that a new item inherits it, and overriding it in the
bottom cell with the column sum. Removing an override restores the
default expression.

Ask the writer to add an item, change an amount and use the grand total
in a sentence. Check recalculation, especially after inserting or moving
rows and columns, and distinguish an empty amount, zero, text and a
failed calculation. Try the aggregate functions on these mixed values
and a range that would create a circular reference. Test whether the
writer understands which cells are included and which values are counted.
Check editing and selecting ranges with touch, keyboard and a screen
reader, as well as Undo, offline reload and the existing permission
rules for executing calculations. Keep range syntax, mixed-type aggregate
behaviour and inheritance details open until the trial is understood.

#### Data-driven notebooks

**How far can someone go from writing about a problem to making a reusable
business tool, without having to decide when they started developing software?**

[Maintainer direction, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-234.md) ·
[Full proposal and five experiments](cobalt-data-driven-notebooks.md)

Start with the [two days of ticket sales](#lists-and-records-as-named-values).
Let an organiser add a day, distinguish a missing price from a free
ticket and put the daily totals in a [view](#how-should-a-value-appear).
Can another organiser use the report for their own event without having
to understand the query? Can they inspect and change the rule if they want to?

Follow the report in three directions.

- **Can a second organiser borrow it?** Try the [same method at another
  event](#use-learn-and-borrow). Change the rule for free entry and
  explain the result to a colleague.
- **Can it use data people already have?** Compare a named collection
  with an IndexedDB index and independently try an existing SQLite file
  read-only. Test replacing the file next month. Keep database downloads
  optional. Use JAQT’s semantics review to decide which queries can safely
  run against an index or in SQLite.
- **Can we explain a changed figure?** Change the data and the method
  independently. [Compare the four results](cobalt-data-driven-notebooks.md#4-keep-a-result-working-across-revisions).
  Can the reader recover the report as delivered, tell which inputs are
  still available and share the method without disclosing customer records?

Keep the choice of engine open. Take questions about sales and paid
maintenance to the later [commercialisation study](#commercialisation).

#### Can a notebook query a service I approve?

[Maintainer question, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-251.md)

An SLO team is drafting a new curriculum. Let a writer choose an education
level and a subject, find existing goals in the [SLO curriculum
portal](https://opendata.slo.nl/curriculum/) and reuse selected goals with
their original identifiers and wording. Can a colleague see which goals
came from SLO, which the team adapted and what changed since their review?

Try a **manifest of requested capabilities**. Before any connection,
let a reader see the purpose, who will receive the request, the exact
addresses and operations, what leaves the notebook and which code can use
the result. Start with a human-readable request such as

> **Read curriculum goals from SLO**
> Download the list of goals from opendata.slo.nl and filter it here.
> SLO receives no draft wording or reviewer notes.
> Show request details
>
> Allow once · Remember for this notebook · Continue offline

1. **Check the request against the service.** The [SLO Curriculum API
   v1 guide](https://opendata.slo.nl/curriculum/api/) describes registration
   and an API key for programmatic JSON access. Verify the supported
   endpoints, browser access, terms and limits. Try a read of
   `https://opendata.slo.nl/curriculum/api/v1/kerndoel/` with local
   filtering. Compare a narrower server query if supported. Show the
   actual outgoing fields for each option. Can an SLO account be connected
   through the host without giving the key to notebook code, files,
   history or recipients?
2. **Test what an address actually permits.** Even a read can send
   private text in a query. Compare a fixed download with an operation
   that accepts only known curriculum identifiers. Have the host enforce
   the reviewed request through its configured client. Try an unexpected
   parameter, another path, a redirect and a linked function trying to
   send the draft. Check that refusal makes no request. Keep running code,
   reading other notebooks, querying SLO and submitting changes separate.
3. **Borrow, refresh and revoke.** Keep the grant local. Try sharing a
   copy, a changed address, a new library and a broader request. Inspect
   past requests and revoke access before the next refresh. Test a failed
   sign-in, a slow connection and an unavailable source. Preserve the
   draft and identify the last usable version, retrieval date and missing
   data. Where reuse permits, compare an offline snapshot with live results
   and review upstream changes before replacing accepted wording.

**Decision.** Can a curriculum writer reuse a goal without copying it by
hand, explain precisely what was disclosed and reproduce a review offline?
Can another team borrow the query without inheriting credentials or grants?
Connect this trial to [data-driven notebooks](#data-driven-notebooks),
[execution permissions](#programming-with-system-notebooks) and
[the lesson review](#why-did-the-same-lesson-get-a-different-review).

### 2. Recover the thought that changed my mind

**How little history can we retain and still answer the writer's question?**

Bring in a passage from an old Markdown file without migrating the archive.
Use a small piece of code and its observed output to test an assumption.
Change both, then go back and mark the earlier failed attempt. Offer
**Make this a revision** with an optional description. Try keeping just the
selection as an alternative gesture. Leave tags and additional links for
later interpretation.

**Keep the discussion that explains a change.** Test remembering the
conversation by default while work is in progress. Let the writer see
what is being kept, turn that off and resume after a reload. At **Make
this a revision**, offer an explicit choice alongside the optional
description. Try keeping no conversation, selected exchanges or the
whole discussion. Show what will survive compaction before it happens.

Compare this with the [temporary notebook](cobalt-conversation-notebook.md#the-boundaries-matter),
whose proposed default is to discard on close. After a reload, ask
the writer what they expected to recover locally, which exchange belongs in
the revision and what a recipient of the document should see.

For the budget, keep the exchange establishing that 20 visitors enter
free. Leave out an unrelated exchange. After compaction, can the writer
explain the change from €250 to €150 with the assistant disconnected?
Repeat with just the description. In both cases the calculation should
still run. Check whether the writer can tell what remains in the working
draft, what the revision retains privately and what a published view
reveals. Remembering a conversation grants no other provider access to it.

Repeat with a question from a colleague. Can the writer follow the
[conversation in both directions](#can-a-conversation-explain-a-revision),
from the question to the change and from the change to its reason?

Use the [revision demo][demo] and [range tests][ranges] as controls. Exercise
typing, paste, undo, composition input and a block split in the real editor.
Cobalt 0.2.0 reports the resulting fragment. Where the operation is unknown,
show the break in the history. Compare the cost of retaining ordered edits,
compact changes and snapshots on the same examples.

**A small test for passage identity.** The [archived resolver][ranges]
passed all 19 tests. Its read-only example uses an in-memory fixture.
Try running the resolver suite in `npm test` and using the second `5` in
`5 5` as a named input. Deleting the first two characters preserves that
input. Deleting the last two removes it. Both leave `5`. In a Chrome
probe on the study's textarea, `beforeinput` exposed selections
`[0,2)` and `[1,3)` respectively. Check the actual change on `input`
before recording an edit. Test cancellation, paste, undo and composition.
If the evidence cannot identify what survived, pause for review.
Even an intact target can acquire a different meaning, as *pair* shows.

**Passage experiment, 12 December 2026.** The
[working trial](../README.md#keep-the-meaning-attached) now distinguishes
the two deletions in the textarea. A cut followed by paste leaves the
untouched numbers linked and the pasted one available for reassignment.
Undo and composition currently cost every binding when the operation is
uncertain. Try that interruption with a writer. Can we recover just the
affected bindings without guessing from identical text?

The [automated replay](../.spiral/evidence/EVD-20261212-8K23W-14.md)
also follows a named divisor back to *pair* and reopens its saved trial.
An unchanged range, an agreed interpretation and a rule for applying that
interpretation answer different questions. With 121 visitors, the formula
sells 60½ tickets. Ask two writers how they would charge the last visitor
and where they would expect to record that choice.

**Can an assistant propose the same interpretation as a writer?**
In the [combined example](../.spiral/evidence/EVD-20261212-8K23W-14.md#later-exchange-reported-by-the-maintainer),
Claude asked for a named pair size even after the writer had defined
it. The [updated trial](../README.md#keep-the-meaning-attached) lets
the writer include that definition in a brief. In the
[maintainer’s retest](../.spiral/sources/SRC-20261212-8K23W-16.md),
Claude used the writer’s `pair` alongside four names for written numbers.
The result was −€100. Claude’s assumption allocated even a negative
balance to drinks. Can the writer distinguish a balance, a shortfall
and an amount available to spend? Try the reverse direction too.
Can the assistant point to *pair* and propose a value of 2? Can the writer
accept the interpretation while revising the proposed rule, or decline
it and keep discussing? Check that a later brief shares only the
interpretations the writer chooses to disclose.

Let an assistant propose one link between the passage and the experiment.
Include a plausible but unrelated result. Can the writer inspect the
evidence, reject a false connection and later supply a different explanation
without changing the original run?

**Decision.** After compaction and reload, reconstruct the marked attempts,
identify which code produced which result and explain what can still be
traced. Show what was discarded. If a claim depends on lost information,
narrow the claim or identify the smallest extra fact worth keeping.

#### Scrub notebook history

[Maintainer direction, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-95.md).
Writers should be able to remove revisions they deliberately saved,
even after an earlier compaction. Try this as a choice in
[Compact history](../README.md#reconsider-an-edit-across-views).

**What survives today?** In a local check on 14 December, a guest name
appeared only in the middle of three versions. [Compaction](../experiments/field-note/history.mjs)
discarded that version when unmarked. Marking it kept the name in the
saved history even though the current draft no longer contained it.

1. **Choose what to forget.** Keep a programme revision and a later
   revision containing the guest list. Move the list into a private
   [sub-notebook](#share-a-whole-notebook) and compact. Now select the
   guest-list revision for removal. Preview what will disappear, what
   will remain and which discussions or pending offers will lose their
   reference. Try cancelling and a failed save. Both must leave the
   original history intact.
2. **Verify removal.** Confirm, reload offline and inspect an exported
   copy. Check that the selected version and its description are gone
   from the parent history. Reopen the programme revision and compare
   it with the original. Check the current draft and the private
   notebook too.
3. **Where else does the name survive?** Repeat with a name also in
   another retained revision, the current draft or a quoted message.
   Can the writer tell what still contains it and what a recipient
   would receive? Scrubbing this notebook cannot recall copies already
   sent. Try importing an older copy and check whether it brings the
   removed material back.

### 3. Use the same passage in two places

**Can a person predict what changes when they edit, rearrange or copy?**

Use [Harbour and Station](cobalt-passages.md). Collect a quotation twice.
Replace *tomorrow* with *tonight* inside the quotation. Let the dialogue
follow the change while a reader's note stays with the original word.
Compare editing in context with **Open in source**.

Then put two diverging copies at different URLs. Try a moved resource, a
different document at the expected URL, a missing revision and denied access.
Begin locally. A later trial with separate Solid identities can establish
what happens across real access boundaries.

Repeat with the budget. Give one copy a new notebook identity.
Correct the calculation in the original. Can the other writer inspect
the correction before deciding whether to take it? Then split a shared
paragraph in just one notebook.
Can the reader follow the original paragraph in one and both successors
in the other? Can they predict which version a link will open?

**Decision.** Ask the participant to predict the edit destination and the
effect of removing an entry. Preserve unresolved references and drafts.
If the intended copy is ambiguous, show the choice before editing. Record
where location, identity and revision each became necessary.

#### Can the knowledge base itself be a notebook?

[Maintainer proposal, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-89.md).
Start a notebook called *Muze*. Write a short introduction and list
four other notebooks, *Architecture*, *Projects*, *Research* and
*Publications*. Each can contain its own prose, questions, experiments
and lists of notebooks. Explain beside each link why it belongs there.

1. **Find the same work by two routes.** Include *Cobalt Notebook* in
   both *Projects* and *Research*. Give it a different introduction in
   each. Edit one introduction, then edit the linked notebook. Ask a
   colleague what will change on the other route. Remove one entry and
   check the source and the other entry survive. Follow a link back to
   *Muze*. Can a reader return to where they started? Can a search
   finish without following that loop forever?
2. **Try independent ownership with [Solid][solid].** Put the Muze list,
   a colleague's research and an external collaborator's project on
   different Pods. Let the colleague organise the same sources in a
   personal notebook with read access to the originals. Link back from
   Muze to work they choose to share. Check who can read the list,
   follow each link, edit an entry or change a source. Listing a
   notebook must grant no additional access to it.
3. **Grow the list as questions arise.** Add categories, search, a map
   of connections or generated summaries when the list gets hard to
   navigate. Try finding [current guidance and its editorial history](#can-muze-publish-an-article-and-keep-the-working-notebook).
   Compare the latest work with a link to a reviewed revision. Try a
   moved notebook, a missing offline copy and a change of access.
   Can readers tell when results are incomplete? Check what titles,
   snippets, links and summaries another reader can see before sharing
   an index or publishing a view.

**Could my home screen be a notebook too?** Try two starting points,
one for personal research and one for the team. Mix handwritten reminders
and favourites with views of recent work, shared notebooks, open
questions, incoming contributions and experiments. Rearrange them using
ordinary notebook edits. Can a newcomer make their own starting point
without changing anyone else's? Can they still open their work directly
if that notebook is unavailable?

**Decision.** Compare a hand-written list with each addition. Keep track
of what ordinary links, collections and views already support. Identify
any task that actually needs a separate knowledge-base service or a
special home screen.

### 4. Lend the method and add an unforeseen operation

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

#### Can a notebook become a SimplyFlow web app?

[Maintainer question, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-273.md).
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

Compare with [publishing a form](#5-publish-a-form-from-a-private-document).
Where does the author first need to understand application development?

#### Programming with system notebooks

**Can I try a calculation someone sends me without giving their code
access to my other work?**

[Maintainer proposal, 15 December 2026](../.spiral/sources/SRC-20261215-8K23W-135.md).
Let the writer choose a system notebook that supplies a compiler or
interpreter, standard libraries and runnable examples. Can people inspect,
adapt and share the language itself as they would any other notebook?
Try WebAssembly (Wasm) for an interpreter such as QuickJS and, where
useful, as a compilation target. Let Cobalt mediate access to browser
capabilities for every language, including JavaScript.

1. **Borrow the [ticket budget](#1-keep-that-calculation-working).**
   Read the prose, program and last recorded result without downloading
   a runtime or running code. Choose to run it with just the named
   inputs. Try the existing formula language and JavaScript in separate
   system notebooks. Do both give €250, then €150 with 20 free places?
   Change the price offline with a locally supplied language. Repeat
   with an optional language that is missing on a second device. Can
   the reader tell when the recorded result is out of date?
2. **Choose what to allow.** In a [shared event plan](#share-a-whole-notebook),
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

#### Names for linked notebooks

[Decision, 21 December](../.spiral/sources/SRC-20261221-8K23W-426.md).
Use `$` for the current notebook and a dollar-prefixed alias for a
linked notebook. In `$Math.round($.rate)`, the rate is local and the
rounding function comes from the linked notebook. A local `$.Math`
and JavaScript’s built-in `Math` can coexist with that alias.

For complete JavaScript modules, support imports from declared
dependencies. Try `import { round } from '$Math'`. Keep the readable
alias separate from identity, location, revision policy and permissions.
Test matching interfaces for local and linked members within their grants.

Today existing notebooks use `$.Math.round()`. Preserve the meaning
of saved code and earlier revisions. Test migration, completion,
Inspector navigation and collisions with JavaScript bindings before
changing the evaluator. Do not silently reinterpret a local property.

#### Importing capabilities from other notebooks

[Maintainer proposal, 15 December 2026](../.spiral/sources/SRC-20261215-8K23W-136.md).
Can I use a colleague's way of calculating group discounts as easily
as I use the formula language that comes with Cobalt?

1. **Start offline.** Ship a set of system notebooks and everything
   needed to run them with the local Cobalt distribution. On a fresh
   installation, use an alias such as `formulas` to choose one. Resolve
   the alias to the notebook's UUID and save the import by UUID. Keep
   the short name readable. Measure the cost of including these notebooks
   separately from the cost of loading one for execution.
2. **Bring in a new capability.** Let a colleague export a discount rule
   from an ordinary notebook. Import just that rule into the ticket
   budget and pass it the group size and price. Try the same import
   mechanism for both providers. Check that the rule can run without
   access to the guest list and that importing it transfers none of
   the colleague's permissions.
3. **Upgrade and exchange copies.** Upgrade a bundled notebook locally
   under the same UUID. Compare [following the installed revision with
   choosing an exact revision](#one-notebook-one-resource). Record which
   revision produced each result. Send the budget to someone with an
   older distribution and a different meaning for the same alias.
   Can they identify the intended provider, inspect the difference and
   reproduce the result or see which revision is missing?

**Decision.** Can a writer add a capability without changing Cobalt?
Try a second copy claiming the same UUID. How should the reader verify
an upgrade before running it, keep a local adaptation and return to the
previous revision? Neither a familiar alias nor a matching UUID alone
establishes trust in the code.

#### What can we learn from Glamorous Toolkit?

[Future study proposed by the maintainer](../.spiral/sources/SRC-20261214-8K23W-91.md).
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
fit [ordinary notebook blocks](#optional-blocks-and-front-matter).
What, if anything, would need to change in Notebook itself?

#### Discover a third use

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

#### Can a notebook define the table view used by Notebook itself?

[Roadmap discussion](../.spiral/sources/SRC-20261220-THNM9-1.md#tables-defined-by-a-notebook).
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
handling in the host and why. Use the [independent review's reuse test](independent-design-review.md#the-programmers-task)
and the [cleanup discussion](#architecture-review-after-the-working-demo) as starting points.

Test the smallest host that can open the Table notebook itself with
its view missing, broken or disabled. Keep a plain way to inspect and
repair it without a working table. Check cold offline use, a keyboard
round trip, phone editing and print. Keep browser operations, permission
checks and recovery under host control. Referencing a view must not
give notebook code direct DOM or network access. Compare with
[loading installed block types](#load-block-types-when-a-writer-needs-them).

#### Editing an unforeseen view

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

#### Move from prose through a grid and back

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

**[Navigation trial](../.spiral/cycles/CYC-20261212-N7ZGG-1.md).**
[Try the study](../README.md#move-through-an-editable-document) with a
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

**[Accepted keyboard behaviour](../.spiral/evidence/ACC-20261212-N7ZGG-7.md).**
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

**[Accepted field note trial](../.spiral/cycles/CYC-20261213-8K23W-18.md),
13 December 2026.** [Try the two counts](../README.md#reconsider-an-edit-across-views).
A writer can reverse a cell edit while keeping a sentence that refers to
the old count. Does the writer notice the discrepancy? Following
[maintainer review](../.spiral/sources/SRC-20261213-8K23W-24.md), Reopen
moves to the original step. An edit there creates a new branch. Can they recover
both explanations after a branch, a revision and compaction? The
[automated observations](../.spiral/evidence/EVD-20261213-8K23W-22.md)
document recovery. The [maintainer accepted the full trial](../.spiral/evidence/ACC-20261213-8K23W-28.md).
How other writers understand those choices remains open. The later
[merge study](#should-two-tracks-meet-again) tested paragraph identity
in the opening and closing prose.

#### Can I undo several changes without reopening the menu?

[Maintainer feedback, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-252.md).
[Promote Undo and Redo to the main toolbar](../.spiral/sources/SRC-20261221-8K23W-456.md).
Keep one pair available across editing contexts so each sidebar and
floating toolbar can use the document’s history without duplicating
the controls. Edit a sentence, a formula and a
number in the inspector. Undo three times, redo twice and continue
typing. Can the writer see the effects and keep their place without
reopening the menu? Test touch on a narrow phone and keyboard navigation,
including disabled controls at either end and Escape to return to work.

#### Which branch should Redo follow?

[Maintainer request, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-327.md).
At a fork, let the writer choose which branch **Redo** follows. Today
Redo follows the last undone step. Try keeping a single action when
only one continuation exists and offering a choice when several do.

Change the hourly rate on one branch and the hours on another. Undo
back to the fork. Can the writer recognise both choices by what each
changes, choose either next step and continue along that branch?
Try the menu and keyboard shortcut, including on a phone. Cancelling
should leave the draft and history untouched. Check that choosing
one path preserves the others, including after an offline reload.

#### Can I find inspector changes in History?

[Maintainer report, 17 December 2026](../.spiral/sources/SRC-20261217-8K23W-266.md).
After editing a sentence, add a value, a computed result, a function
and a link to another notebook. Can a writer find each change in
History and tell what it did without reopening every step?

A check of the History model found that adding a definition or linked
name without changing the block list can appear as **Blocks edited**.
Editing a definition stored with the title can appear as **Title
formatting** even when the title is unchanged. Check each action in the
app for a missing step, a step hidden in a group or a misleading label.

Try labels such as **Added value rate**, **Edited function cost** and
**Linked Math.round**. Compare the old and new definitions even when
there is no code block on the page. Repeat with a visible block. Check
Undo, Redo and reopening an earlier step before and after an offline
reload. Verify that the definition, its references and the displayed
result agree. Keep runtime results, session updates and personal
permissions separate from authored changes. Restoring a link must
never grant permission to run code.

#### What should History show by default?

[Maintainer proposal, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-96.md).
Show every branch head and every marked revision. Highlight the current
step. On the active branch, show each step back to the nearest marked
revision. If the writer has moved back, also show every step forward
along the selected path to its head.

Try a branch with steps 1–10 and revisions at 3 and 7. A second branch
leaves step 4, continues through 11 and 12 and ends at 13. Mark 12 too.

| Where the writer is | Show in full | Also show |
| --- | --- | --- |
| At head 10 | 7 through 10 | Revisions 3 and 12, head 13 |
| After Undo to 8 | 7 through 10, with 8 selected | Revisions 3 and 12, head 13 |
| After moving back past 7 to 6 | 3 through 10, with 6 selected | Revision 12 and head 13 |
| After reopening head 13 | 12 and 13 | Revisions 3 and 7, head 10 |

Let the writer expand omitted steps or show the full history. Try
following a comparison or discussion to a hidden step. Can the writer
see where it belongs without losing their place? Changing the view
preserves every step and the behaviour of Undo and Redo.
[Compaction](#scrub-notebook-history) remains a separate decision.

Try showing the path back to its start when no earlier revision exists.
At a fork with no selected way forward, can the writer choose a head
without History guessing which path they meant?

#### When was this step written?

On 14 December 2026 the maintainer asked to put timestamps for
History steps on the roadmap. Today, notes and deliveries record a
time. The notebook cannot tell when a past edit was made.

Try finding “the count I corrected yesterday” among two similar edits.
Record when the writer makes a new step, including offline. For a run
of typing that becomes one step, test whether the start or the last
edit matches what the writer remembers. Leave the time unknown for
older steps where it was never recorded.

Have two writers work offline with clocks that disagree. Send a
snapshot the next day, bring a change into the other copy and compact
its history. Can both writers distinguish when the original edit was
made, when it was sent and when it was incorporated? Keep the original
time with a surviving step across reload and exchange. Use UUIDs for
identity and history links for ancestry even if the clocks disagree.
Check what the sharing preview reveals about someone’s working hours.

#### Compare two versions while writing

**Selecting the current version.** [Auke reports](../.spiral/sources/SRC-20261221-8K23W-420.md)
that selecting an older entry in History shows both versions and
highlights their differences. Selecting the current version then leaves
the previous comparison on screen. Try returning to normal editing or
showing the current version on both sides with no differences. In either
case clear the old highlights, preserve unsaved edits and check that
selecting another earlier entry starts the right comparison.

On 13 December 2026 the maintainer suggested choosing a second point in
the history tree, showing it beside the current version and optionally
highlighting differences. Could a writer keep several working versions
in one notebook and use the results to decide which path to pursue?
The maintainer clarified that only one version needs to be editable.
Keep the current note editable and the selected comparison read-only.

**Proposed trial.** In History, choose **Compare** on the step with 13
herons while working on the branch with 4. Keep that reference read-only
and show both positions in the tree. Change the current count, undo and
reopen another branch. Can the writer tell which side will change and
which will stay fixed? Show both notes side by side where they fit.
On a phone try switching versions at the same cell or passage.

After review, start with **Show differences** on. Try turning it off
to read the ordinary views. Follow the read-only version back a step
and choose each route at a fork. Keep the editable draft in place.
Can the writer spot both the changed count and an unchanged sentence
that now contradicts it? A difference between two states alone cannot
tell us which edit caused it. Test the same idea with the budget trials,
where a reader can compare inputs, rules and results. The field note
itself does not run code.

The [earlier comparison study][compare] used a prepared passage. Here
the writer can choose any retained step, including an unnamed one on
another branch. Keep comparison separate from reopening and marking a
revision. If compaction would discard the reference, let the writer see
that consequence and decide whether to keep it.

**[Accepted comparison trial](../.spiral/cycles/CYC-20261213-8K23W-29.md),
13 December 2026.** [Try the two versions](../README.md#compare-two-versions-while-writing).
The reference stays fixed even when the writer reopens another track.
What does the writer notice with the ordinary views, and what becomes
clearer when highlighting is on? Check whether seeing one changed cell
leads the writer to review the sentence about thirteen herons.
[Browser observations](../.spiral/evidence/EVD-20261213-8K23W-33.md)
leave that question for human evaluation. The maintainer found the
selected step distinctive and [accepted the full cycle](../.spiral/evidence/ACC-20261213-8K23W-43.md).
The double bar is one way of distinguishing the step from the rest of
the changes. Other treatments remain possible.

#### Finding a change and navigating the reference

[Maintainer feedback, 19 December 2026](../.spiral/sources/SRC-20261219-8K23W-325.md).
Auke found it hard to see which difference **Next change** had reached
and missed the history controls in [Morning bird count](../README.md#compare-two-versions-while-writing).
Revisit these two tasks together in a later comparison study.

1. **Find the current difference.** Put two edits in one paragraph,
   change a heading level, remove a sentence and change a calculation.
   Start with several differences already visible. The [current command](../src/notebook/review.mjs)
   updates a counter and scrolls the relevant elements into view. What
   tells the reader where to look when nothing scrolls? Try a distinct
   current mark on both sides and a short before-and-after summary.
   Can the reader point to the exact change and explain it, including
   when a passage exists on only one side?
2. **Follow the read-only version through History.** Revisit the
   [experiment’s controls](../experiments/field-note/comparison.mjs).
   Step back to the parent, move forward and choose each path at a
   fork without reopening or changing the draft. Keep both positions
   clear in History. Can the reader distinguish what the selected
   step changed relative to its parent from what differs between the
   two displayed versions? Include a step whose result matches the
   draft and a compacted revision with no retained parent.

Try both tasks on a phone while switching views and side by side on
desktop. Check that the same passage stays in view, keyboard focus
remains predictable and the active change can be identified without
colour or sight. Record where readers lose their place.

#### Should two tracks meet again?

On 13 December 2026 the maintainer liked the tracks, reported that
forking worked and raised the possibility of merging. Try two tasks
from the same comparison. First bring just a better caption into the
current note. Then combine the work on both tracks and continue writing.
Can the writer explain which work they have taken in each case?

Start with 13 herons. Change the count to 4 on one track and add
“Thirteen herons landed” on the other. Compare each track with their
last shared state. The edits affect different parts but the combined
note contradicts itself. Repeat with two different edits to the count.
Can the writer inspect the proposed result, resolve the disagreement
or cancel, with both originals still available?

For a full merge, try a new step with both versions as parents. Let
Undo follow the track the writer was editing. Then make a further
change on the other track and bring it in again. Can the notebook
distinguish new work from decisions already made at the first merge?
Compaction can remove the common ancestor.
What evidence must survive to support a later merge?

**[Accepted merge study](../.spiral/evidence/ACC-20261213-8K23W-60.md),
13 December 2026.** [Try the field note](../README.md#bring-work-from-another-version-into-your-draft).
Taking a change records its source. A full merge retains both parents
and the open History panel lets the writer visit each one. The study
also covers paragraph identity and offline exchange of returned copies.
The [automated checks](../.spiral/evidence/EVD-20261213-8K23W-48.md)
leave open how well other writers understand these choices and how
much history to retain for [empty paragraphs](#when-does-an-empty-paragraph-need-an-identity).

#### Can I merge a returned notebook copy?

[Maintainer question, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-41.md).
Send a copy of the bird notebook to another observer. Work independently
offline, mark revisions in both copies and send the edited copy back.
Can the recipient bring the work together without a shared service?

1. Find the last shared version. Rename the file and let both writers
   create a step with the same local number. What evidence identifies
   the shared revision? If compaction removed it, explain the uncertainty
   and offer manual comparison without guessing a common ancestor.
2. Preview independent changes together. Start at 13 herons. Change
   the count to 4 locally and 5 in the returned copy. Edit the same
   caption in both. Show the original and both alternatives for each
   conflict. Keep the local count and the returned caption, then try
   combining wording from both. Can the writer review the whole result,
   change one decision or cancel without altering either original?
3. Accept the merge and reload offline. Can the writer follow the
   result back through both tracks, open named revisions from either
   copy and recover a version they declined? Preserve both sets of
   shared revisions, their names and origins, with the shared past
   appearing once. Let the sender inspect which history leaves the
   device, including deleted material.
4. Import the same copy again. Check for duplicate steps and repeated
   conflicts. Then return one further edit. Can the writer see just
   the new work and keep decisions already made?

#### Share a whole notebook

[Maintainer direction, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-94.md).
[Clarification, 21 December](#who-decides-whether-this-is-the-same-notebook).
The whole notebook is the unit of exchange. Start by publishing an
independent copy with [explicit history choices](#which-history-travels-with-a-published-notebook).
Grant access to a common resource only when the writer chooses it.
For limited sharing, let the writer move part of the work into a
sub-notebook and keep a reference in its place. Can the organiser
still read and edit the event plan as one continuous document?

1. **Share just the programme.** Split the programme into its own
   notebook and share it with a speaker. Check that the speaker can
   work on it without gaining access to the parent plan or its budget.
2. **Keep the guest list private.** Move it into another sub-notebook
   before sharing the parent plan with the organising team. As with a
   [list of notebooks](#can-the-knowledge-base-itself-be-a-notebook),
   a link grants no access. Check what the team can learn from the
   link text, previews and figures calculated from the list.
3. **Check the split against history.** An earlier revision of the
   plan contained the guest list. Can the organiser [scrub the history](#scrub-notebook-history)
   and check whether someone could still recover those names before
   sharing? Try a name left in
   [hidden front matter](#optional-blocks-and-front-matter) too.
   Hiding a block leaves it in the shared notebook.

What history, branches and discussions travel with a notebook? Keep
that question explicit. Distinguish granting access to a notebook from
sending an individual correction or [publishing a separate view](#5-publish-a-form-from-a-private-document).

#### Can we collaborate without agreeing on one version?

[Try the quotation exercise](cobalt-familiar-conventions.md#three-trials-that-could-change-the-design).
Can a colleague try both a lower rate and an extra hour in private,
send only the rate proposal and recover the original? Ask each person
what the other can see before checking what was shared.

[Workspace discussion, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-61.md).
Can two people stay aware of relevant developments and borrow useful
work while each decides when their own draft changes? They might want
one shared result, or they might keep adapting different notebooks
for years. Try both outcomes.

Compare three ways of working in the same workspace. Can someone move
from watching to reviewing to contributing without choosing a permanent
role in advance?

| Situation | What to try | What to watch for |
| --- | --- | --- |
| Live session | One person edits a track. Others chat, point or follow along. Pass control to a reviewer. | Can each person tell who can edit, leave the shared view and return? What happens on disconnect? |
| Review | Leave a question on an entry at a particular revision. Let the author reply later. | Can both people recover the context after the author edits it? |
| Independent work | Start a copy at the revision under discussion and offer an alternative through the conversation. | Can the author try just that contribution and leave both drafts intact? |

**Who controls what becomes visible?** Test three choices separately.
May I learn that a revision exists? May I read it? Do I want any of it
in my draft? Try a quiet indication beside a paragraph, with the other
writer's consent. Use Compare to inspect the change, then take it, defer
it or leave it alone. Can a writer keep an unfinished idea private,
including the fact that they are working on it?

**How small can an exchange be?** Put a calculation in a
[sub-notebook](#share-a-whole-notebook). Borrow it, adapt the
surrounding notebook and later receive a correction to the original.
Can I see what it changes in my results, recall an earlier decision
and keep following that calculation alone? Offer an improvement back.
The [copy trial](#can-i-merge-a-returned-notebook-copy) currently shares
all retained history, including abandoned drafts. What evidence would
let a recipient review one contribution without disclosing the rest?

Compare live editing, occasional copies and optional notices on two
tasks. Take meeting notes together, then independently revise a rule
that affects a result and a conclusion. Where does isolation help?
Record interruptions, duplicated work, missed corrections and time
spent reviewing conflicts. Can people explain whose work changed and
why, even when they choose to keep different results?

The maintainer [accepted the offline two-writer trial](../.spiral/evidence/ACC-20261213-8K23W-85.md).
Try [sharing one correction](../README.md#can-i-share-just-one-correction)
and [updating a working copy](../README.md#can-i-update-my-working-copy-and-keep-editing).
A dashed line in History connects a taken edit to its source.
The two writers retain independent drafts throughout review.

Can Ben predict what leaves his copy, especially when two edits
belong to one prose section? Can Ada distinguish Ben's proposed
revision from her own decision about it? Does Ben know that closing a
discussion and sending a response are separate actions? The
[Workbench investigation](../.spiral/designs/DES-20261213-8K23W-75.md#workbench-integration)
identifies a future delivery path. Authentication, real storage
boundaries and independent review remain open.

**Where to go from here.** Try [portable notebooks](#one-notebook-one-resource)
first. Keep [delivery through a Solid inbox](#how-should-a-solid-inbox-work-across-devices)
open. Revisit [live collaboration](#does-this-history-help-or-hinder-collaborative-editing)
later. When we invite an AI, repeat the same tasks. Can it take the
initiative, ask a question, offer a change or edit alongside someone
when invited to do so? Can both participants follow the history back
to the point where they disagreed and try another approach?

#### Could Help be a Cobalt notebook?

[Auke’s proposal](../.spiral/sources/SRC-20261221-8K23W-471.md).
Write *Cobalt Help* as an ordinary notebook with a section for each
subject. Let someone browse or search the whole guide. From a control,
open the relevant section directly. Can the same kind of link take a
reader from a quotation to one section of its terms?

Start with the [Inspector help dialog](../src/calculation/dialogs.html).
When a reader is following **Used by**, open *Where is this value used?*
Give the short answer first. Include a working example with one rate
and two passages. Can the reader follow both uses in Help, then return
to the same Inspector trail and keyboard focus in their own notebook?
Keep the example independent of the reader’s data. Make the explanation
readable offline and with calculations stopped.

Try addressing a heading by its stable identity. Rename it, move it
and add another heading with the same title. If the target disappears,
explain that and offer the contents. Compare shipping a matching Help
revision with each editor release and linking to a newer edition.
Use the same sections for the [newcomer trial](#how-can-a-newcomer-tell-what-will-happen).

#### How can a newcomer tell what will happen?

[The maintainer raised this after the sharing trial](../.spiral/sources/SRC-20261213-8K23W-86.md).
Start with [Whose copy changes?](../README.md#whose-copy-changes).
Build short, searchable guides around people's tasks. Include a worked
example, pictures of the tracks, the exact buttons to use, what the
other person sees and how to recover from a mistake. Keep the guides
available offline and link to the relevant passage at the decision.

Try an optional AI assistant that uses those same guides. If Ben asks
“Will Ada see my other count?” while offering B1, can it point to the
actual preview, explain what is included and show him how to check for
B2? What if he put both numbers in the same prose section? If Ada asks
“Why hasn't Ben seen my reply?”, can it distinguish a saved reply from
a sent message and admit when it cannot tell whether Ben read it?

Start with the guide and the current action. Let the writer inspect
and choose any notebook context before it leaves the device. Keep
sending, merging and resolving under the writer's control. Provide a
route to the written answer when the assistant is unavailable or unsure.

Ask newcomers to predict the result before pressing a button. Compare
the guide alone with the guide plus assistant. Check accidental
disclosure, recovery from a mistaken choice and whether they can
repeat the task unaided. Where both groups stumble, try changing the
interaction itself.

#### Whose work am I continuing?

[Maintainer proposal, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-70.md).
Try **Continue in my Pod** as the default way to start editing someone
else's notebook. Leave reading available without copying. Start at a
chosen revision, keep a local working copy through disconnects and
show where it will be saved on reconnect. Keep the notebook identity
until the writer explicitly starts a separate work.

Follow one observation through three people. Ada publishes a count
of 13. Ben copies the notebook to his Pod and changes the count to 12.
Can he leave the two versions apart, offer a correction or later decide
to turn his fieldwork into a separate notebook?

| Action | What should History tell the reader? |
| --- | --- |
| Ben continues in his Pod | Ada started the notebook. Ben authored the correction. The storage location changed without reassigning the earlier work. |
| Ada merges Ben's offer | The merge records Ada's decision and links to both parent revisions. Each parent keeps its own author and origin. |
| Ben chooses a new notebook with a retained source link | Ben starts a new work with a new identity and a link to the source revision. Inherited revisions retain their attribution. Surviving paragraphs and calculations keep their identities. |
| Cara reviews Ben's notebook | Cara can distinguish Ben, the author of the derived work, from Ada, the source author. Which one should receive a question about an inherited calculation? |

Try recording a WebID for the author of each revision, merge, note and
reply, and the founding author of each notebook. What evidence backs an
attribution in a returned copy? Test an offline author without a WebID,
a later sign-in and an account change. Can we retain an unknown author
without crediting whoever imported the file? After compaction, can
readers still follow the parts of the chain the writers chose to share?

**Save, share and send.** Follow the [Documents layer proposal](https://github.com/muze-labs/solid-workbench/blob/62cf90c/design/solid-document-viewer-design.md#read-and-reply).
Default to a private note on the reviewer's Pod. Let the reviewer explicitly
write to a shared layer. Separately offer **Send note** or **Offer revision**
to the author through a Solid inbox. Show the proposed recipient's WebID
and exactly what they could read, including the quotation and any
history. Try sending a reference to a deliberately shared copy. Can
the recipient review one note without gaining access to the private
layer, or one correction without reading abandoned drafts?

#### How should a Solid inbox work across devices?

[The shared review trial](../.spiral/sources/SRC-20261213-8K23W-82.md)
raises a practical question. If Ada opens Ben's question on her phone,
what must happen before she can safely remove the notification and
still answer it on her laptop?

Try two test Pods and two devices for Ada. Start with
[Workbench's inbox client](https://github.com/muze-labs/solid-workbench/blob/62cf90c/packages/solid-app-data/README.md#L83-L84)
and check the applicable protocols and permissions on each Pod.
Follow one question, an offered revision and a reply through the trial.

1. **Write.** Discover Ada's inbox. Send a reference to the shared item
   and check what Ada can actually read. Try a missing inbox, refused
   access and a lost response after delivery. Can Ben retry without
   duplicating the offer or exposing private notes? Can he distinguish
   saving locally, saving to his Pod, delivery and Ada's acceptance?
2. **Read.** Take the laptop offline. On the phone, discover new items,
   check the sender's claimed identity and open the exact revision.
   Try duplicates, out-of-order replies and a link Ada cannot read.
   Where should read status and the discussion live? Reconnect the laptop.
   Can Ada review, take one edit, merge or decline exactly once while
   both independent drafts remain intact?
3. **Clean up.** Compare keeping notifications, explicit archiving and
   removal after a durable copy is available to Ada's other devices.
   Who may remove which item, and when? Would reading, replying or
   resolving ever be enough? Interrupt the archive and retry. Include
   unrelated notifications from another app and an unfamiliar message.
   Verify that neither is touched and that the original shared revision,
   discussion and decision remain available after cleanup.

Record what each device and Pod retains at every step, how much the
inbox grows and which failures require a person to act. Choose a
retention policy only after the second device can recover the review
without losing or replaying a contribution.

#### Can a conversation explain a revision?

Compare a note on a passage with [keeping an exchange from a working
experiment](cobalt-conversation-notebook.md#what-should-survive).
Can the reader recover which version each person or assistant saw?
In the [bird count trial](../.spiral/evidence/EVD-20261213-8K23W-68.md)
a question about 13 led to the correction to 12. Releasing both steps
left a readable message. Repeat with an edited calculation and an
assistant’s answer. Can the reader tell when the source is missing?

The maintainer [accepted the private trial](../.spiral/evidence/ACC-20261213-8K23W-72.md).
[Try it on the bird count](../README.md#why-did-the-count-change).
A writer can follow a question back to its original passage and forward
to the revision that resolved it. Notes stay local when exchanging copies.

**How much of a discussion fits on screen?** Try a more compact sidebar
and phone view. Can readers see several notes and replies together
without losing the passage, resolution status or easy access to actions?
Try moving repeated dates and revision details behind a disclosure
while keeping controls easy to tap and reach by keyboard.

**Who wrote each note and reply?** Try a short author name on the same
line as the message heading, with the full identity and WebID available
on demand. Can readers distinguish two people with the same name,
recognise their own replies and tell the reviewer from the author of the
revision? Check what remains clear offline when profiles are unavailable.

In the [Documents and Margin Notes investigation](notebook-annotations.md),
rich text travelled between editors in a local test.
The complete annotations refer to different kinds of targets. Can
Notebook reuse the editor and preserve a question at the original step
while showing the later change that answered it?

Try this first as a private note to a future self, then with a reviewer
and finally in a live session. Compare with the
[assistant discussion](#2-recover-the-thought-that-changed-my-mind).
Can the same tools serve a writer, a colleague and an assistant while
keeping clear who said what and who could read it?

1. In the [budget](#1-keep-that-calculation-working), ask whether all
   120 visitors pay. Start in chat. Later attach that remark to the
   original calculation. Can the same message become a comment on a
   passage, a review of a change or a proposal by acquiring a link?
2. The author accounts for 20 free admissions and links their reply
   to the revision where €250 became €150. Starting at either result,
   can a reader find the original question, the reasoning and the
   change? Can History show the discussions relevant at that step?
3. Let the author mark the issue resolved while the reviewer still
   disagrees. Could the reviewer keep the annotation on their own Pod,
   choose whom to share it with and annotate a public notebook without
   joining its workspace? Who decides what appears in the author's view?
4. Let the reviewer open the disputed revision, try a different rule
   in a copy and attach that revision to their reply. Can the author
   compare results, take just the rule and trace it back to the question?
5. Split the paragraph, join it again, then compact a copy. Ask which
   successor the comment concerns. What must survive to show the original
   passage? If access or history is lost, can the reader tell what can
   no longer be checked? Try undoing the edit without undoing a reply.

Test whether a workspace can bring people, documents, edit history and
conversations together while letting each have its own lifetime. When
a session ends, which remarks can become lasting evidence, who decides,
and what stays private when the notebook is shared?

#### When is a revision ready for editorial approval?

[Maintainer proposal, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-80.md).
Try an optional editorial process for a shared edition. Authors can
continue working independently. Before a revision can enter the edition,
require both of the following.

- **Every change has explicit approval** from the required number of
  distinct reviewers, one or more. Record who approved which change
  in which version. Can an editor approve a group of changes and still
  see exactly what that decision covers?
- **Every review comment is resolved.** Show the decision, who made it
  and the revision that addressed it. Should the commenter or an editor
  also have to approve each resolution? What if the author considers a
  question answered and the reviewer disagrees?

Have Ben correct a count and a caption. Ada approves both. Cara approves
the count but questions the caption. Under a two-reviewer rule the
editor should be able to see both obstacles to publication. Resolve
the question without approving the caption, then approve it. Change
the count again or reopen the question. Which decisions still stand?
Repeat after merging a track that changed the calculation behind the
count. Can a reader reconstruct why the previous edition qualified?

Decide who may approve, whether authors may approve their own work and
whether to enforce the rule at merge, publication or both. Which shared
review layers are in scope? Keep personal annotations private. If a
required layer is unavailable offline, distinguish an incomplete check
from a review with no open comments. Test whether deletion, filtering
or compaction could conceal an unresolved issue or erase approval evidence.

#### Which history travels with a published notebook?

[Original proposal](../.spiral/sources/SRC-20261216-8K23W-178.md) ·
[Decisions of 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md#history-and-privacy)

Make history an explicit publication step. Preselect kept revisions,
branch points and branch heads, including the main or current branch
and the selected state even between revisions. Omit intermediate editing
steps by default. Let the publisher choose more, less or no history.

Mark branches private while working and revisit that choice at any time.
Exclude private branches by default. If the selected state is private,
ask the publisher to resolve the conflict before release. Try inheriting
privacy on new branches. Check a public merge of a calculation developed
on a private branch containing a guest list.

Show material gaps by default without disclosing their contents. An editor
can omit history from a later edition. Someone with an earlier copy can
still combine compatible histories under the same identity. Test the
[fresh identity option](#who-decides-whether-this-is-the-same-notebook)
where reconnecting the two histories is undesirable.

Before release show what will travel, including hidden blocks, retained
history, attribution, assets, linked notebooks and embedded dependencies.
Keep the working copy unchanged. Try a [read-only edition](cobalt-commercialisation.md#templates-and-read-only-editions)
and check recovery of private experiments.

Preview the edition as a reader. Open it offline in a fresh browser
and inspect the actual file for discarded wording, private descriptions,
unselected branches and links back to private material. Can the writer
keep editing the original with its entire history intact? Check that a
later save cannot silently publish a new draft.

#### Can Muze publish an article and keep the working notebook?

[The Muze proposal](../.spiral/sources/SRC-20261213-8K23W-87.md) connects
the knowledge base to the publishing workflow. Try one article about
a technical decision. Keep the alternatives, experiments and discussion
in the notebook so a colleague can recover why Muze made the choice.
Can someone searching the knowledge base find the current guidance,
then follow it back to the reasoning if they have access?

1. **Choose a revision.** Mark the agreed version and continue editing
   the working copy. Try the [editorial checks](#when-is-a-revision-ready-for-editorial-approval)
   on that exact revision. Can the editor still publish the reviewed
   wording after a new draft has begun?
2. **Preview a static edition.** Assemble the selected article text,
   public byline, images, captions and links. Freeze a calculated result
   at its reviewed value. Inspect the files in a fresh browser without
   notebook access. Check for deleted text, other branches, comments,
   private URLs, hidden metadata and dependencies on the live source.
   Keep the full working history intact.
3. **Hand off to a channel.** Try a website preview and a second
   destination such as a newsletter. Can each use the same edition
   with its own layout? Distinguish preparing the files from sending
   them and confirming publication. Keep a private record of the source
   revision, edition and destination for each successful handoff.
4. **Correct one fact.** Compare the working draft with what went to
   each destination. Update only the website. Can a colleague tell
   what readers saw in the newsletter, what changed on the site and
   what still awaits review? Can they recover the published edition
   after the working history is compacted?

Try manual handoff first. Decide what the knowledge base should index
and what a publishing channel needs before choosing an export format
or automating delivery.

#### Why did the same lesson get a different review?

[Research question, 14 December 2026](../.spiral/sources/SRC-20261214-8K23W-105.md).
Curriculum writers develop both teaching material and the methods they
use to review it. Can a colleague start with a published lesson and
recover which guideline applied, how the tool interpreted it and why
the team chose that wording? Can another team borrow the method?

Start with an existing [SLO curriculum goal](#can-a-notebook-query-a-service-i-approve)
to test how a change at the source affects a review.

Try a fictional lesson about shadows. In the morning pupils predict
where a shadow will fall at noon. At noon they mark its position.
A guideline asks pupils to predict before observing. A checker flags
the noon activity because it contains no prediction.

1. **Grow a tool from a note.** Start with the two activities in prose
   and a reviewer's question in the margin. Let the writer arrange the
   activities in a grid and turn the guideline into a check. Can they
   move between prose and grid without retyping or losing the question?
   Record where they need help or a change to Notebook.
2. **Dispute the warning.** Let one expert add a second prediction,
   another clarify that a prediction can cover several observations,
   and a third adapt the checker to look at earlier activities. Vary
   one thing at a time. Try a lesson where the only prediction comes
   *after* the observation. Which changes hide a real omission? Keep
   the alternatives and the reasons for the team's decision.
3. **Revisit an edition.** Hand the chosen lesson to a colleague as
   a printable page and as structured data for a mock catalogue. Later,
   change the guideline and checker. Can the colleague trace either
   edition to the exact lesson, guidance and tool used at review,
   reproduce the old result and explain why today's result differs?
   Check what they can learn without access to private drafts.
4. **Lend the method.** Ask another team to adapt the check for a
   weather diary and offer an improvement back. Can the first team
   try it on earlier lessons without adopting the second team's rules
   or sharing either team's private notes?

Compare with exchanging a document, a spreadsheet and review comments
by email. Count repeated entry, missed warnings and requests for help.
Ask a newcomer to explain one decision without the original authors.
Which links between the three histories helped? Would a short decision
note and a saved example have served just as well?

#### Does this history help or hinder collaborative editing?

[Maintainer question, 13 December 2026](../.spiral/sources/SRC-20261213-8K23W-39.md).
A shared starting point, visible forks and comparison could help two
writers explain their choices and recover work. The current local
history numbers steps independently on each device. Two offline edits
can both become step 7. The [merge study](#should-two-tracks-meet-again)
uses stable identities across copies and can combine independent word
edits during review. What changes if both writers can type on the same
track at once? Compare this with handing over control in a live session.
How can the participants tell whether a fork was an intentional
alternative or the result of losing their connection?

Try the same note with two people. Test live edits, then disconnect one
writer and let both continue. Change separate cells, different words in
one paragraph and finally the same count. Reconnect in either order and
repeat a delivery. Can both writers account for each edit and reach the
same result without losing either contribution? Which cases deserve
an explicit choice? Try intentionally keeping two versions too.

Compact one copy before the other returns. What identity, authorship
and ancestry need to survive to recognise shared work? Which private
branches, deleted passages and discussion must stay on the device?

**Undo only my own changes.** Start with the maintainer's hypothesis
that each writer's Undo and Redo follow their own edits. Keep browsing
older versions private. Test the reversal as a new shared change so
both people see the result.

- I add “at dawn” and you correct “east” to “west” in the same paragraph.
  My Undo should remove “at dawn” and keep “west”. Try Redo after another
  correction. Restoring the previous paragraph would lose your work.
- I change 13 to 4 and you correct 4 to 5. Can the editor explain that
  my edit has already been replaced, preserve 5 and show what happened?
  Try a dependent sentence and a paragraph split too.
- I edit on a phone and laptop. Does “my last change” mean the last on
  this device or the last by me anywhere? Try an assistant edit I accept.

Two precedents to test. [Yjs UndoManager](https://docs.yjs.dev/api/undo-manager)
can select transactions by origin. An origin can identify an editor
binding, so deciding which edits belong to a person across devices is
still our question. [ProseMirror's transformation guide](https://prosemirror.net/docs/guide/#transform)
describes inverting individual steps and mapping them across other
edits. Try those ideas against the notebook's whole-part history,
including code, cells and formatting. No library choice is implied.

Compare exchanging the existing steps with keeping a separate record
of concurrent edits beneath the writer's history. Judge both by recovery,
agreement after reconnection, privacy and whether the writers can
explain the outcome. Leave the synchronisation method open.

### 5. Publish a form from a private document

**Can the author of the opening budget give other organisers a working
calculator simply by choosing what to ask and what to show?**

Return to the calculation from experiment 1. In the private document,
select **Balance for drinks** and ask **Let someone else try this**.
Work backwards from the result. For each value it depends on, the author
can ask the visitor, supply a public value or use another calculation.
Keep intermediate results out of the way unless the author wants to
explain them.

| What the author chooses | What the visitor experiences |
| --- | --- |
| Ask for attendance and free places | “How many people are coming?” and “How many get in free?” |
| Ask for ticket price and printing cost | Two amounts in euros, with no private estimates filled in |
| Reuse the calculation for paying visitors and the balance | With 120 visitors, 20 free places, €5 tickets and €350 printing, the result page says “You have €150 left for drinks.” |
| Show a different message for a shortfall | With 80 visitors and the other answers unchanged, “You are €50 short.” |

Let AI suggest questions, units and an order. Let the author correct them
and try the same questions on one page or as a step-by-step wizard. Can a
visitor go back and change an answer without starting over? Can the author
change the wording without touching the calculation?

**First trial.** Preview a separate public resource locally using a chosen
revision. Assemble it from the approved questions, rules, values and result
presentation. Show everything that would be delivered, including constants
and dependencies. Treat any rule or value sent to the browser as public.
Try withholding the printing cost. If the result would reveal it by
subtraction, ask for a visitor-supplied cost or leave that result out.

[Embark and Claude’s artifact sharing](cobalt-conversation-review.md#keep-a-useful-result-without-exposing-the-investigation)
suggest testing what stays with a tool. Keep the explanation for the 20
free places. Leave an unrelated attachment and a private discussion in the
author’s working material. Can a recipient use the calculator and explain
its rule without receiving either?

Open the preview in a fresh browser profile with no access to the private
document. Inspect the delivered files and network requests for private
URLs, draft values, notes, history and assistant exchanges. Run two
independent sessions. Answers stay with each visitor and leave the author's
working values unchanged. Change the private calculation and check that
the public version stays put until the author deliberately republishes.

**Then try a survey.** Ask which dates visitors can attend, how many people
they expect to bring and which activities interest them. Let the organiser
use the responses to estimate attendance in the original budget. Can they
compare that estimate with their own before deciding which to use?

A wizard changes how questions are presented. Collecting responses is a
separate choice. Before submission, show what will be sent, where it goes
and who can see it. Test a retry after an interrupted submission and
whether a public summary can reveal an individual answer. Keep the
response destination independent of the private notebook.

**Decision.** Can the author predict what becomes public, and can visitors
tell whether their answers leave the device? Compare the results with the
private calculation at the chosen revision. Record what the environment
could derive from the calculation and what required the author's judgment.
If collecting responses needs a new service, investigate that separately
from publishing a calculator.

#### Can we publish a program from a notebook?

[Research question, 18 December 2026](../.spiral/sources/SRC-20261218-8K23W-305.md) ·
[Literate programming proposal and worked example](cobalt-literate-programming.md)

Return to [visitor 121](#1-keep-that-calculation-working). The organiser
decides that each €5 ticket admits up to two people in the same order.
Can they keep that decision, explain the calculation and give the
booking website a working function without anyone rewriting it?

1. **Keep the example as a test.** Ask the organiser to record €305
   for one order of 121 people. Show why the budget gives €302.50.
   Round up to whole tickets, then change the attendance estimate.
   Does the example still test the original decision? Remove the
   rounding and check that the test fails again.
2. **Build from a kept revision.** Try a standalone tool first. Select
   `revenue` and review every dependency, including the hidden helper
   `ticketsNeeded`. Generate a JavaScript module, tests and a README.
   Moving the explanation should leave the module unchanged. Check all
   three files for private material. Keep the link from each test to
   its original passage private. Run tests only on explicit request.
3. **Hand the files to a developer without Cobalt.** Can they run the
   tests and tell whether to call the function per event or per order?
   Two people booking together pay €5. Booking separately costs €10.
   Which part of the explanation helped them spot the difference?

The proposal reports a check of six examples against a hand-written
module. Extraction from a notebook and the handoff remain untested.
If both work, [try part of a Muze library](cobalt-literate-programming.md#a-second-trial-with-a-muze-library)
against its unchanged test suite. Can a second developer fix a real
issue starting from the notebook?

## Commercialisation

**Can someone earn a living sharing expertise through notebooks while
readers and authors remain free to choose who they work with?**

[Maintainer direction](../.spiral/sources/SRC-20261217-8K23W-235.md) ·
[Commercial research questions](cobalt-commercialisation.md)

Return to this question after people have shown they can [use, learn
and borrow](#use-learn-and-borrow) independently. Follow a teacher who
offers a lesson to other teachers through a trusted publisher. Can the
publisher handle the business while the teacher keeps control of the
work? Could another group run a competing marketplace using notebooks?

Try a library update, a publisher disappearing before disclosure and a
reader selling an adaptation after disclosure. Check who can still get
the work, who gets paid and where someone needs permission from Muze.

## How we decide

[Before acting on each Notebook request or decision](../.spiral/sources/SRC-20261219-8K23W-389.md),
check it against this roadmap and the [independent design review](independent-design-review.md).
Raise any conflict or material concern with Auke before proceeding.
Explain what would change for the person doing the work and whether
the concern comes from an agreed decision or an open hypothesis.

Choose questions that help explain a real difficulty someone encounters
in their work. Explore the notebook studies independently as needed.
Review the evidence from readers before starting commercial trials.

The [passages](cobalt-passages.md) and [compositions](cobalt-compositions.md)
briefs contain earlier starting proposals. The [first calculation
study](#1-keep-that-calculation-working) explored AI assistance early.
The [current collaboration work](#can-we-collaborate-without-agreeing-on-one-version)
continues with human participants. This roadmap leaves the
Workbench roadmap and its implementation priorities unchanged.

Read the [project context](../.spiral/project-context.md) before planning.
For each [Spiral cycle][cycles], agree one question with the maintainer,
describe current behaviour and the gap, and decide what would change our
minds. Follow the host repository's branch and evidence rules.
The [standalone trial](../.spiral/cycles/CYC-20261215-8K23W-108.md)
covers the file experiment alone.

At evaluation, keep a short record of the starting assumption, what someone
actually tried, what surprised them, which parts were simulated, and what
we can remove or simplify. Link the evidence and human decision here.
Apply the [gentle slope questions](#from-writing-to-programming).
Record what the person could finish unaided, how they found the next
step and where they needed help or a change to Cobalt. Distinguish an
automated demonstration from evidence that someone discovered it.
Revisit the order of experiments after each result.

For Workbench trials, start on a phone and include keyboard and assistive
technology review. Check recovery after reload, disconnection, account
changes and conflicting edits. Measure the cold cost and time to the first
useful action, including what AI adds. Keep automated results, participant
observations and human acceptance distinct.

### Outside review for cycle planning

[Claude’s architecture and tech-debt review](claude-notebook-architecture-review.md)
covers [the accepted table cycle](https://github.com/muze-labs/cobalt-notebook/commit/6691ac2).
[Auke supplied it](../.spiral/sources/SRC-20261219-8K23W-383.md) as an
independent code review. Claude ran the standalone tests and did not
exercise the assembled app in a browser.

When planning a cycle, identify which finding could change the choice
of experiment. Check it against current code and a concrete author or
reader task. When revisiting the roadmap, compare our independent findings
with Claude’s ranking. Record disagreements, evidence and any change of
priority. Recheck proposed library boundaries against the
[working demos](#architecture-review-after-the-working-demo) before extraction.

For example, the pinned Workbench StateGraph already imports OLDM.
Measure repeated parsing and writing separately from dependency size.
For [sidebar loading](#load-history-and-the-inspector-on-demand), compare
first use and offline readiness as well as startup cost. The full graph
remains advisory. The [final cycle measurement](../.spiral/evidence/EVD-20261219-8K23W-332.md)
was 377000 bytes gzip including the callback.

## Research trail

- [Intelligent UI](../.spiral/sources/SRC-20261219-8K23W-314.md)
  informs the experiment with [generating and keeping interactive
  views](#can-a-notebook-make-an-interface-for-the-question-at-hand).
- [Familiar conventions](../.spiral/sources/SRC-20261217-8K23W-303.md)
  connects [earlier projects](cobalt-familiar-conventions.md#what-earlier-projects-can-teach-us)
  to trials of learning by editing, naming rows and sharing alternatives.
- [From writing to building](../.spiral/sources/SRC-20261214-8K23W-92.md)
  records how the roadmap's opening question grew out of the discussion
  of [Glamorous Toolkit](#what-can-we-learn-from-glamorous-toolkit).
- [Upwelling](https://www.inkandswitch.com/upwelling/) explored private
  drafts, live writing and review for a common publication. Compare its
  findings with the case where two notebooks stay different.
- [Programming for Wizards, chapters 11–16][wizards] asks which assumptions
  cross a boundary, who makes a choice and when it needs to be made.
- [Formality Considered Harmful][formality] and [LAPIS][lapis] explore the
  cost of asking for structure and ways to recognise it in existing text.
- [Potluck][potluck] and [Embark][embark] show gradual enrichment and
  report difficulties with parsing, reuse and extending the available tools.
- [Explorable Explanations][explore] and [Codestrates][codestrates] offer
  different approaches to making an argument or a program open to experiment.
- Compare [W3DS identifiers][w3ds] and [registry lookup][w3ds-registry]
  with [discovery through a reader's network](#where-would-you-look-for-a-copy).
  [Solid Protocol][solid] is the target environment.
- [Workbench's roadmap][suite], [moldable apps][moldable] and [assistant
  design][assistant] describe the integration direction. The [assistant
  preview][preview] uses a mock model. Live Notebook toolmaking remains open.
- [Revisions source and tests][revisions] and [comparison source][compare]
  accompany the local demonstrations. Their examples establish what the
  prototypes can do. Whether people want to work this way is still open.

[wp8]: https://learn.microsoft.com/en-us/previous-versions/windows/apps/hh202915(v=vs.105)
[design-notebook]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.html
[design-components]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/index.html
[budget]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.js#L26-L37
[keep]: keep-this-source.zip
[demo]: cobalt-revisions.html
[ranges]: cobalt-ranges.zip
[handoff]: cobalt-handoff-study.zip
[revisions]: cobalt-revisions-source.zip
[compare]: compare-a-change-source.zip
[cycles]: ../.spiral-core/docs/cycles.md
[views]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/design/solid-workbench-embedded-app-views-design.md
[regions]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/presenter/src/components/regions.mjs
[mixed]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/example-app/notebook.html
[movement]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/notebook/src/notebook.ts
[image-adapter]: https://github.com/muze-labs/cobalt-note/blob/570179c73d4c6fca5044dede4d606a8f14bf1196/packages/image-note/src/index.ts#L222-L247
[rename]: https://github.com/poef/programming-for-wizards/commit/0d7f183a7a91304c1de555cbc6b62d3ad9bdf4d5
[wizards]: https://github.com/poef/programming-for-wizards/tree/0a517b3265caaf413fd8a38655d51514b9cffb14/content/chapters
[formality]: https://people.engr.tamu.edu/shipman/formality-paper/harmful.html
[dynamic-media]: https://worrydream.com/refs/Kay_1976_-_Personal_Dynamic_Media_%28LRG%29.pdf
[hypercard]: https://kar.kent.ac.uk/100261/1/J.%20Jakubovic%20-%20Technical%20Dimensions%20of%20Programming%20Systems%20-%20PPDF.pdf#page=12
[hos]: https://people.engr.tamu.edu/shipman/hos/hos-short.html
[org-agenda]: https://orgmode.org/manual/Agenda-Views.html
[org-babel]: https://www.jstatsoft.org/article/view/v046i03
[webstrates]: https://webstrates.net/
[coda-event]: https://coda.io/solutions/case-studies/lenny-and-friends-summit
[lapis]: https://groups.csail.mit.edu/graphics/lapis/doc/papers.html
[potluck]: https://www.inkandswitch.com/potluck/
[embark]: https://www.inkandswitch.com/embark/
[explore]: https://worrydream.com/ExplorableExplanations/
[codestrates]: https://codestrates.projects.cavi.au.dk/
[gt-inspector]: https://book.gtoolkit.com/what-is-glamorous-toolkit--2tbpqa98apus4jnjk6bt9r8k8
[gt-once]: https://book.gtoolkit.com/throwaway-analysis-tool-98p0539szb7yufog2o59b7pf9
[gt-lepiter]: https://book.gtoolkit.com/lepiter--a-single-starting-point-for-scrip-2sslgxkw1agkq7liw4heoqycp
[gt-diary]: https://book.gtoolkit.com/project-diary-dyquv1ad359wsnwasp6hwkgcj
[w3ds]: https://docs.w3ds.metastate.foundation/docs/W3DS%20Basics/getting-started
[w3ds-registry]: https://docs.w3ds.metastate.foundation/docs/Infrastructure/Registry
[solid]: https://solidproject.org/TR/protocol
[suite]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md
[paragraph-keys]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/interactions.mjs#L168-L182
[paragraph-split]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/interactions.mjs#L362-L388
[paragraph-graph]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/document.mjs#L190-L213
[moldable]: https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md
[assistant]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-ai-composition-design.md
[preview]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/examples/assistant/panel.mjs
