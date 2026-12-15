import { alternativeOwners, validAlternative } from './alternatives.mjs';
import { ada, ben } from './authors.mjs';
import { checkedHistory } from './copies.mjs';
import { message, targets, selectedPassage, sameTarget } from './discussions.mjs';
import { validPart } from './field-note.mjs';
import { documentHistory, sameValue, validId } from './history.mjs';

export function other(writer) {
  return writer === ada ? ben : ada;
}

function requireOffer(ok) {
  if (!ok) {
    throw new Error('contributions: This offer does not match the shared revision.');
  }
}

// A snapshot discloses the visible document and its attribution. Never
// spread the step itself here. Revision names, caret and edges stay local.
export function snapshot(timeline, id = timeline.data.current) {
  const { notebook, founder, source } = timeline.data;
  const { uid, author } = timeline.data.entries.find(entry => entry.id === id);
  const alternative = alternativeOwners(timeline.data.entries).get(id)?.alternative;
  const data = {
    notebook, founder, source, current: 1, redo: [],
    entries: [{ id: 1, parent: null, uid, author, document: timeline.stateAt(id) }]
  };
  if (alternative) {
    data.entries[0].alternative = structuredClone(alternative);
  }
  return checkedHistory(data).data;
}

export function separateWork(timeline) {
  const data = structuredClone(timeline.data);
  data.source = {
    notebook: data.notebook, step: timeline.current().uid, founder: data.founder
  };
  data.founder = timeline.writer;
  data.notebook = crypto.randomUUID();
  return data;
}

export function shareRevision(timeline, id = timeline.data.current, mail = []) {
  const item = {
    id: crypto.randomUUID(), kind: 'revision', from: timeline.writer,
    created: new Date().toISOString(),
    to: other(timeline.writer), history: snapshot(timeline, id)
  };
  // Only identify earlier snapshots already sent to this recipient on
  // the same line of work. Skip other branches and every private step.
  const sent = new Set(mail.filter(message => message.kind === 'revision' &&
    message.from === item.from && message.to === item.to &&
    message.history.notebook === item.history.notebook)
    .map(message => message.history.entries[0].uid));
  const entries = new Map(timeline.data.entries.map(step => [step.id, step]));
  const previous = [];
  let step = entries.get(id);
  while (step.parent) {
    step = entries.get(step.parent);
    if (sent.has(step.uid)) {
      previous.push(step.uid);
    }
  }
  if (previous.length) {
    item.previous = previous;
  }
  return item;
}

export function invitationStep(invitation) {
  const { history, id, kind, from, to } = invitation;
  requireOffer(validId(id) && kind === 'revision' && [ada, ben].includes(from) &&
    to === other(from) && history.entries.length === 1 &&
    typeof invitation.created === 'string' && Number.isFinite(Date.parse(invitation.created)));
  const current = checkedHistory(history).current();
  if (invitation.previous !== undefined) {
    const ids = invitation.previous;
    requireOffer(Array.isArray(ids) && ids.every(validId) && !ids.includes(current.uid) &&
      new Set(ids).size === ids.length);
  }
  return current;
}

// A working copy can skip deliveries. Anchor each update at the nearest
// earlier snapshot still present here. Never infer lineage from dates.
export function workingCopy(timeline, original, mail) {
  const updates = new Map();
  const sources = new Map();
  if (!original) {
    return { updates, sources };
  }
  const first = invitationStep(original);
  sources.set(first.uid, original);
  const { entries, notebook, founder, current } = timeline.data;
  const byUid = new Map(entries.map(entry => [entry.uid, entry]));
  for (const item of mail) {
    if (item.kind !== 'revision' || !item.previous?.includes(first.uid) ||
        item.to !== timeline.writer || item.from !== original.from ||
        original.history.notebook !== notebook ||
        item.history.notebook !== notebook || item.history.founder !== founder) {
      continue;
    }
    const uid = item.history.entries[0].uid;
    const known = byUid.get(uid);
    const parent = byUid.get(item.previous.find(id => byUid.has(id)));
    updates.set(item.id, { parent, known, uid });
    if (known) {
      sources.set(uid, item);
    }
  }

  // Offer only differences from the latest incorporated snapshot. Undo
  // moves this base back. Merely comparing a snapshot does not adopt it.
  let base = original;
  const path = new Set([current]);
  for (const step of entries.toReversed()) {
    if (path.has(step.id)) {
      if (sources.has(step.uid)) {
        base = sources.get(step.uid);
        break;
      }
      path.add(step.parent);
      if (step.merged) {
        path.add(step.merged);
      }
    }
  }
  for (const update of updates.values()) {
    if (!update.known && base.previous?.includes(update.uid)) {
      update.superseded = true;
    }
  }
  return { updates, sources, base };
}

