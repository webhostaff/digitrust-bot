'use strict';
/**
 * 🔭 Market Scout — searches every channel, group, bot and private chat of the
 * owner's Telegram account (Auto-Poster's API_ID / API_HASH / GRAM_SESSION) to
 * find cheap offers, new products, new methods and resale ideas. Lives in the
 * admin dashboard (/admin → 🔭 Scout). Read-only on Telegram.
 *
 * API (admin session required, mounted by services/dashboard):
 *   GET  /admin/api/scout/status            index stats + sync progress + settings
 *   GET  /admin/api/scout/search?q&type&days&priced&sort&p
 *   GET  /admin/api/scout/cheapest?q&days
 *   GET  /admin/api/scout/insights          trending · opportunities · new words · new methods
 *   GET  /admin/api/scout/chats
 *   POST /admin/api/scout/ask      {q, live}
 *   POST /admin/api/scout/sync
 *   POST /admin/api/scout/settings {private, bots, groups, channels, every_min}
 *   POST /admin/api/scout/chat     {id, enabled}
 */
const store = require('./store');
const sync = require('./sync');
const analyze = require('./analyze');
const ai = require('./ai');

let LOG = console;
let insightsCache = { at: 0, data: null };

function init({ logger } = {}) {
  LOG = logger || console;
  try { store.init(); sync.start(LOG); LOG.info && LOG.info('[scout] ready'); } catch (e) { LOG.warn && LOG.warn(`[scout] ${e.message}`); }
}

function linked() { try { return require('../autoPoster/gram').configured(); } catch (_) { return false; } }

function status() {
  const s = {};
  for (const k of Object.keys(store.DEFAULTS)) s[k] = store.get(k);
  return { linked: linked(), ai: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY),
    stats: store.stats(), sync: sync.status(), settings: s, watch: analyze.WATCH };
}

function mount(app, { isAdmin, json }) {
  const str = (v, n = 120) => String(v == null ? '' : v).slice(0, n);
  const handle = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(await fn(req)); } catch (e) { LOG.warn && LOG.warn(`[scout] ${req.path}: ${e.message}`); res.status(500).json({ error: e.message }); }
  };
  app.get('/admin/api/scout/status', handle(() => status()));
  app.get('/admin/api/scout/search', handle((req) => store.search({
    q: str(req.query.q), type: ['channel', 'group', 'bot', 'private'].includes(req.query.type) ? req.query.type : '',
    days: Math.min(365, parseInt(req.query.days, 10) || 0), priced: req.query.priced === '1',
    sort: ['new', 'cheap', 'best'].includes(req.query.sort) ? req.query.sort : 'best',
    limit: 40, offset: Math.max(0, parseInt(req.query.p, 10) || 0) * 40, chat: str(req.query.chat, 40),
  })));
  app.get('/admin/api/scout/cheapest', handle((req) => analyze.cheapest(str(req.query.q), { days: Math.min(365, parseInt(req.query.days, 10) || 30) })));
  app.get('/admin/api/scout/insights', handle((req) => {
    if (req.query.fresh !== '1' && insightsCache.data && Date.now() - insightsCache.at < 10 * 60000) return insightsCache.data;
    insightsCache = { at: Date.now(), data: analyze.insights() };
    return insightsCache.data;
  }));
  app.get('/admin/api/scout/chats', handle(() => ({ chats: store.chats() })));
  app.post('/admin/api/scout/ask', json, handle((req) => ai.ask(str(req.body && req.body.q, 500), { live: !(req.body && req.body.live === false) })));
  app.post('/admin/api/scout/sync', json, handle(() => { sync.syncAll({ reason: 'manual', logger: LOG }); return sync.status(); }));
  app.post('/admin/api/scout/settings', json, handle((req) => {
    const b = req.body || {};
    for (const k of ['private', 'bots', 'groups', 'channels']) if (k in b) store.set(k, b[k] ? '1' : '0');
    if ('every_min' in b) store.set('every_min', Math.max(10, Math.min(1440, parseInt(b.every_min, 10) || 30)));
    insightsCache = { at: 0, data: null };
    return status();
  }));
  app.post('/admin/api/scout/chat', json, handle((req) => {
    const b = req.body || {};
    store.setChatEnabled(str(b.id, 40), !!b.enabled);
    insightsCache = { at: 0, data: null };
    return { ok: true };
  }));
}

module.exports = { init, mount, status };
