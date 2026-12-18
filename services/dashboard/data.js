'use strict';
/**
 * 🖥 Dashboard — read-only queries. Nothing here writes to the shop.
 * Dates are grouped in shop time (AP_TZ_OFFSET_MIN, default Tunis +60).
 * Delivered content (accounts, passwords, links) is NEVER returned.
 */
const db = require('../../database/db');

const OFF = () => { const v = parseInt(process.env.AP_TZ_OFFSET_MIN, 10); return Number.isFinite(v) ? v : 60; };
const SOLD = "('paid','delivered')";
// V168.08: the owner's own purchases ("not counted" buyers) are kept out of
// every sales / revenue / profit figure. Guarded so an old base without the
// column still answers (the subquery is just empty then).
const EXCL = "o.user_id NOT IN (SELECT telegram_id FROM users WHERE not_counted=1)";
const has = (t) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t);
const safe = (fn, dflt) => { try { return fn(); } catch (_) { return dflt; } };
const sqlTime = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
const LOCAL = () => `datetime(o.created_at, '+${OFF()} minutes')`;

/** The indexes these screens need (orders had none on customer, product, date or status). */
function ensureIndexes() {
  const idx = [
    'CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_orders_product ON orders(product_id)',
    'CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at)',
    'CREATE INDEX IF NOT EXISTS idx_items_order ON product_items(order_id)',
    'CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_tx_type_created ON transactions(type, created_at)',
    'CREATE INDEX IF NOT EXISTS idx_tx_order ON transactions(order_id)',
    'CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at)',
  ];
  for (const q of idx) { try { db.exec(q); } catch (_) { /* table/column missing on an old base */ } }
}
ensureIndexes();

/** Parse a YYYY-MM-DD day to its shop-midnight ms, or null. */
function parseDay(s, off) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const p = s.split('-').map(Number);
  const ms = Date.UTC(p[0], p[1] - 1, p[2]) - off;
  return isFinite(ms) ? ms : null;
}

/** Range window (UTC, SQLite format) for today / yesterday / 7d / 30d / 90d / custom, in shop time.
 *  Returns from/to (to=null means "up to now") plus the matching previous window prevFrom/prevTo. */
function rangeOf(r) {
  const off = OFF() * 60000;
  const DAY = 86400000;
  const local = new Date(Date.now() + off);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - off;
  // custom:YYYY-MM-DD:YYYY-MM-DD  (inclusive both ends)
  if (typeof r === 'string' && r.indexOf('custom:') === 0) {
    const parts = r.split(':');
    const a = parseDay(parts[1], off), b = parseDay(parts[2], off);
    if (a != null && b != null) {
      const lo = Math.min(a, b), hi = Math.max(a, b) + DAY, span = hi - lo;
      return { key: r, days: Math.max(1, Math.round(span / DAY)), from: sqlTime(lo), to: sqlTime(hi), prevFrom: sqlTime(lo - span), prevTo: sqlTime(lo), fromMs: lo, custom: true };
    }
  }
  if (r === 'yesterday') {
    const from = midnight - DAY;
    return { key: 'yesterday', days: 1, from: sqlTime(from), to: sqlTime(midnight), prevFrom: sqlTime(from - DAY), prevTo: sqlTime(from), fromMs: from };
  }
  const days = { today: 1, '7d': 7, '30d': 30, '90d': 90 }[r] || 30;
  const from = midnight - (days - 1) * DAY;
  const key = r in { today: 1, '7d': 1, '30d': 1, '90d': 1 } ? r : '30d';
  return { key, days, from: sqlTime(from), to: null, prevFrom: sqlTime(from - days * DAY), prevTo: sqlTime(from), fromMs: from };
}

