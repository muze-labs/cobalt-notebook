import { readers } from './library.mjs';

export const start = '2026-12-15';
export const labels = {
  title: 'Title', topic: 'Topic', summary: 'Summary', example: 'Worked example'
};

export function defaults() {
  return {
    General: { months: 6, title: true, topic: true, summary: true, example: false },
    Engineering: { months: 6, title: true, topic: true, summary: true, example: true },
    Design: { months: 3, title: true, topic: true, summary: false, example: true },
    Team: { months: 12, title: true, topic: true, summary: true, example: false }
  };
}

// A review on 31 August falls due on the last day of February.
export function later(day, months) {
  const [year, month, date] = day.split('-').map(Number);
  const end = new Date(Date.UTC(year, month + months, 0));
  end.setUTCDate(Math.min(date, end.getUTCDate()));
  return end.toISOString().slice(0, 10);
}

export function displayDate(day) {
  return new Date(day).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

export function assess(item, rules, today) {
  const profile = item.topic || 'General';
  const rule = rules[profile];
  const checks = [];
  for (const [key, label] of Object.entries(labels)) {
    if (rule[key]) {
      checks.push({ label, met: !!item[key]?.trim() });
    }
  }
  const last = item.reviews[0];
  const due = last && later(last.day, rule.months);
  const fresh = !!due && due > today;
  const interval = rule.months === 1 ? 'month' : rule.months + ' months';
  checks.push({ label: 'Review every ' + interval, met: fresh });
  const points = checks.filter(check => check.met).length;
  const score = Math.round(points * 100 / checks.length);
  let reason = '';
  if (!fresh) {
    if (due) {
      reason = 'Due ' + displayDate(due);
    }
    else {
      reason = item.history.some(step => step.reviews.length)
        ? 'Edited since review' : 'First review';
    }
  }
  const missing = checks.find(check => !check.met);
  if (!reason && missing) {
    reason = 'Missing ' + missing.label.toLowerCase();
  }
  const reviewers = item.reviews.filter(r => later(r.day, rule.months) > today)
    .map(r => r.by);
  return { ...item, profile, checks, score, due, fresh, reason, reviewers };
}

function words(text) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

// Coverage dominates. Within a band prefer a title match, then quality.
export function search(items, query) {
  const terms = [...new Set(words(query))];
  const matches = [];
  for (const item of items) {
    const title = words(item.title);
    const all = [...title, ...words([item.summary, item.body, item.topic,
      item.example, item.author].join(' '))];
    const count = list => terms.filter(term =>
      list.some(word => word.startsWith(term))).length;
    const hits = count(all);
    if (!terms.length || hits) {
      matches.push({ item, hits, inTitle: count(title) });
    }
  }
  return matches.sort((a, b) => b.hits - a.hits || b.inTitle - a.inTitle ||
    b.item.score - a.item.score || b.item.added.localeCompare(a.item.added))
    .map(match => match.item);
}

export function worklist(items, reader, deferred, today) {
  return items.filter(item => item.reason &&
    !item.reviewers.includes(reader) &&
    (item.topic === readers[reader].topic || item.author === reader) &&
    !(deferred[item.revision] > today))
    .sort((a, b) => Number(a.fresh) - Number(b.fresh) ||
      (a.due ?? a.added).localeCompare(b.due ?? b.added) ||
      a.title.localeCompare(b.title))
    .slice(0, 10);
}
