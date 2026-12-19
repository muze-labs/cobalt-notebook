# What does €540 mean?

**Cobalt Notebook · Independent design review · 19 December 2026**

*Decision for the next demo.* Write an event report in which Saturday's
price changes, twelve people get in free, and the total stays exactly the
same. Keep the two versions. Can the report explain why? Then remove a
single figure and see whether the report is still willing to make the claim.

This is my recommendation for the next cycle. It exercises writing,
calculation, inspection and history together. A writer can make the first
version with the table and calculation tools we already have. The most
interesting failure I found produces a perfectly plausible answer.

[Scope and reproducible evidence](../.spiral/evidence/EVD-20261219-8K23W-387.md)
· [Demo proposals](#three-demos-in-order) · [Roadmap](research-roadmap.md)

## Two Saturdays and a missing number

Friday contributes €300 throughout. The organiser counts everybody at
the door, including guests. All paying visitors pay the same price each
day. There are no refunds. The figures below are synthetic.

| Saturday | Admitted | Free | Paid | Price | Saturday receipts | Weekend |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Estimate | 60 | 0 | 60 | €4 | €240 | €540 |
| Revised | 60 | 12 | 48 | €5 | €240 | €540 |
| Count missing | 60 | ? | ? | €5 | ? | ? |

A reviewer can agree with both totals and still miss a major change in
what happened. In the first version, every visitor paid. In the second,
one in five got in free. A sentence saying “Everyone paid” can survive
both a green test of the total and an accurate diff of that sentence.

**I ran the calculation in the accepted Notebook engine.** With a missing
count, subtracting `free` from `tickets` treats the blank numeric cell
(`null`) as zero. The third row gives €600. With the €4 price, the same
mistake gives our familiar €540. The engine is executing ordinary
JavaScript correctly. Only the organiser can say whether a blank means
none, unknown, or a count still to come.

There is a second trap. The [earlier design example](cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs)
looks for `row.day === "Saturday"`. That returned no result. Editable
text cells are rich objects even without formatting. The following three
questions gave different answers in the same engine.

| Which price? | Expression | After swapping the rows | After also renaming Saturday to Sunday |
| --- | --- | ---: | ---: |
| Second entry | `$.sales[1].price` | €5 | €5 |
| Entry previously named saturday | `$.saturday.price` | €4 | €4 |
| First entry currently labelled Saturday | `$.sales.find(r => String(r.day) === "Saturday")?.price` | €4 | No result |

The lookup trial used the €4 row. The alias survives renaming the day.
A label search also has to deal with two Saturdays. Choosing a cell by
pointing cannot establish which question the writer meant.

### The smallest useful change is in the report

I tried a calculation called `breakdown` on a table called `sales`.
The example varies only the free count. It assumes valid attendance and
prices. It illustrates the decision about that field alone.

```js
return $.sales.map(r => {
  const known = r.free !== null
  const paid = known ? r.tickets - r.free : null
  return {day: String(r.day), paid, price: r.price,
    amount: known ? paid * r.price : null}
})
```

Show that result as a table. Use it as the input to the figure in the
opening sentence.

```js
const rows = $.breakdown
const gap = rows.find(r => r.amount === null)
if (gap) return gap.day + ": missing free count"
return rows.reduce((n, r) => n + r.amount, 0)
```

The second calculation returned 540 and then “Saturday: missing free
count”. Give the whole result space in the sentence, for example
“Weekend report — [result]”. Check both wordings on paper. In the
demo, try separate status and amount if another calculation must consume
the number. A message masquerading as a number can corrupt the next sum.

This table does three jobs. It explains the conclusion, supplies its
actual inputs and gives the reader a place to try a counterexample by
editing the source. It cannot drift away from the total as a separately
maintained illustration could. It can still encode a wrong rule. Keep
one independently worked example alongside it.

**Decision.** Try this before adding formula tracing inside every cell.
The current execution trace reported the same two-row source in every
case. Inspecting which table ran and seeing how Saturday contributed
answer different questions. If repeated reports need the same missing
value checks, compare an ordinary reusable function with a typed column
constraint. Leave JavaScript's arithmetic alone.

## What earlier attempts change about the design

### 1. Start with a disagreement a writer can express

[VisiCalc’s manual](https://bitsavers.computerhistory.org/pdf/visicorp/apple2/10911-2212_VisiCalc_Apple_II_Jan82.pdf#page=21)
makes position an address. [Soulver](https://documentation.soulver.app/documentation/line-references)
lets one answer refer to another line and follow its changes.
[Potluck](https://www.inkandswitch.com/potluck/) explored recognising
structure in prose. Its authors found personal conventions easier to parse
than pasted material and found that addressing several independent inputs
could become tedious. Our early [passage study](../.spiral/evidence/EVD-20261212-8K23W-14.md)
also found cases where an edit could lose identity.

Keep the ability to start anywhere. Let pointing offer a concrete
expression with its current answer. Test it by moving the row. If a reader
expects it to follow a particular entry, offer the named row then. A
predicted lookup is a suggestion. Silently rewriting existing expressions
to match a guess would change their meaning.

### Names, labels and values

[Auke revised the earlier editing rule](../.spiral/sources/SRC-20261219-8K23W-388.md)
during review. Use rich text for a column label such as **Ticket price**
(€). Derive a plain JavaScript name such as `ticketPrice` for the
calculation `$.sales[0].ticketPrice`. The column's persistent identity
is independent of both. Today changing the label changes the key, even
when that makes dot access impossible. The [naming experiment](research-roadmap.md#names-and-labels)
would separate these decisions.

This leaves a separate question about **cell values**. Giving the column
a valid name makes `row.day` work. It does not change the type of the
Saturday inside it. Compare a plain string column for days and personal
names with a rich text column for descriptions. Both may have rich
headings. Do not apply identifier restrictions to the contents.

Formatting a day name is valuable while writing. It also introduces a
JavaScript object into a comparison that looks like a string comparison.
First show a working `String(r.day)` example where a writer inspects the
cell. Compare that with a plain record projection for calculation and
explicit access to the fragment when formatting matters. A projection
loses information unless the original is still addressable. Try sorting,
duplicate labels and a formatted link before changing the default.

### 2. Make an example outlive a calculation

In [Tinker](https://ijcai.org/proceedings/1981/207), Henry Lieberman
constructed procedures by working through concrete examples. In
[Forms/3](https://web.engr.oregonstate.edu/~burnett/Reprints/icse03-assertions.pdf),
Burnett and colleagues investigated how spreadsheet authors reason with
assertions. [Glamorous Toolkit](https://book.gtoolkit.com/rules-for-moldable-development-for-glamoro-3bpjoc3wh9imftaigkvwdrvxy)
lets an executable example return something that can itself be inspected.

Bret Victor's [Explorable Explanations](https://worrydream.com/ExplorableExplanations/)
gives a reader control of assumptions within an argument.
[Learnable Programming](https://worrydream.com/LearnableProgramming/)
goes further into the computation, showing intermediate behaviour.
For our organiser the useful intermediate unit is one day's contribution.
A step through each iteration of JavaScript would impose another lesson.

Combine these ideas with the visitor 121 proposal from the local literate programming draft.
The sentence *For 121 visitors we need 61 pair tickets* can be the
explanation, a prediction and a check of a borrowed rule. At 120 visitors
both rounding down and rounding up work. At 121 they disagree. Deciding
how to charge the last visitor remains a human decision.

Start with ordinary prose stating the expectation and an independently
computed answer beside it. Try a small table of cases only when a second
case arrives. A live reference on both sides would make the check agree
even after a mistake. That failure would justify a distinct way to keep
an expected answer fixed. It does not yet justify a test framework.

### 3. Let readers try something without editing the shared source

[Coda](https://help.coda.io/hc/en-us/articles/39555967334925-Overview-Filtering-tables)
shares data among connected views while [controls can be personal or
collaborative](https://help.coda.io/hc/en-us/articles/39555881969933-Filter-tables-via-controls).
[Excel scenarios](https://support.microsoft.com/en-us/excel/switch-between-various-sets-of-values-by-using-scenarios)
save sets of substituted inputs. [Ink & Switch’s Patchwork](https://www.inkandswitch.com/patchwork/notebook/2024-version-control/)
explores independent branches. [Upwelling](https://www.inkandswitch.com/upwelling/)
shows why writers care about who can see unfinished changes.

We have an unusually useful comparison already. The [first budget
study](../.spiral/evidence/EVD-20261212-8K23W-6.md) could try 80 visitors,
keep the alternative and reopen the original. Today's shared table lets
an author correct one appearance and change them all. [Pod sync](../README.md#when-does-my-work-sync)
can send that change before Undo. A branch kept inside the same shared
file is also visible to its readers. History supports recovery. It cannot
recall a disclosed edit.

For the quotation demo compare three ways of trying a rate. Edit and
undo in a disposable local copy. Borrow a separate copy. Sketch a temporary
input shown beside the original. The last option is worth building only if
the first two lose the comparison or force unnecessary copying. A temporary
answer must identify its assumptions, be excluded from a normal save and
have an unambiguous exit. Keep drafts and existing permissions intact.

### 4. Ask what should stay fixed when the work moves

[Ted Nelson’s account of transclusion](https://xanadu.com/transclusion/)
ties reused material to its context. [Hypothesis](https://web.hypothes.is/blog/fuzzy-anchoring/)
describes finding a changed passage through surrounding text.
[Peritext](https://www.inkandswitch.com/peritext/) handles concurrent
formatting using character identity. Finding corresponding text, preserving
emphasis and deciding whether an earlier objection still applies are
three different achievements.

Try two identical sentences about Wednesday. Correct one to Thursday.
A live itinerary should show Thursday. A reviewer's quotation should
still show Wednesday and the wording challenged at the time. A note
about the other Wednesday should stay there. If the evidence cannot
distinguish them, leave the target unresolved and retain the quoted text.

The same choice arises for code. [Observable’s import documentation](https://observablehq.com/documentation/notebooks/imports)
describes version locking across workspaces. [marimo](https://docs.marimo.io/guides/reactivity/)
can mark dependent cells stale until someone runs them. Cobalt already
distinguishes a selected edition, a local recorded result and permission
to run. A [recorded result](../src/calculation/records.mjs) belongs to a
copy on a device and matching inputs and rules. A fresh reader cannot
rely on getting it from a kept revision. A published statement needs
its own readable evidence if the recipient cannot run the notebook.

A useful design question across all three demos is **what should follow
edits, what was true at the time, and what am I only trying?** Ask at
the action where the answers diverge. Inserting a named table can keep
its live behaviour. Quoting a decision should preserve the wording.
Trying a new price should leave the source alone. Do not introduce a
three-way dialog on every insertion.

## The programmer's task

Imagine an organiser who wants a list of the evenings with incomplete
counts. A second organiser wants only sold-out evenings. A third wants
to click an evening and edit the source. Should we add three blocks?

[Embark](https://www.inkandswitch.com/embark/) tried connecting widgets.
Its authors found themselves keeping separate notes to preserve their
reasoning. They shifted the centre of the work to an outline with data,
computations and views. They also report a real limit. A map knew what
a location looked like because its authors knew the implicit schema.
A contributor would need that knowledge made explicit.

Apply the [binding time question from Programming for Wizards](https://github.com/poef/programming-for-wizards/tree/0a517b3265caaf413fd8a38655d51514b9cffb14/content/chapters)
to our [block registry](../src/blocks/block-types.mjs). Which choice
actually has to be made by the editor's author?

| Approach | What it buys | What would exhaust it |
| --- | --- | --- |
| Write a calculation and choose Table | Both lists can be ordinary filtered arrays. No new editor, download or storage format. | The result is a snapshot for display. It provides no safe way to infer where to write. |
| Let a view point back to a named source entry | Open the existing source editor and keep a single Undo path. Try a prose link or Inspector first. | Grouped rows can represent many inputs. Some rows come from code or a read-only source. |
| Create an editable block | Appropriate when the interaction itself needs new selection, editing or navigation behaviour, such as a seating plan. | Extending every block with every possible capability makes the smallest contribution expensive. |

**My proposed test for reuse.** Build the incomplete-count list in the
report. Then use the same presentation for unresolved lesson objectives
in the third demo. If we have to edit the host to make the second list
readable, document exactly what was missing. Only try write-back when
the destination is unambiguous and already editable. For an aggregate,
open the contributing records. Never guess from a displayed row number.

The distinction also matters for sidebars. A History app can own filters
and browsing position while the document owns the timeline and Undo.
A selected comparison can stay personal. An explanation worth preserving
belongs in the notebook. Close the History app. Can the reader still
understand the result? Compare this with the existing [Workbench embedded
views proposal](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/design/solid-workbench-embedded-app-views-design.md).
A separate mount alone provides no isolation for untrusted code.

## What I would change in our own thinking

| Choice | Benefit worth keeping | Cost or lost possibility | Smaller experiment |
| --- | --- | --- | --- |
| Auke's preference for a clean page and a comprehensive Inspector | A client can read a quotation without operating the editor. | A reader can also miss a qualification essential to the conclusion. | Put the caveat in the sentence. Move reproducible detail into a small computed table. Leave implementation in Inspector. |
| My tendency to solve each request with another command | A direct route to a specific operation. | More places to look and different controls for the same table. | Use the same edit action from the result and Inspector. Compare how often the author has to navigate back to find the source. |
| Our emphasis on fluent editing and easy Undo | Low interruption for reversible local work. | An unseen second placement can change or an edit can sync. | On selection show where a change will appear. Preserve fast edits. Try a private copy for exploration. |
| Our assumption that complete History teaches how to build a tool | It preserves false starts that a polished tutorial omits. | A timeline records activity, often without a reason. | Keep one intermediate revision with a failed example and one sentence about the decision. Compare with replaying the entire sequence. |
| Our interest in AI-generated tools | It may lower the cost of the first formula. | A plausible wrong assumption can spread to every view. | Give a proposed rule the 120 and 121 cases before accepting it. Ask which outcome the organiser intended. Keep the synthetic example usable without the assistant. |

### How this changes Claude's priorities

[Claude’s review](claude-notebook-architecture-review.md) is a useful
engineering assessment. I read it before doing this study. These are my
own checks and judgements, with that influence acknowledged.

- **Agree about a single definition.** [Current code](../src/calculation/catalogue.mjs)
  reconciles occurrences and retains hidden definitions on the title.
  CYC329 shows that several placements can share edits. A shared definition
  still cannot decide whether a statement is historical. Try the three
  uses above before generalising the storage model.
- **Split the inline experiment.** A computed result already behaves like
  one object. An author can edit digits inside a named number and format
  part of it. [Storage preserves both ranges](../src/calculation/storage.mjs).
  Test one read-only result first. Reject any simplification that breaks
  editing a digit, adjacent references, plain-text copy or spoken output.
- **Defer panel extraction and host replacement.** The pinned
  [host assembly](../scripts/workbench/prepare.mjs) makes host upgrades
  fragile. A change to Workbench main alone cannot move the pin. Log
  actual patch maintenance separately from difficulty authoring a demo.
  Test a lazy History component against a separately mounted SimplyFlow
  app before introducing a shared store abstraction.
- **Keep distinct permissions and evidence.** The [linked rate example](../README.md#try-a-linked-function)
  changes from 200 to 300 depending on whose rate the function reads.
  A single approval would obscure that distinction. Review an update
  against the last approved edition. Keep inspecting, running, reading
  the caller and applying an edit separate.
- **Measure serialization before changing libraries.** [StateGraph](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/packages/solid-app-data/src/state-rdf.mjs)
  imports the [OLDM backend](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/packages/solid-app-data/src/oldm.mjs).
  Reducing extra parse and write passes is plausible. Removing OLDM
  by adopting that interface is not. Keep reporting the full graph
  alongside first edit and offline cost. The [accepted baseline](../.spiral/evidence/EVD-20261219-8K23W-332.md)
  is 377,000 bytes gzip including the callback, above the 200,000 advisory.

## Three demos in order

These are proposed authoring exercises. None requires recruiting anyone.
Start each with a blank page. Keep the real history, including one wrong
turn. Record any time the author has to change Notebook itself.

1. **The €540 weekend.** Highest priority. The arithmetic, lookup failures
   and working alternative are reproducible now. Write a short report
   with the two Saturdays, then break it with the blank count. Make the
   explanation available through ordinary text and Table. Check a fresh
   copy with code off. If the essential claim disappears, try a dated,
   explicitly authored statement alongside the live calculation. Do not
   silently substitute an old result. A successful demo distinguishes the
   two equal totals and refuses the unsupported third one.
2. **A quotation I can question.** A letter with a rate, hours and a named
   fee. Quote the offered amount in a decision paragraph. Try a lower
   rate in a borrowed copy, then correct the source rate in two locations.
   Inspect both files and print the letter. The offered amount must remain
   identifiable, the experiment must stay out of the original and the
   corrected live amount must agree everywhere. A separate copy may
   suffice. Only consider a new trial interaction after that comparison.
3. **Which Wednesday?** A curriculum proposal and a review note drawing
   on [the existing borrowing study](../README.md#borrow-a-practice-in-the-browser).
   Use synthetic objectives and two identical visit dates. Change one,
   retain the earlier objection and show the outstanding objectives.
   Try the filtered list from demo one. Compare a quotation and a link
   to a kept revision with the proposed live passage. Leave a missing
   target unresolved. This tests the same ideas on words, where a total
   cannot tell us whether we succeeded. Defer a live curriculum service.

**Trade-offs.** The first demo is inexpensive and readily reversible.
The second probes a high-consequence disclosure risk with existing
copies before we design more state. The third is the strongest challenge
to generality and has the least implementation evidence. Stop at a
worked mock-up wherever a proposed interaction is missing. Label it.

For each, start at phone width, then work entirely by keyboard. Check
that the question, source, answer and missing-data explanation make
sense in reading order without colour, hover or a second pane. Try the
fresh copy before a first run, then a warmed offline reload. Compare
Undo with the kept revision and inspect exactly what a borrowed copy
contains. Record the cost of first edit and first useful result separately.
A keyboard script cannot establish screen-reader usability.

**What would change my recommendation?** If the existing report already
answers all three questions with ordinary text, linked revisions and a
small calculation, keep the example and skip the new feature. If the
same unresolved choice recurs in independent demos, take that evidence
to the [architecture review](research-roadmap.md#architecture-review-after-the-working-demo).
The measure of progress here is how much a notebook author can explain
and change without asking us to extend the editor.
