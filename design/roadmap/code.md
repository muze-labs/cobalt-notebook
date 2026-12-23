# Modules, code navigation and reuse

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Code blocks are optional

[Reader workflow](../../.spiral/sources/SRC-20261219-8K23W-354.md).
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

## Can modules make a large notebook easier to navigate?

[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-272.md).
Group related values, calculations and functions in modules within one
notebook. Try a quotation with Labour, Materials and Tax. Can a writer
browse Tax across the three pivots, follow a dependency into Labour
and return to the same group? Keep ungrouped definitions easy to find.

Start with organisation alone. Moving or renaming a group should
preserve existing names, references and results. Keep one notebook,
with no additional imports, execution boundaries or approvals.

## Write a complete JavaScript module in a notebook

[Preferred first trial](../cobalt-literate-programming.md#start-with-an-existing-javascript-file).
Keep an ordinary JavaScript file authoritative and put the explanation,
examples and tests alongside it in a companion notebook if maintaining
the connection stays simple. Compare with authoring a module inside
Notebook and generating a module from selected definitions.


[Auke’s request, 21 December 2026](../../.spiral/sources/SRC-20261221-8K23W-411.md).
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

## Explain a definition without surrounding prose

[Maintainer suggestion, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-257.md).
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

## What can this notebook do and can I build on it?

[Maintainer proposal, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-254.md).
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
   caller or [a named service](tables.md#can-a-notebook-query-a-service-i-approve).
   Can the reader explain what data could leave, find the decision and
   change it? Opening the inspector grants nothing. Keep personal
   decisions local when sharing or borrowing.
3. **Can I create a notebook from this one?** Show the licence and
   explain in plain language what the reader may copy, adapt and share.
   Try **Create notebook from this one** with a template that permits
   adaptation but uses a library that must stay linked. Preview what
   comes along, what stays linked and what credit is due. Identify
   missing terms or restrictions before the reader starts a new work.

Ask a second writer to [borrow the method](distribution.md#use-learn-and-borrow) on a
phone, then reopen offline. Can they identify the source, keep private
records out of the copy and tell which permissions they must decide for
themselves? Leave sales and [disclosure dates](../cobalt-commercialisation.md#what-becomes-public-and-when)
to the separate commercial study.

## Where is this definition used?

[Cycle 284 accepted, 17 December 2026](../../.spiral/evidence/ACC-20261217-8K23W-288.md).
[Try the inspector](../../README.md#find-where-a-value-is-used).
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

## Is anything missing or unused?

[Notebook checks](../../.spiral/sources/SRC-20261223-8K23W-628.md).
Try an on-demand review from the Inspector. Use the same relationships
as Uses and Used by. Select a finding to open the exact occurrence on the
existing trail. Keep the review separate from creating a definition.

- **Missing** means a named reference has no matching definition in the
  available scope. Try classes, custom properties, commands, values,
  calculations and functions. A class can be an intentional marker and
  a CSS variable can have a fallback. Explain the finding in context.
- **No local uses found** means no consumer was found here. Include displayed
  results, controls and commands as consumers. Distinguish shared definitions
  that other notebooks may use. A pair of functions can call each other yet
  have no path from any displayed result or command.
- **Could not check** covers unavailable linked sources, parse errors and
  dynamic lookups. Keep the existing distinction between code references
  and observed uses. Do not execute code or fetch private sources to fill gaps.

Try the Buttons guide with and without Film club. Does the review help
the author find a typo without encouraging removal of a published style?

## Can I review just the code that changed in a linked notebook?

[Cycle 295](../../.spiral/cycles/CYC-20261217-8K23W-295.md) uses the same
line comparison in linked updates and in History, including definitions
that have no visible code block. [Try it in the inspector](../../README.md#try-a-linked-function).

[Maintainer question, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-265.md).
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

## Reading calculation code

[Later work](../../.spiral/sources/SRC-20261216-8K23W-210.md). Try a small
language marker and syntax highlighting when the formula is open.
Keep the collapsed view compact. Check that long lines wrap, the caret
stays aligned and the code remains legible without color.

[Auke reports caret drift in Inspector](../../.spiral/sources/SRC-20261220-THNM9-1.md#inspector-caret-alignment).
The transparent editor and highlighted code appear to use different
line heights. Open `payingVisitors` and click a character on the first,
middle and last lines. Check that typing and selection land on the
visible text. Compare line height, padding, wrapping and scroll position
across both layers at phone and desktop widths and increased text size.

## Switch between a feature and a layer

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
