# Cobalt Notebook research roadmap

*12 December 2026 · Discussion draft · Spiral Developer, Analyze*

> How far can someone go from writing a thought to making a working tool,
> without having to decide when they started developing software?

Years of writing have left useful thoughts scattered across files, HackMD
and abandoned projects. A passage survives in one place, the experiment it
prompted in another. Often the hardest thing to recover is why the result
changed the writer's mind.

Start there. Let the writer bring an earlier passage into today's work,
question it, try an experiment and keep what mattered. Then give the same
facilities to someone with an entirely different purpose. What can they
make without asking us to change Notebook?

[Question inherited assumptions](#question-inherited-assumptions) ·
[First experiments](#first-experiments) ·
[Public views](#5-publish-a-form-from-a-private-document) ·
[How we decide](#how-we-decide) ·
[Research trail](#research-trail)

## Direction

- **A document is an experience.** Someone can read, write and rearrange
  material as a continuous whole. How it is stored, distributed or shared
  is a separate concern. A document can refer to all of its contents.
- **Let meaning arrive late.** People can recognise a significant moment
  after it has passed. Keep enough working history to reconsider it.
  Let them mark a revision, optionally explain why, and compact the rest.
  Preserve the ability to reconstruct the revisions they chose.
- **Let behaviour arrive late too.** A useful answer can become a calculation,
  a control or a tool someone else adapts. Include AI in the earliest trials.
  Ask whether people can still inspect, correct and reuse what they made
  when the assistant is gone.
- **Publish a different view.** Let an author offer a working form and a
  result page at a public address while keeping the source document private.
  Visitors supply their own values. The author can keep developing the
  calculation in the document where it began.
- **Leave room for independent invention.** Someone outside the project
  should be able to contribute a new interpretation, operation or view.
  The person doing the work decides which tools can see or change it.
- **Work within Solid and target Solid Workbench.** Use stable URLs to find
  resources and persistent identifiers to recognise what they describe.
  Reuse Cobalt in its various forms as experimental material. Keep the
  choice of app, package boundaries and shared vocabulary open.

Spiral guides our investigation. A writer may want a causal history as
precise as Spiral's, or just a few notes in the margin. Both should be
ordinary uses of the environment.

## Question inherited assumptions

For each familiar convention, ask what problem it solved. Does that
constraint still hold? What would break if we removed the convention?
Compare the alternatives on the same task, including the effort of
understanding and correcting them.

| Assumption to challenge | A way to find out |
| --- | --- |
| A person must choose a file, location and structure before writing. | Start offline with a sentence. Reload, find it again, and decide later where to keep or share it. |
| A calculation needs a cell. | Build the same budget with named cells, individually selected numbers and a rule that recognises numbers. Change the wording. Which mistakes can the writer see and repair? |
| Publishing a document means showing people what the author sees. | Start with the result the visitor wants. Can the author turn the inputs it depends on into questions, without rebuilding the calculation or exposing the working notes? |
| Text must be divided before its parts can have meaning. | Mark a scene and a day that overlap. Let two readers disagree about a speaker without editing the manuscript. |
| A document has one order and one home. | Read dialogue in story order across two sources. Repeat one passage, reorder the entries and remove one. Check what the reader expects to happen to the sources. |
| The current wording tells us what survived an edit. | Delete either occurrence from `go go`. Both edits can leave `go`. Can a note on the second occurrence tell the difference? |
| Saving, keeping a revision and publishing history are one decision. | Recover a draft after a crash, mark an earlier attempt, then share only the current result. Inspect the actual material disclosed. |
| The application author must anticipate each new behaviour. | Hold the editor fixed. Have another person add something the editor has never offered. Record every change they need from us. |
| AI makes a tool easier to understand. | Supply a plausible answer based on a wrong assumption. Compare finding and fixing it with and without AI. |

### Which distinctions earn a place in the system?

Look for choices made by different people, at different times, for
different reasons. The following are questions to investigate before
naming primitives or defining APIs.

**Identity and location.** Within a known context, can a reference name
only the material? Across contexts, can a link supply where to look and
what identity to expect there? Two copies can identify the same work and
contain different revisions. What tells a reader which one to follow, and
an editor where to write? Try this without a global resolver. A matching
identifier alone cannot establish ancestry or authority.

**Observation and interpretation.** An editor may know which characters
were replaced. A reader decides whether the change addresses an objection.
A run can record its inputs and output. Only later might the writer say
that it disproved an assumption. Can those interpretations change while
the original evidence stays available?

**Working history and retained history.** Which decisions are irreversible
once information is discarded? A compact record may reconstruct exact text
while losing the order of edits. Determine which promises survive compaction
for a quotation, a live reference and a selection made between revisions.
What happens to unmarked work after weeks away?

**Behaviour and use.** Can a calculation, its inputs, its current display
and a person's private return point change independently? Can a tool be
lent without its author's material? Can it be replaced without having to
recreate the work?

## Where we are starting

Three observations from the initial investigation help narrow the search.

- In *Programming for Wizards*, [a chapter rename][rename] changed the page
  URLs of 16 chapters. All 669 passage targets on those pages retained
  their local IDs. We have yet to test how a reader recovers an old note.
- In an in-memory Workbench Notebook trial, **Save As** preserved document
  and block UUIDs. After one copy was edited, the same IDs led to different
  words at the two URLs. The exercise used simulated storage.
- The supplied range and revision suites passed 31 local tests. One pair
  of examples shows that two edit sequences can compact to the same record
  while implying different answers about which words belong to a passage.
  Capturing real editor operations and understanding the writer's intent
  remain separate research problems.

## First experiments

The suggested starting point is **1**. The others are candidates. Choose
the next one based on the most consequential uncertainty that remains.

### 1. Keep that calculation working

**Can AI help a writer turn existing prose into a tool they understand?**

Start with the opening budget from the [Solid Design Notebook example][budget].
The example already illustrates reactive values, code and views with a
stand-in evaluator. Here the writer begins several steps earlier.

> We're expecting 120 visitors. Tickets cost €5 each. The print lab will
> cost us €350. How much is left for drinks?

1. Select the paragraph and ask an assistant. Show exactly what would go
   to which provider. Use synthetic material. The [Keep this study][keep]
   already offers a manual exchange for trying a real assistant before
   the Workbench integration exists.
2. Ask **Keep that calculation working**. Let the writer inspect which
   words supplied each value, the rule and the result. At one ticket per
   visitor, `120 × €5 − €350` gives **€250**. Let them correct or decline
   the proposal before keeping it.
3. Add “20 visitors get in free.” Does the writer notice that the old
   calculation is still plausible? Can they amend it to get **€150**?
   Compare with doing the task directly using named values.
4. Try 80 visitors with the same 20 free places, leaving the original
   estimate intact. The result is **−€50**. Ask the writer to return to
   the original estimate, explain the difference and keep a description
   of the assumption that changed.
5. Disconnect the assistant, reload offline and change the ticket price.
   Remove the calculation. Check that the paragraph remains ordinary,
   editable prose.

**First trial.** Use the paragraph, an assistant conversation and a simple
editable calculation. Ask the participant to predict the result before
each change. Record where they switch tools or need help. Try a second
paragraph of their choosing before designing an editor extension. A
manual exchange can test comprehension. It leaves seamless interaction
and automatic tracking of edits unproven.

Begin with arithmetic and explicit references. A suggestion can describe
an operation supported by the environment. Opening a document or receiving
a suggestion must never execute supplied code, transmit other material or
apply a write. Exercise a stale selection and a missing provider. Distinguish
an AI-authored calculation that runs locally from a request that needs a
model every time.

**Decision.** Record the first hesitation, wrong answers that went unnoticed,
corrections, help needed and whether the writer could change the rule later.
Separate real model trials from scripted responses. If a separate value
cell is easier to repair, keep that route. If a one-off answer suffices,
find a repeated task where keeping the behaviour earns its cost.

### 2. Recover the thought that changed my mind

**How little history can we retain and still answer the writer's question?**

Bring in a passage from an old Markdown file without migrating the archive.
Use a small piece of code and its observed output to test an assumption.
Change both, then go back and mark the earlier failed attempt. Offer
**Make this a revision** with an optional description. Try keeping just the
selection as an alternative gesture. Leave tags and additional links for
later interpretation.

Use the [revision demo][demo] and [range tests][ranges] as controls. Exercise
typing, paste, undo, composition input and a block split in the real editor.
Cobalt 0.2.0 reports the resulting fragment. Where the operation is unknown,
show the break in the history. Compare the cost of retaining ordered edits,
compact changes and snapshots on the same examples.

Let an assistant propose one link between the passage and the experiment.
Include a plausible but unrelated result. Can the writer inspect the
evidence, reject a false connection and later supply a different explanation
without changing the original run?

**Decision.** After compaction and reload, reconstruct the marked attempts,
identify which code produced which result and explain what can still be
traced. Show what was discarded. If a claim depends on lost information,
narrow the claim or identify the smallest extra fact worth keeping.

### 3. Use the same passage in two places

**Can a person predict what changes when they edit, rearrange or copy?**

Use [Harbour and Station](cobalt-passages.md). Collect a quotation twice.
Replace *tomorrow* with *tonight* inside the quotation. Let the dialogue
follow the change while a reader's note stays with the original word.
Compare editing in context with **Open in source**.

Then put two diverging copies at different URLs. Try a moved resource, a
different document at the expected URL, a missing revision and denied access.
Begin locally. A later trial with separate Solid identities can establish
what happens across real access boundaries.

**Decision.** Ask the participant to predict the edit destination and the
effect of removing an entry. Preserve unresolved references and drafts.
If the intended copy is ambiguous, show the choice before editing. Record
where location, identity and revision each became necessary.

### 4. Lend the method and add an unforeseen operation

**Can another person make the environment do something we left out?**

Run the existing [handoff study][handoff] before expanding it. A reviewer
borrows a writer's comparison, adapts it to show what was tested and sends
the variation back. Check the exported data for private references, labels,
examples and settings. Compare the effort with written instructions.

Then freeze the editor and ask someone else to choose a new operation.
Allow them to use AI to find, combine or implement what they need.
Distinguish rearranging built-in features from introducing new behaviour.
Try replacing the provider and reopening without it.

**Decision.** Record what the contributor could do independently, what
required a private API or a change to the editor, and what stayed useful
after removal. Promote an agreement into shared infrastructure only when
independent uses show what they actually need in common.

### 5. Publish a form from a private document

**Can the author of the opening budget give other organisers a working
calculator simply by choosing what to ask and what to show?**

Return to the calculation from experiment 1. In the private document,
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

## How we decide

The [passages](cobalt-passages.md) and [compositions](cobalt-compositions.md)
briefs contain earlier starting proposals. This draft proposes bringing AI
forward and using their existing studies as evidence. It leaves the
Workbench roadmap and its implementation priorities unchanged.

Read the [project context](../.spiral/project-context.md) before planning.
For each [Spiral cycle][cycles], agree one question with the maintainer,
describe current behaviour and the gap, and decide what would change our
minds. Follow the host repository's branch and evidence rules. This draft
opens no implementation cycle.

At evaluation, keep a short record of the starting assumption, what someone
actually tried, what surprised them, which parts were simulated, and what
we can remove or simplify. Link the evidence and human decision here.
Revisit the order of experiments after each result.

For Workbench trials, start on a phone and include keyboard and assistive
technology review. Check recovery after reload, disconnection, account
changes and conflicting edits. Measure the cold cost and time to the first
useful action, including what AI adds. Keep automated results, participant
observations and human acceptance distinct.

## Research trail

- [Programming for Wizards, chapters 11–16][wizards] asks which assumptions
  cross a boundary, who makes a choice and when it needs to be made.
- [Formality Considered Harmful][formality] and [LAPIS][lapis] explore the
  cost of asking for structure and ways to recognise it in existing text.
- [Potluck][potluck] and [Embark][embark] show gradual enrichment and
  report difficulties with parsing, reuse and extending the available tools.
- [Explorable Explanations][explore] and [Codestrates][codestrates] offer
  different approaches to making an argument or a program open to experiment.
- [W3DS identifiers][w3ds] give a comparison for identity and resolution.
  [Solid Protocol][solid] is the target environment.
- [Workbench's roadmap][suite], [moldable apps][moldable] and [assistant
  design][assistant] describe the integration direction. The [assistant
  preview][preview] uses a mock model. Live Notebook toolmaking remains open.
- [Revisions source and tests][revisions] and [comparison source][compare]
  accompany the local demonstrations. Their examples establish what the
  prototypes can do. Whether people want to work this way is still open.

[budget]: https://github.com/muze-labs/solid-design/blob/6e3e2d7d9471906e566a9aa4f61f00f3f433acfb/examples/notebook.js#L26-L37
[keep]: keep-this-source.zip
[demo]: cobalt-revisions.html
[ranges]: cobalt-ranges.zip
[handoff]: cobalt-handoff-study.zip
[revisions]: cobalt-revisions-source.zip
[compare]: compare-a-change-source.zip
[cycles]: ../.spiral-core/docs/cycles.md
[rename]: https://github.com/poef/programming-for-wizards/commit/0d7f183a7a91304c1de555cbc6b62d3ad9bdf4d5
[wizards]: https://github.com/poef/programming-for-wizards/tree/0a517b3265caaf413fd8a38655d51514b9cffb14/content/chapters
[formality]: https://people.engr.tamu.edu/shipman/formality-paper/harmful.html
[lapis]: https://groups.csail.mit.edu/graphics/lapis/doc/papers.html
[potluck]: https://www.inkandswitch.com/potluck/
[embark]: https://www.inkandswitch.com/embark/
[explore]: https://worrydream.com/ExplorableExplanations/
[codestrates]: https://codestrates.projects.cavi.au.dk/
[w3ds]: https://docs.w3ds.metastate.foundation/docs/W3DS%20Basics/W3ID
[solid]: https://solidproject.org/TR/protocol
[suite]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md
[moldable]: https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md
[assistant]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-ai-composition-design.md
[preview]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/examples/assistant/panel.mjs
