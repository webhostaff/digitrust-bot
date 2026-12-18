'use strict';
/**
 * V167.85 — 🤖 ChatGPT Business control panel in the app + pictures:
 *   • premium emoji of product titles shown as the real Telegram emoji (no more "[emoji:5312…]")
 *   • product photos as thumbnails
 *   • ChatGPT Business: overview, seats (tabs, search), to activate, renewals board,
 *     email / late-renewal requests, prices (shop monthly price + custom prices)
 */
const db = require('../../database/db');
const axios = require('axios');

let BOT = null, ADMINS = [], LOG = console;
const adminId = () => ADMINS[0] || 0;
const audit = (w) => LOG.info && LOG.info(`[dashboard] ${w}`);
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const cgb = () => { try { const m = require('../../chatgpt-bot'); return m && m.renewalBoard ? m : null; } catch (_) { return null; } };
const needCgb = () => { const m = cgb(); if (!m) throw bad('the ChatGPT Business bot is not running', 409); return m; };
const q = () => require('../../database/queries');
const ymd = (d) => d.toISOString().slice(0, 10);
const shopToday = () => { try { const n = require('../cgbCycles').localNow(new Date()); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; } catch (_) { return ymd(new Date()); } };
const addDays = (s, n) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };

// ── pictures (cached in memory; a few KB each) ───────────────────────────────
const pics = new Map();               // key → { buf, type, at }
function remember(k, v) { pics.set(k, { ...v, at: Date.now() }); if (pics.size > 600) pics.delete(pics.keys().next().value); return v; }
async function fileBytes(fileId) {
  const link = await BOT.getFileLink(fileId);
  const r = await axios.get(link, { responseType: 'arraybuffer', timeout: 20000, maxContentLength: 8 * 1024 * 1024 });
  return Buffer.from(r.data);
}
async function emoji(id) {
  const k = `e${id}`;
  if (pics.has(k)) return pics.get(k);
  if (!BOT) throw bad('bot not running', 409);
  const list = await BOT.getCustomEmojiStickers([String(id)]);
  const st = list && list[0];
  if (!st) throw bad('unknown emoji', 404);
  // animated (.tgs) / video (.webm) emoji → their still thumbnail; static → the webp itself
  const thumb = st.thumbnail || st.thumb;
  const fid = (st.is_animated || st.is_video) ? (thumb && thumb.file_id) : st.file_id;
  if (!fid) throw bad('no picture for this emoji', 404);
  const buf = await fileBytes(fid);
  return remember(k, { buf, type: (st.is_animated || st.is_video) && thumb ? 'image/webp' : 'image/webp' });
}
async function productPic(id) {
  const k = `p${id}`;
  const p = db.prepare('SELECT image_file_id FROM products WHERE id = ?').get(Number(id));
  if (!p || !p.image_file_id) throw bad('no photo', 404);
  const hit = pics.get(k);
  if (hit && hit.fid === p.image_file_id) return hit;
  if (!BOT) throw bad('bot not running', 409);
  return remember(k, { buf: await fileBytes(p.image_file_id), type: 'image/jpeg', fid: p.image_file_id });
}

