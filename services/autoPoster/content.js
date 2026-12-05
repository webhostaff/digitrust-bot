'use strict';
/**
 * Auto-Poster content engine — a faithful JS port of POOST's content.py.
 *
 * Pure functions (no Telegram, no DB) so they can be unit-tested alone:
 *   · post generation from the store's best sellers, a different layout each time
 *   · per-group rules: link style (bot @name vs "Check Bio: @handle"), char limit
 *   · time planning (fixed posts/day spread over hours, or a random gap rhythm)
 *   · clock parsing (10 23 · 9:30 22:45 · 9am 11pm · 23 1 overnight · full)
 *
 * Times are handled in the shop's wall-clock using a fixed UTC offset
 * (AP_TZ_OFFSET_MIN, default +60 = Africa/Tunis, which has no DST). run_at values
 * are stored as real UTC ISO strings and compared in real epoch; the offset is
 * only used to place posting windows and to format times for display.
 */

const DAY_MS = 86400000;

function offsetMin() {
  const v = parseInt(process.env.AP_TZ_OFFSET_MIN, 10);
  return Number.isFinite(v) ? v : 60;
}

// Real epoch (ms) → shop wall-clock parts.
function localParts(ms) {
  const d = new Date(ms + offsetMin() * 60000);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(),
           hh: d.getUTCHours(), mm: d.getUTCMinutes(), dow: d.getUTCDay() };
}
// Shop-local midnight of the day that contains `ms` → real epoch (ms).
function localMidnight(ms) {
  const p = localParts(ms);
  return Date.UTC(p.y, p.mo, p.d, 0, 0, 0) - offsetMin() * 60000;
}
function nowMs() { return Date.now(); }
function isoUtc(ms) { return new Date(ms).toISOString(); }

// ── products ────────────────────────────────────────────────────────────────
const ICONS = [
  [/gmail|google/i, '📧'], [/adobe/i, '🎨'], [/canva/i, '🎨'], [/gemini/i, '✨'],
  [/chat ?gpt|openai/i, '🤖'], [/capcut/i, '🎬'], [/netflix/i, '🎬'], [/spotify/i, '🎵'],
  [/youtube/i, '▶️'], [/muse/i, '🛡'], [/midjourney/i, '🖼'], [/perplexity/i, '🔎'],
  [/claude/i, '🧠'], [/office|microsoft/i, '💼'], [/vpn/i, '🔐'],
];
function iconFor(title) {
  const t = String(title || '');
  for (const [re, ic] of ICONS) if (re.test(t)) return ic;
  return '✅';
}

function shortName(title, aliases) {
  const raw = String(title || '');
  if (aliases && aliases[raw] && String(aliases[raw]).trim()) return String(aliases[raw]).trim();
  let t = raw.replace(/\[emoji:\d+\]/g, '');
  // strip emoji / symbols
  t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '');
  t = t.replace(/\s+[—–-]\s+\d+\s+days?$/i, '');     // "— 2 days"
  t = t.replace(/\s*\(.*?\)\s*/g, ' ');
  t = t.replace(/\s+/g, ' ').replace(/^[\s\-–—|·]+|[\s\-–—|·]+$/g, '');
  return t.slice(0, 28).replace(/\s+$/, '');
}

function money(v) {
  const x = Number(v);
  if (!Number.isFinite(x)) return '';
  let s = x.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `$${s}`;
}

function premiumIcon(product, premium) {
  if (!premium) return null;
  const e = premium[`id:${product.id}`];
  return (e && e.doc) ? { ch: e.ch || '⭐', doc: parseInt(e.doc, 10) } : null;
}

// ── layouts ───────────────────────────────────────────────────────────────────
const HEADERS_BIO = ['🔥 Best prices today', '✨ Private accounts', '💎 Premium accounts', '🛒 In stock now', '⚡️ Instant delivery', '🎯 Hot deals', ''];
const FOOTERS_BIO = ['Check Bio: {h}', '👉 Check Bio: {h}', '📩 Check Bio: {h}', '🔗 Check Bio: {h}'];
const HEADERS_BOT = ["🔥 Today's best sellers", '💎 Premium accounts — instant delivery', '🛒 Fresh stock, best prices', '⚡️ Delivered in seconds', '✨ Top picks this week', '🎯 Deals of the day'];
const TAGS_BOT = ['✅ Instant delivery · 💳 Crypto / Binance Pay', '🔒 Private accounts · ⚡️ Automatic delivery', '💬 Support 24/7 · ✅ Warranty', '🚀 Order in 30 seconds', ''];
const FOOTERS_BOT = ['🤖 Order: {b}', '🛒 Buy now: {b}', '👉 {b}', '📲 Open the bot: {b}'];

