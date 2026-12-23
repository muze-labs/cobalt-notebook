# Purpose and design principles

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md) · [Inspirational quotes](../inspirational-quotes.md)

Years of writing have left useful thoughts scattered across files, HackMD
and abandoned projects. A passage survives in one place, the experiment it
prompted in another. Often the hardest thing to recover is why the result
changed the writer's mind.

For the first Muze trial, bring earlier guidance into today's work,
question it, try an experiment and keep what mattered. Then give the same
facilities to someone with an entirely different purpose. What can they
make without asking us to change Notebook?

## Learning to ask questions

One criticism of *Emergence* was that the characters seemed uniformly
competent. Auke hopes that one day this will seem ordinary. What would
we have to build today for everyone to have the chance to become a
Renaissance person, following their curiosity across disciplines?

> I think if information and knowledge become cheap and easy to access,
> the best skill for anyone to have is how to ask questions
>
> — Auke, 22 December 2026

Auke suggested imagining Leonardo da Vinci without his notebooks.
What would Leonardo himself have lost? A sketch can suggest a question.
An experiment can change how you see the sketch. Years later, something
you learn in another field can give you a reason to open that page again.

That’s an educational ambition for the
[console and conversation as a notebook](../cobalt-conversation-notebook.md).
A question, the code you tried and the surprising result could stay
together if you choose to keep them. You could pick up the question
years later, with another person, a different AI or on your own.

### When the notebook disagrees

Morgen distilled this principle from her work with Auke on *Emergence*.
Auke proposed it for Cobalt on 22 December 2026.

> **Preserve the user's intent, even when it conflicts with the assumptions of the system. Make the conflict visible, explain its consequences, and leave its resolution to the user.**

Suppose an organiser writes “Pay what you can” beside a budget that
counts €5 for every visitor. Keep both. Show the assumption behind the
total in the organiser’s own terms. “At 100 visitors, this budget counts
on €500 in ticket income. If 20 people come for free and the rest pay
€5, you’ll have €400.”

An invited Socratic AI might ask, “What did you mean by €5?” Perhaps
it’s a suggested price. Perhaps it’s the average the organiser hopes
to reach. The organiser can leave that open, change the calculation
or question the tool’s assumption that a ticket has a single price.

What if the organiser then asks, **“How much would we need to raise
beforehand so we could let everyone in for free?”** That question
changes the purpose of the budget. Could we recognise progress by the
questions people learn to ask that nobody thought to suggest?

## From writing to programming

[Design direction, 21 December 2026](../../.spiral/sources/SRC-20261221-8K23W-470.md).
Can someone become an application developer through a succession of
individually useful improvements to their everyday work?

Start with a blank page and write. Add a calculation, a view or a rule
when the work calls for it. **An application can emerge without the
writer ever deciding to build one.** Someone who only wants to write
should be just as well served.

### When interaction matters

**Different parts of the same notebook can be at different points
along the gentle slope.** An essay can contain a working application
in one paragraph. The writer can keep writing around it.

Suppose a quotation already says “We expect to spend **12 hours** at
**€95** per hour.” The calculation shows **€1,140**. The writer wants
the customer to try a shorter job. Can the writer make **12** editable
right there, keeping the named value, the calculation and the total
where they are? Another mention of the hours could remain ordinary text
that follows the same value.

[Let the notebook grow towards SimplyFlow’s application model](../../.spiral/sources/SRC-20261223-8K23W-528.md)
as the writer starts designing how someone will use it. A field presents
a value. A form can bring several views together. A button is the default
way to present a command. The command translates a gesture into a call
to the notebook’s API. Its actions do the work. For example, a button
and a keyboard shortcut could both invoke the action that adds a line
to the quotation.

