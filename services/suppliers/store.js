'use strict';
/**
 * 🔌 Suppliers — data layer.
 *
 *   sup_links   one row per supplier connection (another shop's buyer API)
 *   sup_maps    "my product ← their product" links, with automatic restock rules
 *   sup_buys    every purchase made at a supplier: what was asked, what came back
 *               (raw answer kept), how many items went into my stock, the cost
 */
const db = require('../../database/db');

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sup_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'telegram-buyer',
      base_url TEXT NOT NULL,
      api_key TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      field_product TEXT NOT NULL DEFAULT 'product_id',
      field_qty TEXT NOT NULL DEFAULT 'quantity',
      balance REAL, balance_at TEXT,
      last_ok_at TEXT, last_error TEXT, last_error_at TEXT,
      cooldown_until TEXT,
      created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sup_maps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      link_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      remote_id TEXT NOT NULL,
      remote_name TEXT, remote_price REAL,
      auto INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 3,
      refill_to INTEGER NOT NULL DEFAULT 10,
      max_per_day INTEGER NOT NULL DEFAULT 50,
      created_at TEXT NOT NULL,
      UNIQUE(link_id, product_id));
    CREATE TABLE IF NOT EXISTS sup_buys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      link_id INTEGER NOT NULL, map_id INTEGER, product_id INTEGER,
      remote_id TEXT, qty INTEGER NOT NULL,
      status TEXT NOT NULL,          -- ok · partial · review · failed
      added INTEGER NOT NULL DEFAULT 0,
      cost REAL, remote_order TEXT,
      raw TEXT, error TEXT, trigger TEXT,
      created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS sup_buys_link ON sup_buys(link_id, created_at);
  `);
  for (const c of ['dropship INTEGER NOT NULL DEFAULT 0', "price_rule TEXT"]) {
    try { db.exec(`ALTER TABLE sup_maps ADD COLUMN ${c}`); } catch (_) { /* already there */ }
  }
  for (const c of ['hide_words TEXT', 'keep_words TEXT', 'asked_domains TEXT', 'auto_hide INTEGER NOT NULL DEFAULT 1', 'stock_reserve INTEGER NOT NULL DEFAULT 0']) {
    try { db.exec(`ALTER TABLE sup_links ADD COLUMN ${c}`); } catch (_) { /* already there */ }
  }
}

const now = () => new Date().toISOString();

// ── links ────────────────────────────────────────────────────────────────────
function addLink({ name, base_url, api_key, kind = 'telegram-buyer', fields = null }) {
  const f = fields || (kind === 'excalibur' ? ['service_id', 'quantity'] : ['product_id', 'quantity']);   // reseller + telegram-buyer: product_id
  const r = db.prepare('INSERT INTO sup_links(name, kind, base_url, api_key, field_product, field_qty, created_at) VALUES(?,?,?,?,?,?,?)')
    .run(String(name).slice(0, 40), kind, String(base_url).replace(/\/+$/, ''), String(api_key).trim(), f[0], f[1], now());
  return Number(r.lastInsertRowid);
}
const link = (id) => db.prepare('SELECT * FROM sup_links WHERE id=?').get(Number(id));
const links = () => db.prepare('SELECT * FROM sup_links ORDER BY id').all();
const LCOLS = new Set(['stock_reserve', 'kind', 'hide_words', 'keep_words', 'asked_domains', 'auto_hide', 'name', 'base_url', 'api_key', 'enabled', 'field_product', 'field_qty', 'balance', 'balance_at', 'last_ok_at', 'last_error', 'last_error_at', 'cooldown_until']);
function updateLink(id, kw) {
  const k = Object.keys(kw).filter((x) => LCOLS.has(x));
  if (k.length) db.prepare(`UPDATE sup_links SET ${k.map((x) => `${x}=?`).join(',')} WHERE id=?`).run(...k.map((x) => kw[x]), Number(id));
}
function removeLink(id) {
  db.prepare('DELETE FROM sup_maps WHERE link_id=?').run(Number(id));
  db.prepare('DELETE FROM sup_links WHERE id=?').run(Number(id));
}

// ── product links ────────────────────────────────────────────────────────────
function addMap({ link_id, product_id, remote_id, remote_name = null, remote_price = null }) {
  db.prepare(`INSERT INTO sup_maps(link_id, product_id, remote_id, remote_name, remote_price, created_at) VALUES(?,?,?,?,?,?)
              ON CONFLICT(link_id, product_id) DO UPDATE SET remote_id=excluded.remote_id, remote_name=excluded.remote_name, remote_price=excluded.remote_price`)
    .run(Number(link_id), Number(product_id), String(remote_id), remote_name, remote_price, now());
  return db.prepare('SELECT id FROM sup_maps WHERE link_id=? AND product_id=?').get(Number(link_id), Number(product_id)).id;
}
const map = (id) => db.prepare(`SELECT m.*, p.title AS product_title, p.stock_quantity AS stock, l.name AS link_name
                                 FROM sup_maps m LEFT JOIN products p ON p.id=m.product_id LEFT JOIN sup_links l ON l.id=m.link_id WHERE m.id=?`).get(Number(id));
const mapsOf = (linkId) => db.prepare(`SELECT m.*, p.title AS product_title, p.stock_quantity AS stock
                                       FROM sup_maps m LEFT JOIN products p ON p.id=m.product_id WHERE m.link_id=? ORDER BY m.id`).all(Number(linkId));
const autoMaps = () => db.prepare(`SELECT m.*, p.title AS product_title, p.stock_quantity AS stock, l.name AS link_name
                                   FROM sup_maps m JOIN products p ON p.id=m.product_id JOIN sup_links l ON l.id=m.link_id
                                   WHERE m.auto=1 AND COALESCE(m.dropship,0)=0 AND l.enabled=1`).all();
const MCOLS = new Set(['price_rule', 'dropship', 'auto', 'min_stock', 'refill_to', 'max_per_day', 'remote_price', 'remote_name']);
function updateMap(id, kw) {
  const k = Object.keys(kw).filter((x) => MCOLS.has(x));
  if (k.length) db.prepare(`UPDATE sup_maps SET ${k.map((x) => `${x}=?`).join(',')} WHERE id=?`).run(...k.map((x) => kw[x]), Number(id));
}
const removeMap = (id) => db.prepare('DELETE FROM sup_maps WHERE id=?').run(Number(id));

// ── purchases ────────────────────────────────────────────────────────────────
function addBuy(b) {
  const r = db.prepare(`INSERT INTO sup_buys(link_id, map_id, product_id, remote_id, qty, status, added, cost, remote_order, raw, error, trigger, created_at)
                        VALUES(@link_id,@map_id,@product_id,@remote_id,@qty,@status,@added,@cost,@remote_order,@raw,@error,@trigger,@created_at)`)
    .run({ map_id: null, product_id: null, remote_id: null, added: 0, cost: null, remote_order: null, raw: null, error: null, trigger: 'manual', ...b, created_at: now() });
  return Number(r.lastInsertRowid);
}
const buy = (id) => db.prepare('SELECT * FROM sup_buys WHERE id=?').get(Number(id));
const buysOf = (linkId, limit = 10) => db.prepare('SELECT * FROM sup_buys WHERE link_id=? ORDER BY id DESC LIMIT ?').all(Number(linkId), limit);
function boughtToday(mapId) {
  const since = new Date(Date.now() - 24 * 3600000).toISOString();
  return Number((db.prepare(`SELECT COALESCE(SUM(added),0) n FROM sup_buys WHERE map_id=? AND created_at>=?`).get(Number(mapId), since) || {}).n || 0);
}
function todayStats(linkId) {
  const since = new Date(Date.now() - 24 * 3600000).toISOString();
  return db.prepare(`SELECT COUNT(*) buys, COALESCE(SUM(added),0) items, COALESCE(SUM(cost),0) spent,
                     SUM(CASE WHEN status IN ('failed','review') THEN 1 ELSE 0 END) problems
                     FROM sup_buys WHERE link_id=? AND created_at>=?`).get(Number(linkId), since);
}

/** Shop products for the "link to which of my products?" list. */
function myProducts(offset = 0, limit = 12) {
  return db.prepare('SELECT id, title, stock_quantity FROM products WHERE is_active=1 ORDER BY id LIMIT ? OFFSET ?').all(limit, offset);
}
const myProductCount = () => db.prepare('SELECT COUNT(*) n FROM products WHERE is_active=1').get().n;

module.exports = {
  init, addLink, link, links, updateLink, removeLink,
  addMap, map, mapsOf, autoMaps, updateMap, removeMap,
  addBuy, buy, buysOf, boughtToday, todayStats, myProducts, myProductCount,
};
