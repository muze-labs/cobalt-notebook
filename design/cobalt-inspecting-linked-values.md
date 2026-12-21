# Can you tell that the customer and the payer are the same organisation?

**Cobalt Notebook research · Standalone experiment · 21 December 2026**

A quotation names The Harbour Trust twice. Once as the customer and once as the payer. Are there two organisations with the same name? Two copies of a record? Or two ways to get to the same organisation?

A reader should be able to answer that question, find the amount due and follow the customer back to the quotation. They should be able to do all three without learning a data format.

Cobalt currently shows some calculated objects as `[object Object]`. An expandable tree would reveal their properties. The harder question is how to show **what is shared**. JSONTag gives us a small set of ideas to try here. An ordinary value can carry a type, class or identity, and a link can point to it from elsewhere.

## The first experiment

Build one small offline page with a fixture picker and a read-only inspector. Use plain HTML, CSS and JavaScript. Pin a local copy of JSONTag for the tagged examples. No Cobalt checkout, Solid account, calculation engine or server should be needed to run the built page.

Give the page two ways to look at the same value.

- **Explore** shows expandable properties. Selecting a field reveals a copyable JavaScript path. A repeated reference leads to an existing object, with a way back.
- **Source** shows the supplied JSON or JSONTag text exactly as received. For JavaScript fixtures, show the short example that constructed them. Never regenerate source by serialising the live object.

Use the same renderer for all fixtures. Start with a plain record and then turn on the extra information available in the tagged version. See how far we get before needing any knowledge of quotations.

Keep editing, persistence, fetching, calculations, custom renderers and RDF conversion out of this trial. Record requests for those features under the example that prompted them.

## The example to put in front of readers

