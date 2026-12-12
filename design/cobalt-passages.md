# Working with passages in Cobalt

**Research brief for Codex · Solid Workbench · 12 December 2026**

*Working title. This document proposes an experiment. It does not settle a product name, storage vocabulary or public API.*

> Can I take a passage out of its original context, work on it somewhere else, and still know exactly what I am changing and what other people originally meant?

## Start here

Imagine reading every line Pieter speaks across three novels, in story order. Two lines sound wrong together. Expand one to see the surrounding conversation, correct it, then carry on reading Pieter’s dialogue. The chapter has changed. A reader who commented on the old wording can still see what they commented on.

Now imagine collecting one requirement, the discussion that changed it, and the evidence that it was met. If the requirement changes again, the evidence still refers to the version that was tested.

Both tasks involve the same operation. Give a passage an identity in another context while preserving its relationship to the source. The first task rewards following edits. The second can become misleading if we follow them silently.

**Build the smallest interaction that lets a person experience that difference.** Start with two short local documents, one collection and one independent reader’s note. Use synthetic material. The aim is to learn whether working this way is useful and understandable.

## Instructions to give Codex

Copy the following prompt into a session with this document attached or in the checkout.

> Read `cobalt-passages.md` and the applicable repository instructions. Treat this as a research prototype. Identify the installed Cobalt APIs, where Notebook owns block identity and persistence, and where an edit can be observed as an ordered transaction. Check the duplicate-text counterexample in this brief first. Explain any missing API before designing an alternative.
>
> Follow the repository’s cycle and branch rules. Agree the first cycle goal with the maintainer where required. Build the first experiment described below using local fixtures. Keep the range transformation independent of the UI, Solid and the editor. Reuse Cobalt for editing. Demonstrate two independent views of the same source, an external annotation that remains untouched, and a visible failure case. Make it possible for the maintainer to try the interaction themselves.
>
> Report how to run it, what worked, which cases failed, what was simulated, how much code and download cost it added, and whether the experiment supports continuing. Leave later experiments as proposals. Do not migrate existing notebooks, publish packages, deploy, or present automated tests as human acceptance.

## 1. The design hypothesis

Cobalt gives us text and ranges over that text. Formatting is one interpretation of those ranges. A speaker, a quotation, a reviewer’s objection and a test result can each refer to different, overlapping parts of the same text. Their authors may never meet.

A conventional selection usually disappears when the cursor moves. **What changes if I can keep a selection, give it meaning, collect it with others, and open it again later?**

Three ideas follow.

1. An annotation gives meaning to a selection. A selection can also be the result of a query over annotations.
2. A collection can arrange references in an order of its own. Editing a referenced passage and rearranging the collection are different actions, with different owners.
3. A source author can publish enough history for readers to follow references the author has never seen. The reader chooses how to interpret the history.

Other systems can implement individual pieces of this. The research question is whether Cobalt makes their combination small enough to understand, easy to change and practical across independently owned resources.

### What gets harder

| Situation | Decision the user needs to understand |
| --- | --- |
| The same passage appears in three places | Which places change when I type here? |
| Two people disagree about who spoke | Whose interpretation am I seeing? Can I see both? |
| A word is inserted at a boundary | Does the word belong to the passage? To the comment? |
| A paragraph disappears | Can I still read the comment and its original context? |
| A source becomes private | What remains accessible to a reader of the collection? |
| A collection is exported | Is the recipient getting references, a frozen copy, or both? |

These questions should shape the UI before we add a familiar word processor toolbar.

## 2. First experiment — annotate, collect, follow

### A five-minute demonstration

Use two small editable Cobalt sources and a separate local store for a reader’s annotations. Represent different owners visibly. Local separation does not demonstrate actual access control.

| Source | Text |
| --- | --- |
| Harbour, block A | Pieter looked at the tide. “We leave tomorrow.” |
| Station, block B | “We leave tonight.” Pieter put down his bag. |

