# Cobalt Notebook project context

Intake status: Complete

On 12 December 2026 the maintainer confirmed this project context,
including the Workbench defaults and local integration policy.
Spiral Developer lives in [`.spiral-core/`](../.spiral-core/AGENTS.md).
Cobalt Notebook keeps its project context and cycle records in `.spiral/`.

## Direction from the maintainer

**Purpose and people.** Help people recover earlier thoughts, combine them
with experiments and code, and understand how a result changed their thinking.
Start with the maintainer's own scattered notes. Test whether someone with
another purpose can introduce behaviour we did not anticipate, independently
of the original developers.

**Posture and prior decisions.** Exploratory research for the Solid Workbench
ecosystem. A document is how someone experiences material. Storage and
distribution are separate decisions. Keep stable locations for retrieval
and independent identity across copies. A reference can rely on context
where the material is already available. Include AI early. Treat existing
Cobalt implementations and the Solid Design mockup as sources of examples
and counterexamples. The primitives, app boundaries and storage layout
remain research questions.

**Commitments to test.** Let meaning arrive after the event. Preserve enough
working history to reconsider an assumption, allow an explicit revision
with an optional description, and reconstruct retained states after
compaction. Let a writer grow a tool through ordinary use and publish a
different view, such as a survey, while keeping the source private. Keep
disclosure, running behaviour, applying edits and collecting responses
separate choices.

**Future direction.** The [research roadmap](../design/research-roadmap.md)
contains five proposals. The maintainer [accepted the first experiment](evidence/ACC-20261212-8K23W-8.md)
on 12 December 2026. The trial raised questions about interactive discussion,
permission to read a document and retaining selected exchanges with a revision.
The maintainer also [accepted continuous keyboard navigation](evidence/ACC-20261212-N7ZGG-7.md).
Let each view handle local movement and choose where to enter. The notebook
passes direction and preserves horizontal intent across views, including
shorter lines. The maintainer [accepted document-wide history](evidence/ACC-20261213-8K23W-28.md)
on 13 December 2026. The field note now supports undo and redo across
views, selective undo, recoverable branches and retrospective revisions.
Compaction keeps the current draft and marked versions. The maintainer also
[accepted version comparison](evidence/ACC-20261213-8K23W-43.md).
A writer can follow a read-only reference across branches beside the
editable draft, distinguish the selected step's own edit and undo quick
corrections together. On the same day the maintainer
[accepted bringing divergent work together](evidence/ACC-20261213-8K23W-60.md).
The field note now supports taking a change, merging tracks, following
paragraph identities, exchanging copies offline and browsing History
beside the note. The maintainer then
[accepted private conversations](evidence/ACC-20261213-8K23W-72.md).
A writer can follow a local discussion from a selected passage to a
later correction. The maintainer then
[accepted selective sharing](evidence/ACC-20261213-8K23W-85.md).
Two simulated writers can share a snapshot, offer a correction,
exchange questions and responses, follow the source of an edit and
update an independent working copy. Real inbox delivery, editorial
approval and live collaboration remain open.

On 14 December 2026 the maintainer
[accepted simpler History](evidence/ACC-20261214-8K23W-104.md).
History follows the current path back to the start. Writers can reveal
other work at a fork, in Alternatives or with the Full history switch.
They can name and describe alternatives at the latest step and preview
what a coworker will receive. Edit descriptions replace visible local
numbers. Step timestamps remain on the research roadmap.

On 15 December 2026 the maintainer
[accepted the standalone Turtle experiment](evidence/ACC-20261215-8K23W-114.md).
A single resource can carry a notebook's retained history, attribution,
links and exact origin. Each copy has its own selected revision. Linked
notebooks retain separate histories. Discovery remains a research question
for the Muze Knowledge Centre. The browser studies still use their
existing storage.

On 15 December 2026 the maintainer
[accepted borrowing a practice in the browser](evidence/ACC-20261215-8K23W-122.md).
The standalone reader compares retained revisions across local copies.
A reader can start a new project from either side and reopen the saved
Turtle file offline. Without a matching source, only identifiers describe
its origin. Revisit the density of Full history in use.

On 15 December 2026 the maintainer
[accepted the first Muze knowledge centre](evidence/ACC-20261215-8K23W-130.md).
The local experiment lets readers add unfinished articles, search,
keep favourites and review individual revisions. Each person sees up
to ten suggestions. The three readers share one browser. Browsing by
date or tag and authoring new criteria in a notebook remain open.

