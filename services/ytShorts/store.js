'use strict';
/**
 * YouTube Shorts — data layer (own tables, on the shop's database).
 *
 *   yt_settings  key/value settings + the OAuth refresh token
 *   yt_videos    one row per generated short (preview → uploaded / skipped / failed)
 *   yt_visits    customers who opened the bot from a YouTube link (/start yt)
 */
const db = require('../../database/db');

let subPricing = null;
try { subPricing = require('../../utils/subscriptionPricing'); } catch (_) { subPricing = null; }

const DEFAULTS = {
  auto: '0',            // daily schedule on/off
  mode: 'auto',         // auto = upload by itself · review = send to Telegram, upload on ✅
  times: '19:00',       // shop-local times, space separated
  lang: 'en',           // title / description / tags language
  images: '3',          // AI images per short (1–4)
  quality: 'high',      // image quality (low | medium | high)
  style: 'premium3d',   // art direction preset (services/ytShorts/prompts.js)
  privacy: 'public',    // public | unlisted | private
  per_video: '1',       // products per short (1 = one product, 3 = "top deals")
  logo: '1',            // show the product's own shop image (its logo) in the short
  spot_on: '1',         // 🌟 Gemini spotlight: its own short every day
  spot_time: '13:00',   // shop-local time of the spotlight short
  thumb: 'poster',      // poster = full AI poster thumbnail (with texts + real logo) · simple = drawn
  nasheed: 'off',       // off · random · <id> (services/ytShorts/audio.js)
  nasheed_vol: '0.9',
  voice: '1',           // 🎙 AI voice-over on the short
  tt_on: '1',           // also post to TikTok when it is connected
  tt_mode: 'inbox',     // inbox = draft in the TikTok app · direct = published by itself
};

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS yt_settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS yt_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot TEXT,                         -- 'YYYY-MM-DD HH:MM' for scheduled shorts, NULL for manual
      product_ids TEXT NOT NULL,         -- JSON array
      title TEXT, description TEXT, tags_json TEXT, comment TEXT,
      file_path TEXT, thumb_path TEXT,
      status TEXT NOT NULL,              -- rendering · ready · uploading · uploaded · skipped · failed
      video_id TEXT, privacy TEXT,
      thumb_status TEXT, comment_status TEXT, comment_tries INTEGER NOT NULL DEFAULT 0,
      next_check_at TEXT, error TEXT, image_source TEXT,
      created_at TEXT NOT NULL, uploaded_at TEXT);
    CREATE INDEX IF NOT EXISTS yt_videos_slot ON yt_videos(slot);
    CREATE TABLE IF NOT EXISTS yt_visits (user_id INTEGER PRIMARY KEY, first_at TEXT NOT NULL, starts INTEGER NOT NULL DEFAULT 1);
  `);
  for (const col of ['tt_status TEXT', 'tt_publish_id TEXT', 'tt_error TEXT']) {
    try { db.exec(`ALTER TABLE yt_videos ADD COLUMN ${col}`); } catch (_) { /* already there */ }
  }
}

// ── settings ─────────────────────────────────────────────────────────────────
function get(key) {
  const r = db.prepare('SELECT value FROM yt_settings WHERE key=?').get(key);
  return r ? r.value : (DEFAULTS[key] !== undefined ? DEFAULTS[key] : null);
}
function set(key, value) {
  if (value === null || value === undefined) db.prepare('DELETE FROM yt_settings WHERE key=?').run(key);
  else db.prepare('INSERT INTO yt_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
}

// ── products to feature ──────────────────────────────────────────────────────
/**
 * Product text as a viewer should read it. Titles in the shop carry Telegram
 * premium-emoji markers ("[emoji:5312057964494874871]GEMINI PRO …"), <tg-emoji>
 * tags and HTML — on YouTube they showed as raw numbers in the title and on
 * the video. V167.71: removed everywhere the shorts read a product.
 */
function plain(s) {
  return String(s == null ? '' : s)
    .replace(/<tg-emoji[^>]*>.*?<\/tg-emoji>/gis, '')
    .replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n')
    .trim();
}
function cols() {
  try { return new Set(db.prepare('PRAGMA table_info(products)').all().map((c) => c.name)); } catch (_) { return new Set(); }
}

/** Sellable products, least recently featured first (then best sellers). */
function candidates() {
  const c = cols();
  const where = ['is_active = 1'];
  if (c.has('sales_paused')) where.push('COALESCE(sales_paused,0) = 0');
  where.push(c.has('unlimited_stock')
    ? '(COALESCE(stock_quantity,0) > 0 OR COALESCE(unlimited_stock,0) = 1)'
    : 'COALESCE(stock_quantity,0) > 0');
  let rows = [];
  try { rows = db.prepare(`SELECT * FROM products WHERE ${where.join(' AND ')}`).all(); } catch (_) { rows = []; }

  const excluded = new Set(excludedIds());
  const last = lastFeaturedMap();
  const out = [];
  for (let p of rows) {
    if (excluded.has(p.id)) continue;
    if (subPricing && subPricing.applySubscriptionPricing) {
      try { p = subPricing.applySubscriptionPricing(p); } catch (_) { /* keep raw */ }
    }
    if (p.sub_expired || (p.time_limited && p.time_limited.expired)) continue;
    const price = Number(p.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    out.push({
      id: p.id, title: plain(p.title), price,
      description: plain(p.description).slice(0, 600),
      warranty: plain(p.warranty).slice(0, 120),
      sales: Number(p.sales_count || p.sold_count || 0),
      image: p.image_file_id || null,
      lastAt: last.get(p.id) || '',
    });
  }
  out.sort((a, b) => (a.lastAt || '').localeCompare(b.lastAt || '') || b.sales - a.sales || b.id - a.id);
  return out;
}

/** One product by id even without stock (the Gemini bot sells it, not the shop). */
function productById(id) {
  let p = null;
  try { p = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(id)); } catch (_) {}
  if (!p) return null;
  if (subPricing && subPricing.applySubscriptionPricing) { try { p = subPricing.applySubscriptionPricing(p); } catch (_) {} }
  return {
    id: p.id, title: plain(p.title), price: Number(p.price) || 0,
    description: plain(p.description).slice(0, 600), warranty: plain(p.warranty).slice(0, 120),
    sales: Number(p.sales_count || 0), image: p.image_file_id || null, active: Number(p.is_active) === 1,
    verif: Number(p.verif_linked) === 1, link: String(p.link_url || '').trim(),
  };
}

/** Products that can be the Gemini spotlight: linked to the Verif bot, or named Gemini. */
function spotCandidates() {
  let rows = [];
  try {
    const c = cols();
    const conds = ["LOWER(title) LIKE '%gemini%'"];
    if (c.has('verif_linked')) conds.push('COALESCE(verif_linked,0) = 1');
    rows = db.prepare(`SELECT id FROM products WHERE is_active = 1 AND (${conds.join(' OR ')}) ORDER BY ${c.has('verif_linked') ? 'COALESCE(verif_linked,0) DESC,' : ''} COALESCE(sales_count,0) DESC, id`).all();
  } catch (_) {}
  return rows.map((r) => productById(r.id)).filter(Boolean);
}
function spotProduct() {
  const pinned = Number(get('spot_product')) || 0;
  if (pinned) { const p = productById(pinned); if (p && p.active) return p; }
  return spotCandidates()[0] || null;
}

function pickProducts(n = 1) { return candidates().slice(0, Math.max(1, n)); }

function lastFeaturedMap() {
  const map = new Map();
  let rows = [];
  try { rows = db.prepare("SELECT product_ids, created_at FROM yt_videos WHERE status IN ('ready','uploading','uploaded') ORDER BY id").all(); } catch (_) {}
  for (const r of rows) {
    let ids = [];
    try { ids = JSON.parse(r.product_ids); } catch (_) {}
    for (const id of ids) map.set(Number(id), r.created_at);
  }
  return map;
}

function excludedIds() {
  try { return JSON.parse(get('excluded') || '[]').map(Number).filter(Boolean); } catch (_) { return []; }
}
function setExcluded(ids) { set('excluded', JSON.stringify([...new Set(ids.map(Number).filter(Boolean))])); }

function productsByIds(ids) {
  const all = new Map(candidates().map((p) => [p.id, p]));
  return ids.map((id) => all.get(Number(id))).filter(Boolean);
}

// ── videos ───────────────────────────────────────────────────────────────────
const VCOLS = new Set(['tt_status', 'tt_publish_id', 'tt_error', 'slot', 'title', 'description', 'tags_json', 'comment', 'file_path', 'thumb_path', 'status',
  'video_id', 'privacy', 'thumb_status', 'comment_status', 'comment_tries', 'next_check_at', 'error', 'image_source', 'uploaded_at']);

function addVideo(row) {
  const r = db.prepare(`INSERT INTO yt_videos(slot, product_ids, status, created_at) VALUES(?,?,?,?)`)
    .run(row.slot || null, JSON.stringify(row.product_ids || []), row.status || 'rendering', new Date().toISOString());
  return Number(r.lastInsertRowid);
}
function updateVideo(id, kw) {
  const keys = Object.keys(kw).filter((k) => VCOLS.has(k));
  if (!keys.length) return;
  db.prepare(`UPDATE yt_videos SET ${keys.map((k) => `${k}=?`).join(', ')} WHERE id=?`).run(...keys.map((k) => kw[k]), id);
}
function video(id) { return db.prepare('SELECT * FROM yt_videos WHERE id=?').get(id); }
function ttFollowUps() {
  return db.prepare(`SELECT * FROM yt_videos WHERE tt_status = 'processing' AND tt_publish_id IS NOT NULL`).all();
}
function slotTaken(slot) { return !!db.prepare('SELECT 1 FROM yt_videos WHERE slot=?').get(slot); }
function recent(limit = 10) { return db.prepare('SELECT * FROM yt_videos ORDER BY id DESC LIMIT ?').all(limit); }
function followUps() {
  return db.prepare(`SELECT * FROM yt_videos WHERE status='uploaded' AND video_id IS NOT NULL
                     AND (thumb_status='pending' OR comment_status='pending')
                     AND (next_check_at IS NULL OR next_check_at <= ?)`).all(new Date().toISOString());
}
function staleFiles(days = 3) {
  const cut = new Date(Date.now() - days * 86400000).toISOString();
  return db.prepare(`SELECT id, file_path, thumb_path FROM yt_videos
                     WHERE created_at < ? AND (file_path IS NOT NULL OR thumb_path IS NOT NULL)
                     AND status IN ('uploaded','skipped','failed')`).all(cut);
}

// ── visitors from YouTube ────────────────────────────────────────────────────
function recordVisit(userId) {
  try {
    db.prepare(`INSERT INTO yt_visits(user_id, first_at) VALUES(?,?)
                ON CONFLICT(user_id) DO UPDATE SET starts = starts + 1`).run(Number(userId), new Date().toISOString());
  } catch (_) { /* never block /start */ }
}
function visitStats() {
  const since = (d) => new Date(Date.now() - d * 86400000).toISOString();
  const q = (sql, ...a) => { try { return db.prepare(sql).get(...a) || {}; } catch (_) { return {}; } };
  const total = q('SELECT COUNT(*) n FROM yt_visits').n || 0;
  const week = q('SELECT COUNT(*) n FROM yt_visits WHERE first_at >= ?', since(7)).n || 0;
  const buyers = q(`SELECT COUNT(DISTINCT v.user_id) n, COALESCE(SUM(o.total_price),0) s FROM yt_visits v
                    JOIN orders o ON o.user_id = v.user_id AND o.status = 'delivered' AND datetime(o.created_at) >= datetime(v.first_at)`);
  return { total, week, buyers: buyers.n || 0, spent: Number(buyers.s || 0) };
}

module.exports = {
  plain,
  DEFAULTS, init, get, set, candidates, pickProducts, productsByIds, productById, spotCandidates, spotProduct, excludedIds, setExcluded,
  addVideo, updateVideo, video, slotTaken, ttFollowUps, recent, followUps, staleFiles, recordVisit, visitStats,
};