1. Select the spoken words in each source. Mark both as spoken by Pieter. Add them to a collection named **Pieter’s dialogue**. A fixed collection is sufficient. Add the Station line first.
2. On the word *tomorrow*, add a reader’s note asking “Is this still the same day?” Save the target at this revision. The source must contain no backlink or copy of the note.
3. Open the collection. Expand **Show context** on the Harbour line. Reveal the original paragraph and the selected words in place. Collapse it again without losing the reading position.
4. Insert a sentence before the quotation in the source. Return to the collection. Both the quotation and the reader’s note should still refer to the intended words.
5. In the collection choose **Edit source** on the Harbour line. Replace *tomorrow* with *tonight*. Show the original source immediately, including the surrounding paragraph. The speaker selection still covers the quotation. The reader’s original target has been replaced. Show the old wording and invite review. The author cannot silently rewrite the reader’s note.
6. Reorder the collection, then choose **Remove from collection**. Demonstrate that chapter order and source text are untouched. Reload and verify all three kinds of state.
7. Make one source unavailable. Keep its entry visible and explain what cannot be retrieved. Bring it back and resolve again.

A particularly revealing variation is to collect the same passage twice. Before the edit, ask the participant to predict which copies will change.

### What the interface must make obvious

- **Write.** Keep the continuous Cobalt editor familiar. When text is selected, offer *Annotate* and *Collect*. A passage can have more than one interpretation.
- **Explore.** Show the collected words, a short source label and the owner or layer where relevant. One action reveals context. One action returns to the previous reading position.
- **Edit.** Begin with one active editor. Expand the original block in place and focus the selected range. Make the destination explicit, for example **Editing Harbour · block A**. This tests the interaction without creating a second rich-text editor or intercepting keystrokes.
- **Review.** Distinguish the words originally selected from the current wording. Show a reason when the match is uncertain. Offer *View original*, *Compare* and, to the annotation owner, *Retarget*. Preserve the earlier assertion when making a correction.
- **Publish.** Later, freeze the selected revisions and render the collection. Keep this out of the first cycle.

On a phone use a single reading column, with context expanding in place. Keep every operation available by keyboard, including reordering. Announce the editing destination and changes of status in text. Restore selection and focus on return. Do not rely on colour, hover or dragging.

### Scope boundary

The prototype needs one ordered collection spanning multiple sources. Each target covers one contiguous range within one block. Support plain text changes with overlapping Cobalt formatting, manual collection order, local recovery and a read-only comparison. An explicit editor action for a precisely tracked replacement is acceptable if general typing cannot yet produce reliable transactions. Label that limitation in the demo.

Defer automatic query membership, multi-block write-through, simultaneous writers, general undo across documents, live Pod sharing, embed rendering and typesetting. If the collection itself is confusing, solve that before investing in more infrastructure.

## 3. What owns what

| Piece | Authoritative information | Who changes it? |
| --- | --- | --- |
| Source document | Block IDs, order, original Cobalt fragments and current revision ID | Source author |
| Revision history | Parent revision and the ordered edits that produced each revision | Source author or storage service |
| Annotation layer | Original targets, interpretation, author and policy | Annotation owner |
| Collection | Ordered occurrences of targets or annotation references | Collection owner |
| Projection | The ranges resolved for a given revision, plus their status | Calculated locally |
| Publication | Chosen revisions, interpretations, styles and output | Publisher |

Start with one string and its edit history. A Notebook contains several strings. Apply the same model independently to each stable block identity, with a document revision identifying the state of all blocks. Reordering blocks changes document order without renumbering character positions. Avoid concatenating the notebook with invented separators.

A **target** says what was selected. An **occurrence** says where a target appears in a collection. Give occurrences independent IDs so that the same target can occur twice and either occurrence can be removed. Use the same target representation for a saved selection and for the subject of an annotation.

### Illustrative data

The following objects describe an in-memory contract. The range belongs to the revision example in section 4. For a Workbench integration use native RDF for durable application state and preserve unfamiliar triples. These examples do not propose storing JSON inside Turtle.

```js
const target = {
    source: 'https://writer.example/harbour.ttl',
    block: 'https://writer.example/harbour.ttl#A',
    revision: 'r12',
    range: [4, 11]
}

const note = {
    id: 'https://reader.example/notes.ttl#n7',
    target,
    policy: 'quotation',
    body: 'Which character does this refer to?'
}

const occurrence = {
    id: 'entry-3',
    target,
    follow: 'current'
}
```

