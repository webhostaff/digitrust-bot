'use strict';
/**
 * 💵 My selling price for a supplier product.
 *
 * Rules the owner types:
 *   2.50     fixed price ($2.50)
 *   +0.5     their price + $0.50  (follows their price)
 *   +30%     their price + 30 %   (follows their price)
 * A margin rule is applied again whenever the supplier's price changes, and the
 * price is never set below the supplier's price. Rounded to the cent.
 */
const db = require('../../database/db');

function parse(text) {
  const t = String(text || '').trim().replace(',', '.').replace(/\s+/g, '').replace(/^\$/, '');
  let m;
  if ((m = /^\+(\d+(?:\.\d+)?)%$/.exec(t))) return { kind: 'pct', value: Number(m[1]) };
  if ((m = /^\+\$?(\d+(?:\.\d+)?)$/.exec(t))) return { kind: 'add', value: Number(m[1]) };
  if ((m = /^(\d+(?:\.\d+)?)$/.exec(t))) return { kind: 'fixed', value: Number(m[1]) };
  return null;
}
const label = (r) => !r ? 'not set' : r.kind === 'fixed' ? `fixed $${r.value.toFixed(2)}` : r.kind === 'add' ? `their price + $${r.value.toFixed(2)}` : `their price + ${r.value}%`;
const ruleOf = (m) => { try { return m && m.price_rule ? JSON.parse(m.price_rule) : null; } catch (_) { return null; } };

/** The price this rule gives for their price (null when it cannot be computed). */
function priceFor(rule, theirs) {
  if (!rule) return null;
  if (rule.kind === 'fixed') return Math.round(rule.value * 100) / 100;
  if (!(theirs > 0)) return null;
  const v = rule.kind === 'add' ? theirs + rule.value : theirs * (1 + rule.value / 100);
  return Math.round(v * 100) / 100;
}

/** Apply the link's rule to my product. Returns { price, changed, belowCost } or null. */
function apply(m) {
  const rule = ruleOf(m);
  const price = priceFor(rule, Number(m.remote_price));
  if (price === null || !(price > 0)) return null;
  const cur = db.prepare('SELECT price FROM products WHERE id=?').get(m.product_id);
  if (!cur) return null;
  const belowCost = m.remote_price > 0 && price < m.remote_price;
  if (belowCost && rule.kind !== 'fixed') return { price: cur.price, changed: false, belowCost: true };
  if (Math.abs(Number(cur.price) - price) < 0.005) return { price, changed: false, belowCost };
  db.prepare('UPDATE products SET price=? WHERE id=?').run(price, m.product_id);
  return { price, changed: true, from: Number(cur.price), belowCost };
}

module.exports = { parse, label, ruleOf, priceFor, apply };
