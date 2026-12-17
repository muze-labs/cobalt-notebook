import { fingerprint, linkedEntry, resolveMember, sourceVersion } from './records.mjs';
import { definitions } from './catalogue.mjs';
import { decision, execution, sourceKey } from './decisions.mjs';
import { planFor } from './plan.mjs';
import { sameValue } from '../history/edits.mjs';

export function providers(members) {
  const groups = new Map();
  for (const member of members) {
    if (member.kind === 'import') {
      const key = sourceKey(member);
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(member);
    }
  }
  return groups.values();
}

// Never combine two providers into one receiver, including imported RDF.
function sharedAliases(groups) {
  const sources = new Map();
  const ambiguous = new Set();
  for (const group of groups) {
    for (const { alias } of group) {
      if (sources.has(alias) && sources.get(alias) !== group) {
        ambiguous.add(alias);
      }
      sources.set(alias, group);
    }
  }
  return ambiguous;
}

function edition(plan) {
  const code = new Map();
  for (const rule of plan.rules) {
    const role = rule.isFunction ? 'function' : 'calculation';
    code.set(rule.id, { role, name: rule.name, text: rule.text });
  }
  return code;
}

function changed(previous, code) {
  if (previous.size !== code.size) {
    return true;
  }
  for (const [id, rule] of code) {
    const old = previous.get(id);
    if (!old || old.name !== rule.name || old.role !== rule.role ||
        old.text !== rule.text) {
      return true;
    }
  }
  return false;
}

// Send only fingerprints. Readers resolve the actual code from their
// own shelf and verify both ends of each edit, including rapid typing.
export async function codeEdit(copy, before, after) {
  const previous = planFor(before);
  const next = planFor(after);
  if (sameValue(previous, next)) {
    return { type: 'prose', copy };
  }
  const from = edition(previous);
  const to = edition(next);
  if (!changed(from, to)) {
    return;
  }
  return { type: 'code-edit', copy,
    before: await fingerprint([...from]), after: await fingerprint([...to]) };
}