A collection chooses whether to show the original revision or follow the source. The annotation’s policy determines how to treat intervening edits. Those are independent choices. Viewing an old claim alongside today’s words must never silently turn it into a claim about today’s words.

## 4. Revision history and range transformation

### The proposed minimum

- Put a revision identifier in the source document. Resolve it in the context of that source. An opaque, unique revision ID is preferable to a counter when copies or offline edits become possible. The examples use short labels.
- Start with a single parent per revision. Record the ordered operations of one committed edit, including the block affected. Use UTF-16 code units and half-open ranges `[start, end)` to match Cobalt and JavaScript. User-facing selection boundaries should respect grapheme clusters.
- Each operation addresses the result of the preceding operation. Record a replacement as a related cut and insert, retaining the fact that they form one user action. A revision can contain several operations. Do not create a durable revision for each intermediate input-method composition event.
- Save the new source, head and history step atomically in the local experiment. Detect a missing step, unknown parent, invalid range, cycle or wrong source. Return an explicit unresolved result when the history cannot justify a mapping.
- Keep the original target immutable. Resolve from its recorded revision to a requested descendant. A projection cache may be discarded. Include the target revision, destination revision and policy version in its key.

### The first thing Codex should test

Start with `go go` and annotate the second `go`, range `[3,5)`.

| Edit | Resulting string | Correct fate of the target |
| --- | --- | --- |
| Cut `[0,3)` | `go` | It survives at `[0,2)` |
| Cut `[2,5)` | `go` | It was deleted |

The old and new strings are identical in both experiments. A diff cannot establish which occurrence survived. Capturing the actual operation matters even if all we ever display is plain text.

In `@muze-labs/cobalt-rich-text-note` 0.2.0, the public `cobalt:change` detail exposes the resulting fragment. The editor uses commands internally. Inspect the installed version again. If the same gap remains, test a small transaction notification at the point where commands are applied, or use explicit, controlled edit commands in the prototype. Do not infer identity from a successful string diff. An untracked source rewrite can be recorded as a discontinuity.

### Worked example

At revision `r12`, block A contains `The old man walked home.`. A reader targets `[4,11)`, the words *old man*. The author records the following transaction.

```json
{
  "parent": "r12",
  "revision": "r13",
  "block": "A",
  "changes": [
    { "insert": 0, "text": "Yesterday, " },
    { "cut": [11, 12] },
    { "insert": 11, "text": "t" }
  ]
}
```

The new text is `Yesterday, the old man walked home.`. The resolved range is `[15,22)`. The original target still says `r12` and `[4,11)`. The author wrote only to the source. The reader can calculate the new range without writing to either resource.

### Separate geometry from meaning

First transform positions and record what happened to the selected characters. Then apply the policy for the particular kind of annotation. An offset shift alone does not mean that the author moved a passage deliberately.

For a cut `[a,b)`, an endpoint before or at `a` stays where it is. One inside the cut lands at `a`. One at or after `b` moves back by `b-a`. Determine overlap and complete deletion **before** collapsing endpoints. For an insertion, an endpoint at the exact insertion position needs an explicit rule about which side it follows.

For the first experiment, exclude new text at either outer edge of a saved selection. Include an insertion strictly inside a following passage. When a user edits a passage through its collection occurrence, the editor knows more about their intention than a background renderer does. Treat updating that occurrence as a separate, explicit decision. Never apply the editor’s intent automatically to someone else’s target.

| Interpretation | Proposed reaction to an internal change |
| --- | --- |
| Author formatting | Apply existing Cobalt editing behaviour |
| Following passage | Show the current span, flag the change and allow comparison |
| Exact quotation or reader note | Keep the original assertion and flag changed or removed words |
| Test evidence | Keep the tested revision and show that the requirement has changed |
| Spelling result or calculated layout | Invalidate and recompute |

If all selected characters disappear, retain a deleted target. A later insertion at the same offset must not revive it. An explicit replacement can provide a candidate successor for review. Model a move only if identity was actually preserved by the editing operation. Cutting and pasting equal words is insufficient evidence.

A useful result contains the original target, requested revision, current span if one can be justified, a status and a reason. Suggested statuses are *unchanged*, *modified*, *partial*, *deleted* and *unresolved*. A permission failure is an access condition. It tells us nothing about whether the text was deleted.

### History retention

