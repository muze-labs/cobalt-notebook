# Developing Notebook and checking edits

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Develop Cobalt with Cobalt

For moving Cobalt’s own implementation into editable notebooks, see
[Write Cobalt in Cobalt](systems.md#write-cobalt-in-cobalt).

[Chosen on 21 December](../../.spiral/sources/SRC-20261221-8K23W-415.md) ·
[Cycle 414](../../.spiral/cycles/CYC-20261221-8K23W-414.md)

[The missing branch](../../demos/README.md#the-missing-branch) reconstructs
[the history a publisher can leave out](publishing.md#which-history-travels-with-a-published-notebook).
Read the first answer, compare Noor’s counterexample and try the final
question. Can a returning reader explain what changed our minds?

[Cycle 414 findings](../../.spiral/evidence/EVD-20261221-8K23W-417.md).
Typing and a direct action produced identical content in independent
revisions with the same parent. Both survived Undo, Redo and offline
reload. Typing recorded a change to one part. The caller read internal
state, replaced the whole block list and needed a local callback to keep
a revision. A broker message cannot carry that function.

**One set of actions.** [Auke’s direction](../../.spiral/sources/SRC-20261221-8K23W-413.md#source-files-the-roadmap-and-ai)
is to let an AI use the same SimplyFlow actions as other callers.
The [running app](../../src/index.mjs) exposes its actions. Today
[block insertion](../../src/notebook/writing.mjs) uses the active block and
[creating a value](../../src/calculation/inspector.mjs) expects the Inspector
list. Find out which operations require a person to be looking at a
particular view. Keep the same validation, permission checks, attribution,
Undo and recovery regardless of who initiates an edit.

**AI co-authorship.** In the [decision experiment](../../.spiral/evidence/EVD-20261221-8K23W-417.md)
both routes recorded the same WebID. Try [Auke’s proposal](../../.spiral/sources/SRC-20261221-8K23W-418.md)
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

## How can a caller tell whether an edit still applies?

[Two stale calls](../../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls)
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
