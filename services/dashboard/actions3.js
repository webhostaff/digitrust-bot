'use strict';
/**
 * V167.83 — the app, stage 3: 🔌 suppliers (add, test, their products, import /
 * link / buy, rules) and 📺 Shorts (every setting, connect, make, check).
 * Same code paths as the Telegram panels (services/suppliers, services/ytShorts).
 */
const db = require('../../database/db');

let BOT = null, ADMINS = [], LOG = console;
const adminId = () => ADMINS[0] || 0;
const audit = (w) => LOG.info && LOG.info(`[dashboard] ${w}`);
const bad = (m, status = 400) => Object.assign(new Error(m), { status });
const S = () => require('../suppliers/store');
const C = () => require('../suppliers/client');
const mask = (k) => { const s = String(k || ''); return s.length <= 8 ? '••••' : `${s.slice(0, 4)}••••${s.slice(-4)}`; };

// ── 🔌 suppliers ─────────────────────────────────────────────────────────────
const PRESETS = {
  canboso: { url: 'https://canboso.com', kind: 'telegram-buyer', name: 'Canboso' },
  excalibur: { url: 'https://arrsnetworkzone.in', kind: 'excalibur', name: 'Excalibur' },
  premiumasset: { url: 'https://premiumasset.in', kind: 'reseller', name: 'PremiumAsset' },
};
function linkOut(l) {
  if (!l) return null;
  const { api_key, ...rest } = l;               // the key never leaves the server
  let hide = []; try { hide = JSON.parse(l.hide_words || '[]'); } catch (_) {}
  return { ...rest, key: mask(api_key), hide_words: hide, kind_label: (C().KINDS[l.kind] || {}).label || l.kind };
}
function list() {
  return { presets: PRESETS, kinds: Object.fromEntries(Object.entries(C().KINDS).map(([k, v]) => [k, v.label])),
    links: S().links().map((l) => ({ ...linkOut(l), maps: S().mapsOf(l.id).length, today: S().todayStats(l.id) })) };
}
function detail(id) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  const pricing = require('../suppliers/pricing');
  const maps = S().mapsOf(l.id).map((m) => {
    let rule = null; try { rule = m.price_rule ? JSON.parse(m.price_rule) : null; } catch (_) {}
    const p = db.prepare('SELECT price, is_active FROM products WHERE id = ?').get(m.product_id) || {};
    return { ...m, my_price: p.price, active: p.is_active, rule_label: rule ? pricing.label(rule) : '', today: S().boughtToday(m.id) };
  });
  return { link: linkOut(l), maps, buys: S().buysOf(l.id, 15) };
}
async function add({ preset, url, kind, key, name }) {
  const k = String(key || '').trim();
  if (k.length < 12 || /\s/.test(k)) throw bad('that does not look like an API key');
  let base, kd, nm = String(name || '').trim();
  if (PRESETS[preset]) { base = PRESETS[preset].url; kd = PRESETS[preset].kind; nm = nm || PRESETS[preset].name; }
  else {
    if (!/^https?:\/\/[^\s/]+/i.test(String(url || ''))) throw bad('send the site like https://example.com');
    base = String(url).trim().replace(/\/(api|docs)\b.*$/i, '').replace(/\/+$/, '');
    kd = kind && C().KINDS[kind] ? kind : null;
    if (!kd) { const det = await C().detectKind(base, k); if (!det.kind) throw bad(`could not recognise this API (${(det.tries || []).join(' · ')}) — pick the API type`); kd = det.kind; }
    nm = nm || new URL(base).hostname.replace(/^www\./, '').split('.')[0];
  }
  const id = S().addLink({ name: nm.slice(0, 40), base_url: base, api_key: k, kind: kd });
  const b = await C().balance(S().link(id)).catch((e) => ({ error: e.message }));
  audit(`supplier #${id} added (${nm}, ${kd})`);
  return { ok: true, id, kind: kd, balance: b.balance ?? null, error: b.error || null };
}
async function test(id) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  try { const b = await C().balance(l); S().updateLink(l.id, { last_ok_at: new Date().toISOString(), last_error: null }); return { ok: true, balance: b.balance }; }
  catch (e) { S().updateLink(l.id, { last_error: e.message, last_error_at: new Date().toISOString() }); return { ok: false, error: e.message }; }
}
function update(id, b) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  const kw = {};
  if ('enabled' in b) kw.enabled = b.enabled ? 1 : 0;
  if ('name' in b && String(b.name).trim()) kw.name = String(b.name).trim().slice(0, 40);
  if ('stock_reserve' in b) { const n = parseInt(b.stock_reserve, 10); if (!(n >= 0 && n <= 100000)) throw bad('stock buffer: a number from 0'); kw.stock_reserve = n; }
  if ('hide_words' in b) kw.hide_words = JSON.stringify(String(b.hide_words || '').split(/[,\n]+/).map((w) => w.trim().replace(/^@/, '')).filter((w) => w.length >= 3).slice(0, 30));
  if ('api_key' in b) { const k = String(b.api_key || '').trim(); if (k.length < 12 || /\s/.test(k)) throw bad('that does not look like an API key'); kw.api_key = k; kw.cooldown_until = null; kw.last_error = null; }
  S().updateLink(l.id, kw);
  cache.delete(l.id);
  audit(`supplier #${l.id} updated (${Object.keys(kw).join(', ')})`);
  return detail(l.id);
}
function remove(id) { S().removeLink(id); cache.delete(Number(id)); audit(`supplier #${id} removed`); return { ok: true }; }

