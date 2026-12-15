import { readFile, writeFile } from 'node:fs/promises';

// The pinned host exports a single action object. Its event dispatcher
// passes 'this' to a command, so Rollup retains even the unused methods.
// In the disposable copy exclude the old document writer and the click
// gesture for empty space below the host's document overview. The mixed
// editor owns mutations and subscribes only to events inside its blocks.
export async function selectRichInteractions(root) {
  const file = root + '/apps/notebook/src/interactions.mjs';
  let code = await readFile(file, 'utf8');

  function omit(start, next) {
    const from = code.indexOf(start);
    const to = code.indexOf(next, from);
    if (from < 0 || to < 0 || code.lastIndexOf(start) !== from) {
      throw new Error('rich-interactions: Review the pinned host at ' + start);
    }
    code = code.slice(0, from) + code.slice(to);
  }

  omit("      if (event.type === 'click') {", '      const field = event.target');
  omit("      if (event.type === 'mousedown') {\n        this.runtime.notebookPress",
    "      if (['mousedown',");
  omit('    muzeSolidNotebookEdit(work) {', '    muzeSolidNotebookClipboardFragments(');
  omit('    muzeSolidNotebookFocusBelow(event) {', '    muzeSolidNotebookPointer(');
  await writeFile(file, code);
}