function kpis(from, to = null) {
  const w = to ? 'o.created_at >= ? AND o.created_at < ?' : 'o.created_at >= ?';
  const a = to ? [from, to] : [from];
  const s = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(o.total_price),0) rev, COUNT(DISTINCT o.user_id) buyers
                        FROM orders o WHERE o.status IN ${SOLD} AND ${EXCL} AND ${w}`).get(...a);
  const cost = safe(() => db.prepare(`SELECT COALESCE(SUM(COALESCE(ic.c, COALESCE(p.cost_price,0)*o.quantity)),0) c
       FROM orders o LEFT JOIN products p ON p.id=o.product_id
       LEFT JOIN (SELECT order_id, SUM(unit_cost) c FROM product_items WHERE order_id IS NOT NULL AND unit_cost IS NOT NULL GROUP BY order_id) ic ON ic.order_id=o.id
       WHERE o.status IN ${SOLD} AND ${EXCL} AND ${w}`).get(...a).c, 0);
  const newCust = safe(() => db.prepare(`SELECT COUNT(*) n FROM users WHERE created_at >= ?${to ? ' AND created_at < ?' : ''}`).get(...a).n, 0);
  const deposits = safe(() => db.prepare(`SELECT COALESCE(SUM(amount),0) s, COUNT(*) n FROM transactions WHERE type='deposit' AND created_at >= ?${to ? ' AND created_at < ?' : ''}`).get(...a), { s: 0, n: 0 });
  const refunds = safe(() => db.prepare(`SELECT COALESCE(SUM(total_price),0) s, COUNT(*) n FROM orders o WHERE status='refunded' AND ${EXCL} AND ${w}`).get(...a), { s: 0, n: 0 });
  return {
    revenue: +s.rev.toFixed(2), orders: s.n, aov: s.n ? +(s.rev / s.n).toFixed(2) : 0, buyers: s.buyers,
    cost: +Number(cost).toFixed(2), profit: +(s.rev - cost).toFixed(2), newCustomers: newCust,
    deposits: +Number(deposits.s).toFixed(2), depositCount: deposits.n, refunds: +Number(refunds.s).toFixed(2), refundCount: refunds.n,
  };
}

function series(fromMs, days) {
  const rows = db.prepare(`SELECT date(o.created_at, '+${OFF()} minutes') d, COALESCE(SUM(o.total_price),0) rev, COUNT(*) n
                           FROM orders o WHERE o.status IN ${SOLD} AND ${EXCL} AND o.created_at >= ? GROUP BY d`).all(sqlTime(fromMs));
  const map = new Map(rows.map((r) => [r.d, r]));
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(fromMs + OFF() * 60000 + i * 86400000).toISOString().slice(0, 10);
    const r = map.get(d);
    out.push({ d, revenue: r ? +r.rev.toFixed(2) : 0, orders: r ? r.n : 0 });
  }
  return out;
}

const ovCache = new Map();
function overview(r) {
  if (typeof r === 'string' && r.indexOf('custom:') === 0) return overviewNow(r); // custom windows vary — don't cache
  const hit = ovCache.get(r);
  if (hit && Date.now() - hit.at < 30000) return hit.v;
  const v = overviewNow(r);
  ovCache.set(r, { at: Date.now(), v });
  return v;
}
function overviewNow(r) {
  const R = rangeOf(r);
  const cur = kpis(R.from, R.to);
  const prev = kpis(R.prevFrom, R.prevTo);
  const toW = R.to ? ' AND o.created_at < ?' : '';
  const toA = R.to ? [R.to] : [];
  const top = db.prepare(`SELECT p.id, p.title, COUNT(*) n, COALESCE(SUM(o.total_price),0) rev FROM orders o JOIN products p ON p.id=o.product_id
                          WHERE o.status IN ${SOLD} AND o.created_at >= ?${toW} GROUP BY p.id ORDER BY rev DESC LIMIT 6`).all(R.from, ...toA);
  const methods = db.prepare(`SELECT COALESCE(NULLIF(payment_method,''),'other') m, COUNT(*) n, COALESCE(SUM(total_price),0) rev FROM orders o
                              WHERE o.status IN ${SOLD} AND o.created_at >= ?${toW} GROUP BY m ORDER BY rev DESC`).all(R.from, ...toA);
  return { range: R.key, kpis: cur, prev, series: series(R.fromMs, R.days === 1 ? 1 : R.days), top, methods, recent: orders({ limit: 8 }).rows, alerts: alerts() };
}

/** Things that need the owner — the "to do" box. */
function alerts() {
  const out = [];
  const low = safe(() => db.prepare(`SELECT COUNT(*) n FROM products WHERE is_active=1 AND COALESCE(unlimited_stock,0)=0 AND COALESCE(sales_paused,0)=0
                                     AND stock_quantity <= COALESCE(NULLIF(low_stock_threshold,0),3)`).get().n, 0);
  if (low) out.push({ level: 'warn', text: `${low} product(s) low or out of stock`, go: 'products?filter=low' });
  const pendingOrders = safe(() => db.prepare("SELECT COUNT(*) n FROM orders WHERE status='pending'").get().n, 0);
  if (pendingOrders) out.push({ level: 'info', text: `${pendingOrders} order(s) pending`, go: 'orders?status=pending' });
  const seats = safe(() => db.prepare("SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='pending'").get().n, 0);
  if (seats) out.push({ level: 'warn', text: `${seats} ChatGPT seat(s) to activate`, go: 'chatgpt' });
  const unread = safe(() => db.prepare("SELECT COUNT(DISTINCT user_id) n FROM support_messages WHERE direction='in' AND COALESCE(is_read,0)=0 AND deleted_at IS NULL").get().n, 0);
  if (unread) out.push({ level: 'info', text: `${unread} support conversation(s) unread`, go: 'support' });
  const reviews = safe(() => db.prepare("SELECT COUNT(*) n FROM deposit_reviews WHERE status='pending'").get().n, 0);
  if (reviews) out.push({ level: 'warn', text: `${reviews} deposit(s) waiting for review`, go: 'payments' });
  if (has('sup_links')) {
    const bad = safe(() => db.prepare("SELECT COUNT(*) n FROM sup_buys WHERE status IN ('review','failed') AND created_at >= ?").get(new Date(Date.now() - 86400000).toISOString()).n, 0);
    if (bad) out.push({ level: 'warn', text: `${bad} supplier purchase problem(s) in 24 h`, go: 'suppliers' });
  }
  if (has('yt_videos')) {
    const f = safe(() => db.prepare("SELECT COUNT(*) n FROM yt_videos WHERE status='failed' AND created_at >= ?").get(new Date(Date.now() - 86400000).toISOString()).n, 0);
    if (f) out.push({ level: 'warn', text: `${f} short(s) failed in 24 h`, go: 'marketing' });
  }
  return out;
}

function orders({ q = '', status = '', page = 0, limit = 25 } = {}) {
  const where = []; const a = [];
  if (status) { where.push('o.status = ?'); a.push(status); }
  if (q) {
    const like = `%${q}%`;
    where.push('(CAST(o.id AS TEXT) = ? OR p.title LIKE ? OR u.username LIKE ? OR o.email LIKE ? OR CAST(o.user_id AS TEXT) = ?)');
    a.push(q.replace(/^#/, ''), like, like.replace('@', ''), like, q);
  }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) n FROM orders o LEFT JOIN products p ON p.id=o.product_id LEFT JOIN users u ON u.telegram_id=o.user_id ${W}`).get(...a).n;
  const rows = db.prepare(`SELECT o.id, o.user_id, u.username, u.first_name, p.title, o.quantity, o.total_price, o.payment_method, o.status, o.created_at, o.source,
                                  CASE WHEN o.delivered_content IS NOT NULL AND o.delivered_content <> '' THEN 1 ELSE 0 END delivered
                           FROM orders o LEFT JOIN products p ON p.id=o.product_id LEFT JOIN users u ON u.telegram_id=o.user_id
                           ${W} ORDER BY o.id DESC LIMIT ? OFFSET ?`).all(...a, limit, page * limit);
  const counts = db.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all();
  return { total, page, limit, rows, counts };
}