function fmt(tpl, map) { return tpl.replace(/\{(\w)\}/g, (_, k) => map[k] != null ? map[k] : ''); }

function lines(products, aliases, withIcon, premium) {
  const out = [];
  for (const p of products) {
    const name = shortName(p.title, aliases);
    if (!name) continue;
    const pe = premiumIcon(p, premium);
    if (pe && withIcon) out.push(`${pe.ch} ${name} ${money(p.price)}`.trim());
    else out.push(`${withIcon ? iconFor(p.title) + ' ' : ''}${name} ${money(p.price)}`.trim());
  }
  return out;
}

/** Drop product lines (never the header or footer) until the text fits max_len. */
function fit(text, parts, maxLen, keepLast = true) {
  if (!maxLen || text.length <= maxLen) return text;
  parts = parts.slice();
  const footer = keepLast ? parts[parts.length - 1] : null;
  while (parts.join('\n').length > maxLen && parts.length > 2) {
    let idx = null;
    for (let i = parts.length - 2; i > 0; i--) { if (/\$\d/.test(parts[i])) { idx = i; break; } }
    if (idx === null) idx = parts.length - 2;
    parts.splice(idx, 1);
  }
  let out = parts.join('\n').replace(/\n\n\n/g, '\n\n');
  if (out.length > maxLen && footer != null) out = footer.slice(0, maxLen);
  return out.slice(0, maxLen);
}

