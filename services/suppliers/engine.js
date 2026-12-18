'use strict';
/**
 * 🔌 Suppliers — buying and restocking.
 *
 * buy(mapId, qty)      buys at the supplier and puts the items in MY stock through
 *                      the shop's normal path: items (with supplier name and unit
 *                      cost, so profit stays right) + stock count + pre-orders first.
 *   - items read cleanly and count == qty  → ok
 *   - fewer items than asked               → partial (what came is added, owner told)
 *   - nothing readable                     → review: NOTHING added, the raw answer is
 *                                             saved and sent to the owner (no guessing
 *                                             with stock customers will receive)
 * autoTick()           for every product link with 🤖 auto: when my stock is under
 *                      `min_stock`, buy up to `refill_to`, never more than
 *                      `max_per_day` items in 24 h, never when the balance cannot pay.
 */
const store = require('./store');
const client = require('./client');

let BOT = null; let ADMINS = []; let LOG = console;
const running = new Set();                       // map ids being bought right now
const alerted = new Map();                       // key → last alert time

function setup(bot, admins, logger) { BOT = bot; ADMINS = admins; LOG = logger || console; }
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function notify(text, markup, key = null, everyMs = 6 * 3600000) {
  if (key) { const t = alerted.get(key); if (t && Date.now() - t < everyMs) return; alerted.set(key, Date.now()); }
  if (!BOT) return;
  for (const a of ADMINS) BOT.sendMessage(a, text, { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true }).catch(() => {});
}

function addToStock(productId, lines, supplier, unitCost) {
  const items = require('../../database/items');
  const q = require('../../database/queries');
  const n = items.insertItems(productId, lines.map((raw) => ({ raw })), supplier, unitCost);
  q.adjustStockQuantity(productId, n);
  return n;
}

async function buy(mapId, qty, { trigger = 'manual', chatId = null, noPreorder = false } = {}) {
  const m = store.map(mapId);
  if (!m) throw new Error('product link not found');
  const l = store.link(m.link_id);
  if (!l) throw new Error('supplier not found');
  if (!l.enabled) throw new Error(`${l.name} is paused`);
  qty = Math.max(1, Math.min(500, Number(qty) || 1));
  if (running.has(m.id)) throw new Error('a purchase for this product is already running');
  running.add(m.id);
  try {
    let r;
    try { r = await client.purchase(l, m.remote_id, qty); }
    catch (e) {
      const id = store.addBuy({ link_id: l.id, map_id: m.id, product_id: m.product_id, remote_id: m.remote_id, qty, status: 'failed', error: String(e.message).slice(0, 300), raw: e.raw ? JSON.stringify(e.raw).slice(0, 4000) : null, trigger });
      return { ok: false, buyId: id, status: 'failed', error: e.message, retryAfter: e.retryAfter || 0 };
    }
    // the order was accepted but its items are not in the answer yet → read the order again
    if (!r.items.length && r.orderId && !/fail|cancel|reject|error/i.test(r.status || '')) {
      for (let i = 0; i < 3 && !r.items.length; i++) {
        await new Promise((res) => setTimeout(res, Number(process.env.SUP_RECHECK_MS) || 4000));
        try { r.items = await client.orderItems(l, r.orderId); } catch (_) { /* keep trying */ }
      }
    }
    // 🙈 nothing in a delivery may name the supplier (their bot, site, brand, support)
    const mask = require('./mask');
    const words = mask.wordsFor(l);
    let hidden = 0;
    const lines = r.items.slice(0, qty).map((it) => { const c = mask.clean(it, words, mask.optsFor(l)); hidden += c.removed; return c.text; }).filter(Boolean);
    if (hidden) LOG.info && LOG.info(`[suppliers] ${l.name}: removed ${hidden} supplier mention(s) from purchased items`);
    const status = !lines.length ? 'review' : (lines.length < qty ? 'partial' : 'ok');
    const unitCost = r.total !== null && lines.length ? Number((r.total / lines.length).toFixed(4)) : (m.remote_price || null);
    let added = 0;
    if (lines.length) {
      added = addToStock(m.product_id, lines, l.name, unitCost);
      if (!noPreorder) { try { await require('../preorderFulfill').afterRestock(BOT, m.product_id, chatId || ADMINS[0]); } catch (_) {} }
      if (trigger !== 'order' && added > 0) require('./announce').restock(m.product_id, added).catch(() => {});
    }
    if (r.balanceAfter !== null) store.updateLink(l.id, { balance: r.balanceAfter, balance_at: new Date().toISOString() });
    const id = store.addBuy({
      link_id: l.id, map_id: m.id, product_id: m.product_id, remote_id: m.remote_id, qty, status, added,
      cost: r.total !== null ? r.total : (unitCost ? unitCost * added : null), remote_order: r.orderId,
      raw: JSON.stringify(r.raw).slice(0, 8000), trigger,
    });
    if (status === 'review') {
      notify(`🧐 <b>${esc(l.name)}: purchase #${id} needs your eyes</b>\n` +
        `Asked ${qty} × ${esc(m.remote_name || m.remote_id)} for <b>${esc(m.product_title)}</b>.\n` +
        'The supplier answered, but I could not find the items in its answer, so <b>nothing was added to your stock</b>. ' +
        'The money may have been taken: check the supplier\'s order history.',
        { inline_keyboard: [[{ text: '🔎 See the raw answer', callback_data: `sup_raw_${id}` }], [{ text: '📜 Supplier orders', callback_data: `sup_orders_${l.id}` }]] });
    } else if (status === 'partial') {
      notify(`⚠️ <b>${esc(l.name)}</b>: asked ${qty}, received ${lines.length} for <b>${esc(m.product_title)}</b> — ${added} added to stock.`,
        { inline_keyboard: [[{ text: '🔎 Raw answer', callback_data: `sup_raw_${id}` }]] });
    }
    return { ok: status !== 'review', buyId: id, status, added, cost: r.total, orderId: r.orderId };
  } finally { running.delete(m.id); }
}

