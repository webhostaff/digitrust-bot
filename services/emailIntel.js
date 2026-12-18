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
const dateOnly = (s) => { const m = String(s || '').match(/\d{4}-\d{2}-\d{2}/); return m ? m[0] : null; };
const addDays = (ymd, n) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return null; const d = new Date(ymd + 'T00:00:00Z'); if (isNaN(d)) return null; d.setUTCDate(d.getUTCDate() + Number(n || 0)); return d.toISOString().slice(0, 10); };
// V168.09: an email delivered OUTSIDE the ChatGPT-seat flow (a manual delivery / plain order) has no seat row,
// so the scanner used to miss it. We now read orders + manual_deliveries too, and for subscription-like products
// we ESTIMATE the expiry from the purchase date + a duration (labelled estimated, so the UI can mark it "~").
const SUBRE = /chat\s*gpt|\bgpt\b|business|invitation|invite|subscription|\bsub\b|\bplan\b|\bteam\b|workspace|\bseat\b|month|اشتراك|شهر|سنة/i;
const isSubProduct = (t) => SUBRE.test(String(t || ''));
function manualDays(title) {
  const t = String(title || '').toLowerCase();
  let m;
  // Explicit number in the product name wins, e.g. "… — 15 days", "1 Month", "3 شهور", "1 year".
  if ((m = t.match(/(\d+)\s*(?:days?|يوم|أيام|ايام|يوما|يوماً)/))) return Math.max(1, parseInt(m[1], 10));
  if ((m = t.match(/(\d+)\s*(?:weeks?|اسبوع|أسبوع|اسابيع|أسابيع)/))) return Math.max(1, parseInt(m[1], 10)) * 7;
  if ((m = t.match(/(\d+)\s*(?:months?|mois|شهر|اشهر|أشهر|شهور)/))) return Math.max(1, parseInt(m[1], 10)) * 30;
  if ((m = t.match(/(\d+)\s*(?:years?|ans|سنة|سنوات|عام|أعوام|اعوام)/))) return Math.max(1, parseInt(m[1], 10)) * 365;
  // Word-only fallbacks.
  if (/year|annual|سنة|عام/.test(t)) return 365;
  if (/half\s*year|نصف\s*سنة/.test(t)) return 180;
  if (/quarter|ربع\s*سنة/.test(t)) return 90;
  if (/month|شهر/.test(t)) return 30;
  if (/week|اسبوع|أسبوع/.test(t)) return 7;
  return 30; // last resort: a monthly cycle
}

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
  // V168.09: the email can live inside the delivered text, not the email column — pull it out of there too.
  safe(() => { for (const r of raw.prepare(`SELECT delivered_content FROM orders WHERE delivered_content LIKE ? COLLATE NOCASE LIMIT 80`).all(like)) for (const e of emailsIn(r.delivered_content)) if (e.includes(term)) add(e, 'order'); });
  if (has('manual_deliveries')) {
    safe(() => { for (const r of raw.prepare(`SELECT DISTINCT email FROM manual_deliveries WHERE email LIKE ? COLLATE NOCASE LIMIT 40`).all(like)) add(r.email, 'delivery'); });
    safe(() => { for (const r of raw.prepare(`SELECT delivered_content FROM manual_deliveries WHERE delivered_content LIKE ? COLLATE NOCASE LIMIT 60`).all(like)) for (const e of emailsIn(r.delivered_content)) if (e.includes(term)) add(e, 'delivery'); });
  }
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
  const _pex = ['sub_base_title', 'sub_end_date', 'sub_price_per_day', 'sub_min_days'].filter((c) => PCOLS.has(c));
  const _psql = 'SELECT title' + (_pex.length ? ', ' + _pex.join(', ') : '') + ' FROM products WHERE id=?';
  out.orders = safe(() => raw.prepare(`SELECT id, user_id, product_id, quantity, total_price, payment_method, status, created_at FROM orders WHERE lower(email)=? ORDER BY id DESC`).all(email), [])
    .map((o) => { const p = safe(() => raw.prepare(_psql).get(o.product_id), null); const pl = _planFor(p, o.total_price);
      return { id: o.id, user_id: o.user_id, product: p ? clean(p.sub_base_title || stripDays(p.title)) : null, days: pl.days, priced: pl.priced, fixed_end: pl.fixed_end, qty: o.quantity, paid: o.total_price, method: o.payment_method, status: o.status, at: o.created_at }; });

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

  // V168.09/10: no automated seat → use the product's fixed end date (exact) or estimate from purchase + plan length.
  out.estimate = null;
  if (!liveSeat) {
    const subOrder = out.orders.find((o) => o.fixed_end || o.priced || isSubProduct(o.product));
    if (subOrder) {
      const exact = !!(subOrder.fixed_end || subOrder.priced);
      const start = dateOnly(subOrder.at);
      const planDays = subOrder.days || manualDays(subOrder.product);
      const end = subOrder.fixed_end || (start ? addDays(start, planDays) : null);
      // V168.14: override the (ended) seat history only when this newer order reaches at least as far.
      const latestSeatEnd = out.seats.map((s) => String(s.end || '')).filter(Boolean).sort().pop() || '';
      if (end && (!latestSeatEnd || end >= latestSeatEnd)) {
        const dl = Math.round((Date.parse(end) - Date.parse(today)) / 864e5);
        out.estimate = { start, end, days_left: dl, days: subOrder.fixed_end ? null : planDays, priced: !!subOrder.priced, product: subOrder.product, order_id: subOrder.id, estimated: !exact, exact, renewed_from_seat: !!latestSeatEnd };
        if (!refunded && !complained) out.status = end < today ? 'ended' : (dl <= 3 ? 'ending' : 'active');
      }
    }
  }

  // timeline
  const tl = [];
  if (out.estimate) tl.push({ date: out.estimate.end, what: out.estimate.priced ? `⏳ Account ends · ${out.estimate.days}-day plan from ${out.estimate.start}` : out.estimate.exact ? '⏳ Account end date (fixed) — from the product' : `⏳ Estimated end · ~${out.estimate.days} days from purchase (manual delivery)` });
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