function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
function choice(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function shuffle(rng, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

/**
 * One post. Best sellers first, a rotating subset and layout; never longer than
 * max_len (0 = no limit). `avoid`: recent texts of that group.
 */
function generatePost(products, { style = 'bot', maxLen = 0, handle = '', bot = '', aliases = null, rng = Math.random, avoid = null, top = 8, premium = null } = {}) {
  const pool = products.slice(0, Math.max(1, top));
  if (!pool.length) return '';
  const avoidSet = new Set(avoid || []);
  let best = '';
  for (let attempt = 0; attempt < 12; attempt++) {
    const k = randInt(rng, Math.min(4, pool.length), Math.min(7, pool.length));
    const head = pool.slice(0, 2);
    const rest = shuffle(rng, pool.slice(2));
    let chosen = head.concat(rest).slice(0, k);
    if (rng() < 0.35) chosen = shuffle(rng, chosen.slice());
    let parts;
    if (style === 'bio') {
      const header = choice(rng, HEADERS_BIO);
      const footer = fmt(choice(rng, FOOTERS_BIO), { h: handle || '@support' });
      const body = lines(chosen, aliases, rng() < 0.85, premium);
      parts = (header ? [header] : []).concat(body).concat([footer]);
    } else {
      const header = choice(rng, HEADERS_BOT);
      const tag = choice(rng, TAGS_BOT);
      const footer = fmt(choice(rng, FOOTERS_BOT), { b: bot || '@bot' });
      const body = lines(chosen, aliases, true, premium);
      parts = [header, ''].concat(body).concat(tag ? ['', tag] : []).concat(['', footer]);
    }
    const text = fit(parts.join('\n'), parts, maxLen, true);
    if (text && !avoidSet.has(text)) return text;
    best = best || text;
  }
  return best;
}

// ── clock helpers (minutes, AM/PM, FULL DAY) ──────────────────────────────────
/** {startMs, endMs} real-epoch window for `dayMs` and the given wall-clock hours. */
function windowMs(dayMs, sh, sm, eh, em) {
  const base = localMidnight(dayMs);
  const s = sh * 60 + sm, e = eh * 60 + em;
  const start = base + (s % 1440) * 60000;
  let end;
  if (e >= 1440 && s < 1440) end = base + 1439 * 60000;        // 24:00 → 23:59
  else if (e <= s) end = base + (e % 1440) * 60000 + DAY_MS;   // crosses midnight
  else end = base + e * 60000;
  return { start, end };
}

function fmt12(h, m = 0) {
  h = ((h % 24) + 24) % 24; m = parseInt(m, 10) || 0;
  return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

function fmtWindow(sh, sm, eh, em) {
  sh = +sh; sm = +sm || 0; eh = +eh; em = +em || 0;
  if (sh * 60 + sm === 0 && eh * 60 + em >= 1440) return '🌍 FULL DAY (12:00 AM – 11:59 PM)';
  return `${fmt12(sh, sm)} → ${fmt12(eh, em)}` + (eh * 60 + em <= sh * 60 + sm ? ' (next day)' : '');
}

function parseClock(tok) {
  const m = String(tok).trim().toLowerCase().match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10); const mi = parseInt(m[2] || '0', 10); const ap = m[3];
  if (mi > 59) return null;
  if (ap) { if (!(h >= 1 && h <= 12)) return null; h = (h % 12) + (ap === 'pm' ? 12 : 0); }
  else if (h > 24 || (h === 24 && mi)) return null;
  return [h, mi];
}

function parseWindow(text) {
  let t = String(text || '').trim().toLowerCase();
  if (['full', 'full day', 'fullday', 'all', 'all day', '24h', '24/24', '24', 'day'].includes(t)) return [0, 0, 24, 0];
  t = t.replace(/\s*(?:-|–|—|to)\s*/g, ' ').replace(/(\d)\s+(am|pm)\b/g, '$1$2');
  const parts = t.split(/\s+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const a = parseClock(parts[0]), b = parseClock(parts[1]);
  if (!a || !b || a[0] * 60 + a[1] === b[0] * 60 + b[1]) return null;
  return [a[0], a[1], b[0], b[1]];
}

// ── timing ────────────────────────────────────────────────────────────────────
/** `count` real-epoch times on `dayMs` between the hours, at least minGap apart. */
function planTimes(dayMs, count, startH, endH, rng, minGapMin = 90, after = null, startM = 0, endM = 0) {
  if (count <= 0 || endH * 60 + endM === startH * 60 + startM) return [];
  let { start, end } = windowMs(dayMs, startH, startM, endH, endM);
  if (after && after > start) start = after;
  const spanMin = (end - start) / 60000;
  if (spanMin <= 0) return [];
  count = Math.min(count, Math.max(1, Math.floor(spanMin / Math.max(1, minGapMin)) + 1));
  const slot = spanMin / count;
  let out = [];
  for (let i = 0; i < count; i++) {
    const lo = i * slot;
    const hi = (i + 1) * slot - (i < count - 1 ? minGapMin : 0) * 0.5;
    const mm = lo + rng() * (Math.max(lo, hi) - lo);
    out.push(start + Math.round(mm) * 60000);
  }
  out.sort((a, b) => a - b);
  for (let i = 1; i < out.length; i++) {
    if ((out[i] - out[i - 1]) < minGapMin * 60000) out[i] = out[i - 1] + minGapMin * 60000;
  }
  return out.filter((t) => t <= end).map((t) => t - (t % 60000));  // zero the seconds
}

/** Times on `dayMs`, each a random gap of gapMin..gapMax after the previous one. */
function planGaps(dayMs, startH, endH, gapMin, gapMax, rng, after = null, cap = 0, last = null, startM = 0, endM = 0) {
  if (gapMin <= 0 || endH * 60 + endM === startH * 60 + startM) return [];
  gapMax = Math.max(gapMin, gapMax);
  const { start, end } = windowMs(dayMs, startH, startM, endH, endM);
  let t = start + rng() * gapMin * 60000;
  if (after && t < after) t = after + rng() * 5 * 60000;
  if (last && t < last + gapMin * 60000) t = last + (gapMin + rng() * (gapMax - gapMin)) * 60000;
  const out = [];
  while (t <= end && (!cap || out.length < cap)) {
    out.push(t - (t % 60000));
    t = t + (gapMin + rng() * (gapMax - gapMin)) * 60000;
  }
  return out;
}

module.exports = {
  DAY_MS, offsetMin, localParts, localMidnight, nowMs, isoUtc,
  iconFor, shortName, money, premiumIcon, generatePost, fit,
  windowMs, fmt12, fmtWindow, parseClock, parseWindow, planTimes, planGaps,
  choice, shuffle, randInt,
};