const cache = new Map();
async function theirProducts(id, { q = '', stock = false, fresh = false } = {}) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  let c = cache.get(l.id);
  if (fresh || !c || Date.now() - c.at > 90000) { const r = await C().products(l); c = { at: Date.now(), list: r.list }; cache.set(l.id, c); }
  const linked = new Map(S().mapsOf(l.id).map((m) => [String(m.remote_id), m]));
  const hider = require('../suppliers/mask');
  const words = hider.wordsFor(l);
  const qq = String(q || '').toLowerCase();
  const rows = c.list.filter((p) => (!qq || String(p.name || '').toLowerCase().includes(qq) || String(p.id) === qq) && (!stock || (p.stock == null || p.stock > 0)))
    .slice(0, 300).map((p) => {
      const m = linked.get(String(p.id));
      return { id: String(p.id), name: hider.clean(String(p.name || ''), words, hider.optsFor(l)).text || String(p.name || ''), price: p.price ?? null, stock: p.stock ?? null,
        has_desc: !!p.description, image: /^https?:\/\//i.test(p.image || ''), linked: m ? { map_id: m.id, product_id: m.product_id, title: m.product_title } : null };
    });
  return { total: c.list.length, rows };
}
async function importOne(id, { remote_id, price_rule, category_id, picture = true }) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  const pricing = require('../suppliers/pricing');
  const rule = pricing.parse(String(price_rule || ''));
  if (!rule) throw bad('selling price: send 2.50, +0.5 or +30%');
  await theirProducts(l.id);
  const p = (cache.get(l.id).list || []).find((x) => String(x.id) === String(remote_id));
  if (!p) throw bad('this product is not in their list any more', 404);
  const price = pricing.priceFor(rule, Number(p.price));
  if (!(price > 0)) throw bad('their price is unknown — use a fixed price, e.g. 2.50');
  if (p.price > 0 && price < p.price) throw bad(`$${price.toFixed(2)} is below their price ($${Number(p.price).toFixed(2)})`);
  const q = require('../../database/queries');
  const hider = require('../suppliers/mask');
  const words = hider.wordsFor(l);
  const t = hider.clean(String(p.name || `Product ${p.id}`), words, hider.optsFor(l));
  const dsc = hider.clean(String(p.description || p.name || ''), words, hider.optsFor(l));
  let image = null;
  if (picture && BOT && /^https?:\/\//i.test(p.image || '')) {
    try { const m = await BOT.sendPhoto(adminId(), p.image, { caption: `🖼 ${String(t.text).slice(0, 80)}`, disable_notification: true }); image = m && m.photo ? m.photo[m.photo.length - 1].file_id : null; } catch (_) {}
  }
  const pid = Number(q.insertProduct({ title: (t.text || `Product ${p.id}`).slice(0, 250), description: (dsc.text || t.text || '').slice(0, 3800), warranty: '', price, requiresEmail: 0, imageFileId: image, stockQuantity: 0 }));
  if (category_id) { try { db.prepare('UPDATE products SET category_id = ? WHERE id = ?').run(Number(category_id), pid); } catch (_) {} }
  const mid = S().addMap({ link_id: l.id, product_id: pid, remote_id: p.id, remote_name: p.name, remote_price: p.price ?? null });
  S().updateMap(mid, { dropship: 1, auto: 0, price_rule: JSON.stringify(rule) });
  const shown = await require('../suppliers/dropship').syncOne(mid, null, { quiet: true }).catch(() => null);
  let announced = false;
  if (shown > 0) announced = await require('../suppliers/announce').newProduct(pid).catch(() => false);
  cache.delete(l.id);
  audit(`supplier #${l.id}: imported ${p.id} as product #${pid}`);
  return { ok: true, product_id: pid, map_id: mid, price, stock: shown, announced, hidden: t.removed + dsc.removed, picture: !!image };
}
function linkTo(id, { remote_id, product_id, dropship = true }) {
  const l = S().link(id);
  if (!l) throw bad('supplier not found', 404);
  const pr = db.prepare('SELECT id FROM products WHERE id = ?').get(Number(product_id));
  if (!pr) throw bad('your product not found', 404);
  const p = ((cache.get(l.id) || {}).list || []).find((x) => String(x.id) === String(remote_id)) || {};
  const mid = S().addMap({ link_id: l.id, product_id: pr.id, remote_id, remote_name: p.name || null, remote_price: p.price ?? null });
  S().updateMap(mid, { dropship: dropship ? 1 : 0 });
  if (dropship) require('../suppliers/dropship').syncOne(mid, null, { quiet: true }).catch(() => {});
  audit(`supplier #${l.id}: ${remote_id} linked to product #${pr.id}`);
  return { ok: true, map_id: mid };
}
function mapUpdate(id, b) {
  const m = S().map(id);
  if (!m) throw bad('link not found', 404);
  const kw = {};
  if ('dropship' in b) kw.dropship = b.dropship ? 1 : 0;
  if ('auto' in b) kw.auto = b.auto ? 1 : 0;
  for (const k of ['min_stock', 'refill_to', 'max_per_day']) if (k in b && b[k] !== '') { const n = parseInt(b[k], 10); if (!(n >= 0 && n <= 100000)) throw bad(`${k}: a number`); kw[k] = n; }
  if (kw.refill_to != null && kw.min_stock != null && kw.refill_to <= kw.min_stock) throw bad('"refill to" must be bigger than "min stock"');
  if ('price_rule' in b) {
    const pricing = require('../suppliers/pricing');
    if (!String(b.price_rule || '').trim() || /^off$/i.test(b.price_rule)) kw.price_rule = null;
    else {
      const rule = pricing.parse(String(b.price_rule));
      if (!rule) throw bad('selling price: send 2.50, +0.5 or +30%');
      const p = pricing.priceFor(rule, Number(m.remote_price));
      if (p === null) throw bad('their price is unknown — use a fixed price');
      if (m.remote_price > 0 && p < m.remote_price) throw bad(`$${p.toFixed(2)} is below their price`);
      kw.price_rule = JSON.stringify(rule);
    }
  }
  S().updateMap(m.id, kw);
  if ('price_rule' in kw && kw.price_rule) { try { require('../suppliers/pricing').apply(S().map(m.id)); } catch (_) {} }
  if (kw.dropship) require('../suppliers/dropship').syncOne(m.id, null, { quiet: true }).catch(() => {});
  audit(`supplier link #${m.id} updated (${Object.keys(kw).join(', ')})`);
  return { ok: true };
}
async function mapBuy(id, qty) {
  const n = parseInt(qty, 10);
  if (!(n >= 1 && n <= 500)) throw bad('a number from 1 to 500');
  const r = await require('../suppliers/engine').buy(Number(id), n, { trigger: 'manual', chatId: adminId() });
  audit(`supplier link #${id}: bought ${n}`);
  return { ok: true, result: r && typeof r === 'object' ? { status: r.status, added: r.added, cost: r.cost, error: r.error } : r };
}
function mapRemove(id) { S().removeMap(id); audit(`supplier link #${id} removed`); return { ok: true }; }

