# Publishing articles, forms and programs

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Which history travels with a published notebook?

[Original proposal](../../.spiral/sources/SRC-20261216-8K23W-178.md) ·
[Decisions of 21 December](../../.spiral/sources/SRC-20261221-8K23W-413.md#history-and-privacy)

Make history an explicit publication step. Preselect kept revisions,
branch points and branch heads, including the main or current branch
and the selected state even between revisions. Omit intermediate editing
steps by default. Let the publisher choose more, less or no history.

Mark branches private while working and revisit that choice at any time.
Exclude private branches by default. If the selected state is private,
ask the publisher to resolve the conflict before release. Try inheriting
privacy on new branches. Check a public merge of a calculation developed
on a private branch containing a guest list.

Show material gaps by default without disclosing their contents. An editor
can omit history from a later edition. Someone with an earlier copy can
still combine compatible histories under the same identity. Test the
[fresh identity option](distribution.md#who-decides-whether-this-is-the-same-notebook)
where reconnecting the two histories is undesirable.

Before release show what will travel, including hidden blocks, retained
history, attribution, assets, linked notebooks and embedded dependencies.
Keep the working copy unchanged. Try a [read-only edition](../cobalt-commercialisation.md#templates-and-read-only-editions)
and check recovery of private experiments.

Preview the edition as a reader. Open it offline in a fresh browser
and inspect the actual file for discarded wording, private descriptions,
unselected branches and links back to private material. Can the writer
keep editing the original with its entire history intact? Check that a
later save cannot silently publish a new draft.

## Can Muze publish an article and keep the working notebook?

[The Muze proposal](../../.spiral/sources/SRC-20261213-8K23W-87.md) connects
the knowledge base to the publishing workflow. Try one article about
a technical decision. Keep the alternatives, experiments and discussion
in the notebook so a colleague can recover why Muze made the choice.
Can someone searching the knowledge base find the current guidance,
then follow it back to the reasoning if they have access?

1. **Choose a revision.** Mark the agreed version and continue editing
   the working copy. Try the [editorial checks](collaboration.md#when-is-a-revision-ready-for-editorial-approval)
   on that exact revision. Can the editor still publish the reviewed
   wording after a new draft has begun?
2. **Preview a static edition.** Assemble the selected article text,
   public byline, images, captions and links. Freeze a calculated result
   at its reviewed value. Inspect the files in a fresh browser without
   notebook access. Check for deleted text, other branches, comments,
   private URLs, hidden metadata and dependencies on the live source.
   Keep the full working history intact.
3. **Hand off to a channel.** Try a website preview and a second
   destination such as a newsletter. Can each use the same edition
   with its own layout? Distinguish preparing the files from sending
   them and confirming publication. Keep a private record of the source
   revision, edition and destination for each successful handoff.
4. **Correct one fact.** Compare the working draft with what went to
   each destination. Update only the website. Can a colleague tell
   what readers saw in the newsletter, what changed on the site and
   what still awaits review? Can they recover the published edition
   after the working history is compacted?

Try manual handoff first. Decide what the knowledge base should index
and what a publishing channel needs before choosing an export format
or automating delivery.

## 5. Publish a form from a private document

**Can the author of the opening budget give other organisers a working
calculator simply by choosing what to ask and what to show?**

Return to the calculation from [experiment 1](calculations.md#1-keep-that-calculation-working). In the private document,
select **Balance for drinks** and ask **Let someone else try this**.
Work backwards from the result. For each value it depends on, the author
can ask the visitor, supply a public value or use another calculation.
Keep intermediate results out of the way unless the author wants to
explain them.

| What the author chooses | What the visitor experiences |
| --- | --- |
| Ask for attendance and free places | “How many people are coming?” and “How many get in free?” |
| Ask for ticket price and printing cost | Two amounts in euros, with no private estimates filled in |
| Reuse the calculation for paying visitors and the balance | With 120 visitors, 20 free places, €5 tickets and €350 printing, the result page says “You have €150 left for drinks.” |
| Show a different message for a shortfall | With 80 visitors and the other answers unchanged, “You are €50 short.” |

Let AI suggest questions, units and an order. Let the author correct them
and try the same questions on one page or as a step-by-step wizard. Can a
visitor go back and change an answer without starting over? Can the author
change the wording without touching the calculation?

**First trial.** Preview a separate public resource locally using a chosen
revision. Assemble it from the approved questions, rules, values and result
presentation. Show everything that would be delivered, including constants
and dependencies. Treat any rule or value sent to the browser as public.
Try withholding the printing cost. If the result would reveal it by
subtraction, ask for a visitor-supplied cost or leave that result out.

[Embark and Claude’s artifact sharing](../cobalt-conversation-review.md#keep-a-useful-result-without-exposing-the-investigation)
suggest testing what stays with a tool. Keep the explanation for the 20
free places. Leave an unrelated attachment and a private discussion in the
author’s working material. Can a recipient use the calculator and explain
its rule without receiving either?

Open the preview in a fresh browser profile with no access to the private
document. Inspect the delivered files and network requests for private
URLs, draft values, notes, history and assistant exchanges. Run two
independent sessions. Answers stay with each visitor and leave the author's
working values unchanged. Change the private calculation and check that
the public version stays put until the author deliberately republishes.

**Then try a survey.** Ask which dates visitors can attend, how many people
they expect to bring and which activities interest them. Let the organiser
use the responses to estimate attendance in the original budget. Can they
compare that estimate with their own before deciding which to use?

A wizard changes how questions are presented. Collecting responses is a
separate choice. Before submission, show what will be sent, where it goes
and who can see it. Test a retry after an interrupted submission and
whether a public summary can reveal an individual answer. Keep the
response destination independent of the private notebook.

**Decision.** Can the author predict what becomes public, and can visitors
tell whether their answers leave the device? Compare the results with the
private calculation at the chosen revision. Record what the environment
could derive from the calculation and what required the author's judgment.
If collecting responses needs a new service, investigate that separately
from publishing a calculator.

## Can we publish a program from a notebook?

[Research question, 18 December 2026](../../.spiral/sources/SRC-20261218-8K23W-305.md) ·
[Literate programming proposal and worked example](../cobalt-literate-programming.md)

Return to [visitor 121](calculations.md#1-keep-that-calculation-working). The organiser
decides that each €5 ticket admits up to two people in the same order.
Can they keep that decision, explain the calculation and give the
booking website a working function without anyone rewriting it?

1. **Keep the example as a test.** Ask the organiser to record €305
   for one order of 121 people. Show why the budget gives €302.50.
   Round up to whole tickets, then change the attendance estimate.
   Does the example still test the original decision? Remove the
   rounding and check that the test fails again.
2. **Build from a kept revision.** Try a standalone tool first. Select
   `revenue` and review every dependency, including the hidden helper
   `ticketsNeeded`. Generate a JavaScript module, tests and a README.
   Moving the explanation should leave the module unchanged. Check all
   three files for private material. Keep the link from each test to
   its original passage private. Run tests only on explicit request.
3. **Hand the files to a developer without Cobalt.** Can they run the
   tests and tell whether to call the function per event or per order?
   Two people booking together pay €5. Booking separately costs €10.
   Which part of the explanation helped them spot the difference?

The proposal reports a check of six examples against a hand-written
module. Extraction from a notebook and the handoff remain untested.
If both work, [try part of a Muze library](../cobalt-literate-programming.md#a-second-trial-with-a-muze-library)
against its unchanged test suite. Can a second developer fix a real
issue starting from the notebook?

## Commercialisation

**Can someone earn a living sharing expertise through notebooks while
readers and authors remain free to choose who they work with?**

[Maintainer direction](../../.spiral/sources/SRC-20261217-8K23W-235.md) ·
[Commercial research questions](../cobalt-commercialisation.md)

Return to this question after people have shown they can [use, learn
and borrow](distribution.md#use-learn-and-borrow) independently. Follow a teacher who
offers a lesson to other teachers through a trusted publisher. Can the
publisher handle the business while the teacher keeps control of the
work? Could another group run a competing marketplace using notebooks?

Try a library update, a publisher disappearing before disclosure and a
reader selling an adaptation after disclosure. Check who can still get
the work, who gets paid and where someone needs permission from Muze.

## Certified calculations as a service

[Maintainer proposal, 23 December](../../.spiral/sources/SRC-20261223-8K23W-533.md).
Would a customer pay for a calculation they can present to a third party?
Try a freely shareable notebook with a paid **Request signed result**
button. Compare a fee per issued credential with a subscription.

1. **Explore locally.** Try different building designs and compare indicative
   energy estimates. Select one design. Show the exact inputs, provider and
   price before sending anything through the [private connection](secrets.md).
2. **Issue a result.** The provider runs a certified algorithm in its
   secure environment and signs a verifiable credential identifying the
   assessed design revision, input snapshot, result, units, calculation
   date, algorithm version and reference to its certification. Keep the
   signing key and proprietary implementation with the provider.
3. **Present it elsewhere.** Give an independent reviewer the credential
   and agreed supporting data. Can they check it without the customer's
   account or Cobalt? Change the insulation in the notebook. Preserve the
   original credential with the earlier design and mark the new estimate
   as awaiting assessment. Recalculation must never trigger another charge.

Use the [W3C Verifiable Credentials Data Model v2.0](https://www.w3.org/TR/vc-data-model-2.0/#dfn-verify)
to distinguish verifying the issuer's statement from assessing its truth.
Can the reviewer check who certified that algorithm version, for which
uses and dates? What independent evidence would they require that the
service actually ran it on those inputs? Test a genuine credential
presented for the wrong design as well as an altered result.
