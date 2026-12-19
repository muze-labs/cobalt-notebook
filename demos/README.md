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
