# A view in Cobalt Notebook

Design proposal · 23 December 2026 · [Auke’s direction](../.spiral/sources/SRC-20261223-8K23W-550.md)
· [View experiments](roadmap/views.md#one-value-several-views)
· [System notebooks](roadmap/systems.md#write-cobalt-in-cobalt)

## The demo in one minute

Open [The €540 weekend](../demos/README.md). **Can we invite twelve
young people for free and still take €240 on Saturday?**

Show the original estimate and the revised offer as two large tickets.
The estimate has 60 people paying €4. In the offer, 48 pay €5 and 12
get in free. Each ticket has a clearly typeset price, paid and free
counts, and a strip of 60 places with the free places distinguished
by shape as well as colour. Keep the numbers as text. Stack the tickets
on a phone. Below them, a compact accounts table shows the weekend.

Choose **Invite one more guest**. One paid place becomes a free place.
The offer drops to €235 and the weekend to €535. The original estimate
stays fixed. Reset the private trial. Then show the author changing a
heading in just one table and following the button’s style back to its
working example in The DS.

The [existing exercise](../demos/README.md) changes the free count in
the sales table. The tickets and private command are proposed additions.
Use an explicit fixed estimate and bind the live ticket and accounts
to the same current result. The calculation owns all arithmetic.

## Keep the page when editing

[Auke’s observation](../.spiral/sources/SRC-20261223-8K23W-556.md)
sets a higher bar for the demo. In the paired trial the installed reader
supplies the tickets, layout and much of the wording. Edit replaces that
reader with the underlying blocks. Applying the same stylesheet in the
editor alone would still leave both tickets missing.

Proposed test for the next iteration. Open The DS beside the weekend,
scroll to the offer, then choose Edit. Keep both panes, the column widths,
line breaks, ticket geometry, colours, type and position. Only the focused
item should gain editing affordances. Change the introductory sentence
in place with Cobalt. Change the source behind a figure and watch the same
two tickets and accounts update. Undo the edit, reload and return to Read.
Repeat with a narrow viewport and keyboard. Compare screenshots and focus,
and check that the native notebook remembers the composition.

Explore one authored arrangement shared by Read and Edit. Let a placement
offer an editor for a writable value. For a calculated amount, offer a
route to its inputs or calculation. Keep source inspection explicitly
available. A reader’s experiment should remain private when switching
modes. Try a second notebook before treating this as a reusable design.

## Examples and reusable templates

[Authoring trial](../demos/README.md#author-the-buttons-article-in-cobalt) ·
[Auke’s distinction](../.spiral/sources/SRC-20261223-8K23W-559.md)

A button group demonstrates alternatives. Offering the whole group to an
author looking for a primary action would be misleading. Default to an
example. [Giving it a name](../.spiral/sources/SRC-20261223-8K23W-560.md)
makes it reusable. The guide can offer “Primary button” while the button
itself says “Continue”. Clearing the name withdraws the offer in that
revision. Earlier revisions retain their own names. Inserting a copy makes
an unnamed local example. Naming grants no access or execution rights.

The [component trial](../.spiral/sources/SRC-20261223-8K23W-567.md)
keeps the rendering in the article. Its heading and explanation are
ordinary notebook content. Enter opens the Inspector. Escape hides it and
returns to the rendering. Reopen to resume in the same field. Ctrl+Enter
switches focus and Ctrl+Space opens the same toolbar as a click. Docking
moves the contextual controls into a single slot.

HTML, CSS and JSON source editors share a row when space permits and stack
on a narrow screen. Tab indents, Shift+Tab outdents and boundary arrows
follow the visible order through headings, controls, source, dependency
groups and their open links. Continue up or down through the visible
component trail, including the headings of folded dependencies.
Enter or Space toggles a focused group or
editor heading. Folding a source preserves its selection and hides
the full-screen button. The blue outline belongs to the focused source.
The label and full-screen buttons each use the theme's keyboard focus ring.
Expand the component to keep the preview beside
the work, or expand one editor. A reserved line reports errors. The page shows the rendering.

Data accepts a JSON object or array. Bind fields such as `programme.title`
and lists such as `screenings` with SimplyFlow in a detached document.
Values in text fields are escaped. Preview scripts never run. Use at most
200 rows, 2,000 bound fields and 500,000 characters of repeated template
source and values. The shared example retains even unfinished source as
ordered RDF terms. Keep private material out of it.

Start with HTML and CSS. An empty Data editor stays hidden. When a field
or list needs data, **Create sample data** below HTML uses those bindings
to open a populated JSON editor. A component with data opens all three.
Clearing data while editing leaves the field open for replacement.
A dotted field creates nested objects. A list creates an array with one
example row. A field bound to `:value` makes that row a scalar. Unknown
scalar values start as empty strings. Multiple references to a path share
the same structure. A conflicting use of a path is an HTML error.
Generation is explicit and undoable. Existing JSON is checked on edit.
The first mismatch identifies the property or array index and explains
what is needed. Unused properties are allowed. The bindings do not specify
numeric ranges, dates or other domain rules.
[Generating HTML from JSON](roadmap/views.md#start-a-template-from-data)
is a separate future experiment.

Uses and Used by connect HTML classes to CSS selectors, custom properties
to their declarations, and commands to local functions. Style links are
static candidates across the loaded blocks. They do not predict the
cascade. Selecting a missing class in Edit appends an empty rule to the
current component's CSS and puts the caret inside it. Names that would
require CSS escapes remain unavailable. A missing command can create a named function with the SimplyFlow
signature in the Inspector. This grants no event handling authority.
Uses and Used by start folded with link counts. Show context follows Uses
recursively on the Inspector trail, leaving existing editors in place.
New dependencies appear as folded headings with their descendants visible.
Each source appears once per path identity. The traversal stops on loops.
Show context disappears when the trail is complete.
Expanded lists scroll with the Inspector. Open state lasts while the control
stays mounted. A local component keeps its editors. Pinned CSS and command
source appear along the same tracks. Unapproved linked source remains
unavailable. Dynamic inputs can be incomplete without an observed run.

Insert sample table is a shortcut on blank components. It inserts a separate component
with its own HTML, CSS and JSON and focuses Data. Inserting a named template
from a linked guide copies the HTML and sample data and keeps using the
guide's styles.

The native trial uses the same article in both modes. The next question
is how to attach an existing notebook command to one placement. The weekend
ticket composition still lives in the separate reader.

## What a view is

A **view** names a SimplyFlow HTML template for a particular kind of
value. It can link to a SimplyFlow component for behaviour. A **placement**
is one use of that view with a source and presentation choices. For
example, the accounts table and ticket comparison are two placements
bound to the same sales result. Two accounts tables could also use the
same view with different headings.

| Owner | What it keeps | Example |
| --- | --- | --- |
| Source | Value, stable field identities and available operations | Sales rows, free count and calculated takings |
| View definition | Expected fields, defaults, named template and optional component reference | Ticket expects day, price, paid and free counts |
| Placement | Source reference, view reference, field mapping and authored presentation overrides | Map the paid field to “Paying visitors” |
| Notebook | Selected stylesheets, order and author CSS | The DS plus a weekend theme |
| Reader session | Private input trials, current page, focus and open details | Inviting a thirteenth guest |

Keep links to reusable definitions at an identifiable revision. A
placement stores references and choices in the notebook’s native graph.
Rendered HTML, model results, handlers and focus are disposable. The
first trial can use built-in definitions while we test the boundaries.
Choose the persisted vocabulary after comparing the Table and Ticket cases.

## From value to interaction

1. **Insert.** Offer a compatible default for a value. A writer can
   change the view later or insert the Inspector’s view at the cursor.
   A simple template needs no component. Match fields by identity or
   explicit mapping. A heading is a label, never a lookup key.
2. **Display.** Bind the placement’s projected fields through SimplyFlow.
   Use escaped text for plain values. Give each list placement its own
   SimplyFlow model over the same source. Sorting, paging or filtering
   the accounts table leaves the tickets and totals alone. Make any
   subset that changes a total explicit in the calculation.
3. **Interact.** A template button invokes a component command. Pass
   the placement and stable row identity. The command resolves the
   permitted action for that input. In the demo the action changes the
   reader’s trial guest count. The ordinary calculation updates all consumers.
   Without that operation, show the ticket as information. Opening a
   view never invokes the action.
4. **Refresh.** Preserve placement identity across recomputation. Keep
   captions and formatting through a query comment or a no-op filter.
   If a required field disappears, identify it and offer remapping.
   Preserve the old mapping for Undo. Never guess from column position.
5. **Replace.** Keep authored choices separate from ephemeral state.
   On removal release subscriptions, models and handlers. Test switching
   views while an input is unfinished and returning focus by keyboard.
   Replacing a definition must never apply a half-entered value silently.

### SimplyFlow composition

The installed SimplyFlow 0.10.8 uses simplyflow-app 0.10.7. Its
`composeApp` combines component contributions into app-level maps.
`SimplyApp` installs templates and styles on its container. A component
is therefore shared by default. It does not create private placement
state or a security boundary.

For the first trial register each trusted component once in the host.
Use qualified template and command names. Reject an ambiguous name
before composition. Put distinct state under each placement identity.
Try two copies of Ticket and verify that one click runs one command
against the intended row even after sorting, replacing and undoing.
Use the existing command and action definitions. Avoid a second event
system or an app instance per row.

A linked component can contribute commands, actions, transformers and
other SimplyFlow facilities. Keep the source’s supported operations
explicit. Linking a notebook grants no authority to install its code.
Start with trusted built-ins. Test privileged components separately
through the [system notebook approval experiment](roadmap/systems.md#write-cobalt-in-cobalt).
Treat imported templates, command bindings and CSS as inputs requiring
[review](roadmap/security.md#when-working-on-a-sensitive-area). In safe
mode, or without a dependency offline, retain a readable built-in
representation and explain which enhancement is missing.

## The DS as a working style guide

The notebook author chooses CSS. The DS is our first choice for the
demo. Another author can use a different stylesheet or just their own
rules. Keep layout and visual choices out of the calculation.

Make **The DS** a notebook with sections for typography, colour,
spacing, buttons, forms, tables and responsive layouts. Each section
puts a short explanation, the actual CSS and a live specimen together.
Expose the ordered CSS as a named stylesheet that another notebook
can link to at a chosen revision. The specimens consume that same
stylesheet. Changing an example’s markup cannot change the exported CSS.

Start from the existing The DS distribution (local checkout a6c68ea,
package @muze-nl/theds 0.2.9). Import a known version into the guide,
retain its origin and keep the layer order. Avoid hand-maintained copies
in demo notebooks. For a first proof, change one button property in a
draft of the guide. Preview the specimen and the weekend’s real button.
An existing pinned report keeps its appearance until its author adopts
the revision. Undo restores the previous link.

The distribution includes a reset, global element rules and a remote
font import. Keep notebook styles within the document surface, away
from host controls and other notebooks. Use local fonts or fallbacks
in the offline demo. Verify the network log, keyboard focus, contrast,
phone layout, print and two adjacent notebooks with conflicting themes.
Test isolation before allowing arbitrary linked CSS. Decide how to
package the approved CSS and assets for standalone use without loading
the guide’s editor, examples or commands.

## Proposed sequence

1. **Reusable views.** Start with Table twice, then the ticket comparison.
   Prove the visual story with a small working The DS guide. Check cold
   opening and Edit on Library 02 alongside the demo.
2. **System notebooks.** Open the Table definition as a notebook. Edit,
   preview, explicitly adopt and undo a revision. Test missing components
   and recovery with extensions disabled.
3. **Forms and controls.** Let the writer add the guest control directly
   to the existing report and connect it to an action.
4. **Types and rules.** Try Money for the price and a whole-person count
   for attendance. Keep bare numbers useful.

After each trial ask a new reader to explain why both Saturday plans
earn the same amount. Can they test an alternative, tell whose copy changed
and find the calculation behind the result? Use their experience to
choose the next cycle. [Active reading](roadmap/links.md#keep-private-notes-on-any-notebook)
remains a separate research direction.
