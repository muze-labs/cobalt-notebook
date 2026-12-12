# Cobalt Notebook

## Move through an editable document

The [navigation study](.spiral/cycles/CYC-20261212-N7ZGG-1.md) asks
whether prose, code, an illustration, its caption and an independently
written table feel like one document. Run `npm ci`, then
`npm run dev:navigation` and open [Morning bird count](http://127.0.0.1:4187/navigation.html).
For offline reloads open [dist/navigation.html](dist/navigation.html) directly
after building. Each location has its own local draft.

1. Click near the middle of the opening line. Predict which table cell
   you will reach. Press Down until you reach the final paragraph and
   Up to return. Try again near the left and right edges.
2. Start at the first character of the caption. Move up to the image,
   down to the caption and then into the table. Watch for skipped stops.
3. In a blue cell use arrows to move. Tap or click, or press Enter or F2,
   to edit the text in amber. Enter keeps your edit, Escape cancels it.
   Try moving across a wrapped row and filling the empty cell.
4. Edit the prose as well. Reload. Describe where the cursor felt right,
   where it surprised you and what you expected typing or Undo to do.

The example code never runs. The table stores plain text. Text selection
stays inside the active editor. Document-wide undo, spreadsheet formulas
and remote providers remain future work. Use synthetic data. Copy your
edits before reloading if saving pauses.

## Keep that calculation working

This is the [first research experiment](design/research-roadmap.md#1-keep-that-calculation-working).
Can you turn a paragraph into a calculation and still recognise when its
assumptions change?

### Open the calculation study

Run `npm ci` and `npm run build` with Node.js and npm. Open
[dist/index.html](dist/index.html) in Chrome. You can take that single file
offline. For a local web address, `npm run dev` serves the build at
[127.0.0.1:4186](http://127.0.0.1:4186/). Use the file for disconnected
reloads. The server version needs the server when you reload.

Use synthetic notes. The page keeps one working note, its calculation and
saved trials in browser storage. Use the same browser profile and location
when returning. A moved file, another origin or cleared storage may leave
your trials unavailable. If saving pauses, copy your edits out before
reloading. There is no account, Pod, sync or backup.

### Try it before looking at the solution

1. Read the opening note. Predict the answer. Check what each blue number
   refers to. Decide whether to keep the prepared calculation or change it.
2. Add “20 visitors get in free.” Predict what should happen. Review the
   updated note and try to make the answer match your prediction.
3. Try 80 visitors without changing the note. Save a trial with a description
   of why the result changed. Return to the original estimate.
4. Reload offline. Change the price of a ticket. Remove the calculation
   and continue writing. Can you recover your trial?
5. Try a paragraph of your own with **Build by hand** and **Ask an AI**.
   Select just the relevant text first. With no selection the whole note
   is used. Inspect the brief before deciding whether to paste it into
   another tool. Paste only the assistant's JSON object back for review.
   You can decline a proposal or edit it before keeping the rule.

The in-page **Guide** has a hint. Record your predictions, any surprises,
where you needed the guide or another tool, and which route made the
calculation easier to explain. The study collects no feedback automatically.

## Scope and checks

Use up to twelve plain numbers, with a decimal point or comma and no
thousands separators. Check the extracted values. The trial uses floating
point arithmetic, rounds displayed currency to two decimal places and
does no conversion. Keep one rule at a time. Save a trial before replacing
it. A trial keeps a copy of the entire note, including unselected text.

Run `npm run check` for arithmetic and proposal tests plus the build.
Run `npm run test:browser` with Chrome installed. Set `CHROME` to the browser
executable if it differs from `/usr/bin/google-chrome`. Set `SHOTS` to an
existing directory to capture the test screens.

See the [accepted Spiral cycle](.spiral/cycles/CYC-20261212-8K23W-1.md)
and [project context](.spiral/project-context.md) for scope and evidence.
