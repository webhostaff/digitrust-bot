'use strict';
/**
 * 🔭 Market Scout — storage + search.
 *
 * Every message the owner's Telegram account can see (channels, groups, bots,
 * private chats) is copied into SQLite with a full-text index (FTS5), so the
 * dashboard can search, find the cheapest offer for a product, spot what is
 * new / trending and let the AI answer questions about it.
 */
const db = require('../../database/db');

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS scout_chats (
      id TEXT PRIMARY KEY, title TEXT, username TEXT, type TEXT,
      last_msg_id INTEGER DEFAULT 0, last_sync TEXT, enabled INTEGER DEFAULT 1, msgs INTEGER DEFAULT 0, error TEXT
    );
    CREATE TABLE IF NOT EXISTS scout_msgs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id TEXT NOT NULL, msg_id INTEGER NOT NULL, date INTEGER NOT NULL,
      text TEXT NOT NULL, views INTEGER, price REAL, link TEXT,
      UNIQUE(chat_id, msg_id)
    );
    CREATE INDEX IF NOT EXISTS idx_scout_msgs_date ON scout_msgs(date);
    CREATE INDEX IF NOT EXISTS idx_scout_msgs_chat ON scout_msgs(chat_id, date);
    CREATE VIRTUAL TABLE IF NOT EXISTS scout_fts USING fts5(text, content='scout_msgs', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
    CREATE TRIGGER IF NOT EXISTS scout_ai AFTER INSERT ON scout_msgs BEGIN
      INSERT INTO scout_fts(rowid, text) VALUES (new.id, new.text);
    END;
    CREATE TRIGGER IF NOT EXISTS scout_ad AFTER DELETE ON scout_msgs BEGIN
      INSERT INTO scout_fts(scout_fts, rowid, text) VALUES ('delete', old.id, old.text);
    END;
    CREATE TABLE IF NOT EXISTS scout_settings (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS scout_asks (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT, answer TEXT, at TEXT DEFAULT (datetime('now')));
  `);
}

const DEFAULTS = { private: '1', bots: '1', groups: '1', channels: '1', every_min: '30', first_days: '30', keep_days: '120' };
function get(k) { const r = db.prepare('SELECT v FROM scout_settings WHERE k = ?').get(k); return r ? r.v : (DEFAULTS[k] ?? null); }
function set(k, v) { db.prepare('INSERT INTO scout_settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').run(k, String(v)); }

// ── prices ───────────────────────────────────────────────────────────────────
// "$2.5", "2.5$", "2,5 usd", "3 USDT", "€4", "4 eur", "10 TND/DT" → USD (rough FX for € and TND)
const FX = { usd: 1, usdt: 1, '$': 1, eur: Number(process.env.SCOUT_EUR_USD || 1.08), '€': Number(process.env.SCOUT_EUR_USD || 1.08), tnd: Number(process.env.SCOUT_TND_USD || 0.32), dt: Number(process.env.SCOUT_TND_USD || 0.32) };
const PRICE_RE = /(?:(\$|€)\s?(\d{1,5}(?:[.,]\d{1,2})?))|(?:(\d{1,5}(?:[.,]\d{1,2})?)\s?(\$|€|usdt|usd|eur|tnd|dt)(?![a-z0-9]))/gi;
function prices(text) {
  const out = [];
  for (const m of String(text || '').matchAll(PRICE_RE)) {
    const cur = (m[1] || m[4] || '').toLowerCase();
    const n = parseFloat(String(m[2] || m[3]).replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0 || n > 20000) continue;
    out.push({ usd: Math.round(n * (FX[cur] || 1) * 100) / 100, raw: m[0], index: m.index });
  }
  return out;
}
const minPrice = (text) => { const p = prices(text); return p.length ? Math.min(...p.map((x) => x.usd)) : null; };

// ── writes ───────────────────────────────────────────────────────────────────
function upsertChat(c) {
  db.prepare(`INSERT INTO scout_chats (id, title, username, type) VALUES (@id, @title, @username, @type)
    ON CONFLICT(id) DO UPDATE SET title = excluded.title, username = excluded.username, type = excluded.type`).run(c);
}
const insMsg = () => db.prepare(`INSERT OR IGNORE INTO scout_msgs (chat_id, msg_id, date, text, views, price, link)
  VALUES (@chat_id, @msg_id, @date, @text, @views, @price, @link)`);
function saveMessages(chatId, rows) {
  if (!rows.length) return 0;
  const st = insMsg();
  let n = 0;
  db.transaction(() => { for (const r of rows) n += st.run({ views: null, link: '', ...r, chat_id: chatId, price: minPrice(r.text) }).changes; })();
  const top = Math.max(...rows.map((r) => r.msg_id));
  db.prepare(`UPDATE scout_chats SET last_msg_id = MAX(IFNULL(last_msg_id,0), ?), last_sync = datetime('now'), error = NULL,
    msgs = (SELECT COUNT(*) FROM scout_msgs WHERE chat_id = ?) WHERE id = ?`).run(top, chatId, chatId);
  return n;
}
function touchChat(id, error) {
  db.prepare(`UPDATE scout_chats SET last_sync = datetime('now'), error = ? WHERE id = ?`).run(error ? String(error).slice(0, 200) : null, id);
}
function prune() {
  const days = Math.max(7, Number(get('keep_days')) || 120);
  db.prepare('DELETE FROM scout_msgs WHERE date < ?').run(Math.floor(Date.now() / 1000) - days * 86400);
}

// ── reads ────────────────────────────────────────────────────────────────────
function chats() { return db.prepare('SELECT * FROM scout_chats ORDER BY msgs DESC, title').all(); }
function chat(id) { return db.prepare('SELECT * FROM scout_chats WHERE id = ?').get(String(id)); }
function setChatEnabled(id, on) { db.prepare('UPDATE scout_chats SET enabled = ? WHERE id = ?').run(on ? 1 : 0, String(id)); }
function stats() {
  const m = db.prepare('SELECT COUNT(*) n, MAX(date) last, SUM(price IS NOT NULL) priced FROM scout_msgs').get();
  const c = db.prepare('SELECT COUNT(*) n, SUM(enabled) on_, MAX(last_sync) last_sync, SUM(error IS NOT NULL) errors FROM scout_chats').get();
  const byType = db.prepare('SELECT type, COUNT(*) n FROM scout_chats GROUP BY type').all();
  return { messages: m.n, priced: m.priced || 0, newest: m.last, chats: c.n, enabled: c.on_ || 0, lastSync: c.last_sync, errors: c.errors || 0, byType };
}

/** Turn what the admin typed into a safe FTS5 query ("chatgpt plus" → "chatgpt"* AND "plus"*). */
function ftsQuery(q, mode = 'and') {
  const words = String(q || '').toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
  const uniq = [...new Set(words)].slice(0, 8);
  if (!uniq.length) return null;
  return uniq.map((w) => `"${w.replace(/"/g, '')}"*`).join(mode === 'or' ? ' OR ' : ' AND ');
}