// ── 🤖 ChatGPT Business ──────────────────────────────────────────────────────
function overview() {
  const m = cgb();
  const t = shopToday();
  const one = (sql, ...a) => { try { return db.prepare(sql).get(...a).n; } catch (_) { return 0; } };
  const r = {
    running: !!m, today: t,
    active: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='active' AND date(end_date) >= date(?)`, t),
    to_activate: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions s LEFT JOIN orders o ON o.id=s.order_id WHERE s.status='pending' AND COALESCE(o.status,'')<>'cancelled' AND s.start_date <= ?`, t),
    paid_early: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions s LEFT JOIN orders o ON o.id=s.order_id WHERE s.status='pending' AND COALESCE(o.status,'')<>'cancelled' AND s.start_date > ?`, t),
    ending_today: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='active' AND date(end_date)=date(?)`, t),
    ending_tomorrow: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='active' AND date(end_date)=date(?)`, addDays(t, 1)),
    ending_7: one(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='active' AND date(end_date) BETWEEN date(?) AND date(?)`, t, addDays(t, 7)),
    monthly_price: (() => { try { return require('../cgbCycles').getMonthlyPrice(); } catch (_) { return null; } })(),
    revenue_30: (() => { try { return db.prepare(`SELECT IFNULL(SUM(o.total_price),0) s FROM chatgpt_subscriptions s JOIN orders o ON o.id=s.order_id WHERE o.created_at >= datetime('now','-30 days') AND o.status <> 'cancelled'`).get().s; } catch (_) { return 0; } })(),
    email_requests: 0, late_requests: 0,
  };
  if (m) { try { r.email_requests = m.pendingEmailRequests().length; } catch (_) {} try { r.late_requests = m.pendingLateRenewals().length; } catch (_) {} }
  try { const best = require('../cgbCycles').calculateBestCycle(); if (best) r.cycle = { days: best.daysRemaining, start: best.startDate || null, end: best.endDate || null, price: require('../cgbCycles').pricePeriod(best, r.monthly_price) }; } catch (_) {}
  return r;
}
function seats({ tab = 'active', q: qq = '', p = 0 }) {
  const t = shopToday();
  const where = [], args = [];
  if (tab === 'active') { where.push(`s.status='active' AND date(s.end_date) >= date(?)`); args.push(t); }
  else if (tab === 'ending') { where.push(`s.status='active' AND date(s.end_date) BETWEEN date(?) AND date(?)`); args.push(t, addDays(t, 7)); }
  else if (tab === 'ended') { where.push(`(s.status IN ('expired','cancelled') OR (s.status='active' AND date(s.end_date) < date(?)))`); args.push(t); }
  else if (tab === 'pending') { where.push(`s.status='pending' AND COALESCE(o.status,'')<>'cancelled'`); }
  const v = String(qq || '').trim().replace(/^@/, '').toLowerCase();
  if (v) { where.push(`(lower(s.email) LIKE ? OR lower(COALESCE(u.username,'')) LIKE ? OR CAST(s.order_id AS TEXT) = ? OR CAST(s.user_id AS TEXT) = ?)`); args.push(`%${v}%`, `%${v}%`, v, v); }
  const W = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = tab === 'ending' || tab === 'active' ? 'date(s.end_date) ASC, s.id' : tab === 'pending' ? 'date(s.start_date) ASC, s.id' : 's.id DESC';
  const base = `FROM chatgpt_subscriptions s LEFT JOIN users u ON u.telegram_id=s.user_id LEFT JOIN orders o ON o.id=s.order_id ${W}`;
  const rows = db.prepare(`SELECT s.id, s.order_id, s.user_id, s.email, s.status, s.start_date, s.end_date, s.renew_intent, s.renewed_from, s.workspace, u.username, u.first_name, o.total_price, o.payment_method
    ${base} ORDER BY ${order} LIMIT 50 OFFSET ?`).all(...args, Math.max(0, Number(p) || 0) * 50);
  const total = db.prepare(`SELECT COUNT(*) n ${base}`).get(...args).n;
  return { rows, total, today: t };
}
function renewals() {
  const b = needCgb().renewalBoard();
  const slim = (x) => ({ id: x.id, order_id: x.order_id, user_id: x.user_id, email: x.email, end_date: x.end_date, username: x.username, first_name: x.first_name, renew_intent: x.renew_intent,
    next: x.next ? { order_id: x.next.order_id, status: x.next.status, start_date: x.next.start_date, end_date: x.next.end_date, paid: x.next.paid, method: x.next.payment_method } : null });
  return { today: b.today, paid: b.paid.map(slim), unpaid: b.unpaid.map(slim), silent: b.silent.map(slim), declined: b.declined.map(slim) };
}
function requests() {
  const m = needCgb();
  const cyc = require('../cgbCycles');
  const email = m.pendingEmailRequests().map((r) => { const s = q().getCgbSubById(r.sub_id); return { ...r, order_id: s && s.order_id, end_date: s && s.end_date, current: s && s.email }; });
  const late = m.pendingLateRenewals().map((r) => { const s = q().getCgbSubById(r.sub_id); let quote = null; try { const lq = s && cyc.lateRenewalQuote(s); if (lq) quote = { days: lq.days, price: lq.price }; } catch (_) {} return { ...r, order_id: s && s.order_id, end_date: s && s.end_date, quote }; });
  return { email, late };
}
async function emailRequest(id, approve) {
  const m = needCgb();
  const req = db.prepare('SELECT * FROM cgb_email_requests WHERE id = ?').get(Number(id));
  if (!req) throw bad('request not found', 404);
  const claimed = db.prepare(`UPDATE cgb_email_requests SET status='deciding' WHERE id=? AND status='pending'`).run(req.id).changes;
  if (!claimed) throw bad(`already ${req.status}`);
  if (!approve) {
    db.prepare(`UPDATE cgb_email_requests SET status='refused', decided_at=datetime('now'), decided_how='x' WHERE id=?`).run(req.id);
    await m.bot.sendMessage(Number(req.user_id), `❌ <b>Your email change request was not accepted</b>\n\nYour seat keeps <code>${String(req.old_email || '').replace(/[<>&]/g, '')}</code>. Contact support if you have a question.`, { parse_mode: 'HTML' }).catch(() => {});
    audit(`email request #${req.id} refused`);
    return { ok: true, status: 'refused' };
  }
  const sub = q().getCgbSubById(req.sub_id);
  if (!sub || String(sub.email || '').toLowerCase() !== String(req.old_email || '').toLowerCase()) {
    db.prepare(`UPDATE cgb_email_requests SET status='stale', decided_at=datetime('now') WHERE id=?`).run(req.id);
    throw bad('the seat changed since it was asked — not applied', 409);
  }
  const lines = await m.applyEmailChange(sub, req.new_email, 'w', adminId(), { requested: true });
  db.prepare(`UPDATE cgb_email_requests SET status='approved', decided_at=datetime('now'), decided_how='w' WHERE id=?`).run(req.id);
  try { await m.showCardAfterEmail(adminId(), lines); } catch (_) {}
  audit(`email request #${req.id} approved`);
  return { ok: true, status: 'approved', report: lines.join('\n').replace(/<[^>]+>/g, '') };
}
async function lateRequest(id, approve) {
  const m = needCgb();
  const r = db.prepare('SELECT status FROM cgb_late_renewals WHERE id = ?').get(Number(id));
  if (!r) throw bad('request not found', 404);
  if (r.status !== 'pending') throw bad(`already ${r.status}`);
  await m.decideLateRequest(`cgb_late_${approve ? 'a' : 'x'}_${Number(id)}`, adminId(), null);
  audit(`late renewal #${id} ${approve ? 'agreed' : 'refused'}`);
  return { ok: true };
}
function prices() {
  let list = []; try { list = q().listCgbUserPrices(); } catch (_) {}
  return { monthly: require('../cgbCycles').getMonthlyPrice(), custom: list };
}
function setMonthly(v) {
  const n = Number(v);
  if (!(n > 0 && n < 10000)) throw bad('a price above 0');
  q().setSetting('chatgpt_monthly_price', String(Math.round(n * 100) / 100));
  audit(`ChatGPT monthly price → ${n}`);
  return prices();
}
function setCustom({ user, price, note }) {
  const u = Number(String(user || '').replace(/^@/, '')) || (db.prepare('SELECT telegram_id FROM users WHERE lower(username)=lower(?)').get(String(user || '').replace(/^@/, '')) || {}).telegram_id;
  if (!u) throw bad('customer not found — use the Telegram id or @username', 404);
  const p = Number(price);
  if (!(p >= 0 && p < 10000)) throw bad('bad price');
  db.prepare('INSERT OR IGNORE INTO users (telegram_id) VALUES (?)').run(u);
  q().setCgbUserPrice(u, p, String(note || '').slice(0, 80) || null, adminId());
  audit(`custom ChatGPT price ${u} → ${p}`);
  return prices();
}
function delCustom(user) { q().deleteCgbUserPrice(Number(user)); audit(`custom ChatGPT price removed for ${user}`); return prices(); }