function order(id) {
  const o = db.prepare(`SELECT o.id, o.user_id, u.username, u.first_name, o.product_id, p.title, o.quantity, o.email, o.total_price, o.payment_method,
                               o.status, o.created_at, o.paid_at, o.source,
                               CASE WHEN o.delivered_content IS NOT NULL AND o.delivered_content <> '' THEN 1 ELSE 0 END delivered
                        FROM orders o LEFT JOIN products p ON p.id=o.product_id LEFT JOIN users u ON u.telegram_id=o.user_id WHERE o.id=?`).get(Number(id));
  if (!o) return null;
  o.cost = safe(() => db.prepare('SELECT SUM(unit_cost) c, GROUP_CONCAT(DISTINCT supplier) s FROM product_items WHERE order_id=?').get(o.id), { c: null, s: null });
  o.transactions = safe(() => db.prepare('SELECT type, amount, description, created_at FROM transactions WHERE order_id=? ORDER BY id').all(o.id), []);
  o.seat = safe(() => db.prepare('SELECT email, start_date, end_date, status FROM chatgpt_subscriptions WHERE order_id=?').get(o.id), null);
  return o;
}

function products({ q = '', filter = '' } = {}) {
  const where = ['1=1']; const a = [];
  if (q) { where.push('p.title LIKE ?'); a.push(`%${q}%`); }
  if (filter === 'low') where.push('p.is_active=1 AND COALESCE(p.unlimited_stock,0)=0 AND p.stock_quantity <= COALESCE(NULLIF(p.low_stock_threshold,0),3)');
  if (filter === 'active') where.push('p.is_active=1 AND COALESCE(p.sales_paused,0)=0');
  if (filter === 'paused') where.push('(p.is_active=0 OR COALESCE(p.sales_paused,0)=1)');
  const since = sqlTime(Date.now() - 30 * 86400000);
  return db.prepare(`SELECT p.id, p.title, p.price, p.cost_price, p.stock_quantity, p.unlimited_stock, p.is_active, p.sales_paused, p.sales_count,
                            p.last_sold_at, c.name category, COALESCE(NULLIF(p.low_stock_threshold,0),3) low_at, (p.image_file_id IS NOT NULL AND p.image_file_id <> '') has_image,
                            COALESCE(a.n,0) sold30, COALESCE(a.s,0) rev30
                     FROM products p LEFT JOIN categories c ON c.id=p.category_id
                     LEFT JOIN (SELECT product_id, COUNT(*) n, SUM(total_price) s FROM orders WHERE status IN ${SOLD} AND user_id NOT IN (SELECT telegram_id FROM users WHERE not_counted=1) AND created_at >= ? GROUP BY product_id) a ON a.product_id=p.id
                     WHERE ${where.join(' AND ')}
                     ORDER BY p.is_active DESC, rev30 DESC, p.id DESC LIMIT 300`).all(since, ...a);
}