/**
 * Search. opts: { q, type, days, priced, sort: 'new'|'cheap'|'best', limit, offset, chat }
 */
function search(opts = {}) {
  const { q = '', type = '', days = 0, priced = false, sort = 'best', limit = 50, offset = 0, chat: chatId = '', mode = 'and' } = opts;
  const where = ['c.enabled = 1'];
  const args = [];
  let from = 'scout_msgs m JOIN scout_chats c ON c.id = m.chat_id';
  const fq = ftsQuery(q, mode);
  if (q && !fq) return { rows: [], total: 0 };
  if (fq) { from = `scout_fts f JOIN scout_msgs m ON m.id = f.rowid JOIN scout_chats c ON c.id = m.chat_id`; where.push('scout_fts MATCH ?'); args.push(fq); }
  if (type) { where.push('c.type = ?'); args.push(type); }
  if (chatId) { where.push('c.id = ?'); args.push(String(chatId)); }
  if (days > 0) { where.push('m.date >= ?'); args.push(Math.floor(Date.now() / 1000) - days * 86400); }
  if (priced) where.push('m.price IS NOT NULL');
  const order = sort === 'cheap' ? 'm.price IS NULL, m.price ASC, m.date DESC'
    : sort === 'new' || !fq ? 'm.date DESC'
      : 'bm25(scout_fts) + (strftime(\'%s\',\'now\') - m.date) / 864000.0';     // relevance, a little bonus for recent
  const sel = `SELECT m.id, m.chat_id, m.msg_id, m.date, m.text, m.views, m.price, m.link, c.title, c.username, c.type
    ${fq ? `, snippet(scout_fts, 0, '[[', ']]', ' … ', 24) AS snip` : ''}`;
  const sql = `${sel} FROM ${from} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`;
  const rows = db.prepare(sql).all(...args, Math.min(200, limit), offset);
  const total = db.prepare(`SELECT COUNT(*) n FROM ${from} WHERE ${where.join(' AND ')}`).get(...args).n;
  return { rows, total };
}

module.exports = { init, get, set, DEFAULTS, prices, minPrice, upsertChat, saveMessages, touchChat, prune, chats, chat, setChatEnabled, stats, search, ftsQuery };
