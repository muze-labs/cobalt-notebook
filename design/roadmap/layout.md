# Page layout, templates and print

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Can a reader follow a wrapped contents entry?

**23 December proposal.** The [reflection demo](../../demos/reflection.ttl)
adds spaces to the heading text. Let the contents view indent the whole
entry by heading level instead. Try a long third-level heading on a phone.
Every line should start under the first word, and copying the heading
should give the original text.

## Zoom fixed pages when the window changes

[22 December direction](../../.spiral/sources/SRC-20261222-8K23W-513.md).
Once an author chooses a fixed format such as A4, preserve the page size,
line breaks and pagination on resize. Scale the view to fit the width on
smaller windows and the whole page on larger windows by default. Keep
continuous layouts responsive. Test resizing with the inspector open too.

## Typesetting a live notebook

[Maintainer direction, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-244.md).
[Keep digital, interactive and responsive formats first](../../.spiral/sources/SRC-20261221-8K23W-434.md).
Start the next template example with a useful interaction in continuous
flow on a phone. Try the same content on a wider screen and with a
keyboard. Keep reading order, named values and actions independent
of a particular page or viewport. Page-specific features belong to an
optional view of that content.

[The aim is a native digital document](../../.spiral/sources/SRC-20261219-8K23W-318.md).
Design for reading, editing, exploring and running it on screen first.
Support print with a legible representation of the same content. A
paper size should never be a prerequisite for designing an interaction.

Could someone who usually finishes a report in a word processor write,
calculate, typeset and print it in Notebook without a second layout pass?
Try a WYSIWYG page view in the editor itself.

## Can someone else design the whole interface?

[Long-term direction, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-319.md).
An author should eventually be able to create any website or web app
layout they need. The layout can govern the whole experience, including
navigation between views. Keep a plain notebook useful on its own.
Let people supply specialised layouts and behaviour through templates
they write or borrow, with custom code in a template or a linked notebook.

**Try it with two authors.** One person designs an event programme with
a timetable, session details and a personal itinerary. Another borrows
the template, connects their own sessions and changes the layout for a
festival. Can they do this without a new Notebook release? Can they
switch back to the working document, change a session once and see the
same change in the programme and its printable schedule?

Give the second author a template update. Can they inspect what runs,
review changed permissions, keep local alterations and decline the
update? Try opening offline or with code disabled. Preserve the source
material and the author's ability to choose a different view.