On 16 December 2026 the maintainer
[accepted the first Workbench Notebook trial](evidence/ACC-20261216-8K23W-159.md).
Cobalt owns the mixed editor, document model and history. A disposable
Workbench build supplies the account, picker and Pod services. Keep
the [styling, policy and collection review](../design/research-roadmap.md#align-notebook-with-solid-workbench)
for a separate cycle. Permanent integration and sharing remain open.

The [accepted passage experiment](evidence/ACC-20261212-8K23W-17.md)
lets the writer name an interpretation and selectively include it in
a manual AI exchange. Keep the distinction between a surviving passage
and a writer’s interpretation open for further investigation.
No deadline, migration or deployment
commitment has been identified. The separate Workbench
roadmaps govern changes to that suite.

## Adopted defaults from Solid Workbench

**Outcomes and measurement.** Focus the exploratory product profile on
usability and developer experience. Can a writer spot a mistaken assumption,
repair the tool, explain what survives and reuse it without the assistant?
Can an independent contributor introduce a behaviour without changing the
editor? Record where help or changes to the host were necessary. Exclude
the established-service scorecard and uptime. No research success threshold
is set.

**Engineering and culture.** Carry over Muze engineering, architecture
philosophy and maturity policy, with library stewardship for shared packages
and tooling. Keep source readable, question inherited assumptions and test
a second use before generalising. Apply Workbench's app rules when integrating
there, including moldability, SimplyFlow, native RDF preservation, local
recovery, phone-first accessibility and the advisory 200,000-byte gzipped
JavaScript target for the complete app graph. Independent experiments may
compare alternatives. Preserve user work across repositories.

**Risk and warning profiles.** Retain the three Workbench investigations.
Check dependencies and existing behaviour, usability and recovery, and RDF
preservation, privacy and cross-app authority. Include AI proposals, private
history and disclosure through public views in that last investigation.
Use WPF-HUMAN-001 to question consequential claims about evidence, agency
and authority. Warnings invite inspection.

**Problems and gaps.** Current study limits include uncertain edit identity,
history lost in compaction, divergent copies and unproven human comprehension.
No particular failure is accepted as tolerable. Additional constraints and
earlier undocumented decisions are unknown. Ask for the maintainer's
reasoning where it could change a boundary. Use *Programming for Wizards*
and the [research trail](../design/research-roadmap.md#research-trail) to
challenge our assumptions.

**Feedback.** Begin with the maintainer's own use, then Muze colleagues,
then the Solid community. Include someone trying an unanticipated use.
Distinguish observations, controlled examples, automated evidence and
human acceptance. Use synthetic material for initial experiments.

**Integration.** Keep standalone research and its records in Cobalt
Notebook. Local `main` is the authoritative integration target and `origin`
is the GitHub remote. Agree one goal, verify the dedicated
`spiral/<CYC-id>-<short-goal>` branch and record scope, evidence, evaluation
and maintainer review. [Human acceptance authorizes delivery](../AGENTS.md#accepted-cycles)
under the [standing Workbench-style rule](sources/SRC-20261212-8K23W-9.md).
Validate the prospective integration against current main immediately
before a normal merge. Repeat if the target moves. Verify the push to
origin before cleaning up merged cycle branches. Workbench changes follow
Workbench's own cycle and delivery rules.

## Initial assessment, 12 December 2026

These questions informed cycle selection. The first cycle tests the first
two together and uses explicit references while the third remains open.

1. **Can a writer notice and repair a stale assumption?** An in-memory
   probe of the [Solid Design example][budget] ran its five opening budget
   cells through its own evaluator. Adding “20 visitors get in free” as
   prose left the result at €250. Adding a named value and amending the
   income rule produced €150, then −€50 with 80 visitors. The example
   computes exactly what its formula says. We have no participant evidence
   about whether AI helps someone recognise and repair the mismatch.
2. **How much integration does the trial need?** Workbench at `62cf90c`
   accepts rich-text Notebook blocks and its assistant preview uses a mock
   model. The [Keep this study](../design/keep-this-source.zip) exchanges
   choices for matching, filtering, ordering and displaying passages.
   The arithmetic proposal and offline editing experience still need a
   trial. A manual exchange can test comprehension before integrating AI.
3. **Which references can survive edits?** The [existing evidence][baseline]
   covers explicit operations and diverging copies. A live editor may
   supply only the resulting fragment. Use explicit inputs for an initial
   calculation trial or investigate edit identity first if automatic
   tracking is essential.

## Intake sources

- Maintainer discussion on 12 December 2026, the [roadmap](../design/research-roadmap.md),
  [passages](../design/cobalt-passages.md) and [compositions](../design/cobalt-compositions.md).
- [Workbench intake and policies][context], [risk profile][risks] and
  [engineering rules][rules] at the inspected Workbench revision.
- [Spiral intake][intake] and [cycle guidance][cycles] at Spiral Developer
  `b3c1bceb3a5a9d93c08797d12bfb5ff7ba144fc3`.

[context]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/.spiral/project-context.md
[risks]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/.spiral/risk-profile.md
[rules]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/AGENTS.md
[intake]: ../.spiral-core/docs/brownfield-intake.md
[cycles]: ../.spiral-core/docs/cycles.md
[budget]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.js
[baseline]: ../design/research-roadmap.md#where-we-are-starting
