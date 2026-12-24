# Naming, editing and validating values

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## When the editor uses a value

**Open question for a later cycle.** In the Style Guide, the Component
table defines the Inspector fields. The Type column draws its choices
from Types.Name. Neither table has to appear on the page. A writer
checking dependencies can miss both uses because the Inspector consumes
these definitions. Should Cobalt show them? Where could a writer see
which controls would change before editing or removing a definition?

## When a number gains a unit or type

[Maintainer decision](../../.spiral/sources/SRC-20261223-8K23W-536.md).
Bare numbers are useful in their own right. Allow writers to leave them
that way indefinitely. As soon as a writer adds a unit or type, check
every use, including indirect dependencies, and list errors and issues.

**Proposed trial.** Start with `work + 2` and `work + preparation`.
Give `work` the type `hours`. Show both affected expressions together.
Link each issue to its source, explain the incompatible operand and show
which totals are waiting on a correction. Give `preparation` the same
type and watch one issue clear. Leave the literal 2 alone until the
writer says what it means.

Include table formulas, form bindings and action arguments. Inspect
without running commands. Distinguish an incompatible use from one that
cannot yet be checked, such as a missing linked notebook or a dynamic
reference. Check dynamic uses again when they run.

## Can notebooks supply the types and rules?

[Maintainer direction](../../.spiral/sources/SRC-20261223-8K23W-537.md).
Start with a small core. Try building the following chain through
[linked capabilities](links.md#importing-capabilities-from-other-notebooks)
without adding financial knowledge to the editor.

- **Invoice** uses Money and states when a line amount becomes final.
- **Money** uses Decimal for amounts and defines currency rules.
- **Decimal** supplies decimal arithmetic and explicit rounding operations.

Can a writer choose Money once and use it without knowing about Decimal?
Let a curious reader follow a subtotal through each notebook to its
explanation, rules and working examples. Try using the same Money notebook
in a projection with a different rounding policy.

Keep an issued invoice, then change Decimal. Can the author see which
results would change before adopting the update? Try reopening offline
with and without the original dependencies. Flag missing rules and
preserve the issued amounts. Never silently fall back to bare numbers.

## When does rounding change the amount?

Try three amounts of €0.334. A projection keeps the precision, sums to
€1.002 and displays €1.00. An invoice with three stated net line amounts
of €0.33 must show a net line subtotal of €0.99. Changing display
precision alone must never change a calculation.

Try a Money type with decimal arithmetic and explicit exchange rates for
mixed currencies. Let the invoice template specify when an amount becomes
final. Can the reader trace a cent of difference to the applicable rule?

- [Peppol BIS Billing 3.0, BR-CO-10](https://docs.peppol.eu/poacc/billing/3.0/rules/ubl-tc434/BR-CO-10/)
  checks the sum of net line amounts. Distinguish this subtotal from
  the final amount payable.
- [Dutch VAT guidance](https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/zakelijk/btw/administratie_bijhouden/facturen_maken/btw-bedrag_afronden)
  permits rounding VAT per supply or on the total. Apply the chosen
  method consistently. Check the rules for each intended invoice context.

## Define a type while writing

[Maintainer direction, 23 December](../../.spiral/sources/SRC-20261223-8K23W-535.md).
Give a quantity a type that says what it means. The writer uses `hours`.
A whole number describes how to represent it. Even if `people` has the
same representation and limits, adding people to hours is an error.

**Proposed interaction.** Select 12 in “We expect 12 hours”, name the
value `workshopTime` and choose **Type → New type…**. Try a short form
that reads like a sentence, with an optional maximum left blank by default.

> **hours** is a **whole number** greater than **0** and at most **16**.
> I can add **hours** to **hours** and get **hours**.

Save once. Choose **hours** for `prepTime` and for the amount on the
[Add an hour button](editing.md#forms-in-the-floating-toolbar). Entering
1 in a field declared as hours creates a value of that type. A bare 1
in an expression stays a number. Never infer its type from the other
operand.

| Try with 12 hours of workshop time | Expected outcome |
| --- | --- |
| Add 4 hours of preparation | 16 hours, usable again as hours |
| Add the number 4 | Explain which operand needs hours |
| Add 4 people | Identify the incompatible types |
| Add 5 hours of preparation | Explain that 17 exceeds the example maximum |
| Enter 0, −1 or 1.5 hours | Keep the draft and explain the positive whole number rule |

Try the same rules in prose, a table column, a form and a console action.
Can the author follow an error to the type definition and correct it once?
Recheck dependent values after a rule changes. Preserve the definition
used by an earlier revision.

**Open questions.** If 16 is a limit on a single workshop, how does the
writer put it on that field while allowing a weekly total above 16?
How should the writer define a different result type for
`hours × hourlyRate → money`? Can two notebooks deliberately share a
type without treating unrelated definitions with the same name as equal?

## Which types can a named value have?

[Maintainer direction](../../.spiral/sources/SRC-20261217-8K23W-301.md).
Cycle 295 started with Number, Text and True/false. Explore these and
the following as representations for [writer-defined types](#define-a-type-while-writing).
Extend support to
[XML Schema datatypes](https://www.w3.org/TR/xmlschema11-2/#built-in-datatypes)
and internet-native values, including URLs and email addresses. Use
[JSONTag's types](https://github.com/muze-nl/jsontag/blob/efa8b44649a1cc31bbb41f71bf591ec97ce35701/README.md#settype)
for inspiration, including UUIDs, links, phone numbers and colours.

Try a date without a time zone, a meeting time, a timestamp and a
duration. Distinguish a calendar month from a fixed number of hours.
Keep exact decimals and large integers precise. Pair a monetary amount
with its currency and check what happens when currencies differ.

For each type, try entering and correcting it on a phone, using it in a
calculation and showing it in prose. Keep its meaning through History,
offline reload, linked reads and native RDF exchange. Check that changing
the display language preserves the value. Keep opening a URL or composing
an email an explicit action.

## Names and labels

[Maintainer correction during the design review](../../.spiral/sources/SRC-20261219-8K23W-388.md).
A name used in a program is a plain string. Apply JavaScript naming
rules to authored values, calculations, functions, table names, optional
row aliases, column names and local import aliases. A path such as
`$.sales[0].ticketPrice` contains separate names. A human label can be
rich text. A person's name or a day in a cell is data and may contain
spaces and punctuation.

**Proposed experiment.** Keep the column ID for history and references.
Store the rich label and a unique plain name for each authored column.
Offer the name through Inspector and autocomplete. Use it as the actual
record key so the reader can copy a working expression directly.

| Label | Proposed name in this table | Reason |
| --- | --- | --- |
| Empty first heading | `A` | Keep the current automatic name |
| Ticket **price** (€) | `ticketPrice` | Use visible words, ignore markup and punctuation |
| Ticket-price | `ticketPrice2` | Resolve a collision without changing its neighbour |
| 2026 sales | `_2026Sales` | A digit cannot start an identifier |
| Café | `café` | Keep valid Unicode letters |

Try deriving the name on completion of the first meaningful label edit.
Fall back to the next free automatic name for a symbol-only label. Keep
the name stable on reformatting, translation, clearing the label or
reordering. If the automatic letter is already used by a formula, keep
it and offer the derived name via explicit Rename. Include dynamic reads
in the risk assessment. A static scan cannot prove a letter is unused.
Compare with keeping the letter until the author explicitly names the
column. No per-keystroke rewrites or mandatory naming dialogs.

**Which JavaScript rule?** ECMAScript 2026 defines
[IdentifierName](https://tc39.es/ecma262/2026/multipage/ecmascript-language-lexical-grammar.html#sec-names-and-keywords)
for [dot access](https://tc39.es/ecma262/2026/multipage/ecmascript-language-expressions.html#sec-property-accessors).
[Standalone identifiers](https://tc39.es/ecma262/2026/multipage/ecmascript-language-expressions.html#sec-identifiers)
have additional restrictions. For instance, `row.class` is legal and
`const class = 1` is invalid. Try deriving names usable in both contexts
so destructuring also works. Compare `_class` with allowing `class` as a
property. Preserve valid dollar signs, underscores and Unicode names.
Treat length limits and uniqueness as Notebook policy. Keep arbitrary
keys in external records and calculated objects intact.

Test repeated labels, editing an existing column named A, explicit
overrides, Undo, shared views, reload and old files containing keys
with spaces. Compare direct inputs with imported data. Never silently
rename an existing key on read. See the [review findings](../independent-design-review.md#names-labels-and-values).

## Can I rename a value or function and keep its uses working?

[Deferred during cycle 295](../../.spiral/sources/SRC-20261217-8K23W-300.md).
Today renaming a function changes its definition and leaves existing
calls untouched. Try renaming a named number and a function from the
inspector. Can the writer check which uses will change and undo the
rename in one step? Explore repeated values, hidden code, direct calls,
literal reads and names built at runtime. Distinguish references to a
local name from a linked notebook's names and unrelated text.

## Autocomplete in calculations

[Future work](../../.spiral/sources/SRC-20261216-8K23W-219.md). Try suggesting
`hours` and `lastYear` when the writer types `$.`, then `total` after
`$.lastYear.`. Use only names the writer can already see offline and
avoid running code to look up suggestions. Can the writer pick a
name by touch or keyboard, dismiss the suggestions and finish typing a
new name without an automatic correction?

## Describe and validate a marked value

[Roadmap proposal, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-36.md).
Can the writer mark `120` in “We expect 120 visitors” as a value and
describe it later, even without a calculation? Give the marked value
a stable identity. Try defining a visitor count as a whole number
from 0 to 150 inclusive. Link the upper limit to the venue's capacity statement.
Allow other linked data too, such as a unit, a description or a source.
Can another view follow these links as the writer edits the number?
Check that editing a rule preserves unfamiliar statements.

- Change `120` to `151`. Explain that the count exceeds the limit of 150.
  Try `12.5` and `many`. Explain that the count needs a whole number.
- Keep what the writer typed. Can they find and understand the warning
  with a keyboard or screen reader without losing their place? Try both
  limits and correct the count to `135`. The warning should clear.
- Lower the limit to 130 without editing the note. Does the warning
  appear? Try Undo and an offline reload with the rules saved locally.

What should a dependent calculation show while the value is invalid?
Can the writer tell that case apart from a lost link to the passage?

## Check a column against another value in the row

[Weekend review](../../.spiral/sources/SRC-20261219-8K23W-398.md).
Let the author specify once that **free** needs a whole number from
zero through **visits** in the same row. Try this alongside the
[demo’s separate checks calculation](../../demos/README.md). Can the
writer leave the arithmetic alone? Try −1, 0, 12.5, 60 and 61 against
60 visits. Then lower visits to 11 while free is 12. Either count
could need correction. Show both values and link to both cells.

Keep the draft available for correction. An invalid entry must not
count as valid input, quietly become zero or leave an old total looking
current. Distinguish missing, invalid and unchecked with execution off.
Try the same edit from Inspector, a second view and a paste. Resolve
links by source identity after sorting or filtering. Check undo, offline
reload, keyboard focus and screen reader feedback. Compare with
[validation in prose](#describe-and-validate-a-marked-value).

## Edit one named value in several places

**[Maintainer direction, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-88.md).**
A named value belongs to the document. Editing it in one place updates
every representation. Removing a representation removes only that
occurrence, even where the writer first named the value. If a calculation
or another part of the document still uses it after the last occurrence
is gone, keep its identity and last value until the writer explicitly
removes the variable. They can show it again anywhere in the document.

**Try the ticket budget.** Ask the writer to predict what will change
before each step. Use 120 paying visitors and €350 printing costs.

1. In “Tickets cost €5 each”, name the price `ticket`. Show the same
   value in a *Price (€)* column and in a sentence in a *Notes* cell.
   Let the column decide whether a value fills each cell or sits within
   prose. Generate the € sign in the sentence and omit it in the price
   column. Check that the writer can edit the amount from all three places.
2. Change the price to 6 in the table. Both sentences should show €6
   and the budget should rise from €250 to €370. Remove the original
   sentence. Change the price to 7 in *Notes*. Check for 7 in *Price*
   and €490 in the budget.
3. Remove both remaining representations. Reload offline. Change the
   visitor count to 100. Does the budget recalculate to €350? Can the
   writer find `ticket` through the formula and insert it in a new
   paragraph, still worth €7, without retyping the price or repairing
   the formula? Try Undo and Redo.
4. Separately, try **Remove named value**. Can the writer see which
   calculations would be affected, cancel safely and recognise a
   missing input after deliberate removal? What should happen when a
   value has neither representations nor remaining uses?

**Can the writer tell what the next keystroke will change?** Try typing
at either edge of a value. Extend the value by default. Compare Escape,
an extra arrow press and a touch action for continuing the prose.
Try an underline or outline with optional shading during editing and
a way to reveal named values while reading. Check with a keyboard and
screen reader whether the current editing target is clear.

Backspace or Delete through the last digit should leave an empty,
editable value everywhere. Selecting a whole representation and deleting
it should warn before removal. Try a selection spanning prose and several
values too. Compare warning about invalid input with preventing it.
Can the writer finish typing a decimal, see what the other views show
during the edit and tell an empty value from zero or a missing variable?

**Compare the same task across tools.** Start with [Notion's typed
columns](https://www.notion.com/en-gb/help/database-properties),
[Observable's synchronised inputs](https://observablehq.com/@observablehq/synchronized-inputs)
and [Coda's personal and shared controls](https://help.coda.io/hc/en-us/articles/39555865536013-Canvas-control-basics).
Compare recognising text in [Potluck][potluck], linking structured
data in [Embark][embark] and varying an assumption in [Tangle](https://worrydream.com/Tangle/).
Record where each approach requires extra work. Can someone distinguish
editing a shared input from trying a private alternative? Compare with
[using the same passage twice](links.md#3-use-the-same-passage-in-two-places).

[potluck]: https://www.inkandswitch.com/potluck/
[embark]: https://www.inkandswitch.com/embark/
