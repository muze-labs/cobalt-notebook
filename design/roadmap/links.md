# Shared passages and linked notebooks

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## What can a reader do with a piece of content?

[Explore HyperCard-style interaction using SimplyFlow](../../.spiral/sources/SRC-20261222-8K23W-518.md).
Select a phrase, a calculated value or an image and try **Add command →
Toggle section**. Pick a heading or create one. “Explain this figure”
can be a template shortcut that fills in those choices. Keep references
automatic and inspectable. Can a notebook define new behaviour without
changing Cobalt?

Use SimplyFlow’s existing distinctions. A command connects activation of
content to an action. The action does the work with explicit arguments,
independent of the originating element. Shortcuts and routes can reach
the same action. Explore this first with North Quay.

- A command on the estimated cost toggles the affordability section by
  stable block identity. Support keyboard activation as well as touch.
- An optional scoped shortcut can do the same without taking over
  typing or existing editor keys.
- A shareable route like `#section=affordability` opens that section.
  Resolve the author’s public name to the same block. Request open
  explicitly so revisiting the link never closes it. Check reload,
  Back and Forward. Preserve Workbench launch parameters through its
  fragment helpers. Test standalone links as well. Limit URL access
  to declared navigation, with no arbitrary action invocation.

Try one action from different places and several commands on the same
content. How does a reader discover the choices? Check what remains
usable when a definition or target is missing.

## How can a template use relationships between blocks?

[Define the explanation feature and its view in a notebook](../../.spiral/sources/SRC-20261222-8K23W-518.md).
Use this trial to test [system notebooks](systems.md). Can a notebook
contribute the figure toolbar actions, section creation, folding and
repair UI? Give it stable block references and ordinary undoable edits.
Try a different view using the same links. Open without the provider
and check that the text and links survive, including in an offline copy.
Measure how much explanation-specific code can leave Cobalt.

Try a [temporary block bookmark](../../.spiral/sources/SRC-20261222-8K23W-518.md).
Remember a block by identity in Read or Edit. On a figure, let **Link
explanation** suggest the remembered section by its current heading.
Test explicit bookmarking so ordinary navigation preserves the choice.
Allow another target and confirm before editing. Check a renamed,
deleted or unsuitable target and switching notebooks. Can the bookmark
stay local to this session, outside notebook history, while confirming
the link makes one undoable edit?