// ═══ V167.89 — 🛠 the bot's admin panel in the app: old orders clean-up, add a seat, panel, ending on a day, move a day, renewals check ═══
const repaint = (id) => { if (!(id > 0)) return; try { const p = cgb()?.repaintSeatCard?.(id); if (p && p.catch) p.catch(() => {}); } catch (_) {} };
const lookupUser = (ref) => {
  const v = String(ref || '').trim().replace(/^@/, '');
  if (/^\d{1,15}$/.test(v)) return Number(v);
  const u = v && db.prepare('SELECT telegram_id FROM users WHERE lower(username) = lower(?)').get(v);
  if (!u) throw bad(`no customer "${ref}" — use the Telegram id or @username`);
  return u.telegram_id;
};
/** Seats still waiting for activation that are older than `days` (start date or order date). */
function oldWaiting(days = 30) {
  const d = Math.max(0, Math.min(3650, parseInt(days, 10) || 0));
  const cut = addDays(shopToday(), -d);
  const rows = db.prepare(`SELECT s.id, s.order_id, s.user_id, s.email, s.start_date, s.end_date, s.created_at, s.renewed_from, u.username, u.first_name, o.total_price, o.payment_method, o.created_at order_at
    FROM chatgpt_subscriptions s LEFT JOIN users u ON u.telegram_id=s.user_id LEFT JOIN orders o ON o.id=s.order_id
    WHERE COALESCE(s.status,'pending')='pending' AND COALESCE(o.status,'')<>'cancelled'
      AND date(COALESCE(s.start_date, s.created_at)) <= date(?) ORDER BY date(s.start_date), s.id LIMIT 500`).all(cut);
  return { days: d, before: cut, rows, total: rows.reduce((a, r) => a + Number(r.total_price || 0), 0) };
}
/**
 * Remove waiting orders. silent: they leave every list (here and in the bot), the customer is not told, nothing refunded —
 * kept in history as "cancelled". tell/refund: the normal cancel (the customer gets the message, refund to wallet if asked).
 */
