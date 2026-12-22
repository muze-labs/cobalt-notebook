# Data-driven notebooks

> How far can someone go from writing about a problem to making a reusable business tool, without having to decide when they started developing software?

*Research proposal · 17 December 2026 · Companion to the [Cobalt Notebook research roadmap](roadmap/tables.md#data-driven-notebooks)*

Adapted from the [maintainer’s proposal and
discussion](../.spiral/sources/SRC-20261217-8K23W-234.md).
First ask whether people can use a notebook, learn how it works and
borrow a method for their own purposes. The [later commercialisation
study](cobalt-commercialisation.md) takes up sales and maintenance once
we have [evidence from readers](roadmap/distribution.md#use-learn-and-borrow).

## Motivation

Cobalt already explores how a writer can turn a number in prose into a named
value, use it in a calculation, and keep the result working as the notebook
changes. The next question is whether the same progression works for collections
of data, including data too large to keep in memory or embed in the notebook
itself.

A notebook about a business may begin with a few assumptions and a calculation.
Over time, the author may add a list of customers, a collection of transactions,
a forecast, an interactive form and a report. At what point does it become an
application? Ideally, the author does not have to make that decision or move
their work into another system.

Compare the same work in a spreadsheet, a desktop database or bespoke
software. Where does a writer lose the explanation behind a calculation,
have to copy data or need a programmer to make a change?

Historical precedents include Microsoft Access, HyperCard, Lotus Improv and
Oberon. Jupyter, Observable and Ink & Switch's
[Potluck](https://www.inkandswitch.com/potluck/) offer further comparisons.
Learn from these systems without assuming that Cobalt needs to reproduce their
interfaces or feature sets.

## Starting point

These experiments extend five questions already on the roadmap.

- The experiments with [lists and records as named
  values](roadmap/tables.md#lists-and-records-as-named-values) explore how to
  introduce structured data through ordinary writing and editing.
- [Reactive calculations](roadmap/calculations.md#reactive-calculations) and [the
  current notebook in
  JavaScript](roadmap/calculations.md#the-current-notebook-in-javascript) explore
  how to reuse the existing calculation model and permission boundaries.
- [One notebook, one resource](roadmap/distribution.md#one-notebook-one-resource)
  asks how to keep the notebook, its native linked data and retained history
  together. Investigate references to independently owned datasets without
  turning a notebook into a database container by default.
- [Load block types when a writer needs
  them](roadmap/startup.md#load-block-types-when-a-writer-needs-them) asks how
  to avoid adding database engines to the initial download.
- [Publish a form from a private
  document](roadmap/publishing.md#5-publish-a-form-from-a-private-document)
  explores how a working notebook becomes a tool someone else can use.

The reactive calculation trial gives us a baseline. Persistent queries,
arbitrary modules and database access still need testing in Cobalt’s runtime.

## Architectural direction

The experiments can try each of these candidates independently.

| Responsibility | Candidate |
| --- | --- |
| Writing, explanations, named values and revision history | Cobalt |
| Querying and transforming JavaScript data | JAQT |
| Persistent, indexed object collections | IndexedDB, optionally through idb or Dexie |
| Relational data and portable database files | SQLite, loaded when needed |
| Linked data representation and access | OLDM |
| Forms and interactive presentation | SimplyFlow |
| User-controlled remote storage, identity and sharing | Solid |

Each part should be independently useful. A Cobalt notebook need not depend on
SQLite, and a JAQT database adapter should be usable without Cobalt or Solid. Do
not introduce a general database abstraction before two concrete integrations
demonstrate a common need.

### From named values to data collections

Begin with ordinary arrays and objects. A writer should be able to name a list,
add structure to it, edit records and display a selection or aggregate in prose.
Use JAQT where it makes the operation clearer than plain JavaScript.

Only introduce an external collection when its size, ownership, reuse or
independent lifecycle justifies it. Preserve record identity when sorting and
filtering. A reference to Friday's sales should continue to mean Friday's sales
after rows have moved.

Distinguish a collection owned by the notebook from a reference to an
independently owned collection. Either may have a local index or cache that can
be rebuilt. IndexedDB is not itself a portable document format. If it holds the
only copy of user-created or unsynced data, deleting it must not be presented as
harmless cache eviction.

### JAQT execution providers

[JAQT](https://github.com/muze-nl/jaqt) already provides matching, projection,
ordering, grouping and reduction over JavaScript objects. Investigate whether
these operations can retain enough descriptive information to be executed
efficiently against other data sources. This is comparable in intent to LINQ
query providers, but should remain considerably smaller.

A separate adapter could inspect declarative matching patterns and metadata
associated with JAQT-generated selectors and helpers, retrieve relevant records
and use existing JAQT for the remaining transformations. Metadata must not
change the behavior of the current functions. Do not parse arbitrary JavaScript
source or try to infer the meaning of arbitrary callbacks.

Before using ordinary JAQT as the reference for an adapter, follow the semantics
review in [JAQT’s alignment
roadmap](https://github.com/muze-nl/jaqt/blob/main/MUZE_ALIGNMENT.md). Record
the version and the agreed behaviour of each operation in the trial. A query can
agree with JAQT and still give a misleading answer. Compare against hand-checked
totals too. Try a missing price, a free ticket, a blank field and the text
`"4,50"`. Can the organiser see incomplete data and correct it before issuing
the report?

Compare three ways of running the same query.

1. Execute ordinary JAQT on an in-memory collection.
2. Use IndexedDB indexes to retrieve a superset of matching objects, then apply
   JAQT to obtain the exact result.
3. Translate a demonstrably equivalent subset of JAQT to SQLite expressions and
   parameterized SQL, completing unsupported operations in JavaScript where
   practical.

Keep current synchronous JAQT behavior intact. Access to persistent or remote
collections needs an explicit asynchronous boundary. Investigate an optional
query explanation that tells the author which indexes or database operations
were used and when a full scan is necessary.

**Correctness precedes optimization.** JAQT's coercive equality, nested arrays,
missing values, numeric conversion, ordering and hierarchical grouping do not
automatically match IndexedDB or SQLite semantics. An optimization must preserve
the result and observable ordering of the supported query. Define a typed subset
where necessary. Compare results with ordinary JAQT using identical fixtures,
including nulls, missing fields, duplicates, mixed types and custom functions.
Explicitly reject operations that cannot be supported safely. Never silently
truncate a result to fit a resource limit.

### Candidate engines

| Candidate | Why investigate it | Principal question |
| --- | --- | --- |
| [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) + [idb](https://github.com/jakearchibald/idb) | Native object storage, multi-entry indexes, small wrapper | How much can conservative index selection achieve without building a query planner? |
| [Dexie](https://dexie.org/) | Mature IndexedDB abstraction and reactive queries | Does its existing infrastructure save enough code and complexity to justify the extra dependency? |
| [SQLite WASM](https://sqlite.org/wasm/) | Interoperable file format, transactions, indexes, joins and aggregates | Can on-demand browser execution provide a usable experience on modest devices, with reliable save and reopen? |
| [WebDB](https://webdb.dev/) | Browser-oriented relational engine and structured query interface | Does its execution model offer a material advantage over native object storage or SQLite despite its early maturity? |
| [JsStore](https://jsstore.net/) | JavaScript-object relational query interface over IndexedDB | Is the implementation and maintenance outlook suitable? |
| [TinyBase](https://tinybase.org/) | Small reactive in-memory tables and queries | Is this useful for live views of modest datasets without introducing another persistent data model? |

This shortlist is based on the earlier documentation review. Versions, bundle
sizes, platform support, license obligations and durability claims need
verification against the actual versions tested. Start with native IndexedDB and
SQLite as contrasting approaches. Keep the others as comparators rather than
implementing every adapter.

## Ownership, history and execution

A kept notebook revision may include calculations against data that later
changes. A reproducible result needs more than a historical copy of the formula.
Investigate how to associate a result with its calculation version, input
dataset identity and revision or content digest, relevant parameters and
execution semantics. A hash can identify a snapshot but does not ensure that it
remains available.

Distinguish a live reference from a pinned reference. For a live reference, show
when a source or result has changed. For a pinned reference, verify the expected
data and make unavailable snapshots an explicit state. Explore retaining a
compact snapshot or referencing an immutable resource, depending on size,
ownership and permission. A fork must not silently acquire write authority over
its parent's data. A historical result must remain recognizable as recorded
rather than newly computed.

Keep calculation execution opt-in. Notebook code should not acquire a database
connection, browser storage or network access merely by referring to a dataset.
The host should mediate narrowly scoped read and write capabilities, with
separate approval for external resources and writes. Queries should be read-only
by default. Changing data is an explicit action. Bound execution time, memory
and returned data, allow cancellation, and make failures visible. Check that
sharing a notebook does not share its datasets or access credentials. No AI
service should be needed to run a completed tool.

For shared SQLite files, begin with read-only opening and explicit saving of an
independent, consistent snapshot. Do not treat Solid HTTP writes as database
page transactions. Later investigate editable copies, checkpointing through
supported SQLite backup/export APIs, conditional writes using validators where
supported, conflict preservation and deliberate merge or save-as. Keep unsynced
changes recoverable. Do not promise concurrent database editing across pods.

## Proposed experiments

Each experiment is a candidate for a separate Spiral cycle. Try opening
an existing SQLite file independently of work on indexed collections.

### 1. From a budget to a useful data-driven notebook

Extend the existing ticket-budget example. Start with Friday (60 tickets at EUR
5) and Saturday (60 tickets at EUR 4). Name the list of records, calculate the
total of EUR 540, show the result in prose, and insert a view with the daily
totals. Change Saturday's price to EUR 5 and check for EUR 600. Reorder days and
verify references, Undo, kept revisions and offline reopening.

Ask a colleague familiar with spreadsheets but not databases to add a day,
change a price, inspect the calculation and adapt the report. Try with and
without AI. Can they identify where the data ends and the method begins? Does
the notebook remain intelligible when code is disabled? Use existing primitives
before inventing a table block or new query syntax.

### 2. An indexed collection without a new notebook concept

Scale the same example to synthetic ticket transactions. Use the reviewed subset
of ordinary JAQT as a reference implementation. Compare a small IndexedDB
adapter using idb with Dexie if reactive invalidation or transaction handling
warrants it. Test selective and nonselective queries over 1,000, 10,000 and
100,000 records, including indexed array membership and compound conditions.
Include updates and cross-tab changes.

Measure query latency, peak memory, index-building cost, cold download and time
to the first useful action. Verify which indexes the query actually used.
Compare implementation size and the cost of explaining the adapter. Test
interruption, reload, quota errors and account switching. Where a database is a
derived index, delete it and rebuild from the authoritative data. Where it holds
local edits, verify export and recovery instead.

### 3. Bring an existing SQLite database into Cobalt

Use a synthetic but realistic SQLite database with ticket sales, events and
prices, created outside Cobalt. Open it read-only, inspect the schema, select
relevant data and produce the same report. Compare direct SQL, ordinary JAQT on
materialized rows and a minimal JAQT-to-SQLite adapter. Include a join and
grouped aggregation, but do not add a join language to JAQT unless a separate
experiment establishes the need.

Test a local file and a file retrieved from a Solid pod. The original must
remain unchanged. Export a copy and open it using independent SQLite tooling.
Try an unavailable source, a malformed file and a large file on a modest device.
Measure WASM, worker and any other runtime costs separately from the baseline
Workbench JavaScript budget. Verify the supported browser, worker and OPFS
requirements for each storage mode.

Try next month's file with the same report. Ask the author to select the
replacement and predict what will change. Repeat with a renamed price column.
Can they repair the mapping while retaining last month's report? Give the
investigation to a second person to run on their own data.

### 4. Keep a result working across revisions

Six of Saturday’s 60 tickets are complimentary in both datasets. The original
method charges for all 60. A colleague offers a correction. Vary the price and
the rule independently.

| Saturday price | Charge for all tickets | Exclude six complimentary tickets |
| --- | ---: | ---: |
| €4 | €540 | €516 |
| €5 | €600 | €570 |

Friday still contributes €300. Ask the reader to explain why the correction
changes one total by €24 and the other by €30. Can they apply the correction to
the current report, try it on the earlier data and still show exactly what they
delivered?

Keep the original report, change the input data and keep a second revision. Show
both results and explain the difference. Borrow the first revision into another
notebook, revoke access to the original source and reopen offline. Can the
reader distinguish a retained snapshot, a cached result and a result that cannot
currently be reproduced? Check that a fork cannot change the original collection
without separate permission.

### 5. Can a second organiser borrow the method?

Give a second organiser the report with synthetic figures. Ask them to
explain the difference between the two methods, borrow the one they
want and apply it to a new event where children enter free. Can they
change the rule, check a result by hand and explain it to a colleague?
Reopen offline without the source. Check which data, code and attribution
travelled and whether the original organiser’s private records stayed behind.

## How we decide

Follow the [roadmap's evaluation practice](roadmap/decisions.md#how-we-decide).
Record a question, starting assumption, evidence and maintainer decision for
each cycle. Distinguish automated checks, reader observations and human acceptance.

Use the following evidence to decide what to pursue.

- Can a new user complete the task unaided? Can someone who wants to change the
  method inspect and adapt it?
- Do the results and ordering match the agreed examples? Can readers identify
  changes to the source and method?
- Do export, offline operation, recovery and permission boundaries survive
  realistic failures?
- Can an ordinary prose notebook open without downloading a database engine?
  Does each optional component earn its cost in startup time, memory and
  maintenance?
- Can another person reuse the method independently and trace the version
  they borrowed? Record every step that needed help from the author.

Start with ordinary JavaScript objects. Retain an adapter only if it solves a
demonstrated problem. Keep query providers separate from JAQT, database
replication outside Solid’s role here and a standalone database app as a
separate question.

Can writing, thinking, data processing and toolmaking remain part of the same
activity while people keep the ability to understand, change, own and share the
result?
