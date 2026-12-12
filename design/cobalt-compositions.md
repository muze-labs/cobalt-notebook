# Keep this arrangement

**How a document can grow into a working environment**

*Research and design companion to [Working with passages in Cobalt](https://chatgpt.com/library?file_id=libfile_fde3_f-23ea728a8e888191909e26873b15690b_08719e4e7c288191b095929ecae37414&account_id=personal) · Solid Workbench · 12 December 2026*

> Can someone borrow the way I work without taking my work with them?

In [Where We Begin](https://github.com/poef/collapse-trilogy/blob/76b114bf4b621764d789d17bd8f1dcc15e56f019/final/book-iii-chrysalis/018-where-we-begin.md), Idris has sewn a waistcoat shut. The teaching system can show his attempt alongside a demonstration and show what should have happened. His aunt Khadija wants to turn his attempt inside out, see where the trouble began and keep the original beside it. They find a way. Much later, at the door, Idris remembers the two little garments still waiting above the kitchen table.

> He asked to keep that arrangement with the lesson.
>
> “Keep it with the whole set,” Khadija said. “You haven’t done the pockets.”

There are three inventions here. Someone can change the environment while using it. They can keep the change at a scope of their choosing. Someone else can take the arrangement somewhere its makers never imagined.

The boat-repair instructor is the real test. **What can he take away if we remove everything to do with sewing?**

**For Codex** · Put both Markdown files together. The prompt in section 8 starts a single research cycle.

The first brief asks what happens when we keep a selection. This one asks what happens when we keep the means of working with it. Read it as a research direction. The small experiment in section 7 is the only proposed build.

## 1. Where does a document become an application?

Open a manuscript. Beside it, write a note to yourself.

> When the timing feels wrong, read the two lines together. Go back to the earlier draft. Check who knew what, and when.

Link “the two lines” to a collection. Make “earlier draft” open the original wording of the selected passage beside its current wording. Put a small control next to each line that takes you back to its source. Give the note to another writer and let them choose which two lines to compare.

At which edit did you start developing software?

The usual division into data and applications tells us surprisingly little about this sequence. The note remains legible throughout. A person can quote it, annotate it, change one instruction or use the whole thing as an editor. The operations still require implementations. What has changed is **who can decide how those implementations fit together, and when**.

A useful working hypothesis is that *document*, *tool* and *application* describe roles a resource can play. A collection can be the result of reading, the input to an operation and the workspace in which the next edit happens. An application can supply a good initial arrangement. A person can begin with that arrangement, with somebody else's example or with a blank page.

This is worth pursuing even if the universal version of the idea fails. A writer who can keep one useful comparison and lend it to a colleague has gained something concrete.

## 2. What the chapter asks us to build

| Moment in the story | Consequence for the design | A way to test it |
| --- | --- | --- |
| Khadija opens the seams while the failed attempt stays in view | Keep a reference point while varying one thing | Compare old and current wording. Change the current wording again. The old side stays put |
| A teacher dispenses with the second image and keeps a small mark | Let someone remove the presentation while retaining the ability to return | Replace the second pane with **Show original** |
| The boat-repair instructor borrows the arrangement | Separate what the work requires from the example used to discover it | Use a requirement and a test result where the writer used dialogue |
| Eleni wants the house with her own rules | A local variation may become a work in its own right | Keep both versions. Let either develop independently |
| Mariama separates the kite strings | Support different starting points and degrees of participation | Let each person open their own attempt before choosing what to offer |
| Ji-won's brother asks her to see the cup from his position | A reference can carry a perspective | Reopen the disputed phrase in the relevant comparison, even on a different screen |

There is a further step in the chapter. A recurring difficulty becomes visible across several uses. Someone proposes a generalisation. Ji-won keeps it. Mariama immediately changes it.

That suggests a rule for development at Muze. **Wait for the second use before deciding which part deserves to become a primitive.** Preserve local variations even when a shared implementation eventually becomes available. The first prototypes can learn from people showing one another their work. They need no background observation or AI.

## 3. What structure does Cobalt need?

A string gives us order. A position gives us somewhere to begin. A range lets us refer to a passage. Much of the rest depends on what the writer expects an edit to do.

Consider three ways to keep exactly the same words selected today.

| What the writer means | When a sentence is added just before the next scene |
| --- | --- |
| “These are the words I quoted.” | The quotation remains pinned to the original revision |
| “This is the scene I am working on.” | The new sentence becomes part of the scene |
| “These are the lines I want to compare.” | The collection keeps its chosen entries and order |

Identical highlights can hide very different promises. Naming a range *Scene* tells us little about where the next sentence belongs. That is why a vocabulary of tags alone is insufficient.

### Let the writer introduce a division

Put the caret between two paragraphs. Choose **✦ → Start something here → New kind**. Type *Scene*. The editor shows what will happen in ordinary language.

> A scene runs from here to the next scene start. Until you add another, it runs to the end of this text.

Choose **Start scene**. The writer now has **Next scene**, **Select scene** and **Show scenes**. Later, repeat the gesture for *Day*. A day can begin halfway through a scene. Neither set of boundaries has to be rearranged to accommodate the other.

A minimal trial uses one text, ordered positions and a stable identity for each start. The text before the first start stays unassigned. A second start of the same kind at the same position selects the existing one. Inserting a start splits the extent. Removing a start keeps every character and lets the preceding extent continue. The first start is a special case, since removing it leaves an unassigned prefix. Keep the removed identity available to explain broken references.

At a boundary, make it possible to type at the end of the previous part or at the beginning of the next. Test both. If a cut collapses two starts onto one position, report the collision. A **Move scene** operation can disturb a second division or an external reference. Defer it until we can show the consequences. Moving an entry in an outline with its own order is already useful.

### Candidate building blocks

| Candidate | Offers the writer | Familiar uses |
| --- | --- | --- |
| Position or passage | Point here, keep these words, return later | Bookmark, quotation, comment target |
| Division | Split, join and navigate within one interpretation | Paragraph, scene, day, chapter |
| Collection | Include an occurrence, order it, remove it independently | Reading list, anthology, alternative outline |
| Relation | Connect identified things in named roles | Footnote, question and answer, claim and evidence |
| Embedding | Give another resource a place and let its own editor handle its internal rules | Table, score, formula, drawing |

These are candidates for shared behaviours. A division might be implemented entirely by annotations on positions and a rule for deriving extents. A heading can be a visible passage that names a division. A table of contents can be a projection of those names. A page can be an outcome of typesetting. Preserve authored line breaks, intentional page breaks and literal text conventions where they matter.

A second route for end users is definition by example. Select a question and an answer, connect them, then choose **Make another like this**. Ask whether a question may have several answers. Let the writer create another pair, navigate unanswered questions and decide whether the first answer should stay with its question in print. Those are three distinct decisions about structure, navigation and presentation. Record which decisions require new code.

## 4. Teaching the editor one action

Auke's earlier experiment starts with no predefined markup. Select text and press an unassigned shortcut such as Ctrl+B. The editor asks what it should do. Next time it remembers. A **✦** button labelled **Make a tool** makes the same opportunity visible on touch devices and to people who would never guess a shortcut.

The blank editor is an experiment. A starter toolbox should be just as easy to inspect, discard or adapt. Test whether a newcomer can discover the first action. Preserve established browser, accessibility and system shortcuts. The button and the shortcut should lead to the same choices.

Try it on the Harbour passage from the first brief.

1. Select “We leave tomorrow.” Choose **✦**. The selection stays visible while focus moves to the chooser.
2. Choose **Mark who is speaking**, enter *Pieter* and see **Add to my annotations**. Apply it once.
3. Choose **Keep this action**. The editor offers **Pieter speaking**, an editable label and an optional icon. It asks **Always Pieter** or **Ask me each time**.
4. Select “We leave tonight.” in Station. Activate the saved tool. Inspect what was added and where. Undo the annotation. The tool remains.
5. Copy the tool, change *Pieter* to *Elias* and put it next to the first one. No code change should be needed.

The tool keeps a choice about each input. A writer should be able to inspect these choices in a few words.

| Input | Where it comes from |
| --- | --- |
| Passage | The selection when I use the tool |
| Speaker | Always Pieter, or ask each time |
| Destination | My chosen writable annotation layer for this work |
| Operation | A compatible implementation of the requested action |

Capture the selection for one invocation, including its source and revision. If the underlying text changes while the chooser is open, show what changed before applying. Never let a click in a tool document accidentally annotate the button's own label. When the target is unclear, ask the person to select again.

### What Oberon contributes

In Niklaus Wirth and Jürg Gutknecht's Oberon, a command could appear in ordinary text. The user could select something in one viewer and activate a command in another. A collection of commands was itself an editable text called a tool. See [How to use the Oberon System](https://people.inf.ethz.ch/wirth/ProjectOberon/UsingOberon.pdf), pages 1–2.

With Cobalt, the writer can give a passage an action while keeping its ordinary wording. A page of working notes might read like this.

> **Continuity check**  
> Read **these two lines** together.  
> **Show the original** before changing the second.  
> If the date is still unclear, **leave a question**.

The bold phrases stand for inspectable actions in this example. Emphasis by itself has no behaviour. The same saved tool can appear in the text, on a toolbar or behind a personal shortcut. Make it possible to copy it in either direction, including by keyboard. A plain-text reader still gets useful instructions.

There is a limit to this form of invention. Naming a division reuses an editing rule. Configuring a tool reuses a capability. A genuinely new operation, such as computing the metre of a poem, needs an implementation. Let a developer supply one independently and let the writer decide whether to use it.

## 5. What exactly did I ask to keep?

The word *save* hides several intentions. Start with one action, **Keep this arrangement**, and show a small preview of what will travel. Use the same comparison throughout.

| Intention | What survives | What the next person supplies |
| --- | --- | --- |
| **Resume my work** | My two references, which side I was examining, the disputed words and the view I chose | Access to those resources |
| **Show someone where I got stuck** | The references and perspective I deliberately include, with a question if useful | Their own access and their own place to make an attempt |
| **Let someone use this method** | The roles *Original* and *Working version*, how they are displayed, the operations and the rule about which side stays fixed | Their own material and any required providers |

The first is close to a workspace checkpoint. The second is an invitation. The third is the part that makes borrowing possible. A user may legitimately want a mixture, such as a public example and an empty place for a student's attempt. Begin with the three concrete choices before exposing every possible combination.

**A point of return is semantic.** “The second occurrence of the Harbour line, with the old and new readings of *tomorrow* visible” survives a change of screen size. A pair of scroll offsets probably won't. A phone may offer a switch between readings where a desktop shows both side by side. If the words have disappeared, return to the comparison with the unresolved target visible. Never quietly substitute the nearest surviving sentence.

### The smallest useful description

For a writer, the reusable part could be presented as a few editable sentences.

> **Compare a change**  
> Ask me for a passage at an earlier revision. Keep it as **Original**.  
> Show the same passage at the current revision as **Working version**.  
> Start with both visible. Let me hide or reveal the original.  
> Offer **Open in source** on the working side.

The words above are a rendering of explicit choices. They require no natural-language interpreter. One possible implementation uses the following small set of facts.

| Subject | Relationship | Object |
| --- | --- | --- |
| Compare a change | asks for | A revision-specific passage target |
| Original | displays | That target at its recorded revision |
| Working version | displays | The result of following that target to the current revision |
| Comparison | displays in order | Original, Working version |
| Show original | reveals | Original |
| Open in source | acts on | Working version, when resolved |

Here one input is sufficient. Independent alternatives created by two people would need two inputs. Resist adding a general workflow language to handle a case the first experiment never encounters.

## 6. Where linked data earns its place

The valuable link goes in both directions conceptually. A tool can refer to a passage. Another person can refer to the tool itself, describe when it helped, make a variant and link back to the version they borrowed. None of these acts requires the original author to edit a catalogue.

Give an independently shareable arrangement a resource identity. Its named parts can use fragment identifiers within it. Keep a personal use of that arrangement separate from its definition. A use binds the open questions to particular material. An edited copy can get its own identity and a link to the version it came from. Copy the definition when making a variation so the previous author can subsequently change their layout without altering the copy.

For example, the following is a sketch of a **method** and a **private use**. The second group of statements belongs in a different resource. All names under `example.invalid` are illustrative. This is a question about which links are useful, with no proposed public vocabulary.

```turtle
@prefix ex: <https://example.invalid/terms#> .

# Shared method
<https://example.invalid/method/compare>
    ex:input <https://example.invalid/method/compare#passage> ;
    ex:views ( ex:RecordedRevision ex:FollowToCurrent ) ;
    ex:offers ex:OpenInSource .

# Private use, kept separately
<https://example.invalid/private/my-review>
    ex:uses <https://example.invalid/method/compare> ;
    ex:binding [
        ex:slot <https://example.invalid/method/compare#passage> ;
        ex:target <https://example.invalid/private/targets#harbour-r1>
    ] ;
    ex:focus ex:FollowToCurrent .
```

The target record contains the source, block, revision and range defined in the first brief. A method can therefore be shared without the target record, or even a link to it. An invitation can deliberately include such a link. In a real deployment distinguish a fixed method version from a link that follows its author's latest changes.

The sketch omits the label and layout for brevity. The graph makes the relationships inspectable. Implementations still have to agree what following a target means, how to report lost history and which operations can change data. Two providers that accept identical input fields can still disagree about those things. Test substitution against observable behaviour before claiming interoperability.

### Four decisions that belong to different people

| Decision | Who makes it? |
| --- | --- |
| What the method offers and what it needs | Its author |
| Which material to use, which provider to trust and which personal shortcuts to assign | The person using it |
| Which operations a provider implements and how it reports failure | The provider, under an explicit contract |
| Who can read or change a resource | The resource's access policy, enforced where it is held |

Treat an imported description as inert data. Make it readable before a provider is present. Resolve actions through known implementations. A capability identifier can name a requested operation. It grants no permission. Opening a method must never run supplied code, replay a write, contact arbitrary providers or transmit selected text. Show what would leave the current context and where it would go before a person authorises a transfer. Leave unavailable actions legible, with a way to choose a replacement.

Build the shared description from the few fields intended to travel. Copying an entire checkpoint and trying to remove private details is fragile. Labels, thumbnails, quoted context, provenance links and even a title like *Pieter's unreleased ending* can disclose material. Show the complete export in a form the person can inspect.

## 7. The first experiment — lend someone a comparison

**Start here for implementation.** This is a follow-up to the passages experiment. The structural editor, general action chooser and linked-data exchange above are separate research questions. A single reusable comparison is enough to test the central claim.

### Set up two independent local work areas

Use the first brief's stable block IDs, revision-relative targets and range resolver if available. Otherwise supply deterministic fixtures with the outcomes below and mark them as simulated. The scope is one passage in one block per use, with two readings. The source remains editable only through the existing source editor. No live Pod, AI service or new broker protocol is required.

| Work area | Recorded wording | Later wording | Initial target |
| --- | --- | --- | --- |
| Writer, Harbour | Pieter looked at the tide. “We leave tomorrow.” | Pieter looked at the tide. “We leave tonight.” | The full quotation including quotation marks |
| Reviewer, Requirement 7 | Keep the records for 30 days. | Keep the records for 90 days. | The entire requirement |

Use a replacement inside each target. Select these passages in the recorded view so that both the target and its revision are explicit. Keep the original target and display the change for review. A separate reader's note on *tomorrow* and a test result attached to the original 30-day requirement remain pinned. A test of 30 days provides no evidence that 90 days was tested.

### Demonstration

1. **Find a use.** In Harbour, select the recorded quotation and compare it with the current one. Hide the original and bring it back. Place the focus on the changed words. Save a private return point and verify that it survives reload.
2. **Keep the method.** Choose **Keep this arrangement → Let someone use this method**. The preview says *Ask for a passage. Keep the recorded version. Follow the current one.* Name it **Compare a change**. Inspect the exported description.
3. **Borrow it.** In a clean work area with no Harbour data, open the description. It asks for a passage. Select Requirement 7 at its recorded revision. Both readings appear. The old test result stays with 30 days. This association belongs to the reviewer's material. It was never part of the borrowed method.
4. **Change it.** The reviewer wants more room. Choose **Start with original hidden**, relabel **Show original** as **What was tested?** for this example and save a personal copy. Reopen both variants. The writer's arrangement still opens with both readings visible. Discuss whether the new label is honest when a requirement has no attached test.
5. **Break it.** Remove access to the earlier revision in the fixture. The reviewer's control must explain why it cannot show the original. Restore access. Then remove the **Open in source** provider. The comparison remains readable. No invocation occurs on recovery.
6. **Bring the change home.** Let the writer borrow the reviewer's compact layout, change the label to **Earlier wording** and use it in Harbour. The reviewer's target, evidence and personal settings stay behind.

Keep the experiment small. Use two interchangeable views of one comparison, with **Both visible** and **Original hidden** as the only layout choices. Store the label and the initial layout in the method. Store the actual target, latest focus and temporary visibility in the private use. Include **Open in source** as the one replaceable action. Allow a local implementation. A deliberately missing implementation should leave its label and an explanation.

The last step is important. A gallery of templates could pass the first three steps. Here an adaptation made during ordinary work makes the return journey.

### What would count as evidence?

| Check | Observable result |
| --- | --- |
| Export isolation | Inspect the actual exported data. Place distinct markers in the private source, note, URL, personal workspace title and return point. None may appear in the export. Validate the allowed fields too |
| Fresh use | Import into a clean browser profile with only the second fixture available. No request goes to the first work area |
| Meaning survives | Another edit changes only the current reading. Missing history produces an explicit unresolved state. The original evidence is unchanged |
| Independence | A local change survives reload. The borrowed version and the other user's copy retain their previous settings |
| No hidden execution | Instrument provider calls and source writes. Opening, inspecting and restoring produce no action invocations or writes to sources |
| Genuine reuse | The same implementation handles both examples. There is no branch for character names, requirement numbers or document type |
| Usability | A second person can predict what will travel, bind their own material and make the return journey without editing a data file |

Compare this with simply reopening the saved workspace and with giving the reviewer written instructions for recreating the view. Ask the second person to show what they would send back. Record where they hesitate and whether the borrowed method saved effort. Automated checks can establish isolation and correct behaviour. Only the participants can tell us whether the distinction between *my work* and *my way of working* was intelligible.

**Continue** if the second person can adapt and return the method cheaply. **Narrow the idea** if people only want to reopen their own comparisons. **Reconsider the abstraction** if every new example requires new editor code or if people cannot tell what they are sharing. A useful dedicated comparison tool is a legitimate outcome.

## 8. Handoff to Codex

### Where to look

- [Working with passages in Cobalt](cobalt-passages.md) defines targets, occurrences, revision transformations and uncertainty. Keep the original target separate from the current projection. Reuse its failure cases.
- [Workbench repository instructions](https://github.com/muze-labs/solid-workbench/blob/main/AGENTS.md) and current cycle records govern work in that checkout. Check what exists first.
- [Browser-local capability broker and workspace](https://github.com/muze-labs/solid-workbench/blob/main/broker/README.md) describes provider selection, app restoration and workspace checkpoints. Use the existing checkpoint for resuming where appropriate. Keep reusable methods separate from private restoration state. Never restore an in-flight action.
- [Moldable Solid Apps](https://github.com/muze-labs/solid-workbench/blob/main/design/Moldable-Solid-Apps.md) describes how to make a feature inspectable and replaceable in SimplyFlow. Preserve that route for programmers alongside the end user's route through ordinary editing.
- [Capability design and roadmap](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-capability-broker-roadmap.md) gives context for identifying operations. Verify shipped contracts in code. The comparison and annotation capabilities in this brief are proposals.

### Prompt to start a cycle

> Read `cobalt-passages.md`, `cobalt-compositions.md` and the applicable repository instructions. Establish whether the passage experiment exists and what the workspace already saves. State which parts you can reuse and which you will simulate.
>
> Build only the local comparison experiment in section 7 of the companion, following the repository's cycle rules. Make the same comparison useful to a writer and a requirements reviewer. Let a person keep a private return point, export an inspectable method, bind it to different material, modify its presentation and return the variation. Use the smallest explicit representation that works. Keep the original and the current reading distinct. Prove that private bindings stay behind and that opening a description cannot invoke an action.
>
> Give me a short route to try both roles, reset the fixtures and inspect an exported method. Report the tests, known limitations, simulated behaviour, code size and what had to be specialised for either role. Leave human acceptance open. Defer a general composition language, new public vocabulary, Pod changes, deployment and changes to shared libraries.

### Further experiments, each with its own question

1. **Teach one action.** Can a person create, inspect and change a tool through the shortcut or ✦ gesture, then place it in a tool document? Compare this with an existing toolbar preset.
2. **Invent one structure.** Can a writer introduce *Day* beside *Scene* and predict the result of editing at a boundary? Test whether divisions earn their place as a shared behaviour.
3. **Send an invitation.** Can two people with independent access open at the same disagreement, then leave with separate attempts? Revoke one source and inspect what remains visible.
4. **Replace a provider.** Can an independent implementation honour the same operation, preserve uncertainty and disclose different side effects? Identify the smallest contract both need.
5. **Find the boat-repair instructor.** Give the method to somebody whose work the designers did not anticipate. Watch what they discard, what they keep and what they wish they could change. Their adaptation is stronger evidence than either prepared example.

---

The most revealing moment may come long after the first demonstration. Someone opens a tool they have used for months, changes one small thing and passes it on. They may have forgotten who first needed it, or why.

**Can the next person still see how it works, make it their own and leave the previous version intact?**
