// Exercise the same native disclosure whether this is a new Inspector or
// a mounted pane whose group the reader already opened.
export async function openRelations(group) {
  const summary = group.locator(':scope > summary');
  await summary.waitFor();
  if (await group.getAttribute('open') === null) {
    await summary.press('Enter');
  }
}
