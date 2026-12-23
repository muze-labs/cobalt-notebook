# Demos and architecture review

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## From a blank page to a working notebook

[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-258.md).
Build a few complete notebooks that people can use as they stand.
Give each its own [typography and layout](layout.md#typesetting-a-live-notebook).
Keep the actual editing history from the blank page through the
finished interactive document. Can a reader learn how to make one
by stepping back through the work?

Possible examples include the following.

- **A project quotation.** Start with a letter to a client. Name the
  hours and rate, calculate the fee and lay out a printable quotation.
  Let the reader change the estimate and see the new total in the letter.
  Start the quotation template on the basic blank page and retain its
  design history. Then try writing a client letter from that template.
  Can the template offer A4 and Letter with matching margins and
  letterhead placement? Check the printed offer in both formats.
- **An event report.** Start with the organiser’s question about sales.
  Bring in [ticket records](tables.md#data-driven-notebooks), explain the rule for
  complimentary tickets and let the reader compare days in the report.
- **A curriculum proposal.** Start with a learning objective. Reuse
  [SLO curriculum data](tables.md#can-a-notebook-query-a-service-i-approve) and
  let a teacher explore which objectives a proposed unit covers.
- **[A stock portfolio](#a-stock-portfolio).** Record holdings, follow
  their market value and optionally manage orders through a broker.

Keep named revisions at the points where the document gains a new
ability or changes its appearance. Explain why the author made each
choice. Let a reader compare an early paragraph with the finished
page, inspect the first calculation, follow the styling changes and
borrow an intermediate version to try a different approach. Check that
the original still works and its history remains intact.

## A stock portfolio

[Maintainer request, 23 December 2026](../../.spiral/sources/SRC-20261223-8K23W-532.md).
Can the same page answer “What do I own?”, “What is it worth?” and
“What if I sold five shares?” before the owner decides whether to trade?

1. **Record holdings.** Start offline with a table of stocks, exchanges,
   quantities and prices in one currency. Calculate each position and
   the total. Leave room beside each purchase to write down the reason.
2. **Follow the value.** Connect a read-only market data API through
   the [private notebook](secrets.md). Keep dated valuations for comparison.
   Show price sources and times. Offline, show the last known prices.
   Flag an incomplete total if a price is missing. Can the owner tell a
   market move from a change in the number of shares held?
3. **Try a sale.** Start with 20 shares. Preview selling five and show
   the remaining 15 alongside the original holding. Keep this experiment
   private. Refreshing prices, recalculating and replaying history must
   never submit an order.
4. **Manage orders.** First try a broker’s paper trading API. Give trading
   separate permission. Review the account, instrument, buy or sell,
   quantity and order terms before explicitly confirming submission.
   Track open orders and request cancellation. If only two shares sell,
   show 18 held and three still pending until the broker confirms their
   fate. After a lost response, check broker status before any retry.
   Undoing a notebook edit cannot reverse a trade.

Share the design as a blank template. Can another person connect their
own accounts without receiving holdings, order history, keys or permissions?

## Independent design review

[Read the comparison](../independent-design-review.md) and
[reproduce the engine checks](../../.spiral/evidence/EVD-20261219-8K23W-387.md).
The review asks which uses of a value should follow edits, preserve
an earlier statement or let a reader try an alternative privately.
It uses existing studies and published accounts. Participant work
remains for later. We tried the [€540 weekend](../../demos/README.md) first.

[Requested during the table experiment](../../.spiral/sources/SRC-20261219-8K23W-333.md).
Immediately after the table cycle, use today's app to test the goals
and roadmap themselves. Walk through real author and reader tasks.
Trace where the UI, data, execution, history and sharing models demand
extra concepts or repeated work. Question decisions by both Auke and Kit.
Identify which assumptions earned their place and which ones to challenge.

Compare earlier local experiments, sibling libraries, published research
and working systems, including literate and reactive notebooks, spreadsheets,
moldable tools, hypermedia and local-first editing. Cite primary sources,
look for counterexamples and explain where analogies break down.
For each strong opportunity compare removing a concept, simplifying the
existing design and adopting a more expressive abstraction. Demonstrate
each promising alternative with a concrete task, including failures,
privacy, offline use, accessibility and cost to authors. Rank recommendations
by impact, evidence and reversibility. Propose small discriminating experiments
and roadmap changes for discussion before committing to a redesign.

Use [document tables and spreadsheets](tables.md#from-a-document-table-to-a-spreadsheet)
as one concrete test of where an abstraction helps the writer.
Include the [toolbar consistency review](../../.spiral/sources/SRC-20261219-8K23W-374.md)
when comparing table editing on the page and in Inspector.

Compare our findings with [Claude’s outside review](decisions.md#outside-review-for-cycle-planning).
Try editing one price in several sentences and hiding its last appearance.
Would storing the price once simplify that task while preserving direct
editing, partial formatting, copy and Undo? Compare the costs with the
shared table we can already edit from Inspector.

Keep the later demo review as a chance to retest the conclusions across
several notebooks and decide what warrants extraction.

## Architecture review after the working demo

Revisit the [security touchstone](security.md#when-working-on-a-sensitive-area)
and plan the separate [independent OWASP architecture review](security.md#independent-owasp-architecture-review).

[Maintainer request, 19 December 2026](../../.spiral/sources/SRC-20261219-8K23W-328.md).
Start this review when we can demonstrate the features through several
different working notebooks. Use those notebooks as concrete examples
throughout the review. Pick a change an author might reasonably want
in each one and trace what it takes to make it.

[Discuss cleanup after the computed table cycle](../../.spiral/sources/SRC-20261220-THNM9-1.md#discuss-cleanup-after-the-computed-table-cycle).
Compare the two table trials with ordinary tables. Which exceptions
can disappear if selection, editing and inspection follow the same
rules? Review the weekend-specific query recognition and source links
before choosing a common design. The [rehearsal trial](../../.spiral/cycles/CYC-20261220-THNM9-4.md)
tests whether the same host can explain unrelated reports. Compare the
cost of recognising author code with the earlier explicit step records
before choosing a longer-term contract.

Revisit the [decision to carry technical debt](../../.spiral/sources/SRC-20261219-8K23W-384.md).
As we build each demo, note where a task stalled, what workaround it
needed and whether the same cost appeared in another notebook. Compare
those observations with [Claude’s ranking](decisions.md#outside-review-for-cycle-planning)
to decide which changes would help and which can wait.

- **What belongs in a shared library?** Identify who else needs the
  same behaviour, which existing library could provide it and what a
  caller would have to understand. Compare that with keeping the code
  in Notebook. Look for assumptions specific to one example that could
  move into its template or a linked notebook.
- **What can we simplify or remove?** Look for duplicated state,
  conversion steps, special cases and layers that make a small change
  hard to follow. Try the simplest promising change against the demos.
  Check whether it makes the code easier to read and alter and whether
  it moves work elsewhere.
- **Which of Auke’s decisions introduced complexity?** Revisit the
  original requests with Auke. For each costly choice, explain the
  user need behind it and point to the code, tests or interactions it
  made necessary. Separate costs of the decision from costs of our
  implementation. Compare a simpler implementation of the same choice
  with a different design that serves the underlying need. Spell out
  what users would gain or lose and which constraints could be relaxed.

Record the strongest examples and recommend what to keep, remove,
simplify, share or reconsider with Auke. Check the alternatives against
the same author tasks, including offline use and keyboard access. Use
the findings to choose follow-up work.
