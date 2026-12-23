# Views, placements and inspecting results

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

[View architecture and The DS style guide](../notebook-views.md) ·
[Demo direction](../../.spiral/sources/SRC-20261223-8K23W-550.md)

## Separate source placements

[Source as its own block](../../.spiral/sources/SRC-20261223-8K23W-596.md).
Try placing HTML or CSS as a separate reference to the original source.
Follow Uses and Used by between placements and definitions. Check what
happens to descriptions, names and the rendering when a placement moves
or disappears. Keep component editing in one Inspector.

## Start a template from data

[Later, generate bare HTML from a JSON dataset](../../.spiral/sources/SRC-20261223-8K23W-622.md).
Offer an editable starting point in the component Inspector. Map object fields
to SimplyFlow fields and arrays to list templates. Try dotted names for
nested properties and `:value` for scalar rows. Keep existing HTML and
data intact. Show where an empty list gives no evidence about the row
or where records disagree. Check the generated bindings against the same
data and preview them before the author adds layout and CSS.

## Try the radius slider as a command

[The proposed experiment](../../.spiral/sources/SRC-20261223-8K23W-580.md)
starts with a working button and its existing CSS. Offer a range control
for a notebook value called radius. The old demo used 0 to 24 pixels in
whole steps. Its direct preview handler is the behaviour to compare.

A command should pass the chosen number to a selected notebook action.
The current action runner can already assign one numeric binding. The gaps
are a range placement and a link from that binding to a CSS custom property
with a unit. Project radius as pixels into `--ds-button-radius` without
giving the action general stylesheet access. Try the same action from a
reset button. Keep the rendering sandboxed.

Test keyboard steps and dragging. One gesture should make one undo step.
Check how authors move from a literal CSS value to this link and back.
Reader experiments should stay private. A linked notebook should only
adopt a kept style through the existing explicit revision choice.

## Let anyone pair two notebooks

[The tabbed header in the style guide](../../.spiral/sources/SRC-20261223-8K23W-555.md)
should be a reusable view. Try starting from two ordinary notebook links.
Let the author choose their order and labels. Offer a tab for each title
and **Side by side**. Preserve position, selection and unfinished work
in each pane. Let readers choose Read or Edit independently where allowed.

