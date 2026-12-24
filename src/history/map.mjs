import { sameValue } from './edits.mjs';
import { describeDefinitions } from './definitions.mjs';
import { trackTree, track, trackColour } from './tracks.mjs';

// Only the two paths involved in a switch exchange colours. At nested
// forks the incoming path can cross several lines. Take its tip colour
// unless a surviving side branch still uses it.
function colourTracks(nodes, active, colours) {
  const blue = trackColour(0);
  const used = new Set([blue]);
  let incoming;
  for (const { step } of nodes.values()) {
    const colour = colours.get(step.id);
    if (active.has(step.id)) {
      if (colour && colour !== blue) {
        incoming = colour;
      }
    }
    else if (colour && colour !== blue) {
      used.add(colour);
    }
  }

  let next = 1;
  function unusedColour() {
    while (used.has(trackColour(next))) {
      next++;
    }
    return trackColour(next++);
  }

  let outgoing = used.has(incoming) ? undefined : incoming;
  if (outgoing) {
    used.add(outgoing);
  }
  for (const node of nodes.values()) {
    const { id, parent } = node.step;
    const previous = colours.get(id);
    const line = nodes.get(parent);
    if (active.has(id)) {
      node.colour = blue;
    }
    else if (previous === blue) {
      outgoing ??= unusedColour();
      node.colour = outgoing;
    }
    else if (previous) {
      node.colour = previous;
    }
    else if (line && line.colour !== blue && line.children[0] === node) {
      node.colour = line.colour;
    }
    else {
      node.colour = unusedColour();
    }
  }
  colours.clear();
  for (const { step, colour } of nodes.values()) {
    colours.set(step.id, colour);
  }
}

// Reopen changes the highlighted path. Keep each row and lane in place
// by always drawing the first child straight ahead and later ones beside it.
export function mapRows(entries, path, redo, describe, colours = new Map()) {
  const active = new Set([...path, ...redo]);
  const nodes = trackTree(entries);
  colourTracks(nodes, active, colours);
  const rows = [];

  function draw(first, ancestors) {
    const line = [];
    for (let node = first; node; node = node.children[0]) {
      line.push(node);
    }
    for (const node of line.reverse()) {
      // The continuing line may bend into a side branch. Below that
      // junction, carry its colour behind any remaining siblings.
      let through = node.children[0]?.colour;
      for (const branch of node.children.slice(1)) {
        draw(branch, [...ancestors, through]);
        if (node.colour === branch.colour) {
          through = node.colour;
        }
      }
      const row = describe(node.step, node.children.length);
      const end = node !== first ? null : ancestors.length ? 'fork' : 'root';
      row.route = {
        ...track(row, [...ancestors, node.colour], end),
        'data-tip': node.children.length ? null : '',
        'data-fork': node.children.length > 1 ? '' : null
      };
      rows.push(row);
    }
  }
  for (const node of nodes.values()) {
    if (node.step.parent === null) {
      draw(node, []);
    }
  }
  return rows;
}

const names = { prose: 'Text', heading: 'Heading', title: 'Title', markdown: 'Markdown',
  design: 'Component', table: 'Table', calculation: 'Calculation', control: 'Control', command: 'Button' };

function excerpt(text, offset = 0) {
  const start = Math.max(0, offset - 20);
  return (start ? '…' : '') + text.slice(start, start + 72) +
    (text.length > start + 72 ? '…' : '');
}

function headingChange(before, after) {
  if (!before) {
    return 'Added heading ' + after.level;
  }
  if (!after) {
    return 'Removed heading ' + before.level;
  }
  if (before.kind !== 'heading') {
    return 'Paragraph → Heading ' + after.level;
  }
  if (after.kind !== 'heading') {
    return 'Heading ' + before.level + ' → Paragraph';
  }
  const direction = after.level < before.level ? 'up' : 'down';
  return 'Heading ' + direction + ' from ' + before.level + ' to ' + after.level;
}

function describeLayout(previous, title) {
  if (title?.templateRevision !== previous?.templateRevision) {
    return { label: 'Template updated', excerpt: title.header ?? '' };
  }
  if (title && ['stylesheet', 'header', 'footer',
      'explanationStyle', 'tableLabel', 'headerFields', 'footerFields', 'headerCells', 'footerCells', 'numbered', 'formats'].some(key =>
      !sameValue(title[key], previous?.[key]))) {
    return { label: 'Typography and pages', excerpt: title.header ?? '' };
  }
}

