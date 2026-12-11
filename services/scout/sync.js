'use strict';
/**
 * 🔭 Scout sync — reads the owner's Telegram account (the same API_ID / API_HASH /
 * GRAM_SESSION the Auto-Poster uses) and copies new messages into the index.
 *
 *   • every dialog: channels, groups, bots, private chats (each kind can be off)
 *   • first time a chat is seen: the last SCOUT_FIRST (200) messages of the last
 *     `first_days` days; after that only messages newer than the last one stored
 *   • a bot's inline buttons are kept too (bot catalogues put prices there)
 *   • one chat every ~1.2 s, FloodWait respected → no risk for the account
 *   • read-only: it never sends, never marks anything as read
 */
const store = require('./store');

let running = null;
let progress = { state: 'idle', done: 0, total: 0, added: 0, current: '', startedAt: null, endedAt: null, error: null };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function gram() { return require('../autoPoster/gram'); }

function kindOf(ent) {
  const cls = ent && ent.className;
  if (cls === 'Channel') return ent.broadcast ? 'channel' : 'group';
  if (cls === 'Chat' || cls === 'ChatForbidden') return 'group';
  if (cls === 'User') return ent.bot ? 'bot' : 'private';
  return 'other';
}
const allowed = (type) => ({ channel: 'channels', group: 'groups', bot: 'bots', private: 'private' })[type];

function linkFor(ent, type, msgId) {
  if (ent && ent.username) return type === 'channel' || type === 'group' ? `https://t.me/${ent.username}/${msgId}` : `https://t.me/${ent.username}`;
  if (ent && ent.className === 'Channel') return `https://t.me/c/${String(ent.id)}/${msgId}`;
  return '';
}

/** Text of a message + the labels of its buttons (bots put "ChatGPT Plus — 3$" there). */
function textOf(m) {
  let t = String(m.message || '');
  const rows = m.replyMarkup && m.replyMarkup.rows;
  if (rows && rows.length) {
    const btns = [];
    for (const r of rows) for (const b of (r.buttons || [])) if (b.text) btns.push(b.text);
    if (btns.length) t += `\n[buttons] ${btns.join(' | ')}`;
  }
  if (!t.trim() && m.media && m.media.document && m.media.document.attributes) {
    const fn = m.media.document.attributes.find((a) => a.fileName);
    if (fn) t = `[file] ${fn.fileName}`;
  }
  return t.trim().slice(0, 4000);
}

async function syncOne(cl, d, opts) {
  const ent = d.entity;
  const id = String(d.id);
  const type = kindOf(ent);
  if (type === 'other') return 0;
  const title = d.title || (ent && (ent.title || [ent.firstName, ent.lastName].filter(Boolean).join(' '))) || id;
  store.upsertChat({ id, title: String(title).slice(0, 120), username: ent && ent.username ? ent.username : null, type });
  const row = store.chat(id);
  if (!row.enabled || store.get(allowed(type)) !== '1') return 0;

  const first = !row.last_msg_id;
  const since = Math.floor(Date.now() / 1000) - Math.max(1, Number(store.get('first_days')) || 30) * 86400;
  const params = first ? { limit: Number(process.env.SCOUT_FIRST || 200) } : { limit: 300, minId: row.last_msg_id };
  if (d.message && !first && Number(d.message.id) <= row.last_msg_id) { store.touchChat(id, null); return 0; }   // nothing new
  const msgs = await cl.getMessages(ent, params);
  const rows = [];
  for (const m of msgs || []) {
    if (!m || m.className !== 'Message') continue;
    if (first && m.date < since) continue;
    if (m.out && type !== 'private') continue;                 // my own posts in channels/groups: not market data
    const text = textOf(m);
    if (text.length < 3) continue;
    rows.push({ msg_id: Number(m.id), date: Number(m.date), text, views: m.views != null ? Number(m.views) : null, link: linkFor(ent, type, m.id) });
  }
  if (!rows.length) { store.touchChat(id, null); return 0; }
  return store.saveMessages(id, rows);
}

/** One full pass over the account. Safe to call while another runs (returns that one). */
function syncAll({ reason = 'schedule', logger = console } = {}) {
  if (running) return running;
  running = (async () => {
    progress = { state: 'running', done: 0, total: 0, added: 0, current: '', startedAt: new Date().toISOString(), endedAt: null, error: null, reason };
    try {
      const g = gram();
      if (!g.configured()) throw new Error('the Telegram account is not linked (API_ID / API_HASH / GRAM_SESSION in Railway)');
      const cl = await g.ensure();
      const dialogs = await cl.getDialogs({ limit: Number(process.env.SCOUT_MAX_CHATS || 500) });
      progress.total = dialogs.length;
      for (const d of dialogs) {
        progress.current = d.title || String(d.id);
        try {
          progress.added += await syncOne(cl, d, {});
        } catch (e) {
          const wait = g.floodSeconds(e);
          if (wait && wait < 900) { logger.warn && logger.warn(`[scout] flood wait ${wait}s`); await sleep((wait + 1) * 1000); }
          else { try { store.touchChat(String(d.id), e.errorMessage || e.message); } catch (_) {} }
        }
        progress.done++;
        await sleep(Number(process.env.SCOUT_PACE_MS || 1200));
      }
      store.prune();
      progress.state = 'done';
    } catch (e) {
      progress.state = 'error'; progress.error = e.message;
      logger.warn && logger.warn(`[scout] sync failed: ${e.message}`);
    } finally {
      progress.endedAt = new Date().toISOString(); progress.current = '';
      running = null;
    }
    return progress;
  })();
  return running;
}

let timer = null;
function start(logger = console) {
  if (timer) return;
  const tick = () => {
    try {
      if (!gram().configured()) return;
      const every = Math.max(10, Number(store.get('every_min')) || 30) * 60000;
      const last = progress.endedAt ? Date.parse(progress.endedAt) : 0;
      if (!running && Date.now() - last >= every) syncAll({ reason: 'schedule', logger });
    } catch (_) {}
  };
  setTimeout(tick, 90 * 1000).unref?.();                     // first pass 1.5 min after boot
  timer = setInterval(tick, 60 * 1000); timer.unref?.();
}

module.exports = { syncAll, start, status: () => ({ ...progress, running: !!running }), kindOf, textOf, linkFor };