[Maintainer direction](../../.spiral/sources/SRC-20261222-8K23W-503.md).
Let authors name relationships and connect existing blocks. Distinguish
[ordered contents of a layout block](layout.md#page-layouts-and-linked-panes)
from an explanation that several figures can share.

[Explore relationships before nesting](../../.spiral/sources/SRC-20261222-8K23W-504.md).
In the [North Quay probe](../../.spiral/cycles/CYC-20261222-8K23W-492.md#relationships-before-nesting),
inserting a new section silently redirected the figure. Can a reader
tell when the intended explanation has gone missing?

[Let the block or view do the bookkeeping](../../.spiral/sources/SRC-20261222-8K23W-505.md).
Give a writer the [North Quay estimate](../../demos/README.md#north-quay-with-a-pinned-template)
and ask them to add an explanation. Can they choose **Add explanation**
and start writing immediately? Try having the view create the section
and record the connection in one undoable edit. If the explanation
already exists, let the writer point to it. Try applying a template
that already pairs the two. Opening a document should leave it unchanged.

Move the section, rename it and insert an unrelated section after the
figure. Check that the original connection survives. In Inspector, show
what opens and which figures refer back. Let the writer choose another
section or remove the link without deleting the writing. Check that
automatic behaviour respects either override after reload or a template
update. If the target disappears, offer repair without silently choosing
a neighbour. Can the writer finish the ordinary task without learning
the relationship's name or opening Inspector?

Compare a template that unfolds the section with one that places it
alongside the amount. Without either template, keep the material readable
and the relationship inspectable.

Use the block identity within the relevant notebook revision. Compare
linking a block, a particular occurrence of a result and its shared
definition. Show the same total twice with different explanations.
Try a deleted target, Undo, a copied group and an offline reload.
Keep missing targets visible for repair. Preserve unfamiliar relations.

For a second use, let an author define **Compared with** and connect
three scenarios. Can another template show them together without any
new editor code? Check when a set of links suffices and when the group
itself needs an identity, order or named roles.

## 3. Use the same passage in two places

**Can a person predict what changes when they edit, rearrange or copy?**

Use [Harbour and Station](../cobalt-passages.md). Collect a quotation twice.
Replace *tomorrow* with *tonight* inside the quotation. Let the dialogue
follow the change while a reader's note stays with the original word.
Compare editing in context with **Open in source**.

Then put two diverging copies at different URLs. Try a moved resource, a
different document at the expected URL, a missing revision and denied access.
Begin locally. A later trial with separate Solid identities can establish
what happens across real access boundaries.

Repeat with the budget. Give one copy a new notebook identity.
Correct the calculation in the original. Can the other writer inspect
the correction before deciding whether to take it? Then split a shared
paragraph in just one notebook.
Can the reader follow the original paragraph in one and both successors
in the other? Can they predict which version a link will open?

**Decision.** Ask the participant to predict the edit destination and the
effect of removing an entry. Preserve unresolved references and drafts.
If the intended copy is ambiguous, show the choice before editing. Record
where location, identity and revision each became necessary.

## Can the knowledge base itself be a notebook?

[Maintainer proposal, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-89.md).
Start a notebook called *Muze*. Write a short introduction and list
four other notebooks, *Architecture*, *Projects*, *Research* and
*Publications*. Each can contain its own prose, questions, experiments
and lists of notebooks. Explain beside each link why it belongs there.

1. **Find the same work by two routes.** Include *Cobalt Notebook* in
   both *Projects* and *Research*. Give it a different introduction in
   each. Edit one introduction, then edit the linked notebook. Ask a
   colleague what will change on the other route. Remove one entry and
   check the source and the other entry survive. Follow a link back to
   *Muze*. Can a reader return to where they started? Can a search
   finish without following that loop forever?
2. **Try independent ownership with [Solid][solid].** Put the Muze list,
   a colleague's research and an external collaborator's project on
   different Pods. Let the colleague organise the same sources in a
   personal notebook with read access to the originals. Link back from
   Muze to work they choose to share. Check who can read the list,
   follow each link, edit an entry or change a source. Listing a
   notebook must grant no additional access to it.
3. **Grow the list as questions arise.** Add categories, search, a map
   of connections or generated summaries when the list gets hard to
   navigate. Try finding [current guidance and its editorial history](publishing.md#can-muze-publish-an-article-and-keep-the-working-notebook).
   Compare the latest work with a link to a reviewed revision. Try a
   moved notebook, a missing offline copy and a change of access.
   Can readers tell when results are incomplete? Check what titles,
   snippets, links and summaries another reader can see before sharing
   an index or publishing a view.

**Could my home screen be a notebook too?** Try two starting points,
one for personal research and one for the team. Mix handwritten reminders
and favourites with views of recent work, shared notebooks, open
questions, incoming contributions and experiments. Rearrange them using
ordinary notebook edits. Can a newcomer make their own starting point
without changing anyone else's? Can they still open their work directly
if that notebook is unavailable?

**Decision.** Compare a hand-written list with each addition. Keep track
of what ordinary links, collections and views already support. Identify
any task that actually needs a separate knowledge-base service or a
special home screen.

## Names for linked notebooks

[Decision, 21 December](../../.spiral/sources/SRC-20261221-8K23W-426.md).
Use `$` for the current notebook and a dollar-prefixed alias for a
linked notebook. In `$Math.round($.rate)`, the rate is local and the
rounding function comes from the linked notebook. A local `$.Math`
and JavaScript’s built-in `Math` can coexist with that alias.

For complete JavaScript modules, support imports from declared
dependencies. Try `import { round } from '$Math'`. Keep the readable
alias separate from identity, location, revision policy and permissions.
Test matching interfaces for local and linked members within their grants.

Today existing notebooks use `$.Math.round()`. Preserve the meaning
of saved code and earlier revisions. Test migration, completion,
Inspector navigation and collisions with JavaScript bindings before
changing the evaluator. Do not silently reinterpret a local property.

## Importing capabilities from other notebooks

[Maintainer proposal, 15 December 2026](../../.spiral/sources/SRC-20261215-8K23W-136.md).
Can I use a colleague's way of calculating group discounts as easily
as I use the formula language that comes with Cobalt?

For privileged providers, test [user approval and loading on demand](systems.md#write-cobalt-in-cobalt)
separately from resolving the import.

1. **Start offline.** Ship a set of system notebooks and everything
   needed to run them with the local Cobalt distribution. On a fresh
   installation, use an alias such as `formulas` to choose one. Resolve
   the alias to the notebook's UUID and save the import by UUID. Keep
   the short name readable. Measure the cost of including these notebooks
   separately from the cost of loading one for execution.
2. **Bring in a new capability.** Let a colleague export a discount rule
   from an ordinary notebook. Import just that rule into the ticket
   budget and pass it the group size and price. Try the same import
   mechanism for both providers. Check that the rule can run without
   access to the guest list and that importing it transfers none of
   the colleague's permissions.
3. **Upgrade and exchange copies.** Upgrade a bundled notebook locally
   under the same UUID. Compare [following the installed revision with
   choosing an exact revision](distribution.md#one-notebook-one-resource). Record which
   revision produced each result. Send the budget to someone with an
   older distribution and a different meaning for the same alias.
   Can they identify the intended provider, inspect the difference and
   reproduce the result or see which revision is missing?

**Decision.** Can a writer add a capability without changing Cobalt?
Try a second copy claiming the same UUID. How should the reader verify
an upgrade before running it, keep a local adaptation and return to the
previous revision? Neither a familiar alias nor a matching UUID alone
establishes trust in the code.

[solid]: https://solidproject.org/TR/protocol
