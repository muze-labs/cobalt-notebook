# Recovering a thought, Undo and Redo

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## What does keeping a revision send?

[Maintainer decision](../../.spiral/sources/SRC-20261222-8K23W-508.md).
Reader inputs recalculate the document. Try session Undo and Redo
without adding notebook history. Editing records local steps. Keeping
a revision requests sync of that point to the notebook’s Pod destination.
It grants no new access. In the [active trial](../../README.md#when-does-my-work-sync),
**Save** explicitly sends the working draft. Keeping a revision queues
that point even when the writer continues editing offline.

**Test the boundary.** Keep an €80 rate offline, then edit it to €85.
Reload and reconnect. A second authorised reader should see €80 while
the author still sees €85 and can undo locally. Repeat with a delayed
write and a conflicting Pod revision. Preserve both the kept revision
and later local work. Distinguish kept locally, waiting for sync and
confirmed on the Pod. For a notebook without a destination, keep the
revision locally and offer to choose a destination.

## 2. Recover the thought that changed my mind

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

Compare this with the [temporary notebook](../cobalt-conversation-notebook.md#the-boundaries-matter),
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
[conversation in both directions](collaboration.md#can-a-conversation-explain-a-revision),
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
[working trial](../../README.md#keep-the-meaning-attached) now distinguishes
the two deletions in the textarea. A cut followed by paste leaves the
untouched numbers linked and the pasted one available for reassignment.
Undo and composition currently cost every binding when the operation is
uncertain. Try that interruption with a writer. Can we recover just the
affected bindings without guessing from identical text?

The [automated replay](../../.spiral/evidence/EVD-20261212-8K23W-14.md)
also follows a named divisor back to *pair* and reopens its saved trial.
An unchanged range, an agreed interpretation and a rule for applying that
interpretation answer different questions. With 121 visitors, the formula
sells 60½ tickets. Ask two writers how they would charge the last visitor
and where they would expect to record that choice.

**Can an assistant propose the same interpretation as a writer?**
In the [combined example](../../.spiral/evidence/EVD-20261212-8K23W-14.md#later-exchange-reported-by-the-maintainer),
Claude asked for a named pair size even after the writer had defined
it. The [updated trial](../../README.md#keep-the-meaning-attached) lets
the writer include that definition in a brief. In the
[maintainer’s retest](../../.spiral/sources/SRC-20261212-8K23W-16.md),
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

## Scrub notebook history

[Maintainer direction, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-95.md).
Writers should be able to remove revisions they deliberately saved,
even after an earlier compaction. Try this as a choice in
[Compact history](../../README.md#reconsider-an-edit-across-views).

**What survives today?** In a local check on 14 December, a guest name
appeared only in the middle of three versions. [Compaction](../../experiments/field-note/history.mjs)
discarded that version when unmarked. Marking it kept the name in the
saved history even though the current draft no longer contained it.

1. **Choose what to forget.** Keep a programme revision and a later
   revision containing the guest list. Move the list into a private
   [sub-notebook](collaboration.md#share-a-whole-notebook) and compact. Now select the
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

## Can I undo several changes without reopening the menu?

[Maintainer feedback, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-252.md).
[Promote Undo and Redo to the main toolbar](../../.spiral/sources/SRC-20261221-8K23W-456.md).
Keep one pair available across editing contexts so each sidebar and
floating toolbar can use the document’s history without duplicating
the controls. Edit a sentence, a formula and a
number in the inspector. Undo three times, redo twice and continue
typing. Can the writer see the effects and keep their place without
reopening the menu? Test touch on a narrow phone and keyboard navigation,
including disabled controls at either end and Escape to return to work.

## Which branch should Redo follow?

[Maintainer request, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-327.md).
At a fork, let the writer choose which branch **Redo** follows. Today
Redo follows the last undone step. Try keeping a single action when
only one continuation exists and offering a choice when several do.

Change the hourly rate on one branch and the hours on another. Undo
back to the fork. Can the writer recognise both choices by what each
changes, choose either next step and continue along that branch?
Try the menu and keyboard shortcut, including on a phone. Cancelling
should leave the draft and history untouched. Check that choosing
one path preserves the others, including after an offline reload.

## Can I find inspector changes in History?

[Maintainer report, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-266.md).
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

## What should History show by default?

[Maintainer proposal, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-96.md).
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

## When was this step written?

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

[demo]: ../cobalt-revisions.html
[ranges]: ../cobalt-ranges.zip