/** Automatic restock, every few minutes. */
async function autoTick() {
  for (const m of store.autoMaps()) {
    const l = store.link(m.link_id);
    if (!l || !l.enabled || client.inCooldown(l) || running.has(m.id)) continue;
    const stock = Number(m.stock) || 0;
    if (stock >= m.min_stock) continue;
    let want = Math.max(0, m.refill_to - stock);
    const left = m.max_per_day - store.boughtToday(m.id);
    if (left <= 0) {
      notify(`🔌 <b>${esc(m.link_name)}</b>: daily limit reached for <b>${esc(m.product_title)}</b> (${m.max_per_day}/24 h). Stock: ${stock}.`, null, `cap_${m.id}`);
      continue;
    }
    want = Math.min(want, left);
    if (!want) continue;
    // can the wallet pay? (only when both the balance and the price are known)
    if (l.balance !== null && m.remote_price) {
      const afford = Math.floor(l.balance / m.remote_price + 1e-9);
      if (afford <= 0) {
        notify(`💳 <b>${esc(l.name)}: balance too low</b> to restock <b>${esc(m.product_title)}</b> ` +
          `(balance ${l.balance}, one costs ${m.remote_price}). Top up your wallet at the supplier.`, null, `bal_${l.id}`);
        continue;
      }
      want = Math.min(want, afford);
    }
    const r = await buy(m.id, want, { trigger: 'auto' }).catch((e) => ({ ok: false, error: e.message }));
    if (r.ok) LOG.info && LOG.info(`[suppliers] auto ${m.link_name} → ${m.product_title}: +${r.added}`);
    else if (r.status === 'failed') notify(`❌ <b>${esc(m.link_name)}</b>: automatic restock of <b>${esc(m.product_title)}</b> failed — ${esc(r.error)}`, null, `fail_${m.id}`, 2 * 3600000);
    await new Promise((res) => setTimeout(res, 1500));   // gentle with the supplier
  }
}

module.exports = { setup, buy, autoTick, addToStock, notify, _running: running };
