# What should feel familiar in Cobalt?

*Research note · 17 December 2026 · Proposed experiments for [Cobalt Notebook](https://github.com/muze-labs/cobalt-notebook)*

A useful first encounter would be an ordinary report with a mistake in it. The reader corrects Saturday’s ticket price. The total in the next paragraph changes. Now the reader has a reason to ask how the author did that.

The design question is which familiar actions can teach someone enough to invent the next step themselves.

## A spreadsheet between paragraphs

Add a spreadsheet block called `sales`. Let people paste a rectangle, navigate with the keyboard, edit individual cells and select a range. Supply A, B and C as initial property names. Offer to use the first pasted row as headings. People should be able to postpone that decision.

| | day | tickets | price |
|---:|---|---:|---:|
| 0 | Friday | 60 | €5 |
| 1 | Saturday | 60 | €4 |

> We took **€540** over the weekend, of which **€240** came in on Saturday.

The row numbers are the array indexes. Euro signs belong to the display in this example. In the Inspector, the data behind the block should be as ordinary as this.

```js
const sales = [
  { day: "Friday", tickets: 60, price: 5 },
  { day: "Saturday", tickets: 60, price: 4 }
]
```

[JavaScript arrays start at zero](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array). Try showing 0 and 1 in the gutter while authoring a formula and omitting the gutter in the finished report. See whether people get the second row right on the first attempt. Putting 2 next to a row that inserts `[1]` would give them two numbering systems to learn.

### Let the writer decide what stays the same

| What I mean | JavaScript in Cobalt | What happens when I insert Thursday above Friday? |
|---|---|---|
| The price in the second row | `$.sales[1].price` | Now reads Friday’s €5. |
| The price in this particular row, which I named saturday | `$.saturday.price` | Still reads €4. |
| The first row whose day currently says Saturday | `$.sales.find(row => row.day === "Saturday")?.price` | Finds the matching row wherever it is. Changing its day can change the answer. |

The third example is a useful discovery for someone learning JavaScript. It needs no new command. [find](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find) returns the first match, and there might be none. A name and a search answer different questions.

**Reuse Name value on a row.** Select the row header and name the row `saturday`. Clicking the price while writing a calculation can now insert `$.saturday.price`. Before the row has a name, insert `$.sales[1].price` and highlight the source. When both forms are possible, show the alternative in Inspect. Leave earlier positional expressions alone unless the writer chooses to change them.

An editable day cell and a row name have different jobs. Changing “Saturday” to “Sunday” keeps the same named row. Show both the name and the current contents when inspecting it. A useful counterexample is a recurring event where the reader really wants whichever date falls on Saturday.

**Sort the view** can leave the underlying array unchanged. **Move a row** changes the order of the array. When the displayed order differs, show the source index while pointing. Test this with a new user before committing to both operations. Start with moving rows if the distinction is too costly.

### How the same action can teach programming

At the end of the sentence, choose a calculation. Click Saturday’s ticket count, type `*`, click its price. Let the writer see the exact expression as it forms. Cobalt can supply the surrounding `return` used by its calculation editor.

```js
return $.saturday.tickets * $.saturday.price
```

The same writer can replace one reference, try a different operator, or turn the arithmetic into a reusable function.

```js
function revenue(row) {
  return row.tickets * row.price
}
```

A computed column can apply that function to each row. A paragraph can use it once or add the results for the whole weekend. Cobalt can make the function available as `$.revenue` in both calculations.

```js
return $.revenue($.saturday)
```

```js
return $.sales.reduce((total, row) => total + $.revenue(row), 0)
```

The function itself runs in an ordinary JavaScript console. Cobalt supplies the notebook scope, recalculation, history and permission checks. Keep those responsibilities visible. A formula added by pointing must be just as inspectable and editable as one the writer typed. Opening a document or inspecting a value must leave permission to run code unchanged.

### A few rules worth testing early

- Use the exact heading. A space gives `row["Ticket price"]`, following [JavaScript property access](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Property_accessors). Preview affected references before renaming a heading. Be explicit about computed property access that the editor cannot reliably rewrite.
- Give blank or duplicate headings distinct provisional names and retain the original pasted text for correction. [D3’s CSV reader](https://d3js.org/d3-dsv) uses this same array-of-objects shape and documents how duplicate headers can lose data. Keep column order and headings available even when there are no rows.
- A named row should be the same object as the corresponding array entry. A calculation that reruns `sales[1]` every time would silently change its meaning. Keep the name attached to the row in the document model. Resolve the name when preparing the notebook scope. Reuse an existing identity if available. A deleted target warrants a visible missing reference and Undo.
- A property such as `sales.saturday` is legal JavaScript, but the array returned by `map()` and a JSON export both omit it. A notebook-level name fits the existing `$` convention. If two tables both need a name, try `ticketSaturday` and `barSaturday` before designing another namespace.
- Empty input, zero and text pasted into a number column need different feedback. Test a free ticket, a missing price and a pasted currency string. Show the actual value and type the calculation receives. Do not silently turn an unknown price into free admission.

**Technical check.** I ran a standalone Node.js experiment with the data above. An object reference survived a view sort, insertion and reversal. Serializing the array and named row separately and reading them back lost their shared identity. Saving the row association and resolving it again on load restored it. Deleting the target produced a detectable missing reference. This checks JavaScript behaviour and one possible persistence strategy. Cobalt integration, undo, synchronisation and usability remain untested.

## What earlier projects can teach us

### Google Wave and Google Docs

[Google reported insufficient adoption](https://googleblog.blogspot.com/2010/08/update-on-google-wave.html). [Kaewkitipong’s study](https://doi.org/10.1109/HICSS.2012.215) analysed forum discussions and accounts from people who had stopped using Wave. Complexity and little perceived advantage featured prominently. Limited invitations also made it hard to assemble a group. [Ars Technica staff](https://arstechnica.com/information-technology/2010/08/google-wave-why-we-didnt-use-it/) described losing track of new messages and having others see unfinished typing.

[Writely cofounder Sam Schillace](https://sundaylettersfromsam.substack.com/p/how-did-you-think-of-google-docs) recalls how strange collaborative browser editing sounded at first. [Google Docs went on to support many uses](https://blog.google/products-and-platforms/products/workspace/happy-15-years-google-docs/). The comparison suggests a hypothesis. A person could recognise a document and start writing even while the consequences of shared editing were new.

One person should be able to correct a report and send a readable result through their usual channel. A recipient should know whether they have a copy, a shared original or a proposed change before they edit. Test whether they can find what changed since their last visit.

### VisiCalc, Lotus Improv and Excel

[Dan Bricklin’s account](https://nntrn.github.io/read-tedx/transcripts/dan_bricklin_meet_the_inventor_of_the_electronic_spreadsheet.html) is strikingly close to our problem. His first idea let users put numbers anywhere and point at them. Explicit names interrupted the work. Generated serial numbers were hard to locate. The grid made the address itself a way to find the value.

[Improv creator Pito Salas](https://medium.com/pito-s-blog/why-improv-didnt-succeed-3e06a43acf73) suspected that fixing the messiness of spreadsheets had cost his product the freedom to grow one informally. This is a retrospective interpretation. It is a good reason to try an incomplete, untidy price list before testing a polished template.

[Older Excel versions](https://download.itadmins.net/Technology/Excel%202002%20Formulas.pdf#page=108) accepted row and column labels together. The difficulty was seeing how Excel resolved them. [Apple Numbers](https://support.apple.com/guide/numbers/calculate-values-using-data-in-table-cells-tan727173a8/mac) supports header references alongside coordinates. [Soulver](https://documentation.soulver.app/documentation/line-references) lets someone pick a previous result to reuse it directly.

Keep pointing, rectangular selection and immediate feedback. Make names optional. When someone picks a cell, show the real expression and let them follow it back. A row formula provides a natural alternative to learning how to pin coordinates before filling down.

### CrossData, Chronicle and Scratch

[CrossData](https://hci.ucsd.edu/papers/crossdata.pdf) connected writing with data. Eight participants completed the evaluation tasks and appreciated being able to answer questions while writing. Some changed approximate figures into exact ones to satisfy the software. Watch for people rewriting perfectly good prose to please Cobalt.

[Chronicle](https://www.cs.tufts.edu/comp/250VA/papers/grossman2010chronicle.pdf) let image editors point at part of an image and retrieve the steps that made it. Eight experienced participants rated this highly after instruction. [Research on over 2.4 million Scratch projects](https://www.microsoft.com/en-us/research/publication/remixing-as-a-pathway-to-computational-thinking/) found an association between remixing and later use of programming concepts. Neither finding establishes how beginners will learn Cobalt.

Let the reader point at €240 and ask two questions. “How is this calculated?” leads to the current expression. “How did you make it?” leads to the revision where the writer first connected it, if that history was shared. Let the reader borrow that stage. This gives the planned history of a worked example a second use as a tutorial that starts at the reader’s question.

### Upwelling and Patchwork

[Interviews with 30 collaborative writers](https://research.ibm.com/publications/why-users-do-not-want-to-write-together-when-they-are-writing-together-users-rationales-for-todays-collaborative-writing-practices) found reluctance to adopt simultaneous editing for all work. [Upwelling](https://www.inkandswitch.com/upwelling/) explored private drafts and review. [Patchwork](https://www.inkandswitch.com/patchwork/notebook/2024-version-control/06/) let a writer turn recent edits into a branch after making them.

A person may discover that a change is an alternative only after seeing the result. Let them keep both versions then. On a shared document, give them a private place to try the change first. Moving an edit later cannot undo disclosure.

## Three trials that could change the design

1. **Can a recipient become an author?** Give a spreadsheet user the ticket report. Saturday’s price was €5. Ask them to correct it, explain the new €600 total and add Friday’s revenue to a sentence. Then give them an unrelated quotation to work on alone. Record whether they can adapt the expression without an assistant, a tutorial or a programmer.
2. **Does a name earn its keep?** Start with two identical ticket counts and different prices. Ask for Saturday’s price in a sentence. Insert Thursday, move Saturday and rename the day. Ask for a prediction before each edit. If people consistently expect a clicked cell to follow the row, revise the default interaction. Keep the meaning of JavaScript indexing intact.
3. **Can a colleague disagree safely?** In the [quotation example](https://github.com/muze-labs/cobalt-notebook#cobalt-notebook), six interviews at two hours and €150 cost €1,800. One colleague offers €125 per hour. Another proposes an extra hour for review. Ask the recipient to try both (€2,250), send just the rate proposal and recover the original. Ask both people what the other can see. A wrong answer about privacy matters even if every total is correct.

The [current prototype](https://github.com/muze-labs/cobalt-notebook#write-a-figure-into-a-sentence) already has named values, an Inspector and calculations. The [roadmap](https://github.com/muze-labs/cobalt-notebook/blob/main/design/research-roadmap.md#lists-and-records-as-named-values) already asks what should follow Saturday after reordering. The proposed spreadsheet block gives us a concrete way to answer that question before expanding the formula language or adding another data store.
