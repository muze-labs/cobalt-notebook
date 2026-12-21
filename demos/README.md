# The €540 weekend

[Open the native file](the-540-weekend.ttl) in the Cobalt Notebook
Workbench trial. It contains synthetic figures and eleven kept revisions.
The attribution uses a fictional organiser. No access to other notebooks
is required.

Read the offer to the youth club with calculations off. Why did raising
the ticket price by one euro cover all twelve guests? Open **History**
to compare the estimate in revision 3 with the mistake in revision 4
and the correction in revision 5. The later blank-count mistake and
its repair are revisions 6 and 7.

In the last revision, choose **… → Enable calculations** beside
**breakdown**. Review the calculations in Inspector, choose **Run**
and close Inspector. The first run needs the interpreter to be available.
Change Saturday's **free** count to 13. Look for 47 paid admissions,
€235 on Saturday and €535 overall. Clear the count. The missing-count
message should replace the amount. Try zero, then Undo. The historical
paragraphs stay fixed throughout.

Try **−1** or **61** for Saturday. Follow the underlined warning
to **Uses → sales** in Inspector. Row 1 is Saturday. Correct **free**
to 12, then lower **visits** to 11. The upper limit follows visits.
The **checks** calculation keeps invalid counts out of receipts while
leaving them editable. The link opens the whole source table.

## Run locally

Prepare the [Workbench trial](../README.md#try-a-cobalt-notebook-in-solid-workbench).
Set `TRIAL` to the directory printed by the preparation script. Run
these commands from the Notebook repository to serve all five examples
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
[The missing branch](http://127.0.0.1:4174/decision.html)

For the [original weekend report](http://127.0.0.1:4174/notebook/#resource=http%3A%2F%2F127.0.0.1%3A4174%2Fweekend.ttl),
select the local public WebID `http://127.0.0.1:4174/demo-reader.ttl#me`
in Account first. The four shortcuts select that reader if no account
is selected. Use a fresh browser profile to try the examples without
earlier edits. Local drafts stay with their original profile and port.
The static server cannot save changes to a Pod.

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
The original file remains independent. Choose **Enable calculations**,
read the rules, choose **Run** and close Inspector.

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

[Open the third demo](http://127.0.0.1:4174/computed.html) and choose
**Enable calculations**. Review the code, choose **Run** and close
Inspector. Try the following with [the computed table](weekend-computed.ttl).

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
Choose **Enable calculations**, review the code, choose **Run** and
close Inspector. This [notebook](rehearsal.ttl) uses the same table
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
run these commands from the Notebook repository.

```sh
node test/rehearsal-browser.mjs http://127.0.0.1:4174/rehearsal.html
node test/analyser-browser.mjs http://127.0.0.1:4174/rehearsal.html
node test/code-path-browser.mjs http://127.0.0.1:4174/computed.html
node test/computed-browser.mjs http://127.0.0.1:4174/computed.html
node test/columns-browser.mjs http://127.0.0.1:4174/columns.html
```