async function removeWaiting({ ids = [], refund = false, tell = false } = {}) {
  const list = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => n > 0))].slice(0, 500);
  if (!list.length) throw bad('choose at least one order');
  let removed = 0, refunded = 0, skipped = [];
  for (const sid of list) {
    const s = db.prepare('SELECT * FROM chatgpt_subscriptions WHERE id = ?').get(sid);
    if (!s || !['pending', null, ''].includes(s.status ?? null)) { skipped.push(sid); continue; }
    if ((tell || refund) && s.order_id > 0) {
      const r = await needCgb().cancelSeatOrder(s.order_id, { refundToWallet: !!refund }).catch((e) => ({ ok: false, reason: e.message }));
      if (r && r.ok) { removed++; if (r.refunded) refunded += Number(r.amount || 0); } else skipped.push(sid);
      continue;
    }
    const n = db.prepare(`UPDATE chatgpt_subscriptions SET status='cancelled', updated_at=datetime('now') WHERE id=? AND COALESCE(status,'pending')='pending'`).run(sid).changes;
    if (n && s.order_id > 0) db.prepare(`UPDATE orders SET status='cancelled' WHERE id=? AND status<>'cancelled'`).run(s.order_id);
    if (n) { removed++; repaint(s.order_id); }
  }
  audit(`${removed} waiting ChatGPT order(s) removed${tell || refund ? ' (customer told' + (refund ? ', refunded' : '') + ')' : ' silently'}`);
  return { ok: true, removed, refunded, skipped: skipped.length };
}
function panels() {
  const names = db.prepare(`SELECT workspace n, COUNT(*) c FROM chatgpt_subscriptions WHERE workspace IS NOT NULL AND workspace<>'' AND status='active' AND date(end_date) >= date(?) GROUP BY workspace ORDER BY c DESC`).all(shopToday());
  let ph = []; try { ph = require('../cgbRouting').placeholderPanels().map((p) => p.name); } catch (_) {}
  const all = [...new Set([...names.map((x) => x.n), ...ph])];
  return all.map((n) => ({ name: n, seats: (names.find((x) => x.n === n) || {}).c || 0 }));
}
function setPanel(orderOrSub, name) {
  const nm = String(name || '').trim().slice(0, 60);
  if (!nm) throw bad('panel name?');
  const ref = String(orderOrSub || '').trim();
  const s = (/^s\d+$/.test(ref) ? db.prepare('SELECT * FROM chatgpt_subscriptions WHERE id=?').get(Number(ref.slice(1)))
    : db.prepare('SELECT * FROM chatgpt_subscriptions WHERE order_id=? ORDER BY id DESC').get(Number(ref)));
  if (!s) throw bad('seat not found', 404);
  db.prepare(`UPDATE chatgpt_subscriptions SET workspace=?, updated_at=datetime('now') WHERE id=?`).run(nm, s.id);
  try { const p = require('../cgbRouting').placeholderPanels().find((x) => x.name === nm); if (p) require('../cgbGuard').setSeatPanel(s.id, p.id); } catch (_) {}
  repaint(s.order_id);
  audit(`seat ${s.id} → panel ${nm}`);
  return { ok: true, panel: nm };
}
function addSeat({ user, email, end, panel = '' }) {
  const uid = lookupUser(user);
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) throw bad('not a valid email');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(end || '')) || end <= shopToday()) throw bad('the end date must be YYYY-MM-DD, after today');
  const dup = db.prepare(`SELECT order_id FROM chatgpt_subscriptions WHERE lower(email)=? AND status IN ('active','pending') AND date(end_date) >= date(?)`).get(e, shopToday());
  if (dup) throw bad(`that email already has a seat (order #${dup.order_id || 'manual'})`);
  const days = Math.max(1, Math.round((new Date(`${end}T12:00:00Z`) - new Date(`${shopToday()}T12:00:00Z`)) / 86400000));
  let monthly = 0; try { monthly = require('../cgbCycles').getMonthlyPrice(uid); } catch (_) {}
  const price = Number(((days / 30) * monthly).toFixed(2));
  let ws = String(panel || '').trim(); if (!ws) ws = (db.prepare(`SELECT value FROM settings WHERE key='cgb_workspace_name'`).get() || {}).value || 'chatgpt_Team';
  db.prepare('INSERT OR IGNORE INTO users (telegram_id) VALUES (?)').run(uid);
  const id = db.prepare(`INSERT INTO chatgpt_subscriptions (order_id, user_id, email, start_date, end_date, days_remaining, base_price, extra_month, final_price, status, workspace)
    VALUES (0, ?, ?, ?, ?, ?, ?, 0, ?, 'active', ?)`).run(uid, e, shopToday(), end, days, price, price, ws).lastInsertRowid;
  audit(`manual seat ${e} for ${uid} until ${end}`);
  return { ok: true, id: Number(id), days };
}
function endingOn(day) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? day : shopToday();
  const rows = require('../cgbSeatTools').seatsEndingExactly(db, d);
  return { day: d, rows: rows.map((r) => ({ id: r.id, order_id: r.order_id, user_id: r.user_id, email: r.email, status: r.status, start_date: r.start_date, end_date: r.end_date, workspace: r.workspace, username: r.username, renew_intent: r.renew_intent })) };
}
async function moveDay({ from, to, ids = null, panel = '', tell = false }) {
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  if (!ok(from) || !ok(to) || from === to) throw bad('two different dates YYYY-MM-DD');
  let seats = require('../cgbSeatTools').seatsEndingExactly(db, from);
  if (Array.isArray(ids)) { const want = new Set(ids.map(Number)); seats = seats.filter((s) => want.has(s.id)); }
  if (!seats.length) throw bad(`no seat ends on ${from}`);
  require('../cgbSeatTools').moveSeatsToDay(db, seats.map((s) => s.id), to);
  let told = 0;
  for (const s of seats) {
    if (panel) { try { setPanel('s' + s.id, panel); } catch (_) {} }
    try { db.prepare(`UPDATE cgb_late_renewals SET status='moved', decided_at=datetime('now') WHERE sub_id=? AND status IN ('pending','approved')`).run(s.id); } catch (_) {}
    if (tell && BOT) { try { await BOT.sendMessage(Number(s.user_id), `📅 <b>Your ChatGPT Business seat</b> (<code>${String(s.email).replace(/[<>&]/g, '')}</code>) now ends on <b>${to}</b>.`, { parse_mode: 'HTML' }); told++; } catch (_) {} }
    repaint(s.order_id);
  }
  audit(`${seats.length} seat(s) moved ${from} → ${to}`);
  return { ok: true, moved: seats.length, told };
}
function renewCheck() {
  const T = require('../cgbSeatTools');
  const mism = (() => { try { return T.mismatchedRenewals(db); } catch (_) { return []; } })();
  const a = (() => { try { return require('../cgbSeatDates').auditRenewals(new Date()); } catch (_) { return { checked: 0, ok: [], bad: [] }; } })();
  return { mismatched: mism.map((r) => ({ id: r.id, order_id: r.order_id, email: r.email, prev_email: r.prev_email, start_date: r.start_date, end_date: r.end_date, status: r.status })),
    checked: a.checked, ok: a.ok.length, bad: a.bad.map((b) => ({ order_id: b.orderId, who: b.who, email: b.email, has: b.has, should: b.should })) };
}
function unlinkRenewal(id) { require('../cgbSeatTools').unlinkRenewal(db, Number(id)); audit(`renewal link removed for seat ${id}`); return { ok: true }; }


