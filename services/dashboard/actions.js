'use strict';
/**
 * V167.81 — the dashboard becomes the app: everything the owner did in Telegram,
 * done from /admin (phone or PC). Every action goes through the SAME code the
 * bots use, so customers see exactly what they always saw.
 *
 *  💬 Inbox     support bot · Telegram Business private chats · the owner's own
 *               Telegram account (read, reply as himself, mark read) + ✍️ smart reply
 *  🤖 Seats     activate · change email · change dates · cancel (+refund)
 *  💰 Wallets   add / remove balance (+ customer told)
 *  📦 Orders    cancel · refund to wallet
 *  🏷 Products  price · on/off · pause · add stock lines (pre-orders filled, channel told)
 */
const db = require('../../database/db');

let BOT = null, ADMINS = [], LOG = console;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const money = (n) => `$${(Number(n) || 0).toFixed(2)}`;
const cgb = () => { try { const m = require('../../chatgpt-bot'); return m && m.applyEmailChange ? m : null; } catch (_) { return null; } };
const q = () => require('../../database/queries');
const adminId = () => ADMINS[0] || 0;
const audit = (what) => LOG.info && LOG.info(`[dashboard] ${what}`);

// ── 💬 Inbox ─────────────────────────────────────────────────────────────────
const tg = { map: new Map(), at: 0, list: [] };
async function tgClient() {
  const g = require('../autoPoster/gram');
  if (!g.configured()) { const e = new Error('Your Telegram account is not linked (API_ID / API_HASH / GRAM_SESSION)'); e.status = 409; throw e; }
  return g.ensure();
}
async function tgDialogs(force = false) {
  if (!force && Date.now() - tg.at < 20000) return tg.list;
  const cl = await tgClient();
  const ds = await cl.getDialogs({ limit: 120 });
  const list = [];
  for (const d of ds) {
    const e = d.entity;
    if (!e) continue;
    const isUser = e.className === 'User';
    const isGroup = e.className === 'Chat' || (e.className === 'Channel' && e.megagroup);
    if (!(isUser && !e.bot && !e.self) && !isGroup) continue;
    const id = String(d.id);
    tg.map.set(id, e);
    const m = d.message;
    list.push({
      id, kind: isUser ? 'private' : 'group',
      who: d.title || (e.username ? '@' + e.username : id), username: e.username || null,
      unread: d.unreadCount || 0,
      last_message: m ? String(m.message || (m.media ? '[media]' : '')).slice(0, 160) : '',
      last_out: !!(m && m.out),
      last_at: m ? new Date(m.date * 1000).toISOString() : null,
    });
  }
  tg.list = list; tg.at = Date.now();
  return list;
}
async function tgEntity(id) {
  if (!tg.map.has(String(id))) await tgDialogs(true);
  const e = tg.map.get(String(id));
  if (!e) { const err = new Error('chat not found'); err.status = 404; throw err; }
  return e;
}
// V167.88 — the owner's own account (API_ID/hash session) helps the private chats:
// it opens photos saved before the app kept files, and sends when the bot's 24 h window is over.
async function ownerAcct() {
  const g = require('../autoPoster/gram');
  if (!g.configured()) return null;
  const conn = require('../businessInbox').connection();
  try { const me = await g.whoami(); if (conn && Number(conn.owner_id) && Number(me.id) !== Number(conn.owner_id)) return null; } catch (_) { return null; }
  return g.ensure();
}
async function ownerPeer(cl, chatId) {
  try { return await tgEntity(chatId); } catch (_) {}
  const u = require('../businessInbox').usernameOf(chatId);
  if (u) { try { return await cl.getEntity('@' + u); } catch (_) {} }
  return cl.getEntity(Number(chatId));
}
const tgNice = (e) => String((e && e.message) || e).replace(/^ETELEGRAM:\s*\d+\s*Bad Request:\s*/i, '');
const refusedWindow = (m) => /24 hours|PEER_ID_INVALID|BUSINESS_PEER|chat not found|expired|not.*allowed/i.test(String(m));
const tgDocKind = (d) => { const mt = String(d.mimeType || ''); const at = (d.attributes || []).map((a) => a.className);
  if (at.includes('DocumentAttributeSticker')) return 'sticker'; if (/^audio\//.test(mt) || at.includes('DocumentAttributeAudio')) return at.includes('DocumentAttributeAudio') && (d.attributes || []).some((a) => a.voice) ? 'voice' : 'audio';
  if (/^video\//.test(mt)) return 'video'; if (/^image\//.test(mt)) return 'photo'; return 'document'; };
const mediaTag = (m) => (m.media ? `[${(m.media.className || 'media').replace(/^MessageMedia/, '').toLowerCase()}]` : '');

async function inboxList(src) {
  if (src === 'support') {
    const r = require('../supportDesk').list({ days: 30 });
    return { src, available: r.available, chats: r.chats.map((c) => ({ id: String(c.user_id), who: c.who, unread: c.unread, state: c.state,
      last_message: c.last_message, last_out: c.mine_last, last_at: c.last_at ? String(c.last_at).replace(' ', 'T') + 'Z' : null, waiting_minutes: c.waiting_minutes })) };
  }
  if (src === 'business') {
    const r = require('../businessInbox').inbox({ hours: 24 * 30 });
    return { src, available: r.connected, note: r.note, chats: r.chats.map((c) => ({ id: String(c.chat_id), who: c.who, unread: c.unread, state: c.state,
      last_message: c.last_message, last_at: c.last_at ? String(c.last_at).replace(' ', 'T') + 'Z' : null, can_reply: c.can_reply_now || require('../autoPoster/gram').configured(), waiting_minutes: c.waiting_minutes })) };
  }
  if (src === 'tg') {
    const chats = await tgDialogs();
    return { src, available: true, chats: chats.slice().sort((a, b) => (b.unread > 0) - (a.unread > 0) || String(b.last_at).localeCompare(String(a.last_at))) };
  }
  throw Object.assign(new Error('unknown inbox'), { status: 400 });
}

async function inboxThread(src, id) {
  if (src === 'support') {
    const desk = require('../supportDesk');
    const t = desk.thread(id, { limit: 150 });
    if (t.error) throw Object.assign(new Error(t.error), { status: 404 });
    let person = null; try { person = require('../agentTools').businessPerson(t.user_id); } catch (_) {}
    await desk.markRead(t.user_id).catch(() => {});
    return { src, id: String(t.user_id), who: t.who, person, messages: t.messages.map((m) => ({ mid: m.id, mine: m.from === 'support', text: m.media && m.text === `[${m.media}]` ? '' : m.text, media: m.media || null, at: String(m.at).replace(' ', 'T') + 'Z' })) };
  }
  if (src === 'business') {
    const bi = require('../businessInbox');
    const t = bi.thread({ chat: id, limit: 150 });
    if (t.error) throw Object.assign(new Error(t.error), { status: 404 });
    try { bi.markSeen(t.chat_id); } catch (_) {}
    const who = (bi.inbox({ hours: 24 * 30 }).chats.find((c) => String(c.chat_id) === String(t.chat_id)) || {}).who || String(t.chat_id);
    const tag = /^\[(photo|video|voice|audio|file|sticker|message)\]$/;
    const acct = require('../autoPoster/gram').configured();
    return { src, id: String(t.chat_id), who, messages: t.messages.map((m) => {
      const kind = ((m.text || '').match(tag) || [])[1] || m.media || null;
      const viaAcct = m.media && !m.has_file && acct && m.message_id;          // old row → fetched from the owner's account
      const media = m.media === 'old' ? (viaAcct ? (kind === 'file' ? 'document' : kind) : 'old') : m.media || null;
      return { mid: m.id, mine: m.from === 'you', at: String(m.at).replace(' ', 'T') + 'Z',
        text: m.media && tag.test(m.text || '') ? '' : (m.text === '[message]' ? '' : m.text), media, fname: m.file_name || null, old: !!(m.media && !m.has_file && !viaAcct), kind }; }) };
  }
  if (src === 'tg') {
    const cl = await tgClient();
    const e = await tgEntity(id);
    const msgs = await cl.getMessages(e, { limit: 80 });
    const who = (tg.list.find((c) => c.id === String(id)) || {}).who || String(id);
    return { src, id: String(id), who, messages: (msgs || []).filter((m) => m && m.className === 'Message').reverse().map((m) => ({
      mid: Number(m.id), mine: !!m.out, text: String(m.message || ''), media: m.media ? (m.media.photo ? 'photo' : m.media.document ? tgDocKind(m.media.document) : mediaTag(m).replace(/[[\]]/g, '')) : null,
      fname: m.media && m.media.document ? (((m.media.document.attributes || []).find((a) => a.fileName) || {}).fileName || null) : null, at: new Date(m.date * 1000).toISOString(),
      from: m.out ? null : (m.sender && (m.sender.firstName || m.sender.title || m.sender.username)) || null })) };
  }
  throw Object.assign(new Error('unknown inbox'), { status: 400 });
}

async function inboxSend(src, id, text) {
  const t = String(text || '').trim().slice(0, 4000);
  if (!t) throw Object.assign(new Error('empty message'), { status: 400 });
  if (src === 'support') { const r = await require('../supportDesk').send(id, t); if (!r.ok) throw new Error(r.error || 'not sent'); }
  else if (src === 'business') {
    const bi = require('../businessInbox');
    const cid = bi._resolveChat(id);
    if (!cid) throw Object.assign(new Error('chat not found'), { status: 404 });
    const r = await bi.sendReply(cid, t);
    if (!r.ok) {
      const cl = refusedWindow(r.error) ? await ownerAcct().catch(() => null) : null;
      if (!cl) throw new Error(refusedWindow(r.error) ? 'Telegram lets the bot answer only within 24 h of their last message. Link your account (API_ID / API_HASH / GRAM_SESSION) to answer any time.' : tgNice(r.error || 'not sent'));
      const sent = await cl.sendMessage(await ownerPeer(cl, cid), { message: t });
      bi.logOwn(cid, { text: t, messageId: Number(sent && sent.id) || null });
    }
  } else if (src === 'tg') {
    const cl = await tgClient();
    await cl.sendMessage(await tgEntity(id), { message: t });
    tg.at = 0;
  } else throw Object.assign(new Error('unknown inbox'), { status: 400 });
  audit(`reply sent (${src} ${id})`);
  return { ok: true };
}

async function inboxRead(src, id) {
  if (src !== 'tg') return { ok: true };            // support/business: opening the thread marks it
  const cl = await tgClient();
  const e = await tgEntity(id);
  try { await cl.markAsRead(e); } catch (err) {
    const { Api } = require('telegram');
    if (e.className === 'Channel') await cl.invoke(new Api.channels.ReadHistory({ channel: e, maxId: 0 }));
    else await cl.invoke(new Api.messages.ReadHistory({ peer: e, maxId: 0 }));
  }
  tg.at = 0;
  return { ok: true };
}

let countsCache = { at: 0, v: null };
async function inboxCounts() {
  if (countsCache.v && Date.now() - countsCache.at < 15000) return countsCache.v;
  const v = { support: 0, business: 0, tg: 0, seats: 0 };
  try { v.support = require('../supportDesk').list({ days: 30 }).chats.filter((c) => c.state !== 'replied').length; } catch (_) {}
  try { v.business = require('../businessInbox').inbox({ hours: 72 }).waiting; } catch (_) {}
  try { v.tg = (await tgDialogs()).filter((c) => c.unread > 0).length; } catch (_) {}
  try { v.seats = db.prepare(`SELECT COUNT(*) n FROM chatgpt_subscriptions s LEFT JOIN orders o ON o.id = s.order_id WHERE s.status = 'pending' AND COALESCE(o.status,'') <> 'cancelled' AND s.start_date <= date('now','+1 hour')`).get().n; } catch (_) {}
  countsCache = { at: Date.now(), v };
  return v;
}

async function improve(text, context) {
  const ra = require('../replyAssist');
  const a = await ra.analyze(String(text || '').slice(0, 1500), { customerText: String(context || '').slice(0, 400) });
  return { fixed: a.fixed, alt: (a.ai && (a.suggestions || [])[0]) || '', ai: !!a.ai, provider: a.provider || '', grammar: !!a.grammar, note: a.aiOff || '' };
}

// ── 🤖 ChatGPT seats ─────────────────────────────────────────────────────────
function needCgb() { const m = cgb(); if (!m) throw Object.assign(new Error('the ChatGPT Business bot is not running'), { status: 409 }); return m; }
function seat(orderId) {
  const m = needCgb();
  const d = m.seatCardData(Number(orderId));
  if (!d) throw Object.assign(new Error(`no ChatGPT seat for order #${orderId}`), { status: 404 });
  const s = d.sub;
  return { orderId: Number(orderId), status: s.status, email: s.email, start: s.start_date, end: s.end_date, user_id: s.user_id,
    who: d.card.name, panel: d.card.panel, cycle: d.card.cycle, held: d.card.held, kind: String(d.card.kind || '').replace(/<[^>]+>/g, ''),
    paid: d.card.paid, method: d.card.method, renew_intent: s.renew_intent || null, workspace: s.workspace || null };
}
async function seatActivate(orderId) {
  const m = needCgb();
  const r = await m.activateAndNotifySeat(Number(orderId));
  if (!r || !r.ok) throw new Error((r && r.reason) || 'not activated');
  audit(`seat #${orderId} activated`);
  return { ok: true, seat: seat(orderId) };
}
async function seatEmail(orderId, email, invite) {
  const m = needCgb();
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) throw Object.assign(new Error('not a valid email'), { status: 400 });
  const sub = q().getCgbSubscriptionByOrder(Number(orderId));
  if (!sub) throw Object.assign(new Error('seat not found'), { status: 404 });
  if (String(sub.email || '').toLowerCase() === e) throw Object.assign(new Error('that is already the email'), { status: 400 });
  const lines = await m.applyEmailChange(sub, e, invite ? 'i' : 'w', adminId());
  try { await m.showCardAfterEmail(adminId(), lines); } catch (_) {}
  audit(`seat #${orderId} email → ${e}`);
  return { ok: true, report: lines.join('\n').replace(/<[^>]+>/g, ''), seat: seat(orderId) };
}
async function seatDates(orderId, start, end, notify) {
  const m = needCgb();
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  if (!ok(start) || !ok(end) || end <= start) throw Object.assign(new Error('dates must be YYYY-MM-DD and the end after the start'), { status: 400 });
  const r = await m.changeSeatDates(Number(orderId), start, end, { notify: !!notify, adminId: adminId(), note: 'changed in the dashboard' });
  if (!r || r.ok === false) throw new Error((r && r.reason) || 'not changed');
  audit(`seat #${orderId} dates ${start} → ${end}`);
  return { ok: true, told: r.told, seat: seat(orderId) };
}
async function seatCancel(orderId, refund) {
  const m = needCgb();
  const r = await m.cancelSeatOrder(Number(orderId), { refundToWallet: !!refund });
  if (!r || !r.ok) throw new Error((r && r.reason) || 'not cancelled');
  audit(`seat #${orderId} cancelled${refund ? ' + refund' : ''}`);
  return { ok: true, refunded: r.refunded, amount: r.amount };
}

// ── 💰 Wallets ───────────────────────────────────────────────────────────────
async function wallet(userId, amount, reason, notify) {
  const uid = Number(userId), a = Math.round(Number(amount) * 100) / 100;
  if (!uid || !Number.isFinite(a) || a === 0 || Math.abs(a) > 10000) throw Object.assign(new Error('amount must be a number between -10000 and 10000, not 0'), { status: 400 });
  const u = db.prepare('SELECT telegram_id, balance FROM users WHERE telegram_id = ?').get(uid);
  if (!u) throw Object.assign(new Error('customer not found'), { status: 404 });
  const why = String(reason || '').trim().slice(0, 120) || (a > 0 ? 'Added by admin' : 'Removed by admin');
  const before = Number(u.balance) || 0;
  if (a < 0 && before + a < -0.001) throw Object.assign(new Error(`the wallet only has ${money(before)}`), { status: 400 });
  db.transaction(() => {
    db.prepare('UPDATE users SET balance = MAX(0, balance + ?) WHERE telegram_id = ?').run(a, uid);
    q().addTransaction({ userId: uid, type: a > 0 ? 'admin_credit' : 'admin_debit', amount: a, description: `${why} (dashboard)`, refId: null, orderId: null });
  })();
  const after = Number(db.prepare('SELECT balance FROM users WHERE telegram_id = ?').get(uid).balance) || 0;
  let told = false;
  if (notify && BOT) {
    try {
      await BOT.sendMessage(uid, a > 0
        ? `💰 <b>Your wallet was credited</b>\n\n➕ <b>${money(a)}</b>\n📝 ${esc(why)}\n💼 New balance: <b>${money(after)}</b>`
        : `💼 <b>Wallet update</b>\n\n➖ <b>${money(-a)}</b>\n📝 ${esc(why)}\n💼 New balance: <b>${money(after)}</b>`, { parse_mode: 'HTML' });
      told = true;
    } catch (_) {}
  }
  audit(`wallet ${uid} ${a > 0 ? '+' : ''}${a} (${why})`);
  return { ok: true, before, after, told };
}

// ── 📦 Orders ────────────────────────────────────────────────────────────────
async function orderCancel(id, refund, notify) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(id));
  if (!o) throw Object.assign(new Error('order not found'), { status: 404 });
  const hasSeat = (() => { try { return !!q().getCgbSubscriptionByOrder(o.id); } catch (_) { return false; } })();
  if (hasSeat) return seatCancel(o.id, refund);
  if (['cancelled', 'refunded'].includes(o.status)) throw Object.assign(new Error(`already ${o.status}`), { status: 400 });
  const amount = Number(o.total_price) || 0;
  const paid = !!o.paid_at || ['delivered', 'paid', 'awaiting_delivery'].includes(o.status);
  db.transaction(() => {
    db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(refund && paid ? 'refunded' : 'cancelled', o.id);
    if (refund && paid && amount > 0) {
      db.prepare('UPDATE users SET balance = balance + ? WHERE telegram_id = ?').run(amount, o.user_id);
      q().addTransaction({ userId: o.user_id, type: 'refund', amount, description: `Refund order #${o.id} (dashboard)`, refId: null, orderId: o.id });
    }
  })();
  let told = false;
  if (notify && BOT) {
    try {
      await BOT.sendMessage(o.user_id, refund && paid
        ? `↩️ <b>Order #${o.id} refunded</b>\n\n<b>${money(amount)}</b> is back in your wallet.`
        : `❌ <b>Order #${o.id} was cancelled.</b>`, { parse_mode: 'HTML' });
      told = true;
    } catch (_) {}
  }
  audit(`order #${o.id} ${refund && paid ? 'refunded' : 'cancelled'}`);
  return { ok: true, refunded: refund && paid ? amount : 0, told };
}

