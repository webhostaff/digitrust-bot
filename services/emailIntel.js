'use strict';

/**
 * V168.03 — Scanner / Email 360 (ported from the owner's Python "refund triage" scanner).
 *
 *   search(q)        emails the shop knows that match q (DB + Market Scout index)
 *   profile(email)   EVERYTHING about one email: ChatGPT seats (+ renewal chain), orders, manual deliveries,
 *                    refunds, the customer who owns it, and every Telegram mention (complaints / deliveries),
 *                    with a derived status (active / ending / ended / closed / refunded) and a timeline.
 *   scan({days})     recent account-problem / refund complaints (support + business + synced chats), each linked
 *                    to an email, multilingual, with a confidence and a category — the old scanner's job, live.
 *
 * Read-only. The shop DB is authoritative; Telegram mentions add context the DB cannot have (a customer saying
 * "my account was closed"). Account passwords are never read or shown — only emails.
 */

const raw = require('../database/db');
const logger = require('../utils/logger');

const EMAIL_RE = /(?<![A-Za-z0-9._%+\-])([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})/g;
const norm = (e) => String(e || '').trim().replace(/[,;.:)\]}>]+$/, '').toLowerCase();
const isEmail = (e) => /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(String(e || ''));
const clean = (t) => String(t || '').replace(/\[emoji:\d+\]/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => { const s = clean(t); return s.length > n ? `${s.slice(0, n)}…` : s; };
const emailsIn = (t) => { const out = []; const seen = new Set(); for (const m of String(t || '').matchAll(EMAIL_RE)) { const e = norm(m[1]); if (isEmail(e) && !seen.has(e)) { seen.add(e); out.push(e); } } return out; };
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const has = (t) => safe(() => !!raw.prepare(`SELECT 1 FROM sqlite_master WHERE type='table' AND name=?`).get(t), false);
const cols = (t) => safe(() => new Set(raw.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name)), new Set());