// ═══ V167.90 — 🎨 Canva: panels + which panels each Canva product invites on ═══
const canvaMod = () => require('../canvaBot');
function canvaProducts() {
  const c = canvaMod();
  const mapped = Object.keys(c.productMap()).map(Number).filter(Boolean);
  const rows = db.prepare(`SELECT id, title, price, is_active, stock_quantity FROM products WHERE (title LIKE '%canva%' COLLATE NOCASE${mapped.length ? ` OR id IN (${mapped.map(() => '?').join(',')})` : ''}) ORDER BY is_active DESC, id`).all(...mapped);
  return rows.map((r) => { const pool = c.poolFor(r.id); return { id: r.id, title: r.title, price: r.price, active: !!r.is_active, own: c.productPanels(r.id), pool: pool.ids, sold30: (db.prepare(`SELECT COUNT(*) n FROM orders WHERE product_id=? AND status IN ('paid','completed','delivered') AND created_at >= datetime('now','-30 days')`).get(r.id) || {}).n || 0 }; });
}
function canvaState() {
  const c = canvaMod();
  let url = ''; try { url = require('../agentChat').canvaLoginUrl() || ''; } catch (_) {}
  return { available: c.available(), panels: c.panelsStatus(), products: canvaProducts(), login_url: url };
}
function canvaAct(b) {
  const c = canvaMod();
  const id = String(b.id || '');
  if (b.action === 'use') c.setActive(id);
  else if (b.action === 'unfull') c.setFull(id, false);
  else if (b.action === 'full') c.setFull(id, true);
  else if (b.action === 'rename') { const r = c.renamePanel(id, b.name); if (!r.ok) throw bad(r.reason); }
  else if (b.action === 'login') c.setLoginTarget(id);
  else if (b.action === 'new') { const r = c.newAccountForLogin({ productId: b.product ? Number(b.product) : null }); if (!r.ok) throw bad(r.reason); audit(`canva new panel ${r.name}`); return { ...canvaState(), made: r.name }; }
  else if (b.action === 'cookies') {
    let pid = id, fresh = false;
    if (!pid) { const r = c.newAccountForLogin({ productId: b.product ? Number(b.product) : null }); if (!r.ok) throw bad(r.reason); pid = r.id; fresh = true; }
    return c.importPastedSession(String(b.text || ''), pid).then((r) => {
      if (!r.ok) { if (fresh) c.removePanel(pid); throw bad(r.error || 'not accepted'); }
      audit(`canva cookies → ${c.panelName(pid)}`);
      return { ...canvaState(), made: c.panelName(pid) };
    });
  }
  else if (b.action === 'product') { c.setProductPanels(Number(b.product), Array.isArray(b.panels) ? b.panels.map(String) : []); audit(`canva product #${b.product} → ${(b.panels || []).join(',') || 'shared'}`); }
  else throw bad('unknown action');
  return canvaState();
}