// ── 📺 Shorts ────────────────────────────────────────────────────────────────
const Y = () => require('../ytShorts/store');
const YAPP = () => { const m = require('../ytShorts'); if (!m.app) throw bad('Shorts are not running', 409); return m.app; };
const YT_KEYS = { auto: ['0', '1'], mode: ['auto', 'review'], lang: ['en', 'ar', 'fr'], images: ['1', '2', '3', '4'], quality: ['low', 'medium', 'high'],
  privacy: ['public', 'unlisted', 'private'], per_video: ['1', '3'], logo: ['0', '1'], spot_on: ['0', '1'], thumb: ['poster', 'simple'], voice: ['0', '1'], tt_on: ['0', '1'], tt_mode: ['inbox', 'direct'] };
function ytGet() {
  const st = Y();
  const set = {};
  for (const k of [...Object.keys(YT_KEYS), 'times', 'spot_time', 'style', 'nasheed', 'nasheed_vol']) set[k] = st.get(k);
  let styles = {}; try { styles = Object.fromEntries(Object.entries(require('../ytShorts/prompts').STYLES).map(([k, v]) => [k, v.label])); } catch (_) {}
  let nasheeds = []; try { nasheeds = require('../ytShorts/audio').list().map((x) => ({ id: x.id, name: x.name || x.title || x.file })); } catch (_) {}
  let status = {}; try { status = YAPP().status(); } catch (_) {}
  return { settings: set, options: YT_KEYS, styles, nasheeds, status };
}
function ytSave(b) {
  const st = Y();
  for (const [k, allowed] of Object.entries(YT_KEYS)) if (k in b) { const v = String(b[k]); if (!allowed.includes(v)) throw bad(`${k}: one of ${allowed.join(', ')}`); st.set(k, v); }
  if ('times' in b) { const t = YAPP().parseTimes(b.times); if (!t || !t.length) throw bad('times look like 12:25 17:30 (up to 6)'); st.set('times', t.join(' ')); }
  if ('spot_time' in b) { const t = YAPP().parseTimes(b.spot_time); if (!t || t.length !== 1) throw bad('spotlight time looks like 13:00'); st.set('spot_time', t[0]); }
  if ('style' in b) { const ok = Object.keys(require('../ytShorts/prompts').STYLES); if (!ok.includes(b.style)) throw bad('unknown style'); st.set('style', b.style); }
  if ('nasheed' in b) { const ids = ['off', 'random', ...require('../ytShorts/audio').list().map((x) => String(x.id))]; if (!ids.includes(String(b.nasheed))) throw bad('unknown nasheed'); st.set('nasheed', String(b.nasheed)); }
  if ('nasheed_vol' in b) { const v = Number(b.nasheed_vol); if (!(v >= 0.1 && v <= 1.5)) throw bad('volume 0.1 – 1.5'); st.set('nasheed_vol', String(v)); }
  audit(`shorts settings: ${Object.keys(b).join(', ')}`);
  return ytGet();
}

