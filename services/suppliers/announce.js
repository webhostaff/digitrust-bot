'use strict';
/**
 * 📣 Supplier products in the channel and the group, with the shop's own texts
 * and photo (services/notifications: autoPublishWithPhoto + buildNewProductText /
 * buildStockUpdateText / buildPriceDropText), and the shop's own switches
 * (product_notifications_enabled · stock_notifications_enabled).
 *
 * Anti-spam: a dropship stock moves every few minutes with the supplier's stock
 * and my wallet — only "back in stock" (0 → more) is announced, at most once per
 * 6 h per product; a price drop at most once per 24 h per product.
 */
let BOT = null; let LOG = console;
const last = new Map();
function setup(bot, logger) { BOT = bot; if (logger) LOG = logger; }

function allowed(key, everyMs) {
  const t = last.get(key);
  if (t && Date.now() - t < everyMs) return false;
  last.set(key, Date.now());
  return true;
}

async function publish(productId, kind, extra) {
  if (!BOT) return false;
  const q = require('../../database/queries');
  const n = require('../notifications');
  const setting = kind === 'new' ? 'product_notifications_enabled' : 'stock_notifications_enabled';
  if (q.getSetting(setting, '1') !== '1') return false;
  const p = q.getProduct(productId);
  if (!p || !p.is_active) return false;
  const me = await BOT.getMe().catch(() => ({ username: '' }));
  const kb = { inline_keyboard: [[{ text: '🛒 Buy now', url: `https://t.me/${me.username}?start=p_${p.id}` }]] };
  const text = kind === 'new' ? n.buildNewProductText(p)
    : kind === 'price' ? n.buildPriceDropText(p, me.username, extra)
      : n.buildStockUpdateText(p, extra);
  try { await n.autoPublishWithPhoto(BOT, p, text, kb); LOG.info && LOG.info(`[suppliers] announced ${kind} #${p.id}`); return true; }
  catch (e) { LOG.warn && LOG.warn(`[suppliers] announce ${kind}: ${e.message}`); return false; }
}

const newProduct = (id) => publish(id, 'new');
const restock = (id, added) => (allowed(`r${id}`, 6 * 3600000) ? publish(id, 'stock', added) : Promise.resolve(false));
const priceDrop = (id, oldPrice) => (allowed(`p${id}`, 24 * 3600000) ? publish(id, 'price', oldPrice) : Promise.resolve(false));

module.exports = { setup, newProduct, restock, priceDrop, _last: last };