// ── 🏷 Products ──────────────────────────────────────────────────────────────
function productUpdate(id, b) {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(id));
  if (!p) throw Object.assign(new Error('product not found'), { status: 404 });
  const set = [], args = [];
  if (b.price != null) { const v = Number(b.price); if (!(v > 0 && v < 100000)) throw Object.assign(new Error('bad price'), { status: 400 }); set.push('price = ?'); args.push(Math.round(v * 100) / 100); }
  if (b.cost_price != null && b.cost_price !== '') { const v = Number(b.cost_price); if (!(v >= 0)) throw Object.assign(new Error('bad cost'), { status: 400 }); set.push('cost_price = ?'); args.push(v); }
  if (b.is_active != null) { set.push('is_active = ?'); args.push(b.is_active ? 1 : 0); }
  if (b.sales_paused != null) { set.push('sales_paused = ?'); args.push(b.sales_paused ? 1 : 0); }
  if (b.title != null && String(b.title).trim()) { set.push('title = ?'); args.push(String(b.title).trim().slice(0, 200)); }
  if (!set.length) return { ok: true };
  db.prepare(`UPDATE products SET ${set.join(', ')} WHERE id = ?`).run(...args, p.id);
  audit(`product #${p.id} updated: ${set.join(', ')}`);
  return { ok: true };
}
async function productStock(id, text, { supplier = null, unitCost = null, announce = true } = {}) {
  const items = require('../../database/items');
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(id));
  if (!p) throw Object.assign(new Error('product not found'), { status: 404 });
  // one item per line (or the shop's own "AYMEN" separator)
  const raw = String(text || '');
  const parts = /AYMEN/.test(raw) ? raw : raw.split(/\r?\n/).filter((l) => l.trim()).join('AYMEN');
  const { valid } = items.validateLines(parts);
  if (!valid.length) throw Object.assign(new Error('no item found — one account / key per line'), { status: 400 });
  const prev = Number(p.stock_quantity) || 0;
  const count = items.insertItems(p.id, valid, supplier, unitCost === '' || unitCost == null ? null : Number(unitCost));
  const after = q().adjustStockQuantity(p.id, count).after;
  if (BOT) {
    try { await require('../preorderFulfill').afterRestock(BOT, p.id, adminId()); } catch (_) {}
    try { await require('../stockAlerts').evaluateStock(BOT, p.id); } catch (_) {}
    if (announce) {
      try {
        const n = require('../notifications');
        const fresh = q().getProduct(p.id);
        const me = await BOT.getMe().catch(() => ({ username: '' }));
        await n.autoPublishWithPhoto(BOT, fresh, n.buildStockUpdateText(fresh, count), { inline_keyboard: [[{ text: '🛒 Buy now', url: `https://t.me/${me.username}?start=p_${fresh.id}` }]] });
      } catch (e) { LOG.warn && LOG.warn(`[dashboard] stock broadcast: ${e.message}`); }
    }
    if (prev === 0 && after > 0) { try { await require('../../handlers/buy').notifyBackInStockSubscribers(BOT, p.id); } catch (_) {} }
  }
  audit(`product #${p.id} +${count} stock`);
  return { ok: true, added: count, before: prev, after };
}

