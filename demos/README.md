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
Copy the Turtle file into the trial's www directory as weekend.ttl.
Use a separate local origin for the demo. In the trial directory, run

```sh
echo '<#me> <http://www.w3.org/ns/pim/space#storage> <./> .' >www/demo-reader.ttl
PORT=4191 node scripts/serve.mjs
```

Select the local public WebID `http://127.0.0.1:4191/demo-reader.ttl#me`
in Account and [open the report](http://127.0.0.1:4191/notebook/#resource=http%3A%2F%2F127.0.0.1%3A4191%2Fweekend.ttl).
Use a fresh browser profile for the original version. Edits are local
to the browser. The static server cannot save changes to a Pod.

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

To reproduce locally, prepare a Workbench trial from this branch, set
`TRIAL` to its directory and run from the Notebook repository.

```sh
cp demos/weekend-columns.ttl demos/columns.html "$TRIAL/www/"
echo '<#me> <http://www.w3.org/ns/pim/space#storage> <./> .' >"$TRIAL/www/demo-reader.ttl"
(cd "$TRIAL" && PORT=4192 node scripts/serve.mjs)
```

[Open the demo](http://127.0.0.1:4192/columns.html). The local shortcut
selects a synthetic reader when no account is selected on that origin.
Run `node test/columns-browser.mjs` from the repository with Chrome
installed and the local server running.

## The weekend with separate column functions

[Open the third demo](http://127.0.0.1:4193/computed.html) and choose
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

The demo link opens revision 20 at a separate address so the browser
can keep any earlier local edits. Reopen the link if you see the
callback ending in `.toArray()` in an older copy.

Revision 20 keeps one row per sale. Enter 61 free seats for Friday.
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

The three functions are editable JavaScript. As in earlier examples,
review code before running it. The special heading and cell controls
recognise this example’s exact row mapping. Changing that mapping
returns to the ordinary table view. Simple field reads, arithmetic and
the example’s rounding expression have worked examples. For unfamiliar
code, inspect the function and result without inferred source links.

To run locally, use a prepared Workbench trial as above.

```sh
cp demos/weekend-computed.ttl demos/computed.html "$TRIAL/www/"
echo '<#me> <http://www.w3.org/ns/pim/space#storage> <./> .' >"$TRIAL/www/demo-reader.ttl"
(cd "$TRIAL" && PORT=4193 node scripts/serve.mjs)
```

With the server running, run `node test/computed-browser.mjs`.
