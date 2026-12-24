# Now · 24 December 2026

[Accepted cycle 514](../../.spiral/cycles/CYC-20261222-8K23W-514.md) ·
[Try the standalone files](../../demos/README.md#try-a-standalone-html-file).
[Accepted cycle 519](../../.spiral/cycles/CYC-20261222-8K23W-519.md) · [Try the figure toolbar](../../demos/README.md#add-an-explanation).

## Demo priority

[Accepted cycle 652](../../.spiral/cycles/CYC-20261224-8K23W-652.md) ·
[Edit The DS and make a proposal](../../demos/README.md#edit-the-ds-and-make-a-proposal).
The guide, The DS, Muze and the documents now exercise different
choices about which layouts and tools to pass on. Auke deferred
[editor system notebooks](systems.md#editors-supplied-by-system-notebooks).
One question for discussion is what a CSS download should contain
when Muze selects only one component.

[Auke’s priority](../../.spiral/sources/SRC-20261224-8K23W-649.md) is
[The DS as a complete, editable notebook](../notebook-views.md#alter-fork-and-adopt-the-ds).
Keep the first demo’s visual quality. Show a film club forking the guide,
altering it and adopting its edition in the weekend report. Start with
one button and follow its rule through the whole exchange.


[Accepted cycle 551](../../.spiral/cycles/CYC-20261223-8K23W-551.md) ·
[Try The DS and the ticket report](../../demos/README.md#the-ds-and-the-ticket-report).
[Try the native Buttons article](../../demos/README.md#author-the-buttons-article-in-cobalt).
The [maintainer found the scope had grown](../../.spiral/sources/SRC-20261223-8K23W-646.md).
Prioritise a short demonstration of the guide changing the weekend report.
Could the [radius slider exercise a notebook command](views.md#try-the-radius-slider-as-a-command)?
Can authors find the source from the rendering?
Can an author discover that naming a component makes it available
for the film club to copy?
Can a reader preview changes side by side, tell which style is saved
and follow it back to the
[notebook that supplies it](../notebook-views.md)?
The next design question is [how to keep the page when editing](../notebook-views.md#keep-the-page-when-editing).
Can an author [reuse the paired header](views.md#let-anyone-pair-two-notebooks)?
Keep [active reading](links.md#keep-private-notes-on-any-notebook) on the roadmap.

## Investigate intermittent Shift-reload delays

After [Shift-reload](../../.spiral/sources/SRC-20261223-8K23W-635.md), the
[“Opening notebooks...” toast](../../.spiral/sources/SRC-20261223-8K23W-640.md)
sometimes stays on screen for a long time.
Compare repeated normal and forced reloads of the same notebook in the same
profile. Capture a fast run and a slow one. Record when the toast appears
and clears, the first readable content, and when editing responds. Separate
network and service worker timing from local storage, parsing, rendering and
editor startup before assigning a cause. Check whether a background task
can keep the toast visible after the notebook is already usable.

## Workbench handoff

Can someone new to Solid open the quotation, try a rate and take their
own copy into [Workbench](workbench.md#can-a-notebook-introduce-someone-to-solid-and-workbench)?
The standalone file opens without an account. Its Workbench link opens
a separate app and leaves the changed quotation behind.
Check [revision sync](history.md#what-does-keeping-a-revision-send)
against a real Pod.

## Open question

Can a new author find the figure toolbar unaided? Could a notebook
supply [commands and views](links.md#what-can-a-reader-do-with-a-piece-of-content)
for this interaction?

## Latest accepted experiment

[Cycle 543](../../.spiral/cycles/CYC-20261223-8K23W-543.md) · Great Library 02 painted prose in 0.95 s and switched to Edit in 0.50 s in local Chrome.

## Earlier authoring experiment

[Cycle 525](../../.spiral/cycles/CYC-20261223-8K23W-525.md) ·
[Give the quotation a button](../../demos/README.md#give-the-quotation-a-button).
Auke tested enhancing an existing notebook. The console defines actions
and the writer selects them on the page. Adding a button still feels
clunky. Revisit [Forms in the floating toolbar](editing.md#forms-in-the-floating-toolbar)
later. Calculations now read the open notebook through `notebook`.

## Diagnostics to revisit

Can a writer diagnose a failed calculation in the [console and Inspector](console.md#explain-a-failed-calculation-in-inspector)?
Defining `function foo() { foobar }` succeeds. Calling `foo()` should
identify the missing name. Compare a syntax error with a runtime error
and try an optional trace. Keep the report local and the code easy to retry.

## Experiments to revisit in order

1. Reuse an [ordinary view](views.md#one-value-several-views) in another placement. Test the weekend table after a query comment or filter. Its caption and headings should survive.
2. Try editing the [Table view in a system notebook](systems.md#can-a-notebook-define-the-table-view-used-by-notebook-itself).

[Reconsider the sequence](../../.spiral/sources/SRC-20261221-8K23W-472.md)
after each trial. [AI conversation](../../.spiral/sources/SRC-20261221-8K23W-479.md)
waits for reusable controls. Before exposing edits through an assistant
or broker, revisit [stale edits](development.md#how-can-a-caller-tell-whether-an-edit-still-applies).

## Evidence still missing

Can an independent reader [question the workshop quotation](../../demos/README.md#workshop-quotation)
without instructions? Compare with the [curriculum example](../independent-design-review.md#three-demos-in-order)
before generalising from the weekend demos. Automated trials leave this open.

[Decisions](constraints.md) · [Topic index](../research-roadmap.md) · [Research status](../cobalt-research-status.md)