// ── routes ───────────────────────────────────────────────────────────────────
function mount(app, { isAdmin, json }) {
  const h = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(await fn(req, req.body || {})); }
    catch (e) { if (!e.status) LOG.warn && LOG.warn(`[dashboard] ${req.path}: ${e.message}`); res.status(e.status || 500).json({ error: e.message }); }
  };
  const src = (v) => (['support', 'business', 'tg'].includes(v) ? v : 'support');
  app.get('/admin/api/inbox/counts', h(() => inboxCounts()));
  app.get('/admin/api/inbox/list', h((req) => inboxList(src(req.query.src))));
  app.get('/admin/api/inbox/thread', h((req) => inboxThread(src(req.query.src), String(req.query.id || ''))));
  app.post('/admin/api/inbox/send', json, h((req, b) => inboxSend(src(b.src), String(b.id || ''), b.text)));
  app.post('/admin/api/inbox/read', json, h((req, b) => inboxRead(src(b.src), String(b.id || ''))));
  app.post('/admin/api/inbox/improve', json, h((req, b) => improve(b.text, b.context)));

  app.get('/admin/api/seat/:id', h((req) => seat(req.params.id)));
  app.post('/admin/api/seat/:id/activate', json, h((req) => seatActivate(req.params.id)));
  app.post('/admin/api/seat/:id/email', json, h((req, b) => seatEmail(req.params.id, b.email, b.invite)));
  app.post('/admin/api/seat/:id/dates', json, h((req, b) => seatDates(req.params.id, b.start, b.end, b.notify)));
  app.post('/admin/api/seat/:id/cancel', json, h((req, b) => seatCancel(req.params.id, b.refund)));

  app.get('/admin/api/seats/find', h((req) => {
    const v = String(req.query.q || '').trim().replace(/^@/, '').toLowerCase().slice(0, 80);
    if (!v) return { rows: [] };
    return { rows: db.prepare(`SELECT s.order_id, s.email, s.status, s.end_date, u.username, u.first_name, s.user_id FROM chatgpt_subscriptions s
      LEFT JOIN users u ON u.telegram_id = s.user_id WHERE lower(s.email) LIKE ? OR lower(COALESCE(u.username,'')) LIKE ? OR CAST(s.user_id AS TEXT) = ?
      ORDER BY s.id DESC LIMIT 30`).all(`%${v}%`, `%${v}%`, v) };
  }));
  app.get('/admin/api/customer/:id/money', h((req) => {
    const ms = require('../moneySource');
    return { html: ms.report(ms.audit(Number(req.params.id))).replace(/\n/g, '<br>') };
  }));
  app.post('/admin/api/customer/:id/wallet', json, h((req, b) => wallet(req.params.id, b.amount, b.reason, b.notify !== false)));
  // V168.08: keep a buyer out of sales / revenue / profit stats (the owner's own purchases).
  app.post('/admin/api/customer/:id/notcounted', json, h((req, b) => {
    const on = b.on ? 1 : 0;
    const r = db.prepare('UPDATE users SET not_counted=? WHERE telegram_id=?').run(on, Number(req.params.id));
    if (!r.changes) throw Object.assign(new Error('customer not found'), { status: 404 });
    audit(`customer ${req.params.id} ${on ? 'excluded from' : 'counted in'} profit stats`);
    return { ok: true, not_counted: on };
  }));
  app.post('/admin/api/order/:id/cancel', json, h((req, b) => orderCancel(req.params.id, !!b.refund, b.notify !== false)));
  app.post('/admin/api/product/:id', json, h((req, b) => productUpdate(req.params.id, b)));
  mount2(app, { isAdmin, json });
  app.post('/admin/api/product/:id/stock', require('express').json({ limit: '1mb' }), h((req, b) => productStock(req.params.id, b.text, { supplier: b.supplier || null, unitCost: b.unit_cost, announce: b.announce !== false })));
}


