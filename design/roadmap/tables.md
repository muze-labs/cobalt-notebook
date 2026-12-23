# Tables, cell explanations and data sources

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

For headings, captions and the query comment regression, see
[One value, several views](views.md#one-value-several-views).

## Lists and records as named values

[Maintainer question, 16 December 2026](../../.spiral/sources/SRC-20261216-8K23W-207.md).
Can the same **Name value** and **Insert value** actions work for a
list, a record or a list of records? Start with the
[ticket budget](calculations.md#1-keep-that-calculation-working).

[Try three ways of referring to Saturday’s price](../cobalt-familiar-conventions.md#let-the-writer-decide-what-stays-the-same).
Ask which price should follow the second row, which should follow a
named row and which should follow the day labelled Saturday. Have the
writer predict each result before inserting a row, moving it or editing
the day. Check again after reopening offline.

1. **List.** Write “We sold 60 tickets on Friday and 60 on Saturday.”
   Name the two counts together. Sum them in a calculation. Insert
   Saturday’s count in a second sentence, then put Saturday first.
   Does that sentence still follow Saturday? How would the writer
   refer to whichever day comes first instead?
2. **Record.** Give Friday a ticket count and a price. Show just its
   price in a sentence. Can the writer change the price there and see
   Friday’s revenue update? Try a missing price and a free ticket.
3. **List of records.** Give each day its own price. At €5 for Friday
   and €4 for Saturday the total is €540. Change Saturday to €5 and
   check for €600. Can a calculation return the two daily revenues
   as a list, with another calculation reading that list to get the total?

Try reordering on a phone and with a keyboard. Remove a row and compare
that with hiding one appearance in prose. Check warnings for dependent
calculations, Undo, offline reload and recovery from the named values
list. If another notebook needs only Friday’s price, can the reader grant
access to that field alone? Keep the interaction, formula syntax and
native RDF representation open until the examples are understood.

## From a document table to a spreadsheet

[Uninterrupted editing](../../.spiral/sources/SRC-20261219-8K23W-352.md).
Prefer immediate, reversible local edits. Check how often a writer has
to stop, answer a question or dismiss feedback. Can they undo one
complete action, recover its data and continue where they left off?
Keep transient feedback out of the document.

[Review of the first grid](../../.spiral/sources/SRC-20261219-8K23W-338.md).
For side-by-side content, offer [responsive columns](layout.md#page-layouts-and-linked-panes)
alongside Table in the insertion menu.

The first version shows generated identifiers, row indexes, type
selectors and resize commands even in a simple document. Try writing a
two-column quotation with no visible labels, adding totals and a named
row later, then sharing a clean quotation with a client. Can a reader
tell what they can edit? Can the author find the calculation again?

[Wrapping defaults](../../.spiral/sources/SRC-20261219-8K23W-344.md).
Wrap text in document tables. Switch wrapping off when entering a
spreadsheet or virtual table so rows can keep a predictable height.
Restore wrapping for document view and print. Verify that long values
remain accessible in the editor and that switching never truncates data.

## Table styles

[Roadmap request](../../.spiral/sources/SRC-20261220-THNM9-1.md#table-styles).
Try applying one style to Ticket sales and Paying visitors. Can the
writer change borders, spacing, heading emphasis and alignment together?
Compare the result on a phone and in print. Check that navigation,
editing and calculation cues stay legible in each style and disappear
from the printed page.

Compare progressive disclosure at the selected cell, quick presets for
document tables and spreadsheets, and a temporary spreadsheet editing
view independent of the published style. Try changing borders and headers
without changing tools, then exposing indexes and types without changing
the printed document or the view seen by another reader. Test whether
the first row is data or headings. Preserve every cell and its identity
throughout. Verify that a style change leaves references, permissions,
calculation results and the JavaScript data shape intact. Decide which
choices belong to the author, the current user or the active selection
after trying all three approaches on a phone and with the keyboard.

[Heading alignment follow-up](../../.spiral/sources/SRC-20261220-THNM9-1.md).
When a column’s values are right-aligned, align its heading to the
same edge. Check authored and computed tables during editing and in print.

## Can a report use another notebook’s table?

[Requested check](../../.spiral/sources/SRC-20261219-8K23W-355.md).
The link picker and reader currently support scalar inputs only. Expose a
named table as a read-only array of records through the same reviewed link,
including when its author hides the grid. Try a live local copy and a kept
revision. Preserve column keys, typed values and nulls. Make missing,
changed and revoked sources clear. Follow a total through Inspector to
the source rows and revision. Check the same result as a table and later
as an accessible bar chart with category and value columns. Keep the
choice of view in the report. Never require source code to run to read
an authored table.

## Inspect a calculated cell

[Accepted 20 December 2026](../../.spiral/evidence/ACC-20261220-THNM9-3.md) ·
[Decisions from the calculated column trial](../../.spiral/designs/DES-20261220-THNM9-2.md).
The weekend demo supports following an amount to a paid count and
the original sale. The remaining question is how to carry these
links across different notebooks and transformations.

[Adding Sunday](../../.spiral/evidence/EVD-20261219-8K23W-393.md#inspecting-a-successful-result)
worked. Can a reader also select a result cell and understand how that
particular figure was calculated? Try one rule per calculated column
applied to each source row. Adding Sunday should require no copying.

Select Saturday’s **amount** in the original demo. Show the rule,
including rounding, and the actual inputs in Inspector. Follow **48 paid**
in **48 × €5 = €240** to **60 visits − 12 free = 48 paid**. Follow either
count back to its source. Try the same path by touch and keyboard after
adding Sunday and changing the sort order. Can Back restore the cell?

Keep the link to the source row with the calculation. Friday and Saturday
can share an amount, and a view can move rows. For arbitrary JavaScript
that only supplies result values, open the producing calculation and
identify what is known. Never infer a source from matching numbers or
display position. Compare with entering formulas
directly in cells before introducing another calculation system.

The [editable analyser trial](../../demos/README.md#edit-how-the-calculation-is-explained)
passes the expression, column results and observed names to a local
function. Can a reader distinguish an authored explanation from evidence
of the exact reads of one invocation? Try branch-dependent calculations
before extending the trial to arbitrary expressions. Compare the cost of
carrying a local copy with linking to a reviewed, versioned notebook.

## How much checking does a calculation need?

[Question from the computed table trial](../../.spiral/sources/SRC-20261220-THNM9-1.md).
Run a copy of the weekend report without `$.checks` alongside the
original. Keep the same sales rows and change one thing at a time.
Try a blank free count, an explicit zero, more free seats than visits,
a missing price, a misspelled field and a function that throws.

For each, record the cell, the weekend total, the message and the
trace back to the source. Can a reader tell which figures are reliable,
find the responsible input or rule, correct it and see the result recover?
Check the printed report too. Include the [plausible €540 from a missing
count](../independent-design-review.md#two-saturdays-and-a-missing-number).
Ordinary JavaScript can produce a number without reporting a problem.

Compare no checks, a small shared function, the original rules and
[explicit types](../../.spiral/sources/SRC-20261220-THNM9-1.md). Today a
numeric cell accepts finite numbers and stores a blank as null.
Try [defining types](values.md#define-a-type-while-writing) for attendance
(a nonnegative whole count) and price (a nonnegative money amount). Can authors reuse those types in another report
without writing checks? Can they still enter an incomplete row, save it
offline and see which totals are waiting on it?

### Business rules and invariants

[Proposed for the same trial](../../.spiral/sources/SRC-20261220-THNM9-1.md).
Keep ordinary JavaScript arithmetic. Can an organiser write a rule in
the report and inspect it in the same way as a calculated figure?

- **Business rule.** Complimentary guests count towards attendance and
  pay nothing. Try changing the policy to half-price guest tickets.
  Which calculations and examples should change with it?
- **Invariant.** For every completed sales row, `free <= visits`.
  Compare a named assertion with a check inside a function. Enter 61
  free guests and 60 visits. Can the reader follow the failed assertion
  to both cells and see which totals it affects?
- **Independent example.** Keep the original Saturday case of 60 visits,
  12 free and €5 per ticket. Change the calculation to charge everyone.
  The counts still satisfy the invariant. Does the [kept example](../independent-design-review.md#2-make-an-example-outlive-a-calculation)
  reveal the unexpected €300 instead of €240?

[Future trial proposed by Auke](../../.spiral/sources/SRC-20261220-THNM9-1.md#declarative-checks).
Compare the existing issue function with a pattern using
[`@muze-nl/assert/core`](https://github.com/muze-nl/assert).
Try `issues(sale, saleRules)` so a failure leaves the row visible.
Name the reusable checks for counts and money separately from the rule
that free guests cannot exceed visits. Compare a blank count, zero,
61 free out of 60 and two failures in one row. Can the writer find
both operands in Inspector? In a local 0.7.0 trial the failure path
identified free. The numeric limit alone did not identify visits.
Check how the rule can expose both fields without duplicating it.

[Could the rules live in another notebook?](../../.spiral/sources/SRC-20261220-THNM9-1.md#a-notebook-for-business-rules)
Let two reports use the same ticket rules. Start at an invalid amount,
follow `$.valid` to the rule and its explanation, and return to the
offending sale. Can a reader tell which version each report used?
Try a policy change in the rules notebook while one report is offline.
Keep the decision and the explanation on the same approved version.
Distinguish unavailable rules from a sale that failed a rule.

Try entering the free count before attendance. Can the reader distinguish
a rule waiting for data from one that failed? Preserve unfinished work
offline. Ask when a violation should warn, withhold a result or prevent
a report being issued. Compare the explanations after Undo and reload.

## Typed table cells and inline calculations

[Maintainer proposal, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-313.md) ·
[A spreadsheet between paragraphs](../cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs)

Let a writer start with an ordinary table and add structure as they need
it. Give each column a default [value type](values.md#which-types-can-a-named-value-have)
that guides input, editing, formatting and alignment for its cells. A
writer can put a different type of value in an individual cell, or return
that cell to the column default. Try a currency column with a text note
in one cell, a zero amount in another and a third cell left empty. Can
the writer inspect each actual type and change the default without
silently losing existing values?

Type `=` in a cell to begin a calculation inline. Try editing the
expression in place, pressing Enter to show its result and reopening it
through the existing calculation Inspector. A compatible result can use
the column's default formatting. Keep the underlying calculation and
typed value available to other calculations and to appearances in prose.
Try entering literal text that begins with `=` as well.

Supply familiar functions within the existing JavaScript calculation
environment. In a table calculation, `col()` returns an ordinary array
of values above the current cell, including computed values. `row()`
does the same for cells to its left. Try optional start and end parameters
following JavaScript's slice conventions. `col(0, 3)` selects the first
three values from that column, within the preceding cells. Try selecting
a specific range by pointing, and inserting its corresponding expression.
Make the selected inputs visible in the Inspector.

Begin with `sum()`, `average()`, `min()`, `max()` and `count()`. The writer
can start with `=sum(col())`, then discover more general expressions such
as `=sum(col().filter(n => n > 100))`. Use ordinary JavaScript arrays
and functions throughout.

| Item | January | February | Total |
|---|---:|---:|---:|
| Hosting | 20 | 30 | 50 |
| Development | 100 | 150 | 250 |
| **Total** | **120** | **180** | **300** |

Set the three numeric columns to a money type in the same currency.
For this example, let `sum()` skip text labels. Enter `=sum(row())` in
each item's Total cell and `=sum(col())` at the foot of each numeric
column. Try making the row calculation a default expression for the
Total column so that a new item inherits it, and overriding it in the
bottom cell with the column sum. Removing an override restores the
default expression.

Ask the writer to add an item, change an amount and use the grand total
in a sentence. Check recalculation, especially after inserting or moving
rows and columns, and distinguish an empty amount, zero, text and a
failed calculation. Try the aggregate functions on these mixed values
and a range that would create a circular reference. Test whether the
writer understands which cells are included and which values are counted.
Check editing and selecting ranges with touch, keyboard and a screen
reader, as well as Undo, offline reload and the existing permission
rules for executing calculations. Keep range syntax, mixed-type aggregate
behaviour and inheritance details open until the trial is understood.

## Data-driven notebooks

**How far can someone go from writing about a problem to making a reusable
business tool, without having to decide when they started developing software?**

[Maintainer direction, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-234.md) ·
[Full proposal and five experiments](../cobalt-data-driven-notebooks.md)

Start with the [two days of ticket sales](#lists-and-records-as-named-values).
Let an organiser add a day, distinguish a missing price from a free
ticket and put the daily totals in a [view](views.md#how-should-a-value-appear).
Can another organiser use the report for their own event without having
to understand the query? Can they inspect and change the rule if they want to?

Follow the report in three directions.

- **Can a second organiser borrow it?** Try the [same method at another
  event](distribution.md#use-learn-and-borrow). Change the rule for free entry and
  explain the result to a colleague.
- **Can it use data people already have?** Compare a named collection
  with an IndexedDB index and independently try an existing SQLite file
  read-only. Test replacing the file next month. Keep database downloads
  optional. Use JAQT’s semantics review to decide which queries can safely
  run against an index or in SQLite.
- **Can we explain a changed figure?** Change the data and the method
  independently. [Compare the four results](../cobalt-data-driven-notebooks.md#4-keep-a-result-working-across-revisions).
  Can the reader recover the report as delivered, tell which inputs are
  still available and share the method without disclosing customer records?

Keep the choice of engine open. Take questions about sales and paid
maintenance to the later [commercialisation study](publishing.md#commercialisation).

## Can a notebook query a service I approve?

[Maintainer question, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-251.md)

An SLO team is drafting a new curriculum. Let a writer choose an education
level and a subject, find existing goals in the [SLO curriculum
portal](https://opendata.slo.nl/curriculum/) and reuse selected goals with
their original identifiers and wording. Can a colleague see which goals
came from SLO, which the team adapted and what changed since their review?

Try a **manifest of requested capabilities**. Before any connection,
let a reader see the purpose, who will receive the request, the exact
addresses and operations, what leaves the notebook and which code can use
the result. Start with a human-readable request such as

> **Read curriculum goals from SLO**
> Download the list of goals from opendata.slo.nl and filter it here.
> SLO receives no draft wording or reviewer notes.
> Show request details
>
> Allow once · Remember for this notebook · Continue offline

1. **Check the request against the service.** The [SLO Curriculum API
   v1 guide](https://opendata.slo.nl/curriculum/api/) describes registration
   and an API key for programmatic JSON access. Verify the supported
   endpoints, browser access, terms and limits. Try a read of
   `https://opendata.slo.nl/curriculum/api/v1/kerndoel/` with local
   filtering. Compare a narrower server query if supported. Show the
   actual outgoing fields for each option. Can an SLO account be connected
   through the host without giving the key to notebook code, files,
   history or recipients?
2. **Test what an address actually permits.** Even a read can send
   private text in a query. Compare a fixed download with an operation
   that accepts only known curriculum identifiers. Have the host enforce
   the reviewed request through its configured client. Try an unexpected
   parameter, another path, a redirect and a linked function trying to
   send the draft. Check that refusal makes no request. Keep running code,
   reading other notebooks, querying SLO and submitting changes separate.
3. **Borrow, refresh and revoke.** Keep the grant local. Try sharing a
   copy, a changed address, a new library and a broader request. Inspect
   past requests and revoke access before the next refresh. Test a failed
   sign-in, a slow connection and an unavailable source. Preserve the
   draft and identify the last usable version, retrieval date and missing
   data. Where reuse permits, compare an offline snapshot with live results
   and review upstream changes before replacing accepted wording.

**Decision.** Can a curriculum writer reuse a goal without copying it by
hand, explain precisely what was disclosed and reproduce a review offline?
Can another team borrow the query without inheriting credentials or grants?
Connect this trial to [data-driven notebooks](#data-driven-notebooks),
[execution permissions](systems.md#programming-with-system-notebooks) and
[the lesson review](collaboration.md#why-did-the-same-lesson-get-a-different-review).