function mount(app, { isAdmin, json }) {
  const h = (fn) => async (req, res) => {
    if (!isAdmin(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(await fn(req, req.body || {})); }
    catch (e) { if (!e.status) LOG.warn && LOG.warn(`[dashboard] ${req.path}: ${e.message}`); res.status(e.status || 500).json({ error: e.message }); }
  };
  app.get('/admin/api/sup', h(() => list()));
  app.post('/admin/api/sup/add', json, h((req, b) => add(b)));
  app.get('/admin/api/sup/:id', h((req) => detail(req.params.id)));
  app.post('/admin/api/sup/:id', json, h((req, b) => update(req.params.id, b)));
  app.post('/admin/api/sup/:id/test', json, h((req) => test(req.params.id)));
  app.post('/admin/api/sup/:id/delete', json, h((req) => remove(req.params.id)));
  app.get('/admin/api/sup/:id/products', h((req) => theirProducts(req.params.id, { q: String(req.query.q || '').slice(0, 60), stock: req.query.stock === '1', fresh: req.query.fresh === '1' })));
  app.post('/admin/api/sup/:id/import', json, h((req, b) => importOne(req.params.id, b)));
  app.post('/admin/api/sup/:id/link', json, h((req, b) => linkTo(req.params.id, b)));
  app.post('/admin/api/supmap/:id', json, h((req, b) => mapUpdate(req.params.id, b)));
  app.post('/admin/api/supmap/:id/buy', json, h((req, b) => mapBuy(req.params.id, b.qty)));
  app.post('/admin/api/supmap/:id/delete', json, h((req) => mapRemove(req.params.id)));

  app.get('/admin/api/yt', h(() => ytGet()));
  app.post('/admin/api/yt', json, h((req, b) => ytSave(b)));
  app.post('/admin/api/yt/connect', json, h(() => YAPP().connectUrl()));
  app.post('/admin/api/yt/disconnect', json, h(() => YAPP().disconnect()));
  app.post('/admin/api/yt/make', json, h((req, b) => (b.spot ? YAPP().spotlight() : YAPP().make(b.how))));
  app.post('/admin/api/yt/check', json, h(() => YAPP().check()));
}
function setup({ bot, adminIds, logger }) { BOT = bot; ADMINS = (adminIds || []).map(Number); LOG = logger || console; }

module.exports = { mount, setup, _t: { list, detail, add, update, remove, theirProducts, importOne, linkTo, mapUpdate, mapRemove, ytGet, ytSave, linkOut } };