// ═══ V167.82 — stage 2 ═══════════════════════════════════════════════════════

// ── media in the inbox ──
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  oga: 'audio/ogg', ogg: 'audio/ogg', opus: 'audio/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', pdf: 'application/pdf', txt: 'text/plain' };
const mimeOf = (link, fallback) => MIME[(String(link).split('?')[0].split('.').pop() || '').toLowerCase()] || fallback || 'application/octet-stream';
async function viaBot(bot, fileId, fallbackType, name) {
  const link = await bot.getFileLink(fileId);
  const resp = await require('axios').get(link, { responseType: 'arraybuffer', timeout: 30000, maxContentLength: 25 * 1024 * 1024 });
  const ext = (String(link).split('?')[0].split('.').pop() || '').toLowerCase();
  return { buf: Buffer.from(resp.data), type: mimeOf(link, fallbackType), name: name || `file.${ext}` };
}
function supportBotInst() { try { const b = require('../../support-bot'); return b && b.sendMessage ? b : null; } catch (_) { return null; } }
async function mediaGet(src, id, mid) {
  if (src === 'support') {
    const r = db.prepare('SELECT media_type, file_id FROM support_messages WHERE id = ? AND user_id = ?').get(Number(mid), Number(id));
    if (!r || !r.file_id) throw Object.assign(new Error('no file'), { status: 404 });
    const b = supportBotInst();
    if (!b) throw Object.assign(new Error('support bot is not running'), { status: 409 });
    return viaBot(b, r.file_id, r.media_type === 'photo' ? 'image/jpeg' : null, null);
  }
  if (src === 'business') {
    const bi = require('../businessInbox');
    const m = bi.mediaOf(mid, id);
    if (m) { try { return await viaBot(m.bot, m.fileId, m.type === 'photo' ? 'image/jpeg' : null, m.name); } catch (e) { if (!bi.rowOf(mid, id)?.message_id) throw e; } }
    const row = bi.rowOf(mid, id);
    if (!row || !row.message_id) throw Object.assign(new Error('no file'), { status: 404 });
    const cl = await ownerAcct();
    if (!cl) throw Object.assign(new Error('no file'), { status: 404 });
    const [msg] = await cl.getMessages(await ownerPeer(cl, row.chat_id), { ids: [Number(row.message_id)] });
    if (!msg || !msg.media) throw Object.assign(new Error('no file'), { status: 404 });
    const buf = await cl.downloadMedia(msg, {});
    const doc = msg.media.document; const fn = doc && (doc.attributes || []).find((a) => a.fileName);
    return { buf: Buffer.from(buf), type: msg.media.photo ? 'image/jpeg' : (doc && doc.mimeType) || 'application/octet-stream', name: fn ? fn.fileName : `file-${mid}${msg.media.photo ? '.jpg' : ''}` };
  }
  if (src === 'tg') {
    const cl = await tgClient();
    const e = await tgEntity(id);
    const [m] = await cl.getMessages(e, { ids: [Number(mid)] });
    if (!m || !m.media) throw Object.assign(new Error('no file'), { status: 404 });
    const buf = await cl.downloadMedia(m, {});
    const doc = m.media.document;
    const type = m.media.photo ? 'image/jpeg' : (doc && doc.mimeType) || 'application/octet-stream';
    const fn = doc && (doc.attributes || []).find((a) => a.fileName);
    return { buf: Buffer.from(buf), type, name: fn ? fn.fileName : `file-${mid}${m.media.photo ? '.jpg' : ''}` };
  }
  throw Object.assign(new Error('no media here'), { status: 400 });
}
async function mediaSend(src, id, { buffer, filename, contentType, caption }) {
  if (!buffer || !buffer.length) throw Object.assign(new Error('empty file'), { status: 400 });
  if (src === 'support') {
    const b = supportBotInst();
    if (!b || !b.deskReplyMedia) throw Object.assign(new Error('support bot is not running'), { status: 409 });
    const r = await b.deskReplyMedia(id, { buffer, filename, contentType, caption });
    if (!r.ok) throw new Error(r.error || 'not sent');
  } else if (src === 'tg') {
    const cl = await tgClient();
    const { CustomFile } = require('telegram/client/uploads');
    await cl.sendFile(await tgEntity(id), { file: new CustomFile(filename || 'file', buffer.length, '', buffer), caption: caption || '', forceDocument: !/^image\//.test(contentType || '') });
    tg.at = 0;
  } else if (src === 'business') {
    const bi = require('../businessInbox');
    const cid = bi._resolveChat(id);
    if (!cid) throw Object.assign(new Error('chat not found'), { status: 404 });
    const r = await bi.sendMedia(cid, { buffer, filename, contentType, caption });
    if (!r.ok) {
      const cl = refusedWindow(r.error) ? await ownerAcct().catch(() => null) : null;
      if (!cl) throw new Error(refusedWindow(r.error) ? 'Telegram lets the bot answer only within 24 h of their last message. Link your account to answer any time.' : tgNice(r.error || 'not sent'));
      const { CustomFile } = require('telegram/client/uploads');
      const isPic = /^image\//.test(contentType || '');
      const sent = await cl.sendFile(await ownerPeer(cl, cid), { file: new CustomFile(filename || 'file', buffer.length, '', buffer), caption: caption || '', forceDocument: !isPic });
      bi.logOwn(cid, { text: caption || '', messageId: Number(sent && sent.id) || null, media: isPic ? 'photo' : 'document', fileName: filename || null });
    }
  } else throw Object.assign(new Error('unknown inbox'), { status: 400 });
  audit(`file sent (${src} ${id}, ${filename})`);
  return { ok: true };
}

// ── saved quick replies ──
function quickReplies() { try { return JSON.parse(q().getSetting('dash_quick_replies', '[]')) || []; } catch (_) { return []; } }
function saveQuickReplies(list) {
  const clean = (Array.isArray(list) ? list : []).map((x) => ({ k: String(x.k || '').trim().slice(0, 30), t: String(x.t || '').trim().slice(0, 1500) })).filter((x) => x.t).slice(0, 60);
  q().setSetting('dash_quick_replies', JSON.stringify(clean));
  return { ok: true, list: clean };
}

// ── who is this person (side panel of a chat) ──
function person(id) {
  const uid = Number(id);
  const u = db.prepare('SELECT telegram_id id, username, first_name, balance, created_at, language FROM users WHERE telegram_id = ?').get(uid);
  if (!u) return { known: false };
  const st = db.prepare(`SELECT COUNT(*) n, IFNULL(SUM(total_price),0) s FROM orders WHERE user_id = ? AND status IN ('delivered','paid','awaiting_delivery')`).get(uid);
  const orders = db.prepare(`SELECT o.id, o.status, o.total_price, o.created_at, p.title FROM orders o LEFT JOIN products p ON p.id = o.product_id WHERE o.user_id = ? ORDER BY o.id DESC LIMIT 6`).all(uid)
    .map((o) => ({ ...o, title: String(o.title || '').replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '').replace(/<[^>]+>/g, '').trim() }));
  let seats = [];
  try { seats = db.prepare(`SELECT order_id, email, status, start_date, end_date FROM chatgpt_subscriptions WHERE user_id = ? AND status IN ('pending','active') ORDER BY end_date DESC LIMIT 6`).all(uid); } catch (_) {}
  return { known: true, ...u, orders_count: st.n, spent: st.s, orders, seats };
}

// ── 💵 deposits waiting for a decision ──
function deposits() {
  const rows = db.prepare(`SELECT r.*, u.username, u.first_name FROM deposit_reviews r LEFT JOIN users u ON u.telegram_id = r.user_id WHERE r.status = 'pending' ORDER BY r.id DESC LIMIT 100`).all();
  const done = db.prepare(`SELECT r.*, u.username FROM deposit_reviews r LEFT JOIN users u ON u.telegram_id = r.user_id WHERE r.status <> 'pending' ORDER BY r.id DESC LIMIT 20`).all();
  return { pending: rows, recent: done };
}
async function depositDecide(id, approve) {
  const Q = q();
  const r = Q.getDepositReview(Number(id));
  if (!r || r.status !== 'pending') throw Object.assign(new Error('already handled'), { status: 400 });
  if (!approve) { Q.resolveDepositReview(r.id, 'rejected', 'Rejected in the dashboard', adminId()); audit(`deposit review #${r.id} rejected`); return { ok: true, status: 'rejected' }; }
  try {
    Q.saveUsedTxid({ txid: r.txid, userId: r.user_id, amount: r.amount, network: r.network, asset: 'USDT', address: r.address || null });
  } catch (e) {
    Q.resolveDepositReview(r.id, 'rejected', 'TxID already credited', adminId());
    throw Object.assign(new Error('this TxID was already credited — marked rejected'), { status: 409 });
  }
  Q.updateBalance(r.user_id, Number(r.amount));
  Q.addTransaction({ userId: r.user_id, type: 'deposit', amount: Number(r.amount), description: `USDT ${r.network} top-up (manually approved)`, refId: r.txid, orderId: null });
  Q.resolveDepositReview(r.id, 'approved', 'Approved in the dashboard', adminId());
  if (BOT) {
    const fresh = Q.getUser(r.user_id);
    BOT.sendMessage(r.user_id, `✅ <b>Deposit Credited</b>\n\n💵 <b>${Number(r.amount).toFixed(6)} USDT</b> has been added to your wallet after review.\n💰 <b>New balance:</b> ${money(fresh && fresh.balance)}`, { parse_mode: 'HTML' }).catch(() => {});
  }
  audit(`deposit review #${r.id} approved (${r.amount} → ${r.user_id})`);
  return { ok: true, status: 'approved' };
}

// ── 🏷 new product ──
async function photoFileId(buffer, contentType) {
  if (!buffer || !buffer.length || !BOT) return null;
  const sent = await BOT.sendPhoto(adminId(), buffer, { caption: '🖼 Product photo (uploaded from the dashboard)', disable_notification: true }, { filename: 'product.jpg', contentType: contentType || 'image/jpeg' });
  return sent && sent.photo ? sent.photo[sent.photo.length - 1].file_id : null;
}
async function productCreate(b) {
  const Q = q();
  const title = String(b.title || '').trim().slice(0, 200);
  const price = Number(b.price);
  if (!title) throw Object.assign(new Error('the name is required'), { status: 400 });
  if (!(price > 0 && price < 100000)) throw Object.assign(new Error('bad price'), { status: 400 });
  let image = null;
  if (b.photo_b64) image = await photoFileId(Buffer.from(String(b.photo_b64).replace(/^data:[^,]+,/, ''), 'base64'), b.photo_type);
  const id = Number(Q.insertProduct({ title, description: String(b.description || '').slice(0, 3500), warranty: String(b.warranty || '').slice(0, 300), price,
    requiresEmail: b.requires_email ? 1 : 0, imageFileId: image }));
  if (b.category_id) { try { Q.updateProduct(id, 'category_id', Number(b.category_id)); } catch (_) {} }
  if (b.cost_price !== '' && b.cost_price != null && Number(b.cost_price) >= 0) { try { Q.updateProduct(id, 'cost_price', Number(b.cost_price)); } catch (_) {} }
  let added = 0;
  if (String(b.stock || '').trim()) added = (await productStock(id, b.stock, { announce: false })).added;
  if (b.announce !== false && BOT) {
    try {
      const n = require('../notifications');
      const fresh = Q.getProduct(id);
      const me = await BOT.getMe().catch(() => ({ username: '' }));
      await n.autoPublishWithPhoto(BOT, fresh, n.buildNewProductText(fresh), { inline_keyboard: [[{ text: '🛒 Buy now', url: `https://t.me/${me.username}?start=p_${id}` }]] });
    } catch (e) { LOG.warn && LOG.warn(`[dashboard] new product broadcast: ${e.message}`); }
  }
  audit(`product #${id} created (${title})`);
  return { ok: true, id, added };
}
function categories() { try { return q().getAllCategories(); } catch (_) { return []; } }

// ── 📣 broadcast ──
let bc = { running: false, sent: 0, failed: 0, total: 0, startedAt: null, endedAt: null, target: null };
async function broadcast({ text, target }) {
  const t = String(text || '').trim();
  if (t.length < 2) throw Object.assign(new Error('write the message'), { status: 400 });
  if (!BOT) throw Object.assign(new Error('the shop bot is not running'), { status: 409 });
  const n = require('../notifications');
  const html = esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  if (target === 'channel') { await n.autoPublish(BOT, html); audit('broadcast to channel + group'); return { ok: true, done: true }; }
  if (target !== 'users') throw Object.assign(new Error('unknown target'), { status: 400 });
  if (bc.running) throw Object.assign(new Error('a broadcast is already running'), { status: 409 });
  const users = db.prepare('SELECT telegram_id FROM users WHERE COALESCE(is_banned,0) = 0').all();
  bc = { running: true, sent: 0, failed: 0, total: users.length, startedAt: new Date().toISOString(), endedAt: null, target };
  (async () => {
    for (const u of users) {
      try { await BOT.sendMessage(u.telegram_id, html, { parse_mode: 'HTML', disable_web_page_preview: true }); bc.sent++; }
      catch (e) { bc.failed++; const w = e.response && e.response.body && e.response.body.parameters && e.response.body.parameters.retry_after; if (w) await new Promise((r) => setTimeout(r, (w + 1) * 1000)); }
      await new Promise((r) => setTimeout(r, 45));
    }
    bc.running = false; bc.endedAt = new Date().toISOString();
    audit(`broadcast to users: ${bc.sent} sent, ${bc.failed} failed`);
  })();
  return { ok: true, ...bc };
}

// ── ⚙️ settings ──
function settingsGet() {
  const Q = q();
  const night = (() => { try { const N = require('../supportNight'); return { on: N.window().on, hours: N.label().replace(' GMT+1', ''), message: Q.getSetting('support_night_message', ''), def: N.DEFAULT_MSG }; } catch (_) { return null; } })();
  const yt = (() => { try { const s = require('../ytShorts/store'); return { auto: s.get('auto'), times: s.get('times'), tt_on: s.get('tt_on'), per_video: s.get('per_video') }; } catch (_) { return null; } })();
  const sup = (() => { try { return db.prepare('SELECT id, name, kind, enabled, last_error FROM sup_links ORDER BY id').all(); } catch (_) { return []; } })();
  return { night, yt, suppliers: sup, quick: quickReplies(), smart: { gemini: !!process.env.GEMINI_API_KEY, openai: !!process.env.OPENAI_API_KEY } };
}
function settingsSave(b) {
  const Q = q();
  if (b.night) {
    const n = b.night;
    if ('on' in n) Q.setSetting('support_night_on', n.on ? '1' : '0');
    if (n.hours) { const m = /^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/.exec(String(n.hours).trim()); if (!m) throw Object.assign(new Error('hours look like 00:00-08:00'), { status: 400 }); Q.setSetting('support_night_from', m[1].padStart(5, '0')); Q.setSetting('support_night_to', m[2].padStart(5, '0')); }
    if ('message' in n) Q.setSetting('support_night_message', String(n.message || '').slice(0, 2000));
  }
  if (b.yt) { const s = require('../ytShorts/store'); for (const k of ['auto', 'tt_on']) if (k in b.yt) s.set(k, b.yt[k] ? '1' : '0'); }
  if (b.supplier && b.supplier.id) db.prepare('UPDATE sup_links SET enabled = ? WHERE id = ?').run(b.supplier.enabled ? 1 : 0, Number(b.supplier.id));
  if (b.quick) saveQuickReplies(b.quick);
  audit(`settings saved: ${Object.keys(b).join(', ')}`);
  return settingsGet();
}

function mount2(app, { isAdmin, json }) {
  const h = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(await fn(req, req.body || {})); }
    catch (e) { if (!e.status) LOG.warn && LOG.warn(`[dashboard] ${req.path}: ${e.message}`); res.status(e.status || 500).json({ error: e.message }); }
  };
  const big = require('express').json({ limit: '12mb' });
  app.get('/admin/api/inbox/media', async (req, res) => {
    if (!isAdmin(req)) return res.status(401).end();
    try {
      const m = await mediaGet(String(req.query.src), String(req.query.id || ''), String(req.query.mid || ''));
      res.set('Content-Type', m.type); res.set('Cache-Control', 'private, max-age=86400');
      res.set('Content-Disposition', `${/^image\//.test(m.type) ? 'inline' : 'attachment'}; filename="${String(m.name).replace(/[^\w.\-]/g, '_')}"`);
      res.send(m.buf);
    } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
  });
  app.post('/admin/api/inbox/file', require('express').raw({ type: () => true, limit: '20mb' }), h((req) => mediaSend(String(req.query.src), String(req.query.id || ''),
    { buffer: req.body, filename: String(req.query.name || 'file').slice(0, 120), contentType: String(req.headers['content-type'] || ''), caption: String(req.query.caption || '').slice(0, 900) })));
  app.get('/admin/api/inbox/person', h((req) => person(req.query.id)));
  app.get('/admin/api/quick', h(() => ({ list: quickReplies() })));
  app.post('/admin/api/quick', json, h((req, b) => saveQuickReplies(b.list)));
  app.get('/admin/api/deposits', h(() => deposits()));
  app.post('/admin/api/deposit/:id', json, h((req, b) => depositDecide(req.params.id, !!b.approve)));
  app.get('/admin/api/categories', h(() => ({ list: categories() })));
  app.post('/admin/api/products/new', big, h((req, b) => productCreate(b)));
  app.post('/admin/api/broadcast', json, h((req, b) => broadcast(b)));
  app.get('/admin/api/broadcast', h(() => bc));
  app.get('/admin/api/settings', h(() => settingsGet()));
  app.post('/admin/api/settings', json, h((req, b) => settingsSave(b)));
}

function setup({ bot, adminIds, logger }) { BOT = bot; ADMINS = (adminIds || []).map(Number); LOG = logger || console; }

module.exports = { mount, setup, _t: { wallet, orderCancel, productUpdate, productStock, inboxList, inboxThread, inboxSend, improve, seat, person, deposits, depositDecide, productCreate, broadcast, bcState: () => bc, settingsGet, settingsSave, quickReplies, saveQuickReplies, mediaSend, mediaGet } };
