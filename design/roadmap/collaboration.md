# Sharing, collaboration and editorial review

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

**Scope.** [Real-time collaboration](trail.md#webstrates) needs separate
research and is outside current targets. Keep private experiments and
deliberate exchange useful independently. Sharing a revision should
leave the reader’s running session and unfinished edits alone.

## Share a whole notebook

[Maintainer direction, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-94.md).
[Clarification, 21 December](distribution.md#who-decides-whether-this-is-the-same-notebook).
The whole notebook is the unit of exchange. Start by publishing an
independent copy with [explicit history choices](publishing.md#which-history-travels-with-a-published-notebook).
Grant access to a common resource only when the writer chooses it.
For limited sharing, let the writer move part of the work into a
sub-notebook and keep a reference in its place. Can the organiser
still read and edit the event plan as one continuous document?

1. **Share just the programme.** Split the programme into its own
   notebook and share it with a speaker. Check that the speaker can
   work on it without gaining access to the parent plan or its budget.
2. **Keep the guest list private.** Move it into another sub-notebook
   before sharing the parent plan with the organising team. As with a
   [list of notebooks](links.md#can-the-knowledge-base-itself-be-a-notebook),
   a link grants no access. Check what the team can learn from the
   link text, previews and figures calculated from the list.
3. **Check the split against history.** An earlier revision of the
   plan contained the guest list. Can the organiser [scrub the history](history.md#scrub-notebook-history)
   and check whether someone could still recover those names before
   sharing? Try a name left in
   [hidden front matter](startup.md#optional-blocks-and-front-matter) too.
   Hiding a block leaves it in the shared notebook.

What history, branches and discussions travel with a notebook? Keep
that question explicit. Distinguish granting access to a notebook from
sending an individual correction or [publishing a separate view](publishing.md#5-publish-a-form-from-a-private-document).

## Can we collaborate without agreeing on one version?

[Try the quotation exercise](../cobalt-familiar-conventions.md#three-trials-that-could-change-the-design).
Can a colleague try both a lower rate and an extra hour in private,
send only the rate proposal and recover the original? Ask each person
what the other can see before checking what was shared.

[Workspace discussion, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-61.md).
Can two people stay aware of relevant developments and borrow useful
work while each decides when their own draft changes? They might want
one shared result, or they might keep adapting different notebooks
for years. Try both outcomes.

Compare three ways of working in the same workspace. Can someone move
from watching to reviewing to contributing without choosing a permanent
role in advance?

| Situation | What to try | What to watch for |
| --- | --- | --- |
| Live session | One person edits a track. Others chat, point or follow along. Pass control to a reviewer. | Can each person tell who can edit, leave the shared view and return? What happens on disconnect? |
| Review | Leave a question on an entry at a particular revision. Let the author reply later. | Can both people recover the context after the author edits it? |
| Independent work | Start a copy at the revision under discussion and offer an alternative through the conversation. | Can the author try just that contribution and leave both drafts intact? |

**Who controls what becomes visible?** Test three choices separately.
May I learn that a revision exists? May I read it? Do I want any of it
in my draft? Try a quiet indication beside a paragraph, with the other
writer's consent. Use Compare to inspect the change, then take it, defer
it or leave it alone. Can a writer keep an unfinished idea private,
including the fact that they are working on it?

**How small can an exchange be?** Put a calculation in a
[sub-notebook](#share-a-whole-notebook). Borrow it, adapt the
surrounding notebook and later receive a correction to the original.
Can I see what it changes in my results, recall an earlier decision
and keep following that calculation alone? Offer an improvement back.
The [copy trial](versions.md#can-i-merge-a-returned-notebook-copy) currently shares
all retained history, including abandoned drafts. What evidence would
let a recipient review one contribution without disclosing the rest?

Compare live editing, occasional copies and optional notices on two
tasks. Take meeting notes together, then independently revise a rule
that affects a result and a conclusion. Where does isolation help?
Record interruptions, duplicated work, missed corrections and time
spent reviewing conflicts. Can people explain whose work changed and
why, even when they choose to keep different results?

The maintainer [accepted the offline two-writer trial](../../.spiral/evidence/ACC-20261213-8K23W-85.md).
Try [sharing one correction](../../README.md#can-i-share-just-one-correction)
and [updating a working copy](../../README.md#can-i-update-my-working-copy-and-keep-editing).
A dashed line in History connects a taken edit to its source.
The two writers retain independent drafts throughout review.

Can Ben predict what leaves his copy, especially when two edits
belong to one prose section? Can Ada distinguish Ben's proposed
revision from her own decision about it? Does Ben know that closing a
discussion and sending a response are separate actions? The
[Workbench investigation](../../.spiral/designs/DES-20261213-8K23W-75.md#workbench-integration)
identifies a future delivery path. Authentication, real storage
boundaries and independent review remain open.

**Where to go from here.** Try [portable notebooks](distribution.md#one-notebook-one-resource)
first. Keep [delivery through a Solid inbox](#how-should-a-solid-inbox-work-across-devices)
open. Revisit [live collaboration](#does-this-history-help-or-hinder-collaborative-editing)
later. When we invite an AI, repeat the same tasks. Can it take the
initiative, ask a question, offer a change or edit alongside someone
when invited to do so? Can both participants follow the history back
to the point where they disagreed and try another approach?

## Could Help be a Cobalt notebook?

[Auke’s proposal](../../.spiral/sources/SRC-20261221-8K23W-471.md).
Write *Cobalt Help* as an ordinary notebook with a section for each
subject. Let someone browse or search the whole guide. From a control,
open the relevant section directly. Can the same kind of link take a
reader from a quotation to one section of its terms?

Start with the [Inspector help dialog](../../src/calculation/dialogs.html).
When a reader is following **Used by**, open *Where is this value used?*
Give the short answer first. Include a working example with one rate
and two passages. Can the reader follow both uses in Help, then return
to the same Inspector trail and keyboard focus in their own notebook?
Keep the example independent of the reader’s data. Make the explanation
readable offline and with calculations stopped.

Try addressing a heading by its stable identity. Rename it, move it
and add another heading with the same title. If the target disappears,
explain that and offer the contents. Compare shipping a matching Help
revision with each editor release and linking to a newer edition.
Use the same sections for the [newcomer trial](#how-can-a-newcomer-tell-what-will-happen).

## How can a newcomer tell what will happen?

[The maintainer raised this after the sharing trial](../../.spiral/sources/SRC-20261213-8K23W-86.md).
Start with [Whose copy changes?](../../README.md#whose-copy-changes).
Build short, searchable guides around people's tasks. Include a worked
example, pictures of the tracks, the exact buttons to use, what the
other person sees and how to recover from a mistake. Keep the guides
available offline and link to the relevant passage at the decision.

Try an optional AI assistant that uses those same guides. If Ben asks
“Will Ada see my other count?” while offering B1, can it point to the
actual preview, explain what is included and show him how to check for
B2? What if he put both numbers in the same prose section? If Ada asks
“Why hasn't Ben seen my reply?”, can it distinguish a saved reply from
a sent message and admit when it cannot tell whether Ben read it?

Start with the guide and the current action. Let the writer inspect
and choose any notebook context before it leaves the device. Keep
sending, merging and resolving under the writer's control. Provide a
route to the written answer when the assistant is unavailable or unsure.

Ask newcomers to predict the result before pressing a button. Compare
the guide alone with the guide plus assistant. Check accidental
disclosure, recovery from a mistaken choice and whether they can
repeat the task unaided. Where both groups stumble, try changing the
interaction itself.

## Whose work am I continuing?

[Maintainer proposal, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-70.md).
Try **Continue in my Pod** as the default way to start editing someone
else's notebook. Leave reading available without copying. Start at a
chosen revision, keep a local working copy through disconnects and
show where it will be saved on reconnect. Keep the notebook identity
until the writer explicitly starts a separate work.

Follow one observation through three people. Ada publishes a count
of 13. Ben copies the notebook to his Pod and changes the count to 12.
Can he leave the two versions apart, offer a correction or later decide
to turn his fieldwork into a separate notebook?

| Action | What should History tell the reader? |
| --- | --- |
| Ben continues in his Pod | Ada started the notebook. Ben authored the correction. The storage location changed without reassigning the earlier work. |
| Ada merges Ben's offer | The merge records Ada's decision and links to both parent revisions. Each parent keeps its own author and origin. |
| Ben chooses a new notebook with a retained source link | Ben starts a new work with a new identity and a link to the source revision. Inherited revisions retain their attribution. Surviving paragraphs and calculations keep their identities. |
| Cara reviews Ben's notebook | Cara can distinguish Ben, the author of the derived work, from Ada, the source author. Which one should receive a question about an inherited calculation? |

Try recording a WebID for the author of each revision, merge, note and
reply, and the founding author of each notebook. What evidence backs an
attribution in a returned copy? Test an offline author without a WebID,
a later sign-in and an account change. Can we retain an unknown author
without crediting whoever imported the file? After compaction, can
readers still follow the parts of the chain the writers chose to share?

**Save, share and send.** Follow the [Documents layer proposal](https://github.com/muze-labs/solid-workbench/blob/62cf90c/design/solid-document-viewer-design.md#read-and-reply).
Default to a private note on the reviewer's Pod. Let the reviewer explicitly
write to a shared layer. Separately offer **Send note** or **Offer revision**
to the author through a Solid inbox. Show the proposed recipient's WebID
and exactly what they could read, including the quotation and any
history. Try sending a reference to a deliberately shared copy. Can
the recipient review one note without gaining access to the private
layer, or one correction without reading abandoned drafts?

## How should a Solid inbox work across devices?

[The shared review trial](../../.spiral/sources/SRC-20261213-8K23W-82.md)
raises a practical question. If Ada opens Ben's question on her phone,
what must happen before she can safely remove the notification and
still answer it on her laptop?

Try two test Pods and two devices for Ada. Start with
[Workbench's inbox client](https://github.com/muze-labs/solid-workbench/blob/62cf90c/packages/solid-app-data/README.md#L83-L84)
and check the applicable protocols and permissions on each Pod.
Follow one question, an offered revision and a reply through the trial.

1. **Write.** Discover Ada's inbox. Send a reference to the shared item
   and check what Ada can actually read. Try a missing inbox, refused
   access and a lost response after delivery. Can Ben retry without
   duplicating the offer or exposing private notes? Can he distinguish
   saving locally, saving to his Pod, delivery and Ada's acceptance?
2. **Read.** Take the laptop offline. On the phone, discover new items,
   check the sender's claimed identity and open the exact revision.
   Try duplicates, out-of-order replies and a link Ada cannot read.
   Where should read status and the discussion live? Reconnect the laptop.
   Can Ada review, take one edit, merge or decline exactly once while
   both independent drafts remain intact?
3. **Clean up.** Compare keeping notifications, explicit archiving and
   removal after a durable copy is available to Ada's other devices.
   Who may remove which item, and when? Would reading, replying or
   resolving ever be enough? Interrupt the archive and retry. Include
   unrelated notifications from another app and an unfamiliar message.
   Verify that neither is touched and that the original shared revision,
   discussion and decision remain available after cleanup.

Record what each device and Pod retains at every step, how much the
inbox grows and which failures require a person to act. Choose a
retention policy only after the second device can recover the review
without losing or replaying a contribution.

## Can a conversation explain a revision?

Compare a note on a passage with [keeping an exchange from a working
experiment](../cobalt-conversation-notebook.md#what-should-survive).
Can the reader recover which version each person or assistant saw?
In the [bird count trial](../../.spiral/evidence/EVD-20261213-8K23W-68.md)
a question about 13 led to the correction to 12. Releasing both steps
left a readable message. Repeat with an edited calculation and an
assistant’s answer. Can the reader tell when the source is missing?

The maintainer [accepted the private trial](../../.spiral/evidence/ACC-20261213-8K23W-72.md).
[Try it on the bird count](../../README.md#why-did-the-count-change).
A writer can follow a question back to its original passage and forward
to the revision that resolved it. Notes stay local when exchanging copies.

**How much of a discussion fits on screen?** Try a more compact sidebar
and phone view. Can readers see several notes and replies together
without losing the passage, resolution status or easy access to actions?
Try moving repeated dates and revision details behind a disclosure
while keeping controls easy to tap and reach by keyboard.

**Who wrote each note and reply?** Try a short author name on the same
line as the message heading, with the full identity and WebID available
on demand. Can readers distinguish two people with the same name,
recognise their own replies and tell the reviewer from the author of the
revision? Check what remains clear offline when profiles are unavailable.

In the [Documents and Margin Notes investigation](../notebook-annotations.md),
rich text travelled between editors in a local test.
The complete annotations refer to different kinds of targets. Can
Notebook reuse the editor and preserve a question at the original step
while showing the later change that answered it?

Try this first as a private note to a future self, then with a reviewer
and finally in a live session. Compare with the
[assistant discussion](history.md#2-recover-the-thought-that-changed-my-mind).
Can the same tools serve a writer, a colleague and an assistant while
keeping clear who said what and who could read it?

1. In the [budget](calculations.md#1-keep-that-calculation-working), ask whether all
   120 visitors pay. Start in chat. Later attach that remark to the
   original calculation. Can the same message become a comment on a
   passage, a review of a change or a proposal by acquiring a link?
2. The author accounts for 20 free admissions and links their reply
   to the revision where €250 became €150. Starting at either result,
   can a reader find the original question, the reasoning and the
   change? Can History show the discussions relevant at that step?
3. Let the author mark the issue resolved while the reviewer still
   disagrees. Could the reviewer keep the annotation on their own Pod,
   choose whom to share it with and annotate a public notebook without
   joining its workspace? Who decides what appears in the author's view?
4. Let the reviewer open the disputed revision, try a different rule
   in a copy and attach that revision to their reply. Can the author
   compare results, take just the rule and trace it back to the question?
5. Split the paragraph, join it again, then compact a copy. Ask which
   successor the comment concerns. What must survive to show the original
   passage? If access or history is lost, can the reader tell what can
   no longer be checked? Try undoing the edit without undoing a reply.

Test whether a workspace can bring people, documents, edit history and
conversations together while letting each have its own lifetime. When
a session ends, which remarks can become lasting evidence, who decides,
and what stays private when the notebook is shared?

## When is a revision ready for editorial approval?

[Maintainer proposal, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-80.md).
Try an optional editorial process for a shared edition. Authors can
continue working independently. Before a revision can enter the edition,
require both of the following.

- **Every change has explicit approval** from the required number of
  distinct reviewers, one or more. Record who approved which change
  in which version. Can an editor approve a group of changes and still
  see exactly what that decision covers?
- **Every review comment is resolved.** Show the decision, who made it
  and the revision that addressed it. Should the commenter or an editor
  also have to approve each resolution? What if the author considers a
  question answered and the reviewer disagrees?

Have Ben correct a count and a caption. Ada approves both. Cara approves
the count but questions the caption. Under a two-reviewer rule the
editor should be able to see both obstacles to publication. Resolve
the question without approving the caption, then approve it. Change
the count again or reopen the question. Which decisions still stand?
Repeat after merging a track that changed the calculation behind the
count. Can a reader reconstruct why the previous edition qualified?

Decide who may approve, whether authors may approve their own work and
whether to enforce the rule at merge, publication or both. Which shared
review layers are in scope? Keep personal annotations private. If a
required layer is unavailable offline, distinguish an incomplete check
from a review with no open comments. Test whether deletion, filtering
or compaction could conceal an unresolved issue or erase approval evidence.

## Why did the same lesson get a different review?

[Research question, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-105.md).
Curriculum writers develop both teaching material and the methods they
use to review it. Can a colleague start with a published lesson and
recover which guideline applied, how the tool interpreted it and why
the team chose that wording? Can another team borrow the method?

Start with an existing [SLO curriculum goal](tables.md#can-a-notebook-query-a-service-i-approve)
to test how a change at the source affects a review.

Try a fictional lesson about shadows. In the morning pupils predict
where a shadow will fall at noon. At noon they mark its position.
A guideline asks pupils to predict before observing. A checker flags
the noon activity because it contains no prediction.

1. **Grow a tool from a note.** Start with the two activities in prose
   and a reviewer's question in the margin. Let the writer arrange the
   activities in a grid and turn the guideline into a check. Can they
   move between prose and grid without retyping or losing the question?
   Record where they need help or a change to Notebook.
2. **Dispute the warning.** Let one expert add a second prediction,
   another clarify that a prediction can cover several observations,
   and a third adapt the checker to look at earlier activities. Vary
   one thing at a time. Try a lesson where the only prediction comes
   *after* the observation. Which changes hide a real omission? Keep
   the alternatives and the reasons for the team's decision.
3. **Revisit an edition.** Hand the chosen lesson to a colleague as
   a printable page and as structured data for a mock catalogue. Later,
   change the guideline and checker. Can the colleague trace either
   edition to the exact lesson, guidance and tool used at review,
   reproduce the old result and explain why today's result differs?
   Check what they can learn without access to private drafts.
4. **Lend the method.** Ask another team to adapt the check for a
   weather diary and offer an improvement back. Can the first team
   try it on earlier lessons without adopting the second team's rules
   or sharing either team's private notes?

Compare with exchanging a document, a spreadsheet and review comments
by email. Count repeated entry, missed warnings and requests for help.
Ask a newcomer to explain one decision without the original authors.
Which links between the three histories helped? Would a short decision
note and a saved example have served just as well?

## Does this history help or hinder collaborative editing?

[Maintainer question, 13 December 2026](../../.spiral/sources/SRC-20261213-8K23W-39.md).
A shared starting point, visible forks and comparison could help two
writers explain their choices and recover work. The current local
history numbers steps independently on each device. Two offline edits
can both become step 7. The [merge study](versions.md#should-two-tracks-meet-again)
uses stable identities across copies and can combine independent word
edits during review. What changes if both writers can type on the same
track at once? Compare this with handing over control in a live session.
How can the participants tell whether a fork was an intentional
alternative or the result of losing their connection?

Try the same note with two people. Test live edits, then disconnect one
writer and let both continue. Change separate cells, different words in
one paragraph and finally the same count. Reconnect in either order and
repeat a delivery. Can both writers account for each edit and reach the
same result without losing either contribution? Which cases deserve
an explicit choice? Try intentionally keeping two versions too.

Compact one copy before the other returns. What identity, authorship
and ancestry need to survive to recognise shared work? Which private
branches, deleted passages and discussion must stay on the device?

**Undo only my own changes.** Start with the maintainer's hypothesis
that each writer's Undo and Redo follow their own edits. Keep browsing
older versions private. Test the reversal as a new shared change so
both people see the result.

- I add “at dawn” and you correct “east” to “west” in the same paragraph.
  My Undo should remove “at dawn” and keep “west”. Try Redo after another
  correction. Restoring the previous paragraph would lose your work.
- I change 13 to 4 and you correct 4 to 5. Can the editor explain that
  my edit has already been replaced, preserve 5 and show what happened?
  Try a dependent sentence and a paragraph split too.
- I edit on a phone and laptop. Does “my last change” mean the last on
  this device or the last by me anywhere? Try an assistant edit I accept.

Two precedents to test. [Yjs UndoManager](https://docs.yjs.dev/api/undo-manager)
can select transactions by origin. An origin can identify an editor
binding, so deciding which edits belong to a person across devices is
still our question. [ProseMirror's transformation guide](https://prosemirror.net/docs/guide/#transform)
describes inverting individual steps and mapping them across other
edits. Try those ideas against the notebook's whole-part history,
including code, cells and formatting. No library choice is implied.

Compare exchanging the existing steps with keeping a separate record
of concurrent edits beneath the writer's history. Judge both by recovery,
agreement after reconnection, privacy and whether the writers can
explain the outcome. Leave the synchronisation method open.
