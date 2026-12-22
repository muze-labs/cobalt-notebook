# Who gets to know who asked?

**A privacy and reputation stress test for Cobalt Notebook**\
Companion to [Who stands behind this number?](cobalt-private-resolver-and-publishing.md) · 21 December 2026 · Design proposal

The club has published its €540 weekend report. Someone who worked at the door says thirteen guests came in free on Saturday. The report counted twelve. If the challenge holds, the total should be €535.

The committee wants to know whether to approve the accounts. The organiser wants to know who challenged them. Both ask Cobalt to show its sources.

**Can the committee get a better answer without the organiser getting a name?**

Give the person at the door a way to publish the challenge anonymously. Let a second person reproduce the arithmetic, a third check the count and an interested reader find someone they trust to review the result. Let the club correct its report. Then give the organiser access to the public catalogue, the corrected notebook and everything the organiser legitimately knows about the event. What can they infer?

The hardest version of the test has only one person at the door. Removing the name may achieve nothing. The publication preview must make room for that judgement before anything leaves the device.

## What changes in the original proposal

The first design asks which evidence can survive the disappearance of a service. This companion asks which connections should survive **nowhere**, including on a server operated by Muze.

| Earlier design choice | What could go wrong | Proposed change |
|---|---|---|
| Keep a private record linking every release to its source. | One acquired backup identifies the anonymous author. | Offer a separate workspace and a publication with no retained private mapping. Explain the loss of recovery and automatic forwarding before the choice. |
| Preserve element identities when borrowing. | A paragraph UUID identifies the only person who received a particular draft. | Offer a fresh public identity for the work and its elements. Remap internal references consistently. Show which external links and proofs would break. |
| Check for corrections when a document opens. | A resolver learns who reads which work, when and how often. | Check local notices on open. Obtain remote notices independently of reading, or import them by hand. |
| Keep evidence of decisions and delivery. | Receipts become an attendance register for readers. | Record a decision with the decision-maker. Ordinary reading produces no publisher receipt. |
| Find expertise through trusted people. | A useful introduction exposes a private association or becomes an unofficial blacklist. | Let participants share specific recommendations for a purpose and audience. Compute the reader’s view locally and limit onward disclosure. |

The private resolver can keep a full history. The person using it chooses when it should remember anything at all.

## 1. Give the work an identity of its own

A reader may want to recognise the next correction without knowing who wrote the first edition. Offer four ways to publish. These describe what someone chooses to link publicly. They imply no ranking of credibility.

| Publisher’s choice | What a reader can check | What the publisher gives up or reveals |
|---|---|---|
| **Release once** | Compare a file with an independently retained copy or fingerprint. Others can cite it, mirror it under its terms and issue their own reviews. | The file alone gives no basis for recognising a future statement as coming from the same source. |
| **Maintain this publication** | Check later releases and corrections against a key used only for this publication. | Releases are deliberately linkable. Control of a key establishes continuity under the chosen key policy. The person behind it may change. |
| **Use a pen name** | Follow a chosen body of work and recommendations across publications. | Every association with that name helps connect the works. |
| **Publish under a named identity** | Inspect the supplied identity binding and any organisational mandate. | The claimed association is public to the selected audience. Its scope still matters. |

An author can maintain several unrelated identities. A WebID, eName, personal pod address or Muze account should be optional for public distribution. A publication may be carried by a library, journalist, colleague or mirror. An archive can attest that it received a document without claiming to know who created it.

A publication key needs a recovery choice. The author can keep an independent backup, explicitly appoint a successor or accept that losing the key ends verifiable continuity. Show the connections introduced by each option. If the key is lost without a recovery arrangement, readers can still discuss, challenge and reuse the work. Label a new continuation as a separate claim.

### Before release

Build the candidate locally from selected material. Give its author a view of **what a stranger could join together**. Include old URLs, stable element IDs, exact times, hidden cells, document properties, comments, distinctive assets, embedded code, source references, signing keys and external requests. Include the release notice and catalogue entry in this preview. A clean file can be undone by its listing.

Offer a standard presentation, fresh identifiers, removal of optional metadata and a preview of the resulting calculation and attribution changes. If a required credit would reveal the source, offer to replace the material, obtain different terms or stop. Never promise anonymity by silently dropping a required attribution.