function customers({ q = '', page = 0, limit = 25 } = {}) {
  const where = []; const a = [];
  if (q) { const like = `%${q.replace('@', '')}%`; where.push('(u.username LIKE ? OR u.first_name LIKE ? OR CAST(u.telegram_id AS TEXT) = ?)'); a.push(like, like, q); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) n FROM users u ${W}`).get(...a).n;
  const rows = db.prepare(`SELECT u.telegram_id id, u.username, u.first_name, u.balance, u.is_vip, u.is_banned, COALESCE(u.not_counted,0) not_counted, u.created_at, u.last_seen, u.language,
                                  COALESCE(a.n,0) orders, COALESCE(a.s,0) spent, a.last last_order
                           FROM users u
                           LEFT JOIN (SELECT user_id, SUM(CASE WHEN status IN ${SOLD} THEN 1 ELSE 0 END) n,
                                             SUM(CASE WHEN status IN ${SOLD} THEN total_price ELSE 0 END) s, MAX(created_at) last
                                      FROM orders GROUP BY user_id) a ON a.user_id = u.telegram_id
                           ${W} ORDER BY spent DESC, u.id DESC LIMIT ? OFFSET ?`).all(...a, limit, page * limit);
  return { total, page, limit, rows };
}

function customer(id) {
  const u = db.prepare('SELECT telegram_id id, username, first_name, last_name, balance, is_vip, is_banned, COALESCE(not_counted,0) not_counted, created_at, last_seen, language, rank_spend FROM users WHERE telegram_id=?').get(Number(id));
  if (!u) return null;
  u.orders = db.prepare(`SELECT o.id, p.title, o.total_price, o.status, o.created_at FROM orders o LEFT JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 30`).all(u.id);
  u.transactions = safe(() => db.prepare('SELECT type, amount, description, created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 20').all(u.id), []);
  return u;
}

function payments() {
  const since = sqlTime(Date.now() - 30 * 86400000);
  return {
    recent: safe(() => db.prepare(`SELECT t.user_id, u.username, t.type, t.amount, t.description, t.created_at FROM transactions t LEFT JOIN users u ON u.telegram_id=t.user_id
                                   WHERE t.type IN ('deposit','admin_credit','refund','referral','referral_reward') ORDER BY t.id DESC LIMIT 40`).all(), []),
    byType: safe(() => db.prepare("SELECT type, COUNT(*) n, COALESCE(SUM(amount),0) s FROM transactions WHERE created_at >= ? GROUP BY type ORDER BY s DESC").all(since), []),
    pendingDeposits: safe(() => db.prepare('SELECT COUNT(*) n FROM pending_deposits').get().n, 0),
    reviews: safe(() => db.prepare("SELECT COUNT(*) n FROM deposit_reviews WHERE status='pending'").get().n, 0),
    wallets: safe(() => db.prepare('SELECT COALESCE(SUM(balance),0) s, COUNT(*) n FROM users WHERE balance > 0').get(), { s: 0, n: 0 }),
  };
}

function marketing() {
  if (!has('yt_videos')) return { enabled: false };
  const get = (k) => safe(() => (db.prepare('SELECT value FROM yt_settings WHERE key=?').get(k) || {}).value, null);
  return {
    enabled: true,
    channel: get('channel_title'), tiktok: get('tt_user'), auto: get('auto'), times: get('times'),
    videos: db.prepare('SELECT id, slot, title, status, video_id, privacy, thumb_status, comment_status, tt_status, error, created_at FROM yt_videos ORDER BY id DESC LIMIT 25').all(),
    visits: safe(() => db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN first_at >= ? THEN 1 ELSE 0 END) week FROM yt_visits`).get(new Date(Date.now() - 7 * 86400000).toISOString()), { total: 0, week: 0 }),
    buyers: safe(() => db.prepare(`SELECT COUNT(DISTINCT v.user_id) n, COALESCE(SUM(o.total_price),0) s FROM yt_visits v JOIN orders o ON o.user_id=v.user_id AND o.status IN ${SOLD} AND datetime(o.created_at) >= datetime(v.first_at)`).get(), { n: 0, s: 0 }),
  };
}

