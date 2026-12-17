# Editing a calculation beside the page

17 December 2026 · [Research roadmap](research-roadmap.md#typesetting-a-live-notebook)
· [Current Notebook editor](../src/calculation/editor.mjs)

## Choice for the inspector trial

[Cycle 246](../.spiral/cycles/CYC-20261217-8K23W-246.md) keeps the
native textarea and Cobalt Code Note on the page. The inspector uses
a second native field over the same definition. Both share indentation,
a gutter for syntax problems and highlighting inspired by Helene. Only
the Lezer parser and highlighter were added. In the [assembled trial](../.spiral/evidence/EVD-20261217-8K23W-250.md)
their module cost 49095 bytes gzipped on demand. A writer could still
edit a calculation after the module was evicted offline.

## Original recommendation

Keep Cobalt Code Note in charge of the text and caret. Try Helene’s
textarea and highlighting approach with CodeMirror’s Lezer JavaScript
parser. Load the parser when someone asks to inspect or edit code.
Keep ordinary editing available offline even when the parser is missing.
Use the same definition and Notebook history whether the writer edits
in the inspector or includes a code block on the page.

Today **Insert value** selects an existing definition. A writer can
create a calculation block, insert its result, then hide the block.
Try creating the calculation at the caret and opening it beside the
page in one step. Let the writer add or remove a visible explanation
later. A report and a tutorial exercise both directions of this choice.

## What the prototypes cost

| Standalone entry | Gzipped JS in bytes |
|---|---:|
| Cobalt Code Note 0.1.0, text only | 1,929 |
| Helene checkout a541f56, no highlighter | 3,967 |
| Lezer JavaScript and highlight ranges alone | 48,692 |
| Cobalt Code Note with Lezer and a highlighting layer | 50,760 |
| Helene checkout with a Lezer highlighter | 52,458 |
| CodeMirror 6 view with wrapping, text only | 66,660 |
| CodeMirror 6 view with wrapping and Lezer via LRLanguage | 119,951 |
| CodeMirror 6 view with wrapping, JavaScript language support and highlighting | 127,058 |
| Same with completion enabled | 137,864 |

These are isolated esbuild browser bundles, minified for ES2022 and
compressed with Node gzip defaults. They include the small trial
adapters. They exclude CSS, SimplyFlow, Notebook, QuickJS and integration
code. The trials used CodeMirror view 6.44.3, state 6.7.6, language
6.13.1, lang-javascript 6.2.5, autocomplete 6.20.4, Lezer JavaScript
1.5.8 and highlight 1.2.5. The CodeMirror trials omitted basicSetup.
The [accepted Notebook graph](../.spiral/evidence/EVD-20261217-8K23W-243.md)
already weighs 271,665 bytes gzipped against a 200,000-byte advisory.
Measure the actual assembled graph and first edit before adopting an
editor. Avoid adding these standalone sizes to predict a production sum.

## What happened in Chrome

In a 360-pixel viewport, use a 288-pixel editing area and a three-line
function whose return line adds two supplements to `hours * $.rate`.
Type a character and erase it. Press Tab, then select the code and try
Ctrl+/. Check text preservation, wrapping, keyboard exit and exceptions.

- Cobalt with a Helene-style layer and Lezer preserved the text.
  The textarea and highlighting layer both measured 103 pixels high.
  Tab moved to the following button. The disposable adapter established
  basic alignment only. Test selection, zoom, forced colours, input
  composition and screen readers before using this pattern in Notebook.
- [Helene a541f56](https://github.com/muze-nl/helene/blob/a541f5686e03610daa27c182f1274f0d5fdb6807/src/javascript.mjs)
  passed its four adapter tests. With SimplyFlow 0.10.7 its stock pane
  scrolled horizontally. Tab raised an error reading `block` during
  indentation. Ctrl+/ raised an error reading `call` during block
  commenting. Both reproduced with the Lezer adapter. The keyboard
  handlers call methods on the behaviour object that expect editor
  state. The constructor also installs its own history and listeners.
  Notebook needs a single Undo path and a reliable way to dispose of
  an inspector when following a link. The full SimplyFlow global used
  in this test exposes namespaces absent from Workbench’s smaller entry.
- CodeMirror with line wrapping handled the long line and Tab left the
  editor. [Its extensions](https://codemirror.net/docs/extensions/)
  make it the strongest alternative if we need completion, diagnostics
  and rich editing together. It would need a Cobalt selection and
  transaction adapter. Reconsider it if a separate highlighting layer
  cannot stay aligned and accessible. The trial did not implement
  comment shortcuts for Cobalt or CodeMirror.

**Published Helene differs from the checkout.** The JavaScript in
`@muze-nl/helene@0.1.0` matched
[9688c78](https://github.com/muze-nl/helene/blob/9688c7858ee4a6be30001cde72aebf089125c3fa/src/javascript.mjs#L29)
byte for byte. Its parser falls back to evaluating the input without
Acorn. The checkout supports injected validators and uses a syntax-only
fallback. Keep editing and inspecting independent of permission to run
code. Leave execution in Notebook’s existing worker. The Chrome trials
used the checkout. The published package was inspected as source.

## What should the breadcrumb trail mean?

The [Lezer parser](https://lezer.codemirror.net/docs/guide/) can find
candidate links while the writer types. In the probe, wrapping a formula
as a function body and an unnamed function as an expression allowed
both Notebook forms. The parser located `$.Math.round`, `$.total` and
`$.lastYear.total`, skipped examples inside comments and strings, and
flagged an incomplete `$.`. A conditional mentions both branches.
`$[name]` does not reveal the selected name by inspection.

Distinguish **mentioned in the code** from **used in this run**.
The [worker](../src/calculation/execute.mjs) currently collects a flat set
of reads. A nested trail needs to preserve which call read which value
and which notebook supplied it. Do not run code just to fill the trail.

Try [the two rates](../README.md#try-a-linked-function) from a sentence
with no visible code block. Can a reader explain €200 and €300 from
the same function, change the local rate, undo once and return to the
same place in the sentence? Try one pane at a time on a phone. Add a
visible block to teach the method, remove it, reopen offline and follow
the original figure again. Keep linked definitions read-only for this
trial and reuse existing permission decisions.