An optional local AI rewrite could reduce distinctive phrasing. Compare original and rewrite privately, with special attention to negations, uncertainty, numbers and quotations. The person decides what survives. Distinctive knowledge, examples and the small set of possible witnesses can still identify them. No cloud submission or hidden copy of the original belongs in this operation.

### Who can still know?

Preparing a file, submitting it, hosting it and receiving money are separate events. For each, show the service involved, the information it receives and what the user must trust it to do. A public pen name can coexist with a payment provider that knows the seller. A precise timestamp can link a release to a particular shift. A personal pod URL can undo careful editing.

For high-risk submissions, support export for an independently operated channel such as a participating newsroom’s SecureDrop instance. Cobalt cannot guarantee safety against compromised devices, provider records, traffic correlation or identification from the content itself. Avoid any interface that declares a person untraceable.

## 2. Reputation starts with a question

The *Common Ground* virtual company study began with independent people combining their contacts to find someone qualified for a particular job. Each participant decided which relationships to contribute. Someone who had worked with a person could separately say whether they would recommend them for that work.

Apply the same idea to Cobalt. **Whom would I ask to check this particular claim?**

Imagine Noor is reviewing the club’s accounts. She trusts Leon to find people who understand small associations. Leon has worked with Ada on admissions audits and would ask her again. Ada examined the corrected calculation. With the relevant permissions, Noor’s Inspector can show:

> **Why Ada appears here**\
> You asked Leon for recommendations about club accounts. He recommends Ada for admissions audits.\
> **What Ada checked**\
> She reproduced €535 using thirteen free admissions. She did not see the door list.\
> **What remains open**\
> Whether thirteen people actually entered free.

Someone else opening the identical file might see a different reviewer or no recommendation at all. With the same advisory sources, provenance and notices, both see the same applicable correction. Each can change which sources they trust. Neither sends their contacts to the publisher.

### What people can share

A recommendation is a statement its maker controls. In the first experiment, keep the statement readable without Cobalt. Record who made it under which identity, its subject, the relevant field or task, the maker’s experience, any limits, the audience and whether it may be passed on. Give it a date, an optional expiry and a way to withdraw or replace it.

| Statement | Appropriate use | Inference to prevent |
|---|---|---|
| “I worked with Ada on ticketing.” | Find someone with relevant experience. | I recommend Ada. |
| “I would hire Ada again to audit admissions.” | Consider asking Ada about this task. | Ada approved this report. |
| “I reproduced the calculation in release 3.” | Inspect that check, including its inputs and scope. | I verified the attendance list or any later release. |
| “I trust Leon to suggest reviewers.” | Ask Leon for an introduction within that field. | I endorse everyone Leon knows. |
| “I recommend this anonymous publication for its worked examples.” | Find the work using its public identity. | I know the author or can identify their other publications. |

Apply a recommendation to the narrowest subject it covers. A person, organisation, pseudonym, publication, revision, calculation and reviewer are all possible subjects. Reuse an existing identity when the participant chooses that connection.

### Four independent choices

1. **The recommender** decides whether to say anything, to whom, for what purpose and for how long.
2. **The subject** decides whether to appear in an introduction service or link a particular identity to a profile. Consent to one collaboration never creates a public professional connection.
3. **Each intermediary** decides whether the next person may see, traverse or repeat a relationship. A private note can guide an introduction without exposing the underlying contact list.
4. **The reader** chooses whose judgement to consult and can turn recommendations off entirely. A public catalogue should remain usable with an empty trust network.

Private opinions need no approval from their subject. Public criticism of a release also remains possible without the author’s consent. Offering somebody for contact, revealing a private collaboration and attaching a review to a public document are different actions.

Opting in to discoverability and opting in to onward sharing are separate choices. An expert can leave the directory while a colleague retains a private opinion. Withdrawing from discovery does not erase public statements other people already made about a publication.

### How far may a search go?

Start with direct statements the reader already holds. Add a second step only where the intermediary deliberately permits it. Further introductions require the same choice at every step. A longer path is a reason to ask another question. It confers no additional authority on a calculation.

If Leon may offer an introduction but may not identify Ada, show **Ask Leon for an introduction**. Let Noor choose what to send. She can ask for help with admissions accounting without sending the report. If even the existence of the relationship is private, reveal nothing, including counts or ranking changes. Never let a notebook query the trust network through a formula.

