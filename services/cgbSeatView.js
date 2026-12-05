'use strict';
/**
 * How a customer's seats are listed (main menu, 🔄 Renew, 📋 My seats).
 *
 * The old list was sorted by end date, OLDEST first, and seats that ended
 * months ago are still "active" in the table — so a customer with many seats
 * only saw long-finished seats marked "ends today", never the new ones, and
 * one button per seat went past Telegram's limit.
 *
 * Now: seats are classified (running · ending soon · waiting · ended), the
 * useful ones come first, lists are filtered (⏰ ending soon · 🟢 all running ·
 * 🆕 newest · 🔴 ended · 🔍 search) and paginated.
 */

const DAY = 86400000;

function daysUntil(end, today) {
  if (!end) return null;
  return Math.round((new Date(`${String(end).slice(0, 10)}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)) / DAY);
}

/** { kind: 'soon'|'running'|'waiting'|'ended', left } */
function classify(sub, today) {
  const left = daysUntil(sub.end_date, today);
  if (String(sub.status || 'pending') !== 'active') return { kind: 'waiting', left };
  if (left !== null && left < 0) return { kind: 'ended', left };
  if (left !== null && left <= 7) return { kind: 'soon', left };
  return { kind: 'running', left };
}

const icon = (c) => (c.kind === 'ended' ? '🔴' : c.kind === 'waiting' ? '⏳' : c.left !== null && c.left <= 3 ? '🟠' : '🟢');
function when(c) {
  if (c.kind === 'waiting') return 'waiting for activation';
  if (c.left === null) return 'no end date';
  if (c.left < 0) return `ended ${-c.left} day${c.left === -1 ? '' : 's'} ago`;
  if (c.left === 0) return 'ends today';
  return `${c.left} day${c.left === 1 ? '' : 's'} left`;
}

/** Most useful first: ending soonest (not ended), then waiting, then the rest running, then ended (latest first). */
function ordered(subs, today) {
  const rank = { soon: 0, waiting: 1, running: 2, ended: 3 };
  return subs.map((s) => ({ s, c: classify(s, today) })).sort((a, b) =>
    rank[a.c.kind] - rank[b.c.kind]
    || (a.c.kind === 'ended' ? (b.c.left ?? 0) - (a.c.left ?? 0) : (a.c.left ?? 9e9) - (b.c.left ?? 9e9))
    || b.s.id - a.s.id);
}

function counts(subs, today) {
  const n = { soon: 0, running: 0, waiting: 0, ended: 0 };
  for (const s of subs) n[classify(s, today).kind]++;
  return n;
}

/**
 * filter: 's' ending soon (≤ 7 days, not ended) · 'a' all running (not ended) · 'n' newest first
 *         'e' ended · 'q' search (q = part of the e-mail)
 */
function filtered(subs, today, filter, q = '') {
  let rows = ordered(subs, today);
  if (filter === 's') rows = rows.filter((r) => r.c.kind === 'soon');
  else if (filter === 'a') rows = rows.filter((r) => r.c.kind !== 'ended');
  else if (filter === 'e') rows = rows.filter((r) => r.c.kind === 'ended');
  else if (filter === 'n') rows = rows.slice().sort((a, b) => b.s.id - a.s.id);
  else if (filter === 'q') {
    const words = String(q).toLowerCase().split(/[\s,;]+/).filter(Boolean);
    rows = rows.filter((r) => words.some((w) => String(r.s.email || '').toLowerCase().includes(w)));
  }
  return rows;
}

function paginate(rows, page, per = 8) {
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const p = Math.min(Math.max(0, Number(page) || 0), pages - 1);
  return { items: rows.slice(p * per, p * per + per), page: p, pages, total: rows.length };
}

/** Default tab: renew → ending soon when there are any, else all running; details → all running. */
function defaultFilter(subs, today, action) {
  const n = counts(subs, today);
  if (action === 'renew' && n.soon) return 's';
  if (n.soon + n.running + n.waiting) return 'a';
  return 'e';
}

module.exports = { classify, ordered, counts, filtered, paginate, defaultFilter, icon, when, daysUntil };
