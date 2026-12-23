# Paragraphs, links and inline editing

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Forms in the floating toolbar

[Maintainer request, 23 December](../../.spiral/sources/SRC-20261223-8K23W-534.md).
[Auke found adding a button clunky](../../.spiral/sources/SRC-20261223-8K23W-539.md)
after testing the notebook-first workflow. Watch where a writer hesitates
when adding a button to the quotation. Try a **Forms** section in the
floating toolbar. Can a writer finish
a simple change on the page? When would they prefer a form builder?

- **Select a value.** Select the 12 hours in the workshop quotation
  and choose **Add input**. Suggest the existing hours value. Let the
  writer change the label without renaming the value. The fee calculation
  should keep working without a new action.
- **Place the cursor.** Try inserting a field, a button or a whole form
  here. Start a command as a button. Choose an existing local or linked
  [action](console.md#interactive-functions). Can the writer turn a fixed
  amount into an *Hours to remove* field on the same form?
- **Select an existing input or form.** Offer **Edit input** or **Edit
  form** in the same place. Make it clear whether a field updates a value
  immediately or supplies an argument when the reader presses the button.

Compare editing in place with opening **Form builder…** from the same
section. Try grouping existing inputs, reordering them and previewing
the form in Read. Can a writer reopen the builder to change one label
without losing the other fields, bindings or action? Check keyboard and
phone use, cancellation, focus on return and Undo.

## When should actions sit inline or in a button bar?

[22 December direction](../../.spiral/sources/SRC-20261222-8K23W-513.md).
Compare History, Inspect and Document settings side by side. Identify which
actions affect one item, a selection or the whole panel. Define a reusable
design for inline buttons and button bars with examples from all three,
including placement, labels, keyboard focus, touch targets and narrow panels.
Check existing Workbench components before introducing a new one.

## Which distinctions earn a place in the system?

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
[Follow the authors through a split](collaboration.md#whose-work-am-i-continuing)
and through a subsequent contribution back to the source.

[Keep the identities of the contents](../../.spiral/sources/SRC-20261213-8K23W-62.md)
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

## Paragraph breaks and cursor positions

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

## What should a link to a paragraph follow?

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

What happens to a [comment on a passage](collaboration.md#can-a-conversation-explain-a-revision)
when the paragraph splits or disappears? Can the reader still visit
the original without assuming the comment applies to both successors?

## When does an empty paragraph need an identity?

[Open question for a later trial](../../.spiral/sources/SRC-20261213-8K23W-59.md).
Would waiting until the first text or link to assign an identity reduce
the history worth keeping? Try pressing Enter at the end of A and then
Backspace. Can A keep its identity and the writer still undo each action
without recording a new paragraph and a join in the retained history?

Compare a newly inserted blank with an existing, linked paragraph whose
text the writer deletes. When would delaying or losing an identity make
it harder to follow the link, undo an edit or merge two copies?

## Leave empty blocks blank

[Maintainer request](../../.spiral/sources/SRC-20261217-8K23W-302.md).
Remove the “Write here…” placeholder from empty blocks. Check a fresh
notebook, a new paragraph and an emptied block after Undo and reload.
Keep each block labelled for assistive technology and easy to focus.

## Cut a selection across a computed value

[Cycle 289 accepted, 17 December 2026](../../.spiral/evidence/ACC-20261217-8K23W-294.md).
[Try moving a formatted sentence](../../README.md#move-and-format-a-sentence-with-a-result)
and changing the calculation. Can you predict which appearances will
still update after a paste?

[Reported 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-259.md).
Select text spanning an inline computed result and press **Ctrl+X**.
Notebook reports “unsupported formatting retained”. Check a result on
its own and a selection that includes words on both sides. Cutting
should remove the selected occurrence and leave the calculation and
other occurrences intact. Check paste and undo with surrounding styles.

## Move the cursor across an inline value

[Reported 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-259.md).
Place the cursor immediately to the left of the value. **End** leaves
it there. It takes two presses of **Right Arrow** to cross the value,
with a visible stutter. Try a value at the end of the line, between
words and at a wrap. **End** should reach the visual line end. The earlier
one-press crossing proposal is superseded by the selection stop below.

### Select an inline embed from the keyboard

[Auke’s direction, 20 December](../../.spiral/sources/SRC-20261220-THNM9-1.md#keyboard-inspection-of-inline-results).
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
plain-text copy. As the [design review](../independent-design-review.md)
points out, a named number can still have editable digits. Preserve
editing and formatting inside ordinary annotated text.

[paragraph-keys]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/interactions.mjs#L168-L182
[paragraph-split]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/interactions.mjs#L362-L388
[paragraph-graph]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/document.mjs#L190-L213