Test the same header with [a book and personal notes](links.md#read-alongside-a-personal-notebook)
and with The DS and a report. On a phone, can someone consult one pane,
write in the other and return to the same passage? Pairing must confer
no permission to change the other notebook or publish a private destination.
The style guide already uses a separate header template. Choosing a pair
inside Cobalt and two independent editors remain future work.

## How should a value appear?

Try [the same definition in prose, a table and a code block](code.md#code-blocks-are-optional).

[Maintainer direction](../../.spiral/sources/SRC-20261216-8K23W-231.md).
Start with JavaScript’s ordinary `String(value)` for a calculation result.
Leave `undefined` without a figure. The same value can appear in the
calculation block and several sentences.

Later, let the writer assign or create a SimplyFlow view template for
a value. Try showing a list of daily revenues as a table. Can the writer
change the presentation without changing the calculation?

## Designing a form in the notebook

Future exploration from Auke, 22 December 2026. Revisit his earlier
SimplyEdit form builder when the archive is available. Discuss which
authoring choices worked, what got in the way and what to carry forward.

Start with an ordinary paragraph in the [reader trial](workbench.md#open-a-notebook-as-a-reader).
Can the author select a named value and choose a control, question and
units directly on the page? Try “Construction increase (%)” for
`increase` in North Quay. Keep the existing calculation and let other
placements choose their own labels. Try grouping fields and changing
their order using the same editing tools as the rest of the notebook.

Check the result with a keyboard and on a phone. Keep incomplete entries
available for correction and make clear which values drive the result.
Consider [publishing a form](publishing.md#5-publish-a-form-from-a-private-document)
separately, including which private data must stay behind.

## One value, several views

[Maintainer decision, 22 December](../../.spiral/sources/SRC-20261222-8K23W-487.md).
Everything that appears in a notebook uses an ordinary view. A
calculation supplies data. For example, the same Table view can show
entered ticket sales and calculated paying visitors. Whether a cell
can be edited or explained depends on what its source supports.

[Presentation belongs to the placement](../../.spiral/sources/SRC-20261222-8K23W-488.md).
The dataset supplies defaults. Each placement can set its own caption,
headings, column order and formatting. Changing a heading in one
placement leaves the field’s identity, its name in calculations and
other placements unchanged.

**Regression to test.** Add a comment to the weekend query, then try
a filter that keeps every row. The caption and column labels should
survive both edits even when cell explanations are unavailable. Show
the same rows twice. Label `paid` as *Tickets* in one table and *Paying
visitors* in the other. Change the data and check that both tables
update while each keeps its own heading.
If an output field disappears or changes meaning, how can the writer
recognise and repair a missing association?

[Agreed during the weekend demo](../../.spiral/sources/SRC-20261219-8K23W-397.md).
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

For calculated arrays, the [worker projection](../../src/calculation/table-result.mjs)
currently declines tables above 500 rows, 64 keys or 4,000 cells. Test
bounded access before rendering. Sorting and filtering a single page
cannot answer a question about the whole result. Preserve the worker
boundary, keep untrusted objects out of the editor and measure the
cost of processing the full input separately from drawing a page.

## Can a notebook make an interface for the question at hand?

[Maintainer request, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-314.md).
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
ChatGPT](../cobalt-conversation-review.md#turn-a-repeated-question-into-a-control).
Move the attendance slider while a graph is arriving. Check that the
slider keeps its value and focus and the graph uses the chosen count.

Repeat the [earlier proposal to lend someone a comparison](../cobalt-compositions.md)
with this tool. Let a second organiser borrow the view and adapt it to
their own budget, without AI or access to the first budget.
Explore whether the same view can become a [published calculator](publishing.md#5-publish-a-form-from-a-private-document)
or part of a [SimplyFlow web app](systems.md#can-a-notebook-become-a-simplyflow-web-app).

Follow the [system notebook execution study](systems.md#programming-with-system-notebooks).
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

## Insert a calculated result as a block

[Demo feedback](../../.spiral/sources/SRC-20261219-8K23W-396.md).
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

## Show the result with or without code

[Demo feedback](../../.spiral/sources/SRC-20261219-8K23W-395.md).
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

## Inspect an object

[Standalone proposal](../cobalt-inspecting-linked-values.md) ·
[Maintainer request](../../.spiral/sources/SRC-20261221-8K23W-462.md).
Can a reader tell when the customer and payer refer to the same
organisation? Compare two records with identical names to two paths
to one record. Follow the link back to the quotation and find the
amount due. Try a read-only offline explorer alongside the supplied
source, with JavaScript, JSON and JSONTag fixtures. Keep opening a
value inert. Decide on integration with Inspector, linked data and
template reflection separately after the trial.

[During the €540 weekend demo](../../.spiral/sources/SRC-20261219-8K23W-394.md).
Can the reader follow the weekend total to the actual data behind it?
Keep the report's table on the page. In Inspector, try expanding
`breakdown`, then entry `1`, then `amount`. Compare the 48 paid visits
and €240 with the source record. Show the path `$.breakdown[1].amount`
and make clear that index 1 follows the position.

Try a single record, nested arrays, empty values, missing fields and
keys requiring bracket notation. Distinguish numbers from strings,
false, zero and null. Use the same viewer for the fields of a calculated
table row. Keep calculated results read-only. Link to editable inputs
when known. Compare with the [existing table approach](../independent-design-review.md#the-programmers-task)
before adding a new block or command.

Inspect an available data snapshot without running code, invoking
getters or granting access. Limit depth and size, indicate omitted or
cyclic data and explain when only a recorded text result is available.
Check keyboard expansion, spoken labels, narrow screens and offline use.
