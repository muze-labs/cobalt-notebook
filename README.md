# Cobalt Notebook

> Enhance our shared ability to think, human and AI alike.

Cobalt Notebook is a research prototype for turning a document into a tool
that other people can inspect, adapt and pass on. We want you to be able to
send a notebook as a file or share access to a single copy through [Solid](https://solidproject.org/).
Either way, you decide which changes to keep.

Write “Allow 2 hours per interview at €125 an hour.” Give those numbers
names and use them to calculate the fee. **The sentence is now part of
the program.** Change the rate in the text and the budget for all six
interviews changes with it.

![History branches from the €150 rate. The Inspector traces the €1,500 budget back to six interviews at €250 each, then to two hours at €125.](design/voices-of-the-harbour.png)

Imagine sending this estimate to two colleagues. One finds a lower
hourly rate. The other remembers that we promised each speaker time
to review their recording. Will the savings cover an extra hour per
interview?

In **History**, we [kept both proposals](#keep-a-revision) as branches
of the original estimate. Try them together and the budget comes to
€2,250. You can still reopen the €1,800 estimate and see what we left out.

**What you can try today**

- In [Solid Workbench](https://github.com/muze-labs/solid-workbench),
  [put a calculation in a sentence](#write-a-figure-into-a-sentence).
  Change the hourly rate from €150 to €125 and the cost of two hours
  changes from €300 to €250. Follow the result back to its inputs.
- In a [sharing experiment](#can-i-share-just-one-correction), two
  simulated writers work on separate copies. Offer one correction
  without sending the rest of your draft. The other writer decides
  whether to use it.
- In a [borrowing experiment](#borrow-a-practice-in-the-browser), start
  a new project from a specific revision of someone else’s work.
  Download your copy, reopen it offline and inspect where it came from.

**What we’re exploring**

When a person or an AI agent reuses a method, how can the next reader
verify which version they used, what changed and which terms applied?
How can the people who maintain that method earn a living while readers
keep their copies and choose their own editor?

[Research status](design/cobalt-research-status.md) · [Research roadmap](design/research-roadmap.md) · [MIT License](LICENSE)

## Try a Cobalt notebook in Solid Workbench

[Cycle 221](.spiral/cycles/CYC-20261216-8K23W-221.md) adds linked values
and functions to the [calculation trial](.spiral/cycles/CYC-20261216-8K23W-190.md).
Use a test account and synthetic text. Keep each local copy open in
one tab. Borrow opens a separate copy in another tab. The trial uses the same
default collection preference as Workbench Notebook. With a connected
account, storage and a preferences file, it can create a collection and
write that preference on first launch. Editing saves locally. Keeping a revision requests Pod sync.
**Save** sends the current draft. Keep other
Workbench data separate.

To run the editor, clone [Solid Workbench](https://github.com/muze-labs/solid-workbench)
alongside this repository. From the Cobalt Notebook directory, run the
following commands with Node 24.

```sh
npm ci
node scripts/workbench/prepare.mjs ../solid-workbench
```

This exports Workbench commit `62cf90c` into a new temporary directory,
installs published dependencies, and builds the suite with the trial
editor in Notebook. Follow the printed serve command there. Open
[Notebook](http://127.0.0.1:4174/notebook/) and choose a WebID in the
account menu. Keep the same origin when returning to local drafts.

After a build change, reload once while online to let Notebook check
for updates. Wait for any edits to save locally. Close **all Notebook
tabs and windows** on that site, including linked notebooks. Reopen
[Notebook](http://127.0.0.1:4174/notebook/) in the same browser profile
and check **More → Linked notebooks**. A tab left open can keep the earlier
offline version running, even after a reload. Keep site data intact
to preserve local drafts and history.

### Typeset a quotation

1. Give the notebook a private working title. In the first paragraph
   write “Project quotation”. Open **+ → Block settings** or **Block**
   in the formatting toolbar. Choose **Heading 1** and **Apply block**.
   Press Enter at the end of the heading and write the opening paragraph.
2. Open **More → Document settings**. Select the style you want to edit and
   watch the document change. On phones the panel sits below the text.
   Switch to **Page setup** and try A5 with 15 mm margins, a short
   header, footer and page numbers. In **CSS** change the colour of
   `.body` to `#154476`. Return to Typography and check the colour.
   **Apply** records one History step across all three tabs. **Cancel**
   discards the preview and leaves any text edits intact.
3. Insert “Terms” with **+ → Heading**. In **Block settings** choose
   **Heading 2** and **Start this block on a new page**. Compare your
   changes in History. Keep the revision and reopen it offline.
4. Open **More → Document settings → Page setup**. Switch between **Continuous**, A4, A5
   and Letter. Try editing directly on the sheet. **Fit page width**
   scales the paper to fit narrow screens. Clear it to work at full size
   with horizontal scrolling. Cancel to return to the saved A5 setup.
5. Choose **More → Print or save PDF**. Disable browser headers and
   footers, use the matching paper, default margins and 100% scale.
   Check the running header, footer and page number in the preview.
   Chrome 131 included all three in the A5 trial. A Firefox 162 test
   of the same margin rules omitted them. Only use figures you have
   checked. Printing uses the displayed text and never runs a calculation.
   The notebook title is separate from the page. Put any public title
   in a heading in the body.

Each heading starts a section. A deeper heading can go down one level
at a time. Return to any higher level, including directly from 3 to 1.
Select heading text or press **Ctrl+Space** in a heading. Choose **Up a
level** or **Down a level** to move the section with its descendants.
On a phone the buttons read **Up** and **Down**. You can also choose
a level in **Block settings** or use **Alt+Shift+Right** and
**Alt+Shift+Left** in a heading. Automatic
styles follow the level, using the sixth style for deeper headings.
An explicitly chosen style stays with the block.

Choose **New style from this style** to copy a heading or paragraph
style. Apply the document settings, then choose the new style in **Block
settings**. CSS uses `.h-Name` for heading styles and `.p-Name` for
paragraph styles. The editor accepts a restricted set of local fonts,
lengths and colours and normalises the stylesheet on Apply. It rejects
arbitrary selectors, imports and remote resources.

New notebooks start in **Continuous**. Text follows the editor width
and the browser chooses the paper when printing. Choosing a paper size
shows editable pages immediately. Apply saves the size with the notebook.
In CSS, `@page { size: auto; }` restores continuous editing. Fit page
width is a local viewing choice and has no effect on print size.

The editor measures whole paragraphs. A block taller than the text area
gets extra space on screen and the browser can split it in print.
Screen and print can also differ for mixed code and Markdown blocks,
printer settings and fonts on other devices. The first trial covers prose
with inline figures in Chrome.

### Move between the notebook and its panels

**History** opens on the left and **Inspect** on the right. You can
keep both open when the window is wide enough. Narrow the window and
History folds away first. Widen it again to recover the folded panels.

On a phone, use the clock on the left or the inspector icon on the
right above the bottom bar. The panel opens over the page and both
icons disappear. Its toolbar covers part of the notebook toolbar at
the bottom of the screen. Choose **×** to return to the notebook commands.

Drag the row of inspector tabs with the mouse or swipe across it.
With a tab focused, use Left and Right, Home or End. Choosing a tab
brings its neighbours back into reach.

For several edits in a row, choose **More** once. **Undo** and **Redo**
leave the menu open. Press Escape or tap outside to dismiss it.

### Find where a value is used

Open **Inspect → Values** and choose a rate. Under **Used by**, follow
a function such as `cost` to see where it reads the rate, then follow
`total` to see where it calls `cost`. Choose a passage to go to that
occurrence in the notebook. Brackets mark the target in each excerpt.
On a phone, choose **Inspect** again to resume the trail. Follow **Uses**
to an input or select an earlier name in the trail to go back.

**In code** means the name appears in the source, even on a branch
that never ran. **Used in this run** marks an observed call or read.
Inspection stays within this notebook, including its use of linked
definitions. It runs no code and grants no permissions. The list can
miss names built at runtime, unavailable linked code and references
when syntax support is unavailable.

### Write a table and inspect its data

Choose **+ → Table** and pick the size. Click a cell to edit it or
navigate with the arrow keys and press Enter. Tab edits the next cell.
Escape keeps the edit and returns to navigation. Use Undo to reverse it.
Arrow Up from the first row reaches the column heading. Enter edits
the heading or cell. In the last text or number cell, press Enter
again while editing to add a row. Shift+Enter adds a line break in a text
cell. From the last row, press Arrow Down to focus the caption, then
Enter to start a paragraph below the table. Select text for **Text** formatting or
press Ctrl+Space for the toolbar. **Table** adds or removes rows and
columns. **Type** converts the current column. Incompatible values are
cleared and Undo restores them. **Select** lets you choose two corners,
whole rows or columns and copy, cut or clear them.

Select caption text to use **Text** alongside the table controls.
**Table → Name table** sets the name for calculations. The empty caption
shows that name as a placeholder. Editing a caption leaves formulas unchanged.
With the default names, a calculation can use `$.Table1[0].A`. Text cells are
objects. Use `cell.toString()` for a plain label or strict comparison
and `cell.toHTML()` for escaped text with Cobalt formatting. String
interpolation uses plain text. Calculation results never render arbitrary
HTML. Numbers, booleans and unknown values stay numbers, booleans and
`null`. Table inputs currently work within their own notebook.

Use **Insert value** to show the same table in another place. Edit any
view or the table in Inspector to update every view, including the caption.
**Table → Hide table** removes that view and leaves the data in the notebook. Inspect a result
and follow **Uses**, or open **Inspect → Values** and select the table.
Choose **More → Put back in notebook** to append it, or Undo the hide
to restore its original location. **Remove table data** also removes
the definition. Hiding data keeps it out of print. Anyone with the
notebook can still inspect it.

### Move and format a sentence with a result

Select text or press **Ctrl+Space**. **Text** opens Bold, Italic,
Underline and Link. **Values** opens Name, Inspect and Insert.
Choose the same group again to close it. Scroll a long
row by swiping, dragging or tabbing through its commands.

From the keyboard, press **Ctrl+Space** to focus the toolbar. Use
**Left** and **Right** to move along a row. In the floating toolbar,
**Down** opens Text or Values and **Up** returns to its button.
Choose **Dock** to keep the toolbar beside **More**. Groups then open
above the bar with **Up** and close with **Down**. Choose **Float**
to return to the selection. **Escape** returns to writing.

Use **Shift+End** to select through the end of the current line,
including a result at the end. **Shift+Left** can leave that result
out of the selection again.

Try cutting “Estimate 300 each” with **Ctrl+X**, where 300 comes
from a calculation. The calculation and its other appearances stay
in the notebook. Use **Ctrl+V** in the same local copy to insert a
fresh occurrence with its surrounding formatting. Change the formula
and both figures should update. Undo reverses each edit separately.

Copying a result also puts the displayed text on the system clipboard.
Another notebook gets that text. The same applies if the definition
has been removed or the clipboard lost the Notebook format. An editable
number included in the phrase copies as digits. Use **Values → Insert
value** to repeat the editable number itself.

### Add a value without putting it in the text

Choose **Inspect → Values → Add value**. Enter a name, choose the type
and enter a value. Choose **Add value** to return to the new entry.

- **Number** accepts a decimal point or comma, such as `12.50` or `12,50`.
- **Text** keeps leading zeros, spaces and line breaks. Try `0012`
  for a ticket number named `ticket`.
- **True/false** gives a calculation a boolean. Set `paid` to `false`
  and try `return $.paid ? "Paid" : "Ticket " + $.ticket`.

Choose an entry in **Values** to edit it. To put it in a sentence later,
choose **Values → Insert** on the floating toolbar. Numbers are
editable in the sentence. Choose inserted text or a boolean to edit it
in the inspector. Each placement shows the updated value. Calculations
can read all three types. Proposed assignments still edit numbers only.

### Write a figure into a sentence

1. Type “We charge 150 per hour. Two hours cost ”. Select **150**,
   choose **Values → Name** and call it `rate`.
2. At the end of the sentence choose **Inspect → Inline calculation** and
   call it `total`. Enter `return 2 * $.rate` in the inspector.
   Local calculations run automatically. **Stop** pauses calculations
   throughout the notebook.
3. Close the inspector. The sentence ends in **300**. Tap the result or
   focus it and press Enter. Follow **rate**, change it to **125** and
   see the total change to **250**. Use **Undo** to restore both values.
   On a phone the inspector takes the page's place until you close it.
4. Choose **total** in the trail. Use **Include code block** to append
   an explanation. **Hide code blocks** removes every placement of this
   definition. The figure, its calculation and its inputs stay connected.

Place the cursor beside a result, in a named number or in a code block
and choose **Inspect**. Elsewhere **Inspect** opens
the list. **More → Show all calculations** always opens the full list.
Choose **Values** for named inputs, **Computed** for calculations or
**Functions** for reusable code. Under **Notebooks**, expand a source
such as **$.Math** to see its linked names. Left and Right move between
tabs. Home and End take you to the first and last. Choose a row such as
**total = 300** for the full result and definition. The selected tab
follows the definition as you explore. Choose a tab to see its list.
Choose the active tab again to return to the current entry in its list.
For a linked name this also expands the source notebook.

On wider screens drag the divider or focus it and use Left and Right.
Hold Shift for larger steps. Home and End set the narrowest and widest
sizes. Following a reference keeps the inspector at its current width.
If both definitions fit, the caller appears on the left. Otherwise it
appears above the definition you opened. Choose another name under
the caller to switch between its dependencies. Choose a name under
the open definition to go one level deeper. For a value like
**rate = 150**, edit the number in place.
**Expand** gives the editor the full width and **Side by side** brings
the page back.

**Used in this run** follows actual reads and function calls. **In code**
also includes possible references that a branch may skip. Names computed
at runtime can be absent until the calculation runs. Linked definitions
are read-only and use the approved edition. Inspection itself grants no
access. A blocked result opens the linked review in the inspector’s
**Notebooks** tab. Use **Link** in its bottom bar to add a source.
Choose **Review** from that tab or a linked definition to examine code
and access. Use the name above the review to return to the definition.
A first review includes every function and calculation. For an update,
look for the changed names and compare the **Approved** and **Proposed**
lines. Use **Show full context** to read unchanged lines in that definition.
On a phone each removed line appears above its replacement. A wider
panel puts them side by side. A missing linked name still blocks approval.
Choose **Allow all code** only when you are ready to run it.

When inspecting `$.Math.round()`, choose **$.Math** beside **Read only**
or **Open $.Math** on the bottom toolbar. You can also open the source
from its expanded review. These links open the current local draft in
a new tab when Notebook can identify it on this device. The draft may
differ from the version you approved or pinned. Your place in the
original notebook and the inspector trail stay put.

With a definition open, look for the gold background on its uses in
visible code, named numbers and results in prose. In high contrast,
look for an underline in the read-only code. Follow a function into
another notebook and compare `$.rate` in the two scopes.
The inspector highlights literal references, including `read("rate")`
and `$["rate"]`. It cannot predict a name built by running JavaScript.
The trail, code review and comparison views also use syntax colours.

Choose **Help** on the inspector’s bottom toolbar for navigation and
editing tips. When a definition has a **More** menu, find **Help** there.
Tab indents the current line or selected lines by two spaces. Shift+Tab
outdents. Use **Escape** then **Tab** to move on.
The gutter turns blue while you edit. When it shows **!**, tap the
gutter or press **Escape**, **Tab**, then **Enter** to jump to the
first syntax problem. Colour and syntax hints load separately on first
use. Editing works without them.
See the [Helene and CodeMirror comparison](design/cobalt-code-editor-review.md).

### Compare a calculation privately

Choose **More → Console** or **Console** in Inspector while local
calculations are running. Inspector underlines **Console** when open.
Choose it again to hide the console and keep your work.
To start from an existing calculation, choose
**Inspect → Computed → Try this** on its definition. This copies the
code into the prompt. You decide when to run it.

Choose **Run** or press Enter. Use Shift+Enter for another line.
Enter an expression, or write a calculation with an explicit `return`.
The last entry is the one you can edit. It pushes earlier answers up
as you type, growing to half the console height before it scrolls. Drag
the horizontal divider in Inspector or focus it and use Up and Down.
Shift takes larger steps. Home and End take it to the limits.

Each run starts fresh with the current notebook values. Answers appear
below the code that produced them, oldest first. **Show more** expands
code longer than six displayed lines. **Recall** copies the entire
expression to the bottom, even when collapsed. The up and down arrows
also recall code. If **Try this** replaces unfinished input, look for it
in the console history.
[Compare two Harbour voices reports](demos/README.md#compare-two-reports-privately).

**Hide** or Escape leaves the private session in memory. **Clear**
removes the prompt and all entries. Stopping calculations, switching
notebooks or reloading also ends the session. Console code can read the
draft but cannot edit it. It stays out of saves, sync and Undo.
Linked calculations are excluded. Borrow a copy to keep an alternative.

### Try a calculation

1. Write “We expect 10 hours per month.” Select just **10** and choose
   **Values → Name** in the formatting tools. Call it `hours`. The number
   stays editable and has a dotted underline.
2. Choose **+ → Calculation**, name it `monthlyRevenue` and enter
   `return read("hours") * 100`. Add another calculation called
   `annualRevenue` with `return read("monthlyRevenue") * 12`.
3. Check the results. Change 10 to 12.
   Look for 1,200 per month and 14,400 per year. Try Undo and Compare.
   A **Recorded** result comes from an earlier local run with matching
   code and inputs.
   The block shows the same equation, such as **monthlyRevenue = 1200**.
   The tooltip, accessible label and list identify recorded results.
   **⋯ → Stop calculations** stops all rules. History, Undo and Redo
   leave this switch alone. Notebook remembers your choice for this
   copy and account on this device. Use **Run** in Inspector to resume.
   The first run needs a connection to download the interpreter.
   Once cached, it also works offline.
4. Write “Annual total is amount.” Select **amount** and choose
   **Values → Insert** on the floating toolbar. Type `annualRevenue` and
   press Enter, or choose it from the list. At a cursor in a paragraph,
   use **+ → Insert value** or open the toolbar with **Ctrl+Space**.
   Insert `hours` again and edit it. Dotted numbers are editable and
   stay in sync, even in one sentence. A solid line marks a read-only
   result. Both use the surrounding text color and formatting. Change
   the formula or its inputs to update the result.

Included calculations and functions open for editing, also after
reload. Select the name to fold or reopen one block. Choose **⋯**
beside the result to see inputs, rename the calculation or manage
links. When resuming with folded or hidden code, **Enable calculations**
shows the code for review. Choose **Run** in the inspector to resume.

A fresh notebook with only local calculations runs them in the sandbox
as soon as you open it or add a calculation, including hidden rules.
Local code can read the draft through `document`. Try the
[Harbour voices contents table](demos/README.md#harbour-voices).
A run that reads the draft keeps results in memory and cannot propose
edits. Applying other proposed edits still needs your approval.
A notebook with linked calculations or imported members needs an
explicit start and the existing access decisions. Document reads are
unavailable in those mixed runs.

[Try the field guide](demos/README.md#harbour-voices-field-guide).
A function chosen for a table label, header or footer receives one
argument for each placement. In a derived guide the pinned template
provides these functions. This explicit call can read the guide without
another prompt. The rest of the template never starts in the guide.

Choose a definition under **More → Show all calculations**. Open
**More** in the inspector. Use **Go to block** to find it or **Show again**
to add another editable appearance at the end. Delete a number or
inline result, or choose
**⋯ → Hide calculation** beside a result, to remove that appearance.
**Put back in notebook** restores a hidden number. **Include code block**
restores a calculation or function.

**Hidden items still travel with the notebook.** Calculations can still
read them. To discard a definition, use **Remove named value** or
**Remove calculation** in the inspector’s **More** menu. Review the
warning before confirming.
A JavaScript expression can construct a name, and another notebook may
refer to it. The list of affected rules can be incomplete. Removing a
number leaves plain text where it appeared. Removing a calculation
leaves its name in brackets wherever its result appeared. Undo restores
the definition. Earlier revisions still contain it.

For a number in this notebook, use its name directly, such as
`read("hours")`. To read a number from another notebook, open that
notebook on this device. Choose **History → Keep → Keep revision**.
Back in your calculation choose **⋯ → Read from another notebook…**,
select that notebook and enter the value name and an optional alias. With alias `lastYear`, use
`read("annualRevenue", "lastYear")`. You can also use the displayed
notebook UUID or URL. A live link follows the local draft. Pinning
selects the current kept revision. A computed source needs a matching
local result. The request travels with the notebook. A reader must
separately **Allow read** for that calculation and may revoke it.
Other rules can read the result. Runs with access stay in memory.
Changing code, reopening a History step, stopping calculations or leaving
the notebook ends access.

### Show a result in prose

Create a calculation called `estimate`. Try returning a sentence.

```js
return $.hours + " hours at the current rate"
```

Choose **Insert value → estimate** in a paragraph. With calculations
enabled, changing `hours` updates every appearance of the sentence.

Results display as plain text using JavaScript’s `String(value)`. An
array such as `[2, 4, 6]` displays as `2,4,6`, a plain object displays
as `[object Object]`, and `false` and `null` display as written. A
calculation can finish without a return value. In that case the block
shows **No result** and its inline figure is empty.

In the running notebook, another calculation can still read ordinary
data. For example, name `return [10, 20]` as `prices` and use
`return $.prices[0] + $.prices[1]` to get 30. A linked notebook reads
a recorded number or the displayed text of other results. The source
calculation stays in its own notebook.

### Try a linked function

1. In a notebook called Rates, name the number `100` in a sentence
   `rate`. Choose **+ → Function**, name it `bar` and press Enter.
   The cursor starts between the parentheses. Complete the function
   in the editor.

   ```js
   function(hours) {
     return hours * $.rate
   }
   ```

   Choose **History → Keep → Keep revision**. Edit parameters directly
   in the code. **⋯ → Rename function** changes only its notebook name.
2. Open a second notebook in another tab under the same account. Name
   the number `150` in this report `rate`. Choose **More → Linked
   notebooks → Link notebook**, select Rates, and give it the local
   name `foo`. **Choose names**, select both `foo.rate` and `foo.bar`,
   then **Link selected**. Choosing names controls what the report
   can use. Close the overview to keep the links for later.
3. Add two **Calculation** blocks named `there` and `here`. Enter
   `return $.foo.bar(2)` in the first. In the second, enter

   ```js
   $.bar = $.foo.bar
   return $.bar(2)
   ```

4. Choose **Enable calculations** or **More → Linked notebooks**.
   Expand **This notebook** and **$.foo**. Expand any calculation or
   function to read its code. **Allow all code** enables this report
   and approves all listed sources in one decision. Expect **200** from
   Rates. The second call needs access to this report. Choose **Review
   linked notebooks** beside the blocked calculation, then **$.foo →
   Allow caller access**. Review the extra permission
   and choose **Allow access**. Expect **300** from this report.
   **Review changes → Allow changes** saves the local name `bar` as a
   link. Other calculations can now use `return $.bar(2)`. Use **Insert
   value** in the report to put `foo.rate` in a sentence.
5. Change the return line in Rates to `return hours * $.rate + 5`.
   Open **Linked notebooks** again. Expand **$.foo** and the changed
   function to compare it with the previously approved code. Closing the
   overview leaves 200 and 300, even after reopening. **Allow all code**
   switches both calls to 205 and 305. **Remove caller access** blocks
   the local call. **Revoke** withdraws access through both names and
   pauses the report until all its links are approved or removed.
   Choose **Review linked notebooks** in a calculation or directly in
   a sentence to inspect the links. Closing the inspector or switching
   tabs leaves access unchanged. A fixed revision always uses its kept source.

`$` means the notebook you call the function on. A linked function can
use only names you have made available there. Functions can take and
return ordinary data. A calculation can also propose edits to numbers.
For example, `$.hours = 10` creates a named number when you approve the
edit. Check **More → Show all calculations** for spelling mistakes
and use **More → Put back in notebook** to edit a new number in prose.

Review each set of changes before it enters the draft and can sync.
A calculation can change one notebook at a time. To change an existing
linked number, keep the source open in another tab and review the edit
there too. Calculated results and fixed revisions are read-only.

Links and local names travel with the report. Decisions and reviewed
code stay on this device for this account, report and source copy. All
aliases for the same source and revision share one review. Editing the
report, changing a number or stopping calculations leaves that decision
alone. You can still insert a linked number with calculations off.

### Try changes across tabs

While you edit a linked function in another tab, the inspector in the
calling notebook offers **Review $.foo update** under the calling code
or the linked definition. Choose it to open the source in **Notebooks**
and compare its code. Choose the name in the trail to go back.

For a live source you already approved, open **Notebooks → Review**,
expand the source and choose **Follow edits this session**. It uses
the displayed draft straight away. Keep editing the function in the
other tab and watch the caller recalculate after each local save. This
works offline when both notebooks and the interpreter are available.

Choose **Following $.foo edits → Stop following edits** to go back to
the last manually approved code. Stopping calculations, closing the
caller or reloading it also ends the session. To keep the update, stop
following and use **Allow all code** in Review.

The setting covers one source copy and its aliases in this caller tab.
It follows matching edits from the local editor. It cannot tell who is
at the keyboard. Code arriving through sync or a missed edit needs
review. Pinned revisions stay fixed. Caller access and saving proposed
changes still require their own decisions.

The overview covers the open report and its directly linked sources.
Approving code here does not turn on another copy's calculations or
follow its links. By default a linked code update needs one new review. Until then
the last approved functions remain available while their identities
still match. Linked calculated results wait for approval and a
matching local run in the source notebook. When a run has access to
linked data, its results stay in memory. You see the value directly in
your sentence. The saved sentence contains a reference to the value.
Offline use needs a local copy of the source and the previously loaded
interpreter.

### Find a notebook

A collection lists notebooks by reference. A category groups notebooks
within that collection. A notebook can be in several categories.
Choose **Categories → New category**, enter a name in the dialog and
press **Add category**. Select the category and choose **New notebook**
to start writing there. Without a collection, create or open one in
**Options** first.

To change an existing notebook's categories, press the tag beside its
title or choose **More → Categories** while editing. Check or uncheck
each category independently. You can also create a category here.
Membership belongs to this collection and is available offline after
the collection has been opened.

**Options** also lets you search by title and switch collections.
Only **Make default** changes an existing default. A new notebook
reserves a destination. **Notebooks** returns to the list.

**Open** reads a file separately. **Options → Add existing file** adds a
reference. Select a title in Options to change its categories or remove
the link while keeping the file. Use **Sync / retry** to send collection
changes. A collection can have different readers from its members.
It contains addresses, titles and categories. Adding a link grants no access.

**Local copies** shows copies kept by this browser for your account,
including drafts outside the collection. With several copies at one address, choose which to edit.
If a default is unavailable, the trial keeps its reference. You can start
a local draft and use the picker to save it later.

### Can I try a different number?

Open a [reader example](demos/README.md#try-the-reader) or choose **Read**
from the slanted Workbench corner at the top right. The tab keeps the
notebook title. Change an input to recalculate the notebook. Open the
same corner to find **Edit**, **Undo** and **Redo**. Undo and Redo
are private to this visit. Reload to discard the experiment.

With the corner focused, use Down to reach **Edit** or **Read** after
the standard Workbench actions. Press Enter to switch modes.
**More → Read** also works in the editor. Embedded views without the
Workbench corner keep the reader controls below the page.

**Edit** carries the final values into your local history in one step
if anything changed. The same inputs stay available while editing.
Changing one updates every occurrence of the number. Undo restores the
value from before you started typing in that field.

An unfinished entry stays in the field with a red border when you move
away or switch modes. Focus it to see the hint again. Calculations,
history and revisions use the last valid number. Reloading discards
unfinished input. To offer inputs, open Block settings on a paragraph
with named numbers and check **Let readers try named numbers in this paragraph**.

### When does my work sync?

Editing saves a working copy in this browser. Keeping a revision requests
sync of that point to the assigned Pod address. This includes keeping a
revision when linking or citing. With a connection and write access,
Notebook can send it immediately. With no destination it stays local.
Keeping a revision does not grant access to anyone.

If offline, reopen the copy when connected or reconnect while it is open.
Only the kept version and its retained history are queued. Subsequent
typing stays local. A conflicting Pod version pauses the write so you
can review the two versions. Public access alone cannot start a write.

**Save** explicitly sends the current draft, including any edits since
the last revision. It opens Files for an unassigned draft. With an existing
or reserved address, choose **Save here** to write there immediately.
**Choose name and folder** opens Files with a suggested filename.
Saving elsewhere opens a separate working copy. The original stays at
its address and keeps its collection link. To list the new copy too,
choose **Notebooks → Options → Add current notebook**.

The Pod file contains the current draft and kept revisions, including
retained branches. The working edit timeline stays with each browser
copy. Readers of the Pod file can see a draft as soon as it syncs.
Removing text later cannot revoke access to an earlier upload.

On explicit Save, if the Pod copy changed, Notebook compares both drafts with their
last synced version. It can combine independent edits to blocks and
words, including simple emphasis. **Merged Pod changes** in History is
one undoable step. Notebook tries the combined save once. Overlapping
edits, changed kept history, unsupported data or another conflict pause
automatic writes. The local draft stays available. A toast reports the
pause. Open the Pod file separately or use **More → Save as**. Return
to an offline draft with a connection to resume syncing. If Notebook
saved the file but the collection update failed, use **Sync / retry**
in collection options.

### Keep a revision

In History, choose **Keep**, optionally add a description, and choose
**Keep revision**. The panel stays open. Look for the bookmark and
description on the step. Cancel or press Escape to return without
keeping a revision.

**Only show revisions** hides intermediate edits. It keeps the opening
state, forks, all kept revisions, the current step and every branch tip.
Undo and Redo still move one edit at a time. Uncheck it to see every
step again. A saved revision from another device may have no local
editing step. Select it to compare, or choose **Continue** or **Borrow**.

After reopening a kept revision, changes follow that branch. Kept
revisions inherit its citations. If you reopen an intermediate
edit, the nearest kept revision on its path supplies the parent.
Older trial files may already contain an [incorrect parent or citation](.spiral/evidence/EVD-20261216-8K23W-164.md#does-reopening-a-branch-preserve-its-history-in-the-file).
Check those links before sharing. Existing revisions stay unchanged.

Descriptions sync with their revisions. Anyone with access to the
notebook can read them. Keeping the same text with a new description
creates another revision and leaves the previous description intact.

### Compact local history

Every fork automatically becomes a local revision. To keep it on
the Pod too, select that step and choose **Keep**.

**History → Compact** shows how many older steps would be permanently
removed from this browser. Check the counts before confirming. You
keep the opening state, the current draft, every fork, all kept
revisions and every branch tip. Each branch keeps all edits back to
its latest fork or kept revision. Without either, the whole path
survives. If you have reopened an earlier step, its recent edits
survive too.

Undo and Redo move between the remaining steps. Compare stays pinned
if its step survives. The dialog warns if the compared step would be
removed. Compact leaves the Pod file unchanged.

To discard an unkept ending, use the trash icon beside **Compare** on
an alternative tip. On desktop, hover or Tab to the row. Switch away
from the active branch first. **Remove branch** counts the steps back
to the nearest fork or kept revision. Confirm to permanently remove
only those steps from this browser. The shared point stays a revision.
If Compare shows a step that would disappear, the dialog warns you
and confirming closes Compare. The Pod file stays unchanged.

### Try the mixed editor

1. Edit the title in the app header. Press Enter to move into the canvas.
   Write two paragraphs. Enter splits a
   paragraph. Shift+Enter inserts a line break. Select words for formatting,
   or use Ctrl+Space for tools and Ctrl+K for a link.
2. Place the caret in the first paragraph. Choose **+ → Markdown**, type
   `## Budget` and add a line with `**€5** per person`. Try **Preview**,
   **Edit** and **Both**. Both shows the live result beside the source.
   Use **+ → Text** to insert prose after the active block.
3. Edit Markdown, then the last paragraph. Focus the Markdown and
   choose **History → Undo** twice. The paragraph change goes first.
   Reload, open History and try **Redo**. Undo again and write a
   different ending. Blue follows the active branch back to Opening
   state. When you switch, the branch you leave takes the colour
   of the one you selected. Unrelated tracks keep their colours.
   Click or tap a step, or focus it and press Enter, to reopen it.
   History stays open. The Current marker moves and the rows stay
   in place. The selected draft stays local, including further Undo
   and Redo, until you edit, keep a revision or explicitly save.
   Press Escape or choose **Close history** to dismiss the panel.
4. To inspect an edit without switching, hover over its row or focus
   it with Tab, then choose **Compare**. The icon stays visible on
   touchscreens. On a phone, switch between **Editing** and
   **Read-only**. A wide window shows both versions. Green marks
   changes in your draft and amber marks them in the reference.
   Try editing a formula in **Inspect** with its code hidden. Compare
   the previous step in **History**. Look for the name of the calculation
   and the changed lines under **Reference** and **Draft**. Naming a
   value, editing a function or linking names also leaves a named step.
   Comparing or reopening a step grants no new access.
   Try **Next change**. Edit the draft, undo or reopen another step.
   The reference stays fixed until you close it or compare another
   version. **Keep** marks a revision for the Pod file. You
   can compare kept revisions too, including ones from another device.
   Use **Continue** on a kept revision to start from that version.
5. Choose **Save → Save here**. For a standalone draft choose
   a filename and folder in Files. Open the notebook in a fresh browser
   profile with the same account. Are both kept paths there?
6. **Borrow** opens an independent local notebook in another tab.
   Its history starts at the selected revision. **Origin** points to
   the source notebook and exact revision. The original stays open.
   Borrowing again preserves the full known chain of notebook IDs,
   revision IDs and recorded revision authors. Anyone who receives
   the file can read these details. Earlier edits stay in their own
   notebooks. [Exploring and pruning the chain](design/roadmap/provenance.md#explore-and-prune-the-provenance-chain)
   are planned. If a browser blocks the tab, no copy is created.
   Try **More → Local copies** to link to a working copy or cite its
   exact current revision. The reference buttons compare against a chosen local copy.
   Open the source in Files first if the reference is unavailable.
7. After the shell has installed online, disconnect and change a
   sentence. Reload the same page. Reconnect and verify the change
   from a fresh browser. If a colleague edited another paragraph,
   look for **Merged Pod changes** at the top of History. Try **Undo**
   and **Redo** on the bar at the bottom of the panel.

Title and prose share the rich editor. In a fresh profile, a prose draft
and the offline installer skip the Markdown script. Insert Markdown or
open a draft that uses it to download it once. Comparing an old revision
shows its Markdown source without loading the editor. After an update, open mixed drafts
online once before going offline. If the editor is missing, the source
stays readable. Reconnect and reload to edit it. Unknown block types
keep their data while you edit around them. Borrowing a revision with
an unknown type is unavailable.
[Module checks and costs](.spiral/evidence/EVD-20261216-8K23W-152.md).

Browser storage is local to this origin and account selection. It is
unsuitable for private work on a shared device. A WebID in a document
records attribution without proving authorship. Older Markdown drafts
from this trial open with one source block. The preview keeps HTML as
text, displays link labels and image descriptions without loading them,
and shows tables as text rows. Selecting across paragraphs stops at a
Markdown block. Only the Workbench trial reads the new mixed format.
Sharing and physical file operations remain separate.
[Results and limitations](.spiral/evidence/EVD-20261216-8K23W-164.md).

To check the integration, set `TRIAL` to the printed directory. Run from
the Cobalt checkout with Chrome installed. The browser test uses synthetic
profiles and storage. Setting `TRIAL_POD` to a disposable, anonymous,
writable loopback root such as `http://127.0.0.1:45891/` exercises a local
Solid server instead. That option creates a new Turtle resource per run.

```sh
(cd "$TRIAL" && node --import ./scripts/oldm-loader.mjs --test test/cobalt.test.mjs)
node test/workbench-browser.mjs "$TRIAL"
DESIGN=1 node test/workbench-browser.mjs "$TRIAL"
INSPECT=1 node test/workbench-browser.mjs "$TRIAL"
USES=1 node test/workbench-browser.mjs "$TRIAL"
WRITING=1 node test/workbench-browser.mjs "$TRIAL"
# The page trial also uses pdfinfo and pdftotext from Poppler.
PAGES=1 node test/workbench-browser.mjs "$TRIAL"
DEFINITIONS=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
CALCULATE=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
IMPORTS=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
VALUES=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
COLLECTIONS=1 node test/workbench-browser.mjs "$TRIAL"
AUTO_SYNC=1 COLLECTIONS=1 node test/workbench-browser.mjs "$TRIAL"
SUSTAINED=1 AUTO_SYNC=1 COLLECTIONS=1 node test/workbench-browser.mjs "$TRIAL"
COLLECTIONS=1 MEASURE=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
MEASURE=1 GZIP=1 node test/workbench-browser.mjs "$TRIAL"
```

## Application and studies

The Notebook entry point is [src/index.mjs](src/index.mjs). Workbench
supplies the shell, account view, picker and rich editing actions when
[scripts/workbench/prepare.mjs](scripts/workbench/prepare.mjs) copies
this tree into a disposable host.

| Directory | Responsibility |
| --- | --- |
| [src/library.mjs](src/library.mjs) | Collection browsing, draft choice and navigation |
| [src/notebook](src/notebook) | Document, device recovery, Pod access, editor and writing surface |
| [src/blocks](src/blocks) | Type registry, RDF codecs, rich editor, Markdown editor, preview and styles |
| [src/history](src/history) | Local timeline, branch map, compaction, word comparison and recovery |
| [src/navigation](src/navigation) | Keyboard movement into and out of text and read-only views |
| [experiments](experiments) | Standalone calculation, field note, borrowing and knowledge centre studies |
| [test/workbench](test/workbench) | Checks run in the assembled host |

Run `npm run check` to test and build the standalone pages. Their
filenames stay the same. Both builds run the [source check](scripts/check-source.mjs)
before bundling. Experiments may import application modules. Keep
study fixtures, interaction policies and styles with their studies.
The [audit](.spiral/evidence/EVD-20261216-8K23W-156.md) records the
checks on the assembled application.

## Try the Muze knowledge centre

Run `npm run dev:navigation` with Node 24 and the dependencies installed
(`npm ci` in a fresh checkout). Open the [knowledge centre](http://127.0.0.1:4187/centre.html).
You can also open `dist/centre.html` offline after `npm run build`.

1. Start as Ada. Search for **save**. Three articles match in the
   title. Open one to see which checks explain the score. More matching
   words and then more matches in the title take priority over quality.
2. Return home and open **Review a dependency update** under **My review
   list**. Confirm it is up to date. Close it and check your list.
   Use the date in the header to advance six months. Look for it again.
3. Try **New article** with just a sentence. Find it by a distinctive
   word. Mark it as a favourite and add a title, topic or example.
   Check the version while saving or leave the review for later.
4. Switch from Ada to Ben or Liv. Each sees their own favourites and
   up to ten suggestions from their topic and their own writing.
   Postponing a reminder affects just that reader. Reviews of a
   revision are visible to everyone. Editing starts a new revision.
5. Under **Quality criteria**, choose one topic, change its checks
   or interval and save. Try the search again. Scores count fields
   and a current review. They cannot establish accuracy.

The 18 articles and three readers are fictional. Use sample material.
The trial runs in one browser with a shared simulated date starting
15 December 2026. **Advance** moves it forward for all readers.
The collection, rules and personal choices stay in local browser
storage when available. A draft can recover after reload in the same
tab. Use one tab at a time. Switching readers provides no privacy
boundary. Opening the file directly can use different storage from
the local server.

**History and reviews** lets you inspect earlier steps or download a
single Turtle notebook including all its versions and reviews. Open
it in the [borrowing study](#borrow-a-practice-in-the-browser) to read
the Markdown. That study has no review interface. There is no import
or sync in the centre.

## Borrow a practice in the browser

Run `npm run dev:navigation` with Node 24 and the dependencies installed
(`npm ci` in a fresh checkout). Open [Muze](http://127.0.0.1:4187/borrow.html).
For offline use, open `dist/borrow.html` directly after `npm run build`.
The page includes [four example files](experiments/borrow) and the reader.

[Compare the team copies](http://127.0.0.1:4187/borrow.html#view=compare)
to start at the fork. The teams changed four passages. Follow **Next
difference** to see where. On a phone, changed passages appear in
pairs and shared text appears once.

1. Choose **Muze example** and read **How we review a change**.
   Under **Related reading**, follow **The missing Wednesday**.
   A teacher changed the day of a museum visit. What did her
   colleague see?
2. Follow **When is a file really saved?**. Both files contain the
   exact review, so it opens once. Find **History** beside the
   document or use **History & compare** on a phone. Choose
   **Compare** beside the editor team's version to see its edits.
3. **Read A** or **Read B** opens that revision. Choose another step's
   **Compare** button to compare it with the one you are reading.
   **Compare copies** returns to the files' selections. **Full history**
   reveals earlier alternatives. **Individual files** lets you open
   a particular copy directly.
4. Choose **Start a project from here** on the revision you want to
   borrow. Change the title and substitute an example from your own
   work. **Save & download** writes a new Turtle notebook.
5. Rename the download and use **Open files** to open it alone.
   Inspect **History** and **Origin**. Use **Edit project** to keep
   working. **Muze example** brings the examples back into the list.
   Return to your project and follow **Original revision** again.

The examples illustrate one way to apply Muze's engineering principles.
The lesson planner, people and review are fictional. The editor shows
the Markdown. The reader recognises a leading `#` title, `##` subheadings,
paragraphs and single-line `>` quotations. Other markup stays plain
text. Related reading comes from the revision's RDF links.

**Open files** replaces the list. **Add files** keeps the files already
open. You can also try the three files from the command below. Links
only search the open files. The browser never follows a location hint
over the network. The examples and each command run use separate IDs.

Use sample text. Ada and Ben are invented authors. An open draft can
recover in this tab after reload when session storage works. Keep the
Turtle download for later. The download contains the project's retained
history, starting with the borrowed state. **Download full file** always
includes the entire open file, even when previewing an earlier step.
The combined history is only a view. No file inherits revisions from
a different copy. With more than two selections, the first two distinct
ones open together. Pick others in History. If two files disagree about
a revision's data, inspect them separately. Matching filenames or text
never establish shared history.

## Try the Muze Knowledge Centre experiment

Can a team take a practice from an earlier review and keep working
when the source is unavailable? Run this [standalone experiment](experiments/knowledge-centre.mjs)
from the repository with Node 24 and the development dependencies installed
(`npm ci` in a fresh checkout).

```sh
node experiments/knowledge-centre.mjs
```

Open the three Turtle files in the new temporary directory printed by
the command. Each run uses fresh identities and invented guidance.

| File | What to look for |
| --- | --- |
| `guidance.ttl` | Ada's three revisions. Follow `cn:current` to the latest and `cn:parent` back to the reviewed wording. |
| `project.ttl` | Ben starts from that review. The file reopens on its own with two local revisions. Ada wrote the first text. Ben adds an offline check. `cn:origin` points back to the exact source. |
| `muze.ttl` | The centre is a third notebook. Two links identify the guidance. Only the citation has `cn:at`. The third link points to Ben's work. |

The script moves and reopens the project before writing the other two
files. It supplies each target locally. No address is fetched. A live
link follows the supplied copy's current revision. Two copies can
disagree. A citation fails if its revision is missing.

This tests a [possible file format](design/roadmap/distribution.md#one-notebook-one-resource).
The vocabulary is experimental. The browser studies below still use
their own storage. The files include all local revisions, so use sample
text. A separate work copies the selected Markdown and supported links,
leaving unrelated statements and earlier steps at the source.

## Whose copy changes?

You work in your own copy. Sharing sends something for the other
writer to review. Each of you decides what to bring into your draft.

| I want to… | What to do | What changes |
| --- | --- | --- |
| Try a different count | Choose **Continue in my copy** on a shared revision. | You get a working copy. You can edit it without changing the original. |
| Ask about a count | Add a note on the shared count. In **Share**, choose **Question only…** and check the preview. | Saving a note keeps it local. Sending shares the question and its target. |
| Suggest one correction | Choose **Offer Cell…** and inspect the preview before sending. | The recipient gets the chosen part and any message you include. A prose part can contain several paragraphs. |
| See what someone proposed | Choose **Review & compare**. | The proposal appears in History. Your draft stays as it was. |
| Use one edit | Choose **Bring in… → Take this change → Apply change**. | A new step in your copy links back to the edit with a dashed line. |
| Tell someone how I resolved a question | Reopen **Share** and choose the reply or resolution on the incoming question. | Resolving in Notes records your decision locally. You choose what to send. |
| Keep working as the original evolves | [Review an update](#can-i-update-my-working-copy-and-keep-editing) in your working copy. | You decide how to combine changes. The other writer’s draft stays intact. |

**Before sending**, check the recipient and **Inspect exact data**.
If you applied a change by mistake, **Undo** returns to the previous
draft. Undo cannot recall a message you already sent. In this demo
both writers share one browser profile. Use sample data.

## How do I name an alternative?

Open **History** and choose **Add details** on the latest step of
the path you want to name. If the path is hidden, reveal it at the
point where it starts or in **Alternatives**. Give it a name like
“Count once”, explain “Ignore the return flight”, or use both.
Choose **Edit details** on the latest step to change or clear them.
The details start at the latest step and follow your next edits.
An earlier step keeps its original context. Making a different edit
after Undo starts a fresh alternative. To keep a particular step
through compaction, use **Make revision**.

When you share a snapshot or offer a correction, the preview shows
the relevant details. Clear **Include alternative details** to leave
them out of this delivery. Questions sent alone and responses omit
the details. Renaming an alternative leaves past deliveries unchanged.

**History → Exchange copies…** lists all retained details before
download, including hidden alternatives. When you import a copy,
your own wording wins if you both named the same step.

Steps appear by name or by what changed, such as **Cell B1 · 13**.
Two writers can use the same name. The notebook matches steps across
copies by UUID. The local links and UUIDs are visible in **Inspect
exact data** and in downloaded files.

## Can I share just one correction?

[Open Morning bird count](http://127.0.0.1:4187/navigation.html) with the
[local setup](#reconsider-an-edit-across-views). The
[shared review trial](.spiral/cycles/CYC-20261213-8K23W-73.md) uses two
simulated writers in one browser. Try a fresh browser profile with
sample data. The names and WebIDs are unverified. Anyone with access
to the profile can read both writers' drafts and all messages.

1. As Ada, change the Grey heron count to **13**. Choose **Share · Ada**,
   then **Share draft with Ben…**. Inspect the snapshot. **Share snapshot**
   sends just this state, including attribution. Use **Switch to Ben**.
2. In the inbox, **Continue in my copy**. Before editing, select the
   count of 13 and add a note asking “Did one heron fly back?” Save
   the note and close Notes. Change the Mallard count to **777** as a
   private experiment. Change the Grey heron count to **12**.
3. Choose **Share · Ben**. Under **Offer to Ada**, choose **With change…**
   on the question. Check **Inspect exact data** for 777. The offer
   includes the whole chosen cell and the question as plain text.
   **Question only…** omits the change. To offer a change without
   a saved question, choose the part below the optional message field.
   If your question is on B1 but only B2 changed, choose **Offer Cell B2…**
   and **Use a saved note** to copy just the question text onto B2.
   To keep the question on B1, send it separately with **Question only…**.
4. **Send offer** and **Switch to Ada**. Choose **Review & compare**.
   On a phone, close Notes to see the comparison. Look for Ben's 12
   and check that Ada's draft still says 13. Choose **Bring in…**
   and **Merge tracks**, then **Done**. Open Notes and resolve at the
   new step. With **Show resolved notes** on, follow the original,
   proposed and resolved versions. History credits Ben and Ada separately.
5. Replies and resolutions stay local until you share them. Return to
   **Share · Ada** and find Ben’s question in the inbox. Choose **Share
   resolution…** or **Share reply or resolution…**. Select a saved reply
   to edit its text, or write a new message. Check the resolution and
   the value independently. The value follows the selected step. Inspect
   the exact data, send and switch to Ben. His copy still has 777.
6. As Ben, try **Start separate work…**. Inspect the new notebook ID,
   founder and source. **My notebooks** lets you return to either
   version. A separate work keeps the history and paragraph identities.
   Private discussions stay with the earlier copy.

To try a conflict, change Ada's count to 14 before reviewing Ben's
offer. To test disclosure, change two paragraphs in one prose section.
Offering that section includes both paragraphs. A selected quote
narrows the question, while an offer sends a whole section, code block
or cell. **Exchange copies** in History still shares all retained steps.

The active writer and last open notebook per writer are local to the tab.
Saved drafts and inbox items survive reopening the page. A new tab
starts with Ada's original field notebook. To repeat the trial, choose
**Reset → Reset everything**. This clears both writers' notebooks,
copies, history, notes, messages and the resolved notes setting for
this demo in this browser. You start again as Ada. Downloaded files
and the separate calculation study are unaffected.

For offline use open the built navigation HTML file in Chrome.
Switching roles and resetting reload the document, so a hosted page
needs its server.

## Can I update my working copy and keep editing?

1. Follow the first two steps above. Leave Ben’s private Mallard count
   at **777**. In **Share · Ben**, switch to Ada.
2. As Ada, change the third count to **33**. To try a conflict, also
   change the Grey heron count to **16**. Use **Share · Ada** to share
   this new snapshot with Ben. Switch back to Ben.
3. In Ben’s working copy, **Updates from Ada** jumps to the inbox.
   **Review update** adds the snapshot to History and opens Compare.
   The draft stays put. **Done** lets you leave without applying anything.
4. Choose **Bring in…**. Where both writers changed the heron count,
   choose **Keep draft** for Ben’s 12 or **Use reference** for Ada’s 16.
   Select **Update my copy**, then **Done**. Check for 777 and 33. Edit
   another count, reload and look in History. Ben is still in the same
   copy. Undoing the update returns to his earlier draft.

The original writer chooses which snapshots to send. Updates identify
earlier snapshots shared on the same path. Unshared steps and messages
stay private. A missing shared base, a different path without that
base or **Start separate work** can prevent an update. A downloaded
full copy can still be reviewed through **History → Exchange copies…**.

For a single edit, try **Take this change → Apply change** in the
review. History draws a dashed line in the source colour. Select
**Took change from…** to find that step, even inside a hidden alternative.
**Taken into…** takes you back. A solid connector records a merge.
Neither action changes the other writer’s copy.

## Why did the count change?

[Open Morning bird count](http://127.0.0.1:4187/navigation.html) with the
[local setup](#reconsider-an-edit-across-views).
[Accepted private conversations trial](.spiral/evidence/ACC-20261213-8K23W-72.md).

Open **Notes** on a wide screen. Select “east bank” in the unchanged
opening paragraph, then choose **Add note** in the sidebar. The editor
quotes the selection. Save a question and scroll down the page. Click
the note to bring its marker and the highlighted words into view.
Click the marker to scroll back to the note in the sidebar. On a
phone, select the words first and tap the speech bubble with a plus
beside Notes. Tap the saved note to return to the passage.

1. Change the heron count to **13**. Choose **Add note**.
   Check the excerpt, ask “Did we count one twice?” and save.
2. Change the count to **12** with the sidebar still open.
   Reply “One bird circled back.” Post the reply and resolve at this step.
3. Check **Show resolved notes**. Choose **Original** and follow
   **Resolved**. Does the draft stay at 12? Go back to the draft
   and try Undo. Can you still find the reply?

The number beside Notes counts open discussions. Wide screens with
CSS anchor positioning show open notes beside their section or row.
**Show resolved notes** includes resolved discussions in both Notes
and the margin. The browser remembers this setting. Grey markers with
a check mark mean every discussion there is resolved.

If the words have changed or become ambiguous, the notebook points
to the surrounding part. If a split or join removed the paragraph,
the excerpt stays in Notes. Use **Original** to see the exact passage
while that version is still available.

The browser stores saved messages and excerpts locally with this notebook.
Anyone with access to that browser profile can read them. Reset and clearing
browser storage remove them. Document Undo and downloaded copies leave
them alone. Compaction asks whether to keep extra steps linked from
discussions. Keeping them includes those document versions in future
copies. Releasing them keeps the local messages and excerpts.

## Bring work from another version into your draft

[Open Morning bird count](http://127.0.0.1:4187/navigation.html) with the
[local setup](#reconsider-an-edit-across-views). Use the sample note.
[Accepted merge study](.spiral/cycles/CYC-20261213-8K23W-44.md).

**Take an edit.** Replace “east” with “west” in the opening sentence.
Undo. Replace “sunrise” with “noon”. Open **History**, expand the
alternative containing the west edit and choose **Compare → Bring in…**.
**Take this change** compares that step with its own parent. Check the proposed wording and choose
**Apply change**. Can you see “west bank just before noon”? Try Undo.
History records where the edit came from. Other work on that track
remains separate.

**Merge both tracks.** Start with 13 herons. Change the count to 4
and add a caption. Reopen the step with 13, change it to 5 and write
“Five herons landed.” in the closing paragraph. Compare with the other
track's caption step. Choose **Bring in… → Merge both tracks**.
Review the original count, your count and the reference. Choose one
or edit the proposed value. Inspect **Preview the whole note**. Does
the sentence still agree with the table? Check each choice, then cancel
or merge. Edits to the proposal stay private until you apply the result.

The new step has two parents. Undo follows the draft. In History, follow the
incoming colour up to the point where both tracks meet. When expanded,
the line starts at the circle of the step you merged. Hide the alternative
to see a square representing its hidden steps. A borrowed edit has a
source label only. On the read-only side you can visit both parents.
Try another edit on the other track and merge it.
Even a decision to keep the draft counts as having reviewed that change.
A full merge is a boundary for Undo only this. Compaction discards
connections. With no unique shared ancestor you decide each difference.

**Browse the map beside your note.** Choose **History → Keep open**.
On a phone, adjust the height with the slider. Choose **Preview** on a
merge. Try each arrow above the note to see what the two
parents contained. The violet marks show what the selected step changed
from its first parent. With focus on a Preview button, Up and Down visit
visible steps in the map. **Back to draft** resumes editing. **Reopen**
moves the draft to that step. **Compare** puts it beside the draft.

**Follow a paragraph.** In the opening or closing prose, press Enter
at an edge, then inside a sentence. Join two paragraphs by deleting the
break. Check the short IDs in History and try Undo and Redo. Shift+Enter
adds a line break within the same paragraph. A split or join creates
new identities. Try editing the old paragraph on another track.
When identities disagree, check the whole prose section in the preview.
You can choose a side, then edit that result before applying it.

**Exchange a copy.** Under **History → Exchange copies…** inspect the
download first. A copy includes the complete retained history, even
deleted text and hidden alternatives. Use only trusted synthetic notes.
Download a copy, then open it in a fresh browser profile with the
untouched example. Choose the file, **Review file → Open copy**.
Make different edits and mark revisions on both sides. Download the
edited copy from the second profile and review it in the first.
**Add to history & compare** saves the returned history locally while
leaving the draft in place. Canceling a later merge keeps those imported
steps. Use **Bring in…** to decide what to take. Try the same file again.

This standalone experiment uses a local JSON file up to 4 MiB. It
recognises copies by saved IDs, independent of file names or local
numbers. It does not authenticate the sender. The copy trial supports
bold, italic and underline. It refuses histories with links or other
unsupported markup. No upload or live synchronisation.

## Compare two versions while writing

Open [Morning bird count](http://127.0.0.1:4187/navigation.html) with
the [local setup below](#reconsider-an-edit-across-views). Use the sample
note. If you already have two alternatives, try **History → Compare** on a
step from the other alternative. You can also try this short experiment.

1. Change the first count to 13. Add “Thirteen herons landed.” to the
   closing paragraph. Open **History** and choose **Compare** on the
   current step. This holds that version still.
2. Change the count to 4. **Show differences** starts on. Check the
   full note. What would you correct? A left bar marks each changed
   paragraph, code note, caption or cell. Green highlights show different
   words and values in the draft and amber highlights show them in the
   reference. Try changing two words in one paragraph. Use **Next diff** to
   visit each changed part and read the first mismatch in the footer.
   Unchanged text can still need attention.
3. On a phone, switch between **Editing** and **Read-only** at the same
   row. On a wider screen read both versions together. Use the arrows
   to step through the read-only version. At a fork, choose a
   button for each path in turn. Its stripe matches the track in History.
   On a phone, comparing a different step with highlights on opens its
   read-only view when it has a parent.
4. Try Undo and Redo, then **Reopen** a step from a different path.
   Which version changed? Find **Current** and **Reference** in History.
   After compaction, use History to reach a disconnected revision.

**What did this step change?** On the read-only side, a violet double
bar and violet words show the edit from the selected step’s own parent.
A short summary above the note also shows removed text. Try stepping
back from a count edit to a caption edit. The caption comes into view
if needed, even if it matches the draft. **Next diff** still counts
only differences between the two displayed versions. Starting and
compacted notes have no parent to compare against.

The bar and excerpts also work when inline highlighting is unavailable
or a large replacement exceeds the word comparison limit. Word matches
do not establish which occurrence survived an edit.

Toggle **Show differences** to hide or restore the marks. Your choice
holds when switching references. **Done** or a reload ends comparison.
The next comparison starts with the marks on. Select any retained step
again in History. To keep it through compaction choose **Make revision** first.
[Accepted comparison study](.spiral/cycles/CYC-20261213-8K23W-29.md)

## Reconsider an edit across views

Open [Morning bird count](http://127.0.0.1:4187/navigation.html) after
running `npm ci` and `npm run dev:navigation`. For offline reloads open
[dist/navigation.html](dist/navigation.html) directly after building.
Use synthetic notes. Each location has its own draft and history in
browser storage. History can include deleted text. A reset clears both.

1. Change the first count from 2 to 13. Press Enter. Add “Thirteen herons.”
   to the last paragraph. Undo twice, then redo twice. Predict where the
   caret will go each time. Use the buttons, Ctrl or ⌘ + Z, and add Shift
   to redo. Try the code and caption too.
2. Open **History**. On the count change, choose **Undo only this**.
   What does the sentence claim now? You decide which related statements
   need review. A later change to the same cell, paragraph, code or
   caption blocks this shortcut. You can still reopen the whole note.
3. Undo that reversal and undo the sentence. Enter a different count.
   Reload. In History expand the other alternative to find the sentence. Choose
   **Make revision** and add an optional explanation. Check that the
   working draft stays put.
4. **Reopen** the sentence. Undo should take you to the count of 13
   before you wrote the sentence. Redo, then change the count again.
   Check the new edit's parent in History. Find and reopen the other
   count you left in step 3.
5. Try **Compact history…** and review what will survive. Confirm only
   if you can lose the remaining steps. Reload offline. Use **Alternatives**
   to show the saved revision and reopen it. Can you explain the two
   different counts?

**Reading alternatives.** Where edits diverge, each path gets its own colour, distinct
from the shared line below. A run of edits keeps one colour. Switching
paths leaves the colours in place. The leftmost line follows the selected
path, and a double circle marks your current position.

History starts with the path back to the beginning. It shows every
edit back to the nearest revision and forward along Redo. Earlier
revisions, forks and the start stay visible. Choose **Show 3 steps**
(or another count) to inspect an older stretch. With no earlier
revision you see the whole path. An undecided fork stays undecided.

- At a fork, tap the coloured button or use Enter or Space. The step
  count includes nested alternatives. Several alternatives from the same
  step share a button. It shows the remaining alternatives or folds
  them together when all are visible.
- Open **Alternatives** to check where each path starts and ends,
  and whether it is visible.
  The current path stays visible. Show a nested alternative to reveal its
  route too. Hiding a parent hides its descendants. After compaction
  look here for saved versions that no longer have a parent.
- Switch on **Full history** to see all retained work. Switch it off
  to restore your previous view, keeping an open reference visible.
  Hiding an alternative turns the switch off and leaves other paths
  open. Following a note, reference arrow or taken edit reveals its
  destination.
- Visibility choices last until reload or compaction. Hiding edits
  leaves them in the notebook and in full copies. **Compact history…**
  is a separate decision about what to keep.

[Accepted History trial](.spiral/cycles/CYC-20261214-8K23W-97.md)

Typing, Backspace and Delete at the same caret stay in one undo step
as long as each edit comes less than three seconds after the last.
Moving the caret, changing editors or pasting starts a separate step.
The note still saves each edit immediately. Each table cell edit is one
step and Escape cancels it.

Reopen moves to an existing step. Undo follows
its parent. Redo follows the selected path. On a different path it
follows a single continuation and stops at an undecided fork. Use History
to choose a path. Your next edit starts from the step you reopened.

Compaction keeps the entire current note and each marked note, including
formatting. Each retained state starts a separate history with no parent.
It discards other states, connections between paths and undo/redo steps. It
runs only on request. There is no backup or cross-tab merge. Copy edits
out before reloading if saving pauses.

[Accepted history study](.spiral/cycles/CYC-20261213-8K23W-18.md)

## Move through an editable document

The [navigation study](.spiral/cycles/CYC-20261212-N7ZGG-1.md) asks
whether prose, code, an illustration, its caption and an independently
written table feel like one document. Run `npm ci`, then
`npm run dev:navigation` and open [Morning bird count](http://127.0.0.1:4187/navigation.html).
For offline reloads open [dist/navigation.html](dist/navigation.html) directly
after building. Each location has its own local draft.

1. Click near the middle of the opening line. Predict which table cell
   you will reach. Press Down until you reach the final paragraph and
   Up to return. Try again near the left and right edges.
2. Start at the first character of the caption. Move up to the image,
   down to the caption and then into the table. Watch for skipped stops.
3. In a blue cell use arrows to move. Tap or click, or press Enter or F2,
   to edit the text in amber. Enter keeps your edit, Escape cancels it.
   Try moving across a wrapped row and filling the empty cell.
4. Edit the prose as well. Reload. Describe where the cursor felt right,
   where it surprised you and what you expected typing or Undo to do.

The example code never runs. The table stores plain text. Text selection
stays inside the active editor. Spreadsheet formulas and remote
providers remain future work. Use synthetic data. Copy your
edits before reloading if saving pauses.

## Keep that calculation working

This is the [first research experiment](design/roadmap/calculations.md#1-keep-that-calculation-working).
Can you turn a paragraph into a calculation and still recognise when its
assumptions change?

### Open the calculation study

Run `npm ci` and `npm run build` with Node.js and npm. Open
[dist/index.html](dist/index.html) in Chrome. You can take that single file
offline. For a local web address, `npm run dev` serves the build at
[127.0.0.1:4186](http://127.0.0.1:4186/). Use the file for disconnected
reloads. The server version needs the server when you reload.

Use synthetic notes. The page keeps one working note, its calculation and
saved trials in browser storage. Use the same browser profile and location
when returning. A moved file, another origin or cleared storage may leave
your trials unavailable. If saving pauses, copy your edits out before
reloading. There is no account, Pod, sync or backup.

### Try it before looking at the solution

1. Read the opening note. Predict the answer. Check what each blue number
   refers to. Decide whether to keep the prepared calculation or change it.
2. Add “20 visitors get in free.” Predict what should happen. Review the
   updated note and try to make the answer match your prediction.
3. Try 80 visitors without changing the note. Save a trial with a description
   of why the result changed. Return to the original estimate.
4. Reload offline. Change the price of a ticket. Remove the calculation
   and continue writing. Can you recover your trial?
5. Try a paragraph of your own with **Build by hand** and **Ask an AI**.
   Select just the relevant text first. With no selection the whole note
   is used. Inspect the brief before deciding whether to paste it into
   another tool. Paste only the assistant's JSON object back for review.
   You can decline a proposal or edit it before keeping the rule.

The in-page **Guide** has a hint. Record your predictions, any surprises,
where you needed the guide or another tool, and which route made the
calculation easier to explain. The study collects no feedback automatically.

### Keep the meaning attached

In the [current study](.spiral/cycles/CYC-20261212-8K23W-10.md),
try changing just “each” to “per pair of visitors” in the opening note.
Choose **Review updated note**. All three numbers survived. Does the
€250 preview still answer the question?

1. Select **pair** in the note. Choose **Give selection a value**,
   enter `visitorsPerTicket` and `2`, and confirm. Add a reason if useful.
2. Enter `visitors / visitorsPerTicket * ticket - printing` as the rule.
   Update the assumption. Keep the calculation and save a trial.
3. Choose the blue **2** to locate its source. Use **Give selection
   a value** again to revise or remove it. Try changing the word in
   the note to “group” instead. Review, then reopen the saved trial.
4. Try 121 visitors. What happens to someone who comes alone?

**Try the same interpretation with an assistant.** For the combined
example, include “20 visitors get in for free.” after the first sentence
and use “Tickets cost €5 per pair.” Name the interpretation `pair`.
Select the whole note, choose **Ask an AI**, then check **pair = 2**
under **Include in this brief**. Review and copy the new brief. A change
of choice gives it a new request ID. Earlier replies will be rejected.

The reply should give four names for 120, 20, 5 and 350. The formula can
also use `pair`, for example `(visitors - free) / pair * ticket - printing`.
Check for −€100 and follow the 2 back to the original word. Only confirmed
interpretations within the excerpt can be included. Reasons and what-if
values stay local. The checkboxes start clear for every request.

A second test uses just `5 5`. Choose **Build by hand**, rename the second
input to `price` and enter `price` as the rule. Delete the first digit
and space and review. Repeat from the original setup, this time deleting
the space and last digit. Which input is left?

Review follows surviving passages. Replacing a value, even with the same
text, can require reassigning its name. For example, after replacing 5
with 6, type `ticket` in the name field beside 6. Native undo, redo or
composition can invalidate all links. Check the names and the assumption
before keeping the reviewed rule. Working edit evidence is stored locally
and can include earlier wording until review and confirmation.

## Scope and checks

Use up to twelve plain numbers, with a decimal point or comma and no
thousands separators. Check the extracted values. The trial uses floating
point arithmetic, rounds displayed currency to two decimal places and
does no conversion. Keep one rule at a time. Save a trial before replacing
it. A trial keeps a copy of the entire note, including unselected text.

Run `npm run check` for arithmetic, proposals, passage tracking,
history, comparison, merging, copy exchange and the build.
Run `npm run test:browser` with Chrome installed. Set `CHROME` to the browser
executable if it differs from `/usr/bin/google-chrome`. Set `SHOTS` to an
existing directory to capture the test screens.

See the [accepted Spiral cycle](.spiral/cycles/CYC-20261212-8K23W-1.md)
and [project context](.spiral/project-context.md) for scope and evidence.
