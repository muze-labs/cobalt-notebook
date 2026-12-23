# What if the conversation is a notebook?

**Cobalt Notebook · Design proposal · 21 December 2026**

[Discussion](../.spiral/sources/SRC-20261221-8K23W-478.md) ·
[From writing to programming](roadmap/direction.md#from-writing-to-programming) ·
[Harbour voices](../demos/README.md#harbour-voices) ·
[Review of earlier work](cobalt-conversation-review.md)

A reader asks which parts of an offer depend on the hourly rate. The
author has supplied a report. The reader’s next question is about hours.
How much of the report does the reader have to understand to ask that
question? How much could they learn by following the answer?

**Try this could open a second, temporary Cobalt notebook alongside the
first.** Start it at the expression or function the reader selected.
Show its contributions as a conversation. The reader can work alone,
invite an AI or ask another person. When something proves useful, the
reader decides what to keep and where it belongs.

This records the direction we arrived at in discussion. The examples
below are sketches. We have yet to test whether a second notebook is
the simplest way to achieve it.

[Learning to ask questions](roadmap/direction.md#learning-to-ask-questions)
gives us a longer-term test. What question does the reader think to ask
the next time they encounter a similar assumption on their own?

## How we got here

The [cycle 474 trial](cobalt-conversation-review.md#how-far-does-the-existing-notebook-take-us)
lets us edit an expression in a dialog, evaluate it and compare the
answer with the original. It works. Close it and both the question
and the experiment disappear. Where do we ask a follow-up that refers
to the last two answers?

A browser console has an appealing rhythm. Try something, see what
happened, recall an earlier attempt and change one detail. But an empty
prompt presumes that I know a language and know what is available here.
Even a prefilled expression may be a poor answer to “What can I do next?”

Auke proposed letting the reader reply in their own words. An assistant
could suggest a next question, show the effects of a change or make
a small interface for exploring it. That raises an interesting possibility.
If an answer contains ordinary Cobalt text, code, calculations and views,
what else would we need to turn the answer into a working notebook?

## A reader makes a tool

In [Harbour voices](../demos/README.md#harbour-voices), choose **Try this**
on **rateReport**. On a wide screen the offer stays in sight. On a phone,
move between the experiment and the report without losing either place.
The opening contribution comes from Cobalt and works offline.

> **From the offer · rateReport**\
> Which calculations depend on the hourly rate?\
> `$.reportFor("rate")`\
> *Four rows. The fee reads the rate. Both the quote and the audio
> calculation use the fee.*
>
> **Change the input** · **Show how it works** · **Ask someone**

The reader can choose *hours* or edit the expression directly. Both
routes produce the same inspectable call. Suppose they invite an
assistant and choose to share the two calls and their result rows.

> **Reader**\
> Why is there only one row for hours? I can see the price twice.
>
> **Assistant**\
> The row says that `quote` reads `hours`. Its last column lists
> *Estimate* and *Interviews*. Shall we look at both passages?
>
> **Reader**\
> Let me choose any input. Only offer the ones the calculations use.

“Use” has two meanings here. The offer mentions audio in its code, but
with zero interviews the calculation skips it. The assistant can ask
whether the reader means *mentioned in the rules* or *read on this run*.
The reader chooses the first. Cobalt can show the difference on this
example before anyone keeps a rule.

> **Proposed view · Which parts of the offer depend on this input?**\
> Input [ Hours ▾ ]   **Show report**
>
> | Calculation | Reads | Appears in |
> | --- | --- | --- |
> | quote | hours | Estimate, Interviews |
>
> **Inspect** · **Change the question** · **Keep…**

In this sketch the reader can operate the selector immediately. The
assistant can request the definition metadata to build the choices. Cobalt
evaluates the call locally and identifies which input produced the
displayed rows. The reader can change the label or the code, choose
*Rate*, check the four rows and ask for a diagram. A colleague can
later use the selector with the assistant disconnected.

The reader who only wanted to find the second price could have finished
several steps earlier. That is a successful use of the product too.

## One experiment, several ways to work

| Starting point | What I want to do next |
| --- | --- |
| A question in my own words | Reply to a clarification or try a suggested example. |
| A familiar console | Enter an expression, recall an earlier one, change it and run again. |
| A worked answer | Inspect the actual function, change a control or edit the proposal myself. |
| A colleague’s objection | Try their alternative alongside mine and show them the difference. |
| A useful investigation | Read it as a document, reorder the explanation and keep the relevant evidence. |

Try these as views of the same contributions. A contribution can contain
several blocks. Preserve who supplied it, what it responds to and which
version was evaluated. If I edit an assistant’s example, the next reply
must be able to refer to **my edited example**. A transcript of the
assistant’s original words alone cannot do that.

For example, the assistant offers a selector with *Rate* selected. I
choose *Hours*, rename the prompt and ask for a diagram. The reply
should use *Hours* and preserve my wording. If I have only shared the
earlier example, show me the difference and let me decide whether to
send the change. The assistant cannot infer what I did locally.

A working hypothesis is to keep earlier answers fixed to the inputs
that produced them. A control in a live example can still recalculate.
If the offer changes, show which answer belongs to the earlier offer
and let the reader try it again. Test this against live updates throughout.
Leave the exact representation of turns, branches and snapshots open.

## What should survive?

Ask what the reader wants to accomplish at the point of keeping something.
These are intentions to test. The interface could offer only the choices
that make sense for the selected contribution.

| Intention | What the reader should be able to check |
| --- | --- |
| Quote an answer | The statement and its assumptions stay fixed when the offer changes. |
| Keep a calculation | The expression uses the intended definitions and follows later edits. |
| Keep a tool | The controls, view and required definitions work together without the conversation. |
| Change the offer | A preview identifies the affected definitions and passages. The reader can undo the accepted change. |
| Remember why | Selected exchanges and examples explain the decision without bringing along unrelated discussion. |
| Continue separately | A new notebook preserves the chosen work and its origin. The offer stays intact. |

Show what will travel, including dependencies, links, authorship and any
private values. A name collision or unavailable source needs a visible
decision. If the destination changed during the discussion, compare
against its current state before applying anything. Give the human
editor control over identity and credit accepted AI contributions under
the [co-authorship direction](roadmap/development.md#develop-cobalt-with-cobalt).

## The boundaries matter

- **Opening.** Start locally with the selected example. Opening the
  sidebar sends nothing to an assistant. Respect Stop. Show an available
  answer as such if it cannot be rerun.
- **Inviting.** Show the recipient and the material they would receive.
  An expression, its result, the function body and the rest of the offer
  can disclose very different things. A refusal should leave a useful
  experiment. Discarding it cannot recall material already sent.
- **Trying.** Let people and assistants propose work through the same
  Cobalt actions. Keep evaluation in the bounded worker. Use ordinary
  editable views and explicit capabilities. Receiving a suggestion
  grants no permission to execute, disclose data or change the offer.
- **Keeping.** Until the reader chooses to keep something, leave the
  original draft, history, sync and publication untouched. Start with
  an in-memory experiment. Decide separately whether a private experiment
  should be recoverable after a crash, how long it lives and who can see it.

## A question for Cobalt itself

Could we have held this design discussion in Cobalt? Start at the
working **Try this** example. Put the dialog, a console and a conversation
beside one another. Change a proposed interaction, try it and record
why we preferred it. Keep the decision in the roadmap and the alternatives
in the investigation. A later contributor should be able to challenge
the decision by changing the example that persuaded us.

If the only useful part of the second notebook is a temporary input
beside an answer, the current experiment may be enough. The stronger
test is whether someone can take a working contribution out of the
conversation, understand it, change it and use it somewhere else.
