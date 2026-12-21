# A notebook that can read itself

**Cobalt Notebook · Research roadmap · 21 December 2026**

A writer changes the hourly rate in a quotation. Before sending it, she wants to know which figures could change, where she has promised those figures to the customer, and whether the same rate occurs in an optional service she left out of this offer.

Inspector can help her follow one calculation at a time. Could the quotation template answer all three questions for her? Could she open the check itself, see how it works and adapt it for her next quotation?

**Let a notebook contain the tools its readers use to understand it.** Give calculations and functions a read-only model of the current document, including the definitions and relationships that make it work. Give a function placed in the document a way to find out where it is.

This is a proposal. The JavaScript examples describe the interface we want to try. The [implementation notes](#where-this-fits-in-cobalt) identify the parts Cobalt already has.

## Three questions

| A writer asks | JavaScript | Meaning |
| --- | --- | --- |
| What is the rate? | `$.rate` | Read a named value using the existing calculation engine. |
| Where have I used it? | `document` | Inspect the authored content, definitions and references in this notebook. |
| Which section am I in? | `here` | Inspect the position for which this function was called. |

Keep `_` available for JAQT. An ordinary calculation has one shared result, however many times it appears. Only a call made for a particular placement receives a `here` argument.

Start with **one open document**, including unsaved edits. Try reflection within that document before crossing a notebook boundary. Linked documents come second. Leave access to history and document settings for later consideration. Writers can still use Page setup to place a footer without giving code access to those settings.

## Read the document as data

A document is an ordered collection of blocks. A heading opens a section. A passage can contain text, a named input and a reference to a calculation. Two appearances of the same calculation have different positions and share a definition.

Give author code plain JavaScript data for one consistent snapshot. Keep the editor's HTML, internal annotations, storage graph and UI objects behind that interface. A template should work in a different editor that understands the same document.

### The smallest useful model

| Proposed read | What it returns |
| --- | --- |
| `document.blocks` | Body blocks in reading order. Each has an opaque `id` and a `kind`. Headings have a `level`. Textual blocks have `text`. |
| `document.headings` | The heading blocks in that same order. First try deriving these with `filter`. |
| `document.definitions` | One descriptor per accessible local definition, with `id`, `name` and `kind`. Distinguish functions from calculations. |
| `document.placements` | Where definitions appear in the body. Include `blockId`, `definitionId` and a role such as `input`, `result`, `table` or `code`. Include an occurrence ID where available. |
| `document.dependencies` | Possible direct references found in authored code. Each record identifies its owner, the name used and the target when it can be resolved. |

Start with the model needed by each trial. A collection that a template can derive cheaply may never need to become a built-in property. Use native arrays and JAQT to find out which operations recur.

For example, this calculation makes a contents table. Its targets remain useful when two headings have the same title or the author moves a section.

```js
return document.blocks
    .filter(block => block.kind === "heading")
    .map(block => ({
        title: block.text,
        level: block.level,
        target: block.id
    }))
```

The same contents table can be written with jaqt. Here `_` keeps the heading’s level under its original name. The other two columns give the text and block ID names that describe their roles in the table.

```js
return from(document.blocks)
    .where(block => block.kind === "heading")
    .select({
        title: block => block.text,
        level: _,
        target: block => block.id
    })
```

A template could use the same blocks to find outstanding TODOs or count words per chapter. A contents view could turn the target IDs into navigation commands. Navigation remains an editor action.

Try other collections in templates first. Derive a section outline from heading levels, a list of tables from placements and a function catalogue from definition kinds. Then try a glossary from author-approved annotations, a bibliography from links, and a check for missing image descriptions. Those last three need explicit content records. A template should never have to scrape the editor to obtain them.

### What counts as text?

Consider the sentence “The estimated cost is €1,500.” The writer inserted a reference to `total` after the euro sign.

| Representation | Example | Use |
| --- | --- | --- |
| Authored plain text | `The estimated cost is €[total].` | Search, excerpts and headings |
| Authored parts | Text ending in € followed by a reference to the ID of `total`, then a full stop | Distinguish an inserted value from the literal characters `[total]` |
| Displayed text | `The estimated cost is €1,500.` | Reading, printing and running titles after evaluation |

Start with authored text and placement records. Add structured parts when an example needs exact boundaries. Keep literal named inputs in the prose. Preserve Markdown source as source. Code blocks and table cells should have explicit representations before a tool treats them as prose.

A word count in the last paragraph must not acquire a dependency on its own displayed digits. Keep generated output outside the authored body. A template can still read a particular result through `$`, where Cobalt can track that dependency and catch a cycle.

The notebook's working title can be private. Leave it out of the first projection. A heading the writer put on the page is part of the body.

## Reflection on values and functions

A function should be able to ask which other functions exist, how a value is used, or which inputs a calculation might read. It can even find its own definition. **Reading a description must never cause the described code to run.**

Consider an input called `rate`, a function called `fee`, and a calculation called `quote`.

```js
// fee
function(hours) {
    return hours * $.rate
}
```

```js
// quote
return $.includeInterviews ? $.fee($.hours) : 0
```

The writer inserts `quote` in the summary and again under *Interviews*. With interviews switched off, the answer to “Does this quotation use the rate?” depends on what the writer means.

| Question | Answer | Evidence |
| --- | --- | --- |
| Where is the figure shown? | Twice, in two passages | Placement records for the one definition of `quote` |
| Could the rate affect it? | Yes, through `fee` | Possible references from `quote` to `fee` and from `fee` to `rate` |
| Did this evaluation read the rate? | No, if the complete trace confirms the branch was skipped | Reads observed for this evaluation of `quote` |
| What would the figure be with interviews included? | A separate calculation or trial is needed | An actual evaluation with different inputs |

### A function that inspects other functions

Try a function called `readersOf`. It returns a small table of direct readers, with a target that Inspector can open. It only needs descriptors and possible references.

```js
function(definitionId) {
    const readers = new Set(document.dependencies
        .filter(edge => edge.toId === definitionId)
        .map(edge => edge.fromId))

    return document.definitions
        .filter(item => readers.has(item.id))
        .map(item => ({
            name: item.name,
            kind: item.kind,
            target: item.id
        }))
}
```

A second calculation in the same notebook can call it.

```js
const rates = document.definitions.filter(item => item.name === "rate")
if (rates.length !== 1) throw new Error("Choose one rate definition.")
return $.readersOf(rates[0].id)
```

This returns `fee`. To find the two sentences, follow the readers of `fee` to `quote`, then look up its result placements. Keep a set of visited IDs so a cycle in the source cannot make a report loop forever. Preserve both passage targets even when their displayed text is identical.

Try implementing the whole report in a quotation template. The core supplies facts. The template decides that an indirect dependency in an optional service is worth showing.

### How far should reflection go?

| Capability | Proposed boundary |
| --- | --- |
| Enumerate definitions | Start with names, kinds and IDs, including accessible definitions with no visible placement. Keep missing and ambiguous names distinguishable. |
| Inspect possible dependencies | Use records such as `{ fromId, name, toId }`. Keep the original name and a resolution status when the target is missing or ambiguous. Expose incomplete analysis explicitly. |
| Read a value or call a function | Use existing operations such as `$[name]` and `$[name](hours)`. These perform real reads or calls under the existing rules. In the read-only trial, reject proposed changes throughout the call chain. A descriptor contains no callable handle. |
| Read function bodies | Try a separately permitted source view for literate programming, code review and generated documentation. Return authored source as text. Never obtain a body by invoking a function. |
| Inspect actual reads | Try a separate, read-only report over a completed evaluation. Identify the root calculation, receiver and completeness of the trace. Keep the live trace out of the calculation producing it. |

A literal `$.rate` is easy to recognise. The target of `$[prefix + suffix]` may only be known when the code runs. A skipped branch, an unavailable source or a truncated trace can hide a use. A tool can say **no known readers**. It cannot safely recommend deletion from that fact alone.

This distinction also matters for self-inspection. A catalogue may include the function compiling it. Listing its own name is harmless. Asking for the result of the calculation currently producing that catalogue should trigger the usual circular dependency check.

## Where am I in this document?

Give a placed function a small record. In the body, try `here.blockId` and `here.sectionId`, where the section ID is the ID of its opening heading. Before the first heading it is `null`. If two references appear in one paragraph, an occurrence ID distinguishes them. Older references without a stable ID can use a position within the snapshot for inspection. Do not promise that a text offset survives an edit.

For example, number each table placement in reading order. Place this function at the table whose number it supplies.

```js
function(here) {
    const tables = document.placements.filter(p => p.role === "table")
    const index = tables.findIndex(p => p.blockId === here.blockId)
    return index < 0 ? "" : "Table " + (index + 1)
}
```

Two placements of the same table can be *Table 2* and *Table 5*. A sentence saying “see Table 2” should target the placement by ID. Moving it updates the number. Deleting it leaves a broken reference. Rendering twice changes nothing.

This is the first test for counters. Try figures, numbering within a section and restarting after a cover before deciding whether a separate counter API is useful. For long documents, measure the cost of scanning all placements on every call. An index built once per snapshot can preserve the same semantics.

### A running footer

Return to the twelve-page quotation. The writer puts the customer's name, section title and page number in the footer once.

> The Harbour Trust · Payment terms · 7 of 12

She moves *Delivery* up a page. The footer on page 7 now reads

> The Harbour Trust · Delivery · 7 of 12

The customer's name is still the same wherever it appears. The section title depends on where we are in the document. The page number depends on how this particular copy is laid out.

**Can a writer use Insert value for all three, while Cobalt keeps one definition of the footer?**

In **Document settings → Page setup**, put the cursor in the footer. Choose **Insert value → This notebook → Customer**. Type a separator. Under **Here**, choose **Section title**, **Page number** and **Page count**, with ordinary text between them.

Each inserted value can be inspected. Select *Delivery* in the footer on page 7 to see which heading supplied it. Select *7* to see which page is being inspected and how many pages this layout contains. A single footer editor needs to say which page it is previewing.

Try this with someone who has used a word processor. Can they make the footer, explain why the same field shows different text on another page and correct a wrong section title by editing its source?

A writer who wants more control can define an ordinary Cobalt function, call it `footer`, and choose it for the footer. Cobalt supplies one argument for each placement.

```js
function(here) {
    return [
        $.customer,
        here.sectionTitle,
        here.pageNr + " of " + here.pageCount
    ].filter(Boolean).join(" · ")
}
```

`$` refers to the notebook. `here` describes this occurrence. The writer can call the parameter anything they like. A function can pass it to another function using ordinary JavaScript.

This also gives us a way to try a footer before we have twelve pages.

```js
return $.footer({ pageNr: 7, pageCount: 12, sectionTitle: "Delivery" })
```

A local function can read `document` and take `here` as an ordinary argument. A reusable formatter can also work entirely from supplied arguments. Passing one section title is often enough.

### Which section is current?

Take a page that opens halfway through *Payment terms*. A heading called *Delivery* occurs halfway down. The answer depends on which edge of the page we ask about.

| Position | Section title |
| --- | --- |
| Header on page 7 | Payment terms |
| Opening paragraph | Payment terms |
| Heading halfway down | Delivery |
| Footer on page 7 | Delivery |
| Header on page 8, if the text continues | Delivery |

Use the section of the first body block for the header and the section of the last body block for the footer. A heading belongs to the section it opens. If *Delivery* moves to the top of page 8, the footer on page 7 returns to *Payment terms* and the header on page 8 still says *Delivery*.

For the first experiment, use the most recent heading at any level. Before the first heading, return an empty string. Use the heading's visible plain text, resolving inline values as displayed. Exclude formatting, editing controls and invisible result markers. Use a fixed test case with a nested heading to find out when writers want the chapter title instead.

A running title is a special case. It can use the resolved heading because the body has already been evaluated. Inside the body, use the authored heading text. Only page margins receive `here.pageNr` and `here.pageCount` in the first experiment. Continuous view retains the authored footer and has no page number.

### Keep layout downstream of the body

1. **Resolve ordinary notebook values.** Let the existing editor lay out the body, including calculations and tables.
2. **Walk the blocks in order.** Use the existing page break decision. Finish the previous sheet *before* applying a heading that starts the next one. Remember the active heading at the first and last block of each sheet.
3. **Finish the page list.** Its length gives every sheet the same page count. Derive a small record for each header and footer. Keep source block IDs alongside the records for Inspector navigation.
4. **Fill the margins.** Resolve literal text and fields directly. For a selected function, send the placement records together to the existing calculation worker. Return plain text for each placement. Keep the body and its selection in place.

Reserve the margin height before evaluating the footer. If a label is too long, show that it overflows and let the writer shorten it. Letting a footer push body text to the next page could change the very number it displays.

A heading can change from *Delivery* to *Shipping* without changing size. Refresh the labels on content and value changes as well as geometry changes. If an earlier worker response arrives after an edit or a second layout, discard it. Test this before adding a cache.

Keep the function call inside the existing bounded runtime. Respect Stop and reject changes, including in helper functions. Give the batch a time limit. If execution fails or is disabled, identify the unavailable function in the preview and warn before printing. Ordinary page fields should continue to work.

### Can this go to paper?

The editor draws its own sheets. [Print styles](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/pages/pages.css#L191) hide those sheets and [the print rule](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/pages/styles.mjs#L172) supplies literal labels and a CSS page counter. A successful screen experiment leaves an important question open. Which layout determines the page boundaries in the PDF?

Compare the current print path with a print view built from the resolved sheets. Use a quotation with a table near a page break, a heading at the next page boundary and a total that can wrap. Change the total, then compare the first and last body blocks, section titles and numbers on every page in the editor, print preview and saved PDF. Check for missing and duplicate labels with browser headers disabled.

Keep the existing print path for existing documents during the trial. Make any unsupported custom footer visible to the writer before export. Claim print support only for paths that pass this comparison.

## Where this fits in Cobalt

These observations refer to [Cobalt revision 6d78563](https://github.com/muze-labs/cobalt-notebook/tree/6d785635f1aba3e87f8915b56b215ba979b9a97a). The first implementation should reuse the information behind Inspector so a report and Inspector agree about a reference.

| Existing code | Experiment |
| --- | --- |
| [Blocks](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/blocks/blocks.mjs) and [sections](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/blocks/sections.mjs) | Project the ordered body, stable block IDs and heading levels. Resolve reference names with the existing authored-text convention. |
| [Catalogue](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/catalogue.mjs) and [uses](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/uses.mjs) | Keep one descriptor per definition. Collect placements separately, including repeated tables, inline results and inputs. |
| [Source analysis](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/syntax.mjs) and [Inspector traversal](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/trail.mjs) | Reuse the parser and name resolution. Preserve the difference between possible and observed reads before combining them for display. |
| [Engine](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/engine.mjs) and [execution](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/execute.mjs) | Supply the permitted projection inside the isolated runtime, including local helper calls. Keep the existing shared result per ordinary calculation. Store placement outputs separately. |
| [Page layout](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/pages/paper.mjs) and [page fields](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/pages/storage.mjs) | Keep literal strings and the existing numbering switch working. Try ordered text, field and function references. Store stable IDs, include footer uses when retaining definitions and keep derived labels out of the saved document. |

### What causes a recalculation?

[Session refresh](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/session.mjs#L287) can currently skip a prose edit when the calculation plan is unchanged. [Recorded results](https://github.com/muze-labs/cobalt-notebook/blob/6d785635f1aba3e87f8915b56b215ba979b9a97a/src/calculation/records.mjs) also depend on a key derived from the program and inputs. A contents table could otherwise show yesterday's heading even after the writer corrects it.

For the first trial, treat a read of `document` as a dependency on the whole permitted snapshot. Record that read even inside a helper. Refresh readers and their dependants on relevant edits, including moves and changes to placements. Retain the fast path for ordinary calculations. Include the projection and access scope in result validity checks, or skip recording results derived from the document until this works. Reject stale replies.

Build the snapshot once per edit and transfer only permitted data on demand. A guest may sort a local copy without changing the document or another calculation's view. Measure copying, memory and typing latency on a long notebook before adding finer subscriptions. Keep generated views and traces outside the snapshot to prevent a report from retriggering itself.

### What may a local function read?

Treat reading the body, inspecting definition metadata and reading source as distinguishable permissions in the experiment. Keep private annotations, function bodies and credentials out of the body projection. Deny new access to existing borrowed code by default. Construct the allowed view before sending data to guest code. Report an unavailable collection clearly so a failed check cannot look like an empty list.

Follow derived values too. A calculation can copy a paragraph into a result that another notebook requests. For the trial, keep document-derived results local, including indirect dependants, and exclude them from linked reads and automatic publication. Test how a writer can inspect what a generated view would disclose before choosing to share it.

## Second stage — linked documents

First try sharing a tool **without sharing the document**. A local calculation selects the fields a formatter needs and passes those records to a linked function. For example, give it heading levels and titles to format a contents list. Show the data being passed and apply the existing rules for calling linked code.

Then compare three cases with two notebooks that both define `rate`. In the quotation, `$` refers to the current notebook and [`$Rates` refers to the linked notebook](research-roadmap.md#names-for-linked-notebooks).

| Operation | Proposed behaviour |
| --- | --- |
| Call `$Rates.fee(2)` | Preserve the Rates receiver. Calling the function grants no access to the caller's document or to the source of other functions. |
| Borrow `fee` as a local function | Keep the existing decision about using the caller's named values. Require a separate decision before allowing reads of the caller's body or reflection data. |
| Inspect Rates from the quotation | Start with the definitions Rates explicitly exposes. Ask separately for source or document content. Identify each target by notebook and definition ID. Stop at the approved boundary. |

Test the same source under both receivers. Inspector should explain which `rate` each invocation used. A denied or revoked read must make the affected report unavailable and clear any cached result derived from that access. Do not follow links recursively by default.

## Experiments and decisions

Run the trials in order. Each should produce something a writer can use and a reason to keep or simplify the proposed interface.

| Trial | Evidence to look for |
| --- | --- |
| 1. Build a contents table in a template | Rename, move and duplicate a heading. The table updates after a prose-only edit, preserves distinct targets and never counts its own output. |
| 2. Explain the quotation | With interviews off, find both placements and the possible path to `rate`. Switch interviews on and compare the trace. Include a dynamic read and an invalid function. The report identifies uncertainty and never invokes the invalid function. |
| 3. Inspect the inspector function | List its own descriptor without recursion. Deny source access and verify that the catalogue still works. Check that sorting the list does not reorder the notebook. |
| 4. Number repeated tables | Move and delete one placement. References follow the intended occurrence or report a missing target. Re-evaluating the function never increments a counter. |
| 5. Try a running footer | Make one with calculations off. Then use a function that omits the customer on the cover. Check same-size heading edits, manual breaks, Undo, continuous view and a change from 9 to 10 pages. Compare the saved PDF with the body it contains. |
| 6. Borrow the check | Test two receivers, denied access and revocation. A tool receiving only headings cannot read a private paragraph. After revocation, Cobalt stops serving results that required the withdrawn grant. |

**Keep the core small.** If the contents table, the quotation audit and the numbering rule can all live in ordinary templates, keep the shared facts they use. Add convenience collections only when several templates have to reconstruct the same relationship. Revisit access to history and settings separately when a concrete use case requires either.