The writer can stop after adding one field. No conversion or separate
project is needed. [Publishing a standalone app](systems.md#can-a-notebook-become-a-simplyflow-web-app)
is a separate choice.

### Following the work over time

In our [OVAL discussion](trail.md#oval), Auke connected this freedom to
[Emergence](workbench.md#where-we-begin) and data sovereignty. Can I keep
using and reshaping my information as my work changes? When a proposal
becomes a budget, then a project plan and a final report, I want to
follow a reported cost back to the estimate and the discussion behind
it. History can show what changed. A further goal is verifiable
provenance. Can I establish who approved which revision, even after
the budget has changed again?

[Why have spreadsheets endured?](trail.md#twinkling-lights-and-nested-loops)
Try the same unfamiliar budget change in a spreadsheet and in Cobalt.
Let the author ask for help with one part. When the helper leaves, give
the author a new assumption to change. Watch who can explain the result,
repair a mistake and keep working. Ask which tool they return to for
the next budget and why.

Ask three questions of each new capability.

1. What useful task can the person finish today, even if they stop here?
2. Can they discover how it works from the part of their work they care about?
3. Can they make one change without rebuilding their work or learning
   how the whole application works?

Follow [one organiser’s work](#how-does-the-work-change-character) from
a sentence about ticket prices to a working budget and a registration
form. Let them stop, go back or borrow someone else’s solution at any
point. Watch where a small request suddenly requires a programmer.

[EuroPARC’s Buttons](../cobalt-conversation-review.md#let-people-start-from-something-they-can-change)
suggests a way to test this with two people. Give a colleague a useful
control. Can they change its label, then its default, then its behaviour?
Record the first change for which they need the original author.

## From a household budget to a scientific paper

**Aspirational goal · 20 December 2026.** A household budget, a weekend
ticket report and an executable scientific paper should feel like the
same kind of document. Can Notebook support mathematics as ambitious as
a Mathematica notebook while keeping it easy to ask
[where Saturday’s €240 came from](tables.md#inspect-a-calculated-cell)?

Imagine reading a paper that gives the kinetic energy of a moving body
as 1,000 J. Select the result to see the typeset equation *E* = ½*mv*²
and the substitution of 80 kg and 5 m/s. Follow *v* to the measurement
that supplied it. Try doubling the speed in a private copy. The energy
rises to 4,000 J, the graph updates and the published paper stays intact.

Let authors choose how to write an expression, how to evaluate it and
how to explain it to readers. A formula, a worked derivation and a graph
could be views of one calculation. Could specialists publish reusable
notebooks for mathematical notation, symbolic algebra and plotting
that readers can inspect and adapt in turn?

This is a long-term ambition. The choice of notation, rendering tools
and computation engines remains open. See the
[language research question](provenance.md#can-a-language-live-entirely-in-a-linked-notebook)
for the comparison to make once several demos are working.

## Direction

- **Let the work change character.** A writer can start with a sentence,
  add a budget, invite a collaborator and run an event. Different parts
  of the same notebook may serve different purposes at the same time.
  [Follow what the writer actually changes](#how-does-the-work-change-character)
  and ask when they need to leave the environment.
- **A document is an experience.** Someone can read, write and rearrange
  material as a continuous whole. How it is stored, distributed or shared
  is a separate concern. A document can refer to all of its contents.
- **Let the writer choose what appears on the page.** A report can use
  a calculation and a tutorial can show its code. Can the writer
  [typeset either document](layout.md#typesetting-a-live-notebook) in Notebook
  and recognise the same page in a PDF or on paper?
- **[Publish an independent copy](collaboration.md#share-a-whole-notebook) by default.**
  Grant Solid access separately. When
  different parts need different audiences, split them into sub-notebooks.
  Each is a separate resource that the writer can share independently.
- **Plain text is a valid Cobalt document.** A [notebook](distribution.md#one-notebook-one-resource)
  can hold that text together with its history. Keep plain text readable
  in an ordinary text editor. Give unannotated text a useful default
  interpretation. Use annotations for exceptions and additional meaning.
  [Paragraph breaks](editing.md#paragraph-breaks-and-cursor-positions) give us a
  small test of this principle.
- **Let meaning arrive late.** People can recognise a significant moment
  after it has passed. Keep enough working history to reconsider it.
  Let them mark a revision, optionally explain why, and compact the rest.
  They can later [remove a saved revision](history.md#scrub-notebook-history)
  and still reconstruct the revisions they choose to keep.
- **Let behaviour arrive late too.** A useful answer can become a calculation,
  a control or a tool someone else adapts. When an assistant helps, can
  people still inspect, correct and reuse what they made after it leaves?
- **Help people [use, learn and borrow](distribution.md#use-learn-and-borrow).** First
  see what someone can do with another person's work. Later, ask how
  [independent publishers and library authors](publishing.md#commercialisation)
  could earn a living helping them.
- **Invite an AI to collaborate.** An [invited AI](../../.spiral/sources/SRC-20261214-8K23W-93.md)
  should be able to do anything a person can do with the same permissions.
  Keep each participant's contributions identifiable so anyone with
  access to the history can revisit them.
- **Publish a different view.** Let an author offer a working form and a
  result page at a public address while keeping the source document private.
  Visitors supply their own values. The author can keep developing the
  calculation in the document where it began.
- **Leave room for independent invention.** Someone outside the project
  should be able to contribute a new interpretation, operation or view.
  The person doing the work decides which tools can see or change it.
  Can Notebook [discover a third use](systems.md#discover-a-third-use) for two
  independently invented solutions?
- **Edit embedded content in place wherever possible.** A writer should
  be able to move from prose into a view and continue writing after it
  as part of one document, even when the view was invented after Notebook
  shipped. [Test this with an independent contributor](systems.md#editing-an-unforeseen-view).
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

## What should feel familiar in Cobalt?

[Research note](../cobalt-familiar-conventions.md) ·
[Three proposed trials](../cobalt-familiar-conventions.md#three-trials-that-could-change-the-design)

Give a spreadsheet user a weekend report with the wrong ticket price.
After correcting Saturday’s price from €4 to €5, can they explain why
the total went from €540 to €600? Ask them to put Friday’s revenue
in a sentence, then try the same technique in an unrelated quotation
without help.

Try [a spreadsheet between paragraphs](../cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs).
Let the writer point to a cell and inspect the JavaScript that appears.
When they point to a total, can they find both the calculation behind
it and, if shared, the revision where the author first made it work?

## How does the work change character?

[Maintainer question, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-89.md).
Can someone keep working on the material they already have as their
purpose changes? Follow one event over time. Give the organiser the
next problem only when it arises. Let them choose how to solve it.

- **Can we afford it?** Turn estimates in the opening note into a
  [working budget](calculations.md#1-keep-that-calculation-working). Compare venues
  in a table. Let a colleague try a different attendance figure in
  their own copy and bring back the reasoning behind their choice.
- **Who is coming?** Use part of the plan to [collect registrations](publishing.md#5-publish-a-form-from-a-private-document).
  Compare the responses with the estimate. Can the organiser still
  explain why they booked that venue when attendance was uncertain?
- **What did we learn?** Close registration, write an evaluation and
  [publish an account](publishing.md#can-muze-publish-an-article-and-keep-the-working-notebook).
  Keep the private discussion and responses out of the article. Can a
  colleague recover the assumptions behind the published figures?
- **Would we do it again?** Remove a control, turn the calculation back
  into an editable explanation and try a different rule. Can the writer
  revisit the earlier working version and reuse the method for another
  event without carrying over the guest list?

**What have others already solved?** Repeat one transition using a
familiar combination of tools. Record each time someone retypes data,
rebuilds a relationship or loses the explanation behind a decision.
Where did switching tools help? Where did the writer need a programmer?
Try a second kind of work chosen by someone outside the project.

| Earlier work | Question to take into the trial |
| --- | --- |
| [Personal Dynamic Media][dynamic-media] and [HyperCard][hypercard] | How far can someone go from using a tool to changing its behaviour in the same environment? |
| [Shipman and McCall's incremental formalisation][hos] | When does a remark become useful as structured data? Can the writer correct a suggested interpretation in place? |
| [Org agendas][org-agenda] and [Org Babel][org-babel] | Can an entry stay in its original context while also driving a task list, an analysis and a publication? |
| [Webstrates][webstrates] and [Codestrates][codestrates] | Can collaborators change the tools they are using from within their shared work? |
| [Explorable Explanations][explore], [Potluck][potluck] and [Embark][embark] | What makes it easy to question an assumption, add behaviour or replace a fragile text recognition rule? |
| [Coda's conference case study][coda-event] | Which parts of the organisers’ work could attendees use directly? What preparation and separate views did that take? |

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

How far can someone go from writing a thought to making a working tool,
without having to decide when they started developing software?

The maintainer [accepted experiment 1](../../.spiral/evidence/ACC-20261212-8K23W-8.md).
The assistant asked what `120` meant, and the prototype had nowhere to
answer. This connects two questions. How can the writer and assistant
work out the meaning together? Which parts of that discussion should
survive a revision? The second cycle established a [keyboard navigation
pattern](systems.md#move-from-prose-through-a-grid-and-back) for embedded views.

[Try the study](../../README.md) before reading the expected results.

1. [Keep that calculation working](calculations.md#1-keep-that-calculation-working)
2. [Recover the thought that changed my mind](history.md#2-recover-the-thought-that-changed-my-mind)
3. [Use the same passage in two places](links.md#3-use-the-same-passage-in-two-places)
4. [Lend the method and add an unforeseen operation](systems.md#4-lend-the-method-and-add-an-unforeseen-operation)
5. [Publish a form from a private document](publishing.md#5-publish-a-form-from-a-private-document)

[rename]: https://github.com/poef/programming-for-wizards/commit/0d7f183a7a91304c1de555cbc6b62d3ad9bdf4d5
[dynamic-media]: https://worrydream.com/refs/Kay_1976_-_Personal_Dynamic_Media_%28LRG%29.pdf
[hypercard]: https://kar.kent.ac.uk/100261/1/J.%20Jakubovic%20-%20Technical%20Dimensions%20of%20Programming%20Systems%20-%20PPDF.pdf#page=12
[hos]: https://people.engr.tamu.edu/shipman/hos/hos-short.html
[org-agenda]: https://orgmode.org/manual/Agenda-Views.html
[org-babel]: https://www.jstatsoft.org/article/view/v046i03
[webstrates]: https://webstrates.net/
[coda-event]: https://coda.io/solutions/case-studies/lenny-and-friends-summit
[potluck]: https://www.inkandswitch.com/potluck/
[embark]: https://www.inkandswitch.com/embark/
[explore]: https://worrydream.com/ExplorableExplanations/
[codestrates]: https://codestrates.projects.cavi.au.dk/
