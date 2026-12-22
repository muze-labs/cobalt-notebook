# Borrowing, provenance and corrections

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Can a language live entirely in a linked notebook?

**Research direction agreed 20 December 2026.** First build several
working demos or templates in different problem domains. The
[proposed demos](../independent-design-review.md#three-demos-in-order)
include ticket receipts, a quotation and a curriculum review. Keep
examples of rules their authors found hard to express or explain.
Use those examples to choose a language experiment during the
[architecture review](demos.md#architecture-review-after-the-working-demo).

Take inspiration from the STEPS work on small languages for particular
problems. Could a domain expert express a rule in familiar terms and
still let a reader inspect how it works? For example, where would an
author say when to round a monetary amount, or what counts as meeting
a learning objective?

Compare the same change in ordinary JavaScript with an
[authored explanation](../../demos/README.md#edit-how-the-calculation-is-explained),
a composable library like JAQT and a small custom notation. Keep the
choice of interpretation or compilation open. Record the time, code,
new concepts and debugging each approach costs the language author.
Can a document author read the rule, correct a mistake and explain
the result? How much work does the next rule take?

Try keeping the notation, evaluation, diagnostics and explanation
together in a separate notebook. Link to it from a template, then
extend one rule in another notebook without editing the original.
Can both versions coexist? Can readers follow an expression back to
the exact definitions used, including offline? Record every change
needed in Notebook itself and what remains readable if the language
is unavailable. Use that evidence to decide where a language earns
its cost.

**Edit a notebook-defined language.** Give a notebook that defines a
language a way to supply syntax highlighting and syntax checking for
that same revision. Try it in both the editor and Inspector. Can the
author spot a missing closing bracket, jump to the right character
and correct it without running the calculation? Include incomplete
expressions, expected token spans and error locations in the language
tests. Check that the source stays readable when the language is
unavailable or the reader has not enabled its code.

**Test the definitions a notebook provides.** When a notebook supplies
a language, type, operation, rule, explanation or view, include runnable
test cases with that revision. Give each case inputs and an independently
worked expected result or diagnostic. Cover ordinary use, boundary cases
and invalid input. Check what the reader sees and can do. For example,
the two 12s in the [rehearsal plan](../../demos/README.md#the-rehearsal-plan)
must each open the right calculation and highlight different source cells.

Keep validation of a document's data distinct from tests of the validator
itself. Can an author deliberately break a rule, see which cases fail and
compare expected and actual outcomes? When extending a notebook or trying
a dependency update, rerun the original cases alongside the new ones.
Make intentional changes in behaviour explicit. Show which revisions were
tested and distinguish a pass from tests that failed, could not run or
have become stale. Respect the reader's execution permissions.

As part of this comparison, [consider a **Language** pivot](../../.spiral/sources/SRC-20261220-THNM9-5.md#inspector-labels)
in Inspector. Could authors browse reusable operations and their
explainers together? How would they identify an ordinary function as
an operation? Keep **Explanation** on the cell so a reader can reach
its analyser directly. **Uses** and **Used by** describe dependencies.

## Explore and prune the provenance chain

[Maintainer direction, 16 December 2026](../../.spiral/sources/SRC-20261216-8K23W-183.md).
Borrow starts a new notebook and keeps the full known chain of origins.
Each link identifies the source notebook, the exact revision used and
its recorded author. The new notebook has its own editing history.
Anyone who receives the file can read the retained provenance.

Suppose four teams successively adapt a release checklist. The fourth
team has only its own file. Try these two future capabilities.

- **Explore the chain.** Follow the direct origin back through the
  earlier adaptations. Show which exact revisions are available and
  which have only their identifiers and attribution. Bring one file
  back under a different name. Can the reader compare the borrowed
  wording with that revision, even if its author has written more?
- **Prune the chain.** Let the writer keep the full chain, just the
  direct ancestor, or a chosen portion in between. Also consider
  [removing the relationship](../../.spiral/sources/SRC-20261216-8K23W-182.md)
  entirely. Preview what another reader could learn. Check that
  omissions never imply a direct relationship that did not exist.

Try pruning in the fourth notebook, then borrow it again. Inspect the
resulting file offline. Did the source notebooks stay intact? Can an
omitted ancestor reappear through a link or an older saved version?
Decide how to explain the limits of removal for copies already shared.

## Provable provenance

[Clarified question, 16 December 2026](../../.spiral/sources/SRC-20261216-8K23W-185.md).
I have a notebook with a recorded ancestor. Can I prove that a
notebook someone gives me now is that ancestor, even after it changed?

Start with a project notebook borrowed from revision 7 of Muze’s
release checklist. Months later a colleague brings a renamed checklist
at revision 12. Use the evidence kept by the project at borrowing time
as the starting point. Ask three questions separately.

1. Does this candidate contain the exact revision 7 that I borrowed?
2. Does its current revision descend from that revision, or did the
   current branch diverge earlier?
3. If two copies pass the first check, what can I establish about
   their shared past and what remains a choice about which to follow?

In a [reader probe](../../.spiral/evidence/EVD-20261216-8K23W-164.md#checking-a-candidate-ancestor),
a later copy and a copy on a different branch both resolved the pinned
revision. Today the reader checks notebook and revision IDs. It has no
independent check of the contents behind those IDs.

Try recording a fingerprint of each exact source revision at Borrow.
Which content, identities, attribution, links and parent references
should it cover? A move, a change in Turtle statement order or new
edits should leave the earlier evidence usable. Test an altered
revision carrying the same identifiers, identical wording under a
different identity, and a candidate missing revision 7. Distinguish
a mismatch from insufficient evidence.

Try [RDF canonicalization](https://www.w3.org/TR/rdf-canon/) on just
the statements that define revision 7. Check the result against the
fingerprint already trusted in the project notebook. Then try linking
each later revision to its parents by fingerprint, as in
[Git commits](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects).
Can we trace revision 12 back to 7 and detect a broken link?

Give two people copies of revision 7 and have both continue independently.
Both can demonstrate a shared past. If the reader also needs to know
which continuation the original team stands behind, what evidence
from that team would they need?

Repeat offline with a more distant ancestor and no intermediate files.
If the candidate has compacted its history, what evidence would it
have to retain? What can older notebooks containing only identifiers
establish? Keep this check separate from choosing a preferred copy.

## Who needs to know about a correction?

[Reader choice, 21 December](../../.spiral/sources/SRC-20261221-8K23W-413.md#corrections).
Each reader chooses whom to trust for corrections. A future advisory
service could be offered by default. Readers can add or remove any
source, including defaults. Trusting a notice leaves the decision to
apply a fix with the reader.

Derive warnings locally from provenance, linked notebooks and available
advisories. Publishing does not embed the sender’s warnings. Different
readers may see different warnings. Show when checks are incomplete
because links, source evidence or notices are missing. Before printing,
alert the reader to warnings and let them choose whether to include them.
Try reproducing an original edition both ways without modifying it.


[Two proposals for discussion](../../.spiral/sources/SRC-20261221-8K23W-412.md)
extend the [weekend report](../../demos/README.md). Six months later,
a committee opens its saved €540 report. Someone at the door says
thirteen guests came in free on Saturday. The report counted twelve.
Can the committee check the €535 alternative without exposing the
person who raised the question?

**[Who stands behind this number?](../cobalt-private-resolver-and-publishing.md)**
asks how a reader can connect a published claim to local copies and
later corrections. Try a separate correction file offline with code
disabled. Show why the Saturday receipts and committee summary need
attention while Friday’s total and the original plan stand. Can a
reader tell a reported correction from a recalculated result, try it
on a branch and still inspect the original?

**[Who gets to know who asked?](../cobalt-privacy-and-reputation.md)**
tests what that process reveals. Give three readers different private
recommendations. Compare their exports and ask what the organiser could
infer if only one person worked at the door. Withdraw a recommendation.
Can a reader explain yesterday’s decision without relying on it today?

Start locally. Before trying remote notices, compare what leaves the
device with what the author expected to disclose. Check whether a
reader can look for a correction without revealing which report they
read. Revisit [sharing history](publishing.md#which-history-travels-with-a-published-notebook)
and [publishing a private document](publishing.md#5-publish-a-form-from-a-private-document)
with the same example.

## Where would you look for a copy?

[Research direction, 15 December 2026](../../.spiral/sources/SRC-20261215-8K23W-113.md).
In the [three-file example](../../README.md#try-the-muze-knowledge-centre-experiment),
the link from *Muze* to *Project* gives only a URN. Give Ada and Ben
that same link. Can the people and organisations each knows supply a
useful starting point for discovery without either reader having to
assemble a list of places to search?

1. **One Pod.** Start with a local index of identities and the resources
   that contain them. Move a copy, put another notebook at its old URL
   and disconnect. Can the reader still find a cached copy and tell
   which locations need checking?
2. **An organisation.** Give Ada a colleague whose public profile points
   to Muze's index. Give Ben a different route through a project partner.
   Let the indexes list independently edited copies of *Project* that
   their owners chose to share. Show how each result was found. Can
   the readers compare copies and choose where to read or write?
3. **The wider web.** Follow public links between organisations. Try
   overlapping networks, loops, stale entries and a new reader with
   few contacts. Bound the number of requests and the time spent.
   Can readers see where the search stopped and choose to widen it?

Keep the reader's contacts private. Compare building a local map of
advertised indexes in advance with looking them up during a search.
Check which services learn the requested identity or can infer a
relationship. A local miss must never automatically send a private
identifier to a wider audience. Knowing someone, trusting their
recommendations and having access to a copy are separate matters.

**Decision.** Repeat with a hand-picked list of indexes and with a
specific revision only one copy retains. Compare useful copies found,
missed revisions, requests, bytes and time to the first readable result.
What does the network add? Where would a directory such as the
[W3DS Registry][w3ds-registry] help locate an index? Could the same
approach find other RDF subjects in a Pod?

[w3ds-registry]: https://docs.w3ds.metastate.foundation/docs/Infrastructure/Registry
