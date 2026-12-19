# Cobalt Notebook architecture and tech-debt review

Dec 19, 2026 · @Auke

## Summary

The ideas hold together, and the pure modules (edit history, calculation engine, RDF codecs) are in good shape. The app layer has outgrown how it is put together. Three structural choices cause most of the debt, and each one blocks several roadmap items.

1. **Notebook runs as an overlay on another app’s private source.** `src/` imports nine files that are not in this repository, including `component.mjs`, `interactions.mjs` and `collections.mjs` from Workbench’s `apps/notebook/src`. `scripts/workbench/prepare.mjs` copies `src/` over Workbench at the pinned commit `62cf90c`, and three scripts then patch the host’s JavaScript, HTML and Rollup config by string search. Workbench `main` has not moved since 4 December, so this works today. The first host change will break it.
2. **Everything lives in one flat app object.** SimplyFlow merges all components into one namespace. `index.mjs` declares about 150 data keys up front. The code uses 98 distinct `runtime` fields and 126 actions, all shared by writing, History, Inspector, tables and calculations. This is what makes “load History and Inspector on demand” and “Inspector in a separate window” hard.
3. **Inline values are stored in the editor as HTML tag strings.** A named number or result is an annotation whose `tag` is a `<span>` carrying SimplyFlow binding attributes, such as `data-simply-field="solidCobaltInline.r<id>"`, plus a zero-width marker character. Regular expressions parse them back, with fallbacks for older tag shapes. `cobalt-rich-text-note` has no concept of an inline object, so Notebook builds one on top of tag strings.

Smaller but real: block-specific checks spread through generic code (72 checks for `table` or `calculation` alone), two RDF libraries in one save path, a `urn:muze:cobalt:trial:` vocabulary in saved files, two ways of storing prose, and a JavaScript graph of 372,512 bytes gzip against the 200,000-byte advisory target. The core document and sync code can only be tested inside the assembled Workbench tree.

**Top recommendations**, in order:

1. Turn the Workbench overlay into package dependencies: extract what Notebook borrows from `apps/notebook` into a published package, or move Cobalt Notebook into Workbench as the Notebook app.
2. Add inline objects (atoms) to `cobalt-rich-text-note`, keep identity and attributes as data, and render bindings in the view only.
3. Split the app into separately mounted views (writing surface, History, Inspector) that talk through a small document store, not shared `runtime` fields.
4. Complete the block-type interface so a block brings its own codec, editor, references, comparison and clipboard handling.
5. Freeze the `experiments/` studies as reference material, and stop new `src/` code from being shaped by what the experiments import.

## Scope

This review covers `muze-labs/cobalt-notebook` at commit `6691ac2` (19 December 2026, 115 commits since 12 December). It also covers the libraries it depends on, as installed from npm, and Solid Workbench at the pinned commit `62cf90c`. I read the source and the roadmap, ran `npm test` (194 tests, all passing) and measured the code. I did not build or run the assembled Workbench trial, so this review does not check behaviour in the browser.

| Area | Lines | Notes |
| --- | --- | --- |
| `src/` (the Notebook app) | 18,813 | Calculation 7,106 · notebook 5,144 · tables 2,339 · history 1,434 · pages 1,202 · blocks 638 |
| `experiments/` | 11,802 | Field note 7,355 · calculation 1,745 · borrow 1,425 · centre 1,211 |
| `test/` | 15,734 | 3,968 unit · 9,918 browser · 1,848 Workbench-only |
| `README.md` / roadmap | 1,371 / 2,437 | 77 KB and 141 KB |

