# The €540 weekend

[Open the native file](the-540-weekend.ttl) in the Cobalt Notebook
Workbench trial. It contains synthetic figures and eleven kept revisions.
The attribution uses a fictional organiser. No access to other notebooks
is required.

Read the offer to the youth club. Why did raising
the ticket price by one euro cover all twelve guests? Open **History**
to compare the estimate in revision 3 with the mistake in revision 4
and the correction in revision 5. The later blank-count mistake and
its repair are revisions 6 and 7.

In the last revision, the local calculations start automatically.
The first run needs the interpreter to be available. Use **Inspect → Stop**
to pause and **Run** to restart. The stop choice survives a reload.
Change Saturday's **free** count to 13. Look for 47 paid admissions,
€235 on Saturday and €535 overall. Clear the count. The missing-count
message should replace the amount. Try zero, then Undo. The historical
paragraphs stay fixed throughout.

Try **−1** or **61** for Saturday. Follow the underlined warning
to **Uses → sales** in Inspector. Row 1 is Saturday. Correct **free**
to 12, then lower **visits** to 11. The upper limit follows visits.
The **checks** calculation keeps invalid counts out of receipts while
leaving them editable. The link opens the whole source table.

## Edit The DS and make a proposal

[Prepare the Workbench trial](#run-locally). On that server open
[Style guide](http://127.0.0.1:4174/styleguide.html),
[The DS](http://127.0.0.1:4174/studio.html) and
[Muze · Project proposal](http://127.0.0.1:4174/muze.html) in the same
browser profile. The links create local copies once. Bookmark the resulting
Notebook addresses for offline use.

### Change the Component Inspector

In Style Guide, inspect the cover and open **Documentation**. Write a few
lines. Plain text fields grow with the text. Empty fields start folded,
and saved notes open when you return to the component.
Close the Inspector. Open **Inspect → Values → Component** and change
**Documentation** to **Purpose** in the Name column. Inspect the cover again. Your text follows the row. Open the table
tools and choose **+ Row**. Enter **Notes** under Name and **Text** under
Type. Inspect the cover and the palette. Each has its own Notes.

HTML, CSS and JSON each expose one existing source. A field, list or map
binding in HTML reveals Data. Enter JSON or choose **Create sample data**
in the Data heading.
Removing the last binding hides Data and preserves the JSON.
Removing a row hides the editor and keeps its value. Undo restores the original row. Adding a new Text row with the
same name creates a separate field. The guide and direct copies have
editable tables. The DS and Muze use the installed version.

### Choose a type or introduce one

Open **Inspect → Values → Component** and type in the **Type** column. The toolbar shows the linked column,
**Types.Name**. Enter **te**, then use the down arrow and Enter to choose
**Text** or tap the suggestion. Escape dismisses suggestions and keeps
your spelling. Alt+Down shows the whole list. An empty cell also offers
the list when tapped.

Try **Instructions**. Choose **Add “Instructions” to Types** to create a
row and move to its Editor cell in **Values → Types**. Use **Text** there. The **Editors** list
offers the installed Component editors. It cannot install new ones.
A name must be unique in Types for the Component Inspector to resolve it.

Try this in two ordinary tables. Select a text cell and open **Table
tools → Type → Choices**. Pick a text column from another table
in this notebook, including a table kept only in Values. The link follows the column when its heading changes.
The toolbar now shows the source in place of Type. Select it to change
the link. **Text** returns to unrestricted text. The Inspector offers
the source alongside the other column types.

Cell values are still text. A renamed source value leaves the old spelling
in place. A missing source leaves cells editable. This trial has no
automatic rename or cross-notebook lookup.

### Edit the page designs

In Muze open **Inspect → Sources → A4 · Page CSS · Current**. Edit
`margin: 20mm` in the `@page` rule and watch the proposal reflow.
Letter has its own source. Editing it leaves A4 selected. Switch between
them in **More → Document settings → Template format**. The Sources
pivot edits the existing page rules and accepts the same supported CSS
as Document settings. Invalid text remains a temporary draft until
corrected. Reload restores the last valid CSS.

In the invoice, inherited CSS is read-only. Follow **Notebooks → Muze**
to edit the template. An existing invoice keeps its pinned design.

### Try the Component boundary

In Muze open **History → Create invoice** on the kept revision. The new
tab has a local copy of the signature and editable invoice paragraphs.
Change the signature colour in Muze, keep another revision and create
another invoice. Compare both tabs. **Use as template** still creates
the proposal. [Invoice](http://127.0.0.1:4174/invoice.html) opens the
initial result on its own without installing the guides. Amounts are
sample text and do not recalculate.

In the invoice choose **Inspect → Notebooks** to open Muze. The link
opens your local copy when available. The standalone example can also
open the matching demo explicitly. Opening the invoice itself never
downloads the guides. In Muze this pivot shows both Style Guide and
The DS. Select **Component** to return to the specimen.

In Style Guide open **Inspect → Sources → rename-label**. Change
`Rename` to `Rename HTML`, close the Inspector and keep a revision.
In Muze choose **More → Document settings → Update Inspector label**.
Inspect the signature. The DS can make its own choice.

Open a JavaScript or HTML file under **Sources** to use the shared
code editor. Tab indents, Shift+Tab outdents, Escape then Tab leaves
the field. The Style Guide title links each file with `cn:sourceFile`.
Each entry has a `cn:filename` and `cn:sourceText`. This trial exposes
editing the contents only. CSS specimen filenames still come from a
leading comment such as `/* layers.css */`.

The six source files in **Sources** are editable even if the Component
editor fails. Only the label can be adopted while running. The Workbench
build extracts the module and templates from the pinned Style Guide after
checking every byte against the [review files](styleguide/). A change to
the code needs review, matching files, a new pinned revision and a build.
Using the guide as a template leaves those files behind.

### Start an independent design system

Open [Style guide](styleguide.ttl) on its own and choose **History →
Use as template**. Only this template is installed on first open. Its
cover and palette are ordinary Cobalt Component blocks. The cover
defines all the `--guide-` defaults in `guide.css`. It uses no The DS tokens.

For example, add a Component and give it the following CSS.

```css
/* orchard.css */
:root { --orchard-plum: #732153; }
.orchard-button { color: white; background: var(--orchard-plum); }
```

Try `<button class="orchard-button">Pick fruit</button>` in HTML.
Inspect the palette. Put `:root { --guide-primary: var(--orchard-plum); }`
in its CSS. The cover and swatch now use plum. The palette stays
guide-only, so downloading the shared CSS gives you just the Orchard rules.
The DS has its own mapping in the **Guide theme** specimen at the end of
the notebook. Its 24 original files stay independent of the guide.

### Change the presentation

The [Style guide](styleguide.ttl) template offers Continuous and A4.
Inspect its cover and change a colour in `guide.css`. Keep a revision.
In [The DS](studio.ttl) choose **More → Document settings → Update
template**. The cover changes while The DS keeps its own title, Data,
examples and shared stylesheet. The trial follows the HTML and CSS of
matching guide-only blocks. It leaves local additions and deletions alone.
If both sources edited the same field differently, the update stops.

**Template format** chooses the current layout. **Offer this format to
new notebooks** controls each format independently. Keep a revision
and choose **History → Use as template** to try the result. If the
current format is excluded, the new notebook uses the first offered
format. In The DS neither format is offered. A new notebook gets a
link to the kept styles and an empty paragraph. Inspect the empty
component to insert a named example. The [Muze proposal](muze.ttl)
already uses that link and offers its own A4 and Letter layouts.

To keep a component’s rules and markup in the guide, select it and
choose **More → Use only in this guide**. Its CSS still applies to
specimens here. Shared CSS and the list of insertable examples omit it.
**Include in shared styles** makes it available again. Individual CSS
files remain downloadable in both cases.

1. Find **Buttons** in The DS. Select the group and choose **Inspect**,
   or focus it and press **Enter**. Change `--ds-button-radius: 2px` to
   `16px`. Check the Invite button in Navigation. Follow **Uses** under
   CSS to inspect the shared colour. Press **Escape** to return.
2. Use **+ → Heading**, **Text** and **Component** to add to the guide.
   **Name template** on HTML offers an example for copying. Clearing the
   name stops offering it. Close the Inspector. **More → Download all CSS**
   saves the shared stylesheet, including linked styles and local
   overrides, with guide-only rules omitted. It is unavailable during a CSS error. Naming controls
   the copy list only. CSS is in notebook order.
3. In **History**, keep a revision. Open Muze and inspect the red
   signature. Its first CSS line points to the guide. Try **Use latest
   kept styles** before editing the proposal. Muze overrides the radius
   with 6px. Remove that one declaration to see the guide's value.
   **Insert copy · Project actions** copies just the markup into Muze.
4. Keep any edits. Choose **History → Use as template** on the current
   Muze revision. In the new tab replace the cinema proposal with your
   own prose. The new notebook carries A4 and Letter designs, a page
   template reference to Muze and a separate pinned CSS link to The DS.
   The page template update and the linked stylesheet update are separate.
   Local copies of the sources are needed to follow those links.

To work with a single file, select the Buttons specimen and choose
**More → Download buttons.css** after closing the Inspector. The first
CSS comment, such as `/* buttons.css */`, names the file. Edit it directly
to change the name. The download omits that one comment. A name on HTML
only offers the example for copying. **Show context** follows the named
sources even when their HTML has no name. The 24 original CSS files
correspond to The DS `src/` at a6c68ea. Guide illustrations live in
`guide.css`. Compare upstream files manually before replacing local CSS.

The cover is itself a component. Inspect it to change the artwork or title.
In Colour, each swatch pairs a name with its live CSS property. To reserve
extra height for a large specimen, set `data-cobalt-height="16rem"`
on its outer HTML element. The notebook reads whole rem values up to 40.

The guide uses the standalone study’s 0.2.9 CSS and adds a Cobalt accounts
table. Alegreya Sans and Quicksand load locally on first use and travel
with the downloaded CSS. The guide’s paragraph styles and component CSS
have separate scopes. Changing a font in the Fonts specimen changes the
examples. The template supplies the surrounding prose and heading styles.
Specimens are inert, including
the disabled text input. The gallery demonstrates appearance. It does
not execute a dialog, menu or application. No nested imports, automatic
theme merging or selection of a CSS subset.

## Author the Buttons article in Cobalt

[Prepare the local trial](#run-locally). Open [Buttons](http://127.0.0.1:4174/buttons.html)
and [Film club](http://127.0.0.1:4174/film-club.html) on the same origin
and account. Each launch selects a local copy. The files are
[buttons.ttl](buttons.ttl) and [film-club.ttl](film-club.ttl).

1. In **Read**, select a group of buttons to inspect its HTML and CSS.
   Close the Inspector and switch to **Edit**. Change the article heading
   or introduction directly.
2. Focus the same group and press **Enter** to edit in the Inspector.
   **Tab** indents and **Shift+Tab** outdents. Use **Ctrl+End** then
   **Down** to go from HTML to CSS, or **Ctrl+Home** then **Up** to
   return. On Mac use **Command+Down** and **Command+Up** for the
   document edges. **Escape** keeps changes and returns to the rendering.
   Press **Enter** again to resume. **Ctrl+Enter** switches focus. You can also
   click, tap or press **Ctrl+Space** and choose **Inspect**.
   Change “Reserve seats” to “Choose seats” and try
   `--ds-button-radius: 24px;`. The article updates as you type. On a
   phone the Inspector includes a preview. An incomplete edit leaves the
   last valid preview in place. The editors grow from two lines until
   they reach their scroll limit. Choose **Full** beside any source to
   fill the Inspector with that editor. Choose **Minimize** to return.
3. Choose **Expand component** to keep the preview with the editors.
   In HTML, follow **.ds-button** under **Uses**. CSS **Used by** points
   back to the HTML. CSS **Uses** lists variables from other blocks and
   missing variables. Variables defined in the same block stay off that list.
4. Close the Inspector. Leave the group unnamed. Select the single
   Continue button and choose **Rename** to see its name, **Primary button**.
   Keep the name so Film club can copy it. Use **History → Keep revision**.
5. Open or reload Film club. Select its buttons and choose **Inspect**
   then **Use latest kept styles**. Return to the Inspector and choose
   **Insert copy · Primary button**. The unnamed group is absent. Edit
   the new local example independently.
6. Use **+ → Component** to open a new example in the Inspector.
   Give it a heading with ordinary notebook prose. Choose **Name template**
   beside HTML to make that markup reusable. The name appears in the HTML
   heading, including in Full. Use **Rename** and clear the name to stop
   offering it. The floating toolbar also lets you name a component.

Try four more authoring paths in Edit.

- Press **Ctrl+Space** on a component and choose **Dock**. Focus the
  introduction, then the component. The same toolbar changes with your
  selection. Choose **Float** to return it to the selection.
- Inspect **Primary button**. Open **Uses** and follow `.ds-button-primary`.
  The Inspector keeps both editors open and selects the rule. **Here**
  stays in the same component. **Uses** and **Used by** start folded with counts.
  Try **Show context** first to see the whole trail. New editors appear
  as headings. Open one to read its source. The button disappears when
  the trail is complete. Select an HTML or CSS heading to fold its source.
  In the button group, select **.ds-button-default Missing** and type
  `background: lavender;` inside the new rule. Watch **See dates** change.
- Add a component and enter `<p class="notice">Doors open at six</p>`
  in HTML. Open **CSS** below HTML. Enter `/* notice.css */` on the first line of
  CSS and `.notice { padding: 1rem; }` on the next. Inspect the preview.
  For HTML with a `data-simply-field`, choose **Create sample data**
  to generate editable JSON from the field names.
- In a new component, write `<button data-simply-command="x">Book</button>`.
  Under **Uses**, select **x Missing** to define a command. **Used by**
  takes you back. The example stays inert, including in Read.

Open **Preferences → Applications → Cobalt Notebook** to try Cobalt,
Ocean, Classic or Monochrome syntax colours. Choose wrapping or horizontal
scrolling for long lines. The wrap icon in the Inspector updates the same preference. Both choices apply across tabs in this
browser on the same origin. Other readers keep their own settings.

CSS applies to specimens in notebook order. Film club uses a first-line
import to select one kept revision of a guide on the local shelf.
This trial supports one guide and no nested imports.

The previews are isolated button specimens. They accept simple button
markup and local CSS. They do not execute actions, make bookings or
load scripts. A template is copied once. The CSS link is retained.
An example is still visible to people reading the guide. Naming it
makes it reusable without changing who can read it. Reopen the Notebook address
after first use for offline work. Keep unfinished changes on the device
and correct errors before keeping a revision.

## The DS and the ticket report

### Open two editable notebooks

[Run the Workbench trial](#run-locally) and open
[The DS beside The €540 weekend](http://127.0.0.1:4174/linked.html).
The first visit creates two local copies. Bookmark the resulting
Notebook address for offline use after the view has loaded.

1. Choose Pine, pick Georgia and slide **Button radius** to the right.
   Look at the second ticket, title and invite button as you go.
2. Open **Button CSS** under Buttons, or choose **Edit CSS** for the
   full stylesheet. Try changing `--ds-button-radius: 2px;` to `16px`.
   Append `.cn-ticket, .cn-specimen { border: 4px solid tomato; }`.
   Remove a closing brace and check the last valid preview remains.
   Fix the rule and leave the changes in preview. Keep the file
   heading comments so Cobalt can identify each source block.
   **Pause CSS** in the header temporarily restores built-in styling.
3. Switch to **The €540 weekend** to see the saved edition alone.
   Return to **Side by side** and choose **Apply to weekend**.
   Cobalt keeps a guide revision and updates the weekend’s link.
   **Undo** restores the previous link. The newer guide stays available.
4. Choose **Edit guide** or **Edit weekend**. Try changing the title.
   Choose **Read** in the account corner to see it in the pair.
   Keep weekend edits before applying a style. Invitations in the
   presentation are private experiments. Edit the sales table in the
   notebook to change its starting figures.

[The DS source](guide-cobalt.ttl) and [the weekend source](weekend-cobalt.ttl)
use Cobalt blocks. This installed view understands this pair and two
nights of 60 seats. Use local CSS in a current Chrome browser. Imports,
external resources and CSS escapes are excluded in this trial. On a phone the guide scrolls
above the report. Each pane scrolls independently.

### Open the standalone study

Run `npm run build` and open `dist/views.html` directly. The complete
demonstration travels in this one file. For a local web address run
`npm run dev` and [open the guide](http://127.0.0.1:4186/views.html).

1. Open **The €540 weekend**. Compare the solid paid places and outlined
   free places. How can both Saturday tickets bring in €240?
2. **Invite one more guest**. Look for €235 on the ticket, €535 in
   the sentence and matching numbers in the table. Reset the trial.
3. Open **How the views work**. Inspect the actual templates. Follow
   **Compare table headings** and rename *Paying visitors*. The report
   keeps *Tickets*.
4. In **The DS → Buttons**, move the radius to 24 px. Open the report
   before applying. Return via the button style link, choose **Apply to
   weekend** and look at the invite button again. Undo the application
   or restore the original 2 px. The trial remembers choices on this device.
5. Under **Source** download the CSS or the guide. The report's disclosure
   offers its own source and the pinned guide. Keep [the sales notebook](the-540-weekend.ttl)
   alongside the pair. The private count and sample heading stay local.

[The DS](the-ds.ttl) and the [ticket report](weekend-tickets.ttl) are
native Cobalt sources. The standalone reader supplies the interactive
templates, fonts and controls. Opening the Turtle alone in another
reader does not install these capabilities.

## Run locally

Prepare the [Workbench trial](../README.md#try-a-cobalt-notebook-in-solid-workbench).
Set `TRIAL` to the directory printed by the preparation script. Run
these commands from the Notebook repository to serve all examples
on the same origin. If a trial is already running on port 4174, stop
that server before starting another one.

```sh
cp demos/*.ttl demos/*.html "$TRIAL/www/"
cp demos/the-540-weekend.ttl "$TRIAL/www/weekend.ttl"
echo '<#me> <http://www.w3.org/ns/pim/space#storage> <./> .' >"$TRIAL/www/demo-reader.ttl"
(cd "$TRIAL" && PORT=4174 node scripts/serve.mjs)
```

[Notebook](http://127.0.0.1:4174/notebook/) ·
[Calculated columns](http://127.0.0.1:4174/columns.html) ·
[Column functions](http://127.0.0.1:4174/computed.html) ·
[Rehearsal plan](http://127.0.0.1:4174/rehearsal.html) ·
[The missing branch](http://127.0.0.1:4174/decision.html) ·
[Workshop quotation](http://127.0.0.1:4174/quotation.html) ·
[Harbour voices](http://127.0.0.1:4174/reflection.html) ·
[Field guide](http://127.0.0.1:4174/placement.html)

For the [original weekend report](http://127.0.0.1:4174/notebook/#resource=http%3A%2F%2F127.0.0.1%3A4174%2Fweekend.ttl),
select the local public WebID `http://127.0.0.1:4174/demo-reader.ttl#me`
in Account first. The shortcuts select that reader if no account
is selected. Use a fresh browser profile to try the examples without
earlier edits. Local drafts stay with their original profile and port.
The static server cannot save changes to a Pod.

## Try a standalone HTML file

Use a fresh prepared trial from this checkout. Only the build needs the
trial directory. Supply the Workbench link for your environment. Without
the second argument the link goes to the Workbench project on GitHub.

```sh
node scripts/standalone.mjs "$TRIAL" http://127.0.0.1:4174/notebook/
node test/standalone-browser.mjs
node test/author-explanation-browser.mjs
```

Open `dist/north-quay.html` or `dist/quotation.html` from disk in a browser.
Disconnect first if you like. Open the North Quay estimate and try a 15%
increase. Choose **Edit** in the top right corner, then **More → Document
settings → Edit template designs**. In History, keep a named revision.

Choose **Keep a copy** in the corner. By default the download starts a
new notebook with just the current content. Select **Include kept revisions**
to carry the notebook identity, earlier revisions and their author details.
Check your download before closing. Reloading starts from the original
file. Undo, redo and console sessions live only in this tab.

**About this notebook** also exports the current content as Turtle.
The Workbench link opens separately and carries no data. These two examples
have their own inputs, functions and styles. The trial does not package
external notebooks or connect to a Pod. As with other executable HTML,
only open files from sources you trust.

## Add an explanation

Open the workshop quotation. Choose **Edit** in the corner, click the
fee and choose **Add explanation** on its floating toolbar. Start typing in
the empty paragraph. Rename the Explanation heading, then hide the
section and click the fee again. Choose **Show** to reopen it, or
**Remove explanation** to disconnect it and keep the writing visible.
Undo immediately after creation removes the link and new section together.
In Read, clicking a linked fee opens the explanation directly.

For a shortcut, select text in the fee paragraph and use **Add explanation**
on the floating toolbar. The paragraph’s **+** menu offers the same action.
Use a paragraph with a single inline result. When a heading follows it,
the new section goes between the two. Otherwise it goes at the end so
that hiding it leaves intervening text visible.

In North Quay choose **Edit**, click the estimated cost and choose
**Link explanation**. Select **What if the price rises?** to change
which section opens. **Back** returns to the toolbar without changes.

Alternatively choose **Inspect figure**. Under **Used by** choose
**Link to existing section** and try **What if the price rises?** instead.
**Unlink explanation** leaves both sections in place. In Block settings
on a connected heading, see which figure opens it. Changing that heading
to a paragraph leaves a **Repair explanation** action beside the figure.

## Try the reader

Open the slanted corner at the top right for **Edit**, **Undo** and
**Redo**. After editing, open the same corner and choose **Read**.

- [Workshop quotation](http://127.0.0.1:4174/read-quotation.html).
  Change the hourly rate from 95 to 80. The fee goes from €1,140 to €960.
  Try Undo and Redo. Reload to discard the experiment, or choose **Edit**
  to bring the final values into local history as one undoable step.
- [North Quay](http://127.0.0.1:4174/read-north-quay.html).
  Open the €2,400,000 estimate and change the construction increase to 15.
  Check the estimate and the budget in the footer. This standalone copy
  includes the footer function and needs no separate template.

Both shortcuts use the usual Notebook resource link with `&view=read`
in the fragment. To add another input, open Block settings on a paragraph
with a named number, enable **Let readers try named numbers in this paragraph**
and apply. Use **More → Read** to try it. This server is read-only.
The browser keeps local edits when you return to the same copy.

## North Quay with a pinned template

1. Open the [proposal template](http://127.0.0.1:4174/quay-template.html)
   first. Wait for the workshop footer to show €360 below the limit.
   This puts the [template](quay-template.ttl) in the local library.
2. Open [North Quay](http://127.0.0.1:4174/north-quay.html) in the same
   browser profile. The [proposal](north-quay.ttl) uses revision 1 of
   the design. Its €2,400,000 estimate leaves €100,000 available.
3. In **Inspect → Console** run `$.estimate(15, "both")`. Raising hall
   costs by 15% and reserving 10% on both costs gives 2739000. Try
   `"hall"` or `"none"`. Check that the offer stays unchanged.
4. Close Inspector and tap **€2,400,000** or **Can we afford it?**.
   Replace the 0 in the 0% sentence with 15. The draft now shows €2,697,000, €197,000 over budget. The reserve
   still applies to the hall alone.
5. Choose **More → Document settings → Update template**. Close
   settings. The title, figure alignment and footer change together.
   Check the amount. Use **More → Undo** to restore the earlier design.

Both documents are fictional. The template supplies a function called
`status` that reads `total` and `limit` from the open proposal. Without
the pinned template the stored layout still works but the footer can
show `[status]`. Open the template and reload the proposal.

### Let a figure reveal an explanation

Try the same interaction on the workshop fee in the template. **Inspect
figure** opens the calculation separately. Opening or closing a section
is local to this reading. Editing it changes the document. Reload closes
the section. Print includes the explanation even when closed.

In the template choose **More → Document settings → Edit template designs
→ Page setup → Explanation style**. Try **None** and **total**. A template
can choose one custom paragraph style. Apply that style to a paragraph
containing one result. Place a named heading directly below it. The
explanation ends at the next heading of equal or higher rank. A nested
figure keeps its normal Inspector action. For an existing linked proposal,
keep a template revision and update the proposal to adopt the change.

Compare the [standalone study](../design/harbour/index.html) for the
photograph and private scenario form. Run the native browser check with
`node test/explanations-browser.mjs http://127.0.0.1:4174/` after setup.

## Harbour voices field guide

[Open the guide](http://127.0.0.1:4174/placement.html) or use the
[native notebook](placement.ttl). This is a separate example from the
[quotation](#harbour-voices). The first revision uses continuous view.
The second adds a paper design and keeps the same listening stops.

1. Find **Table 1** and **Table 2**. Change one stop in either table.
   The other shows the edit. The numbers follow the two positions.
   In **Inspect → Functions → tableLabel**, see how a jaqt query finds
   the current block in the list of table placements. Choose **Table 2 ·
   stops** under **Used by** to go to that occurrence, even with
   calculations stopped.
2. On page two, the header reads *Field notes* and the footer says
   *Harbour Trust · Delivery · 2 of 2*. Rename *Delivery* to *Shipping*.
   Only the footer changes. Undo the edit.
3. In **History**, choose **Use as template** on the second revision.
   In the new guide, open the underlined customer name and change it.
   The template function uses this guide’s customer and section names.
4. Choose **More → Document settings → Open template**. In the template
   tab choose **Inspect → Functions → footer**. Replace `" of "` with
   `" / "` and check the preview below the function. Keep a revision.
5. The guide still uses the original footer. Choose **Update template**
   in its Document settings. Check the new separator, the customer you
   chose and both table numbers. Try Undo and Redo, then print to PDF.

### Use a function for each occurrence

Create a function in the template. The argument name is yours to choose.

```js
function(here) {
  return [$.customer, here.sectionTitle, here.pageNr + " of " + here.pageCount]
    .filter(Boolean).join(" · ")
}
```

In a header or footer choose **Values → Insert value** and the function.
While editing, `{=footer}` calls the function named `footer`. You can
also insert **Current section**, **Page number** and **Page count**
without running JavaScript. The header uses the first body block on
the page. The footer uses the last. A heading starts a section at any
level. Before the first heading the title is empty.

For tables, select a function under **Document settings → Page setup →
Table label function**. In a saved design choose **Edit template designs**
first. The function gets `blockId`, `definitionId`, `sectionId` and `role`
for each authored table. The built-in table view puts its result below
the table, before any caption you write. The template controls the label
text. An [editable table view](../design/roadmap/systems.md#can-a-notebook-define-the-table-view-used-by-notebook-itself)
remains a research question.
Page coordinates are available only in the margins. These functions
return short text and cannot propose edits.

The linked guide needs a unique local copy of its pinned template.
Placement calls need no extra approval. The template supplies the
functions and the open guide supplies the data. A local copy of a
function in the guide can still serve ordinary calculations. Edit the
template to change the running labels. If you rename a function, select
the new name in the design too. When code is stopped or missing, labels
show the function name in brackets. Use the app’s print command for a
warning before printing with missing labels.

## Harbour voices

[Open the quotation](http://127.0.0.1:4174/reflection.html) or use the
[native file](reflection.ttl). The tour and its author are fictional.
The contents, rate report and function catalogue appear automatically.
First use needs the interpreter and syntax tools. **Inspect → Stop**
clears the reports. Reload to check that the choice sticks, then use
**Run** and review the hidden rules to resume.

### Compare two reports privately

Open **Inspect → Computed → rateReport → Try this**. Check the prompt,
then choose **Run** to evaluate `$.reportFor("rate")`. Choose **Recall**,
change `rate` to `hours` and press Enter. The rate report has four rows.
Only **quote** reads **hours** directly. Where does that figure appear?

Try `$.missing`, then recover with `$.fee(2)`. Hide the console with
Escape and reopen it with **Console**. The answers are still there.
Choose **Clear**. The notebook report still uses **rate**.
Use [Borrow](../README.md#keep-a-revision) for a separate copy you can
keep working on.

### Make a control from a call

Run `$.reportFor("rate")` in the console. Choose **Make control…** under
the result. Ask “Which assumption would you like to investigate?” and
enter these two choices.

```text
Hourly rate = rate
Hours = hours
```

Set the button label to **Show report**. Leave the default at 1 for
Hourly rate or choose 2 for Hours. Choose where to place the control
and save. In Read, pick an assumption and press **Show report**. Change
the selection to clear the answer. Reload to return to the saved default.

In Edit, **Try in console** opens the selected call for further changes.
The call uses the current function in Inspector. A console edit stays
private until you explicitly make another control. Use **Edit control…**
to change the existing choices or move the control. This trial supports
direct local calls with one text or number argument, such as `$.fee(2)`.

### Follow the original offer

Rename **Estimate**. Its new title appears in the contents and the
report under **Check the offer**. Read the report from left to right.
The function **fee** reads **rate**. Both **quote** and **audio**
call **fee**. The two passages show the same **quote**. With no
interviews, select that €380 figure and follow **Uses**. The code
mentions **audio**, but this run skipped it. Replace the zero
with 1. Both figures become €570 and the trace now includes **audio**.
Under **Functions**, find **functionsIn** in its own catalogue.

Place the caret in **Interviews** and press **Alt+Shift+Right**.
Its level changes from 2 to 3. Check the extra indent in the contents
and press **Alt+Shift+Left** to move it back. The calculation adds
four spaces per level below the first. The headings themselves keep
their original text.

Compare the three revisions in **History**. The first uses callbacks.
The second uses jaqt field selectors. The third adds a local function
to indent the section label. For the plain version with a target ID
to distinguish identical headings, try the calculation below.
The report updates as you edit its code.

```js
return from(notebook.blocks)
  .where({ kind: 'heading' })
  .select({ section: _.text, level: _, target: _.id })
```

Local code can read authored body text and definition metadata together.
The snapshot excludes the working title, code bodies, editor markup
and generated figures. The report uses possible references. It flags some
unresolved names, dynamic reads and broken code, and can still miss uses.
Only Inspector has the trace of what ran. See the [trial boundary](../.spiral/implementations/IMP-20261221-8K23W-454.md).

## Give the quotation a button

### Try the finished quotation

1. Open [Workshop actions](http://127.0.0.1:4174/workshop-actions.html)
   to put its [kept actions](workshop-actions.ttl) on this device.
2. Open the [interactive quotation](http://127.0.0.1:4174/action-quotation.html)
   in the same browser profile. It starts at 12 hours and €1,140.
3. Choose **Add an hour**. The quotation’s own action changes the hours
   to 13 and the existing fee calculation shows €1,235.
4. Enter 3 under **Hours to remove** and choose **Shorten workshop**.
   This action comes from the linked notebook. The same calculation
   now shows €950. Try **Undo** in the account corner.
5. Reload to discard reader changes. Choose **Edit** to bring them into
   local history. In Edit, the controls change the draft directly.

The [quotation file](action-quotation.ttl) contains the local action and
a reference to one kept version of Workshop actions. Without that version,
the local button still works. Open the source on this device to use both.

### Build it from the ordinary quotation

Start with the [existing quotation](http://127.0.0.1:4174/quotation.html).
Leave its fee calculation and displayed total where they are.

- **Field.** Select the named 12 in the estimate and choose **Make
  interactive** in the **Values** toolbar. Or choose **+ → Block settings**, enable
  reader inputs and choose **hours**. The rate stays ordinary text.
- **Linked form.** Open Workshop actions on this device. In the quotation
  use **+ → Button or form** after the fee. Label the button *Shorten
  workshop*. Choose **Workshop actions** under **Actions from**, then
  **shortenWorkshop**. Change **hours**. Choose **Reader fills in a field**,
  label it *Hours to remove* and set the initial amount to 2. Save.
- **Local action.** Choose **More → Console**. Type
  `$.hours += amount` and choose **Define action…**. Name it
  `extendWorkshop`. **Test privately** previews 12 → 13 with an amount
  of 1. **Save action** keeps the definition without applying it.
  The ordinary console **Run** stays read-only.
- **Local button.** Use **+ → Button or form**. Label it *Add an hour*,
  choose **This notebook → extendWorkshop**, change **hours** and
  leave the amount fixed at 1. Save and switch to **Read**.

Use **Edit button… → Inspect action** to see which code a button uses.
To change a local definition, choose it under **Console → Define action…
→ Definition**. Other buttons using that action follow the edit. A linked
button continues using the selected kept revision.

This experiment gives an action one editable number and a numeric
argument named `amount`. The button can supply a constant, an existing
named number or a field. The action only sees the number bound to its
JavaScript name and the supplied amount. A linked action cannot edit
the source notebook. Stopping calculations stops actions too.

## Workshop quotation

[Studio Kade’s template](quotation.ttl) started with a blank notebook.
Its six kept revisions take you from a fixed estimate to two formats
for the same letter. The studio, client and offer are fictional.

1. Open **History**. On revision 6 choose **Use as template**.
   The new tab holds a separate letter pinned to that design revision.
   Change the title, client and date there.
2. Select **€1140** in the letter and choose **Inspect**. Follow the calculation in Inspector
   from twelve hours at €95 to the result. First use needs the calculation runtime. Check the
   displayed amount before printing.
3. Choose **More → Document settings**. Try **Letter** instead of **A4**.
   Try Undo and Redo. Each design brings its own margins and typography.
   Fit to the screen is a local choice. Try **Print or save PDF** with
   browser headers and footers off and the matching paper.
4. Keep the offer in History. Borrow that revision and try €80 in the
   sentence about additional work. Both rates should change and the
   fee should become €960. Check the offer in the other tab.
5. In the offered notebook write “Our original offer was €1140.” as
   plain text. Correct either rate. Which amount stays fixed?

### Try a template update

1. In the letter choose **More → Document settings → Open template**.
   In the new tab open **More → Document settings → Edit template designs**.
2. Switch A4 to landscape. The template changes immediately. Close
   settings or press Escape. The letter still uses revision 6.
3. In the template choose **History → Keep revision**. Return to the
   letter and choose **Update template** in Document settings. Your
   paper size stays selected if available. One **Undo** restores the
   previous design and revision together. Check the client’s text.

Updates require a unique local copy of the template with the pinned
revision in its current history. The saved design works without it.
**Borrow** copies the existing letter and any pin it already has.
It creates no new template link.
In either notebook, expand **History → Origin** to see the source and
revision and compare with a matching local copy.

### Make a template

To make another template, use **New notebook**. Write and style a page,
then open **Document settings → Page setup → Template formats**.
Choose a paper size and **Keep this design**. From then on, selecting
a new size adds a design based on the current one. Selecting an existing
size opens its saved design. Leave the desired starting format selected.
Keep a revision so others can choose **Use as template**.

To change A4 to landscape, select A4, choose **Edit template designs**
and set **Orientation** to **Landscape**. Letter keeps its orientation.
**Clear designs** restores the ordinary controls. All formats share the
header, footer, numbering and names for custom styles.

### Add page counters

In the template, tap the top or bottom margin of any page. Keyboard
users can also choose **Page setup → Edit header** or **Edit footer**.
All header and footer cells have outlines while you edit. Select
some text in the active cell and choose **Text** for bold, italic,
underline or a link. Ctrl+Space reaches the rich text toolbar.
Formatting applies to every page, including the resolved numbers.

The floating toolbar points to the caret. Try selecting text backwards
or moving to the end of a right-aligned cell near the edge of the screen.

Press Tab to reach **Text**, **Align**, **Values** and **Cell**.
Use the arrow keys to move between groups. Each group opens a second
row while the first stays in place. Choose **Dock** to keep the toolbar
beside the notebook commands or **Float** to bring it back to the text.
The same toolbar follows you into the body, where the available commands
change. On a phone, swipe a row to reveal more commands.

For a left-aligned title with a page number on the right, type the
title and choose **Cell → Add cell**. In the new cell, choose **Shrink**
twice, then **Align → Align right** and **Values → Insert → Page number**.
The title now gets three quarters of the row. Use **Cell → Grow** to
give the selected cell more room. Each cell has its own alignment.
Choose **Cell → Remove cell** to remove the current one. Undo restores
its text and placement.
The template stores the whole row. A long label ends in an ellipsis
when space runs out. Select it to edit the complete text.

For “Page 1 of 2”, type “Page ”, insert **Page number**, type “ of ” and
insert **Page count**. While editing you see the fields as `{page}`
and `{pages}`. Press Enter or Escape in the cell to finish editing.
The floating toolbar also has **Close**. Changes apply immediately. Existing bottom-right page numbers remain editable as a separate
cell. Keep a revision and choose **Update template** in a linked letter.

In the letter itself, use **Insert value** in a paragraph to include
either page value. The number follows the paragraph when pages reflow.
These are layout values. Calculations have no single current page.

## The missing branch

[Open the decision notebook](decision.ttl) and read the first answer.
Would you give Ben the guest list? Open **History** and compare the
first two kept revisions. What changed the organiser’s mind? Return to
revision four and try answering **Open question** in your own words.
Use Undo to return to the original question.

The four revisions reconstruct a roadmap discussion using fictional
recipients. The publication choices described here are proposals.
Only the reading, editing and history are live.

With the local trial above running, run `node test/decision-browser.mjs`
from this repository. It uses disposable Chrome profiles to compare
typing with a direct call to Notebook’s actions. It deliberately tries
stale edits offline. See the [findings](../.spiral/evidence/EVD-20261221-8K23W-417.md)
before reusing any calls.

## The weekend with calculated columns

[Open the second notebook](weekend-columns.ttl) in the column demo
build. This experiment adds an interactive view for this example.
The original file remains independent. Check the €540 total on opening.

1. Select Saturday under **Paying visitors**. Follow the day back to
   **Ticket sales**. Edit the source day to see the label follow.
2. Select Friday’s **300**. In **60 × €5 = €300**, select **60**.
   Inspector keeps the equation above **60 − 0 = 60**. Select the first
   **60** in the subtraction to find Friday’s visits in Ticket sales.
   On a phone, choose **Inspect** to return. Follow **€5** in the top
   equation to the price. The same links have names under **Uses**.
3. Select Saturday’s **240**. Follow **48**, then **12** to the free
   count. Try 13 and Undo.
4. Press Enter in the last price cell to add Sunday. Enter 2 free,
   50 visits and a price of 5. Which sales row does each 240 use?
   Follow Sunday’s price from Inspector and press F2 to edit it.
   At €6, Sunday brings in €288 and the total becomes €828.
5. Select **Inspect column rules**. The first lines of `byNight`
   specify one row per entry in `sales` and the three column expressions.
   `day` reads `sale.day`, `paid` subtracts free entries from visits,
   and `amount` uses that paid count and the price, rounded to cents.

The example records the fields read by these expressions in QuickJS.
The printed report omits the explanations. Source cells are editable.
A missing count withholds the amount. The demo has no general editor for
column definitions. The view relies on the two supplied projections
`payingVisitors` and `cellSteps`. Changing their code disables the
extra controls. The usual worker projection limits apply, including
500 step rows. Calculations may still work beyond the view limits.

[Open the column demo](http://127.0.0.1:4174/columns.html) or
[run the browser checks](#check-the-examples).

## The weekend with separate column functions

[Open the third demo](http://127.0.0.1:4174/computed.html) and check
the €540 total. Try the following with [the computed table](weekend-computed.ttl).

1. Focus **day**, then tap **ƒx** or press Tab and Enter to inspect
   `payingVisitors`. Follow **sales** in **Uses** to the source table.
   Choosing **Friday** shows where the projection copied the day from.
2. Change **day** to **Night** and **paid** to **Tickets**.
   All three headings are editable. Their JavaScript keys stay the same.
3. Select Saturday’s **240**. Follow **48** in the equation or **paid**
   in **Uses**. Change `sale => sale.visits - sale.free` to
   `sale => sale.visits`. Friday stays at €300. Saturday rises to €300
   and weekend receipts become €600. Undo to restore €540.
4. Enter a caption below Paying visitors. An empty caption disappears
   in print. Add Sunday in Ticket sales. The new row uses the current
   functions and the caption stays in place.

Use the arrows to move from the paragraph above
through the headings, figures and caption into the next paragraph.
Pale blue marks the selected field. Press Enter to edit a heading or
source cell. Warm yellow and the caret mark editing. Escape keeps
the change and returns to navigation. In the final price cell,
a second Enter adds a sale.

A selected computed value shows **ƒx**. Copy its displayed value with
Ctrl+C or Cmd+C. Press Enter or Space to see its calculation. With
both panes visible the keyboard stays on the cell. Press Ctrl+Enter
or Cmd+Enter to switch between the open Inspector and the notebook.
A dashed outline marks the cell you will return to while Inspector
has focus. Solid outlines mark the inputs to the calculation.
On a narrow screen the same shortcut folds and restores Inspector.

The demo link opens revision 22 at a separate address so the browser
can keep any earlier local edits. Reopen the link if you see the
callback ending in `.toArray()` in an older copy.

Revision 21 keeps one row per sale. Enter 61 free seats for Friday.
The day stays visible. Both figures say Invalid. Choose either to
inspect the reason, then follow **issue** in **Uses** to the rule.
Saturday still shows 48 and €240. Weekend receipts explains the first
problem until you fix it.

JAQT copies day with `day: _`. Each numeric column checks `$.valid(sale)`
before running its function. Amount calls paid
again to calculate receipts. Keep these functions free of side effects.
Notebook can now pass a JAQT array to
another calculation without an explicit `.toArray()`. Choose the weekend
total to see `where` and JAQT’s `reduce(sum(...))` in use. Each amount
is rounded to cents before summing. The worker provides `from`, `_`,
`sum` and the full `jaqt` namespace. Revision 14 keeps the earlier
JavaScript for comparison.

The functions are editable JavaScript. Review them before running.
Revision 21 adds `payingVisitorsView` with the euro prefix and the link
between `valid` and `checks`. The earlier recorded example adds the
same information in revision 13. Existing drafts keep their own rules.

### Read a code path

In the [weekend report](http://127.0.0.1:4174/computed.html), select
Friday's **300**. Inspector shows the worked example and the editable
amount function. The filled marker identifies the current step.

1. Choose **payingVisitors** in **Used by**. Its code appears above
   the amount it uses. Choose **paid** under **Uses**. Its subtraction
   appears below the caller.
2. Select the **payingVisitors** heading again and follow **valid**,
   then **issue**. Close **valid** with the arrow beside it. Its code
   and **issue** fold away together. Open it again to see both.
3. Choose **payingVisitors** again. The ↩ beside **amount** means it
   is already in the path. Follow it back to **Friday · amount**.
4. Choose **Start here** beside **paid**. The other steps disappear.
   Follow **Uses** or **Used by** to explore from there.

The lines connect callers above to their inputs below. Folding a step
keeps its callers visible. A shared input stays visible while another
open path still leads to it.
Selecting another name moves the editor. Opening a new inspection
starts a fresh path. These choices leave the notebook unchanged.

## The rehearsal plan

[Open the rehearsal plan](http://127.0.0.1:4174/rehearsal.html).
This [notebook](rehearsal.ttl) uses the same table
and Inspector as the weekend report.

1. Choose **12** under **minutes** for Scales, then Chords. Scales
   needs 3 exercises of 4 minutes each. Chords needs 4 of 3 minutes.
   Follow the first operand in either equation to see the subtraction.
2. Choose **Review** on Rhythm. The log shows 5 exercises completed
   against a goal of 4. Change the goal to 6. One exercise remains,
   taking 2 minutes. Session still shows 3 including warmup.
3. Edit `minutes` in Inspector and watch every row update. Try
   `lesson => lesson.duration + lesson.warmup` and compare the results
   with the session column. Undo to restore total practice time.

### Edit how the calculation is explained

The rehearsal plan (revision 2) and the weekend report (revision 22)
each carry a local copy of the same `arithmetic` function. Choose a
**12** under **minutes**. Under **Explanation**, choose **arithmetic**. Replace
the multiplication sign `×` in the signs list with `times`. Close
Inspector and select the other **12**. The equation now reads
**4 times 3 min = 12 min**. Follow either number. The calculations
and the weekend report have stayed the same.

Choose **practiceView** under **Explanation** to see which fields
use the type. The entry for minutes is
`{field: "minutes", analyser: "arithmetic"}`. Point it at another
local function to try a different explanation. For example, this
specialised function handles just the original minutes expression.

```js
({expression, calls, results}) => {
  if (expression !== "lesson => $.remaining(lesson) * lesson.duration") return []
  if (!calls.includes("remaining") || !results.some(Number.isFinite)) return []
  return [{left: "row.remaining", operator: "lots of", right: "source.duration"}]
}
```

The function gets one call per configured column per run. It receives
the function text, names observed from it across the run and a copy
of the column results. It has no notebook receiver. Return one record
for the whole column. Use `source.key` for a source field or `row.key`
for a sibling column on the same conditional branch. Return just
`[{left: "source.key"}]` for a single operand or `[]` to decline.
Operators are plain text. The Inspector supplies the values and the
links for the selected row. A throwing analyser leaves the result
available and opens for repair from **Explanation**.

The author is responsible for a faithful explanation. Observations
are combined across rows and cannot prove which branch ran in one
invocation. The sample expects spaces around operators and a sibling
column named after its function. Unconfigured columns keep the built-in
simple arithmetic recognition. An explicit type takes precedence even
when it cannot explain a result.

### What another notebook can reuse

Use a direct JAQT projection with one output per input in order.
Each editable heading needs its own definition. One copied field can
use the projection itself. For instance, the plan uses this shape.

```js
return from($.lessons).select({
  topic: _,
  remaining: lesson => $.onPlan(lesson) ? $.remaining(lesson) : "Review",
  minutes: lesson => $.onPlan(lesson) ? $.minutes(lesson) : "Review",
  session: $.session
})
```

The optional calculation named after the output with `View` appended
(here `practiceView`) returns records. A field can have a prefix or
suffix in Inspector. A condition can name a calculation supplying
issues in source order. Each issue has a boolean `valid`, a `message`
and space-separated field keys in `fields`. Reserve the fallback text
for invalid rows. The view uses that text to identify the failed branch.

Simple field reads and arithmetic can show operands. A repeated
function call must be deterministic and read the row directly. Other
function bodies still show their code and result. Changing the query
to filter or reorder records falls back to an ordinary result table.
There is no general JavaScript trace.

## Check the examples

With the [local server](#run-locally) running and Chrome installed,
run these commands from the Notebook repository. The quotation check
uses pdfinfo and pdftotext and prints the path to its temporary files.

```sh
node test/quotation-browser.mjs http://127.0.0.1:4174/quotation.html
node test/rehearsal-browser.mjs http://127.0.0.1:4174/rehearsal.html
node test/analyser-browser.mjs http://127.0.0.1:4174/rehearsal.html
node test/code-path-browser.mjs http://127.0.0.1:4174/computed.html
node test/computed-browser.mjs http://127.0.0.1:4174/computed.html
node test/columns-browser.mjs http://127.0.0.1:4174/columns.html
```