// Every email the MAIN bot delivered (orders + manual deliveries), by email column AND inside the delivered text.
// Keeps the most recent purchase per email. These are the emails the owner "did manually".
// Strip the dynamic "— N days (left)" suffix the time-limited-pricing feature appends to a title.
const stripDays = (t) => String(t || '').replace(/(\s*[—-]\s*\d+\s*days?(\s*left)?)+\s*$/i, '').trim();
const PCOLS = new Set([...cols('products')]);
function _manualByEmail() {
  const map = new Map();
  // Read the product's fixed end date (sub_end_date) too: for time-limited-pricing products the
  // account dies on that KNOWN calendar date — an exact expiry, not an estimate.
  const cset = PCOLS;
  const extra = [cset.has('sub_base_title') && 'sub_base_title', cset.has('sub_end_date') && 'sub_end_date', cset.has('sub_price_per_day') && 'sub_price_per_day', cset.has('sub_min_days') && 'sub_min_days'].filter(Boolean);
  const prodSql = 'SELECT title' + (extra.length ? ', ' + extra.join(', ') : '') + ' FROM products WHERE id=?';
  const prodOf = (id) => safe(() => raw.prepare(prodSql).get(id), null);
  const baseTitle = (p) => p ? clean(p.sub_base_title || stripDays(p.title)) : null;
  const add = (email, rec) => { const e = norm(email); if (!isEmail(e)) return; const cur = map.get(e); if (!cur || String(rec.paid_at || '') > String(cur.paid_at || '')) map.set(e, rec); };
  const planFor = (p, paid) => _planFor(p, paid);
  safe(() => { for (const o of raw.prepare(`SELECT id, user_id, product_id, total_price, status, email, delivered_content, created_at, paid_at FROM orders WHERE status IN ('paid','delivered','completed')`).all()) {
    const p = prodOf(o.product_id); const title = baseTitle(p); const pl = planFor(p, o.total_price);
    const es = new Set(); emailsIn(o.email).forEach((e) => es.add(e)); emailsIn(o.delivered_content).forEach((e) => es.add(e));
    for (const e of es) add(e, { email: e, source: 'order', order_id: o.id, user_id: o.user_id, product: title, days: pl.days, priced: pl.priced, fixed_end: pl.fixed_end, paid: o.total_price, status: o.status, paid_at: dateOnly(o.paid_at || o.created_at), sub: isSubProduct(title) || pl.sub });
  } });
  if (has('manual_deliveries')) safe(() => { for (const d of raw.prepare(`SELECT id, order_id, user_id, product_id, total_paid, status, email, delivered_content, created_at, delivered_at FROM manual_deliveries`).all()) {
    const p = prodOf(d.product_id); const title = baseTitle(p); const pl = planFor(p, d.total_paid);
    const es = new Set(); emailsIn(d.email).forEach((e) => es.add(e)); emailsIn(d.delivered_content).forEach((e) => es.add(e));
    for (const e of es) add(e, { email: e, source: 'manual', order_id: d.order_id, user_id: d.user_id, product: title, days: pl.days, priced: pl.priced, fixed_end: pl.fixed_end, paid: d.total_paid, status: d.status, paid_at: dateOnly(d.delivered_at || d.created_at), sub: isSubProduct(title) || pl.sub });
  } });
  return map;
}
// Work out a delivered account's real plan length. The time-limited-pricing feature moves the product's
// shared end date forward over time, so an OLD order's end is NOT the product's current sub_end_date.
// Instead we recover the days the buyer actually paid for: price paid ÷ price-per-day → days → + purchase date.
function _planFor(p, paid) {
  if (!p) return { days: 30, priced: false, fixed_end: null, sub: false };
  const title = clean(p.title);
  const titleDays = manualDays(title);
  if (p.sub_end_date) {
    const perDay = Number(p.sub_price_per_day) || 0;
    const paidN = Number(paid) || 0;
    if (perDay > 0 && paidN > 0) {
      const d = Math.max(Number(p.sub_min_days) || 1, Math.round(paidN / perDay));
      return { days: d, priced: true, fixed_end: null, sub: true }; // + purchase date, exact per order
    }
    return { days: titleDays, priced: false, fixed_end: dateOnly(p.sub_end_date), sub: true }; // no per-day → current fixed date
  }
  return { days: titleDays, priced: false, fixed_end: null, sub: isSubProduct(title) };
}
// Turn a manual record into a row shaped like a seat row. "priced" (days from price) and a product fixed
// end date are both EXACT; otherwise we estimate from the purchase date + the plan length in the title.
function _manualRow(email, m, today) {
  const start = m.paid_at || null;
  const fixed = m.fixed_end || null;
  const sub = !!((m.sub || fixed || m.priced) && (start || fixed));
  const exact = !!(fixed || m.priced);
  const planDays = m.days || manualDays(m.product);
  const end = fixed || (sub && start ? addDays(start, planDays) : null);
  const days_left = end ? Math.round((Date.parse(end) - Date.parse(today)) / 864e5) : null;
  const state = _cancel(m.status) ? 'cancelled' : sub ? (end && end < today ? 'expired' : 'active') : 'delivered';
  return { email, source: m.source, product: m.product, order_id: m.order_id, user_id: m.user_id, start, end, days_left, days: (sub && !fixed) ? planDays : null, priced: !!m.priced, estimated: sub && !exact, exact, status: m.status, paid: m.paid, state };
}

