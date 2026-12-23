# Identity, files and templates

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Who decides whether this is the same notebook?

[Decisions of 21 December](../../.spiral/sources/SRC-20261221-8K23W-413.md#continuity-and-exchange).
The editor decides whether a copy continues the same work. Two editors
can legitimately maintain divergent continuations under one identity.
Neither has exclusive authority by virtue of that identity. Readers choose
which copies to follow or combine. Ancestry describes how the work arose.

Giving someone a copy is publishing to an audience of one. Exchange
independent copies and merge changes by default. Granting access to a
living Solid resource is a separate choice. Neither the size of the
audience nor the exchange mechanism decides identity.

For a fresh start the editor can choose a new notebook identity,
select the history to include and assign fresh identifiers to revisions
and elements. Remap references inside the copy and preview which links
to other work will cease to resolve. Fresh IDs alone cannot conceal
recognisable content. Preserve required credit and check
[template terms](../cobalt-commercialisation.md#templates-and-read-only-editions).

## One notebook, one resource

[First boundary](../../.spiral/sources/SRC-20261215-8K23W-107.md) ·
[Try three Turtle files](../../README.md#try-the-muze-knowledge-centre-experiment)

Keep the content, identity, authorship, links and retained history of
one notebook together as native linked data in one Turtle resource.
A notebook may contain Markdown. Keep the edit history usable with
just this file, even when it lives in a Git repository and someone
takes it out. Defer externally edited Markdown until we can account
for edits made outside Notebook. Linked notebooks keep their own histories.

| What the writer does | What to keep | What to try |
| --- | --- | --- |
| Move a file | The notebook and revision identities | Put a different notebook at the old location. Refuse a silent substitution. |
| Follow current guidance | The intended notebook and a way to find it | Offer two divergent copies. Can the reader tell which one they are following? |
| Cite guidance used in a review | The notebook and the exact revision | Change the guidance. Recover the old wording or show that the revision is unavailable. |
| Continue the same work | An independent copy with the same notebook identity | Edit offline and [review a returned change](versions.md#can-i-merge-a-returned-notebook-copy). |
| Use a revision as a template when permitted | A new identity, the chosen state, its attribution and an exact reference to its origin | Start with no earlier steps. Disconnect and keep working. Ask for earlier history only when exploring further back. |

**[Accepted on 15 December](../../.spiral/evidence/ACC-20261215-8K23W-114.md).**
Each notebook could be moved, edited and reopened on its own. Its
links survived even when their targets were unavailable.
In the [local trial](../../.spiral/evidence/EVD-20261215-8K23W-112.md)
the project reopened with the reviewed wording and its own edit while
the source was absent. The centre could link to both current and
reviewed guidance. Each copy records its own selected revision. There
is no global current version. The trial supplies the copy by hand.
How could a reader [find other copies](provenance.md#where-would-you-look-for-a-copy)
and decide which to follow?

**[Borrowing a practice accepted](../../.spiral/evidence/ACC-20261215-8K23W-122.md) · 15 December 2026.**
In the [browser trial](../../README.md#borrow-a-practice-in-the-browser),
two teams changed the same practice. A reader can see where the copies
diverged, compare any two retained steps and borrow either one. A live
link lets them choose a copy. A citation leads back to the exact words
reviewed. The [project reopened offline](../../.spiral/evidence/EVD-20261215-8K23W-119.md#final-check-against-the-borrowing-goal)
with its own history and attribution. Without the source, the origin
shows two UUIDs. What would help a reader recognise it months later?
Revisit how much detail to show once we see longer histories in use.

Try opening yesterday's centre after one of its sources changes. Can a
reader distinguish what the centre linked to, what they saw then and
what is available now? A live link alone cannot recover yesterday's
reading. If a source disappears, access changes or history is compacted,
keep the local work and the unresolved reference. Never infer common
ancestry from a matching filename or silently replace a missing citation.

Include copyright, attribution and licence information in
[front matter](startup.md#optional-blocks-and-front-matter). Can someone inspect
the terms recorded at the revision they used after a source changes?
Distinguish reading, continuing privately, offering an edit and publishing.
Try combining two sources with different or missing terms. Show what is
known and what the writer still needs to establish before sharing.

## Use, learn and borrow

[Maintainer priority, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-235.md).
Before studying sales, put a working notebook in someone else's hands.
Can they do something useful, learn from the author and make part of the
work their own without becoming a power user?

1. **Use it.** Give an organiser the [ticket report](tables.md#data-driven-notebooks).
   Ask them to change a price and use the result. Try a phone, a keyboard
   and a screen reader. Can they read the last figures with code disabled?
2. **Learn from it.** Ask why two reports disagree about Saturday's
   takings. Can the reader find the rule about complimentary tickets,
   explain it and predict what a change will do?
3. **Borrow from it.** Let them [take the method into a new event](../cobalt-data-driven-notebooks.md#5-can-a-second-organiser-borrow-the-method).
   Can they adapt it independently, credit the source and leave both
   the original and its private records alone?

## What should a saved copy include?

[Three choices, 21 December](../../.spiral/sources/SRC-20261221-8K23W-413.md#distribution-and-templates).
Choose packaging independently of identity, selected history and who
receives the copy. These are design goals to test.

| Save as | What travels | What the recipient needs |
| --- | --- | --- |
| Minimal | Notebook with online links to referenced assets and notebooks | A Cobalt reader and access to any uncached dependencies |
| Self-contained | Notebook, referenced notebooks, assets and required dependencies, without the editor | Installed Cobalt to edit. Aim for ordinary browser reading and printing. |
| Archive | Everything in the self-contained copy plus the editor and everything needed to read and edit offline | A compatible environment to open the archive |

Start with complete dependencies, including transitive ones. Handle cycles
and retain different required revisions. Defer tree shaking until the cost
justifies it. Preview exactly what travels, including private material in
dependencies. If a dependency cannot be included, explain why before the
writer chooses another format or cancels. Packaging conveys no extra
permissions to run code, use a template or publish someone else’s work.

**23 December proposal.** Could a source notebook require inclusion by
URL only? Try sharing a report that uses a restricted notebook through
another notebook. Check that the recipient needs their own access and
that the report carries no embedded copy, even in its history. Flag the
dependency before offering a self-contained copy or archive. Should the
writer be able to save a partially offline copy with that link intact?
Check separately whether previews or saved results reveal restricted data.

**What needs to travel?** Extend the [single Turtle file trial](#one-notebook-one-resource)
with an image, CSV, JSON, linked data and a custom view. Try a Pod folder
with a Turtle entry point and the same files in a downloadable `.cobalt`
ZIP. Move the copy and compare the table, images, accessible reading order
and calculations in two readers. If a reader lacks the view, what can the
recipient still understand and borrow? Keep the simple Turtle case working.

Compare a self-contained download with a smaller copy that retrieves
published dependencies from an archive by notebook and revision identity.
Try another archive, an unavailable revision and a fresh device offline.
Check whether the reader can tell what is missing and which version they
used. A link to an ancestor need not bring along its entire history.

Record where each person needed the author, an AI or a change to the editor.
Use these observations to decide what still needs work before starting
[commercial research](publishing.md#commercialisation).

## Can the notebook open as a web page?

[Keep the notebook data separate from the editor](../../.spiral/sources/SRC-20261222-8K23W-521.md).
A single portable file must let another tool identify and recover the
notebook without executing the bundled JavaScript. Document where the data
lives, its format, encoding and version. Keep it out of the editor bundle.

Try a native `<script type="text/turtle">` data block following
[W3C Turtle Appendix A](https://www.w3.org/TR/turtle/#in-html).
Keep the syntactic brackets around IRIs such as `<urn:uuid:…>` intact.
Escape angle brackets in string content with Turtle Unicode escapes
`\u003C` and `\u003E`. Test literal markup, mixed-case script end tags,
comments and relative IRIs against the
[HTML script content rules](https://html.spec.whatwg.org/multipage/scripting.html#restrictions-for-contents-of-script-elements).
Check that an ordinary Turtle parser reads the extracted text directly,
without HTML entity decoding or an editor-specific unescape step.

Try ordinary semantic HTML for the visible document. With scripting off,
can someone still read and print the quotation, see the saved fee and
follow the explanation? Label saved figures as such. Generate this view
from the same snapshot as the embedded Turtle, including on subsequent
downloads. With scripts enabled, avoid duplicate text or controls.

The trial uses a separate base64 Turtle block named `solid-portable-data`.
Test extraction from both the original and a user-saved HTML copy with
scripts disabled and networking off. Remove the editor or replace it
with a broken one. Can an independent reader still recover the text,
formulas, block identities, links and any included revisions? Verify the
graph independently of the visible rendering.

[Maintainer question, 18 December 2026](../../.spiral/sources/SRC-20261218-8K23W-312.md).
Send someone the [project quotation](demos.md#from-a-blank-page-to-a-working-notebook)
as one file. Can they read and print it in a browser, then open that
same file in an installed copy of Cobalt while fully offline?

[The standalone trial](../../.spiral/cycles/CYC-20261222-8K23W-514.md)
bundles the editor and Turtle. It needs JavaScript. Can a trusted
Workbench open just the data from that file? What happens with linked
dependencies or unsupported versions?

Measure the cost of making the self-contained copy readable and
printable as ordinary HTML with scripts and networking off. Prefer this
by default if the extra bytes and time are modest. Compare it with the
earlier remote bootstrap experiment below. Label any network requirement
before the reader opens the file.

Keep the notebook data and the assets needed to read it in the file.
Try a small bootstrap script followed by the exact `.cobalt` ZIP,
encoded as [base64](https://www.rfc-editor.org/rfc/rfc4648#section-4)
inside an [HTML data block](https://html.spec.whatwg.org/multipage/scripting.html#the-script-element)
such as `<script type="application/zip" id="cobalt-package">`. Test two
ways to open the same bytes.

1. **Remote bootstrap comparison.** The first open may need a connection.
   Let the bootstrap load the reader and ZIP decoder from remote URLs.
   Try a downloaded HTML file and a hosted page. Measure the file size,
   extra downloads and time to first readable text. What does the reader
   see if the bootstrap URL is unavailable?
2. **Installed Cobalt.** Install Cobalt, disconnect, then bring in a
   notebook this device has never opened. Use the installed reader to
   extract the package and open its Turtle entry point directly. Check
   that it works without running the HTML bootstrap, making network
   requests, converting the file or relying on a cached copy of the
   notebook.

On a phone and a desktop, compare the text, images, last calculated
figures and printed pages in both readers. Can each recover the original
ZIP byte for byte? Keep running notebook calculations a separate choice.

- With scripts disabled, could the HTML still show a static letter?
- Can ordinary ZIP tools also open the very same file directly? Test
  that separately. The base64 version needs decoding first. Compare
  the two approaches using binary images and text containing a literal
  `</script>`. Check that no archive bytes appear as page content.

## Every new notebook starts from a template

[Decision, 21 December](../../.spiral/sources/SRC-20261221-8K23W-421.md).
The Cobalt Notebook editor ships with the basic template. A blank
page is what that template gives the writer. Try opening **New notebook**
directly into that page offline, with no template chooser in the way.

Let the template guide the writing and define the design choices
available in Document settings. Keep viewing preferences such as fitting
the page to the screen with the reader. A notebook author should
eventually be able to supply a specialised editor without requiring a
new release of Cobalt Notebook.

[One notebook supplies the template](../../.spiral/sources/SRC-20261221-8K23W-427.md).
A template may have its own template. Show the writer just the immediate
one. Choose a format in the letter and open the template in a separate
tab to change its designs. Keep other linked libraries separate.

[Pin the chosen revision by default](../../.spiral/sources/SRC-20261221-8K23W-428.md).
When a later revision is available, offer it in Document settings.
Let the writer review the change or keep the current design. Reopening
an old quotation should reproduce the original design offline.

Use successive demos to discover what authors need from blocks, views,
sidebars and code libraries. Test whether a sidebar can be an ordinary
view displayed beside the document. Record each change to the editor
that the template author could not yet make independently.