function suppliers() {
  if (!has('sup_links')) return { enabled: false, links: [] };
  const since = new Date(Date.now() - 86400000).toISOString();
  return {
    enabled: true,
    links: db.prepare(`SELECT l.id, l.name, l.base_url, l.enabled, l.balance, l.balance_at, l.last_ok_at, l.last_error, l.last_error_at,
                              (SELECT COUNT(*) FROM sup_maps m WHERE m.link_id=l.id) maps,
                              (SELECT COALESCE(SUM(added),0) FROM sup_buys b WHERE b.link_id=l.id AND b.created_at >= ?) items24,
                              (SELECT COALESCE(SUM(cost),0) FROM sup_buys b WHERE b.link_id=l.id AND b.created_at >= ?) spent24
                       FROM sup_links l ORDER BY l.id`).all(since, since),
    buys: db.prepare(`SELECT b.id, l.name link, p.title, b.qty, b.added, b.cost, b.status, b.trigger, b.created_at FROM sup_buys b
                      LEFT JOIN sup_links l ON l.id=b.link_id LEFT JOIN products p ON p.id=b.product_id ORDER BY b.id DESC LIMIT 25`).all(),
  };
}

function chatgpt() {
  if (!has('chatgpt_subscriptions')) return { enabled: false };
  const today = new Date(Date.now() + OFF() * 60000).toISOString().slice(0, 10);
  const in7 = new Date(Date.now() + OFF() * 60000 + 7 * 86400000).toISOString().slice(0, 10);
  return {
    enabled: true,
    counts: db.prepare('SELECT status, COUNT(*) n FROM chatgpt_subscriptions GROUP BY status').all(),
    pending: db.prepare(`SELECT s.order_id, s.email, s.start_date, s.end_date, u.username, s.renewed_from FROM chatgpt_subscriptions s
                         LEFT JOIN users u ON u.telegram_id=s.user_id LEFT JOIN orders o ON o.id=s.order_id
                         WHERE s.status='pending' AND COALESCE(o.status,'')<>'cancelled' ORDER BY s.start_date LIMIT 50`).all(),
    ending: db.prepare(`SELECT s.order_id, s.email, s.end_date, u.username, s.renew_intent FROM chatgpt_subscriptions s LEFT JOIN users u ON u.telegram_id=s.user_id
                        WHERE s.status='active' AND s.end_date BETWEEN ? AND ? ORDER BY s.end_date LIMIT 60`).all(today, in7),
  };
}

function support() {
  return {
    threads: safe(() => db.prepare(`SELECT m.user_id, COALESCE(m.username, u.username) username, COALESCE(m.first_name, u.first_name) first_name,
                                           MAX(m.created_at) last_at,
                                           SUM(CASE WHEN m.direction='in' AND COALESCE(m.is_read,0)=0 THEN 1 ELSE 0 END) unread,
                                           (SELECT content FROM support_messages x WHERE x.user_id=m.user_id AND x.deleted_at IS NULL ORDER BY x.id DESC LIMIT 1) last_text,
                                           (SELECT direction FROM support_messages x WHERE x.user_id=m.user_id AND x.deleted_at IS NULL ORDER BY x.id DESC LIMIT 1) last_dir
                                    FROM support_messages m LEFT JOIN users u ON u.telegram_id=m.user_id WHERE m.deleted_at IS NULL
                                    GROUP BY m.user_id ORDER BY unread > 0 DESC, last_at DESC LIMIT 60`).all(), []),
  };
}

module.exports = { ensureIndexes, overview, orders, order, products, customers, customer, payments, marketing, suppliers, chatgpt, support, alerts, rangeOf, kpis };