export function reviewUpdate(timeline, original, id, mail) {
  const { updates, sources } = workingCopy(timeline, original, mail);
  const match = updates.get(id);
  requireOffer(match && !match.superseded);
  const incoming = invitationStep(mail.find(item => item.id === id));
  const { parent, known } = match;
  if (known) {
    requireOffer(known.author === incoming.author &&
      sameValue(timeline.stateAt(known.id), incoming.document));
    return { timeline, reference: known.id };
  }
  if (!parent || !sources.has(parent.uid)) {
    throw new Error('contributions: Shared base unavailable. Open a separate copy.');
  }
  const prior = invitationStep(sources.get(parent.uid));
  requireOffer(prior.author === parent.author &&
    sameValue(timeline.stateAt(parent.id), prior.document));
  const data = structuredClone(timeline.data);
  const reference = data.entries.at(-1).id + 1;
  // This parent is a shared checkpoint. Intervening private steps
  // are intentionally absent, even when the full copy exists elsewhere.
  data.entries.push({
    id: reference, parent: parent.id, uid: incoming.uid, author: incoming.author,
    ...(incoming.alternative && { alternative: incoming.alternative }),
    snapshot: true, document: structuredClone(incoming.document)
  });
  return { timeline: documentHistory(data, validPart, timeline.writer), reference };
}

export function changedParts(timeline, invitation) {
  const base = invitationStep(invitation);
  const draft = timeline.stateAt();
  return Object.keys(draft).filter(part => !sameValue(draft[part], base.document[part]));
}

// Rebuild the quoted passage from the previously disclosed snapshot.
// No excerpts or offsets from a private revision can enter the offer.
function sharedTarget(document, part, focus) {
  const choices = targets(document);
  const whole = choices.find(item => item.part === part &&
    (!focus || sameTarget(item, focus)));
  requireOffer(whole);
  if (focus?.end) {
    const selection = selectedPassage(document, choices, focus);
    requireOffer(selection && selection.part === part);
    return selection;
  }
  return whole;
}

export function offer(timeline, invitation, part, text, thread, noteOnly = false) {
  const base = invitationStep(invitation);
  const { notebook } = invitation.history;
  const { writer } = timeline;
  requireOffer(writer === invitation.to &&
    (timeline.data.notebook === notebook || timeline.data.source?.notebook === notebook));
  const target = sharedTarget(base.document, part, thread?.target);
  if (thread) {
    requireOffer(thread.step === base.uid && thread.author === writer &&
      thread.target.part === part && target.quote === thread.target.quote);
    text = thread.body.fragment.text;
  }
  const value = timeline.valueAt(timeline.data.current, part);
  const change = !noteOnly && !sameValue(value, base.document[part]);
  if (!change && !text.trim()) {
    throw new Error('contributions: Add a question or choose a changed part.');
  }
  // An offered revision is a new branch from the shared state. Reusing
  // a private step ID here would claim the rest of that draft was shared.
  const proposal = {
    kind: 'offer', id: crypto.randomUUID(), invitation: invitation.id,
    from: writer, to: invitation.from, notebook, base: base.uid,
    part, target, text: text.trim(), created: new Date().toISOString()
  };
  if (change) {
    proposal.value = value;
    const owner = alternativeOwners(timeline.data.entries).get(timeline.data.current);
    if (owner) {
      proposal.alternative = structuredClone(owner.alternative);
    }
  }
  checkOffer(proposal, invitation);
  return proposal;
}