export function permissions(docs) {
  const grants = new Map();
  const status = new Map();
  const following = new Map();

  function advance(edit) {
    for (const live of following.values()) {
      if (live.copy === edit.copy && live.fingerprint === edit.before) {
        live.fingerprint = edit.after;
      }
    }
  }

  async function followEdits(shown, current) {
    const { link, copy, previous } = shown;
    const key = sourceKey(link);
    if (shown.live) {
      following.delete(key);
      return;
    }
    const saved = await decision(docs, link).read();
    const source = await inspect(link, saved, copy);
    const digest = await fingerprint([...source.code]);
    if (link.at || !shown.active || !source.active || saved.scope !== previous.scope ||
        changed(shown.code, source.code) || !current()) {
      throw new Error('permissions: Review the live source again.');
    }
    following.set(key, { copy, scope: saved.scope, fingerprint: digest });
  }

  async function inspect(link, previous, selectedCopy) {
    const version = await sourceVersion(docs, link, selectedCopy);
    const copy = version.copy.id;
    const code = edition(planFor(version.items));
    const active = previous.copy === copy &&
      (previous.scope === 'own' || previous.scope === 'caller');
    const session = following.get(sourceKey(link));
    const live = active && session?.copy === copy && session.scope === previous.scope &&
      session.fingerprint === await fingerprint([...code]);
    const update = active && !live && changed(previous.code, code);
    return { previous, active, update, live, copy, code, version };
  }

  async function reviewAll(items) {
    const plan = planFor(items);
    const groups = [...providers(plan.members)];
    const ambiguous = sharedAliases(groups);
    const sources = [];
    for (const group of groups) {
      const [link] = group;
      let comparison;
      try {
        if (group.some(item => ambiguous.has(item.alias))) {
          throw new Error('permissions: Use a different name for each notebook.');
        }
        const previous = await decision(docs, link).read();
        const source = await inspect(link, previous);
        // A removed or renamed import invalidates the link. Keep the
        // change readable for this same approved copy, without enabling
        // approval, caller access or following the broken link.
        if (source.update) {
          comparison = { previous, code: source.code, update: true };
        }
        const entries = definitions(source.version.items);
        for (const member of group) {
          linkedEntry(entries, member);
        }
        const { version, ...review } = source;
        sources.push({ group, link, ...review, description: version.description });
      }
      catch (error) {
        sources.push({ group, link, ...comparison, error: error.message });
      }
    }
    return { local: edition(plan), sources, members: plan.members };
  }

  async function approveAll(review, items, current) {
    // Read again at the click. Never approve a newer edition than the
    // one shown, or carry caller access over to a replacement copy.
    const fresh = await reviewAll(items);
    const approvals = [];
    if (JSON.stringify(review.members) !== JSON.stringify(fresh.members) ||
        changed(review.local, fresh.local)) {
      throw new Error('permissions: This notebook changed. Review it again.');
    }
    for (const [index, source] of fresh.sources.entries()) {
      const shown = review.sources[index];
      if (source.error || shown.error || source.copy !== shown.copy ||
          source.live !== shown.live || changed(shown.code, source.code) ||
          source.previous.scope !== shown.previous.scope ||
          source.previous.copy !== shown.previous.copy) {
        throw new Error('permissions: A linked notebook changed. Review it again.');
      }
      // Approving another source must not save a temporary edition.
      if (source.live) {
        continue;
      }
      const scope = source.active && source.previous.scope === 'caller'
        ? 'caller' : 'own';
      approvals.push({ link: source.link, copy: source.copy, code: source.code, scope });
    }
    if (!current()) {
      throw new Error('permissions: Reopen the review for this notebook.');
    }
    await execution(docs).save(true, approvals, current);
  }

  async function loadGroup(group, approved, current) {
    const [link] = group;
    const previous = await decision(docs, link).read();
    const info = {
      active: previous.scope === 'own' || previous.scope === 'caller',
      caller: previous.scope === 'caller', copy: previous.copy
    };
    if (!current()) {
      return;
    }
    // A source has one review even when the caller uses several names.
    info.link = link;
    for (const member of group) {
      status.set(member.id, info);
    }
    if (!info.active || !previous.copy) {
      following.delete(sourceKey(link));
      return;
    }
    const source = await inspect(link, previous, previous.copy);
    if (!current() || !source.active) {
      return;
    }
    info.update = source.update;
    info.live = source.live;
    if (!source.live) {
      following.delete(sourceKey(link));
    }
    const entries = definitions(source.version.items);
    for (const member of group) {
      linkedEntry(entries, member);
    }
    info.ready = true;
    for (const member of group) {
      try {
        if (member.role === 'calculation' && info.update) {
          // A receipt from the new program belongs to the pending edition.
          continue;
        }
        const value = await resolveMember(docs, member, source.version);
        if (!current()) {
          return;
        }
        if (member.role === 'function') {
          // Resolve every alias from the same edition.
          const code = source.live ? source.code : previous.code;
          const old = code.get(member.member);
          if (old?.role !== 'function' || old.name !== member.input) {
            continue;
          }
          value.text = old.text;
          value.allowCaller = info.caller;
        }
        grants.set(member.id, { copy: source.copy });
        approved.set(member.id, value);
      }
      catch (error) {
        info.error = member.name + ' · ' + error.message;
      }
    }
  }

  return {
    grants, status, inspect, reviewAll, approveAll, followEdits, advance,
    watches(copy) {
      return [...status.values(), ...following.values()].some(entry => entry.copy === copy);
    },
    stopFollowing() {
      following.clear();
    },
    clear() {
      grants.clear();
      status.clear();
    },
    async load(plan, current) {
      this.clear();
      const approved = new Map();
      const groups = [...providers(plan.members)];
      for (const key of following.keys()) {
        if (!groups.some(([link]) => sourceKey(link) === key)) {
          following.delete(key);
        }
      }
      const ambiguous = sharedAliases(groups);
      for (const group of groups) {
        const [link] = group;
        try {
          if (group.some(item => ambiguous.has(item.alias))) {
            throw new Error('permissions: Use a different name for each notebook.');
          }
          await loadGroup(group, approved, current);
        }
        catch (error) {
          if (current()) {
            following.delete(sourceKey(link));
            const info = status.get(link.id) ?? {};
            info.error = error.message;
            status.set(link.id, info);
          }
        }
        if (!current()) {
          return;
        }
      }
      plan.approved = approved;
    }
  };
}
