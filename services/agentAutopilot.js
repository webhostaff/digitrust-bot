'use strict';

/**
 * V167.97 — Dodo AI on autopilot: it works while the owner does other things.
 *
 * Every few hours (daytime, Tunis time) Dodo looks at the shop on its own: customers waiting for an answer,
 * best sellers out of stock, slowing products, market prices… and PREPARES the work — reply drafts, product /
 * price changes, posts — into a queue ("📥 To approve"). The owner opens the app, reads one line per item and taps
 * ✅ or ✕ (with a reason it learns from). Nothing reaches a customer or changes the shop without that tap.
 *
 * The queue lives in the database (ai_queue), so a restart loses nothing.
 */

const raw = require('../database/db');
const logger = require('../utils/logger');
const mem = require('./agentMemory');

let ready = false;
function ensure() {
  if (ready) return;
  raw.exec(`CREATE TABLE IF NOT EXISTS ai_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,                -- 'draft' (reply to a customer) | 'action' (product, post, stock count, credit…)
    kind TEXT, title TEXT, summary TEXT, preview TEXT, confirm TEXT,
    user_id INTEGER, text TEXT,        -- drafts
    payload TEXT,                      -- actions: {kind, payload}
    source TEXT DEFAULT 'chat',        -- 'autopilot' | 'chat'
    status TEXT DEFAULT 'pending',     -- pending | done | rejected | failed
    result TEXT, reason TEXT,
    created_at TEXT DEFAULT (datetime('now')), decided_at TEXT)`);
  raw.exec('CREATE INDEX IF NOT EXISTS ix_ai_queue_status ON ai_queue(status, id)');
  ready = true;
}

/** Keep a prepared item (from a tool result). Same customer twice → the newer draft replaces the older one. */
function record(out, { source = 'chat' } = {}) {
  ensure();
  const tools = require('./agentTools');
  try {
    if (out && out.draft_id) {
      const d = tools.peekDraft(out.draft_id) || { user_id: out.user_id, text: out.text };
      if (!d.user_id || !d.text) return null;
      raw.prepare(`UPDATE ai_queue SET status='replaced', decided_at=datetime('now') WHERE type='draft' AND status='pending' AND user_id=?`).run(Number(d.user_id));
      return raw.prepare(`INSERT INTO ai_queue (type, kind, title, summary, user_id, text, source) VALUES ('draft','reply',?,?,?,?,?)`)
        .run(`💬 ${out.to || d.user_id}`, String(out.why || ''), Number(d.user_id), String(d.text), source).lastInsertRowid;
    }
    if (out && out.action_id) {
      const a = tools.peekAction(out.action_id);
      if (!a) return null;
      // the same change prepared twice (title + kind) → keep the newest
      raw.prepare(`UPDATE ai_queue SET status='replaced', decided_at=datetime('now') WHERE type='action' AND status='pending' AND kind=? AND title=?`).run(a.kind, String(out.title || ''));
      return raw.prepare(`INSERT INTO ai_queue (type, kind, title, summary, preview, confirm, payload, source) VALUES ('action',?,?,?,?,?,?,?)`)
        .run(a.kind, String(out.title || a.kind), String(out.summary || ''), String(out.preview || '').slice(0, 4000), String(out.confirm || ''), JSON.stringify(a), source).lastInsertRowid;
    }
  } catch (e) { logger.warn(`[ai-queue] record: ${e.message}`); }
  return null;
}

function list({ status = 'pending', limit = 50 } = {}) {
  ensure();
  return raw.prepare(`SELECT id, type, kind, title, summary, preview, confirm, user_id, text, source, status, result, reason, created_at, decided_at
    FROM ai_queue WHERE status = ? ORDER BY id DESC LIMIT ?`).all(status, Math.min(200, Number(limit) || 50));
}
function count() { ensure(); return raw.prepare(`SELECT COUNT(*) n FROM ai_queue WHERE status='pending'`).get().n; }