function describe(timeline, step, kept) {
  if (step.part) {
    const previous = timeline.valueAt(step.parent, step.part);
    if (step.value.kind === 'title') {
      const layout = describeLayout(previous, step.value);
      if (layout) {
        return layout;
      }
    }
    const definition = describeDefinitions([previous], [step.value], () => {
      const doc = timeline.stateAt(step.id);
      return doc.order.map(key => doc[key]);
    });
    if (definition) {
      return definition;
    }
    if (step.value.kind === 'design' && previous.value.data !== step.value.value.data) {
      return { label: 'Sample data edited', excerpt: excerpt(step.value.value.data ?? '') };
    }
    if (step.value.kind === 'design' && previous.value.css !== step.value.value.css) {
      return { label: 'CSS edited', excerpt: excerpt(step.value.value.css) };
    }
    const caption = step.value.kind === 'table' &&
      !sameValue(previous.value.caption, step.value.value.caption);
    const before = caption ? previous.value.caption?.text ?? '' : previous.value.text;
    const after = caption ? step.value.value.caption?.text ?? '' : step.value.value.text;
    const kind = caption ? 'Table caption' : names[step.value.kind];
    let offset = 0;
    while (offset < before.length && before[offset] === after[offset]) {
      offset++;
    }
    const label = kind + (before === after ? ' formatting' : ' edited');
    if (before === after) {
      return { label, excerpt: excerpt(after) };
    }
    let end = 0;
    while (end < Math.min(before.length, after.length) - offset &&
        before.at(-1 - end) === after.at(-1 - end)) {
      end++;
    }
    const removed = before.slice(offset, before.length - end);
    const added = after.slice(offset, after.length - end);
    const words = text => '“' + excerpt(text).replaceAll('\n', '↵') + '”';
    const action = !removed ? 'Added ' + words(added)
      : !added ? 'Deleted ' + words(removed) : words(removed) + ' → ' + words(added);
    return { label, excerpt: action };
  }
  if (step.mergedFrom) {
    return { label: 'Merged Pod changes', excerpt: '' };
  }
  if (!step.parent) {
    return { label: 'Opening state', excerpt: '' };
  }
  const before = timeline.stateAt(step.parent);
  const added = step.document.order.find(key => !before[key]);
  const removed = before.order.find(key => !step.document[key]);
  // Keep marks the original step. Continuing from that revision later
  // creates a separate step pointing back to the same revision.
  if (!step.revision || kept) {
    const prior = before.order.map(key => before[key]);
    const current = step.document.order.map(key => step.document[key]);
    const title = current[0];
    const action = title.actions?.find((entry, index) =>
      !sameValue(entry, prior[0].actions?.[index]));
    if (action) {
      return { label: 'Defined action ' + action.name, excerpt: excerpt(action.text) };
    }
    const design = current.find(row => row.kind === 'design' && before[row.id] &&
      !sameValue(before[row.id], row));
    if (design && !added && !removed) {
      const renamed = design.templateName !== before[design.id].templateName;
      return { label: renamed ? 'Component name' : 'Component visibility',
        excerpt: design.templateName || excerpt(design.value.text) };
    }
    const button = current.find(row => row.kind === 'command' && before[row.id] &&
      !sameValue(before[row.id].value, row.value));
    if (button) {
      return { label: 'Edited button', excerpt: excerpt(button.value.text) };
    }
    const layout = describeLayout(prior[0], title);
    if (layout) {
      return layout;
    }
    const figure = current.find(row => before[row.id] &&
      (row.explanationTarget !== before[row.id].explanationTarget ||
       row.noExplanation !== before[row.id].noExplanation));
    if (figure && !removed && (!added || added === figure.explanationTarget)) {
      const target = step.document[figure.explanationTarget];
      const label = !target ? 'Unlinked explanation'
        : before[target.id] ? 'Linked explanation' : 'Added explanation';
      return { label, excerpt: excerpt(target?.value.text ?? '') };
    }
    // Removing a parent can also promote its children. Describe the
    // removed heading before looking for a surviving level change.
    const inserted = step.document[added];
    const deleted = before[removed];
    const section = inserted?.kind === 'heading' ? inserted
      : deleted?.kind === 'heading' ? deleted
      : current.find(row => before[row.id] && row.level !== before[row.id].level);
    if (section) {
      return {
        label: headingChange(before[section.id], step.document[section.id]),
        excerpt: excerpt(section.value.text)
      };
    }
    const input = current.find(row => before[row.id] &&
      (row.readerInputs !== before[row.id].readerInputs ||
       row.readerInput !== before[row.id].readerInput));
    if (input) {
      return { label: input.readerInputs || input.readerInput ? 'Added reader inputs' : 'Removed reader inputs',
        excerpt: excerpt(input.value.text) };
    }
    const styled = current.find(row => before[row.id] &&
      (row.paragraph !== before[row.id].paragraph ||
       row.pageBreak !== before[row.id].pageBreak));
    if (styled) {
      const label = styled.pageBreak !== before[styled.id].pageBreak
        ? (styled.pageBreak ? 'Added page break' : 'Removed page break')
        : 'Paragraph style · ' + (styled.paragraph ?? 'body');
      return { label, excerpt: excerpt(styled.value.text) };
    }
    const switched = current.find(row => before[row.id] && row.view !== before[row.id].view);
    if (switched) {
      return { label: 'Showed ' + switched.value.name + ' as ' + (switched.view ?? 'text'),
        excerpt: '' };
    }
    const definition = describeDefinitions(prior, current);
    if (definition) {
      return definition;
    }
  }
  // Showing or hiding code need not create or delete the definition.
  const block = step.document[added] ?? before[removed];
  if ((!step.revision || kept) && block?.kind === 'calculation') {
    const action = added ? 'Showed code for ' : 'Hid code for ';
    return { label: action + block.value.name, excerpt: excerpt(block.value.text) };
  }
  const label = step.revision ? 'Revision opened'
    : added ? names[step.document[added].kind] + ' added'
    : removed ? names[before[removed].kind] + ' removed' : 'Blocks edited';
  return { label, excerpt: excerpt(step.document[added]?.value.text ??
    before[removed]?.value.text ?? '') };
}

