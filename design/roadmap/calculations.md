# Calculations and the document in JavaScript

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## 1. Keep that calculation working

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

**Follow-up from the [first exchange](../../.spiral/sources/SRC-20261212-8K23W-7.md).**
Start an interactive discussion about `120`. Let the assistant ask what
it means. Can the writer answer directly, or allow the named provider to
read the current document through a Workbench capability? Try a per-document
decision and a user-chosen default. Check that the discussion can continue
after a refusal and can end without a calculation. Keep accepting a proposed
rule separate from allowing a read.

In the [pair trial](../../.spiral/evidence/EVD-20261212-8K23W-14.md),
the writer had already decided that a pair meant two. The first brief
lost that decision. The revised brief could include it while keeping
the reason private. In a [follow-up discussion](console.md#could-the-conversation-itself-be-a-notebook),
try 161 visitors with 20 free places. Does the assistant ask how to
charge for the last unpaired visitor before offering a tool?

**Can an interpretation itself become an explicitly identified input?**
The [maintainer's review](../../.spiral/sources/SRC-20261212-N7ZGG-6.md)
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
can they [keep the example as a test and publish the rule](publishing.md#can-we-publish-a-program-from-a-notebook)?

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

## Reactive calculations

[Cycle 190 accepted on 16 December 2026](../../.spiral/evidence/ACC-20261216-8K23W-220.md).
The [technical trial](../../.spiral/evidence/EVD-20261216-8K23W-197.md)
uses `read(name)` for a local value and `read(name, source)` for a value
in another notebook. Readers choose whether to enable the code and
whether to allow each external read. Keep this version as a baseline
for the [next experiment](#the-current-notebook-in-javascript).

**Colleague trial still open.** Give an invented forecast to someone
who normally uses Writer and Calc. Can they trace the annual figure
through the monthly calculation, predict the effect of changing hours,
change them and check the result without AI? Ask a second reader to
adapt the rule from the code alone. Record where either needs help.

## The current notebook in JavaScript

[Cycle 221](../../.spiral/cycles/CYC-20261216-8K23W-221.md) brings named values
and functions from other notebooks into the same report. Try the
[working design for `$`](../../.spiral/designs/DES-20261216-8K23W-217.md).
Link last year's notebook once as `lastYear`. Use **Insert value** to put
`lastYear.total` in a sentence. Read the same value as `$.lastYear.total`
in a calculation. Try calling a function from a linked Math notebook
with `$.Math.round($.total - $.lastYear.total)`.

With write permission, `$.hours = 10` [creates an editable number](../../.spiral/sources/SRC-20261216-8K23W-218.md)
if the name is new, or updates the existing editable number. Check that
every occurrence and dependent calculation updates. Results stay
read-only. A variable declared with `let` stays local. Try a misspelled
assignment and see whether the writer spots the extra name in the list.

[Borrow a function](../../.spiral/cycles/CYC-20261216-8K23W-221.md#calling-a-linked-function)
with `$.bar = $.foo.bar`. The code stays linked to its source. Calling
`$.foo.bar()` uses the values in `foo`, while `$.bar()` uses this notebook’s
values after a separate [caller access decision](../../.spiral/sources/SRC-20261216-8K23W-233.md).
The [new direction for explicit calls](#what-does-an-explicit-linked-call-authorize)
revises that requirement.

[Accepted on 17 December](../../.spiral/evidence/ACC-20261217-8K23W-238.md).
[Try the two rates](../../README.md#try-a-linked-function). Expand a notebook,
then a function or calculation. **Allow all code** covers the report and
its directly linked sources. Saving changes needs separate approval.
Return to the interface later. Can another writer tell which rate each
call uses and what stays available while an update awaits review?

[Cycle 239](../../.spiral/cycles/CYC-20261217-8K23W-239.md) shows a live
result directly in the sentence. When a calculation needs access,
**Review linked notebooks** opens the overview from the sentence or
the calculation. Closing the overview leaves permissions unchanged.

[Cycle 246](../../.spiral/cycles/CYC-20261217-8K23W-246.md) lets a writer
create a calculation in a sentence and reopen it in the inspector.
Code blocks are optional. Follow a value or function, try another
dependency from the same caller and review linked changes there.
A writer editing both notebooks can follow changes for this session.
The [editor comparison](../cobalt-code-editor-review.md) records the
choice of editing controls.

## Could a notebook read itself?

**23 December proposal.** Try `notebook.blocks` in the contents calculation
so system notebooks can use `document` for the browser DOM without ambiguity.
Under the [pre-release policy](constraints.md#before-public-release), we
can update the examples directly and drop the old name.

[A notebook that can read itself](../cobalt-placement-context.md) is a
research proposal. The API names and order of experiments are open.
Could the quotation template explain where a rate appears, which figures
it could affect and which calculations actually read it?

Try two ideas separately. A read-only view of the authored notebook
(`notebook`) could supply the facts for a contents table or a report on
[uses of a definition](code.md#where-is-this-definition-used). A function could
receive its position (`here`) to number repeated tables or supply a
[running title](../cobalt-placement-context.md#which-section-is-current).
Can the same definition serve several placements without changing the
meaning of an ordinary shared calculation?

Compare the [array and jaqt versions of the contents table](../cobalt-placement-context.md#the-smallest-useful-model).
Try two headings with identical titles. Move one and check that each
entry still points to the right block.

[Try the first experiment](../../demos/README.md#harbour-voices).
The [trial](../../.spiral/evidence/EVD-20261221-8K23W-455.md) reads one
local draft. [Reading the current document is implicit](../../.spiral/sources/SRC-20261221-8K23W-460.md)
when its code runs. When a document explicitly names a template, code
from the pinned template rendering that document should read it in the
same way. This gives no access to other documents using that template.
The [field guide](../../demos/README.md#harbour-voices-field-guide)
now resolves explicit label calls at the chosen template revision.
Keep ordinary links, source reads and disclosure separate.
Can a template expose its own views and styles as definitions that a
writer can inspect and alter? Try header and footer cells and page
flow alongside a responsive design. Keep the distinction between the
template’s definitions, the document using them and the placement of
each part. The names and boundaries remain open.

## Should local calculations run when a notebook opens?

[Proposed after the computed table trial](../../.spiral/sources/SRC-20261220-THNM9-1.md#automatic-calculations-in-a-future-cycle)
and [moved into cycle 452](../../.spiral/sources/SRC-20261221-8K23W-461.md).
The [trial](../../.spiral/cycles/CYC-20261221-8K23W-452.md) starts local
calculations automatically, including reads of the open draft.
The weekend report showed €540 without a Run prompt. An explicit
**Stop** survived offline reload. Mixed runs still need review.

Add a figure that needs a [remote service](tables.md#can-a-notebook-query-a-service-i-approve).
Ask for that access before making contact. Explain what data would
leave and where it would go. Can the reader decline, revoke access
or work offline while unrelated figures keep updating? Check that
granting access refreshes dependent figures.

## What does an explicit linked call authorize?

[Decision at cycle 452 acceptance](../../.spiral/sources/SRC-20261221-8K23W-464.md),
tried for [template labels](../../demos/README.md#use-a-function-for-each-occurrence).
General imports and aliases still need implementation. When the current notebook or its explicitly
chosen template calls a linked function, run it without an extra approval.
The receiver determines which values it can read. Calling the function
through a local alias also authorizes access to the caller’s named values.

Try [the two rates](../../README.md#try-a-linked-function) without either
prompt. With today’s syntax, `$.foo.bar(2)` should return 200 from the
linked rate and `$.bar(2)` should return 300 from the caller’s rate.
Show which rate each call used. Keep Stop and separate approval for
saving proposed edits. Preserve the distinction between named values
and access to the whole draft.

Merely linking a notebook does not start it. A linked computed result
currently needs an existing local record. Check unused links, changed
source revisions and indirect calls before extending the rule further.

[budget]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.js#L26-L37
[keep]: ../keep-this-source.zip