Use [columns and linked panes](#page-layouts-and-linked-panes) to
discover which capabilities a plain notebook needs. Compare a borrowed
template with a [generated interface](views.md#can-a-notebook-make-an-interface-for-the-question-at-hand)
and [a contributed view inside prose](systems.md#editing-an-unforeseen-view).
Which parts can all three reuse?

## Page layouts and linked panes

Try a layout block with ordered regions containing ordinary blocks.
Move the layout as a unit and unpack it back into reading order.
Can a template use [custom relationships between blocks](links.md#how-can-a-template-use-relationships-between-blocks)
to place related material in those regions without copying it?

[Maintainer request, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-318.md).
Let the author choose different layouts within a notebook. Try three
ways to use columns in an event report.

- **[Responsive side-by-side blocks](../../.spiral/sources/SRC-20261219-8K23W-345.md).**
  Ask someone to put the venue address beside a map. Can they find
  Columns as easily as Table in the + menu? Let them arrange existing
  blocks side by side and return to one column without losing edits.
  Keep each group independent as its content grows. When space runs
  out on a phone, in a narrow pane or at high zoom, stack the groups
  in reading order without horizontal scrolling. Check keyboard focus,
  screen-reader order and print. The layout should introduce no table
  semantics, row numbers or calculation data. A real sales table inside
  a column keeps all three where appropriate.
- **Flowing columns.** Start with a full-width title. Let the story
  flow down the first column and continue at the top of the second.
  Return to full width for the sales table. Change a paragraph and
  check reading order, keyboard selection, page breaks and print.
- **List–detail split.** List sessions on the left. Selecting a session
  drives the right pane, showing its description, ticket sales and
  calculated revenue. Can the author choose the list and connect the
  detail fields once, then reuse the layout for every session?

On a phone, try a single reading column and a list that opens a detail
view. Return to the same item, scroll position and keyboard focus.
Check that a screen reader announces the new selection. Edit a session
offline, switch sessions, reorder the list and reopen the notebook.
Keep edits attached to the right session. What should happen if the
selection disappears?

**Print study.** Try expanding the list into a complete report in list
order. Use each session title as a heading followed by its details
and calculated results. Omit navigation controls. Keep headings with
their content and let long entries continue across pages. Offer the
selected session alone as an explicit alternative. Can a reader tell
what the printout covers without access to the interactive document?
Check that printing leaves the selection, edits and layout intact.

## Change document settings directly and undo them

[Auke prefers the interaction used in other sidebars](../../.spiral/sources/SRC-20261221-8K23W-409.md).
[CYC422 introduced direct changes](../../.spiral/sources/SRC-20261221-8K23W-429.md).
Each valid change in Document settings now takes effect immediately. Closing the
sidebar keeps the edits. Undo and Redo work as they do in the document.

With the [basic template](distribution.md#every-new-notebook-starts-from-a-template),
try changing the paper size and adjusting a margin independently.
With the quotation template, try undoing a format change together with
all the layout changes it implies. Avoid a second paper size control
that can contradict the template.

Return to the basic template. Can the
writer undo just the margin, then the paper size, and redo both with
the sidebar closed? Group typing or dragging into one meaningful change.
Keep incomplete input local to its field and explain invalid values.
Distinguish changes to the shared document from local viewing choices
such as fitting the page to the screen. Check what syncs before Undo.

## Which parts of the page belong to the author?

[Auke’s review of the calculation marker](../../.spiral/sources/SRC-20261221-8K23W-408.md)
raises a wider question. Can a reader inspect a figure without changing
what the author chose to put on paper? Editing controls should take up
no space in the document and should never appear in print or PDF.

Try the same quotation three ways. Show just the fee in a sentence,
include the equation below it, then include the function as an explanation.
For each version, open Inspector, fold and reopen the function, select a
value and focus the insertion button. Compare line breaks, page breaks
and printed content before and after each action. Only a deliberate change
to the document should change what the recipient receives.

Review block controls, table tools, fold arrows, highlights and inline
value cues in continuous and paged views. Try a gutter outside the paper
where space permits. Can someone discover and operate the same controls
on a narrow phone, by keyboard and with a screen reader? Check that a
reader can still distinguish authored links and warnings on paper.
Compare the results in the [print study](#compare-the-editor-pdf-and-paper).

## Let a template describe the flow of pages

[Page flow proposal](../../.spiral/sources/SRC-20261221-8K23W-434.md).
For a template that offers paged output, try **cover → left → right →
close**. Repeat the left and right pair while the body continues.
Allow optional section openers. Explore which side follows an opener,
when to leave a page blank, and whether a cover or close counts towards
the displayed total. Test a short document, several sections and
reflow after an edit. Define the sequence in the template. Preserve
the same logical sections and interactive content in a responsive
view with no fixed pages or blank spacers. Defer implementation until
a concrete example needs it.

## Edit the header and footer on the page

[Auke’s proposal](../../.spiral/sources/SRC-20261221-8K23W-430.md) ·
[Feasibility check](../../.spiral/evidence/EVD-20261221-8K23W-425.md#running-text-feasibility) ·
[Inline editing trial](../../demos/README.md#add-page-counters)

[The template defines the view](../../.spiral/sources/SRC-20261221-8K23W-437.md).
Use [Flexbox](../../.spiral/sources/SRC-20261221-8K23W-438.md) as the first
example. A template author can compose a row, set each cell’s share
of the width and align its contents. Keep the text on one line and
[show an ellipsis](../../.spiral/sources/SRC-20261221-8K23W-439.md)
when it runs out of space. Keep the full source available. Test an
entirely different division without changing the app. Explore how the
same authored layout can be reused by an interactive view.

Use [Cobalt in each cell](../../.spiral/sources/SRC-20261221-8K23W-445.md)
and [outline the cells while editing](../../.spiral/sources/SRC-20261221-8K23W-446.md).
Keep the same text selection and formatting commands as body prose.
Open a single inline editor in the template from the margin of
any page, including an empty one, or from a keyboard command in Page
setup. Keep focus when the page reflows. Show the result on every page.
Keep the linked letter on its chosen revision. Undo a typing group.
Confirm the editor and its controls stay out of print.

Use the [floating toolbar and Insert value](../../.spiral/sources/SRC-20261221-8K23W-441.md)
in the template. Offer **Page number** and **Page count** as
[layout fields](../../.spiral/sources/SRC-20261221-8K23W-444.md).
Resolve each placement after layout. Reserve calculation notation for
names available in Inspector and to scripts.
Keep fields distinct from literal words and preserve older notebooks.
Compare a two-page template on screen and in the PDF after inserting a
page.

[A running footer](../cobalt-placement-context.md#a-running-footer) is one
possible use of [placement context](calculations.md#could-a-notebook-read-itself).
Try a page that starts mid-section and changes section halfway down.
Would a reader expect the header to name the first section on the page
and the footer to name the last?
Test a continuation page, multiple levels and a heading pushed to
the next page by its following paragraph. Check printed breaks before
promising the same heading in the editor and on paper.

## Compare the editor, PDF and paper

[Print review, 19 December](../../.spiral/sources/SRC-20261219-8K23W-323.md) ·
[Browser comparison](../../.spiral/evidence/EVD-20261218-8K23W-309.md#print-review-19-december).
Auke missed the header and footer in print preview. Test the actual
print dialog and saved PDF in several browsers. Verify the authored
header, footer and page number on every page, separately from any
date, title or URL the browser adds. Check for stray carets. Try a
print layout that keeps running content when the browser drops CSS
margin boxes. Check for duplicates where the browser supports them.
Keep the digital document editable and usable without a print engine.

Typeset a two-page quotation with a logo, a table near a page break
and a total. Use the same paper size and margins in all three views.
Change a figure so a line wraps. Compare fonts, line and page breaks,
image placement, table rows and totals. Record anything the writer has
to fix by hand. Repeat with the explanation included. The code block
belongs on the page only when the author put it there. Inspectors,
selection marks and editing controls stay off the printed page.

Try printing offline with a missing font or an unavailable linked value.
Can the writer see the problem before sending the PDF? Check that a
recipient can read the figures without running code and that the PDF
contains only the intended material. Hiding a definition on the page
does not make it private when sharing the editable notebook.