export function checkOffer(item, invitation) {
  const base = invitationStep(invitation);
  requireOffer(item.kind === 'offer' && validId(item.id) &&
    item.invitation === invitation.id && item.base === base.uid &&
    item.notebook === invitation.history.notebook && item.to === invitation.from &&
    item.from === invitation.to && typeof item.text === 'string' &&
    typeof item.created === 'string' && Number.isFinite(Date.parse(item.created)));
  requireOffer(validAlternative(item.alternative));
  const target = sharedTarget(base.document, item.part, item.target);
  requireOffer(sameValue(target, item.target));
  if (item.value === undefined) {
    requireOffer(!item.alternative && item.text.trim());
    return;
  }
  const history = structuredClone(invitation.history);
  history.entries.push({
    id: 2, parent: 1, uid: item.id, author: item.from,
    part: item.part, value: item.value
  });
  checkedHistory(history);
}

export function reviewOffer(timeline, threads, item, invitation) {
  checkOffer(item, invitation);
  const data = structuredClone(timeline.data);
  const base = data.entries.find(entry => entry.uid === item.base);
  requireOffer(item.to === timeline.writer && data.notebook === item.notebook);
  if (!base) {
    throw new Error('contributions: Shared step unavailable. Keep the offer for later.');
  }
  requireOffer(sameValue(timeline.stateAt(base.id), invitationStep(invitation).document));
  let step = data.entries.find(entry => entry.uid === item.id);
  if (step) {
    const projected = { ...invitationStep(invitation).document, [item.part]: item.value };
    requireOffer(step.author === item.from && item.value !== undefined &&
      (step.parent === null || step.parent === base.id) &&
      sameValue(timeline.stateAt(step.id), projected));
  }
  else if (item.value !== undefined) {
    step = {
      id: data.entries.at(-1).id + 1, uid: item.id, parent: base.id,
      ...(item.alternative && { alternative: item.alternative }),
      part: item.part, value: item.value, author: item.from
    };
    data.entries.push(step);
  }
  let discussions = threads;
  const existing = threads.find(thread => thread.body.id === item.id);
  if (existing) {
    requireOffer(existing.step === item.base && existing.author === item.from &&
      existing.body.fragment.text === item.text && sameValue(existing.target, item.target));
  }
  else if (item.text) {
    const post = message({ text: item.text, annotations: [] }, item.base, item.from);
    post.body.id = item.id;
    post.created = item.created;
    const thread = { ...post, target: item.target, replies: [] };
    if (step) {
      thread.proposal = step.uid;
    }
    discussions = [thread, ...threads];
  }
  return {
    timeline: documentHistory(data, validPart, timeline.writer),
    threads: discussions, reference: step?.id
  };
}

// A reply belongs to the local copy of one specific incoming question.
// A different discussion on the same cell must never supply its replies.
export function responseOptions(timeline, threads, request) {
  requireOffer(request.kind === 'offer' && request.to === timeline.writer &&
    request.notebook === timeline.data.notebook);
  const thread = threads.find(item => item.body.id === request.id);
  const replies = (thread?.replies ?? []).filter(reply =>
    reply.parent === request.id && reply.author === timeline.writer);
  const resolved = thread?.resolvedBy === timeline.writer ? thread.resolved : undefined;
  const step = timeline.data.entries.find(entry => entry.uid === resolved);
  return { replies, resolved, step };
}

// Only attach a step ID when explicitly sharing a resolution or value.
// Resolve against the saved step even when the draft has moved on.
export function responseTo(timeline, request, options, selection, id) {
  const resolved = Boolean(selection.includeResolution && options.resolved);
  const step = resolved ? options.step : timeline.current();
  const response = {
    id, kind: 'response', from: timeline.writer, to: request.from,
    offer: request.id, created: selection.created, text: selection.text.trim(), resolved
  };
  if (resolved) {
    response.step = options.resolved;
  }
  if (selection.includeResult && step) {
    const value = timeline.valueAt(step.id, request.part);
    response.result = value.text ?? value;
    response.step = step.uid;
  }
  return response;
}
