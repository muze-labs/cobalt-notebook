# Solid Workbench and the Knowledge Centre

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Open a notebook as a reader

[Maintainer priority](../../.spiral/sources/SRC-20261222-8K23W-507.md) ·
[OpenDoc retrospective](trail.md#opendoc)

Any notebook should have a link that opens its own interface directly.
Try adding the workshop quotation to the Solid Workbench launcher under
its own name. Can someone open it again tomorrow just as they would an
app? Use the same link mechanism for North Quay and a plain letter.
A writer should need no extra programming or packaging step.

**Proposed trial.** On a phone, open the quotation, try a different rate
and check the total. Keep the notebook’s controls available while the
authoring toolbar and Inspector stay out of the way. Repeat with North
Quay’s expandable estimate. A letter should simply open for reading.

Try one unobtrusive, keyboard-accessible **Edit** action. Switch at the
current passage, make a change and return to reading without losing place.
Can a reader predict what happens to a private trial during that switch?
A link grants no access. Respect existing permissions and distinguish
editing the original from working on a permitted copy.

Try the rate as a form input. Revisit [form design](views.md#designing-a-form-in-the-notebook) later. Can the reader undo a trial without
leaving a trace in notebook history? Check the [transition to local
editing and revision sync](history.md#what-does-keeping-a-revision-send)
with a second reader.

This tests a direct route into an existing notebook. The broader
[quotation app experiment](systems.md#can-a-notebook-become-a-simplyflow-web-app)
can follow if the work calls for customer lookup or managing many quotes.

## Can a notebook introduce someone to Solid and Workbench?

Auke wants a notebook to be a way into both. The current demo shortcut
selects a test identity. Opening the same public resource directly with
no WebID in a fresh browser stops at the account prompt.

**Proposed experiment.** Send a public quotation link to someone who
has never used Solid. Can they open it, explore the fee and change the
rate without an account? Keep the familiar corner. Try **Keep a copy**
there and show where it will go. Where copying is permitted, offer a
local copy and a route to **Open in Solid Workbench** with their chosen
rate intact. Leave the sender’s quotation unchanged.

Introduce a Solid Pod when the reader wants to use their copy on another
device. Can they connect an existing Pod or find out how to get one
without losing their work? Cancelling sign-in should return them to the
same figures. Ask whether they know whose copy they are editing, where
it lives and who can see it. Respect access controls on private links.

## Muze Knowledge Centre

Our [first practical goal](../../.spiral/sources/SRC-20261215-8K23W-106.md)
is to help Muze teams learn from each other across repositories. Each
project adopts parts of Spiral Developer and adapts them as it goes.
Someone starting the next project has to rediscover which parts helped
and why. Can they borrow a practice, try it under pressure and give
something useful back in the course of doing their job?

Make the centre itself [an editable notebook](links.md#can-the-knowledge-base-itself-be-a-notebook).
Give it a central site where people **explicitly share** work and
explain why it belongs. A colleague can arrange the same material
differently. A customer can start with a collection we share together.
Adding a link grants no access. Making a private copy sends no notice
to the source or the centre.

**[First version accepted on 15 December 2026](../../.spiral/evidence/ACC-20261215-8K23W-130.md).**
An article can enter the centre with only its text. Search ranks matches
by relevance and uses quality to break ties. Each reader has favourites
and up to ten suggestions. A review covers one revision. A new edit or
the passing of its review date can bring an article back to the list.
The [local checks](../../.spiral/evidence/EVD-20261215-8K23W-127.md)
used three simulated readers in one browser. Does this small prompt
help a team keep guidance useful over time?

## A first notebook for Solid Workbench

[Cycle 131](../../.spiral/cycles/CYC-20261215-8K23W-131.md) brings editing,
branching, comparison, links and borrowing together in a notebook a
writer can save to a Solid Pod and reopen offline from a cached copy.
Develop it in cobalt-notebook and use the integration to learn which
parts need a separate npm library. The [maintainer](../../.spiral/sources/SRC-20261215-8K23W-132.md)
left sharing, inboxes, access management and sending copies for later
work in solid-workbench.

The [first trial](../../.spiral/evidence/EVD-20261215-8K23W-142.md) let
the writer sign in but provided only a Markdown field. Start with Cobalt
rich text and let the writer insert other blocks. For a
[Markdown block](../../.spiral/sources/SRC-20261215-8K23W-141.md), let the
writer switch between editing the source, reading the rendered result
and seeing both side by side. Can they return to the same place in
the source without adding a step to undo?

The [combined trial](../../.spiral/evidence/EVD-20261215-8K23W-146.md)
now supports those three views. Try changing Markdown and then a later
paragraph. Can a writer undo only the Markdown edit and recognise both
branches when opening the file from a second device?

**[Trial accepted on 16 December 2026](../../.spiral/evidence/ACC-20261216-8K23W-159.md).**
The [cleaned build](../../.spiral/evidence/EVD-20261216-8K23W-156.md)
keeps the editor separate from the standalone studies. A cached draft
can reopen offline and a mixed notebook can return from a Pod with
both branches intact. Permanent integration remains open.

## Align Notebook with Solid Workbench

[Near-term follow-up requested on 16 December](../../.spiral/sources/SRC-20261216-8K23W-157.md).
Plan a separate cycle after the first Notebook trial. The maintainer
found that the current editor looks out of place in Workbench. The
[study cleanup](../../.spiral/evidence/EVD-20261216-8K23W-156.md) left
this question open.

Include the [collection workflow](../../.spiral/sources/SRC-20261216-8K23W-158.md)
in this review. The previous Workbench Notebook normally opened on a
collection overview. The Cobalt trial opens the editor and offers a file
picker and local working copies. Compare the earlier implementation with
the [Workbench collection design](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-collections-design.md).

Can a writer start in their default collection, find a notebook by title
or category, create one without choosing a path and return to the same
view after editing? Check switching collections, adding an existing file,
opening a direct link and removing a reference while keeping the file.
Try offline edits, reconnection and opening the collection on a second
device. Distinguish locally available drafts from membership recorded in
a separate collection resource. Identify which Workbench components can
support the mixed editor and record any integration gaps.

## Review Notebook against WP8 and Solid Design

[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-253.md).
Can a writer move from a Workbench app into Notebook and find the
commands they need without learning another set of conventions?

[Cycle 267 accepted](../../.spiral/evidence/ACC-20261217-8K23W-282.md).
The trial covered the inspector and calculation
controls introduced in cycle 246. Writers can open both panels when
space permits and return to the same inspection trail after resizing.
The next sections keep the original questions for wider usability tests.
Preserve the behaviour verified in the functional review, including
keyboard focus, navigation and the distinction between inspecting
code and granting permission to run it.

Use the [Windows Phone 8 Design Library][wp8] for the original guidance
on typography, spacing, motion, navigation and command placement.
Compare the [Solid Design Notebook example][design-notebook] and its
[component guide][design-components] with the components actually
shipped in Workbench. Check where Solid Design has adapted WP8 for
the web, especially text contrast in light and dark themes.

Compare Notebook with apps already using the
[Workbench design](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-design-rollout.md).
Start on a phone. Open a file, edit rich text and Markdown, compare
revisions and save. Align the toolbar, account corner, panels, controls
and feedback with shared components. Check focus, reflow, zoom, themes
and assistive technology, then repeat on desktop.

Try creating an inline calculation, reopening it from the sentence,
following a dependency and returning to the list and the same sentence.
Check how much room the side panel leaves for reading and writing code
and how expanded code blocks fit the page. Can a reader inspect linked
code without accidentally approving it? Check the main toolbar placement for
[repeated Undo and Redo](history.md#can-i-undo-several-changes-without-reopening-the-menu)
against the space and touch targets available on the phone command bar.

**[Consistent toolbar placement and behaviour](../../.spiral/sources/SRC-20261219-8K23W-374.md).**
The wrapping controls for hidden tables in Inspector → Values are provisional.
Before repeating this pattern, compare the same tasks in a visible table
and in Inspector. Change a column type, select rows and undo a deletion.
Where do users look for the command, and where does focus return?

Start with Workbench’s bottom list commands, pane actions and single set
of controls for an embedded editor. Compare Notebook’s floating and docked
tools with those conventions on a phone and desktop. Define when each
surface applies and how it handles selection, overflow and keyboard access.
Prefer existing shared components. Document any unmet need before adding
a custom control, and check whether other apps share it.

[Try a single contextual toolbar](../../.spiral/sources/SRC-20261221-8K23W-447.md)
for paragraphs and running text. Check that opening a group leaves the
main row still and that docking follows the writer between contexts.
Then explore how a notebook-defined view could contribute command groups
while the editor manages placement, focus and dismissal.

**[Try a Block subtoolbar](../../.spiral/sources/SRC-20261221-8K23W-449.md).**
The **Block** button in the text toolbar opens a dialog. Try opening a
second row like **Text** and **Align**. Check block type, heading level,
indentation, style and starting a block on a new page. Keep the selection
and main row in place, both floating and docked. If the dialog stays,
fix its styling to match the shared Workbench dialogs.

**[Review the Insert value chooser](../../.spiral/sources/SRC-20261219-8K23W-375.md).**
Try finding a named table among many values on a phone and by keyboard.
Can writers tell which choices insert inline and which split the passage?
Check whether a shared Workbench picker can cover typing and browsing.

**[Open Inspector in a separate window](../../.spiral/sources/SRC-20261219-8K23W-373.md).**
Keep the notebook visible while inspecting or editing its sources on a
second screen. Explore a shared local draft and undo history, live updates
in both windows and returning focus when the window closes. Keep the
in-page Inspector available on phones and when a window cannot open.

**History and Inspector on opposite sides.**
[Maintainer feedback](../../.spiral/sources/SRC-20261217-8K23W-268.md).
[Keep both panels open](../../.spiral/sources/SRC-20261217-8K23W-276.md)
when they fit beside the page. Narrow the window and try History and
Inspect over the notebook. Can the writer reopen a panel from a floating
control without losing their place? Check the separate
[overlapping command bars](../../.spiral/sources/SRC-20261217-8K23W-280.md) and
[long titles beside the account controls](../../.spiral/sources/SRC-20261217-8K23W-278.md).

**Align stacked code on narrow screens.**
[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-264.md).
Follow a function call with the inspector narrow enough to stack the
two code views. Align the gutters and the start of the code in the
read-only caller and the callee below it. Check both an editable local
function and a read-only function from a linked notebook. Repeat with
larger text and a warning in the gutter.

**Scrolling floating toolbar with collapsible subtoolbars.**
[Maintainer proposal, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-261.md).
Keep each toolbar row on one line. When its commands no longer fit,
let the row scroll horizontally. Reuse the inspector's
[mouse drag gesture](../../.spiral/sources/SRC-20261217-8K23W-277.md)
on overflowing rows. Verify that dragging preserves the selection and
releasing the mouse does not apply formatting. Give each subtoolbar a toggle button
in the row immediately above it. The button should show and announce
whether the subtoolbar is expanded.

Start with the [existing designs Auke identified](../../.spiral/sources/SRC-20261217-8K23W-262.md).
Review SimplyEdit’s [mouse and touch scrolling](https://gitlab.muze.nl/muze/simple-edit/-/blob/43d32ca75f74dd4b171022d2505bb94bc9c50bbe/simply/plugin.toolbar-scroll.html)
and [Text, Style, Align and Insert toggles](https://gitlab.muze.nl/muze/simple-edit/-/blob/43d32ca75f74dd4b171022d2505bb94bc9c50bbe/simply/toolbar.simply-text.html).
Trace the [earlier SimplyFlow toolbar](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/packages/edit/src/toolbars.mjs)
through to its [selection and keyboard behaviour](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/docs/reference/edit.md#toolbar-behavior)
and [expandable Link subtoolbar](https://github.com/muze-labs/simplyflow/blob/252dfa08c4fca34006f063c96bcff99b1e57e882/packages/simplyedit/src/toolbar.mjs).
Check which behaviours Notebook can reuse through the editor API and
which still need work for narrow screens.

On a narrow screen, select text, scroll to a toggle, expand its
subtoolbar and apply formatting. Check that the selection survives,
keyboard focus scrolls into view and collapsed commands leave the tab
order. Repeat with touch and at increased text size.

**Floating toolbar after resizing.**
[Reported 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-260.md).
With the notebook and inspector side by side, select text in the
notebook. Narrow the window until only the inspector is visible.
The floating formatting toolbar stays over the inspector. Hide it
when the page disappears and keep its commands out of the tab order.
Widen the window again and check that the toolbar only appears for
a visible selection.

Capture the same tasks side by side at phone and desktop widths. Record
which shared patterns to reuse, where Notebook needs different behaviour
and why, and which gaps belong in Solid Design or Workbench.

Review the JavaScript, templates, CSS and host integration against the
then-current [engineering rules](https://github.com/muze-labs/solid-workbench/blob/main/AGENTS.md),
[moldable app requirements](https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md)
and [styling guide](https://github.com/muze-labs/solid-workbench/blob/main/design/Browser-Styling-Guide-for-AI.md).
Trace SimplyFlow rendering, editable features, component boundaries,
CSS layers and theme variables. Record gaps, fixes and any changes
needed in Workbench itself. Verify offline recovery and download cost
alongside the visual and keyboard review.

## Workbench follow-ups after cycle 160

[Maintainer proposals, 16 December](../../.spiral/sources/SRC-20261216-8K23W-186.md)
and [local notebooks](../../.spiral/sources/SRC-20261216-8K23W-187.md).
These are candidates for a later cycle. Try them first on a phone.

1. **Local notebooks.** Add a default category in the overview and
   remove the Local copies button and dialog. Include unsynced drafts,
   borrowed notebooks and copies available offline to this account.
   Keep two working copies at the same address distinguishable. Make
   opening, linking and citing possible after the move. Check that
   switching accounts hides the previous account's drafts and that
   browsing this category adds nothing to a shared collection.
2. **Full and short History.** Offer one map with a clear choice between
   every edit and just revisions and branch heads. Keep the separate
   Kept revisions section out. The trial already combines the lists.
   Its Only show revisions filter also shows the opening and current
   step. Try switching views while partway down a branch. Can the writer
   still locate the current step, follow forks and reach revisions saved
   on another device? Keep filtering independent of compaction.
3. **Recognisable revisions.** Extend the Keep dialog, which already
   accepts a description, to show the author alongside it. Make revisions
   easy to pick out in full History, even without a description or colour.
   Check whose name appears when someone keeps a borrowed revision.
4. **Save as or Fork.** Remove Save to Pod from the normal editing
   workflow. Connected notebooks with a destination already sync
   automatically. Keep an explicit way to choose the first destination
   for a local notebook. Try Save as for an independent copy and clarify
   whether Fork would create a new identity with ancestry like Borrow.
   Verify which file receives the next edit and which collection links
   survive cancellation, an occupied name or a change of folder.
5. **Unexpected Pod conflicts.** The maintainer has seen “The Pod copy
   changed” in multiple apps. Follow the
   investigation in the [Workbench roadmap](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md).
   Include a notebook edited from one tab with no known second writer.
   Preserve the draft and the conflicting copy throughout the trial.
6. **[Collection names and switching](../../.spiral/sources/SRC-20261216-8K23W-188.md).**
   Revisit Options alongside Documents, Presenter and Launcher's
   workspace switcher. Start in **Notebooks**. Create a collection
   named **Field notes** and switch to it. The app should say
   **Field notes**. Opening **Bird count** should show that title.
   Returning should restore **Field notes**. Switch back to
   **Notebooks** without changing the default. Check rename, Back,
   reload and offline return. In the trial the overview already
   [reads the collection title](../../src/library.mjs), but the host
   [starts additional collections as Notebooks](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/apps/notebook/src/collections.mjs#L83).
   Make naming and switching easy to find. Remove the duplicate
   Documents in this view list from Options while keeping each
   notebook's actions reachable from the overview.
7. **[Dock the floating toolbar at the bottom](../../.spiral/sources/SRC-20261216-8K23W-201.md).**
   Dock currently puts the rich text tools at the top. Try docking them
   alongside the bottom toolbar. Select text near the bottom of a phone
   screen with the keyboard open. Check that the selection stays visible,
   the tools remain reachable and Float restores the previous behavior.
8. **[Move a notebook to Trash](../../.spiral/sources/SRC-20261219-8K23W-360.md).**
   Offer full notebook deletion from the overview. Distinguish unchecking
   a category, removing a collection link and moving the actual Pod file
   to Trash. Show the title and storage location, including the impact
   on other collections and linked notebooks. Use Solid Workbench Files’
   existing trash and restore workflow. Leave permanent erasure to Files.
   Test offline queuing, reconnection, permission failure, unsynced edits
   and restoration when the original path is occupied. Prevent a local
   copy from silently recreating a trashed resource. Decide separately
   how to discard a draft that has never been saved to a Pod.

## Browsing all articles

In the [knowledge centre trial](../../README.md#try-the-muze-knowledge-centre),
the [maintainer](../../.spiral/sources/SRC-20261215-8K23W-128.md) found
the worklist, search and favourites useful. Leave the extended
**All articles** view for a later cycle.

Try finding an article when you remember roughly when it changed, or
what it was about, but none of the words in its title. Explore browsing
by date and by tag. Which dates help readers find their way back?
Can they still find articles that nobody has tagged?

## Adding a quality check in a notebook

The [first version](../../README.md#try-the-muze-knowledge-centre) lets
a team choose from built-in checks. The [maintainer proposed](../../.spiral/sources/SRC-20261215-8K23W-129.md)
extending the defaults through a linked notebook.

For example, a project might ask “Has a second person tried the
example?” Start by writing down what counts as evidence. Can the team
add this criterion to its own reviews while keeping Muze’s defaults?

Later, try writing the code for the check and the block that shows
its result in the notebook itself. Can a colleague inspect the rule,
change the view and try it on an article without changing the editor?
What remains readable if the code never runs? This gives us a practical
case for [authoring a new view](systems.md#editing-an-unforeseen-view).

## Can a project teach Muze something?

Use invented guidance first. A team has written “Check that the document
opens after saving.” One project discovers that an open browser tab can
hide a failed save. Another has a review tomorrow.

1. **Take it along.** Start a project notebook from the reviewed
   guidance. Add “Close the tab and reopen the saved file offline.”
   Leave a project-specific example in a separate private notebook.
   Move the file between repositories and reopen it without the centre.
2. **Offer one improvement.** Compare against the starting revision.
   Let the team review and merge the useful change, keeping the local
   example private. Check the actual disclosure, including old steps.
   Can both teams explain who found the problem and why the rule changed?
3. **Meet the next reader.** When the second project next uses the
   guidance, show what changed since its last review. Let the reader
   try it, adopt it, defer it or explain a deliberate difference.
   Reopen the document. Does the same decision demand attention again?
4. **Test the cost.** Compare with today's repository instructions.
   Record time spent finding the reason, duplicate writing, missed
   corrections and interruptions. Try an occasional review for neglected
   documents. Keep it only if the useful corrections justify the effort.

Try the [curriculum review](collaboration.md#why-did-the-same-lesson-get-a-different-review)
with another team. Can they adapt the method and keep working independently?
Use fictional material until a team chooses what to share. Return to this
example when studying [commercialisation](publishing.md#commercialisation).

## Where we begin

Make the ambition in *Emergence*, especially *Where We Begin*, practical.
Can someone join another person **at the point where they got stuck**?
Try an invitation that brings along a particular comparison and the open
question. Let the recipient change either attempt, keep both visible
and show a third possibility. Try it with an invited AI while the human
edits directly. Can either participant leave and return to what the other
meant? Can they disagree without one version displacing the other?

Follow a trail across notebooks as in [Bush's essay](https://www.w3.org/History/1945/vbush/vbush7.shtml).
Try changing the tools in the course of using them, as in
[Engelbart's demonstration](https://www.dougengelbart.org/mousesite/1968Demo.html).
Later, try [recognising a third use](systems.md#discover-a-third-use) for solutions
from different projects, with access only to work people offer.

Keep experiments easy to leave behind. At each step ask what someone
can now do independently, what the experiment cost to review and what
it taught us to change about the next step or the destination.

[wp8]: https://learn.microsoft.com/en-us/previous-versions/windows/apps/hh202915(v=vs.105)
[design-notebook]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.html
[design-components]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/index.html
