'use strict';
/**
 * 🚚 Dropshipping — sell a supplier's product without holding stock.
 *
 * A product link in "dropship" mode:
 *   - shows in my shop with the stock the supplier can really deliver
 *     (their stock, and only as many as my supplier wallet can pay),
 *     refreshed every few minutes and after every sale;
 *   - when a customer buys, ensureStock() runs JUST BEFORE the shop's normal
 *     delivery: if I hold fewer items than ordered, it buys exactly the missing
 *     ones from the supplier and puts them in stock; the normal delivery then
 *     hands them to the customer (same message, same order history, same
 *     profit records with the supplier's cost).
 *   - if the supplier purchase fails, nothing is invented: the shop's usual
 *     "out of stock" path runs (wallet payments are not charged).
 *
 * One purchase at a time per product (a queue), so two customers buying at the
 * same second each get their own items. Pre-orders never take items bought for
 * a customer.
 */
const store = require('./store');
const client = require('./client');
const engine = require('./engine');
const db = require('../../database/db');
const pricing = require('./pricing');
const announce = require('./announce');

let LOG = console;
let NOTIFY = () => {};
function setup({ logger, notify } = {}) { if (logger) LOG = logger; if (notify) NOTIFY = notify; }

const queues = new Map();                      // product id → promise chain

function dropshipMap(productId) {
  try {
    return db.prepare(`SELECT m.* FROM sup_maps m JOIN sup_links l ON l.id = m.link_id
                       WHERE m.product_id = ? AND m.dropship = 1 AND l.enabled = 1 ORDER BY m.id LIMIT 1`).get(Number(productId)) || null;
  } catch (_) { return null; }                 // tables not created yet
}
const isDropship = (productId) => !!dropshipMap(productId);

function available(productId) {
  try { return require('../../database/items').getAvailableCount(productId); } catch (_) { return 0; }
}

/**
 * Make sure `qty` items of this product are in stock before delivery.
 * Returns { ok, skipped?, bought?, error? }. Never throws.
 */
function ensureStock(productId, qty, { orderId = null } = {}) {
  const m = dropshipMap(productId);
  if (!m) return Promise.resolve({ ok: true, skipped: true });
  const prev = queues.get(m.product_id) || Promise.resolve();
  const run = prev.catch(() => {}).then(async () => {
    const need = Math.max(0, Number(qty) - available(m.product_id));
    if (!need) return { ok: true, bought: 0 };
    const r = await engine.buy(m.id, need, { trigger: 'order', noPreorder: true }).catch((e) => ({ ok: false, error: e.message }));
    syncOne(m.id).catch(() => {});
    if (!r.ok || (r.added || 0) < need) {
      const l = store.link(m.link_id);
      NOTIFY(`🚚 <b>Dropship purchase failed</b>${orderId ? ` for order #${orderId}` : ''}\n` +
        `Supplier: ${l ? l.name : '?'} · needed ${need}, got ${r.added || 0}\n${r.error ? `Reason: ${String(r.error).slice(0, 200)}` : r.status === 'review' ? 'The supplier answer could not be read (🧐 in 🔌 Suppliers).' : ''}\n` +
        'The customer got the shop\'s usual "out of stock" answer (wallet payments are not charged).');
      return { ok: false, bought: r.added || 0, error: r.error || r.status };
    }
    LOG.info && LOG.info(`[dropship] product #${m.product_id}: bought ${r.added} from supplier for a sale`);
    return { ok: true, bought: r.added };
  });
  queues.set(m.product_id, run);
  return run;
}

/** Express middleware for the APIs: buys before their (synchronous) delivery. */
function middleware(getPid = (req) => req.body && req.body.product_id, getQty = (req) => req.body && req.body.quantity) {
  return (req, res, next) => {
    const pid = parseInt(getPid(req), 10); const q = parseInt(getQty(req), 10) || 1;
    if (!pid || !isDropship(pid)) return next();
    ensureStock(pid, q).finally(() => next());
  };
}

/** Shown stock = what I hold + what the supplier can deliver that my wallet can pay.
 *  Also re-applies my price rule when their price moved. Returns the shown stock (dropship) or the price. */
async function syncOne(mapId, products = null, { quiet = false } = {}) {
  const m = store.map(mapId);
  if (!m || (!m.dropship && !m.price_rule)) return null;
  const l = store.link(m.link_id);
  if (!l) return null;
  let remote = null;
  if (!products) await client.balance(l).catch(() => {});      // a single sync reads the wallet fresh too
  try {
    const list = products || (await client.products(l)).list;
    const p = list.find((x) => String(x.id) === String(m.remote_id));
    if (p) {
      remote = p.stock;
      if (p.price !== null && p.price !== undefined && p.price !== m.remote_price) store.updateMap(m.id, { remote_price: p.price });
    } else remote = 0;                            // no longer sold by the supplier
  } catch (_) { return null; }                    // supplier unreachable: leave the stock as it is
  const fresh = store.map(m.id);
  const pr = pricing.apply(fresh);
  if (pr && pr.changed && pr.price < pr.from) announce.priceDrop(fresh.product_id, pr.from).catch(() => {});
  if (pr && pr.changed) NOTIFY(`💵 <b>${fresh.product_title}</b>: price ${pr.from.toFixed(2)} → <b>${pr.price.toFixed(2)}</b> (${pricing.label(pricing.ruleOf(fresh))}, their price now ${Number(fresh.remote_price).toFixed(2)})`);
  else if (pr && pr.belowCost) NOTIFY(`⚠️ <b>${fresh.product_title}</b>: their price (${Number(fresh.remote_price).toFixed(2)}) is above your price rule — price left unchanged.`);
  if (!fresh.dropship) return pr ? pr.price : null;
  let can = remote === null ? 5 : Math.max(0, remote);        // no stock field at all → stay careful (5)
  if (store.link(l.id).balance !== null && fresh.remote_price) can = Math.min(can, Math.floor(store.link(l.id).balance / fresh.remote_price + 1e-9));
  const shown = Math.min(999, available(m.product_id) + can);
  const before = Number((db.prepare('SELECT stock_quantity s FROM products WHERE id = ?').get(m.product_id) || {}).s) || 0;
  db.prepare('UPDATE products SET stock_quantity = ? WHERE id = ?').run(shown, m.product_id);
  if (before === 0 && shown > 0 && !quiet) announce.restock(m.product_id, shown).catch(() => {});   // back in stock
  return shown;
}

async function syncAll() {
  const maps = (() => { try { return db.prepare('SELECT m.id, m.link_id FROM sup_maps m JOIN sup_links l ON l.id=m.link_id WHERE (m.dropship=1 OR m.price_rule IS NOT NULL) AND l.enabled=1').all(); } catch (_) { return []; } })();
  const byLink = new Map();
  for (const m of maps) { if (!byLink.has(m.link_id)) byLink.set(m.link_id, []); byLink.get(m.link_id).push(m.id); }
  for (const [linkId, ids] of byLink) {
    const l = store.link(linkId);
    if (!l || client.inCooldown(l)) continue;
    await client.balance(l).catch(() => {});
    const list = await client.products(l).then((r) => r.list).catch(() => null);    // one call per supplier
    if (!list) continue;
    for (const id of ids) await syncOne(id, list).catch(() => {});
  }
}

module.exports = { setup, ensureStock, middleware, isDropship, syncOne, syncAll, _queues: queues };