A visiting expert can receive one question, the relevant revision or excerpt and time-limited access. Agree beforehand which part of their answer belongs in the decision record. When access ends, remove the live grant and any withdrawn recommendation from current discovery. A past decision may retain the evidence its participants agreed to preserve. Recipients may still possess earlier copies.

## 3. Make reading a private act

Separate the notebook’s dependency graph from the reader’s trust graph. The trusted reader may bring them together temporarily in Inspector. A shared file, an exported PDF, a screenshot prepared by Cobalt or an AI prompt should exclude that private view unless the person explicitly selects information they may share.

**Opening a self-contained export built by Cobalt should cause zero network requests.** Include local fonts, assets and code where needed. A modified HTML file can contain arbitrary active content. For unfamiliar files, provide a trusted import path that reads notebook data without executing the supplied editor. Treat requests for external data, cloud AI, identity, code execution and access to a private library as separate decisions.

Offer a temporary session without a bookshelf entry, recovery record or synchronisation. Keep separate libraries independent even on the same device. Explain the limits of this promise. Browser history, operating system records, backups and previously synchronised copies may survive outside Cobalt’s control.

### Corrections without a register of readers

Publish notices in collections that can be mirrored and fetched on a schedule independent of which document is opened. Match them locally, including against private dependencies. Offer manual import for disconnected or sensitive work. A very small collection or a feed unique to one author can itself reveal an interest. Show the scope and operator before subscription.

