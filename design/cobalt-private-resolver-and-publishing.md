# Who stands behind this number?

## A private resolver, publication and corrections in Cobalt Notebook

**Design proposal for the research roadmap · 21 December 2026**

[Disclosure preview](#the-disclosure-preview) · [Reader warnings](#what-the-reader-sees) · [15 failure cases](#6-failure-cases-to-run-before-adopting-the-design) · [First experiment](#7-first-experiment-and-boundaries)

A youth club receives a report showing €540 in weekend receipts. The organiser later discovers that thirteen people came in free on Saturday. The report counted twelve. A committee member opens a saved copy six months later, just before approving the accounts.

**What should that person see?**

> **Important correction · The €540 total still uses the original count.**
>
> Harbour Film Club corrected Saturday’s guest count from 12 to 13. That changes Saturday’s receipts from €240 to €235 and the weekend total to €535. This copy still shows the figures issued on 6 May.
>
> **Inspect the evidence** · **Try the correction in a copy** · **Review later**

This is a fictional correction to [The €540 Weekend](https://github.com/muze-labs/cobalt-notebook/blob/ae6d22c2345710f5103929db5b2bfc34aa3fb542/demos/README.md). Friday stays at €300. Only show the revised amounts after checking the calculation or identifying whose estimate they are. If the reader has declined to run code, the warning still works.

Now suppose the same €540 appears in the original proposal, where twelve guests were *expected*. That proposal remains an accurate record of the plan. The correction concerns the count at the door. Cobalt needs to know which claim the number represents.

### Decisions after review

[Roadmap discussion, 21 December](../.spiral/sources/SRC-20261221-8K23W-413.md).
The original proposal below explores mechanisms. These decisions take
precedence when the experiments differ.

- The editor chooses continuity. Readers may combine histories from
  independently published copies. A fork can use fresh internal IDs.
- Giving a copy to one person is publication. Granting access to a
  shared resource is separate. Preview [selected history](roadmap/publishing.md#which-history-travels-with-a-published-notebook)
  and all other disclosures before publishing.
- The reader controls advisory sources, including any suggested defaults.
  A recipient derives warnings from available evidence and linked work.
  Check coverage when the publication omits provenance.
- Before printing, offer a choice about including warnings. Keep a
  reader’s warning display out of the published file.

The following mechanisms are proposals to test. Start with two people, two files and a correction notice. A global resolver can wait.

## 1. What provenance can tell a reader in the age of AI

Imagine an AI produces a convincing replacement for the club report, complete with a plausible discussion, an earlier date and a history of increasingly polished drafts. Every detail inside the replacement agrees with every other detail. What could a reader check **outside the story the file tells about itself**?

The strongest defence is to make the genuine account independently checkable before anyone needs to dispute it. In this case the treasurer kept the original release. A second organisation retained the publisher’s signed statement. A time service witnessed a commitment to that statement before the dispute. The three records give the reader something independent to compare, even if the club has moved its website.

A harder case is a genuine publication based on a fabricated attendance list. All three checks can succeed. The missing evidence is at the door. The Inspector should let the reader follow €540 to the calculation, the submitted count, whoever supplied it and the evidence available for that observation. Where the trail ends, say so.

| Reader’s question | Evidence to show | Limit to state |
|---|---|---|
| Is this the edition the club issued? | Exact release, content match, publisher signature and historical identity binding | A matching UUID or familiar logo alone establishes very little. |
| Did the club actually observe twelve guests? | The source record, who supplied it, how the count was obtained and any dispute | Reproducing the arithmetic cannot verify attendance. |
| Did someone approve it? | An explicit decision covering a particular revision, purpose and scope | Attendance, delivery, opening, authorship and automatic saving each mean something different. |
| Was it available before the vote? | Evidence of publication or delivery to the relevant audience, with times and sources | A timestamp on a private draft establishes no readership or public availability. |
| Is the result still suitable for this decision? | Applicable corrections, scope limits, unresolved objections and last successful checks | A valid signature can outlive the reason to rely on the claim. |

**A missing history is a gap in knowledge.** An anonymous witness, an older document or a person protecting a source may have good reasons for providing little evidence. Offer precise findings such as “The club signed this edition”, “The count is disputed” and “No earlier copy available”. Avoid a single authenticity score or an automatic “fake” label.

The same applies to AI. A person may endorse a result prepared with AI. An agent may publish under a limited mandate. Show the difference when the publisher supplies that evidence. An absent AI disclosure leaves the question open.

## 2. What the private resolver knows

The resolver starts as an index over the reader’s own material. Keep the notebook files, history and evidence in storage the reader controls. A rebuildable index finds them. Back up the private records that cannot be reconstructed from the files, especially acquisition receipts, disclosure decisions and the link between a private source and a public edition.

| Thing | Question it answers |
|---|---|
| Notebook | Which work are we discussing, even after a move or rename? |
| Revision | Which exact state, with which parents? |
| Element | Which passage, input, table or rule within that state? |
| Publication | Whose maintained edition are we following? |
| Release | What did that publisher issue to that audience on this occasion? |
| Copy or location | Where can I read it, and which copy am I editing? |

Two people can continue the same notebook independently. Both may retain revision 7 and produce different successors. “Current” only makes sense relative to a chosen copy or publication. A quotation can stay pinned to revision 7 while a separate link follows the publisher’s releases. A newer release never silently substitutes for a missing citation or executable dependency.

An ordinary file handoff publishes to one recipient. Preview the
selected history, required credit and [packaged dependencies](roadmap/distribution.md#what-should-a-saved-copy-include).
Keep the sender’s private index, activity, trust decisions and acquisition
history out of the file. Show what a recipient could reconnect using
another copy.

### Find a source

1. Look inside the document, then on the private bookshelf and in explicitly connected stores. Match the requested identity, revision and element. Check retained evidence where available.
2. If several copies qualify, show the differences that matter. Let the reader choose a continuation and a separate write destination. Finding a copy confers no right to change it or execute its code.
3. For an unresolved published reference, consult the permitted resolvers. Before a first external lookup, show which service would learn which identifier. Keep private identifiers local by default. Allow an offline file or notice to be supplied by hand.
4. Treat returned locations as candidates. Verify what arrives independently. Preserve conflicting statements and earlier receipts. If the evidence is insufficient, keep the reference unresolved and the last known result clearly dated.

A browser installation may keep this index locally. A personal Solid pod could synchronise selected records between devices. A standalone HTML notebook begins with its own contents. Connecting it to a private library requires an explicit action in a trusted reader. A received page never gets to inspect the bookshelf simply because it contains a copy of the editor.

## 3. Publish an edition

The organiser chooses **Publish**, selects a kept revision and names the audience. Cobalt builds a new edition from the selected material. The working notebook remains private and editable. Publishing again requires a fresh decision about what changed and who may see it.

### The disclosure preview

Give the publisher three views of the exact candidate release. **Read it** shows the recipient’s experience. **Inspect the file** shows the underlying data, embedded assets, code, identifiers, retained history and metadata. **See what leaves this device** lists what each host, resolver, catalogue or witness would receive, including any public listing. An internal publication starts with no public listing or external witness.

| Choice | Options and consequences to show |
|---|---|
| Audience and discovery | Named recipients, an organisation, an unlisted link or public discovery. Explain which controls actually restrict access and what a downloaded copy can retain. |
| Identity and credit | Anonymous, pseudonymous, named or organisational. Show contributor attribution and any identity exposed through a signature, source address or stable identifier. |
| History and discussion | Selected state only, chosen revisions or a deliberately shared history. Include an approved explanation separately from a conversation. Show omissions without leaking discarded text. |
| Sources and code | Embed, link, substitute a recorded result, or omit where feasible. Show whether the recipient can inspect, reproduce, modify and redistribute the result. Inspect hidden definitions and test data too. |
| Review and evidence | Choose which attestations, mandates, AI contributions and review statements travel. Keep qualifications attached to the statements they limit. If separation would mislead, omit the whole claim or obtain a narrower statement. |
| Terms and corrections | Preview the licence for this edition, required credit, any incompatible source terms, links used to find corrections, remaining coverage and who operates each correction channel. |

Generate the export from an allowlist. Inspect the serialised result in a fresh profile with no private storage. A hidden paragraph, an old undo step or a private URL in the HTML is still a disclosure. If a licence, privacy or evidence requirement cannot be met, identify the affected material and offer a way to remove it, seek permission, change the audience or cancel.

Keep a private record of what was actually issued, its source revisions, audience or distribution route, release fingerprint and selected disclosures. A public download need not identify the reader. Build the preview locally. A cancelled preview sends nothing. A failed submission stays pending until the publisher can establish which services accepted it.

### What follows a copied notebook?

Keep three decisions independent. The author can retain the complete source privately, publish only a summary, and still give readers a way to learn about defects.

| Route | What travels | Remaining risk |
|---|---|---|
| Direct | A reference to the source’s correction notices and enough information to check applicability | The reference or lookup may expose the source relationship. |
| Through the publisher | Only the downstream publication’s correction route. Its publisher maps upstream notices to affected releases privately. | A silent or defunct intermediary can break the chain. Show who is responsible. |
| Offline or undisclosed | Enough information to match manually supplied notices where available | Show “No automatic correction checks for this source”. Explain the loss before publishing. |

A publisher can issue a warning in their own words, referring only to the affected edition and result. Never expose a private source automatically. An opaque identifier can still correlate readers or reveal a relationship. Test that risk before adopting it.

**What can the next reader discover?** Try the same correction with
a full source link, a publisher relay and a fresh identity with no
mapping. Warn the publisher about lost coverage in the preview. A
publisher may issue an explicit correction as a separate statement.
The reader’s local warning is never inserted automatically into the work.

## 4. A correction belongs to the affected claim

A correction is a separately identifiable, dated statement. It can arrive before anyone knows the fix. Keep it available independently of a new edition so readers of pinned revisions can find it.

Keep the notice small enough to exchange as a file. A person should be able to read it without running the affected notebook.

- Who issued the notice, in what capacity, and what supports their authority.
- Which publication, releases, revisions and elements are affected. Include the relevant input conditions or use, and distinguish confirmed scope from suspected scope.
- What is wrong, how serious the consequences may be, what to do now and where to inspect the evidence.
- Which replacement or repair is proposed, if any. Record later amendments, disputes and withdrawals against the original notice.

A publisher can correct its own release. An independent researcher can challenge it. A school may issue guidance for its own staff. Label each separately. Surface relevant, credible independent challenges even when a publisher disagrees. Keep unverified submissions available for review without letting a stranger label every notebook defective. Explain the reader’s filtering policy and who selected it.

### Follow the consequences

When a notice arrives, validate its source and scope, retain it locally and follow the dependency graph backwards from the affected element to its uses. Follow imports, embedded copies, published results and known derivatives. Stop at a missing link, retain uncertainty and avoid counting cycles twice. A dynamic calculation may reveal only the path exercised with particular inputs.

For the weekend example, the path runs from Saturday’s count through paid admissions and Saturday’s receipts to the total and the committee report. Friday’s receipts remain unaffected. A pasted €540 without a source link cannot reliably be recognised. Give the author a list of publications to review and a way to issue a downstream notice without identifying recipients publicly.

### What the reader sees

Show an important warning above the open notebook, beside affected results, in Inspector and in the bookshelf. Make it accessible by keyboard and screen reader. Alert the reader before printing and let them include or omit it. On publication, let recipients derive their own warnings. A previously printed page cannot update itself.

| Situation | Behaviour |
|---|---|
| Important correction applies | Name the consequence and affected result. Keep the warning visible when the reader closes Inspector, reopens offline or chooses **Review later**. |
| Relevance is uncertain | Identify the possible dependency and what is missing. Offer inspection. Never claim the total changed without support. |
| Reader keeps the old result | Record the reason privately if offered. Continue to show that the correction remains unapplied. |
| Reader tries a fix | Open an independent branch, compare affected results and request any new permissions. The original warning remains. |
| Fix accepted | Confirm the affected dependency or claim was repaired and check downstream results. Clear the outstanding state only for that copy and scope. Undoing the repair restores the warning. |
| Notice disputed, withdrawn or inapplicable | Keep the issuer’s account, contrary evidence and decision separately. A verified withdrawal or demonstrated non-applicability can close the relevant warning. Test dismissal separately from repair and from changing which sources the reader trusts. |

**Freshness is independent of the warning.** “Last checked 4 June · two of three sources reached” can appear beside “Important correction outstanding”. Going offline, deleting a feed, changing resolver or receiving an older catalogue must never clear a known defect. After a successful check with no findings, say which sources were checked. With no check, say “Never checked”.

Check local evidence on open. Try scheduled checks with consent and manual import as proposed in the [privacy study](cobalt-privacy-and-reputation.md#corrections-without-a-register-of-readers). A local library can fetch a publisher’s notices in bulk and match them privately. Across disconnected devices, merge retained notices by identity and preserve conflicting decisions. A reconnected old copy cannot undo another device’s knowledge by omission.

## 5. Evidence that survives a change of host

Reuse the Solid Workbench proposal’s distinction between a signed request, a service’s receipt and a timestamp attestation. Keep each statement small enough that the next person can understand who observed what.

**Preserve two kinds of match.** A logical revision can survive a move, a different Turtle serialisation or a replacement editor. Define exactly which content, identities, parent references, dependencies and attribution its fingerprint covers. Separately identify the exact distributed file, including its executable editor and assets. A valid content match cannot vouch for a substituted HTML wrapper. Check an untrusted file with an independent reader before running any embedded code.

For a deliberately published edition, offer to retain the selected release, signed statements, historical key and delegation evidence, validation policy, receipts and time evidence together. A future reader should be able to check the retained material without contacting Muze. Mark checks that still need current information. A redacted edition needs its own statement over the material actually disclosed.

**Keep the decision trail with the decision.** A reviewer can record the exact revision, evidence considered, unresolved warnings and reason for acting. The publisher separately records issuing a correction. Neither can claim that an unknown recipient has read or applied it. Record delivery, acknowledgement, repair and reconsideration only where each was observed. No global register of readers is required.

### Which clock?

An author dates a draft 1 January. An independent witness timestamps its signed fingerprint on 3 January. Paying subscribers receive it on 9 January. The public catalogue lists it on 1 February. A committee votes on 20 January.

The witness supports a claim that the committed material existed by 3 January under that witness’s clock and trust assumptions. Establishing what the committee could have known requires evidence about access and delivery. A catalogue listing alone cannot establish that the file could be downloaded. Record claimed edit time, observation, publication to a particular audience, receipt, review and incorporation separately. Leave unknown times unknown. Parent links determine ancestry even when offline clocks disagree.

Muze’s experimental Attest service is a candidate witness. A Muze signature relies on Muze’s clock and key. A later independent observation can bound when that receipt existed. It cannot retroactively verify the exact time Muze claimed. Let the publisher choose witnesses or decline the disclosure. Even a fingerprint and the timing of a request can reveal information.

### Where the market fits

A publisher can host a release on a pod or ordinary web server, advertise it through several catalogues and use a payment provider of their choice. A resolver finds possible sources. A catalogue helps readers choose. Neither gains authority to approve, license or execute the work through discovery alone.

For a purchase, keep the offer and terms at acquisition, the release covered, a receipt for the rights granted and any update period. Keep buyer details private. A payment confirmation alone does not describe the licence. A change to the current offer leaves the earlier evidence intact. Send important defect notices even after paid updates expire. A warning can be available to everyone affected while a replacement edition has separate terms.

## 6. Failure cases to run before adopting the design

Use synthetic material. Give a second reader only what would actually travel. Repeat with the original host unavailable. The scenes from *Emergence* suggest what to test. The proposed responses are product choices.

### Genuine evidence, misleading conclusions

| Failure to introduce | Proposed response and acceptance test |
|---|---|
| An AI reconstructs a convincing earlier history, reusing the notebook and revision IDs. | Compare with a previously retained fingerprint from another party. Show a mismatch for changed content and insufficient evidence when no independent record survives. Never backdate the reconstruction from its own metadata. |
| A genuine publisher signs a false headcount. Ten catalogues repeat it. | Follow all ten listings to the same observation. The reader can see one source, a valid publication and a contested count. Independent hosting adds no independent witnesses at the door. |
| A qualification disappears in a summary, as in *Agency*, “What the Source Supports”. | Approve a calculation for one turbine class. Borrow it for another. The second reader sees the original scope and no transferred endorsement, even in an exported summary. |
| A silent reviewer is counted as consenting, as in *Agency*, “Name One”. | Repeat with an observer, an objector, an unanswered invitation and an explicit approval. Only the last produces a human approval. An agent’s delegated act identifies the agent and mandate. |
| A filtered history makes an unfunded alternative look disproved, as in *Agency*, “The Unfinished Run”. | Publish selected revisions. Mark the history as selected. Where disclosure permits, distinguish “never tested”, “funding ended” and “failed”. A missing branch supplies no finding. |

### Corrections that fail to protect someone

| Failure to introduce | Proposed response and acceptance test |
|---|---|
| A correction reaches the source after a report has entered an approval queue. | Update the pending decision as well as the notebook. Place the warning before the approver and offer pause or reconsideration. Record when it reached someone able to act and whether the deadline had passed. |
| A person’s standing is restored while a delayed release misses its deadline, as in *Agency*, “Cleared”. | Find affected holds and notify their owners. Offer to restore the prior queue position or escalate. Keep the missed deadline visible until someone addresses the consequence. Correcting a record alone does not repair the loss. |
| A publisher disappears after hiding an upstream dependency. | Where a direct route exists, import the source notice through another resolver. Otherwise show the broken route and the last check. Never claim to detect corrections that no remaining link can reveal. |
| A resolver withholds the latest correction or serves conflicting releases. | Compare independent observations and locally retained receipts. Preserve the warning, show the disagreement and let the reader choose another source. With only one observation, completeness remains unknown. |
| A changed key, expired mandate or spoofed notice appears to withdraw a correction. | Check authority for the particular release and action using retained evidence. Keep the warning while uncertain. Separate a legitimate key rotation from an inability to establish past authority. |
| A fix changes code, requests new access or repairs only one of two imports. | A trial cannot inherit new grants. Check both imports independently. The second affected path keeps the notebook warning visible, including after a restart. |

### Exposure and power

| Failure to introduce | Proposed response and acceptance test |
|---|---|
| A pupil agrees to show work for one lesson. A school later publishes the method, as suggested by *Agency*, “Allowed To End”. | Recover the method at another school. Search the file, history, catalogue, thumbnails and notices for the pupil’s contribution. It must be absent. Explain what an independent participant might already have kept. |
| A lookup leaks a reader’s interests or a private reputation flag follows an unrelated file. | Observe network requests from a fresh device. Local use sends nothing. Refusing remote checks preserves reading and editing. A challenge to one release never becomes a global judgement about its author. |
| Subscribers exploit early notice while everyone else waits, as in *Chrysalis*, “Good Standing”. | Run an urgent correction through paid and public routes. Measure when each reader can act. Keep critical alerts available outside the paid feed and investigate unequal delays, even when both services meet their own targets. |
| A seller changes the licence, closes the shop or loses the payment provider. | On a fresh offline device, recover the acquired release and terms from the buyer’s own copy. Identify any missing evidence or still-hosted dependencies. Do not promise future delivery by a vanished supplier. |

## 7. First experiment and boundaries

Cobalt already [selects local copies and reads pinned revisions](https://github.com/muze-labs/cobalt-notebook/blob/ae6d22c2345710f5103929db5b2bfc34aa3fb542/src/calculation/records.mjs). Its [execution decisions](https://github.com/muze-labs/cobalt-notebook/blob/ae6d22c2345710f5103929db5b2bfc34aa3fb542/src/calculation/decisions.mjs) are local. Preserve that boundary. The earlier single-file experiment demonstrated offline editing and saving a new copy. It did not establish safe publication, verification or correction delivery.

**First, prove the warning locally.**

1. Keep the 12-guest proposal, a receipts report using the same number and a committee summary that imports the report’s total. Keep an unrelated Friday-only summary as a control.
2. Exchange the report with a second person. Give them a separate correction file for the Saturday observation. Start disconnected, with calculations disabled. Require no network, registry or payment service.
3. Ask the reader which figure they would approve and why. They should find the affected report and committee summary, understand why the proposal and Friday stand, and distinguish the reported correction from an independently recomputed result.
4. Postpone, close and reopen. Try the change on a branch. Accept it in one copy. Reopen the original. Check that the warning follows each affected use, the repaired copy gives €535, and the original €540 remains inspectable.

**Then test publishing.** Repeat with a deliberately private source. Inspect the exported bytes and network traffic. Publish an internal edition with a direct correction route and a public edition with publisher-mediated notices. Remove the publisher and compare what each reader can still learn. Ask the author to predict that difference from the disclosure preview before publishing.

**Finally, remove Muze.** Move a release to another host, resolve it through an independent catalogue and verify the retained receipt with the original host and every Muze service disabled. Demonstrate a conflicting account and a missing record. Document which claims remain impossible to establish.

Record what each person saw, what they could still change, what escaped and what arrived too late. Keep the first implementation inside the experiment until a second application needs the same resolver behaviour.

### Decisions to revisit with evidence

- Which relationships can survive copying, pruning and selective disclosure without making private work traceable?
- When should a challenge interrupt a decision, and who may make that judgement for an organisation? Can an affected person contest it in time?
- What minimum evidence lets an independent reader compare logical revisions across different serialisations and different editors?
- Can a reader receive critical notices without identifying their library to a service, even after an intermediary disappears?

## Related work

- [Cobalt research roadmap](https://github.com/muze-labs/cobalt-notebook/blob/ae6d22c2345710f5103929db5b2bfc34aa3fb542/design/roadmap/provenance.md#provable-provenance) and [independent design review](https://github.com/muze-labs/cobalt-notebook/blob/ae6d22c2345710f5103929db5b2bfc34aa3fb542/design/independent-design-review.md). Start with identity, borrowing, evidence and publication history.
- Muze working papers, *Verifiable provenance, signed changes and timestamp attestation* (8 November 2026) and *The Emergence tests* (8 December 2026). See also Auke van Slooten’s *Emergence* trilogy, especially *Agency* and *Chrysalis*.
- [W3DS eNames](https://docs.w3ds.metastate.foundation/docs/W3DS%20Basics/W3ID) and [PKARR](https://pubky.org/pkarr/). Compare ways to find a publisher after a move. Test who controls registration, recovery and availability before choosing a service.
- [OPDS acquisition links](https://specs.opds.io/opds-2.0.html) and [ODRL offers and agreements](https://www.w3.org/TR/odrl-model/). Keep discovery, checkout and evidence of rights separable.
- [W3C PROV](https://www.w3.org/TR/prov-dm/), [RFC 3161](https://www.rfc-editor.org/rfc/rfc3161) and the [C2PA explainer, §7.2](https://spec.c2pa.org/specifications/specifications/2.3/explainer/_attachments/Explainer.pdf). Compare how they describe derivation, evidence of time and the limits of authenticity claims. None is a prerequisite for the local experiment.
