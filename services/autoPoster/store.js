'use strict';
/**
 * Auto-Poster data layer — a JS port of POOST's store.py on the main bot's own
 * better-sqlite3 database. Three private tables (ap_settings, ap_groups,
 * ap_queue) hold the poster's state; best sellers are read straight from the
 * shop's products table (no external store API — this IS the store).
 *
 * Times are real-epoch ms; run_at is stored as UTC ISO and each queue row also
 * carries its shop-local day (local_day) so "posts per day" counts by the
 * owner's wall-clock, not UTC.
 */
const db = require('../../database/db');
const content = require('./content');

let subPricing = null;
try { subPricing = require('../../utils/subscriptionPricing'); } catch (_) { subPricing = null; }

const MIN_GAP_MIN = 90;

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ap_settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS ap_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, target TEXT NOT NULL UNIQUE,
      style TEXT NOT NULL DEFAULT 'bot', max_len INTEGER NOT NULL DEFAULT 0, mode TEXT NOT NULL DEFAULT 'auto',
      per_day INTEGER NOT NULL DEFAULT 2, start_h INTEGER NOT NULL DEFAULT 10, end_h INTEGER NOT NULL DEFAULT 23,
      enabled INTEGER NOT NULL DEFAULT 1, gap_min INTEGER NOT NULL DEFAULT 0, gap_max INTEGER NOT NULL DEFAULT 0,
      start_m INTEGER NOT NULL DEFAULT 0, end_m INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ap_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT, group_id INTEGER NOT NULL, run_at TEXT NOT NULL, local_day TEXT NOT NULL,
      text TEXT NOT NULL, entities_json TEXT, status TEXT NOT NULL DEFAULT 'planned', edited INTEGER NOT NULL DEFAULT 0,
      message_id INTEGER, error TEXT, created_at TEXT NOT NULL, sent_at TEXT);
    CREATE INDEX IF NOT EXISTS ap_q_due ON ap_queue(status, run_at);
  `);
}

// ── settings ──
function get(key, def = null) {
  const r = db.prepare('SELECT value FROM ap_settings WHERE key=?').get(key);
  return r ? r.value : def;
}
function set(key, value) {
  if (value === null || value === undefined) db.prepare('DELETE FROM ap_settings WHERE key=?').run(key);
  else db.prepare('INSERT INTO ap_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
}
function getJson(key, def) { try { const v = get(key); return v ? JSON.parse(v) : def; } catch (_) { return def; } }
// V168.11: the post's "Order: @…" handle. Use the store-bot @username the owner set; if none,
// fall back to the REAL bot username (saved at startup) instead of the literal "@bot".
function storeBot() {
  const set = get('store_bot', '');
  if (set) return set;
  let u = '';
  try { u = require('../agentMemory').getState('store_bot_username') || ''; } catch (_) {}
  if (!u) u = process.env.BOT_USERNAME || '';
  return u ? (u.startsWith('@') ? u : '@' + u) : '';
}

// ── best sellers (from the shop) ──
function bestSellers(limit = 40) {
  let rows = [];
  try {
    rows = db.prepare(`SELECT * FROM products WHERE is_active = 1 AND COALESCE(stock_quantity,0) > 0
                       ORDER BY COALESCE(sales_count,0) DESC, id DESC LIMIT ?`).all(limit);
  } catch (_) { rows = []; }
  const out = [];
  for (let p of rows) {
    const pe = p.premium_emoji_id || null;   // the shop's own per-product premium emoji
    if (subPricing && subPricing.applySubscriptionPricing) {
      try { p = subPricing.applySubscriptionPricing(p); } catch (_) { /* keep raw */ }
    }
    if (p.sub_expired || (p.time_limited && p.time_limited.expired)) continue;
    const price = Number(p.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    out.push({ id: p.id, title: p.title || '', price, pe });
  }
  return out;
}

/** Premium-emoji map for content generation: the shop's per-product premium
 * emoji (products.premium_emoji_id) reused automatically, with an optional
 * Auto-Poster override saved under premium_json. ⭐ is the placeholder char the
 * user client swaps for the real custom emoji. */
function premiumMap() {
  const map = {};
  for (const p of products()) {
    if (p.pe) map[`id:${p.id}`] = { ch: '⭐', doc: p.pe };
  }
  const override = getJson('premium_json', {});
  for (const k of Object.keys(override)) map[k] = override[k];
  return map;
}
// Cached best-sellers snapshot (refreshed by the scheduler), used for generation.
function products() { return getJson('products_json', []); }
function saveProducts(items) { set('products_json', JSON.stringify(items)); set('products_at', content.isoUtc(content.nowMs())); }

// ── groups ──
function groups() { return db.prepare('SELECT * FROM ap_groups ORDER BY id').all(); }
function group(gid) { return db.prepare('SELECT * FROM ap_groups WHERE id=?').get(gid); }
function addGroup(title, target) {
  db.prepare(`INSERT INTO ap_groups(title,target,created_at) VALUES(?,?,?)
              ON CONFLICT(target) DO UPDATE SET title=excluded.title`).run(title, target, content.isoUtc(content.nowMs()));
  return db.prepare('SELECT id FROM ap_groups WHERE target=?').get(target).id;
}
const GROUP_COLS = new Set(['style', 'max_len', 'mode', 'per_day', 'start_h', 'end_h', 'enabled', 'title', 'gap_min', 'gap_max', 'start_m', 'end_m']);
function updateGroup(gid, kw) {
  const sets = Object.keys(kw).filter((k) => GROUP_COLS.has(k));
  if (!sets.length) return;
  db.prepare(`UPDATE ap_groups SET ${sets.map((k) => `${k}=?`).join(', ')} WHERE id=?`).run(...sets.map((k) => kw[k]), gid);
}
function removeGroup(gid) {
  db.prepare("UPDATE ap_queue SET status='skipped' WHERE group_id=? AND status IN ('planned','waiting')").run(gid);
  db.prepare('DELETE FROM ap_groups WHERE id=?').run(gid);
}

// ── queue ──
function item(qid) {
  return db.prepare(`SELECT q.*, g.title, g.target, g.mode, g.max_len, g.style FROM ap_queue q
                     JOIN ap_groups g ON g.id=q.group_id WHERE q.id=?`).get(qid);
}
function upcoming(limit = 12, gid = null) {
  const sql = `SELECT q.*, g.title, g.mode FROM ap_queue q JOIN ap_groups g ON g.id=q.group_id
               WHERE q.status IN ('planned','waiting') ${gid ? 'AND q.group_id=? ' : ''}ORDER BY q.run_at LIMIT ?`;
  return gid ? db.prepare(sql).all(gid, limit) : db.prepare(sql).all(limit);
}
function published(gid, limit = 8) {
  return db.prepare("SELECT * FROM ap_queue WHERE group_id=? AND status='sent' ORDER BY sent_at DESC LIMIT ?").all(gid, limit);
}
function recentTexts(gid, n = 10) {
  return db.prepare('SELECT text FROM ap_queue WHERE group_id=? ORDER BY id DESC LIMIT ?').all(gid, n).map((r) => r.text);
}
function addItem(gid, runAtMs, text, entitiesJson = null, edited = 0) {
  const p = content.localParts(runAtMs);
  const localDay = `${p.y}-${String(p.mo + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const r = db.prepare(`INSERT INTO ap_queue(group_id,run_at,local_day,text,entities_json,edited,created_at)
                        VALUES(?,?,?,?,?,?,?)`).run(gid, content.isoUtc(runAtMs), localDay, text, entitiesJson, edited, content.isoUtc(content.nowMs()));
  return r.lastInsertRowid;
}
const ITEM_COLS = new Set(['text', 'entities_json', 'status', 'edited', 'message_id', 'error', 'sent_at', 'run_at']);
function setItem(qid, kw) {
  const sets = Object.keys(kw).filter((k) => ITEM_COLS.has(k));
  if (!sets.length) return;
  db.prepare(`UPDATE ap_queue SET ${sets.map((k) => `${k}=?`).join(', ')} WHERE id=?`).run(...sets.map((k) => kw[k]), qid);
}
/** One tap = one action: move only if still in from_status. */
function claim(qid, fromStatus, toStatus) {
  return db.prepare('UPDATE ap_queue SET status=? WHERE id=? AND status=?').run(toStatus, qid, fromStatus).changes === 1;
}
function due(nowIso) {
  return db.prepare(`SELECT q.*, g.title, g.target, g.mode, g.enabled FROM ap_queue q JOIN ap_groups g ON g.id=q.group_id
                     WHERE q.status='planned' AND q.run_at<=? ORDER BY q.run_at`).all(nowIso);
}
function countDay(gid, localDay) {
  return db.prepare(`SELECT COUNT(*) n FROM ap_queue WHERE group_id=? AND local_day=? AND status IN ('planned','waiting','sent')`).get(gid, localDay).n;
}
function nextFreeSlot(gid, nowMs) {
  let t = nowMs + 10 * 60000;
  const times = db.prepare(`SELECT run_at FROM ap_queue WHERE group_id=? AND status IN ('planned','waiting','sent')`).all(gid)
    .map((r) => Date.parse(r.run_at));
  let moved = true;
  while (moved) {
    moved = false;
    for (const x of times) {
      if (Math.abs(x - t) < MIN_GAP_MIN * 60000) { t = x + MIN_GAP_MIN * 60000; moved = true; }
    }
  }
  return t - (t % 60000);
}

// ── generation + planning ──
function makeText(g) {
  return content.generatePost(products(), {
    style: g.style, maxLen: Number(g.max_len || 0), handle: get('bio_handle', ''), bot: storeBot(),
    aliases: getJson('aliases_json', {}), avoid: recentTexts(g.id), premium: premiumMap(),
  });
}
function dayKey(ms) { const p = content.localParts(ms); return `${p.y}-${String(p.mo + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; }

/** Fill today and tomorrow up to each group's posts/day. Returns items added. */
function plan(nowMs, rng = Math.random) {
  if (!products().length) return 0;
  let added = 0;
  for (const g of groups()) {
    if (!g.enabled || Number(g.per_day || 0) <= 0) continue;
    const gmin = Number(g.gap_min || 0), gmax = Number(g.gap_max || 0);
    if (gmin > 0) { added += planGaps(g, nowMs, rng, gmin, gmax); continue; }
    for (const dMs of [nowMs, nowMs + content.DAY_MS]) {
      const localDay = dayKey(dMs);
      const have = countDay(g.id, localDay);
      const need = Number(g.per_day) - have;
      if (need <= 0) continue;
      const after = dayKey(dMs) === dayKey(nowMs) ? nowMs + 5 * 60000 : null;
      const sh = +g.start_h, eh = +g.end_h, sm = +(g.start_m || 0), em = +(g.end_m || 0);
      const w = content.windowMs(dMs, sh, sm, eh, em);
      const spanMin = Math.floor((w.end - w.start) / 60000);
      const gap = Math.max(5, Math.min(MIN_GAP_MIN, Math.floor(spanMin / Math.max(1, need + 1))));
      const existing = upcoming(1000, g.id).map((x) => Date.parse(x.run_at));
      for (const t of content.planTimes(dMs, need, sh, eh, rng, gap, after, sm, em)) {
        if (existing.some((x) => Math.abs(x - t) < gap * 60000)) continue;
        const text = makeText(g);
        if (text) { addItem(g.id, t, text); added += 1; existing.push(t); }
      }
    }
  }
  return added;
}

function planGaps(g, nowMs, rng, gmin, gmax) {
  let added = 0;
  for (const dMs of [nowMs, nowMs + content.DAY_MS]) {
    const localDay = dayKey(dMs);
    const have = countDay(g.id, localDay);
    const cap = Number(g.per_day || 0);
    if (cap && have >= cap) continue;
    const r = db.prepare(`SELECT MAX(run_at) m FROM ap_queue WHERE group_id=? AND status IN ('planned','waiting','sent') AND local_day<=?`).get(g.id, localDay);
    const last = r && r.m ? Date.parse(r.m) : null;
    let after;
    if (last && dayKey(last) === localDay) after = dayKey(dMs) === dayKey(nowMs) ? Math.max(nowMs + 5 * 60000, last) : last;
    else after = dayKey(dMs) === dayKey(nowMs) ? nowMs + 5 * 60000 : null;
    const times = content.planGaps(dMs, +g.start_h, +g.end_h, gmin, gmax, rng, after, cap ? (cap - have) : 0, last, +(g.start_m || 0), +(g.end_m || 0));
    for (const t of times) { const text = makeText(g); if (text) { addItem(g.id, t, text); added += 1; } }
  }
  return added;
}

/** New prices → rewrite the planned texts the owner did not edit. */
function refreshUnedited(rng = Math.random) {
  const rows = db.prepare("SELECT id, group_id FROM ap_queue WHERE status='planned' AND edited=0").all();
  let n = 0;
  for (const r of rows) {
    const g = group(r.group_id);
    if (g) { setItem(r.id, { text: makeText(g) }); n += 1; }
  }
  return n;
}

module.exports = {
  init, get, set, getJson, storeBot, bestSellers, premiumMap, products, saveProducts,
  groups, group, addGroup, updateGroup, removeGroup,
  item, upcoming, published, recentTexts, addItem, setItem, claim, due, countDay, nextFreeSlot,
  makeText, plan, refreshUnedited, MIN_GAP_MIN,
};