function expiry({ from = '', to = '' } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const f = /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : today;
  const t = /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : f;
  const { byEmail, renewedEmails } = _latestByEmail();
  const manualAll = _manualByEmail();
  const mEnd = (m) => m.fixed_end || (m.paid_at ? addDays(m.paid_at, m.days || manualDays(m.product)) : null);
  const toRemove = [], renewed = [];
  for (const [email, r] of byEmail) {
    const end = String(r.end_date || ''); if (!end || end < f || end > t) continue;
    // V168.14: a newer manual delivery that outlasts this seat supersedes it — don't list the stale seat.
    const mm = manualAll.get(email); const me = mm && !_cancel(mm.status) ? mEnd(mm) : null;
    if (me && me > end) continue;
    const row = { email, end, start: r.start_date || null, status: r.status, panel: r.workspace || null, order_id: r.order_id, user_id: r.user_id,
      renew_intent: r.renew_intent || null, price: r.final_price || r.base_price || null, days_left: Math.round((Date.parse(end) - Date.parse(today)) / 864e5), seat_id: r.id, source: 'seat' };
    // renewed if a later seat exists OR renew_intent=yes OR it is the source of a renewal
    const isRenewed = renewedEmails.has(email) || r.renew_intent === 'yes';
    if (isRenewed && !_cancel(r.status)) renewed.push(row); else toRemove.push(row);
  }
  // V168.09/10: manually-delivered subscription emails (no automated seat).
  // Exact end from the product's fixed end date (sub_end_date) when set, else estimated from purchase + plan length.
  for (const [email, m] of manualAll) {
    if (_cancel(m.status)) continue;
    const exact = !!(m.fixed_end || m.priced);
    if (!m.sub && !exact) continue;
    const planDays = m.days || manualDays(m.product);
    const end = m.fixed_end || (m.paid_at ? addDays(m.paid_at, planDays) : null);
    if (!end || end < f || end > t) continue;
    // Skip only when a seat is the current/furthest record (its end ≥ this manual end).
    const seat = byEmail.get(email); if (seat && String(seat.end_date || '') >= end) continue;
    toRemove.push({ email, end, start: m.paid_at, status: m.status, panel: null, order_id: m.order_id, user_id: m.user_id,
      renew_intent: null, price: m.paid || null, days_left: Math.round((Date.parse(end) - Date.parse(today)) / 864e5), seat_id: null, source: m.source,
      estimated: !exact, exact, priced: !!m.priced, renewed_from_seat: !!seat, days: m.fixed_end ? null : planDays, product: m.product });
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
  const manual = _manualByEmail();
  const names = _userNames([...[...byEmail.values()].map((r) => r.user_id), ...[...manual.values()].map((m) => m.user_id)]);
  const who = (uid) => uid ? (names[uid] ? '@' + names[uid] : String(uid)) : null;
  const rows = wanted.map((email, i) => {
    const r = byEmail.get(email);
    const m = manual.get(email);
    const seatRow = r ? (() => {
      const end = String(r.end_date || ''); const renewed = renewedEmails.has(email) || r.renew_intent === 'yes';
      const state = _cancel(r.status) ? 'cancelled' : renewed ? 'renewed' : (end && end < today) ? 'expired' : (r.status === 'active' || r.status === 'pending') ? 'active' : (r.status || 'unknown');
      return { state, source: 'seat', start: r.start_date || null, end: end || null, days_left: end ? Math.round((Date.parse(end) - Date.parse(today)) / 864e5) : null,
        renewed, order_id: r.order_id, customer: who(r.user_id), panel: r.workspace || null, paid: r.final_price || r.base_price || null };
    })() : null;
    const manRow = m ? (() => { const row = _manualRow(email, m, today);
      return { state: row.state, source: row.source, start: row.start, end: row.end, days_left: row.days_left, days: row.days, priced: row.priced,
        estimated: row.estimated, exact: row.exact, renewed: false, order_id: row.order_id, customer: who(row.user_id), panel: null, product: row.product, paid: row.paid }; })() : null;
    // V168.14: an email can have BOTH an old seat and a newer manual renewal — use whichever reaches furthest.
    let pick;
    if (seatRow && manRow) pick = ((manRow.end || '') > (seatRow.end || '')) ? { ...manRow, renewed: true } : seatRow;
    else pick = seatRow || manRow;
    if (!pick) return { n: i + 1, email, state: 'not_found' };
    return { n: i + 1, email, ...pick };
  });
  return { detected: wanted.length, dupes: Math.max(0, dupes), rows };
}

module.exports = { search, profile, scan, ending, expiry, bulkStatus, classify, emailsIn, _CATEGORIES: CATEGORIES };