Positions and lengths can suffice to project simple ranges forward. Showing an earlier edition requires retained text, recoverable snapshots or access to versioned storage. Start with snapshots plus ordered transactions for the local demo. Measure their cost before choosing a storage strategy.

A history of edits can expose material removed from the current document. Keep it private by default and decide deliberately which parts readers receive. Pruning history may make a target unresolved. A stored quotation and surrounding context can help a person locate it again, subject to permission to retain those words. Never silently accept a best guess.


## 5. Acceptance examples for the first cycle

Turn the following examples into automated tests. The offsets are local to the specified block. In the first seven cases the initial text is `The old man walked home.`, with *old man* at `[4,11)`. Each case starts afresh. The expected range is for a following passage with the edge policy above.

| Action | Expected result |
| --- | --- |
| Insert `very ` at 4 | `[9,16)`, *old man*, unchanged |
| Insert `!` at 11 | `[4,11)`, *old man*, unchanged |
| Insert `wise ` at 8 | `[4,16)`, *old wise man*, modified |
| Cut `[4,8)` | `[4,7)`, *man*, partial |
| Cut `[4,11)`, then insert `old man` at 4 as an unrelated edit | Original target deleted |
| Insert `🙂` at 0 | `[6,13)`, unchanged. The emoji takes two UTF-16 code units |
| Change only the formatting on *man* | Range and selected words unchanged. Recompute affected layout |
| Apply both histories from the duplicate-text counterexample | Different outcomes despite identical final text |
| Replay r12 to r13, then remove the first 11 code units | Original selection returns to `[4,11)` |
| Delete one required history step, or supply two competing successors with no chosen path | Unresolved, with a reason and no write-back |
| Reorder the source blocks | The target follows its block ID |
| Make a source read-only | Reading, collecting and permitted independent notes still work. Editing the source is unavailable |

### Additional checks for the prototype

- Verify that direct replay and replay through a cached intermediate state agree, including deletion and review flags. Compare the original annotation record before and after projection.
- Exercise typing, paste, replacement, undo and input-method composition through the real editor. Report what cannot yet be tracked. An unavailable operation is preferable to a plausible but false mapping.
- Try editing through a stale occurrence after the source has changed elsewhere. Re-resolve and show the change before applying an edit. Preserve any draft if the destination cannot be confirmed.
- Select across two collected entries. Keep cross-entry replacement unavailable until its meaning and recovery behaviour are designed. Copying should be a separate decision.
- Check keyboard navigation, focus restoration, phone layout, reload and offline recovery. Demonstrate that removing an occurrence has no source-side effect.

### How to decide whether to continue

Let a writer try the demonstration without explaining the data model. Ask them to predict what will change before they edit, reorder and remove. Then ask them to find the original reader comment and explain why it needs review.

Repeat with a requirement from a synthetic Spiral record. Change *must retain a draft after reload* to *must retain a draft after reload and logout*. An earlier test of reload remains valid evidence for its original target. The interface should make the untested extension obvious.

Record observations separately from implementation failures. If users value collecting and comparing but hesitate to write through, retain **Open in source** as the editing interaction and test that simpler design. If users regularly mistake removal for deletion or miss stale evidence, redesign before adding more features.

## 6. Decisions to explore after the first experiment

### Independent Solid resources

Run a second experiment using two identities with separate storage. Give the reader access to the source and only the permitted history. Let the reader save a private annotation, then share it deliberately. Demonstrate the author revising the source without access to the reader’s Pod. Finally revoke source access and inspect what the client retained.

A link to a source conveys no access. Avoid embedding private context in a shared collection by accident. Use the existing Metro session and conditional writes. Keep the logical revision ID distinct from an HTTP ETag. The ETag protects a write to one resource. It does not by itself describe the document’s ancestry.

An ordinary Pod could store an immutable revision record before conditionally advancing the source head. A conflict could leave an unreferenced record. Test conflicts, retry, missing history and recovery before recommending this design. Cross-resource atomicity must not be assumed. A server with version history may later provide the same operations through an adapter.

### Queries and multiple interpretations

Once a manually assembled collection is useful, derive one from a layer, for example *all dialogue attributed to Pieter, sorted by story time*. Keep the layer owner and ordering rule selectable. Compare two conflicting interpretations without merging them. Test what should happen when editing an entry removes it from the query while the cursor is still inside it.