Keep **an important correction remains unapplied** separate from **last checked on 4 June**. Refusing a lookup, losing connectivity, removing a recommender or closing Inspector cannot clear a known defect. Keep reviewer recommendations separate from the [reader’s choice of advisory sources](roadmap/provenance.md#who-needs-to-know-about-a-correction). Keep independent disputes distinguishable from confirmed corrections and show unresolved questions.

A one-off anonymous release can receive independent challenges through its public fingerprint. Without a continuity key or agreed successor, nobody can present a later notice as the original author’s verified correction. A new anonymous edition that breaks every public link may lose automatic warnings. Offer a specific public correction route, a publisher willing to relay them or a clear statement that readers must check manually. A private mapping retained for this purpose is itself sensitive.

## 4. Try to make the design fail

Run these exercises with fictional identities and synthetic records. Use two readers with different contacts, a publisher, a mirror and a reviewer. Give one observer all the records a Muze-operated catalogue, resolver and attestation service would ordinarily have. Give another the public files and knowledge of the club. Repeat after they compare notes.

Record what each observer could learn before and after the exercise. A successful demonstration of one private action is insufficient if the combination reveals the person.

### Protect the source

| Test | Introduce this failure | Pass condition |
|---|---|---|
| A1 · The marked draft | Give each of three volunteers a copy with different paragraph IDs, a different image property and a distinct sentence. Publish one anonymously. | The preview exposes the technical links and warns about differences in the content. After a fresh export, old IDs and image properties are absent, internal links work and the reviewer records any remaining clue. |
| A2 · The sole witness | Only one volunteer could know the disputed count. A local AI rewrite removes their characteristic phrasing. | Cobalt makes no safety claim. The author can withhold the detail, request an intermediary’s help or cancel without an upload. Record whether the observer still identifies them. |
| A3 · The backup | Ask for an anonymous release without a retained source mapping. Inspect the ordinary library, its sync queue, recovery data and a restored backup made afterwards. | No new mapping or automatic cross-library association appears. Explain any pre-existing records and the loss of automatic forwarding. |
| A4 · The lost key | Lose a publication key, then submit a purported replacement and a genuine independent challenge. | The challenge remains available. Without prior recovery evidence, the replacement cannot inherit the original publication’s authority. Readers can still reuse the earlier work. |

### Protect the reader

| Test | Introduce this failure | Pass condition |
|---|---|---|
| B1 · Two reading lists | Give two devices the same notice subscription. Open different files at different times, including one with a remote image and a unique correction URL. | The trusted reader makes no automatic request on open. Scheduled requests disclose no document-specific identifier. Record what the subscription itself reveals. |
| B2 · The curious notebook | Import an unfamiliar HTML copy that requests external data and attempts to include private recommendations in its output. | Import runs no supplied editor code. The notebook receives no contacts or private results. Print, export and default AI context contain no private recommendations. |
| B3 · The stale mirror | Deliver an important correction manually. Disconnect, switch to a stale mirror and withdraw the reviewer’s endorsement. | The warning stays visible, the check date remains honest and the withdrawn recommendation ceases to guide current discovery once the withdrawal is known. |
| B4 · The combined logs | Compare catalogue access, a timestamp request, notice subscriptions, payment records available to the operator and the publication time. | List every link the observer can infer. If an ordinary Muze record identifies the source or reading event in a mode meant to conceal it, change that mode or narrow its stated protection before release. |

### Protect the right to disagree

| Test | Introduce this failure | Pass condition |
|---|---|---|
| C1 · The invisible colleague | Repeat the same expert search with and without a private relationship the reader may not discover. | Names, counts, ordering and explanations reveal no difference caused by that relationship. A separately authorised introduction still works. |
| C2 · A hundred supporters | Republish one endorsement through a hundred profiles. Add a circle of people who recommend each other. | The same statement counts as one source. Where independence cannot be established, leave it unknown. A cycle terminates. Repetition never becomes independent review or a route into an unrelated reader’s chosen network. |
| C3 · The wrong field | A respected software reviewer endorses the editor. A catalogue lists the club accounts as verified. | The reader can see precisely what was endorsed. The endorsement offers no support for the headcount. A public challenge remains visible without joining the reviewer’s network. |
| C4 · The unofficial blacklist | Remove all recommendations for a pseudonym. Repeat with a new anonymous author and with trust features disabled. | Readers can still find the work by title or subject, inspect it, obtain it and reuse it under its terms. No adverse status follows the author to unrelated work. |

### Record the result

For each test, record the observer, the information they started with, the new inference they could make, the evidence for it and the person who could still intervene. Mark the result **passed**, **failed** or **untested** for that specific observer. Keep the report free of real participant identities. A successful local test says nothing about a hosting provider’s logs.

## 5. The smallest useful trial

Use the original €540 file, the €535 challenge, a correction notice and three hand-written recommendations. Keep everything local. Give Noor permission to see Leon’s recommendation of Ada. Give another reader only the report and correction. Let a third reader ask Leon for an introduction without learning Ada’s name.

Ask each reader to explain the calculation, say what remains disputed and decide whom they could ask. Export the report from all three sessions and compare the disclosed contents. Their private reasons for trusting a reviewer may differ. Keep private recommendations and local warnings out of each publication.
Reopen each copy with the same trusted advisory and correction file.
Can the reader recover the warning without learning who raised the issue?
Repeat without the advisory and with a missing source link. Check what
the reader knows about those gaps. Print once with warnings and once
without them.

Then withdraw Leon’s recommendation. Reopen yesterday’s decision and start a new one. Can the participants explain why Ada was consulted yesterday, honour the limits agreed with her and keep today’s search independent of the withdrawn recommendation?

Only after that works, add remote notice distribution and run B1 and B4 with Muze as the observer. Publish the limitations found during the trial alongside the features it demonstrates.

## Design references

- [Who stands behind this number?](cobalt-private-resolver-and-publishing.md) gives the underlying publication, evidence and correction design. The two documents should travel together.
- Muze’s *Common Ground* virtual company study, September 2026, supplies the model of discovery through voluntarily shared expertise and introductions.
- Auke van Slooten’s *Agency*, especially *Name One*, *Cleared* and *Allowed To End*, supplies three tests of institutional power. Can someone observe without consenting, recover from an unjust decision and decide what may end?
- [W3C Verifiable Credentials, privacy considerations](https://www.w3.org/TR/vc-data-model-2.0/#privacy-considerations) and [C2PA security considerations](https://spec.c2pa.org/specifications/specifications/2.4/security/Security_Considerations.html) describe correlation risks and the limits of provenance systems for vulnerable contributors.
- [SecureDrop for sources](https://docs.securedrop.org/en/stable/source/source.html) and [Tor’s discussion of remaining risks](https://support.torproject.org/about-tor/security/attacks-on-onion-routing/) explain why preparing a document and protecting the person submitting it require separate attention.