Save this fixture as `quotation.jt`. It also serves as the positive control for the [JSONTag checks](#reproducing-the-jsontag-observations).

```jsontag
<object id="quote" class="Quotation">{
  "customer": <object id="harbour" class="Organisation">{
    "id": 42,
    "name": "The Harbour Trust",
    "quote": <link>"quote"
  },
  "payer": <link>"harbour",
  "total": <money>"EUR$1500.00",
  "date": <date>"2026-12-21"
}
```

With the customer expanded, a first rendering might look like this. The target column describes what happens when the reader activates a row.

| Field | What the reader sees | Target |
| --- | --- | --- |
| Customer | The Harbour Trust · Organisation | Expand the record |
| ↳ id | 42 · Number | Copy `quotation.customer.id` |
| ↳ name | The Harbour Trust · Text | Copy `quotation.customer.name` |
| ↳ quote | Back to this quotation | Focus the root |
| Payer | The Harbour Trust · Same as Customer | Focus the customer record |
| Total | €1,500.00 · Money | Reveal the exact value `EUR$1500.00` |
| Date | 21 December 2026 · Date | Reveal the calendar date `2026-12-21` |

Keep the ordinary property `id` visible. Show JSONTag identity `harbour` in the record details beside its class. The number 42 is the customer's account number in this example. Changing it must leave the link intact.

When a reader follows **Payer**, preserve the route they took. They should be able to copy `quotation.payer.name` even if the expanded record first appeared under Customer. Back should restore their position and keyboard focus. A path describes how the reader got there. It can change when a list is reordered.

### Change just one fact

Repeat the task with a payer containing a separate record with the same name and account number. Remove the shared reference. Keep the two records visually similar. Then try a third version in which the payer is an unresolved external link.

Ask the reader, “If I corrected the customer's name in the source, which other name would change?” Follow up with “What tells you that?” The second question exposes guesses based on matching labels. For the unresolved link, *we cannot tell from this document* is a good answer.

## A small reflection interface

The standalone trial can explore reflection without waiting for a notebook-wide reflection API. Start with two operations inside the prototype. Use plain records so the presentation can change independently of the data source.

| Operation | Question | Example of what it returns |
| --- | --- | --- |
| `describe(value)` | What am I looking at? | Kind, optional semantic type, class, declared ID, local object handle and a short label |
| `entries(value, start, limit)` | What is immediately inside it? | Ordered property names or array indices, child descriptions and an indication of more entries |

Keep the path on the occurrence. Keep identity on the object. A local handle is meaningful for one inspection only. It must never become a saved ID or a public resource identifier.

Try a JavaScript adapter first. A JSONTag adapter adds information through `getType` and `getAttribute`. Read the tag before treating a boxed string as an ordinary object. A tagged date should appear as one date, with its original spelling available. Showing a monetary amount says nothing about whether JavaScript arithmetic on that value is exact.

Use a short, explicit label rule. Prefer a plain text `name` or `title` when available. Fall back to the class, object size or array length. Never use a matching label as evidence of shared identity. Keep unknown types readable and expose their metadata on request.

### Where a tree becomes a graph

1. Assign each object **and array** a temporary handle in a `WeakMap`. Register the root before examining its children. Distinct objects with equal fields receive distinct handles.
2. On expansion, describe one level. If a target occurs on the current path, offer a back link to the ancestor. If it is already visible elsewhere, offer a link to that occurrence. Keep the chosen route available for copying.
3. For an unresolved link, show its target and state. Stay offline. A URL-shaped string remains text unless the source identifies it as something more.
4. Keep traversal bounded. Try 50 entries per expansion with **Show more**. For a wide plain object, count key enumeration separately from rendering. A limit on rows alone does not bound the cost of discovering keys.

Do not infer whether an edge was written inline or as a link from the resolved object alone. After parsing, two properties may point to exactly the same object. The source view still records what the writer supplied. If readers need that distinction in Explore, test retaining the original edge information separately.

### Read-only must include opening a value

Use trusted, fixed fixtures for the first page. For ordinary data, inspect own enumerable properties through descriptors. Mark accessors without calling them. Do not invoke user-provided conversion or serialisation methods. Render labels and values as text. Never execute pasted JavaScript.

A JavaScript Proxy can run code even when asked for keys or descriptors. The prototype makes no claim to inspect arbitrary live code safely. A future host should supply a bounded data snapshot for untrusted results. Test unsupported values and missing snapshots explicitly.

## Cases that decide the design

| Fixture | What to check |
| --- | --- |
| Plain sales records | Expand the second row, find the amount and copy `breakdown[1].amount`. Move the row and explain what the expression follows. |
| Awkward keys and empty values | Copy `row["unit price"]`. Distinguish zero, false, the empty string, null, a missing field and an empty collection. |
| Quotation and its two variants | Identify shared, separate and unresolved targets without relying on the customer name. Follow the back link and return. |
| Shared array and self-referencing array | Build them directly in JavaScript. One array can appear twice or contain itself. Opening either example must terminate without serialisation. |
| An accessor with a counter | Open and expand the record. The counter stays at zero. |
| A long list and a deep chain | Open the first item without expanding the whole graph. Check omitted entries, narrow screens, keyboard navigation and a spoken indication of references. |

Try the quotation first with someone who uses spreadsheets and then with someone who works with linked data. Let both try Explore before showing Source. Record their answers, the first point of confusion and which details they opened. Compare with a properties-only view of the same fixtures.

**Decision to keep.** If the extra information helps readers distinguish shared records from copies, retain the reference behaviour. If type and class labels distract from ordinary values, move them into details. If readers only need a tree for the first Cobalt use case, ship that smaller view first and preserve the graph cases as tests.

## JSONTag issues to take back to the library

Checked against [JSONTag 0.10.4, commit be4a7e4](https://github.com/muze-nl/jsontag/blob/be4a7e4ed3536b493a0cd8b93c692743b11d987c/package.json) on Node.js 24.24.0. These are observations from small examples. Keep them separate from the viewer's acceptance tests. The standalone experiment can proceed while the library questions are investigated.

| Case | Observed behaviour | Follow-up for JSONTag |
| --- | --- | --- |
| Shared plain object with a back link | The two paths led to the same customer after a round trip. The customer led back to the quotation. Class, money and date tags survived. | Keep this as a positive regression test alongside the failing cases. |
| Shared array | Serialising and parsing `[a, a]` with `a = []` produced two different arrays. | Decide whether arrays have the same identity guarantees as records. Test empty and populated arrays. |
| Array containing itself | Serialisation raised `RangeError: Maximum call stack size exceeded`. | Register arrays before descending. Support a reference or give a deliberate unsupported-value error. Check both discovery and emission. |
| Fragment spelling | With `id="harbour"`, the link `"harbour"` resolved and `"#harbour"` stayed a link. The README uses fragment examples. | Agree on bare identifiers, URL fragments and base URLs. Align tests and documentation before normalising anything. |
| Identity assigned on export | Serialising a shared object without an ID added a generated ID to the original object. | Decide whether that mutation is intended. Consider a serializer-local identity map. Inspecting a value should never assign a persistent ID. |
| Accessor read on export | Serialising an object with a getter invoked it. | Document the behaviour of serialisation. Keep the inspector independent of it. |

Relevant source locations include [array traversal and repeated objects](https://github.com/muze-nl/jsontag/blob/be4a7e4ed3536b493a0cd8b93c692743b11d987c/src/lib/functions.mjs#L77), [link indexing](https://github.com/muze-nl/jsontag/blob/be4a7e4ed3536b493a0cd8b93c692743b11d987c/src/lib/Parser.mjs#L601), [link resolution](https://github.com/muze-nl/jsontag/blob/be4a7e4ed3536b493a0cd8b93c692743b11d987c/src/lib/Parser.mjs#L811) and the [documented reference examples](https://github.com/muze-nl/jsontag/blob/be4a7e4ed3536b493a0cd8b93c692743b11d987c/README.md#circular-data-or-references).

### Reproducing the JSONTag observations

In a checkout of the pinned JSONTag revision, put `quotation.jt` and the following `inspect-checks.mjs` beside `package.json`. Run `node inspect-checks.mjs`. The script reports observations so it remains useful when the implementation changes. The getter is exercised deliberately by this test alone.

```js
import J from './src/JSONTag.mjs'
import { readFileSync } from 'node:fs'
const source = readFileSync(new URL('./quotation.jt', import.meta.url), 'utf8')

const roundTrip = value => J.parse(J.stringify(value))
const q = roundTrip(J.parse(source))
console.log("Shared customer, back link", q.customer === q.payer, q.customer.quote === q)
console.log("IDs", q.customer.id, J.getAttribute(q.customer, "id"))
console.log("Class and types", J.getAttribute(q.customer, "class"),
    J.getType(q.total), J.getType(q.date))

for (const target of ["harbour", "#harbour"]) {
    const pair = J.parse(`[<object id="harbour">{}, <link>"${target}"]`)
    console.log(target, pair[0] === pair[1], J.getType(pair[1]))
}

const shared = []
const copy = roundTrip([shared, shared])
console.log("Shared array", copy[0] === copy[1])

const item = { name: "The Harbour Trust" }
const before = J.getAttribute(item, "id")
J.stringify([item, item])
console.log("ID added", before === undefined && !!J.getAttribute(item, "id"))

let reads = 0
J.stringify({ get example() { reads++; return 42 } })
console.log("Getter ran", reads > 0)

const loop = []
loop.push(loop)
try {
    const result = roundTrip(loop)
    console.log("Array points to itself", result[0] === result)
} catch (error) {
    console.log(error.name, error.message)
}
```

## After the standalone trial

Decide each of these separately. None is required for the first page.

1. **Cobalt Inspector.** Try the same reader with the weekend sales example in [Inspect an object](https://github.com/muze-labs/cobalt-notebook/blob/f6cca730f60a067f3c16a4579096c16039d3bf5f/design/research-roadmap.md#inspect-an-object). [Transfer](https://github.com/muze-labs/cobalt-notebook/blob/f6cca730f60a067f3c16a4579096c16039d3bf5f/src/calculation/transfer.mjs) can retain structured results inside the worker. [Table projection](https://github.com/muze-labs/cobalt-notebook/blob/f6cca730f60a067f3c16a4579096c16039d3bf5f/src/calculation/table-result.mjs) already builds a limited view in a fresh context. Check whether identity and type metadata survive each boundary. An old [recorded result](https://github.com/muze-labs/cobalt-notebook/blob/f6cca730f60a067f3c16a4579096c16039d3bf5f/src/calculation/records.mjs) may contain only text. Say so and leave execution under the reader's control.
2. **Linked data.** Give the same renderer a small offline graph through [OLDM](https://github.com/muze-nl/oldm). Try two predicates with the same local name, two language variants of a label, a typed literal and a link whose target is absent. Keep full predicate and resource identifiers, datatype, language and source available behind the friendly labels. Check for information loss before considering interchange.
3. **Reflection and templates.** Try exposing the useful descriptions to a notebook function. Can a quotation template present money, dates and organisations more clearly while leaving the underlying value and generic inspector available? Measure a large example before considering [OD-JSONTag](https://github.com/muze-nl/od-jsontag).

The first trial answers a question about reading. It leaves the choice of storage format, the public reflection API and the design of an editor open.
