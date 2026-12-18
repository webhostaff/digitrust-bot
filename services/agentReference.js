'use strict';

/**
 * V167.98 — Dodo AI's REFERENCE: the whole shop on one page, ready before the owner asks.
 *
 * Built from the database at start and every few minutes (and right after a change Dodo makes). It goes into
 * every request, so most questions — "what sells?", "what's out of stock?", "who's waiting?", "how much is X?",
 * "write a product like Y" — are answered at once, with no tool step. Tools are only for details beyond it.
 * Compact on purpose (≈ 2–4k tokens) and stable between rebuilds, so OpenAI's prompt cache keeps it cheap.
 */

const raw = require('../database/db');
const logger = require('../utils/logger');

const TTL_MS = Math.max(60, Number(process.env.AI_REFERENCE_TTL_S) || 300) * 1000;
let cache = { text: '', at: 0 };

const safe = (f, d) => { try { return f(); } catch (_) { return d; } };
const clean = (t) => String(t || '').replace(/\[emoji:\d+\]/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const SOLD = `('paid','delivered','completed')`;

function stockOf(p) {
  if (p.unlimited_stock) return '∞';
  if (p.delivery_type === 'manual') return 'manual';
  const items = safe(() => raw.prepare(`SELECT COUNT(*) n FROM product_items WHERE product_id=? AND status='available'`).get(p.id).n, 0);
  const st = safe(() => raw.prepare(`SELECT COUNT(*) n FROM stock WHERE product_id=? AND COALESCE(is_sold,0)=0`).get(p.id).n, 0);
  return String(items + st || Number(p.stock_quantity || 0));
}

function build() {
  const t0 = Date.now();
  const out = [];
  // ── sales ──
  const k = (days) => safe(() => raw.prepare(`SELECT COUNT(*) n, COALESCE(SUM(total_price),0) rev FROM orders WHERE status IN ${SOLD} AND created_at >= datetime('now', ?)`).get(`-${days} days`), { n: 0, rev: 0 });
  const today = safe(() => raw.prepare(`SELECT COUNT(*) n, COALESCE(SUM(total_price),0) rev FROM orders WHERE status IN ${SOLD} AND date(created_at)=date('now')`).get(), { n: 0, rev: 0 });
  const w = k(7), m = k(30), pw = safe(() => raw.prepare(`SELECT COUNT(*) n, COALESCE(SUM(total_price),0) rev FROM orders WHERE status IN ${SOLD} AND created_at < datetime('now','-7 days') AND created_at >= datetime('now','-14 days')`).get(), { n: 0, rev: 0 });
  out.push(`SALES: today ${today.n} orders ${money(today.rev)} · 7 days ${w.n} ${money(w.rev)} (week before ${pw.n} ${money(pw.rev)}) · 30 days ${m.n} ${money(m.rev)}`);
  const wallets = safe(() => raw.prepare('SELECT COUNT(*) n, COALESCE(SUM(balance),0) s FROM users WHERE balance > 0').get(), { n: 0, s: 0 });
  out.push(`WALLETS: ${wallets.n} customers hold ${money(wallets.s)}`);

  // ── catalog ──
  const prods = safe(() => raw.prepare(`SELECT p.id, p.title, p.price, p.cost_price, p.stock_quantity, p.unlimited_stock, p.delivery_type, p.requires_email,
      COALESCE(p.is_active,1) active, p.image_file_id, c.name cat,
      (SELECT COALESCE(SUM(o.quantity),0) FROM orders o WHERE o.product_id=p.id AND o.status IN ${SOLD} AND o.created_at >= datetime('now','-30 days')) s30,
      (SELECT COALESCE(SUM(o.quantity),0) FROM orders o WHERE o.product_id=p.id AND o.status IN ${SOLD} AND o.created_at >= datetime('now','-7 days')) s7
    FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY active DESC, s30 DESC, p.id`).all(), []);
  out.push('', `CATALOG (${prods.filter((p) => p.active).length} visible, ${prods.filter((p) => !p.active).length} hidden) — id | title | price | cost | stock | sold 7d/30d | flags`);
  for (const p of prods) {
    const flags = [p.active ? '' : 'HIDDEN', p.requires_email ? 'email' : '', p.image_file_id ? 'photo' : 'no-photo', clean(p.cat) ? `cat:${clean(p.cat)}` : ''].filter(Boolean).join(',');
    out.push(`#${p.id} | ${clean(p.title).slice(0, 70)} | ${money(p.price)} | ${p.cost_price ? money(p.cost_price) : '-'} | ${stockOf(p)} | ${p.s7}/${p.s30} | ${flags}`);
  }
  const empty = prods.filter((p) => p.active && p.s30 > 0 && stockOf(p) === '0');
  if (empty.length) out.push(`OUT OF STOCK BUT SELLING: ${empty.map((p) => `#${p.id} ${clean(p.title).slice(0, 40)} (${p.s30}/30d)`).join(' · ')}`);
  const cats = safe(() => raw.prepare('SELECT id, name FROM categories ORDER BY id').all(), []);
  if (cats.length) out.push(`CATEGORIES: ${cats.map((c) => `${c.id}=${clean(c.name)}`).join(' · ')}`);

  // ── customers waiting ──
  const waiting = safe(() => raw.prepare(`SELECT m.user_id, u.username, u.first_name, MAX(m.id) last_id,
        (SELECT content FROM support_messages x WHERE x.user_id=m.user_id AND x.deleted_at IS NULL ORDER BY x.id DESC LIMIT 1) last_text,
        (SELECT direction FROM support_messages x WHERE x.user_id=m.user_id AND x.deleted_at IS NULL ORDER BY x.id DESC LIMIT 1) last_dir,
        (SELECT created_at FROM support_messages x WHERE x.user_id=m.user_id AND x.deleted_at IS NULL ORDER BY x.id DESC LIMIT 1) last_at
      FROM support_messages m LEFT JOIN users u ON u.telegram_id=m.user_id
      WHERE m.created_at >= datetime('now','-7 days') GROUP BY m.user_id`).all().filter((r) => r.last_dir === 'in').sort((a, b) => b.last_id - a.last_id).slice(0, 12), []);
  out.push('', `SUPPORT WAITING FOR AN ANSWER: ${waiting.length}`);
  for (const r of waiting) out.push(`- ${r.username ? '@' + r.username : clean(r.first_name) || r.user_id} (id ${r.user_id}, ${String(r.last_at || '').slice(5, 16)}): "${clean(r.last_text).slice(0, 110)}"`);

  // ── things to do ──
  const todo = [];
  const n = (sql) => safe(() => raw.prepare(sql).get().n, 0);
  const md = n(`SELECT COUNT(*) n FROM manual_deliveries WHERE status IN ('pending','open','waiting','claimed')`); if (md) todo.push(`${md} manual deliveries to do`);
  const rr = n(`SELECT COUNT(*) n FROM refund_requests WHERE status='pending'`); if (rr) todo.push(`${rr} refund requests`);
  const dr = n(`SELECT COUNT(*) n FROM deposit_reviews WHERE status='pending'`); if (dr) todo.push(`${dr} deposits to review`);
  const ca = n(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='pending' AND date(start_date) <= date('now')`); if (ca) todo.push(`${ca} ChatGPT seats to activate`);
  const ce = n(`SELECT COUNT(*) n FROM chatgpt_subscriptions WHERE status='active' AND date(end_date)=date('now')`); if (ce) todo.push(`${ce} ChatGPT seats end today`);
  const q = safe(() => require('./agentAutopilot').count(), 0); if (q) todo.push(`${q} items already prepared in "To approve"`);
  out.push('', `TO DO: ${todo.join(' · ') || 'nothing urgent'}`);

  // ── best customers ──
  const top = safe(() => raw.prepare(`SELECT o.user_id, u.username, COUNT(*) n, SUM(o.total_price) s, MAX(o.created_at) last FROM orders o LEFT JOIN users u ON u.telegram_id=o.user_id
      WHERE o.status IN ${SOLD} AND o.created_at >= datetime('now','-30 days') GROUP BY o.user_id ORDER BY s DESC LIMIT 6`).all(), []);
  if (top.length) out.push(`TOP CUSTOMERS 30d: ${top.map((c) => `${c.username ? '@' + c.username : c.user_id} ${money(c.s)} (${c.n})`).join(' · ')}`);

  const text = out.join('\n');
  cache = { text, at: Date.now() };
  logger.debug?.(`[ai-ref] built in ${Date.now() - t0} ms, ${text.length} chars`);
  return text;
}

function get() { if (!cache.text || Date.now() - cache.at > TTL_MS) { try { build(); } catch (e) { logger.warn(`[ai-ref] ${e.message}`); } } return cache.text; }
function invalidate() { cache.at = 0; }
let timer = null;
function start() { if (timer) return; try { build(); } catch (_) {} timer = setInterval(() => { try { build(); } catch (_) {} }, TTL_MS); if (timer.unref) timer.unref(); }

module.exports = { get, build, invalidate, start };
