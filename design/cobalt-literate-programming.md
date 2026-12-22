# Can we publish a program from a notebook?

*Research proposal · 18 December 2026 · [Cobalt Notebook roadmap](roadmap/publishing.md#can-we-publish-a-program-from-a-notebook)*

An organiser writes a budget. A colleague spots a mistake in the ticket sales estimate and adds an example that demonstrates it. They work out the rule together. A third person wants to use it on the booking website.

**How far can they get without anyone having to translate their work into a separate implementation?**

Try using a notebook as the development environment, the source of the software and the place where we explain and test it. Someone reading the explanation should be able to question a step, try an alternative and see what difference it makes. Someone using the resulting software should be able to do so without Cobalt.

## What happens to visitor 121?

Return to [Keep that calculation working](roadmap/calculations.md#1-keep-that-calculation-working). Tickets cost €5 per pair. For 120 people we sell 60 tickets. For 121 people the calculation sells 60½.

The arithmetic is fine. We haven't decided what to charge the last visitor.

Suppose the organiser adds this passage to the notebook.

> We buy tickets for the whole group in one order. Each ticket admits up to two people. If one person is left over, we buy a full ticket for them too.
>
> For **121 people** we need **61 tickets**, which will cost **€305**.

Select the example and choose **Keep as test**. Ask the organiser to confirm the expected amount. The current calculation gives €302.50. We now have a failing test that the organiser can read and correct.

### Explain the rule

For a single order covering $n$ people, where $n$ is a non-negative integer, the number of tickets is

$$
T(n) = \left\lceil \frac{n}{2} \right\rceil
$$

The brackets mean that we round up to the next whole ticket whenever a fraction is left over. In Cobalt, give the following function the name `ticketsNeeded`.

```js
function(people) {
    return Math.ceil(people / 2)
}
```

Name the next function `revenue`. Its second argument is the price of one ticket in whole euros for this example.

```js
function(people, price) {
    return $.ticketsNeeded(people) * price
}
```

The organiser can name the numbers in the paragraph and insert the result of `$.revenue($.people, $.price)` beside them. Changing the estimate to 130 people updates the budget. The example for 121 people stays put.

### Keep the examples

Use an ordinary table. Let the author choose the function, point to the columns that supply its arguments and identify the expected result. The notebook fills in the last column when the author runs the tests.

| People | Ticket price (€) | Expected revenue (€) | Calculated (€) |
| ---: | ---: | ---: | ---: |
| 0 | 5 | 0 | 0 |
| 1 | 5 | 5 | 5 |
| 2 | 5 | 5 | 5 |
| 120 | 5 | 300 | 300 |
| 121 | 5 | 305 | 305 |
| 121 | 7 | 427 | 427 |

The last row catches an implementation that quietly assumes every ticket costs €5. Keep the inputs and expected answers as ordinary editable data. Changing the implementation must never update an expected answer. A reviewer should be able to see when someone changed both in the same revision.

Now try two groups of one person. Two separate orders cost €10. One order for both people costs €5. An estimate based on total attendance alone can still be wrong even when every test above passes.

**Can a reader discover that assumption before reusing the function?** Ask someone building the booking website to decide whether to call it once per event or once per order. See which part of the notebook helps them decide. Try renaming `people` to `peopleInOrder`.

## Publish the software

The roadmap already asks whether we can [publish a form from a private document](roadmap/publishing.md#5-publish-a-form-from-a-private-document). Try the same interaction for a library. Start with what another person wants to use and work backwards.

1. In the Inspector, select `revenue` and choose **Publish as JavaScript module**.
2. Preview the public interface and everything needed to make it work. Show that `ticketsNeeded` will be included as a helper. Its source will be visible to anyone receiving the module.
3. Choose which explanations and examples may accompany the software. Review the actual files and keep a revision.
4. Choose **Build and test**. Generate the files from that revision and run the selected examples against the generated module in a fresh environment.

The first publication could be as small as three files.

| File | What it contains |
| --- | --- |
| `tickets.mjs` | The chosen function and the helper it calls |
| `tickets.test.mjs` | The selected rows as executable tests importing the public function |
| `README.md` | The approved explanation, formula, examples and a usage example |

This is the entire module we would like to get back.

```js
function ticketsNeeded(people) {
    return Math.ceil(people / 2)
}

export function revenue(people, price) {
    return ticketsNeeded(people) * price
}
```

A website can now import `revenue`. A developer can read the module, run its tests with Node.js or take over maintenance with an ordinary editor. No account, Pod, notebook interpreter or AI service is needed.

For this trial, make changes in the notebook and regenerate the files. If a recipient edits the module independently, treat that as a fork. Find out how often people want to bring such changes back before designing a two-way editor.

## Where does the source live?

Cobalt already separates a definition from its appearances in the text. A function can be explained in several places or hidden while its results remain visible. Use that distinction.

- **Reading order belongs to the writer.** Introduce revenue first, explain rounding later and put the counterexample in an appendix. Moving a paragraph or showing a definition twice should leave the module unchanged.
- **The build starts from the selected definitions.** Follow their references, include each dependency once and give each export an explicit name. Include code that might run even if today's examples never reach it.
- **The revision identifies what was built.** Keep a private record connecting each generated definition and test to its source, revision and builder version. Let the author follow a failure back to the row and the passage that justified it.

A mathematical formula deserves its own experiment. For the first trial, the author writes the equation and the JavaScript. They can disagree. Deliberately change one and see whether a reviewer notices. Then try displaying the equation directly from a small set of recognised JavaScript expressions, including division and `Math.ceil`. If Cobalt cannot render an expression faithfully, show the code. A reader should be able to inspect exactly what runs.

## A small first implementation

Try a standalone build tool against a saved revision before adding commands to the editor. The same tool should eventually work from the notebook and in continuous integration.

Use a single notebook and a deliberately small set of pure JavaScript functions. Accept arguments, local arithmetic, selected standard functions and direct calls such as `$.ticketsNeeded(people)`. Resolve those calls to local definitions using a syntax tree. Check the names and scopes before emitting ordinary JavaScript.

The [current Inspector](../README.md#find-where-a-value-is-used) already distinguishes references found in code from reads observed during a run. Neither list alone guarantees a complete build. Try a computed name such as `$[method]`, an unresolved reference and a function that writes to the notebook. Stop the build at the offending expression and explain why it cannot yet travel. Never silently substitute the last recorded result.

Keep inspection and generation separate from permission to execute code. A test run is an explicit action. Use reviewed code for the first local trial. Opening a borrowed notebook must leave execution off.

Put an unrelated private figure, a draft paragraph and a Pod URL in the fixture. Inspect all three generated files for leaks, including comments and examples. Keep the private build record out of the publication. A hidden definition may still be a required dependency, so show the author its contents before including it.

## What would convince us?

**Preliminary check, 18 December 2026.** A standalone Node.js check read the six rows and the JavaScript examples from this document. It supplied a plain object for `$` and compared the functions with the hand-written target module. Both passed all six cases. Removing `Math.ceil` from both made rows 2, 5 and 6 fail. Extraction from a real notebook, the Cobalt runtime and the authoring experience remain untested.

| Try this | Evidence to look for |
| --- | --- |
| Give the organiser the original calculation and the 121-person example. | They can record the expected answer and demonstrate the failure before anyone fixes the code. |
| Replace rounding up with plain division. | The same three rows fail in the notebook and against the generated module. The expected answers survive. |
| Move the explanation, hide the helper and repeat its definition elsewhere. | The generated module stays byte-for-byte identical. |
| Rebuild the kept revision after changing the draft. | With the same builder, all three files match the earlier build. |
| Hand the files to a developer without Cobalt. | They run the tests and use the function correctly for two separate orders. |
| Ask the developer why a lone visitor pays €5. | They can find the decision in the published explanation. The author can trace it back to the original passage. |

If extraction works but the recipient applies the rule to the wrong group, we have learned something important about the documentation. If even this example needs a substantial Cobalt runtime, reconsider the export boundary before extending it.

## A second trial with a Muze library

Choose a small existing JavaScript library with an independent test suite. Recreate one useful part as a notebook. Keep the original suite unchanged and run it against the generated module. Then ask a second developer to fix a real issue using only the notebook as their starting point.

Compare the change with the ordinary repository workflow. How long did it take to find the reason for the old behaviour? Which explanation went stale? Could the reviewer tell whether the requirements changed or the implementation was wrong? What did maintaining the notebook cost?

This is also an opportunity to try part of the Spiral Developer causal chain inside the work itself. Keep the question, competing proposals, decision, implementation and verification together. Let a reviewer branch from the decision and try an alternative against the same examples. Keep the human decision about which version to adopt visible.

If this works, try a helper from Cobalt itself. Then investigate linked notebooks with pinned revisions, a standalone calculator built from the same functions, and a way to follow a production error back to the exact explanation that accompanied the release.

## Earlier work worth trying

- [Donald Knuth, *Literate Programming*](https://www-cs-faculty.stanford.edu/~knuth/lp.html) puts the reader at the centre of the program's organisation.
- [Norman Ramsey, *A Simple Solver for Linear Equations Containing Nonlinear Operators*](https://www.cs.tufts.edu/~nr/noweb/examples/solver.html) is a worked example of a mathematical paper and a working solver produced from one source.
- [Org Babel, Extracting Source Code](https://orgmode.org/manual/Extracting-Source-Code.html) shows how a document can assemble several source files from selected blocks.
- [nbdev, Modular nbdev](https://nbdev.fast.ai/tutorials/modular_nbdev.html) separates notebook testing, documentation and module export into tools that can be tried independently.

The question for Cobalt is where this process can begin. Can someone start with a mistake in an ordinary budget and end up maintaining a small piece of software that other people can understand, verify and use?

## Start with an existing JavaScript file

[Preference from 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md#source-files-the-roadmap-and-ai).
For existing software, first try keeping ordinary JavaScript authoritative
if we can do so simply. The earlier export trial starts with definitions
authored in Notebook. Here the developer already has a working file.

Try `tickets.mjs` alongside `tickets.cobalt.ttl`. Attach the reasoning about
visitor 121 and the example rows to the existing function. Edit the source
in another editor. Rename the function, split it and move a helper.
Can the reader see which examples still apply? Preserve unresolved notes
and let the writer reconnect them. Check that opening the notebook never
rewrites the JavaScript or runs tests without permission.

Compare the work of maintaining those references with
[writing a complete module inside Notebook](roadmap/code.md#write-a-complete-javascript-module-in-a-notebook)
and building from selected definitions. If a simple change requires
maintaining two editable copies of the code, revisit the approach.