The same mechanism could let a person inspect proposed AI annotations, accept some and discard the rest. No AI service is needed to demonstrate independent layers.

### Hierarchical content and embedding

A table, formula, diagram or nested document can own its structure and format. The surrounding Cobalt text needs a place for it and an identity to refer to. An inline U+FFFC object replacement character plus a separately identified embed is one option. A dedicated Notebook block is another. Compare them before changing the fragment grammar.

Start with a table provider that can display and edit a table, report its dimensions at an available width and offer valid breaks between rows. The table owns repeated column headings and indivisible rows. The containing page decides how much space remains. Try an oversized row, an unavailable provider and an inaccessible resource. Show a meaningful fallback and preserve the original reference.

A live view may follow the current resource. A publication should pin or capture the intended revision. A cross-document move, block split or merge needs explicit source-to-destination mappings if external references are to survive. Where those mappings are absent, show the limitation.

### Publishing from the same material

The earlier [Cobalt typesetting study](https://chatgpt.com/library?file_id=libfile_fde3_f-e5277328797c81919616ba29837faacc_08719e4e7c288191b095929ecae37414&account_id=personal) tested direct layout from Cobalt runs. A synthetic Latin-text fixture produced matching positions and page maps with HarfBuzz and tex-linebreak across the tested browser configurations. The source-to-page mapping makes a useful later test possible. Select a line in a publication, correct its source and find the passage again after repagination.

Keep automatic line and page breaks in a derived layout. Intentional breaks and typography rules belong to a publication or an author’s instructions. A standalone export can package a frozen selection, referenced material and fonts with appropriate permission. Verify any recorded layout against the selected source. In the earlier Portable Markdown experiment a changed source could still display an older recorded layout.

The first cycle needs none of these rendering libraries.

## 7. Repository orientation and handoff

The likely starting point is [Solid Workbench](https://github.com/muze-labs/solid-workbench), with [Cobalt Note](https://github.com/muze-labs/cobalt-note) inspected for editor behaviour. The first experiment can be a small isolated view or a separate local harness. Choose the smallest location that lets a maintainer try the real interaction. Keep experimental policy out of shared libraries until the boundary is understood.

| Inspect | Reason |
| --- | --- |
| [Workbench AGENTS.md](https://github.com/muze-labs/solid-workbench/blob/main/AGENTS.md) and current Spiral context | Confirm cycle scope, branch, human evaluation, local recovery and verification requirements |
| [Moldable Solid Apps](https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md) | Keep commands, actions, views and policies inspectable when integrating |
| [Notebook document model](https://github.com/muze-labs/solid-workbench/blob/main/apps/notebook/src/document.mjs) | Block identity, ordering, title, edits and recovery |
| [Fragment persistence](https://github.com/muze-labs/solid-workbench/blob/main/packages/solid-app-data/src/cobalt-fragment.mjs) | Existing annotation validation and native RDF. Keep external semantics separate from inline formatting |
| [Cobalt rich-text source](https://github.com/muze-labs/cobalt-note/tree/main/packages/rich-text-note/src) | Check the installed version against fragment operations, editor transactions, selection and composition handling |

At the time of this review Notebook depended on `@muze-labs/cobalt-rich-text-note` 0.2.0. Its public editor API includes `getSelection()`, `focus(start, end)`, `showSelectionRanges()`, `sliceFragment()`, `insertText()` and `deleteRange()`. The package also exports `generateRuns()` and fragment operations. Existing formatting deletion discards empty ranges. An independent reader’s annotation needs a retained record even when its target disappears.

### Evidence to leave for the maintainer

- A short route from a clean checkout to the local demonstration, plus a reset action for its fixtures.
- A before-and-after example showing source revision, exact operations, unchanged external target and calculated result.
- Tests for the examples in section 5, with UI evidence and a list of any controlled or simulated operations.
- A concise account of what was reused, what was added, where the model broke down and which decision now needs human judgement.
- A recommendation to continue, narrow the idea or stop. A successful demonstration of a limitation is a useful outcome.

**The first decision is whether a writer wants to keep working in a collection after seeing how edits affect the original.** Let that answer guide the next cycle.
