# Cobalt Notebook research status

24 December 2026 · [Accepted snapshot d62f1bf][snapshot] · [Accepted cycle 652][c652] · [Research roadmap][map] · [Earlier work][trail] · [Try the examples][examples]

**Can a reader become the author of a tool?** In [The €540 weekend][weekend], two versions of Saturday’s takings both show €240. In one, 60 people pay €4. In the other, 12 get in free and 48 pay €5. Cobalt can show why the total stayed the same. Can a spreadsheet user learn from this report and build a quotation unaided? [That test is still open.][familiar]

Questions link to designs. Numbers link to all 44 Spiral cycle records. Answers apply to the trials described. *Editor* means the [Solid Workbench trial][host], *study* a separate prototype, and *demo* a particular notebook.

[c652]: ../.spiral/cycles/CYC-20261224-8K23W-652.md
[c551]: ../.spiral/cycles/CYC-20261223-8K23W-551.md
[c543]: ../.spiral/cycles/CYC-20261223-8K23W-543.md
[c525]: ../.spiral/cycles/CYC-20261223-8K23W-525.md

## Writing and calculating on the same page

| Research question | What did we learn? | Prototype | Cycles |
| --- | --- | --- | --- |
| [Can a sentence do a calculation?][prose] | **Yes.** Change a named rate in a sentence. Totals update even when the code is hidden. | Editor | [190][c190], [239][c239], [246][c246] |
| [Does AI help a writer spot a wrong assumption?][ai] | **Open.** The assistant used “pair = 2” correctly but treated a deficit as spending money. The study still needs an unaided comparison. | Manual AI study | [1][c1], [10][c10] |
| [Can prose, code and a grid behave like one document?][navigation] | **Partial.** The cursor and Undo cross boundaries. You can [move a live result][inline] with its sentence. A Markdown block still stops a text selection. | Study → editor | [N7ZGG-1][cn], [131][c131], [289][c289] |
| [Can a table in a document also supply data for calculations?][table] | **Yes.** JavaScript reads rows by index or name. Several views share edits. Hiding a view preserves the data. | Editor | [329][c329] |
| [Can the working document double as a printed quotation?][print] | **Partial.** The [workshop quotation][quotation] printed on A4 and Letter in Chromium. A two-page PDF kept the formatted header, footer and page numbers. Other browsers and physical printers need checking. | Editor + demo | [306][c306], [400][c400], [422][c422] |
| [Can I update the design without rewriting the letter?][template] | **Yes.** The client letter kept its chosen template revision until the writer chose to update it. The new design left the wording and fee intact. Undo restored the previous design offline. | Editor + demo | [422][c422] |
| [Can a notebook supply a working style guide?](../demos/README.md#the-ds-and-the-ticket-report) | **Yes, in the local trial.** Two editable local notebooks share a style through a revision link. Valid CSS edits preview in both panes. [Native Buttons](../demos/README.md#author-the-buttons-article-in-cobalt) keeps its layout in both modes. Enter opens the Inspector for HTML, CSS and sample data. Ctrl+Space opens contextual tools. Follow class, variable and command links, inspect a folded dependency trail or generate sample JSON from template fields. Command previews stay inert. Name the HTML in the Inspector to offer a copy. Preferences control syntax colours and wrapping. Independent author discovery remains untested. [The weekend still loses its tickets in Edit](notebook-views.md#keep-the-page-when-editing). | Editor and study | [551][c551] |
| [Can a design travel without its guide?](../demos/README.md#edit-the-ds-and-make-a-proposal) | **Yes, in the local trial.** Style Guide supplies the continuous layout and component tools. The DS and Muze use them. Muze can offer branded paper layouts to a proposal or invoice while leaving the guide tools behind. Naming selects reusable HTML. Downloading CSS still includes all shared rules. | Workbench | [652][c652] |
| [Who decides how to edit a component?](roadmap/systems.md#editors-supplied-by-system-notebooks) | Auke tried linked Component and Types tables in Values. A type can select a built-in editor. An unknown editor triggers a warning. A separate notebook supplying new editors remains an open question. | Workbench | [652][c652] |
| Can a long notebook open quickly and still be editable? | **Local Chrome trial.** Great Library 02 painted prose in 0.95 s and switched to Edit in 0.50 s. Offline edits survived reload. Physical phone performance remains open. | Editor | [543][c543] |
| [Does a report work as soon as I open it?][startup] | **Yes for local calculations.** In Chrome the weekend opened at €540. Stop survived an offline reload. Mixed notebooks still wait for review. | Editor + demos | [452][c452] |

## Understanding a result

| Research question | What did we learn? | Prototype | Cycles |
| --- | --- | --- | --- |
| [Can a notebook open directly for reading?](roadmap/workbench.md#open-a-notebook-as-a-reader) | **Yes from a file.** The slanted corner leads to Edit and back to Read. The hosted Workbench trial still needs a WebID. | Editor + demos | [509][c509], [514][c514] |
| [Can someone take the editor home with the document?](roadmap/distribution.md#can-the-notebook-open-as-a-web-page) | **Yes for two self-contained examples.** In [offline Chrome](../demos/README.md#try-a-standalone-html-file) a changed rate, revised design and calculations survived download and reopening. Kept revisions travel by choice. Auke accepted 2.6 MB per file. Can the reader take their copy into Workbench? | HTML trial | [514][c514] |
| [Can I open the reasoning behind an estimate?](../demos/README.md#add-an-explanation) | **Yes in two examples.** Click the figure in Read. In Edit, its toolbar creates a section or links an existing heading. Removing a link keeps the writing. Auke could follow and change the connection. Automated checks covered repair, Undo and offline export. Can a new author discover these commands unaided? | Editor + demo | [492][c492] [519][c519] |
| [Can a writer make a quotation interactive?](../demos/README.md#give-the-quotation-a-button) | **Yes for the quotation.** Auke tested starting from the existing notebook and found adding a button clunky. Automated phone trials used a field, a local button and a linked form to update the existing fee. Can a new writer discover the [controls](roadmap/editing.md#forms-in-the-floating-toolbar) unaided? | Editor + demo | [525][c525] |
| [Can I ask a follow-up question without editing the report?][console] | **Yes, locally.** In the automated Harbour voices trial, changing rate to hours in the console left the report and Undo history intact. The maintainer used Recall. Can a new reader predict what survives reload? | Editor + demo | [474][c474] |
| [Can a notebook describe itself?][reflect] | **Partial.** In automated trials [Harbour voices][harbour] updated its indented contents, traced a rate to two passages and listed its functions. The reports read a draft snapshot. | Editor + demo | [452][c452] |
| [Can a template function tell where it runs?][placement] | **Yes for labels.** In the [field guide][guide] the same data appears as Table 1 and Table 2. A pinned footer uses the guide’s customer, section and page. The two-page Chrome PDF matched. The editor still controls caption position. | Editor + demo | [465][c465] |
| [Can I see what a result uses and what uses it?][uses] | **Yes.** Inspector separates references in code from observed reads. Used by also finds tables and running cells with calculations stopped. It can miss names built at runtime. | Editor, redesigned | [284][c284], [THNM9-9][c9], [THNM9-14][c14], [465][c465] |
| [Is a correct total enough to check a report?][review] | **No.** Different assumptions give the same €540. A blank guest count can also produce a plausible €600. The demo explicitly checks for missing counts and withholds the total. | Demo | [385][c385], [391][c391] |
| [Can I follow this €240 to its source cells?][columns] | **Yes.** Follow 48 × €5 back to 60 visits − 12 guests. Editing the shared column rule changes every row. | Editor + demo | [404][c404] |
| [Can another report explain its figures the same way?][explain] | **Partial.** A [rehearsal plan][rehearsal] supplies its own explanation. Rows must stay in order. A custom explanation can misstate which code ran for one cell. | Editor + two demos | [THNM9-4][c4] |
| [Can I reuse another notebook’s function and review changes?][functions] | **Yes.** One function can use either notebook’s rate. [Reviewing code][approval], granting access to local values and accepting edits are separate choices today. Pinned template labels now run without extra prompts. The [decision on explicit calls][explicit] still awaits general imports and aliases. | Editor | [221][c221], [295][c295], [465][c465] |

## Remembering and sharing work

| Research question | What did we learn? | Prototype | Cycles |
| --- | --- | --- | --- |
| [Can I keep a turning point after the fact?][history] | **Yes.** Keep an earlier edit, branch from it and [compare][compare] both endings while writing. | Study → editor | [18][c18], [29][c29], [97][c97], [160][c160] |
| [Will another reader understand why I changed my mind?][why] | **Open.** [Notes][notes] link questions to corrections. [The missing branch][missing] reconstructs a decision in four revisions. An independent reader still needs to explain why it changed. | Study + demo | [64][c64], [414][c414] |
| [Can the same passage stay live in one place and fixed in another?][passages] | **Partial.** [Edit records][range] distinguish which “5” survived deleting one from “5 5”. Following arbitrary prose across divergent copies remains open. | Study | [10][c10], [44][c44] |
| [Can two writers exchange one correction and keep different drafts?][share] | **Partial.** Two simulated writers can accept one correction or [merge histories][merge]. Offering a paragraph sends its whole section. The inbox runs in one browser. | Study | [44][c44], [73][c73] |
| [Can one file preserve two different endings?][file] | **Yes.** Both branches reopened from a local Solid server. Explicit [Save][sync] sends the draft and kept revisions in one Turtle file. [Undo steps stay local][local]. | Editor | [108][c108], [131][c131], [160][c160] |
| [Can I borrow a revision without inheriting the entire history?][borrow] | **Yes.** Borrow starts fresh and records known origins. Matching identifiers alone [cannot prove ancestry][proof]. | Study → editor | [115][c115], [160][c160] |
| [Can I try a lower rate privately and preserve the offer?][trial] | **Yes.** Borrow keeps a separate copy. In the automated reader trial, trying €80 changed the fee to €960. Reload restored €1,140. Edit carried the final choice into one local Undo step. | Editor + demo | [422][c422], [509][c509] |
| [Does keeping a revision send later edits too?](roadmap/history.md#what-does-keeping-a-revision-send) | **No in the simulation.** An offline author kept €80 and continued at €85. On reconnect the second reader got €80. The author kept €85 locally. An authenticated Pod still needs testing. | Simulated Pod | [509][c509] |
| [Can everyday reading keep shared guidance useful?][centre] | **Open.** The Knowledge Centre suggests reviews per reader. The effect on article quality is untested. | Study | [123][c123] |

## Extending and publishing a notebook

| Research question | What did we learn? | Prototype | Cycles |
| --- | --- | --- | --- |
| [Can someone add behaviour the editor’s authors never anticipated?][composition] | **Partial.** Authors can write new explanations in JavaScript. An [independently built editable view][newview] remains untested. | Limited demo | [THNM9-4][c4] |
| [Can an assistant safely use the editor’s own actions?][actions] | **No, as tested.** A direct call reproduced a typed edit. Stale calls overwrote newer text or edited the wrong notebook. Only the [test caller][stale] blocked stale requests. | Action trial only | [414][c414] |
| [Can I choose exactly which history a recipient gets?][publish] | **Open.** [Private branches and a preview][decisions] are planned. Earlier recipients may still hold omitted history. | Design only | [414][c414] discusses it |
| [Can I publish a working form while keeping my notebook private?][form] | **Open.** The proposed test asks whether a visitor can deduce a private cost from the public result. | Design only | — |

## What changed or disappeared?

- **Changed** — Style Guide now supplies the component block through reviewed sources checked at build time. Its CSS works without The DS. The Inspector can name a CSS file independently of the HTML example. [652][c652]

- **Changed** — The [field study][history] compacted history into disconnected snapshots. The [editor][local] keeps forks, branch tips and recent edits connected. [18][c18] · [160][c160]
- **Changed** — The first Workbench calculations used `read("rate")`. [The notebook object][object] added `$.rate` and `$.Rates.rate`, so a writer can say whose rate a function uses. The [later naming decision][aliases] reserves `$Rates.rate` for the linked notebook. [190][c190] · [221][c221]
- **Changed** — [Inspector][inspect] grew from a two-pane view into an editable graph of the paths a reader opens. [History can stay alongside it][panels]. [267][c267] · [THNM9-9][c9] · [THNM9-14][c14]
- **Dropped** — [Filtering invalid sales][invalid] hid the row that needed fixing. The report keeps the row visible and withholds the total. [404][c404]
- **Dropped** — Moving the decorative calculation marker into the margin failed to fix alignment, so it was removed. The insertion and keyboard controls remain. [400][c400]
- **Changed** — Edits in [Document settings][settings] take effect immediately. Undo and Redo work as they do in the body. The template’s header and footer use the same formatting toolbar as prose. [422][c422]
- **Dropped** — The separate document access prompt disappeared. Local calculations can read the open draft when they run. The reports cannot save changes. [452][c452]
- **Changed** — Running text can call a function using the section at either edge of a page. Updating the design can change the function while preserving the guide’s own inputs. [465][c465]
- **Changed** — A private comparison dialog became an Inspector console. Hide preserves the session. Clear and reload discard it. Use Borrow to keep a separate draft. [474][c474]
- **Changed** — The [three standalone designs](harbour/index.html) led to a native trial with an ordinary editable explanation section. A style and the nearest heading could point to the wrong text. Explicit links now follow the heading’s identity. Older templates still open. [492][c492] [519][c519]
- **Changed** — The downloaded editor runs without a server or account. Reload starts from the saved file. Only a download carries changes out of the tab. The Workbench link opens separately. [514][c514]
- **Changed** — Reader inputs stay visible in Edit. An unfinished number survives a focus change and keeps its red border. Calculations use the last valid number. Ordinary edits no longer trigger draft uploads. Keep requests sync of the revision and Save sends the working draft. [509][c509]

**[Open reader test][next]** — Give a reader the [workshop quotation][quotation] without instructions. Can they try a lower rate, recover the original offer and say exactly what the other person can see? Repeat with a curriculum review, where the disagreement is about words.

[snapshot]: https://github.com/muze-labs/cobalt-notebook/tree/d62f1bf
[map]: research-roadmap.md
[reflect]: roadmap/calculations.md#could-a-notebook-read-itself
[harbour]: ../demos/README.md#harbour-voices
[startup]: roadmap/calculations.md#should-local-calculations-run-when-a-notebook-opens
[explicit]: roadmap/calculations.md#what-does-an-explicit-linked-call-authorize
[trail]: roadmap/trail.md#research-trail
[examples]: ../demos/README.md#run-locally
[weekend]: ../demos/README.md
[familiar]: cobalt-familiar-conventions.md#three-trials-that-could-change-the-design
[host]: ../README.md#try-a-cobalt-notebook-in-solid-workbench
[prose]: ../.spiral/designs/DES-20261216-8K23W-192.md
[ai]: ../.spiral/designs/DES-20261212-8K23W-4.md
[navigation]: ../.spiral/designs/DES-20261212-N7ZGG-3.md
[table]: cobalt-familiar-conventions.md#a-spreadsheet-between-paragraphs
[print]: roadmap/layout.md#typesetting-a-live-notebook
[uses]: ../.spiral/designs/DES-20261217-8K23W-285.md
[review]: independent-design-review.md#two-saturdays-and-a-missing-number
[columns]: ../.spiral/designs/DES-20261220-THNM9-2.md
[explain]: roadmap/tables.md#inspect-a-calculated-cell
[functions]: ../.spiral/designs/DES-20261216-8K23W-225.md
[history]: ../.spiral/designs/DES-20261213-8K23W-20.md
[compare]: ../.spiral/designs/DES-20261213-8K23W-31.md
[why]: roadmap/history.md#2-recover-the-thought-that-changed-my-mind
[notes]: notebook-annotations.md
[missing]: ../demos/README.md#the-missing-branch
[passages]: cobalt-passages.md
[range]: ../.spiral/designs/DES-20261212-8K23W-12.md
[share]: ../.spiral/designs/DES-20261213-8K23W-75.md
[merge]: ../.spiral/designs/DES-20261213-8K23W-46.md
[file]: ../.spiral/designs/DES-20261215-8K23W-110.md
[local]: ../.spiral/designs/DES-20261216-8K23W-162.md
[borrow]: ../.spiral/designs/DES-20261215-8K23W-117.md
[proof]: ../.spiral/evidence/EVD-20261216-8K23W-164.md#checking-a-candidate-ancestor
[centre]: ../.spiral/designs/DES-20261215-8K23W-125.md
[composition]: cobalt-compositions.md
[newview]: roadmap/systems.md#editing-an-unforeseen-view
[actions]: roadmap/development.md#how-can-a-caller-tell-whether-an-edit-still-applies
[stale]: ../.spiral/evidence/EVD-20261221-8K23W-417.md#two-stale-calls
[publish]: roadmap/publishing.md#which-history-travels-with-a-published-notebook
[decisions]: ../.spiral/sources/SRC-20261221-8K23W-413.md#history-and-privacy
[form]: roadmap/publishing.md#5-publish-a-form-from-a-private-document
[inspect]: ../.spiral/designs/DES-20261217-8K23W-248.md
[panels]: ../.spiral/designs/DES-20261217-8K23W-269.md
[invalid]: ../.spiral/designs/DES-20261220-THNM9-2.md#preserve-a-sale-when-it-needs-attention
[next]: independent-design-review.md#three-demos-in-order
[rehearsal]: ../demos/README.md#the-rehearsal-plan
[approval]: ../.spiral/designs/DES-20261217-8K23W-297.md
[sync]: ../README.md#when-does-my-work-sync
[inline]: ../.spiral/designs/DES-20261217-8K23W-291.md
[aliases]: roadmap/links.md#names-for-linked-notebooks
[object]: ../.spiral/designs/DES-20261216-8K23W-217.md
[quotation]: ../demos/README.md#workshop-quotation
[template]: roadmap/distribution.md#every-new-notebook-starts-from-a-template
[trial]: ../.spiral/evidence/EVD-20261221-8K23W-425.md#what-the-tests-showed
[settings]: roadmap/layout.md#change-document-settings-directly-and-undo-them
[c1]: ../.spiral/cycles/CYC-20261212-8K23W-1.md
[c10]: ../.spiral/cycles/CYC-20261212-8K23W-10.md
[cn]: ../.spiral/cycles/CYC-20261212-N7ZGG-1.md
[c18]: ../.spiral/cycles/CYC-20261213-8K23W-18.md
[c29]: ../.spiral/cycles/CYC-20261213-8K23W-29.md
[c44]: ../.spiral/cycles/CYC-20261213-8K23W-44.md
[c64]: ../.spiral/cycles/CYC-20261213-8K23W-64.md
[c73]: ../.spiral/cycles/CYC-20261213-8K23W-73.md
[c97]: ../.spiral/cycles/CYC-20261214-8K23W-97.md
[c108]: ../.spiral/cycles/CYC-20261215-8K23W-108.md
[c115]: ../.spiral/cycles/CYC-20261215-8K23W-115.md
[c123]: ../.spiral/cycles/CYC-20261215-8K23W-123.md
[c131]: ../.spiral/cycles/CYC-20261215-8K23W-131.md
[c160]: ../.spiral/cycles/CYC-20261216-8K23W-160.md
[c190]: ../.spiral/cycles/CYC-20261216-8K23W-190.md
[c221]: ../.spiral/cycles/CYC-20261216-8K23W-221.md
[c239]: ../.spiral/cycles/CYC-20261217-8K23W-239.md
[c246]: ../.spiral/cycles/CYC-20261217-8K23W-246.md
[c267]: ../.spiral/cycles/CYC-20261217-8K23W-267.md
[c284]: ../.spiral/cycles/CYC-20261217-8K23W-284.md
[c289]: ../.spiral/cycles/CYC-20261217-8K23W-289.md
[c295]: ../.spiral/cycles/CYC-20261217-8K23W-295.md
[c306]: ../.spiral/cycles/CYC-20261218-8K23W-306.md
[c329]: ../.spiral/cycles/CYC-20261219-8K23W-329.md
[c385]: ../.spiral/cycles/CYC-20261219-8K23W-385.md
[c391]: ../.spiral/cycles/CYC-20261219-8K23W-391.md
[c400]: ../.spiral/cycles/CYC-20261219-8K23W-400.md
[c404]: ../.spiral/cycles/CYC-20261219-8K23W-404.md
[c14]: ../.spiral/cycles/CYC-20261220-THNM9-14.md
[c4]: ../.spiral/cycles/CYC-20261220-THNM9-4.md
[c9]: ../.spiral/cycles/CYC-20261220-THNM9-9.md
[c414]: ../.spiral/cycles/CYC-20261221-8K23W-414.md
[c422]: ../.spiral/cycles/CYC-20261221-8K23W-422.md
[c452]: ../.spiral/cycles/CYC-20261221-8K23W-452.md
[c465]: ../.spiral/cycles/CYC-20261221-8K23W-465.md
[placement]: cobalt-placement-context.md#where-am-i-in-this-document
[guide]: ../demos/README.md#harbour-voices-field-guide
[console]: roadmap/console.md#try-this-in-a-contextual-console
[c474]: ../.spiral/cycles/CYC-20261221-8K23W-474.md
[c492]: ../.spiral/cycles/CYC-20261222-8K23W-492.md
[c509]: ../.spiral/cycles/CYC-20261222-8K23W-509.md
[c514]: ../.spiral/cycles/CYC-20261222-8K23W-514.md
[c519]: ../.spiral/cycles/CYC-20261222-8K23W-519.md