This matches the roadmap item [Architecture review after the working demo](https://github.com/muze-labs/cobalt-notebook/blob/main/design/research-roadmap.md#architecture-review-after-the-working-demo). That item asks for the review once several demo notebooks exist and uses them as test cases. No demo notebooks exist yet, so the findings below are based on the code. They should be checked again against the demos when those are built.

## Architecture as it stands

Notebook is one SimplyFlow app made up of eleven feature objects (`features.mjs`), all sharing one state. It is assembled on top of a copy of Workbench’s own Notebook app, and saves each notebook as a single Turtle file plus several stores on the device.

*Diagram: Notebook is one shared app object, overlaid on the Workbench Notebook app (cobalt-notebook at 6691ac2 · app, borrowed host code, libraries and storage)*

The orange parts are where the debt is concentrated: the borrowed host code and the shared state.

- **Document in memory:** an array of blocks `{id, kind, value}` (`runtime.items`). Prose values are Cobalt fragments. Tables and calculations keep a `definition` id so several views can share one source.
- **Saving:** `Books` (a `DocumentSession`) writes revisions with `oldm-core`, then `blocks.mjs` adds the blocks with `StateGraph`. Each revision gets fresh node ids. Unknown block types are copied through unchanged.
- **History:** a branching tree of steps kept on the device (`history/edits.mjs`). A text edit stores one block, and a structural edit stores the new order and contents. Kept revisions go into the Pod file.
- **Calculations:** `planFor(items)` builds a plan. A worker runs each rule in a fresh QuickJS context, and SimplyFlow signals handle recalculation. Results are painted into `data.solidCobaltInline`.

**What is already good:** the pure modules (edits, tracks, combine, engine, codecs) are small, have no DOM dependency and are well tested. Validation is strict on every read. The code consistently preserves unknown RDF data and explains its edge cases in comments. These parts are ready to become libraries.

## Tech debt, ranked by impact

The first four items make every later change more expensive. The rest are local, and each can be fixed in one cycle.

| # | Debt | Evidence | What it costs |
| --- | --- | --- | --- |
| 1 | Integration by source overlay | 9 imports resolve only inside Workbench’s `apps/notebook/src`. `rich-interactions.mjs`, `collection-template.mjs` and `split-modules.mjs` cut host code at string markers. `package.json` does not list `solid-app-data`, `solid-app-ui`, `solid-design`, `solid-workspace` or `marked`. | Any Workbench change can break the build without warning. Notebook cannot be installed, versioned or tested on its own. It inherits code it then has to strip out. |
| 2 | One shared state bag | \~150 data keys in `index.mjs`, 98 `runtime` fields, 126 actions. Guard flags (`busy`, `mounting`, `inserting`, `composing`, `structuring`) plus `state.items !== current` checks after each `await`. | No module owns its state. Every feature can break every other. Splitting out a lazy-loaded view or a second window is a rewrite. |
| 3 | Inline values as tag strings | `values.mjs` builds and regex-parses `<span data-solid-cobalt-value=…>` and `<span data-solid-cobalt-result=… data-simply-field=…>`. `validateProse` swaps them for `<u>` so the host validator accepts them. 25 places handle `\u200B` or result spans. | View-binding syntax ends up in the clipboard and in history snapshots. Caret, selection and cut need special cases around each figure. Every attribute change needs a fallback for the old shape. |
| 4 | Block types not encapsulated | `blocks.mjs`, `writing.mjs` and `catalogue.mjs` branch on `kind`. Hidden definitions are stored on the title block (`items[0].retained`). | A new block type needs edits in about ten files. This works against the roadmap’s “unforeseen view” goal. |
| 5 | Two RDF libraries, three round trips per save | `document.mjs` uses `oldm-core`, while everything else uses Workbench’s `StateGraph`. `append()` writes Turtle, then `blockFormat.write` parses it again to add blocks. | Slower saves, two sets of RDF semantics and a larger bundle. |
| 6 | Provisional vocabulary in saved files | `urn:muze:cobalt:trial:` and `urn:muze:cobalt:device:`. Prose is stored as a `cobalt:Fragment` list, or as `cn:annotation` nodes with `\uFFFC` when it contains values. | Other Workbench apps see two shapes of prose. Every file saved now will need migrating later. |
| 7 | Bundle size | 372,512 bytes gzip against the 200,000 target (EVD-332), up from 241,399 on 16 December. | PWA install and phone start-up. The trend is upward. |
| 8 | Core only testable in the host | `books.mjs`, `document.mjs` and `sync.mjs` are tested by `test/workbench/cobalt.test.mjs` only after `prepare.mjs`. 14 of the 24 unit test files exercise `experiments/`, not `src/`. | `npm test` passes while the shipped data path is unchecked. |
| 9 | Experiments as a parallel product | 11,802 lines. Field note has its own JSON history (`uid`, `author`, alternatives, contributions) and imports `src/history/*`. | Refactoring `src/` breaks studies that are already accepted. Future collaboration work has two history models to reconcile. |
| 10 | Two navigation systems | `NotebookController` runs only across a contiguous run of rich blocks (`solidCobaltActive`). `navigation/movement.mjs` and `solidCobaltMove` handle the rest. | Selection stops at Markdown blocks, as the README notes. Vertical caret position is kept twice (`desiredX`, `desiredVerticalX`). |
| 11 | Documentation size | README 77 KB, roadmap 141 KB. `AGENTS.md` requires reading the roadmap before every cycle. | Agents pay that context cost every cycle. Accepted history, decisions and open plans are mixed together. |

`writing.mjs` (1,113 lines) and `inspector.mjs` (874) are where items 2, 3 and 10 meet. They are also among the most frequently changed files since 15 December.

## Fit against the roadmap

Most near-term roadmap items run into one of the top three debts. The overlay (#1) blocks most of the Workbench alignment and installation work. The shared state (#2) blocks splitting the UI into separate views. The tag-string values (#3) block the calculation work. The numbers below refer to the debt table above.

| Roadmap item | What it needs from the architecture | Debt in the way |
| --- | --- | --- |
| Load History and Inspector on demand | Views that mount separately and share nothing but the document | #2 |
| Open Inspector in a separate window | The same, plus one document store shared across windows (BroadcastChannel or a SharedWorker) | #2 |
| Install as a PWA, desktop builds for Windows, Linux and macOS | A self-contained build with its own service worker and asset list | #1, #7 |
| Review against WP8 and Solid Design, consistent toolbars | Shared components used as dependencies, not inherited templates cut at markers | #1 |
| Workbench follow-ups: local notebooks, Save as/Fork, Trash, collection names | Collection logic Notebook owns or calls through an API | #1 (lives in the host’s `collections.mjs`) |
| Rename a value and keep its uses working | A name stored once, with references by identity | #3: the name sits in every tag’s `title` attribute |
| Lists and records, typed values, table to spreadsheet | Values as structured objects, block types that bring their own behaviour | #3, #4 |
| A report uses another notebook’s table, query a service | Block types and value kinds behind one interface | #4 |
| Editing an unforeseen view, an independent contributor’s block | A block-type contract that someone outside can implement | #4, #2 |
| Use the same passage in two places, links to paragraphs | Inline and block identity as data | #3, #10 |
| Merge a returned copy, collaborate without one version, Solid inbox | One history model, a stable vocabulary | #9, #6 |
| Explore and prune provenance, provable provenance, licence terms | A stable vocabulary, one RDF layer | #6, #5 |
| Publish a form from a private document | A view separate from the editor, data separate from the UI | #2, #6 |
| Someone else designs the whole interface | A small, named view contract | #2: today the contract is \~150 flat data keys |

**Order of work.** The roadmap’s next cycle is an independent design review, followed by demo notebooks, followed by this architecture review. The demos are the right test fixtures, but a few of these fixes are worth doing first. #1 and #3 get more expensive with every cycle, and #6 gets more expensive with every file saved. The design review can still go first. It may change what the demo notebooks need, and none of the refactors here depend on its outcome.

## What could move to supporting libraries

Under the project’s rule to test a second use before generalising, five moves already qualify. Two are features the existing Cobalt libraries are missing. Three are pure modules that already have a second user. The rest should wait until someone else needs them.

| Code today | Move to | Second user | Ready? |
| --- | --- | --- | --- |
| Inline values and results (`calculation/values.mjs`, the `\u200B` handling, `validateProse` swapping in `<u>`) | `cobalt-rich-text-note`: inline atoms, meaning an annotation with a name, attributes and a fixed length of 1, which the caret crosses in one step and which renders through a callback | Table text cells, links to paragraphs, mentions, citations | Yes. The largest simplification available |
| Annotation `tag` strings in general | `cobalt-rich-text-note`: `{name, attrs}` as data, with `tag` built from them at render time | Every Workbench app that stores `cobalt:Fragment` | Yes, alongside the item above |
| Cross-block navigation (`navigation/movement.mjs`, `readOnlyView`, `solidCobaltMove`) | `@muze-labs/cobalt-notebook`: a read-only adapter, and atom-aware horizontal steps | Viewer, Documents and any read-only pane | Yes. `NotebookNoteAdapter` already allows `canSplit`/`canMerge` to be false |
| Branching edit history (`history/edits`, `tracks`, `compact`, `combine`, `inline-changes`, `lines`) | New package, for example `@muze-labs/cobalt-history` | `experiments/field-note` already imports it. Documents and Presenter could use it for undo | Yes. Pure, no DOM, tested |
| Calculation sandbox (`engine`, `execute`, `transfer`, `objects`, `plan`, `worker`) | New package, for example `@muze-labs/cobalt-calc` | The public form roadmap item, knowledge-centre quality checks | Mostly. `session.mjs` writes view data directly and should stay in the app |
| Notebook file format (`document.mjs`, `blocks.mjs`, the block codecs in `*/storage.mjs`, `checkpoint.mjs`) | A format package with a named, published vocabulary | Knowledge centre, Viewer, a server-side form publisher | After the vocabulary decision (#6) and one RDF layer (#5) |
| Lezer highlighting and Tab indent (`calculation/syntax.mjs` `paintCode`, `indent.mjs`) | `cobalt-code-note` | The Markdown block, which uses the same code note | Yes |
| Offline shell and hashed asset list (`shell.js`, `scripts/workbench/offline.mjs`) | Workbench, as part of the PWA rollout the roadmap already links to | Every Workbench app | Yes, if Workbench takes it on |
| Collections and categories (`library.mjs` plus the host’s `collections.mjs`) | `solid-app-ui` / `solid-app-data` | Documents, Presenter | Yes. It is shared already, just not as a package |
| Inspector, trail, linked-code review, page typesetting | Stay in Notebook | None yet | No |

Two naming problems cause confusion. The repository is `cobalt-notebook`, its `package.json` says `cobalt-notebook-study`, and the npm library `@muze-labs/cobalt-notebook` is a different project: the `NotebookController`. Renaming the app or the library would remove that ambiguity before more packages appear.

One item belongs to SimplyFlow. Its composition flattens every component into one app (`simplyflow-app/src/composition.mjs`). That is why every name carries a `solidCobalt` prefix, and why debt #2 happens so easily. Either SimplyFlow gets scoped components with their own `data` and `runtime`, or Notebook mounts its panels as separate `simply.app` instances. The second option needs no change to the library.

## Missed simplifications

The biggest missed simplification is to keep each definition in one place and treat everything on the page as a placement of it. The table cycle (CYC-329) already did this for tables, using `definition` and `tableSource`. Named numbers, results, text and boolean values still work the old way.

### 1. Definitions as data, placements as views

**Now:** `catalogue.occurrences()` rebuilds the list of definitions by scanning every block and annotation. `definitions()` throws when two copies disagree. `synchronize()` copies a new number into every other paragraph by rewriting its text and shifting formatting ranges. Definitions with no placement are kept on the title block (`items[0].retained`). The name is copied into every tag.

**Simpler:** the document holds a `definitions` map (id → name, kind, value or code), and the text holds atoms that refer to an id. Editing a figure in a sentence updates the definition, and every placement re-renders.

**Removes:** `synchronize`, `replaceNumber`, `retainMissing` and `retained`, conflict detection, most of `catalogue.mjs`, and renaming as a multi-place rewrite. Hiding a definition becomes “no placements”. Removing one means deleting the map entry. This is also the spreadsheet model the roadmap wants to test (“From a document table to a spreadsheet”).

**Trade-off:** plain text stays readable only through an export that renders each atom. The stored text already uses `\uFFFC`, so nothing that works today is lost.

### 2. Inline atoms in the rich-text library

See the library section above. Together with #1, this removes `values.mjs`, `resultStep`, the special case in `solidCobaltExtendLine`, the result path in `calculation/clipboard.mjs`, the `<u>` swap in `validateProse` and the second prose encoding in `writeProse` and `readProse`.

### 3. One document store, everything else derived

**Now:** each notebook exists four times in memory: `runtime.items`, each editor’s own fragment, the `solidCobaltBody` projection and the timeline snapshot. They are synced by hand. For example, `muzeSolidNotebookFormat` copies `getValue()` from every row back into `items` after formatting. `solidCobaltMount` waits for `whenIdle()` and checks that rows still match before mounting.

**Simpler:** a single store (a SimplyFlow signal holding the document and its definitions) that only changes through transactions. History records transactions. Editors, History, Inspector and the calculation plan subscribe to it. A transaction that starts on an outdated version fails in one central place, which replaces the scattered `state.items !== current` checks and most of the guard flags.

**Unlocks:** lazy-loaded views and a second Inspector window, both of which need only the store.

### 4. A complete block-type contract

`block-types.mjs` already defines `load`, `create`, `read` and `write`. Extend it with `references(value)` (definitions and uses), `plainText`, `compare` and `describeChange` (for History), `clipboard`, and an editor that implements `NotebookNoteAdapter`, returning `false` from `canSplit` and `canMerge` where needed. Then `NotebookController` can cover the whole document, `movement.mjs` can go, selection can cross Markdown blocks, and the `kind === …` branches move into their own types. The test: can an outside contributor add a block without editing `writing.mjs`? That is the roadmap’s “Editing an unforeseen view” test, and it can now be run.

### 5. Separate panels, not one app object

Mount History, Inspector, collections and page setup as their own SimplyFlow apps, each with its own `data`, receiving the store and a small command interface. That ends the \~150 prefixed keys and lets each panel be loaded, tested and opened in a window on its own.

### 6. One RDF layer and one write

Use `StateGraph`, which is already used in 22 places, for `document.mjs` too, and write a revision in one pass. This drops `oldm-core` and `oldm-turtle` from the runtime graph. Both are currently runtime imports, even though `package.json` lists them as dev dependencies.

## Maintainer decisions and the complexity they introduced

The roadmap asks for this explicitly: “Which of Auke’s decisions introduced complexity?” Most of the cost traced here comes from how a decision was implemented, not from the decision. Two decisions do carry an inherent cost: running untrusted code safely, and keeping the history inside the file.

| Decision (source) | Need it serves | Code it made necessary | Decision or implementation? | Simpler option to consider |
| --- | --- | --- | --- | --- |
| Develop in this repo, use Workbench to find which parts need a library (SRC-132) | Discover package boundaries through real use | `prepare.mjs` overlay and three source-patch scripts. Nine borrowed host files | **Implementation.** The overlay hides the boundaries the decision was meant to reveal | Depend only on published packages. Each missing piece becomes a package request, which is the list the decision was after |
| A notebook is one Turtle resource with its history inside (SRC-107) | Location is not identity. The file works offline, in Git and with history | `checkpoint.mjs` (145 lines) to remove a “working” revision from the file. `mergeDraft` when syncing. Compaction. Turtle for device history | **Both.** History in the file is the decision. Syncing the live draft into the same file as a revision is implementation | Keep revisions in the file, but keep the unkept draft on the device or in a sibling resource until **Keep**. This removes `withoutWorking`, `retainWorking` and most merges |
| A calculation needs no cell: values live in prose (roadmap, “Question inherited assumptions”) | Meaning arrives late. A sentence becomes part of the program | Debt #3 and section 1 of the simplifications | **Mostly implementation.** Atoms plus a definitions map give the same experience | Definitions as data, atoms as placements |
| Use Cobalt for all editable text (SRC-368) | One editing behaviour everywhere | Table text cells are Cobalt objects (`cell.toString()`, `cell.toHTML()` in calculations). Rich cells inside grid navigation | **Decision, small.** Worth it for prose, debatable for data | Cobalt for text cells and captions. Plain typed values for number and boolean cells, which is already partly done |
| Run notebook code, keep disclosure, running, applying edits and collecting responses separate (project context) | Safety. Readers decide what runs | QuickJS worker, `imports.mjs` (526), `permissions.mjs` (291), `review.mjs` (335), `decisions.mjs`, `records.mjs`. Grants for read, caller access, follow edits, allow changes | **Decision, inherent.** The number of distinct grants is a choice | Start from one grant: “run this edition of this source”. Add caller access and follow edits back when a demo needs them |
| Each block type and History/Inspector load on demand, yet are all available offline (SRC-147, SRC-255) | Small first edit, full offline use | `editorModules`, `installShell`, `unavailable` editors, the `split-modules.mjs` patch, a hashed asset list | **Mostly implementation.** Saved 18,938 bytes on first edit, but the full graph kept growing | Budget the first edit only, and let panels load on demand once they are separate apps (simplification 5) |
| History and Inspector on opposite sides, both open when they fit, floating or docked toolbar with sub-toolbars (SRC-268, SRC-261, SRC-276) | Inspect without losing your place, on phone and desktop | `editor.css` (480), `runtime.narrow`, `roomForBoth`, `historyFolded`, `inspectorFolded`, `toolsDocked`, `toolsWasDocked`, … | **Both** | The roadmap already says to prefer Workbench panes and command bars. Adopt them before adding more layout state |
| Editable CSS, paper sizes and editing directly on the sheet | A printable quotation | `pages/` (1,202 lines), pagination measuring, print rules | **Decision.** Editing on the paginated sheet is the costly part | Continuous editing plus an accurate print preview. Revisit once a demo shows what readers need |

Two questions to settle with Auke before redesigning: is it acceptable for an unkept draft to live outside the notebook file? And can the first demos run with a single kind of code approval?

## Suggested sequence and small experiments

Each step is one Spiral cycle with a pass/fail check, so it can be stopped or reversed if the result doesn’t hold up. Steps 1–3 come first because they get more expensive every cycle they wait.

1. **Decouple from the Workbench overlay.** List every borrowed host file and every patch. For each one, publish it from Workbench, copy it into Cobalt as its own code, or drop it.
   - Check: `npm ci && npm test` runs `books.mjs`, `document.mjs` and `sync.mjs` without Workbench, and `prepare.mjs` copies without patching anything.
2. **Fix the vocabulary before the demo notebooks are saved.** Choose a namespace for the notebook, block, value and device terms, and write a one-time migration from `urn:muze:cobalt:trial:`.
   - Check: a notebook saved today opens after migration with its kept revisions and borrowed origin intact.
3. **Spike inline atoms in `cobalt-rich-text-note`.** Port named numbers only.
   - Check: the existing `values-browser`, `writing-browser` and `borrow-browser` tests pass. Count the lines removed from `values.mjs`, `catalogue.mjs`, `clipboard.mjs` and `writing.mjs`. If fewer than about 300 lines go, reconsider.
4. **Introduce the definitions map** for numbers, results, text and booleans, following the table cycle’s `definition` pattern.
   - Check: renaming a value touches one entry. `synchronize` and `retained` are deleted.
5. **Extract the Inspector as its own app over a document store.**
   - Check: the roadmap’s “Open Inspector in a separate window” works with a shared draft and undo. This experiment tells you whether the store abstraction is right.
6. **Complete the block-type contract** and let `NotebookController` cover every block.
   - Check: someone outside the project adds a new block type, such as the knowledge centre’s quality check, touching only its own files. Selection crosses a Markdown block.
7. **Freeze `experiments/`.** Move their tests to `npm run test:studies`, and copy, rather than import, the `src/` modules they use, so `src/` can change.
8. **Make size a gate.** Fail `npm run check` when the assembled graph grows by more than an agreed margin without a recorded reason.
9. **Trim the agent context.** Split the roadmap into a short “open plans” file and an archived research trail. Make the README a user guide that links to the trials.

After step 6, build the demo notebooks the roadmap asks for, and repeat this review against them as planned. The library extractions in the table above (history, calculation sandbox, format) are easiest once steps 1, 2 and 4 are done.
