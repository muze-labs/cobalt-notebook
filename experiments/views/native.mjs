import { rewrite, sections } from './css.mjs';
import { stylesheet } from './source.mjs';

function guideSource(items) {
  return items.map(item => item.kind === 'heading' ? '## ' + item.value.text :
    item.value.text).join('\n\n');
}

function salesRows(items) {
  const data = items.find(item => item.kind === 'table' && item.value.name === 'sales')?.value;
  if (!data) {
    throw new Error('views: Restore the sales table to use the ticket view.');
  }
  const rows = data.rows.map(row => Object.fromEntries(data.columns.map(
    (column, index) => [column.key, row.cells[index]])));
  for (const day of ['Friday', 'Saturday']) {
    const row = rows.find(entry => entry.day === day);
    if (!row || row.visits !== 60 || !Number.isInteger(row.free) ||
        row.free < 0 || row.free > 60 || !Number.isFinite(row.price)) {
      throw new Error('views: The ticket view needs two valid nights of 60 seats.');
    }
  }
  return rows;
}

// Only the installed reader in the Cobalt demo can attach to this pair.
// Every change is local to the two explicitly opened device copies.
export async function connect(app) {
  const { documents, linkedCopies, host } = app.runtime;
  const { owner } = documents;
  function check() {
    if (app.runtime.documents !== documents || host.selectedWebId !== owner ||
        app.runtime.linkedCopies !== linkedCopies || !app.runtime.reader ||
        !Object.values(linkedCopies).includes(documents.id)) {
      throw new Error('views: Notebook or account changed. Reopen this pair.');
    }
  }
  async function localCopy(id) {
    check();
    const shelf = documents.localShelf();
    await shelf.refreshIndex();
    const record = await shelf.read(id);
    if (record.url || record.target || !record.book) {
      throw new Error('views: This demonstration only edits local copies.');
    }
    return record;
  }
  await documents.pending;
  let guide = await localCopy(linkedCopies.guide);
  let report = await localCopy(linkedCopies.weekend);
  function pin() {
    const links = report.book.revisions.get(report.parent).links;
    return links.find(link => link.target === guide.book.id && link.at);
  }
  if (!pin()) {
    throw new Error('views: The weekend needs a revision link to The DS.');
  }
  const linked = await documents.resolve(pin(), guide.id);
  const last = report.book.revisions.get(report.parent);
  const oldLink = report.book.revisions.get(last.parent)?.links.find(link =>
    link.target === guide.book.id && link.at && link.at !== pin().at);
  const previous = guide.book.revisions.get(oldLink?.at);
  const markdown = guideSource(guide.draft);

  async function current(record) {
    const latest = await localCopy(record.id);
    if (latest.parent !== record.parent ||
        !app.api.sameValue(latest.draft, record.draft)) {
      throw new Error('views: Another edit is available. Reload before applying.');
    }
    return latest;
  }

  async function edit(name) {
    check();
    await app.actions.solidCobaltRun(async docs => {
      await docs.select(linkedCopies[name]);
      app.runtime.openReader = false;
    }, 'Opening editor…');
  }

  async function apply(css, restore) {
    check();
    const first = await current(guide);
    const second = await current(report);
    if (!app.api.sameValue(second.draft, second.book.revisions.get(second.parent).blocks)) {
      throw new Error('views: Keep your weekend edits in the editor before applying styles.');
    }
    const previous = pin().at;
    const target = documents.localShelf();
    await target.refreshIndex();
    let revision = restore;
    if (!revision) {
      const parts = sections(css);
      const blocks = first.draft.map(item => {
        if (item.kind !== 'markdown') {
          return item;
        }
        return { ...item, value: { ...item.value, text: rewrite(item.value.text, parts) } };
      });
      const result = stylesheet(guideSource(blocks));
      if (result !== css) {
        throw new Error('views: Restore the guide CSS rules before applying this style.');
      }
      const timeline = first.timeline ?? app.api.workingHistory(first.draft, first.parent);
      if (!app.api.sameValue(first.draft, blocks)) {
        timeline.append({ document: app.api.snapshot(blocks) });
      }
      check();
      await target.activate(first);
      await target.edit(blocks, timeline);
      await target.keep({ description: 'The DS · edited stylesheet' });
      revision = target.parent;
      guide = await localCopy(first.id);
    }
    if (!guide.book.revisions.has(revision)) {
      throw new Error('views: Style revision unavailable.');
    }
    const links = second.book.revisions.get(second.parent).links.map(link =>
      link.target === guide.book.id && link.at === previous ? { ...link, at: revision } : link);
    check();
    await target.activate(await current(second));
    await target.keep({ links, description: restore ? 'Restore The DS' : 'Adopt The DS' });
    report = await localCopy(second.id);
    check();
    // Refresh the active editor's history and draft before returning control.
    await documents.select(documents.id);
    app.runtime.openReader = true;
    app.actions.solidCobaltProject();
    return previous;
  }

  return {
    key: report.id,
    title: report.draft[0].value.text,
    intro: report.draft[1].value.text,
    guideTitle: guide.draft[0].value.text,
    guideIntro: guide.draft[1].value.text,
    markdown, sales: salesRows(report.draft),
    applied: stylesheet(guideSource(linked.blocks)),
    previous: previous && stylesheet(guideSource(previous.blocks)),
    restore: previous?.id, edit, apply,
    reportSource: () => report.source,
    guideSource: () => guide.source
  };
}
