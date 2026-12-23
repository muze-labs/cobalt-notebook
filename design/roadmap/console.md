# Console, diagnostics and interactive functions

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Try this in a contextual console

In [Harbour voices](../../demos/README.md#harbour-voices), a reader has
checked which parts of the offer depend on the hourly rate. Now they
want to ask the same question about hours. Can they start from the
report they just read?

**[Console first](../../.spiral/sources/SRC-20261221-8K23W-479.md).**
[Cycle 474](../../.spiral/cycles/CYC-20261221-8K23W-474.md) replaced its
early comparison dialog with a private console that stays open while
the reader works. **Try this** in Inspector opens or focuses
that same console and copies the selected code into its editable
prompt. Leave evaluation to the reader. Preserve any unfinished input.

[Put the console in Inspector](../../.spiral/sources/SRC-20261222-8K23W-481.md)
so that resizing it leaves the notebook height alone. Let it follow
Inspector in the [window experiment](../../.spiral/sources/SRC-20261219-8K23W-373.md).
Compare a [growing prompt](../../.spiral/sources/SRC-20261222-8K23W-482.md)
with the fixed two lines. Can the reader follow the
[vertical history](../../.spiral/sources/SRC-20261222-8K23W-483.md)
and recall the right expression after several similar attempts?

[Keep editing at the bottom](../../.spiral/sources/SRC-20261222-8K23W-485.md).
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
Can the reader [inspect a row](views.md#inspect-an-object), follow it to a
passage and [see how the function works](code.md#where-is-this-definition-used)?

Borrow [JupyterLab’s recall of past evaluations and Wolfram’s editable
handoff from chat to code](../cobalt-conversation-review.md#let-the-reader-move-between-conversation-and-code).
Return to the *Hours* call after trying *Rate*. Change it and run again.
Can the reader distinguish the earlier answer from the new one if the
notebook has changed?

Compare this with [borrowing a private copy](../independent-design-review.md#3-let-readers-try-something-without-editing-the-shared-source).
Can the reader compare the answers more easily? When is a separate
copy still useful? Check that dismissing it leaves the draft, history and synced
document untouched. If the reader wants to keep something, distinguish
a fixed answer from a calculation that will follow later edits.

Keep QuickJS evaluation isolated. Start from the notebook’s definitions
and a snapshot of the relevant inputs. Opening Inspector must respect
Stop. Trying an expression must leave permissions unchanged and keep
proposed edits separate from applying them.

## Could the conversation itself be a notebook?

**Later experiment.** First test [reusable views](#interactive-functions).
Can the conversation then reuse the console’s expressions, results and
controls without a separate way to render custom interfaces?

[Auke proposed using the console for AI input](../../.spiral/sources/SRC-20261222-8K23W-485.md)
when a line fails to parse as code. Can an assistant explain a missing
parenthesis and offer a corrected call the reader can recall? Compare
that with an ordinary question that happens to parse as JavaScript.
Before connecting a service, test how the reader can see and override
the destination and keep private code local. A parse error alone says
nothing about permission to share. The current console stays local.

[Design proposal](../cobalt-conversation-notebook.md) ·
[Earlier research and products](../cobalt-conversation-review.md) ·
[Discussion](../../.spiral/sources/SRC-20261221-8K23W-478.md)

The [private comparison](../cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
works. Auke questioned how someone unfamiliar with a console would
find their next step. Try opening a temporary notebook beside the offer
with the selected call and its answer. Can someone ask a question,
edit a proposed control and continue from their own edit? Compare
working alone, asking an AI and inviting a colleague.

[Why Johnny Can’t Prompt](../cobalt-conversation-review.md#let-people-start-from-something-they-can-change)
raises a similar question about an empty chat box. Offer one working
example people can change without composing a prompt. Then borrow
[Data Formulator 2’s threads and AI Chains’ editable intermediate results](../cobalt-conversation-review.md#make-the-point-of-departure-visible).
Let the reader change *Rate* to *Hours*, rename the prompt and ask for
a diagram. Which version did the assistant see? Does the diagram use
*Hours* and preserve the reader’s wording?

Use the [interactive function](#interactive-functions) below as a test.
Can the reader keep the tool without taking the conversation along,
or keep just the reasoning behind a change? Show separately what an
assistant would receive and what a future reader would receive.
The sidebar, console and document could offer different views of the
same work. Test that idea against the simpler selector first.

## Can an author teach a notebook by example?

Future exploration from the [Denicek discussion](trail.md#denicek).
Could an AI assistant generalise a demonstration more easily than a
dedicated system of inference rules? Compare the effort and the mistakes.

A writer [connects an estimate to its explanation](links.md#how-can-a-template-use-relationships-between-blocks)
and asks, “Do this for the other estimates too.” Show the proposed pairs,
flag ambiguous matches and ask whether future estimates should follow
the same rule. Adding another estimate should reveal which choice was made.

Let the assistant inspect only permitted edits and relationships. Preview
the changes, then use ordinary actions after confirmation. Check for a
[stale draft](development.md#how-can-a-caller-tell-whether-an-edit-still-applies)
and offer Undo. Can the writer inspect and change the resulting links or
template rule, then reopen the notebook offline and use it without AI?

## Interactive functions

[Revised direction](../../.spiral/sources/SRC-20261223-8K23W-529.md).
[Define behaviour in the console and use it on the page](../../demos/README.md#give-the-quotation-a-button).
A programmer can test and name an action. A writer can choose it while
adding a button or form. A field bound directly to a number needs no
action. Can a writer follow a button back to the right definition?
When is it useful to reuse an entire command or form instead?
Try [inserting and editing forms from the floating toolbar](editing.md#forms-in-the-floating-toolbar).

[Cycle 525 feedback](../../.spiral/sources/SRC-20261223-8K23W-528.md)
changes the starting point. Begin with a value already used in a
calculation. [Can the writer add an input in place](direction.md#when-interaction-matters)?
Keep the console experiment below as a comparison. Whether to retain
the shortcut is open.

When exploring reusable views, try [explicit Cobalt fragment
results](../../.spiral/sources/SRC-20261222-8K23W-481.md). Keep ordinary
strings literal, including whitespace and HTML-like text. Can the same
formatted answer appear in the notebook and the console?

Can the reader turn the working call into a control a colleague can
use without typing code? Try a labelled choice of *Rate* or *Hours*
and a **Show report** button. Let the author choose the prompt, argument,
default and where to show the answer. Keep `reportFor` callable from
ordinary code. Change the function once and check both uses.

[DynaVis and Livebook Smart Cells](../cobalt-conversation-review.md#turn-a-repeated-question-into-a-control)
suggest two experiments. Let a repeated question become a reusable
control, then show the code behind it. The [tested jaqt query](../cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
finds rate, hours and interviews. Ask whether the reader means numbers
mentioned in the rules or numbers read on this run. Try editing the call
beyond what the selector can express. Can the writer keep the edit?

Compare a generated control with a [view the author can edit](views.md#can-a-notebook-make-an-interface-for-the-question-at-hand).
Can they change the wording, put two results side by side and eventually
[publish a form](publishing.md#5-publish-a-form-from-a-private-document) without
rewriting the calculation? Keep each visitor’s trial inputs private.

## Can I keep this as a tool?

Future exploration after the demos, from the [Haystack discussion](trail.md#haystack).

**Inspector only.** Let a reader keep a custom function or a partially
configured call for exploring a document, its data and its calculations.
For North Quay, try keeping `estimate(15, "both")` with the reserve choice
fixed and the percentage adjustable. Can the reader use it repeatedly
without retyping code or changing the proposal?

**Magic button.** Open the console in the context of the current selection
from the floating text toolbar. Try the same idea in a table and History.
Let the reader configure a command, write a function or optionally ask
AI to make one. Preview the result, add it to the toolbar and check that
the reader can inspect, change, run and remove it without AI.

**Personal notebook.** Try an ordinary *My tools* notebook that keeps
functions, examples, toolbar placements and personal preferences.
Which tools belong to this session, this document or any compatible
document? Try moving to another device, restoring an earlier tool and
lending one to a colleague without sharing private inputs or history.
Keep ordinary tools sandboxed. Saving a tool grants no system privileges.

## What does this control do?

[Webstrates discussion](trail.md#webstrates). Ask a reader what they
expect a second figure to open after the first reveals its explanation.
Can an AI assistant explain a difference by pointing to the actual links,
active revision and permissions? Let the reader inspect the same evidence
without AI. Check whether they can predict the next result unaided.

Try inspecting the button, a keyboard shortcut and a toolbar command
without activating them. Can a reader follow the command to the
SimplyFlow action, see what arguments it receives and predict what
will change? Compare with the [same action requested by an AI](development.md#develop-cobalt-with-cobalt).
Keep discovery separate from permission to act. Can a reader start
with [Help for that control](collaboration.md#could-help-be-a-cobalt-notebook) and
follow a worked example to the relevant definition?

Compare the [Workbench assistant example](../cobalt-conversation-review.md#work-we-can-reuse)
with the [two stale calls](../../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls).
Show which inputs would reach the assistant. Switch drafts after preview
and before delivery. Can the receiving action detect the change?

Try recording the actions that made a report, changing one argument
and replaying them in a private copy. Preview the targets and effects.
[Change the draft before replay](development.md#how-can-a-caller-tell-whether-an-edit-still-applies).
Can the author recognise a stale target, recover and undo the result?

## Where does the author still need Cobalt’s developers?

In the [field guide](../../demos/README.md#harbour-voices-field-guide),
the author can change `tableLabel(here)` and follow **Used by** to
either table. Moving the label above the table still requires editing
[Cobalt’s stylesheet](../../src/tables/grid.css). Can the author follow
the caption to its view, change that design in a [Table notebook](systems.md#can-a-notebook-define-the-table-view-used-by-notebook-itself)
and reuse it in another report? Check that the data, keyboard editing
and printed result survive the change.

**[Sequence](../../.spiral/sources/SRC-20261221-8K23W-472.md)
[refined on 21 December](../../.spiral/sources/SRC-20261221-8K23W-479.md).**
Try the console first, then an interactive function. Reuse its view
in another notebook. Test the same approach on the Table notebook.
Return to [AI conversation](#could-the-conversation-itself-be-a-notebook)
once an answer can include a working control that the reader can edit
and keep elsewhere. Revisit the order after each trial and compare with
the [curriculum review](../independent-design-review.md#three-demos-in-order)
before generalising.

## Explain a failed calculation in Inspector

[Weekend review](../../.spiral/sources/SRC-20261219-8K23W-398.md) ·
[QuickJS and SimplyFlow trials](../../.spiral/evidence/EVD-20261219-8K23W-393.md#which-figure-needs-attention).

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

Try [three nested calls](../../.spiral/evidence/EVD-20261219-8K23W-393.md#following-a-failure-through-named-functions).
Preserve the original exception when a call crosses QuickJS contexts.
Leave out internal wrappers and earlier successful calls. Keep the
separate **Uses** list for inputs and other functions the calculation read.

Try a blank in each of two rows. A stack can identify the same line
for both. A signal read may just be copying the table. Follow a known
input to its source. Label candidates honestly when the cause is
uncertain. Try the simplest useful message before paying to record
every read. Do not replay a calculation to diagnose it.

## Follow a figure to its inputs

**Where should Inspector resume?** In the [rehearsal plan](../../demos/README.md#the-rehearsal-plan),
start at the 12 minutes for Chords, follow the four remaining exercises
and select the two already done in the practice log. Reopen Inspector.
On 21 December, Chrome at 360 × 800 showed the last step, 6 − 2 = 4,
with Chords · minutes still marked as the starting point. The
[rehearsal check](../../test/rehearsal-browser.mjs) expects 4 × 3 min = 12 min.
Compare both returns by touch and keyboard before deciding which step
should have focus.

When the writer links or selects a value, calculation or function, try
opening an inspector to the right of the page. Show the definition,
current value, inputs and where it is used. List the functions it calls.
Selecting one opens the next pane to the right. Follow calls inside
functions too. Keep a breadcrumb trail back to the original sentence.

Try the [two rates](../../README.md#try-a-linked-function). Follow
**€200 → cost → Rates.bar(2) → Rates.rate (€100)**. Now call the same
function by a local name with a local rate of €150. Can the reader
explain why the result is €300 and identify which rate an edit would
change? Can they [learn and borrow](distribution.md#use-learn-and-borrow) the method
without changing the original? Keep inspection separate from granting
access, running code and approving edits.

On a phone, try one pane at a time with the same trail. Check that Back
restores the selection and reading position with touch, keyboard and a
screen reader. On a wide screen, can opening another pane leave the
typeset page and its line breaks intact?
