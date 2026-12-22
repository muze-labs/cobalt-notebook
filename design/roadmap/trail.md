# Sources and research trail

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Research trail

- [OpenDoc](#opendoc) raises the question of how people find and return
  to a useful document as easily as they launch an application.
- [Twinkling lights and nested loops](#twinkling-lights-and-nested-loops)
  documents how spreadsheet users shared expertise while keeping control
  of their own models.
- [Haystack](#haystack) explores personalising views and turning a
  configured command into a reusable tool.
- [Webstrates](#webstrates) shows where people lost confidence in
  changing, sharing and repairing their own tools.
- [OVAL](#oval) asks how people can reuse information and change their
  tools as their work evolves.
- [Denicek](#denicek) informs a future question about teaching a notebook
  by example and deciding when an edit should become a rule.

- [Intelligent UI](../../.spiral/sources/SRC-20261219-8K23W-314.md)
  informs the experiment with [generating and keeping interactive
  views](views.md#can-a-notebook-make-an-interface-for-the-question-at-hand).
- [Familiar conventions](../../.spiral/sources/SRC-20261217-8K23W-303.md)
  connects [earlier projects](../cobalt-familiar-conventions.md#what-earlier-projects-can-teach-us)
  to trials of learning by editing, naming rows and sharing alternatives.
- [From writing to building](../../.spiral/sources/SRC-20261214-8K23W-92.md)
  records how the roadmap's opening question grew out of the discussion
  of [Glamorous Toolkit](systems.md#what-can-we-learn-from-glamorous-toolkit).
- [Upwelling](https://www.inkandswitch.com/upwelling/) explored private
  drafts, live writing and review for a common publication. Compare its
  findings with the case where two notebooks stay different.
- [Programming for Wizards, chapters 11–16][wizards] asks which assumptions
  cross a boundary, who makes a choice and when it needs to be made.
- [Formality Considered Harmful][formality] and [LAPIS][lapis] explore the
  cost of asking for structure and ways to recognise it in existing text.
- [Potluck][potluck] and [Embark][embark] show gradual enrichment and
  report difficulties with parsing, reuse and extending the available tools.
- [Explorable Explanations][explore] and [Codestrates][codestrates] offer
  different approaches to making an argument or a program open to experiment.
- Compare [W3DS identifiers][w3ds] and [registry lookup][w3ds-registry]
  with [discovery through a reader's network](provenance.md#where-would-you-look-for-a-copy).
  [Solid Protocol][solid] is the target environment.
- [Workbench's roadmap][suite], [moldable apps][moldable] and [assistant
  design][assistant] describe the integration direction. The [assistant
  preview][preview] uses a mock model. Live Notebook toolmaking remains open.
- [Revisions source and tests][revisions] and [comparison source][compare]
  accompany the local demonstrations. Their examples establish what the
  prototypes can do. Whether people want to work this way is still open.

[revisions]: ../cobalt-revisions-source.zip
[compare]: ../compare-a-change-source.zip
[wizards]: https://github.com/poef/programming-for-wizards/tree/0a517b3265caaf413fd8a38655d51514b9cffb14/content/chapters
[formality]: https://people.engr.tamu.edu/shipman/formality-paper/harmful.html
[lapis]: https://groups.csail.mit.edu/graphics/lapis/doc/papers.html
[potluck]: https://www.inkandswitch.com/potluck/
[embark]: https://www.inkandswitch.com/embark/
[explore]: https://worrydream.com/ExplorableExplanations/
[codestrates]: https://codestrates.projects.cavi.au.dk/
[w3ds]: https://docs.w3ds.metastate.foundation/docs/W3DS%20Basics/getting-started
[w3ds-registry]: https://docs.w3ds.metastate.foundation/docs/Infrastructure/Registry
[solid]: https://solidproject.org/TR/protocol
[suite]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md
[moldable]: https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md
[assistant]: https://github.com/muze-labs/solid-workbench/blob/main/design/solid-workbench-ai-composition-design.md
[preview]: https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/examples/assistant/panel.mjs

## Denicek

Tomas Petricek and Jonathan Edwards, [Denicek: Computational Substrate
for Document-Oriented End-User Programming](https://tomasp.net/academic/papers/denicek/uist-2025.pdf),
UIST 2025, especially §§5.7, 6, 7.3 and 8. Discussed 22 December 2026.

The authors built a web editor and then a data notebook around document
edits. The second application exposed limits. Conditional actions needed
extra machinery, merging assumed convergence, and tables with thousands
of rows became cumbersome. Conflict resolution lacked a usable interface.
The evaluation established feasibility for developers. Whether ordinary
authors could learn these interactions remains open.

### Lessons to test in Cobalt

- Distinguish a one-off edit from a lasting rule. Explore
  [AI assistance with demonstrations](console.md#can-an-author-teach-a-notebook-by-example).
  The AI proposal comes from our discussion.
- Record which inputs a calculation used while it ran. Test whether a
  reader can explain a changed figure even after the formula is rewritten.
- Let different storage models support the same table interactions.
  Try a large external dataset alongside a small authored table.
- Keep independent versions useful. Two parties should be able to share
  new prices while disagreeing on hours. A published document should
  still work without its private edit history.
- Try each proposed abstraction in a substantially different document.
  Count changes to the core and watch an unfamiliar writer use the result.
  Include keyboard use and recovery from a wrong suggestion.

## OVAL

Thomas W. Malone, Kum-Yew Lai and Christopher Fry,
[Experiments with OVAL: A Radically Tailorable Tool for Cooperative Work](https://hdl.handle.net/1721.1/2434),
MIT CCS TR 132, 1992, especially pp. 7–9 and 16–18. Discussed 22 December 2026.

The researchers used objects, views, rule-based agents and links to
recreate features of four systems. A general network view could draw
an argument by following fields such as “Supports” and “Objects to”.
A discussion could stay linked to the tasks it generated.

Some features required system changes. The Coordinator example took
19 object types, 23 folders, 14 agents and 47 rules. The experiments
left open whether ordinary users could build or maintain these systems.
They also left the evolution of shared definitions unresolved.

### Questions for future exploration

- Can the same view show both an argument and dependencies between
  estimates by following different relationships? Record what requires
  a change to the core.
- Let a writer add uncertainty to one estimate. Can they tell whether
  the change affects this estimate, existing estimates or a template
  for future work? Let them preview the scope and undo the change.
- Ask a second person to adapt a specialist’s template and later take
  an update. Watch what they can discover, what needs the specialist
  and whether their own changes survive.
- Follow [one proposal through to a final report](direction.md#from-writing-to-programming).
  Can the team change how it works while retaining the connections,
  decisions and evidence it needs?

## Webstrates

Marcel Borowski et al., [Between Principle and Pragmatism: Reflections
on Prototyping Computational Media with Webstrates](https://dl.acm.org/doi/10.1145/3569895),
ACM TOCHI, 2023. See §§5, 9 and 10. Discussed 22 December 2026.

The authors reflect on a decade of prototypes. Their game challenge
required web development and JavaScript experience. Twelve people gave
interviews. Their difficulties suggest tests for Cobalt. We still need
to observe ordinary writers.

- Access to code left people unsure what they could safely change.
  Some kept backup copies because they could not predict what a revision
  would restore. A visually unchanged page could hide a code change.
- A broken program could prevent its own editor from opening. Even an
  obscured Edit button could leave someone stranded.
- People expected more state to travel than the platform shared. Yet
  unfinished code could reach collaborators and disrupt their work.
  Visible source and running behaviour could also diverge.
- Familiar editor conventions raised expectations about files, search
  and execution. Watch what people predict after seeing one successful
  demonstration. Can they tell where the same behaviour applies?
- The first Codestrates editor was written in itself. The second team's
  external tools made development faster but reduced what people could
  change from within the environment.

### Cobalt direction from the discussion

Auke proposed these directions for future work. They describe intended
behaviour and open tests.

- Support [standard JavaScript modules](systems.md#write-cobalt-in-cobalt)
  as a system notebook format. Support development and testing both in
  Cobalt and with developers’ existing tools.
- Keep the work accessible when the application breaks. Provide
  [safe mode](systems.md#what-must-still-work-when-all-the-notebooks-fail)
  through a URL parameter and a bookmarklet.
- Keep [real-time collaboration](collaboration.md#can-we-collaborate-without-agreeing-on-one-version)
  outside current targets. Study its expectations separately.
- Use SimplyFlow and Solid Workbench to update affected results when
  code or data changes. Test replacement of running behaviour and Undo.
- Explore [AI explanations](console.md#what-does-this-control-do) when
  the document behaves differently from what someone expected.

For [History](history.md#what-should-history-show-by-default), distinguish
recovering work, explaining a change and establishing who approved a
revision. Can a reader also identify the code, template and dependency
revisions that produced the result?

## Haystack

David R. Karger and Dennis Quan, [Prerequisites for a Personalizable
User Interface](https://courses.ischool.berkeley.edu/i290-1/s04/readings/iui2004-adaptiveui.pdf),
2004, pp. 2–4. Discussed 22 December 2026.

Haystack used RDF to describe information, views and operations. A view
could delegate part of its display to another view. A user could save a
command with some arguments already supplied (partial application).
The authors proposed that learning agents could record observations and
conclusions in the same model. The paper leaves everyday usability open.

### Lessons for personal tools

- Let people extend the data model and inspect, edit and exchange the
  views and commands that use it. A toolbar can be a view of a collection
  of commands.
- Compose a quotation with a customer view while keeping the contact
  independent. Check where a reader’s preferences should apply and
  where the author’s presentation carries meaning.
- Let people decide what an assistant may observe. Can they inspect,
  correct or remove both the observations and the preferences inferred
  from them? Keep these separate from shared document history.
- Explore [Inspector tools and a personal notebook](console.md#can-i-keep-this-as-a-tool)
  after the demos. These are ideas from our discussion.

## Twinkling lights and nested loops

Bonnie A. Nardi and James R. Miller, [Twinkling lights and nested loops:
Distributed problem solving and spreadsheet development](https://www.miramontes.com/writing/twinklinglights/index.php),
1991. Discussed 22 December 2026.

Betty built a financial model herself. Buzz could see where she needed
help with a formula or chart by looking at the work she had already done.
Laura’s manager contributed business judgement and a new comparison to
her budget. Templates let departments share a method while supplying
their own estimates. These exchanges worked without simultaneous editing.

The authors drew on interviews with six users and three industry
specialists, plus notes on two other users. They describe how people
worked together. Why spreadsheets have endured while many ambitious
alternatives saw limited adoption remains a comparative research question.

### What to test in Cobalt

- Can someone build something useful and see a change take effect before
  needing a lesson? Observe what prompts them to learn the next step.
- Can a colleague use the working document as the specification for one
  small improvement? Repeat with an invited AI. Can the author understand,
  revise or decline the contribution and carry on independently?
- Try lending a calculation through a template. Can another team adapt it
  to local circumstances and explain the result after the creator leaves?

[Compare the same task in a spreadsheet and a notebook](direction.md#from-writing-to-programming).

## OpenDoc

Dr. Drang, [The Cyberdog that didn't bark in the night](https://leancrew.com/all-this/2011/06/the-cyberdog-that-didnt-bark-in-the-night/),
2011. Discussed 22 December 2026.

The author attributes OpenDoc’s difficulties to the cost of making
independent components work together and to people’s habit of starting
with an application. These are hypotheses from a personal retrospective.

Give people a familiar destination for the work. Test whether they can
[open a quotation and use it](workbench.md#open-a-notebook-as-a-reader)
without learning how Cobalt assembles it. When introducing a component,
count the work needed to preserve selection, Undo, printing and recovery
across the whole document. Judge the result by what the reader can do.