// ── V167.91: 🅰️ Autodesk panels ──
const adskMod = () => require('../autodeskBot');
function adskState() {
  const A = adskMod();
  const prods = db.prepare('SELECT id, title, price, is_active FROM products ORDER BY is_active DESC, id').all();
  return { available: A.available(), panels: A.panelsStatus(), products: prods.filter((x) => A.isAutodeskProduct(x)).map((x) => ({ id: x.id, title: x.title, price: x.price, active: !!x.is_active, manual: A.productIds().includes(x.id) })) };
}
async function adskAct(b) {
  const A = adskMod();
  const id = String(b.id || '');
  if (b.action === 'cookies') {
    let pid = id, fresh = false;
    if (!pid) { const r = A.addPanel(b.name || ''); if (!r.ok) throw bad(r.reason); pid = r.id; fresh = true; }
    const r = await A.importCookies(String(b.text || ''), pid);
    if (!r.ok) {
      if (fresh && !r.kept) A.removePanel(pid);
      const hint = r.hosts && !r.hosts.some((h) => /^accounts\./.test(h)) ? ' — no accounts.autodesk.com cookies in the export' : '';
      if (r.shot && BOT) { for (const a of ADMINS) BOT.sendPhoto(a, r.shot, { caption: `🅰️ What Autodesk opened with the cookies of ${A.panelName(pid)}\n${r.url || ''}`.slice(0, 1000) }, { filename: 'autodesk.jpg', contentType: 'image/jpeg' }).catch(() => {}); }
      throw bad(`${r.error}${hint}${r.kept ? ' (cookies kept — 🔄 Check again later, or paste new ones)' : ''}${r.shot ? ' · a photo of the page was sent to you on Telegram' : ''}`);
    }
    audit(`autodesk cookies → ${A.panelName(pid)}`);
    return { ...adskState(), made: A.panelName(pid) };
  }
  if (b.action === 'login' || b.action === 'newlogin') {
    let pid = id;
    if (b.action === 'newlogin') { const r = A.addPanel(b.name || ''); if (!r.ok) throw bad(r.reason); pid = r.id; }
    let url = ''; try { url = require('../agentChat').autodeskLoginUrl(pid); } catch (_) {}
    if (!url) throw bad('the login page needs the bot\'s public address (PUBLIC_URL)');
    return { ...adskState(), url, made: A.panelName(pid) };
  }
  if (b.action === 'check') { const r = await A.checkLogin(id); if (!r.ok) throw bad(r.reason || 'not logged in'); return adskState(); }
  if (b.action === 'unfull') A.setFull(id, false);
  else if (b.action === 'remove') A.removePanel(id);
  else if (b.action === 'product') A.setProduct(Number(b.product), !!b.on);
  else throw bad('unknown action');
  return adskState();
}