/** Turn a queued item back into something the existing approve paths understand. */
function revive(id, text = null) {
  ensure();
  const q = raw.prepare('SELECT * FROM ai_queue WHERE id = ?').get(Number(id));
  if (!q) return { error: 'not found' };
  if (q.status !== 'pending') return { error: `already ${q.status}` };
  const tools = require('./agentTools');
  if (q.type === 'draft') return { q, draftId: tools.restoreDraft(q.user_id, text && String(text).trim() ? String(text).trim() : q.text) };
  const a = JSON.parse(q.payload || '{}');
  return { q, action: { kind: a.kind, payload: a.payload } };
}
function decide(id, status, { result = '', reason = '' } = {}) {
  ensure();
  raw.prepare(`UPDATE ai_queue SET status=?, result=?, reason=?, decided_at=datetime('now') WHERE id=?`).run(status, String(result).slice(0, 500), String(reason).slice(0, 500), Number(id));
}
/** ✕ with a reason → Dodo remembers it, so the next proposals fit. */
function reject(id, reason = '') {
  ensure();
  const q = raw.prepare('SELECT * FROM ai_queue WHERE id = ?').get(Number(id));
  if (!q || q.status !== 'pending') return { ok: false, error: 'not pending' };
  decide(id, 'rejected', { reason });
  const what = q.type === 'draft' ? `the reply draft for customer ${q.user_id} ("${String(q.text).slice(0, 120)}")` : `"${q.title}" (${q.kind}: ${String(q.summary).slice(0, 160)})`;
  mem.logChat('event', `✕ Owner rejected ${what}${reason ? ` — reason: ${reason}` : ''}`);
  if (reason && reason.trim().length > 3) { try { mem.addMemory(`Owner rejected ${q.type === 'draft' ? 'a reply like' : q.kind} ${q.type === 'draft' ? `"${String(q.text).slice(0, 80)}"` : `"${q.title}"`}: ${reason.trim()}`, 'feedback', 'owner'); } catch (_) {} }
  return { ok: true };
}

// ── autopilot ────────────────────────────────────────────────────────────────
const setting = (k, d) => { const v = mem.getState(`ap_${k}`, null); return v === null || v === undefined || v === '' ? d : v; };
function settings() { return { on: setting('on', '1'), every_h: setting('every_h', '3'), from: setting('from', '09:00'), to: setting('to', '23:30'), last: mem.getState('ap_last', null), last_note: mem.getState('ap_last_note', null),
  research_on: setting('research_on', '1'), research_at: setting('research_at', '11:00'), research_last: mem.getState('ap_research_last', null),
  promo_on: setting('promo_on', '0'), promo_at: setting('promo_at', '10:00'), promo_per_day: setting('promo_per_day', '2'), promo_auto: setting('promo_auto', '0'), promo_last: mem.getState('ap_promo_last', null), watch: (() => { try { return require('./agentControl').watchList(); } catch (_) { return []; } })() }; }