// ── multilingual complaint detection (ported) ───────────────────────────────
const CATEGORIES = [
  ['closed', /\b(closed|close[dz]?|shut ?down|terminat|مغلق|مسكّ?ر|مسكر|تسكّ?ر|تسكر|سكّ?ر|انغلق|fermé|cerrad|encerrad|geschlossen|kapandı|закры)/i],
  ['disabled', /\b(disabled|deactivat|banned|ban\b|suspend|blocked|معطّ?ل|معطل|محظور|موقوف|حظر|désactiv|suspend|inhabilitad|suspendid|gesperrt|deaktiv|yasaklandı|askıya|заблокир|отключ)/i],
  ['lost_access', /\b(lost access|can'?t (log|sign) ?in|cannot (log|sign)|can'?t (get|access)|no (longer )?access|kicked out|logged out|ما نجمش ندخل|ما يدخلش|ما عادش|مانيش قادر|فقدت|dégagé|accès perdu|no puedo (entrar|acceder)|sem acesso|kein zugriff|giriş yapamıyorum|нет доступа|не могу войти)/i],
  ['workspace', /\b(workspace|team|membership) (removed|closed|deleted|gone|left|disbanded)|removed from (the )?(workspace|team)|طردت|انحذفت من|خرجت من/i],
  ['sub_stopped', /\b(subscription (stopped|ended|cancell?ed|gone|expired)|plan (ended|cancell?ed)|no longer (working|active)|stopped working|not working (any ?more)?|ما يخدمش|وقف يخدم|توقّف|اشتراك.*(توقف|انتهى|وقف)|abonnement.*(arrêté|annulé)|suscripción.*(cancelad|terminad)|dejó de funcionar)/i],
  ['login', /\b(login|log ?in|sign ?in) (problem|issue|error|fail|not working)|wrong password|password (not|doesn'?t) work|can'?t login|otp.*(not|لا).*(work|يجي)|كلمة.*(غلط|ما تخدمش)|mot de passe.*(incorrect|marche pas)|problema.*(acceso|inicio)/i],
  ['refund', /\b(refund|money ?back|reimburs|chargeback|replace(ment)?|exchange|another (one|account)|new account|املي|ارجاع|رجّع|رجعلي|استرجاع|فلوسي|تعويض|بدّل|بدل|حساب (اخر|جديد|آخر)|rembo-?urs|rembours|reembols|devolución|erstattung|iade|возврат|замен)/i],
  ['not_working', /\b(problem|issue|error|not ?working|doesn'?t work|broken|مشكل|مشكلة|ما يخدمش|خايب|عطب|problème|problema|sorun|проблема)\b/i],
];
const CONTEXT = /(account|email|e-mail|login|sub|subscription|chatgpt|gpt|workspace|team|invite|حساب|اشتراك|ايميل|إيميل|compte|cuenta|conta)/i;

function classify(text) {
  const t = String(text || '');
  if (!t) return null;
  for (const [cat, re] of CATEGORIES) {
    if (re.test(t) && (cat === 'refund' || cat === 'closed' || cat === 'disabled' || CONTEXT.test(t))) return cat;
  }
  return null;
}

// ── search ──────────────────────────────────────────────────────────────────
function search(q, limit = 25) {
  const term = String(q || '').trim().toLowerCase();
  if (term.length < 2) return [];
  const like = `%${term}%`;
  const found = new Map();
  const add = (email, where) => { const e = norm(email); if (!isEmail(e)) return; const r = found.get(e) || { email: e, in: new Set() }; r.in.add(where); found.set(e, r); };
  safe(() => { for (const r of raw.prepare(`SELECT DISTINCT email FROM chatgpt_subscriptions WHERE email LIKE ? COLLATE NOCASE LIMIT 60`).all(like)) add(r.email, 'seat'); });
  safe(() => { for (const r of raw.prepare(`SELECT DISTINCT email FROM orders WHERE email LIKE ? COLLATE NOCASE LIMIT 60`).all(like)) add(r.email, 'order'); });
  if (has('manual_deliveries')) safe(() => { for (const r of raw.prepare(`SELECT DISTINCT email FROM manual_deliveries WHERE email LIKE ? COLLATE NOCASE LIMIT 40`).all(like)) add(r.email, 'delivery'); });
  if (has('refund_requests') && cols('refund_requests').has('affected_account')) safe(() => { for (const r of raw.prepare(`SELECT DISTINCT affected_account e FROM refund_requests WHERE affected_account LIKE ? COLLATE NOCASE LIMIT 40`).all(like)) add(r.e, 'refund'); });
  // Market Scout messages (bots/groups/channels) — pull emails out of matching texts
  if (has('scout_msgs')) safe(() => { for (const r of raw.prepare(`SELECT text FROM scout_msgs WHERE text LIKE ? LIMIT 120`).all(like)) for (const e of emailsIn(r.text)) if (e.includes(term)) add(e, 'telegram'); });
  return [...found.values()].slice(0, limit).map((r) => ({ email: r.email, seen_in: [...r.in] }))
    .sort((a, b) => b.seen_in.length - a.seen_in.length);
}

// ── the owner's ChatGPT-business card format, parsed out of a Telegram message ──
const G = {
  end: /\bend\s*date[\s:*_`]*(\d{4}-\d{2}-\d{2})/i,
  start: /\bstart\s*date[\s:*_`]*(\d{4}-\d{2}-\d{2})/i,
  renewal: /renewal\s+of[\s*_`]*([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})[\s*_`]*\(\s*ended\s*(\d{4}-\d{2}-\d{2})/i,
  order: /\border[\s:*_`#]*#?\s*(\d+)/i,
  cancelled: /\b(cancell?ed|refunded|rejected)\b/i,
};

// ── profile ─────────────────────────────────────────────────────────────────
function profile(emailRaw) {
  const email = norm(emailRaw);
  if (!isEmail(email)) return { error: 'not a valid email' };
  const out = { email, seats: [], orders: [], deliveries: [], refunds: [], customer: null, telegram: [], timeline: [], status: 'unknown', renewal_chain: [] };

  // seats (+ renewal chain both directions)
  const seatCols = cols('chatgpt_subscriptions');
  const seats = safe(() => raw.prepare(`SELECT * FROM chatgpt_subscriptions WHERE lower(email)=? ORDER BY id`).all(email), []);
  // follow renewed_from backwards and forwards
  const chain = new Set(seats.map((s) => s.id));
  if (seatCols.has('renewed_from')) {
    let grow = true;
    while (grow) {
      grow = false;
      const ids = [...chain];
      for (const r of safe(() => raw.prepare(`SELECT id, renewed_from FROM chatgpt_subscriptions WHERE renewed_from IN (${ids.map(() => '?').join(',')}) OR id IN (SELECT renewed_from FROM chatgpt_subscriptions WHERE id IN (${ids.map(() => '?').join(',')}))`).all(...ids, ...ids), [])) if (!chain.has(r.id)) { chain.add(r.id); grow = true; }
    }
  }
  const chainSeats = chain.size ? safe(() => raw.prepare(`SELECT * FROM chatgpt_subscriptions WHERE id IN (${[...chain].map(() => '?').join(',')}) ORDER BY id`).all(...chain), seats) : seats;
  out.seats = chainSeats.map((s) => ({ id: s.id, order_id: s.order_id, email: s.email, status: s.status, start: s.start_date, end: s.end_date, panel: s.workspace || null, renew_intent: s.renew_intent || null, renewed_from: s.renewed_from || null, price: s.final_price || s.base_price || null, user_id: s.user_id || null }));
  out.renewal_chain = out.seats.filter((s) => norm(s.email) !== email).map((s) => s.email);

  // orders
  out.orders = safe(() => raw.prepare(`SELECT id, user_id, product_id, quantity, total_price, payment_method, status, created_at FROM orders WHERE lower(email)=? ORDER BY id DESC`).all(email), [])
    .map((o) => ({ id: o.id, user_id: o.user_id, product: safe(() => clean(raw.prepare('SELECT title FROM products WHERE id=?').get(o.product_id).title), null), qty: o.quantity, paid: o.total_price, method: o.payment_method, status: o.status, at: o.created_at }));

  // manual deliveries
  if (has('manual_deliveries')) out.deliveries = safe(() => raw.prepare(`SELECT id, order_id, user_id, status, created_at, delivered_at FROM manual_deliveries WHERE lower(email)=? ORDER BY id DESC`).all(email), []);

  // refunds (affected_account holds the email)
  if (has('refund_requests')) {
    const rc = cols('refund_requests');
    const key = rc.has('affected_account') ? 'affected_account' : null;
    if (key) out.refunds = safe(() => raw.prepare(`SELECT id, user_id, order_id, reason, status, amount, created_at, resolved_at FROM refund_requests WHERE lower(${key})=? ORDER BY id DESC`).all(email), []);
  }

  // owner customer
  const uid = (out.seats.find((s) => s.user_id) || out.orders.find((o) => o.user_id) || out.deliveries.find((d) => d.user_id) || out.refunds.find((r) => r.user_id) || {}).user_id;
  if (uid) out.customer = safe(() => { const u = raw.prepare('SELECT telegram_id, username, first_name, balance, is_vip, created_at FROM users WHERE telegram_id=?').get(uid); return u ? { telegram_id: u.telegram_id, username: u.username, name: clean(u.first_name), balance: u.balance, vip: !!u.is_vip, since: u.created_at } : null; }, null);

  // Telegram mentions (Scout + support + business)
  const mentions = [];
  const seatEmails = new Set([email, ...out.seats.map((s) => norm(s.email))]);
  const like = `%${email}%`;
  if (has('scout_msgs')) safe(() => { for (const m of raw.prepare(`SELECT s.date, s.text, s.link, c.title, c.username, c.type FROM scout_msgs s JOIN scout_chats c ON c.id=s.chat_id WHERE s.text LIKE ? ORDER BY s.date DESC LIMIT 60`).all(like)) {
    const cat = classify(m.text); mentions.push({ src: 'telegram', where: m.title, username: m.username || null, type: m.type, date: new Date(m.date * 1000).toISOString().slice(0, 16).replace('T', ' '), ts: m.date, complaint: cat, text: cut(m.text, 240), link: m.link || null }); } });
  if (has('support_messages')) safe(() => { for (const m of raw.prepare(`SELECT user_id, direction, content, created_at FROM support_messages WHERE content LIKE ? ORDER BY id DESC LIMIT 30`).all(like)) {
    const cat = m.direction === 'in' ? classify(m.content) : null; mentions.push({ src: 'support', where: m.direction === 'in' ? 'customer' : 'you', date: String(m.created_at || '').slice(0, 16).replace('T', ' '), ts: Date.parse(m.created_at) / 1000 || 0, complaint: cat, text: cut(m.content, 240) }); } });
  if (has('business_messages')) safe(() => { for (const m of raw.prepare(`SELECT is_owner, text, created_at FROM business_messages WHERE text LIKE ? ORDER BY id DESC LIMIT 30`).all(like)) {
    const cat = m.is_owner ? null : classify(m.text); mentions.push({ src: 'private', where: m.is_owner ? 'you' : 'customer', date: String(m.created_at || '').slice(0, 16).replace('T', ' '), ts: Date.parse(m.created_at) / 1000 || 0, complaint: cat, text: cut(m.text, 240) }); } });
  out.telegram = mentions.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
  out.complaints = out.telegram.filter((m) => m.complaint);

  // derived status
  const today = new Date().toISOString().slice(0, 10);
  const liveSeat = out.seats.find((s) => (s.status === 'active' || s.status === 'pending') && (!s.end || s.end >= today));
  const refunded = out.refunds.some((r) => /done|approved|refunded|resolved|paid/i.test(String(r.status)));
  const complained = out.complaints.length > 0;
  if (refunded) out.status = 'refunded';
  else if (complained && !liveSeat) out.status = 'closed';
  else if (liveSeat) out.status = (liveSeat.end && liveSeat.end <= new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10)) ? 'ending' : 'active';
  else if (out.seats.length) out.status = 'ended';
  else if (out.orders.length || out.deliveries.length) out.status = 'customer';

  // timeline
  const tl = [];
  for (const o of out.orders) tl.push({ date: String(o.at || '').slice(0, 10), what: `🛒 Order #${o.id} ${o.product ? '· ' + o.product : ''} · ${o.paid ? '$' + o.paid : ''} · ${o.status}` });
  for (const s of out.seats) { if (s.start) tl.push({ date: s.start, what: `🤖 Seat #${s.id} started${s.renewed_from ? ' (renewal of ' + s.renewed_from + ')' : ''}${s.panel ? ' · panel ' + s.panel : ''}` }); if (s.end) tl.push({ date: s.end, what: `🤖 Seat #${s.id} ends · ${s.status}${s.renew_intent ? ' · renew: ' + s.renew_intent : ''}` }); }
  for (const r of out.refunds) tl.push({ date: String(r.created_at || '').slice(0, 10), what: `🔄 Refund request #${r.id} · ${r.status}${r.amount ? ' · $' + r.amount : ''}` });
  for (const m of out.complaints.slice(0, 8)) tl.push({ date: String(m.date).slice(0, 10), what: `⚠️ Complaint (${m.complaint}) in ${m.where}: "${cut(m.text, 80)}"` });
  out.timeline = tl.filter((x) => x.date).sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

// ── scan: recent account-problem / refund complaints across all channels ─────
function scan({ days = 14, limit = 200 } = {}) {
  const d = Math.max(1, Math.min(120, Number(days) || 14));
  const sinceTs = Math.floor(Date.now() / 1000) - d * 86400;
  const sinceIso = new Date(sinceTs * 1000).toISOString();
  const cases = [];
  const push = (o) => { const cat = classify(o.text); if (!cat) return; const emails = emailsIn(o.text); cases.push({ ...o, category: cat, emails, email: emails[0] || null, confidence: emails.length === 1 ? 'high' : emails.length > 1 ? 'low' : 'none' }); };

  if (has('support_messages')) safe(() => { for (const m of raw.prepare(`SELECT user_id, content, created_at FROM support_messages WHERE direction='in' AND created_at >= ? ORDER BY id DESC LIMIT 2000`).all(sinceIso)) push({ src: 'support', who: m.user_id, date: String(m.created_at || '').slice(0, 16).replace('T', ' '), ts: Date.parse(m.created_at) / 1000 || 0, text: m.content }); });
  if (has('business_messages')) safe(() => { for (const m of raw.prepare(`SELECT chat_id, text, created_at FROM business_messages WHERE COALESCE(is_owner,0)=0 AND created_at >= ? ORDER BY id DESC LIMIT 2000`).all(sinceIso)) push({ src: 'private', who: m.chat_id, date: String(m.created_at || '').slice(0, 16).replace('T', ' '), ts: Date.parse(m.created_at) / 1000 || 0, text: m.text }); });
  if (has('scout_msgs')) safe(() => { for (const m of raw.prepare(`SELECT s.text, s.date, s.link, c.title, c.username FROM scout_msgs s JOIN scout_chats c ON c.id=s.chat_id WHERE s.date >= ? ORDER BY s.date DESC LIMIT 3000`).all(sinceTs)) push({ src: 'telegram', who: m.title, username: m.username || null, date: new Date(m.date * 1000).toISOString().slice(0, 16).replace('T', ' '), ts: m.date, text: m.text, link: m.link || null }); });

  // for each email, enrich with what the shop knows (so a complaint links to the real seat/order)
  const byEmail = new Map();
  for (const c of cases) if (c.email) { const g = byEmail.get(c.email) || []; g.push(c); byEmail.set(c.email, g); }
  const enriched = [...byEmail.entries()].map(([email, list]) => {
    const seat = safe(() => raw.prepare(`SELECT id, order_id, status, end_date, workspace FROM chatgpt_subscriptions WHERE lower(email)=? ORDER BY id DESC LIMIT 1`).get(email), null);
    const order = safe(() => raw.prepare(`SELECT id FROM orders WHERE lower(email)=? ORDER BY id DESC LIMIT 1`).get(email), null);
    const cats = [...new Set(list.map((x) => x.category))];
    const last = list.sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
    return { email, categories: cats, mentions: list.length, last_date: last.date, last_src: last.src, last_text: cut(last.text, 220), confidence: last.confidence,
      seat: seat ? { id: seat.id, order_id: seat.order_id, status: seat.status, end: seat.end_date, panel: seat.workspace } : null, order_id: order ? order.id : (seat ? seat.order_id : null), link: last.link || null, where: last.who || last.username || null };
  }).sort((a, b) => (Date.parse(b.last_date) || 0) - (Date.parse(a.last_date) || 0));

  const noEmail = cases.filter((c) => !c.email).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40)
    .map((c) => ({ category: c.category, date: c.date, src: c.src, where: c.who || c.username || null, text: cut(c.text, 200), link: c.link || null, ambiguous: c.confidence === 'low' }));

  return { days: d, total_complaints: cases.length, by_email: enriched.slice(0, limit), without_email: noEmail,
    summary: { emails_affected: enriched.length, by_category: CATEGORIES.map(([c]) => [c, cases.filter((x) => x.category === c).length]).filter(([, n]) => n) } };
}

// ── ending / expired: ChatGPT emails by their subscription end date ──────────
// mode: 'expired' (latest seat ended, not renewed, still active window gone) | 'soon' (ends within `days`) | 'range'
function ending({ mode = 'soon', days = 14, from = '', to = '' } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const soonTo = new Date(Date.now() + Math.max(0, Math.min(120, Number(days) || 14)) * 864e5).toISOString().slice(0, 10);
  const rows = safe(() => raw.prepare(`SELECT id, order_id, user_id, email, start_date, end_date, status, workspace, renew_intent, renewed_from, final_price FROM chatgpt_subscriptions WHERE email IS NOT NULL AND email<>'' AND end_date IS NOT NULL`).all(), []);
  // keep only the LATEST seat per email (an email renewed into a later seat is represented by the later one)
  const latest = new Map();
  for (const r of rows) { const e = norm(r.email); const cur = latest.get(e); if (!cur || String(r.end_date) > String(cur.end_date)) latest.set(e, r); }
  const cancelled = (st) => /cancel|refund|reject|removed/i.test(String(st || ''));
  const out = [];
  for (const [email, r] of latest) {
    if (cancelled(r.status)) continue;
    const end = String(r.end_date);
    let bucket = null;
    if (mode === 'range') { if (from && to && end >= from && end <= to) bucket = end < today ? 'expired' : 'ending'; }
    else if (mode === 'expired') { if (end < today && r.status !== 'active') bucket = 'expired'; }
    else { if (end >= today && end <= soonTo) bucket = 'ending'; } // soon
    if (!bucket) continue;
    out.push({ email, bucket, end, start: r.start_date, days_left: Math.round((Date.parse(end) - Date.parse(today)) / 864e5),
      status: r.status, panel: r.workspace || null, order_id: r.order_id, user_id: r.user_id, renew_intent: r.renew_intent || null, renewed: !!r.renewed_from, seat_id: r.id, price: r.final_price || null });
  }
  out.sort((a, b) => a.end.localeCompare(b.end));
  // attach username
  const ids = [...new Set(out.map((x) => x.user_id).filter(Boolean))];
  const users = ids.length ? Object.fromEntries(safe(() => raw.prepare(`SELECT telegram_id, username FROM users WHERE telegram_id IN (${ids.map(() => '?').join(',')})`).all(...ids).map((u) => [u.telegram_id, u.username]), [])) : {};
  for (const x of out) x.username = users[x.user_id] || null;
  return { mode, today, count: out.length, expired: out.filter((x) => x.bucket === 'expired').length, ending: out.filter((x) => x.bucket === 'ending').length, rows: out.slice(0, 500) };
}

// ── expiry & renewal manager (the uploaded app's model, on the shop DB) ─────
// Every email's LATEST seat. ends in [from,to] → "renewed" if a later seat exists for it, else "to remove".
function _latestByEmail() {
  const rows = safe(() => raw.prepare(`SELECT id, order_id, user_id, email, start_date, end_date, days_remaining, status, workspace, renew_intent, renewed_from, final_price, base_price FROM chatgpt_subscriptions WHERE email IS NOT NULL AND email<>''`).all(), []);
  const byEmail = new Map(); const laterEnd = new Map();
  for (const r of rows) { const e = norm(r.email); const cur = byEmail.get(e); if (!cur || String(r.end_date || '') > String(cur.end_date || '')) byEmail.set(e, r); }
  // a seat renewed FROM id → the source email is considered renewed
  const idEmail = new Map(rows.map((r) => [r.id, norm(r.email)]));
  const renewedEmails = new Set();
  for (const r of rows) if (r.renewed_from && idEmail.has(r.renewed_from)) renewedEmails.add(idEmail.get(r.renewed_from));
  return { rows, byEmail, renewedEmails, idEmail };
}
function _userNames(ids) { const u = [...new Set(ids.filter(Boolean))]; if (!u.length) return {}; return Object.fromEntries(safe(() => raw.prepare(`SELECT telegram_id, username FROM users WHERE telegram_id IN (${u.map(() => '?').join(',')})`).all(...u).map((x) => [x.telegram_id, x.username]), [])); }
const _cancel = (st) => /cancel|refund|reject|removed/i.test(String(st || ''));

function expiry({ from = '', to = '' } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const f = /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : today;
  const t = /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : f;
  const { byEmail, renewedEmails } = _latestByEmail();
  const toRemove = [], renewed = [];
  for (const [email, r] of byEmail) {
    const end = String(r.end_date || ''); if (!end || end < f || end > t) continue;
    const row = { email, end, start: r.start_date || null, status: r.status, panel: r.workspace || null, order_id: r.order_id, user_id: r.user_id,
      renew_intent: r.renew_intent || null, price: r.final_price || r.base_price || null, days_left: Math.round((Date.parse(end) - Date.parse(today)) / 864e5), seat_id: r.id };
    // renewed if a later seat exists OR renew_intent=yes OR it is the source of a renewal
    const isRenewed = renewedEmails.has(email) || r.renew_intent === 'yes';
    if (isRenewed && !_cancel(r.status)) renewed.push(row); else toRemove.push(row);
  }
  toRemove.sort((a, b) => a.end.localeCompare(b.end) || a.email.localeCompare(b.email));
  renewed.sort((a, b) => a.end.localeCompare(b.end) || a.email.localeCompare(b.email));
  const names = _userNames([...toRemove, ...renewed].map((x) => x.user_id));
  for (const x of [...toRemove, ...renewed]) x.username = names[x.user_id] || null;
  return { from: f, to: t, today, total: toRemove.length + renewed.length, remove: toRemove, renewed };
}

function bulkStatus(input) {
  const today = new Date().toISOString().slice(0, 10);
  const wanted = emailsIn(String(input || '')); // ordered, deduped
  const dupes = (String(input || '').match(EMAIL_RE) || []).length - wanted.length;
  const { byEmail, renewedEmails } = _latestByEmail();
  const names = _userNames([...byEmail.values()].map((r) => r.user_id));
  const rows = wanted.map((email, i) => {
    const r = byEmail.get(email);
    if (!r) return { n: i + 1, email, state: 'not_found' };
    const end = String(r.end_date || ''); const renewed = renewedEmails.has(email) || r.renew_intent === 'yes';
    const state = _cancel(r.status) ? 'cancelled' : renewed ? 'renewed' : (end && end < today) ? 'expired' : (r.status === 'active' || r.status === 'pending') ? 'active' : (r.status || 'unknown');
    return { n: i + 1, email, state, start: r.start_date || null, end: end || null, days_left: end ? Math.round((Date.parse(end) - Date.parse(today)) / 864e5) : null,
      renewed, order_id: r.order_id, customer: r.user_id ? (names[r.user_id] ? '@' + names[r.user_id] : String(r.user_id)) : null, panel: r.workspace || null, paid: r.final_price || r.base_price || null };
  });
  return { detected: wanted.length, dupes: Math.max(0, dupes), rows };
}

module.exports = { search, profile, scan, ending, expiry, bulkStatus, classify, emailsIn, _CATEGORIES: CATEGORIES };
