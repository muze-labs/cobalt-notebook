# Startup, installation and optional blocks

[Research roadmap](../research-roadmap.md) · [Research status](../cobalt-research-status.md)

## Load block types when a writer needs them

[Maintainer proposal](../../.spiral/sources/SRC-20261216-8K23W-147.md) ·
[First measurement](../../.spiral/evidence/EVD-20261216-8K23W-148.md)

Open a prose notebook, add Markdown twice and reopen offline. Can each
type load once on first use, including when opening an existing draft?
A type used only in an earlier revision should wait until the reader
needs that view. Check the worker's downloads as well as page requests.

Try an unknown type in a shared file and a known type missing offline.
Can the reader keep writing around it and save without losing its data?
Keep the choice of trusted module with the installed application.
Measure first edit, first use of each type and the complete download
separately. Check the [offline distribution of system notebooks](links.md#importing-capabilities-from-other-notebooks)
as a separate requirement.

[Cycle 131 trial](../../.spiral/evidence/EVD-20261216-8K23W-152.md)
loads Markdown on demand and shares the rich editor between title and
prose. First edit saved 18938 compressed script bytes. The complete
graph still exceeds the advisory target. Check the registry with a
second optional type and review the offline fallback with writers.

## Load History and the inspector on demand

[Maintainer proposal, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-255.md).
Can someone start writing without initialising the full History view
or the inspector? Try two separate components. Load each into the editor
when the writer first opens it, including via a result in prose or a
keyboard command. Reuse it on subsequent visits.

[Auke highlighted](../../.spiral/sources/SRC-20261219-8K23W-383.md)
a second approach from [Claude’s review](../claude-notebook-architecture-review.md#5-separate-panels-not-one-app-object).
Compare a lazily loaded component with a separate SimplyFlow app mounted
in its own container in the same window. Try History first. Let it own
its filters, selection and commands. Give it access to the current
timeline and a way to request a change. Keep one document and one undo
history. Can we do this without sharing the editor’s entire runtime?

Edit before opening History, undo from the editor, then open History
and check the current step. Switch notebooks during loading. Check that
the panel follows the right document and that shortcuts run once with
focus on either side. Use the result to judge whether Inspector would
benefit from the same boundary.

Keep recording edits, Undo, Redo, recovery and ordinary document display
available independently. Check that opening one view never starts the
other and that visible code can still use syntax help without opening
the inspector. Show loading progress and keep the original selection.

Both views are core parts of Notebook. Include both in the offline
installation and update them with the matching application version.
Defer loading and initialising each component in the running editor
until first use. Finish the installation, disconnect before opening
either view, restart and open both for the first time. Repeat in the
opposite order. Verify that both work without a connection, that the
draft survives and that inspection grants no access to code.

Compare with the [inspector trial](../../.spiral/evidence/EVD-20261217-8K23W-250.md)
on a slow phone connection. Measure cold first edit, the first useful
interaction in each view, repeat visits, offline install and all requests
including shared assets. Report the full compressed JavaScript graph
against the 200000-byte advisory alongside the startup saving.

## Install Cobalt Notebook as a PWA

[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-256.md).
Include Notebook in the [Solid Workbench PWA rollout](https://github.com/muze-labs/solid-workbench/blob/main/design/solid-apps-roadmap.md#explicit-pwa-support-in-every-app).
Install it directly on a phone and a desktop. Launch from the app icon,
follow a notebook link and return to the same collection. After a
complete installation, disconnect and start the app again. Create a
notebook, edit it and open [History and the inspector](#load-history-and-the-inspector-on-demand)
for the first time. Distinguish installed features from linked data
that has never been on this device. Test an update with an unsynced
draft and a second window open. Check recovery after sign-in expires.

## Run Cobalt Notebook on Windows, Linux and macOS

[Maintainer request, 17 December 2026](../../.spiral/sources/SRC-20261217-8K23W-256.md).
Provide a desktop executable for each platform. Try Electron first and
record the packaging, download, memory, accessibility and maintenance
costs before choosing the runtime. Share the editor and notebook format
with the web app. Keep notebook code inside its existing execution
boundary, with no inherited filesystem, process or host access.

Install on a clean machine, launch offline, double-click a local
`.cobalt` file and follow a linked function into a second tab or window.
Compare the same document in the PWA. Try opening, saving a copy,
recovery after interruption, a Pod sign-in and a conflicting edit.
Check file associations, signing, updates and removal on all three
platforms. Verify that upgrading preserves unsynced work and that
moving a notebook never transfers another person's grants.

## Keyboard shortcuts for blocks and contacts

[Maintainer proposal, 16 December 2026](../../.spiral/sources/SRC-20261216-8K23W-172.md).

| Type | While writing | To enter the character itself |
| --- | --- | --- |
| `/` | Open the active block’s **+** menu and move keyboard focus into it. | Type `//` for one `/`. |
| `@` | Start contact autocomplete using the address books available in the current workspace. | Type `@@` for one `@`. |

Let a block editor suppress either shortcut. A code editor could
leave both characters alone so that `//` still starts a comment.

Try typing `//` after the menu takes focus. Does one slash appear at
the original caret? Try `@` with several address books, with none
available and offline. Can the writer still enter an email address
and a URL without accidentally choosing a contact or inserting a block?

## Optional blocks and front matter

[Maintainer direction, 14 December 2026](../../.spiral/sources/SRC-20261214-8K23W-90.md).
Let writers add familiar office elements such as tables, spreadsheets
and charts as optional blocks. Offer interactive elements such as a
tabbed view or a dialog in the same way. A plain note needs none of them.

**Can the organiser rearrange the event plan as it grows?** Put the
programme and budget on separate tabs. Move the ticket price and a
short explanation into a dialog opened from the budget. Change the
[named price](values.md#edit-one-named-value-in-several-places) there and check
the total. Try this on a phone and with a keyboard and screen reader.
Can the writer close the dialog, return to their place and later put
everything back on one page without rebuilding the calculation?

**What belongs behind the page?** Give each notebook front matter for
metadata, hidden by default. Let the writer reveal it and use any block
they could use in the body, including tabs, dialogs and
[views contributed later](systems.md#editing-an-unforeseen-view). Move the budget
and its assumptions there while writing the event report. Keep the
total in the report. After reopening offline, can the writer follow
that figure to its inputs, correct one and hide the front matter again?

**Who wrote this, and when?** Alongside the writer’s own blocks, derive
authors, creation date and last edit date from the notebook’s history.
Let the reader inspect the revisions behind each answer. Try a
[copy with a second author](collaboration.md#whose-work-am-i-continuing) and a revision
with missing attribution. Can the reader tell whose work they are
seeing, which dates belong to the original and where evidence is missing?

For the [published article](publishing.md#can-muze-publish-an-article-and-keep-the-working-notebook),
let the editor choose a byline and publication date independently.
Hiding front matter changes the reading view. Check separately what a
recipient can access and which blocks and derived details the exported
article actually contains.

## Restore icons in a new offline tab

[Reported during cycle 289](../../.spiral/evidence/EVD-20261217-8K23W-293.md#separate-offline-icon-follow-up).
After a connected visit, open a local notebook in a new tab offline.
Check the visible icons in the editor and both toolbar rows. A reload
in the original tab can hide the problem. Match SVG symbol references
to the installed sprite while preserving integrity checks and excluding
unlisted files and query strings. Check again after reconnecting.
