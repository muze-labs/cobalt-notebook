# What can we borrow for a conversation in Cobalt?

**Design review · 21 December 2026** · [Original proposal](cobalt-conversation-notebook.md) · [Roadmap](research-roadmap.md#from-writing-to-programming)

**Start with a working answer that the reader can change.** A question,
a code edit and a control can all change what the reader is trying.
The difficult part is keeping track of which version someone saw,
which one they meant and what the next person can use independently.

The proposal was written first. This review compares it with earlier
Cobalt trials, published research and product documentation. The only
new hands-on test here used the existing Cobalt demo. Product descriptions
are evidence of designs we can study. They tell us little about how a
first-time Cobalt reader will fare.

## How far does the existing notebook take us?

In a fresh Chrome session at 360 × 800, I opened [Harbour voices](../demos/README.md#harbour-voices)
in the cycle 474 prototype. In **Inspect → Computed → rateReport** I tried to
answer the reader’s request, “Only offer the inputs that the calculations
use.” Paste this expression in **Try this** to repeat the check.

```js
from(document.definitions)
  .where({
    kind: "number",
    id: from(document.dependencies).where({ status: "resolved" }).select(_.toId)
  })
  .select({ name: _ })
```

The three names below came from the notebook. I tried each name in the
same field using the existing `reportFor` function.

| Call | Rows | What the reader can check |
| --- | ---: | --- |
| `$.reportFor("rate")` | 4 | The fee reads the rate. Both quote and audio read the fee. The quote also reads audio. |
| `$.reportFor("hours")` | 1 | One row for quote points to two passages, Estimate and Interviews. |
| `$.reportFor("interviews")` | 3 | Both quote and audio refer to interviews. The path from audio leads back to quote. |

After **Discard trial**, the draft items matched their starting state.
There was no assistant, generated selector or second notebook in this
check. We already have enough information for a useful first selector.

There is a catch. The [reflection code](../src/calculation/reflection.mjs)
finds references that it can resolve in source. The query also limits
the choices to numbers. With zero interviews, the offer’s quote skips
audio. The rate report still includes the path through audio. Compare
[the two runs in Inspector](../demos/README.md#harbour-voices).
A selector labelled **Numbers mentioned in calculations** makes a
defensible promise. **Everything that affected this price** would be
misleading. Ask the reader to predict the difference before changing
the interview count.

## Work we can reuse

| Earlier work | What it established | What to bring into the experiment |
| --- | --- | --- |
| [First budget](../.spiral/evidence/EVD-20261212-8K23W-6.md) and [the meaning of “pair”](../.spiral/evidence/EVD-20261212-8K23W-14.md) | The first exchange had no place to answer a clarification. Later, the writer had already defined a pair as two. The brief omitted that decision. The revised brief could include it without the private reason. | Let a reply supply a missing interpretation. Show the proposed inputs and preserve the writer’s correction on the next turn. Try an odd visitor count before keeping the rule. |
| [Private conversations](../.spiral/evidence/EVD-20261213-8K23W-68.md) | A standalone trial linked a question to the earlier count of 13 and its resolution to 12. The downloaded copy excluded both messages. After releasing the source revisions the message remained readable. | Follow an answer back to what prompted it. If that version is gone, retain a readable explanation and mark the missing target. Test a real export. |
| [Develop Cobalt with Cobalt](../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls) | A direct call could overwrite later typing or the wrong notebook. The caller caught both examples by checking notebook, draft, version and step. | Recheck the intended destination when applying a proposal. Delay delivery and change the draft after preview. The current action still needs testing at that boundary. |
| [Quotation](../.spiral/evidence/EVD-20261221-8K23W-425.md) and [Try this](#how-far-does-the-existing-notebook-take-us) | Borrowing preserved an independent alternative. A temporary call compared two reports without recording a draft edit. | Keep the cheap comparison. Offer an independent copy when the reader wants to continue later. Check whether follow-up questions justify more machinery. |
| [Lend someone a comparison](cobalt-compositions.md) | The earlier design proposes reusing a comparison in a different subject area. This is a research test. | Ask someone else to borrow the selector for the ticket budget. It should find that notebook’s numbers and carry no client details. |

The [Workbench assistant example](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/examples/assistant/protocol.mjs)
already limits bookmark fields and uses mock models. The [assistant
design](https://github.com/muze-labs/solid-workbench/blob/62cf90c558f097eb224e0616b35eddcba4b488a7/design/solid-workbench-ai-assistant.md#what-crosses-the-app-boundary)
proposes request-local anchors and review of the outgoing selection.
Borrow the disclosure preview and reply checks. Bookmark suggestions
do not establish that Notebook can delegate an edit. A local fixture
or an explicitly approved manual exchange can test the conversation
before connecting a provider.

## What other people have tried

### Let people start from something they can change

EuroPARC’s *Buttons* put small changes such as editing a label within
reach before asking people to change behaviour in Lisp. The authors
also studied how colleagues learn to tailor one another’s tools.
See the [1990 paper](https://doi.org/10.1145/97243.97271). I used the
[abstract](https://app.cochat.ai/papers/10.1145/97243.97271) and
[Ink & Switch’s illustrated account](https://www.inkandswitch.com/essay/malleable-software/).
Try giving a colleague the finished selector. Can they rename the prompt,
change the default and eventually follow the call into its function?

A reader may also need help asking a useful question. In
[Why Johnny Can’t Prompt](https://hcirxiv.org/2023.chi.694/), people
designing a chatbot often tested prompts unsystematically and drew broad
conclusions from limited examples. Our reader is doing a different job.
Test whether a worked example and a concrete counterexample help them
judge a suggestion. The first useful action should work without writing
an instruction to an AI.

### Let the reader move between conversation and code

[Wolfram Chat Notebooks](https://reference.wolfram.com/language/tutorial/ChatNotebooks.html)
put chat inputs among computational cells. Readers can bring suggested
code into an editable input. Dividers limit the preceding context used
for a request. [JupyterLab consoles](https://jupyterlab.readthedocs.io/en/stable/user/code_console.html)
show the sequence of evaluations and can connect to an existing kernel.
A document can present the final explanation in a different order.

Borrow the editable handoff and recall of previous attempts. Keep
Cobalt’s isolated evaluations. A visible thread is a useful context
suggestion, but sending its contents still needs a decision. A writer
should be able to reorder an explanation without silently changing
what a future request discloses.

Weber and Mayer’s [From Computational to Conversational Notebooks](https://arxiv.org/pdf/2406.10636)
is a design exploration. They identify a problem with implicit context.
Earlier cells can change while later answers still reflect an old state.
In Cobalt, ask “Why did you suggest that?” after the user edits the
function. Show the version the suggestion used and offer to retry with
the current one.

### Turn a repeated question into a control

In [DynaVis](https://arxiv.org/abs/2401.10880), a request to edit a
visualisation also yielded a persistent control. The 24-person study
reported a preference over language alone for that task. [Livebook’s
Smart Cells](https://kino.hexdocs.pm/Kino.SmartCell.html) show another
route. A form captures attributes from which the cell produces code.

For Cobalt, try binding a selector to one argument of an existing
function. Show the resulting call. Changing the selection should cost
no model request. Then let the writer edit the call by hand. If they
replace it with an expression the selector cannot represent, keep their
code and explain what the control can still change. Silent regeneration
could destroy their work.

[OpenAI’s account of interactive answers](https://openai.com/index/how-we-built-intelligent-ui/)
describes isolating generated behaviour and preserving control state
while updates arrive. Borrow the test. Choose *Hours*, move focus and
ask for a diagram. When it arrives, the selection and focus should
survive. Start with familiar SimplyFlow bindings and the existing worker.
Measure what those cannot express before adding a renderer or compiler.

### Make the point of departure visible

[Data Formulator 2](https://www.microsoft.com/en-us/research/publication/data-formulator-2-iteratively-creating-rich-visualizations-with-ai/)
combined direct manipulation with language and let people revisit earlier
designs. Its eight participants used different iteration strategies.
[AI Chains](https://arxiv.org/abs/2110.01691) let people inspect and
modify intermediate results. In its 20-person study participants used
those steps to compare approaches and diagnose mistakes.

Let someone reply to the *Hours* result after exploring *Rate*. Point
to the exact attempt they chose. Then change that attempt directly
and ask a follow-up. Can they tell whether the assistant saw the
original, the edit or neither? Try this before adding a visible branch
diagram to every conversation.

### Keep a useful result without exposing the investigation

[Embark](https://www.inkandswitch.com/embark/) explored enriching an
ordinary travel outline with data, formulas and views. Its example
suggests keeping the decision and the means to revisit it together.
A different concern appears in [Claude’s sharing documentation](https://support.claude.com/en/articles/9547008-share-artifacts).
For the Team and Enterprise chat artifact sharing flow described there,
the accompanying files can become available to viewers too.

Give the offer a private note and attach an unrelated document to the
experiment. Keep just the selector. Open the delivered notebook with
a fresh account and inspect the file, dependencies and history. The
recipient should be able to run the selector offline without receiving
the note, attachment or prompts. If a necessary input is private, offer
a replacement or leave the tool private.

## What I would try next

**Can the next contribution build on something the reader changed
directly?** That is where a conversation made of editable notebook
content should earn its keep.

1. **Start without AI.** Ask a newcomer why one row can explain two
   appearances of the same price. Compare the current dialog with a sketch containing the
   worked report, a choice of inputs and room for a follow-up. Let the
   reader stop as soon as they have the answer.
2. **Invite a participant.** Use a labelled simulated reply first.
   Offer a selector. Let the reader change *Rate* to *Hours*, edit
   its label and request a diagram. Ask which version the next turn
   should use and what would leave the device. Repeat after declining
   to send the source. A simulated response only tests the interaction.
3. **Leave the conversation.** Keep just the tool. Disconnect the
   assistant. Have a second reader use it and trace a result. Repeat
   with the ticket budget. Separately keep just the explanation of
   *mentioned* versus *read*. Check whether either requires private
   material that the preview failed to identify.

Start on a phone, then use a keyboard and a screen reader. Check focus
when switching views, spoken authorship, result status and the return
to the offer. Record where people needed help, what they expected to
survive and what actually travelled. Compare a cold start with a warmed
offline retry. Include a late reply after a change of draft or account.

**Decision after the trial.** If the selector alone solves the task,
continue with the planned [interactive function](research-roadmap.md#interactive-functions).
If people reuse earlier attempts, need to reply to a particular edit or
want to take the investigation away, try the temporary notebook. Keep
the [Table notebook](research-roadmap.md#can-a-notebook-define-the-table-view-used-by-notebook-itself)
as a separate test of whether an author can change the supplied view.