function saveSettings(b = {}) {
  if (b.on !== undefined) mem.setState('ap_on', b.on === true || b.on === '1' ? '1' : '0');
  if (b.every_h !== undefined) mem.setState('ap_every_h', String(Math.max(1, Math.min(24, parseInt(b.every_h, 10) || 3))));
  for (const k of ['promo_on', 'promo_auto']) if (b[k] !== undefined) mem.setState(`ap_${k}`, b[k] === true || b[k] === '1' ? '1' : '0');
  if (b.promo_per_day !== undefined) mem.setState('ap_promo_per_day', String(Math.max(1, Math.min(6, parseInt(b.promo_per_day, 10) || 2))));
  if (b.promo_at !== undefined && /^\d{2}:\d{2}$/.test(String(b.promo_at))) mem.setState('ap_promo_at', String(b.promo_at));
  if (b.research_on !== undefined) mem.setState('ap_research_on', b.research_on === true || b.research_on === '1' ? '1' : '0');
  for (const k of ['from', 'to', 'research_at']) if (b[k] !== undefined && /^\d{2}:\d{2}$/.test(String(b[k]))) mem.setState(`ap_${k}`, String(b[k]));
  return settings();
}
const tunisNow = () => { const d = new Date(Date.now() + 3600e3); return { min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };

const PROMPT = (pending) => `AUTOPILOT RUN — the owner is not watching; work like a good employee on his shift.
Do, in this order, using your tools, and PREPARE things (cards) — never send or change anything yourself:
1) Customers waiting for an answer (support_unread, then support_thread for each, max 5): investigate (orders, payments, seats) and propose_reply for each one you can answer well. Skip if a draft for that customer is already pending.
2) Private chats waiting (business_inbox): propose_business_reply where useful (max 3).
3) Money: sales_opportunities → prepare the 1–3 actions worth the most money right now (propose_product_update for a price/visibility, propose_post for a restock / flash sale / launch, propose_stock_count for manual-fill products). Use market_prices before any price change. Never under cost.
Already waiting for the owner (do NOT prepare these again):
${pending || '(nothing)'}
Finish with 2–4 short lines in Tunisian Derja: what you prepared and the one thing he should look at first. If there is nothing worth doing, say so in one line.`;

// V168.00: the daily RESEARCH shift — Dodo goes through Telegram like a market researcher
const RESEARCH = `RESEARCH SHIFT — go through Telegram like a market researcher for the shop (the SHOP REFERENCE has our catalog and prices).
1) tg_trends → what is rising and what is NEW (products we do not sell yet).
2) For our 5 best sellers: tg_sellers → is anyone much cheaper? (a cheaper source = more margin; a cheaper competitor = a price risk)
3) For 2–3 promising new products: tg_sellers / tg_find_channels / tg_bot_explore → real supplier prices.
4) tg_channel_study on 1–2 big seller channels you found → what posting style works (hours, format, offers).
5) Growth & innovation: tg_growth_track (who grows fast) and tg_growth_research (methods) → save_idea 2 NEW organised
   ideas (check ideas first — never repeat). tg_sourcing for 1 product we sell a lot → legal ways to stock it cheaper.
Then:
- remember() the useful facts (cheap suppliers with links, prices, posting tricks) — category "market".
- PREPARE: propose_product for the 1–2 best new products (price = market-based, margin shown), propose_product_update if one of our prices is clearly off, propose_post if a launch/offer post would sell.
- Finish with a SHORT report in Tunisian Derja: 🆕 ideas (product · supplier price · our price · margin), 💸 cheaper sources for what we sell, 📣 posting tips. Numbers and links, no filler.`;
// V168.01: the PROMOTION shift — learns from the competitors it follows and posts smartly
const PROMO = (n) => `PROMOTION SHIFT — plan today's ${n} post(s) that will SELL.
1) tg_watch list → for 2–3 of the followed competitors: tg_channel_study (or tg_read) on their channel / tg_bot_study if it is a bot (skip if studied in the last 3 days — your memory has it). What worked for them lately: products, offers, hours, formats, hooks.
2) Our side (SHOP REFERENCE): products with stock, good margin, rising demand (tg_trends) or out-of-stock-just-refilled; never a product with no stock.
3) Write ${n} post(s) in OUR shop style (product_style), each about one product or one offer: a hook in the first line, benefits, price, warranty, a Buy button (product_id). Imitate what works (format, rhythm, emojis, urgency) — never copy their text, never name them.
4) propose_post for each, with schedule_at at today's best hours (from the studies; spread them, at least 3 h apart; not before 09:00 or after 23:30 Tunis). target: channel (or both if the group is active).
5) remember() what you learned about posting (category "market").
6) GROUPS: ap_targets + traffic_sources → keep the places that bring buyers; for 2–3 of them write a group version of
   today's best offer (different text per group) with propose_ap_post at good hours. Every few days try ONE new place
   from tg_postable_groups (ads tolerated) with propose_ap_target.
Finish with 2–3 lines in Tunisian Derja: what is planned and when.`;
let promoBusy = false;
async function runPromo() {
  if (promoBusy) return { ok: false, error: 'already running' };
  const chat = require('./agentChat');
  if (!chat.hasKey || !chat.hasKey()) return { ok: false, error: 'no AI key' };
  promoBusy = true;
  try {
    const reply = await chat.proactiveTurn(PROMO(Number(setting('promo_per_day', '2')) || 2), 'promo');
    mem.setState('ap_promo_last', new Date().toISOString());
    mem.setState('ap_promo_note', String(reply || '').slice(0, 600));
    return { ok: true, note: reply };
  } catch (e) { logger.warn(`[promo] ${e.message}`); return { ok: false, error: e.message }; }
  finally { promoBusy = false; }
}

let researchBusy = false;
async function runResearch() {
  if (researchBusy) return { ok: false, error: 'already running' };
  const chat = require('./agentChat');
  if (!chat.hasKey || !chat.hasKey()) return { ok: false, error: 'no AI key' };
  researchBusy = true;
  try {
    const reply = await chat.proactiveTurn(RESEARCH, 'research');
    mem.setState('ap_research_last', new Date().toISOString());
    mem.setState('ap_research_note', String(reply || '').slice(0, 600));
    return { ok: true, note: reply };
  } catch (e) { logger.warn(`[research] ${e.message}`); return { ok: false, error: e.message }; }
  finally { researchBusy = false; }
}

let busy = false;
async function runOnce({ force = false } = {}) {
  if (busy) return { ok: false, error: 'already running' };
  const chat = require('./agentChat');
  if (!chat.hasKey || !chat.hasKey()) return { ok: false, error: 'no AI key' };
  busy = true;
  try {
    const pending = list({ limit: 30 }).map((q) => `- ${q.type === 'draft' ? `reply to customer ${q.user_id}` : `${q.kind}: ${q.title}`}`).join('\n');
    const reply = await chat.proactiveTurn(PROMPT(pending), 'autopilot');
    mem.setState('ap_last', new Date().toISOString());
    mem.setState('ap_last_note', String(reply || '').slice(0, 400));
    logger.info(`[autopilot] run done — ${count()} item(s) waiting`);
    return { ok: true, note: reply, waiting: count(), forced: force };
  } catch (e) {
    logger.warn(`[autopilot] ${e.message}`);
    return { ok: false, error: e.message };
  } finally { busy = false; }
}
async function tick() {
  const s = settings();
  // V168.02: subscribers of followed channels, once a day
  try { const P = require('./agentPromo'); const d = new Date().toISOString().slice(0, 10); if (mem.getState('ai_growth_day', '') !== d) await P.snapshotGrowth(); } catch (_) {}
  const dayOf = (iso) => (iso ? new Date(Date.parse(iso) + 3600e3).toISOString().slice(0, 10) : '');
  const todayT = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  if (s.promo_on === '1' && dayOf(s.promo_last) !== todayT && tunisNow().min >= toMin(s.promo_at)) { await runPromo(); return; }
  // the research shift: once a day after research_at (Tunis)
  if (s.research_on === '1') {
    const day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
    const done = String(s.research_last || '') && new Date(Date.parse(s.research_last) + 3600e3).toISOString().slice(0, 10) === day;
    if (!done && tunisNow().min >= toMin(s.research_at)) { await runResearch(); return; }
  }
  if (s.on !== '1') return;
  const now = tunisNow().min;
  const from = toMin(s.from), to = toMin(s.to);
  if (!(from <= to ? now >= from && now <= to : now >= from || now <= to)) return;
  const last = s.last ? Date.parse(s.last) : 0;
  if (Date.now() - last < Number(s.every_h) * 3600e3) return;
  await runOnce();
}
let timer = null;
function start() {
  ensure();
  if (timer) return;
  timer = setInterval(() => { tick().catch((e) => logger.warn(`[autopilot] tick: ${e.message}`)); }, 5 * 60000);
  if (timer.unref) timer.unref();
  logger.info('[autopilot] ready');
}

module.exports = { runPromo, PROMO, runResearch, RESEARCH, ensure, record, list, count, revive, decide, reject, settings, saveSettings, runOnce, tick, start, PROMPT };
