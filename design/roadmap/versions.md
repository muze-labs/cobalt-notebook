# Comparing versions, branching and merging

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Compare two versions while writing

**Selecting the current version.** [Auke reports](../../.spiral/sources/SRC-20261221-8K23W-420.md)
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

**[Accepted comparison trial](../../.spiral/cycles/CYC-20261213-8K23W-29.md),
13 December 2026.** [Try the two versions](../../README.md#compare-two-versions-while-writing).
The reference stays fixed even when the writer reopens another track.
What does the writer notice with the ordinary views, and what becomes
clearer when highlighting is on? Check whether seeing one changed cell
leads the writer to review the sentence about thirteen herons.
[Browser observations](../../.spiral/evidence/EVD-20261213-8K23W-33.md)
leave that question for human evaluation. The maintainer found the
selected step distinctive and [accepted the full cycle](../../.spiral/evidence/ACC-20261213-8K23W-43.md).
The double bar is one way of distinguishing the step from the rest of
the changes. Other treatments remain possible.

## Finding a change and navigating the reference

[Maintainer feedback, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-325.md).
Auke found it hard to see which difference **Next change** had reached
and missed the history controls in [Morning bird count](../../README.md#compare-two-versions-while-writing).
Revisit these two tasks together in a later comparison study.

1. **Find the current difference.** Put two edits in one paragraph,
   change a heading level, remove a sentence and change a calculation.
   Start with several differences already visible. The [current command](../../src/notebook/review.mjs)
   updates a counter and scrolls the relevant elements into view. What
   tells the reader where to look when nothing scrolls? Try a distinct
   current mark on both sides and a short before-and-after summary.
   Can the reader point to the exact change and explain it, including
   when a passage exists on only one side?
2. **Follow the read-only version through History.** Revisit the
   [experiment’s controls](../../experiments/field-note/comparison.mjs).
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

## Should two tracks meet again?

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

**[Accepted merge study](../../.spiral/evidence/ACC-20261213-8K23W-60.md),
13 December 2026.** [Try the field note](../../README.md#bring-work-from-another-version-into-your-draft).
Taking a change records its source. A full merge retains both parents
and the open History panel lets the writer visit each one. The study
also covers paragraph identity and offline exchange of returned copies.
The [automated checks](../../.spiral/evidence/EVD-20261213-8K23W-48.md)
leave open how well other writers understand these choices and how
much history to retain for [empty paragraphs](editing.md#when-does-an-empty-paragraph-need-an-identity).

## Can I merge a returned notebook copy?

[Maintainer question, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-41.md).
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

[compare]: ../compare-a-change-source.zip
