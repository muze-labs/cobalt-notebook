# Can Notebook share annotations with Documents and Margin Notes?

13 December 2026 · [Research request](../.spiral/sources/SRC-20261213-8K23W-63.md)
· [Conversation trial](roadmap/collaboration.md#can-a-conversation-explain-a-revision)

**Share the note editor and the representation of its contents. Let
each application locate the thing being discussed.** In Notebook the
question “Did we count the same bird twice?” belongs to a particular
observation when it read 13. The reply explaining 12 should lead to
the correction, even after the writer changes the count again.

## What already works

| Concern | Workbench Documents | Programming for Wizards |
| --- | --- | --- |
| Find a note | Paragraph markers and a searchable notes panel. Filter by visible pages and layers. | The book supplies elements, labels and margin slots. A quiet add button and a stack of notes sit beside each passage. The host manages Tab order around links. |
| Locate the original | A specific resource records the PDF source, SHA-256 digest and page. A paragraph, quote and page offsets can narrow it down. A different digest stops navigation and retains the original target. | The target is the current page URL without its fragment plus the encoded passage ID. The chapter store key and the target serve different purposes. |
| Edit the words | Local Cobalt editor or the managed `edit-note-body` capability. The caller retains the target and chooses the layer. | The mounted component opens a Cobalt editor and commits the fragment on Save. |
| Keep notes separate | A named layer groups notes for one PDF in a Turtle graph. Local and Pod destinations are distinct. Remote writes check the account and validator. | A local IndexedDB replica by default, an optional host Turtle store and optional Solid connection. The book supplies a separate key per chapter. |

See the [Documents implementation][documents], [editor capability][editor],
[book integration][book] and [Margin Notes host contract][host].
Documents' [design][design] explicitly draws on Margin Notes. It also
proposes independently authored replies and a way for viewers to report
uncertain targets. The current PDF group reader requires a page and
digest for each member. Neither reader supplies a complete conversation
with replies and a resolution linked to a later notebook revision.

## What transferred in a local test

I mounted the book's [built bundle][bundle] in isolated Chrome with a
synthetic passage `a` and an in-memory Turtle store. The installed
`margin-notes` 0.1.6 source map matched the inspected [model][model],
[fragment writer][writer] and host contract. The book uses Cobalt rich
text 0.1.0. Documents and Notebook use 0.2.0.

1. Save **Thirteen?** in bold. Reload the same Turtle with the same
   passage ID. The original URL and a different hash each returned one
   note. A different path returned zero. Restoring the original path
   recovered the note.
2. Follow `cobalt:fragment` and use Workbench's [readFragment][read].
   It recovered the text and bold range. Documents saved and reloaded
   that fragment in a fresh PDF group. In the original margin graph,
   [writeCobaltFragment][write] changed it to *Twelve*? and retained
   the HTML body ID. Margin Notes rendered the new emphasis on reload.
3. Try exchanging the complete files. Documents rejected the margin
   file because it lacks the required collection. Margin Notes showed
   zero notes for the Documents file even with the same source URL and
   paragraph label. The targets and links to native content differ.

Both use `oa:Annotation → oa:hasBody → oa:TextualBody` with HTML.
Their Cobalt fragments use text and an ordered RDF list of ranges,
tags and order. The surrounding links matter.

| Writer | How to find the native fragment |
| --- | --- |
| [Documents group][documents] | HTML body → `dcterms:hasFormat` → fragment |
| [Margin Notes][model] | Annotation → `cobalt:fragment` → fragment → `dcterms:hasFormat` → HTML body |
| [Workbench shared writer][write] | Fragment → `dcterms:hasFormat` → HTML body. The caller supplies the link to the fragment. |

For a future reader, test both paths against real fixtures. If they
disagree, preserve both and require review. Keep one editable fragment,
derive the HTML from it and preserve unrelated RDF. Validate incoming
fragments and sanitise external HTML. Avoid a third mapping.

The 23 Workbench annotation, fragment and HTML tests passed with the
repository's OLDM loader. The cross-application test covered bold and
emphasis, local storage through the host interface and the two readers.
It did not test a live Pod, broker invocation, assistive technology or
general compatibility across formatting and replica conflicts.

## Proposed boundary for the first trial

- **Write locally.** Use Notebook's installed Cobalt editor. Keep the
  body compatible with Documents' version 1 input and result
  (`id`, `html`, optional `fragment`). In Workbench, use the existing
  capability for a selected editor. Pass only the chosen body. Its
  provider needs neither private history nor permission to save notes.
  Workbench's graph helpers are in a private workspace package.
- **Find a discussion.** Borrow the book's margin affordance and
  Documents' navigable list. Keep controls outside editable text.
  Provide a keyboard path and a phone panel. Keep an unplaced note
  reachable in the list. The book component takes a list of DOM anchors
  at mount. Notebook must handle two views of the same paragraph,
  changing boundaries and a cell without a permanent DOM anchor.
- **Preserve the evidence.** Finish grouped typing before recording
  the notebook ID, durable step UID and paragraph ID or cell key.
  A step number is local to a copy. B1 identifies a cell only in this
  fixed table. Keep the original target and derive its current location.
  After a split, show the original and possible successors. A new
  notebook that keeps a paragraph ID gains no access to private notes.
- **Separate discussion from editing.** Give each reply its own identity
  and target the parent comment. Test a separate statement of who
  considers the question answered and by which step. A later Undo can
  change the answer's relevance without erasing the conversation.
  The [Web Annotation model][wa] supplies motivations and ways to
  describe a particular target. The meaning of resolution and the
  binding to a Notebook step remain application decisions.
- **Test privacy and retention together.** Keep comments, drafts,
  links and resolution data outside [exported history][copy]. An
  ordinary revision label travels with the file. Before compaction,
  identify both referenced steps and offer a deliberate choice about
  retaining them. Explain when keeping a step would expose extra
  history in a later export. If the original is discarded, keep the
  discussion readable and show which evidence is missing.

The useful test is whether a writer can start from either count, find
the question and the correction, and tell what a recipient of the
notebook can see. Repeat after reload, undo, a fork and compaction.
The first trial can stay offline and private.

[documents]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/documents/src/annotations.mjs
[editor]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/documents/src/component.mjs#L3852-L3876
[design]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/design/solid-document-viewer-design.md#read-and-reply
[book]: https://github.com/poef/programming-for-wizards/blob/0a517b3265caaf413fd8a38655d51514b9cffb14/phases/01-enhanced-static-manuscript/assets/margin-notes-demo.js
[bundle]: https://github.com/poef/programming-for-wizards/blob/0a517b3265caaf413fd8a38655d51514b9cffb14/www/assets/margin-notes/index.min.js
[host]: https://github.com/muze-labs/margin-notes/blob/48172a979702721d77a47cb1801357b8e8964136/src/host-contract.js
[model]: https://github.com/muze-labs/margin-notes/blob/48172a979702721d77a47cb1801357b8e8964136/src/features/paragraph-note-stacks/annotation-model.js
[writer]: https://github.com/muze-labs/margin-notes/blob/48172a979702721d77a47cb1801357b8e8964136/src/features/paragraph-note-stacks/cobalt-fragment-rdf.js
[read]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/packages/solid-app-data/src/cobalt-fragment.mjs
[write]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/packages/solid-app-data/src/cobalt-html.mjs
[wa]: https://www.w3.org/TR/annotation-model/
[copy]: ../experiments/field-note/copies.mjs
