'use strict';

/**
 * V168.06 — notification routing.
 *
 * The owner asked to keep SALES (orders, wallet top-ups, deliveries) in the main bot, and move the AUTOMATION
 * noise (auto-poster "ready to post", YouTube/TikTok shorts, AI / credit errors, autopilot summaries) out of it.
 *
 *   route (setting `notify_route`, default 'app'):
 *     'app'     → stored in the in-app Notifications feed only (nothing in any bot)
 *     'channel' → sent to the Telegram chat in `notify_channel_id` (set with /notifyhere)
 *     'main'    → sent to the admin DM in the main bot (the old behaviour)
 *     'off'     → dropped
 *
 * Only automation goes through here. Sales/orders/money keep using their own direct sends and notifyAdmin().
 */

const raw = require('../database/db');
const q = require('../database/queries');
const logger = require('../utils/logger');

let ready = false;
function ensure() {
  if (ready) return;
  raw.exec(`CREATE TABLE IF NOT EXISTS app_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT DEFAULT 'automation',
    title TEXT, body TEXT,
    meta TEXT,                         -- JSON: { approve: {kind,id}, link, ... }
    read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')))`);
  raw.exec('CREATE INDEX IF NOT EXISTS ix_app_notif ON app_notifications(read, id)');
  ready = true;
}

const route = () => String(q.getSetting('notify_route', 'app') || 'app');
function setRoute(v) { const ok = ['app', 'channel', 'main', 'off'].includes(v) ? v : 'app'; q.setSetting('notify_route', ok); return ok; }
const channelId = () => String(q.getSetting('notify_channel_id', '') || '').trim();
function setChannel(id) { q.setSetting('notify_channel_id', id ? String(id) : ''); return channelId(); }

const strip = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/**
 * Push an automation notification. `bot` is the main bot (used only for the 'main' / 'channel' routes).
 * opts: { title, body, text (whole HTML if no title/body split), buttons (telegram inline rows),
 *         meta (app action, e.g. { approve:{kind:'ap_item', id} }) }
 * Returns the resolved route.
 */
async function pushAutomation(bot, opts = {}) {
  ensure();
  const r = route();
  const title = opts.title || '';
  const body = opts.body != null ? opts.body : (opts.text || '');
  if (r === 'off') return 'off';
  if (r === 'app') {
    try { raw.prepare('INSERT INTO app_notifications (category, title, body, meta) VALUES (?,?,?,?)')
      .run(opts.category || 'automation', strip(title).slice(0, 200), strip(body).slice(0, 4000), opts.meta ? JSON.stringify(opts.meta) : null); } catch (e) { logger.warn(`[notify] store: ${e.message}`); }
    return 'app';
  }
  // channel / main → send through Telegram
  const text = title ? `${title}\n${body}` : body;
  const markup = opts.buttons && opts.buttons.length ? { inline_keyboard: opts.buttons } : undefined;
  const targets = r === 'channel' && channelId() ? [channelId()]
    : [...new Set([...(require('../config').adminIds || []).map(String), process.env.ADMIN_ID].filter(Boolean))];
  for (const t of targets) {
    try { await bot.sendMessage(t, text, { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true }); }
    catch (e) { logger.warn(`[notify] send ${t}: ${e.message}`); }
  }
  return r;
}

// ── app feed ──
function list({ limit = 50, unreadOnly = false } = {}) {
  ensure();
  return raw.prepare(`SELECT id, category, title, body, meta, read, created_at FROM app_notifications ${unreadOnly ? 'WHERE read=0' : ''} ORDER BY id DESC LIMIT ?`).all(Math.min(200, limit))
    .map((n) => ({ ...n, meta: n.meta ? safeJson(n.meta) : null }));
}
function unread() { ensure(); return raw.prepare('SELECT COUNT(*) n FROM app_notifications WHERE read=0').get().n; }
function markRead(id) { ensure(); raw.prepare('UPDATE app_notifications SET read=1 WHERE id=?').run(Number(id)); return { ok: true }; }
function markAllRead() { ensure(); raw.prepare('UPDATE app_notifications SET read=1 WHERE read=0').run(); return { ok: true, unread: 0 }; }
function clearRead() { ensure(); raw.prepare('DELETE FROM app_notifications WHERE read=1').run(); return { ok: true }; }
const safeJson = (s) => { try { return JSON.parse(s); } catch (_) { return null; } };

module.exports = { ensure, route, setRoute, channelId, setChannel, pushAutomation, list, unread, markRead, markAllRead, clearRead };