// A fresh device may have an entire saved revision tree and only one
// local step. Match identities once, never infer a match from equal text.
function historyTree(entries, revisions, base, path) {
  const local = new Map();
  for (const step of entries) {
    if (step.revision && !local.has(step.revision)) {
      local.set(step.revision, step.id);
    }
  }

  // Include earlier saved ancestry before the opening state. Never
  // connect it back to a later local step (for instance after Continue).
  const first = local.keys().next().value;
  let parent = first ? revisions?.get(first)?.parent : base;
  const earlier = [];
  while (parent && revisions?.has(parent) && !local.has(parent)) {
    earlier.push({ id: parent, revision: parent, parent: revisions.get(parent).parent });
    parent = revisions.get(parent).parent;
  }
  if (parent) {
    earlier.length = 0;
  }
  const tree = earlier.reverse();
  for (const step of tree) {
    path.add(step.id);
  }
  for (const step of entries) {
    if (step.parent === null && tree.length) {
      tree.push({ ...step, parent: tree.at(-1).id });
    }
    else {
      tree.push(step);
    }
  }
  // The revision index is in parent order. Add missing siblings to
  // their saved parent without disturbing the order of local branches.
  for (const [id, revision] of revisions ?? []) {
    if (!local.has(id) && !path.has(id)) {
      tree.push({ id, revision: id,
        parent: local.get(revision.parent) ?? revision.parent });
    }
  }
  return { tree, local };
}

export function describeSteps(timeline, reference, revisions, colours, base) {
  const { entries, current, redo } = timeline.data;
  const { path } = timeline.choices();
  const { tree, local } = historyTree(entries, revisions, base, path);
  const future = new Set(redo);
  return mapRows(tree, path, redo, (step, children) => {
    const editId = 'solid-cobalt-edit-' + step.id;
    const active = current === step.id;
    const status = active ? 'Current' : future.has(step.id) ? 'Redo'
      : path.has(step.id) ? 'Earlier' : 'Alternative';
    const marks = [status];
    const savedOnly = typeof step.id === 'string';
    const revision = revisions?.get(step.revision);
    const kept = revision && (savedOnly || local.get(step.revision) === step.id);
    const fork = children > 1 || step.localFork;
    const removable = status === 'Alternative' && !children &&
      !step.revision && !fork;
    if (fork && !step.revision) {
      marks.push('Local fork revision');
    }
    if (kept) {
      marks.push('Kept revision ' + revision.number);
    }
    if (reference?.edit === step.id ||
        (step.revision && step.revision === reference?.revision)) {
      marks.push('Reference');
    }
    const original = step.id === entries[0].id ? entries[0] : step;
    const detail = savedOnly
      ? { label: 'Compare saved version', excerpt: revision.excerpt }
      : describe(timeline, original, kept);
    return {
      id: String(step.id), ...detail, status: marks.join(' · '),
      landmark: Boolean(active || kept || fork || !children || step.id === entries[0].id),
      description: kept ? revision.description : '',
      revision: kept ? step.revision : '',
      invoiceAction: { hidden: kept && revision.hasInvoice ? null : '' },
      templateAction: { hidden: kept && revision.hasDesigns ? null : '' },
      tools: { hidden: kept ? null : '', title: kept ? revision.author : null,
        'data-revision': kept ? step.revision : null },
      selection: { id: editId, 'aria-current': active ? 'step' : null,
        'data-step': savedOnly ? null : step.id, 'data-kept': kept ? '' : null },
      compare: { 'aria-describedby': editId },
      remove: { 'aria-describedby': editId, hidden: removable ? null : '' }
    };
  }, colours);
}

// Rows run from tip to root. If the first step after a fork is hidden,
// the closest visible descendant inherits its bend into the parent.
export function revisionRows(rows) {
  const visible = [];
  for (const row of rows) {
    if (row.landmark) {
      visible.push(row);
    }
    else if (row.route['data-end']) {
      const previous = visible.at(-1);
      const route = { ...previous.route, 'data-end': row.route['data-end'] };
      visible[visible.length - 1] = { ...previous, route };
    }
  }
  return visible;
}