function mount(app, { isAdmin, json }) {
  const h = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(await fn(req, req.body || {})); }
    catch (e) { if (!e.status) LOG.warn && LOG.warn(`[dashboard] ${req.path}: ${e.message}`); res.status(e.status || 500).json({ error: e.message }); }
  };
  const img = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).end();
    try { const r = await fn(req); res.set('Content-Type', r.type); res.set('Cache-Control', 'private, max-age=604800'); res.send(r.buf); }
    catch (e) { res.status(e.status || 404).end(); }
  };
  app.get('/admin/api/emoji/:id', img((req) => { if (!/^\d{5,25}$/.test(req.params.id)) throw bad('bad id'); return emoji(req.params.id); }));
  app.get('/admin/api/pimg/:id', img((req) => productPic(req.params.id)));
  app.get('/admin/api/cgb', h(() => overview()));
  app.get('/admin/api/cgb/seats', h((req) => seats({ tab: String(req.query.tab || 'active'), q: String(req.query.q || '').slice(0, 80), p: req.query.p })));
  app.get('/admin/api/cgb/renewals', h(() => renewals()));
  app.get('/admin/api/cgb/requests', h(() => requests()));
  app.post('/admin/api/cgb/emailreq/:id', json, h((req, b) => emailRequest(req.params.id, !!b.approve)));
  app.post('/admin/api/cgb/latereq/:id', json, h((req, b) => lateRequest(req.params.id, !!b.approve)));
  app.get('/admin/api/cgb/prices', h(() => prices()));
  app.get('/admin/api/canva', h(() => canvaState()));
  app.post('/admin/api/canva', json, h((req, b) => canvaAct(b)));
  app.get('/admin/api/autodesk', h(() => adskState()));
  app.post('/admin/api/autodesk', json, h((req, b) => adskAct(b)));
  app.get('/admin/api/cgb/old', h((req) => oldWaiting(req.query.days)));
  app.post('/admin/api/cgb/remove', json, h((req, b) => removeWaiting(b)));
  app.get('/admin/api/cgb/panels', h(() => ({ panels: panels() })));
  app.post('/admin/api/cgb/panel', json, h((req, b) => setPanel(b.ref, b.name)));
  app.post('/admin/api/cgb/addseat', json, h((req, b) => addSeat(b)));
  app.get('/admin/api/cgb/ending', h((req) => endingOn(String(req.query.day || ''))));
  app.post('/admin/api/cgb/moveday', json, h((req, b) => moveDay(b)));
  app.get('/admin/api/cgb/check', h(() => renewCheck()));
  app.post('/admin/api/cgb/unlink/:id', json, h((req) => unlinkRenewal(req.params.id)));
  app.post('/admin/api/cgb/prices', json, h((req, b) => (b.monthly != null ? setMonthly(b.monthly) : b.remove ? delCustom(b.remove) : setCustom(b))));
}
function setup({ bot, adminIds, logger }) { BOT = bot; ADMINS = (adminIds || []).map(Number); LOG = logger || console; }

module.exports = { mount, setup, _t: { overview, seats, prices, setMonthly, setCustom, delCustom, emoji, productPic, pics, oldWaiting, removeWaiting, panels, setPanel, addSeat, endingOn, moveDay, renewCheck, canvaState, canvaAct, adskState, adskAct } };
