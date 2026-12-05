'use strict';
/**
 * 🔌 Supplier client — "Telegram buyer" APIs (e.g. canboso.com /api/v2/telegram-buyer).
 *
 *   GET  /api/v2/telegram-buyer/products
 *   GET  /api/v2/telegram-buyer/balance
 *   GET  /api/v2/telegram-buyer/orders
 *   POST /api/v2/telegram-buyer/purchase   { product_id, quantity }  (field names editable per link)
 *
 * The exact JSON shapes differ between shops, so every answer goes through the
 * detectors below (they look for the usual names) and the raw answer is kept,
 * so the owner can always see what the supplier really said.
 *
 * Rate limits (the supplier's rules): on 429 we read Retry-After, put the link
 * in cooldown until then and do NOT call it again before — never a retry loop.
 * Auth failures count against a strict limit (5 / minute), so a 401/403 also
 * pauses the link and asks the owner to check the key.
 */
const axios = require('axios');
const store = require('./store');

const PATH = '/api/v2/telegram-buyer';

/**
 * The API types this platform speaks. A supplier link has a `kind`.
 *  telegram-buyer   canboso.com and alike   /api/v2/telegram-buyer/{balance,products,orders,purchase}
 *  excalibur        Excalibur Shop Bot API  /api/v1/{me,products,orders,order}  (X-API-Key, 3 requests/second)
 */
const KINDS = {
  'telegram-buyer': { label: 'Telegram buyer API (canboso…)', base: '/api/v2/telegram-buyer', balance: '/balance', products: '/products', orders: '/orders', purchase: '/purchase',
    fields: ['product_id', 'quantity'], headers: (k) => ({ 'X-API-Key': k, Authorization: `Bearer ${k}` }), minGapMs: 250 },
  excalibur: { label: 'Excalibur Shop Bot API (v1)', base: '/api/v1', balance: '/me', products: '/products', orders: '/orders?page=1&limit=50', purchase: '/order',
    fields: ['service_id', 'quantity'], headers: (k) => ({ 'X-API-Key': k }), minGapMs: 400, orderPath: (id) => `/order/${encodeURIComponent(id)}` },
  reseller: { label: 'Reseller API (premiumasset…)', base: '/api/public/reseller', balance: '/me', products: '/products', orders: '/orders?limit=20', purchase: '/orders',
    fields: ['product_id', 'quantity'], headers: (k) => ({ Authorization: `Bearer ${k}` }), minGapMs: 300 },
};

// Error codes some suppliers send instead of sentences
const CODES = {
  invalid_api_key: 'the API key is invalid', revoked_api_key: 'the API key was revoked — make a new one and use 🔑 New key',
  insufficient_balance: 'not enough balance in your supplier wallet', insufficient_stock: 'the supplier is out of stock for this product',
  product_unavailable: 'the supplier does not sell this product right now', order_failed: 'the supplier could not complete the order',
};
const human = (m) => (CODES[String(m || '').trim()] ? `${CODES[String(m).trim()]} (${m})` : m);
const kindOf = (l) => KINDS[l && l.kind] || KINDS['telegram-buyer'];

// keep each supplier under its rate limit (e.g. 3 requests per second)
const lastCall = new Map();
async function pace(l) {
  const gap = kindOf(l).minGapMs;
  const wait = (lastCall.get(l.id) || 0) + gap - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall.set(l.id, Date.now());
}

class SupError extends Error {
  constructor(msg, { status = 0, retryAfter = 0, auth = false, raw = null } = {}) { super(msg); this.status = status; this.retryAfter = retryAfter; this.auth = auth; this.raw = raw; }
}

function inCooldown(l) {
  return l.cooldown_until && Date.parse(l.cooldown_until) > Date.now() ? Math.ceil((Date.parse(l.cooldown_until) - Date.now()) / 1000) : 0;
}

async function call(l, method, path, body) {
  const wait = inCooldown(l);
  if (wait) throw new SupError(`paused ${wait}s more (the supplier asked to wait)`, { status: 429, retryAfter: wait });
  await pace(l);
  const K = kindOf(l);
  try {
    const r = await axios({
      method, url: `${l.base_url}${K.base}${path}`, data: body,
      headers: { ...K.headers(l.api_key), 'Content-Type': 'application/json', Accept: 'application/json' },
      timeout: 45000, validateStatus: () => true,
    });
    const raw = r.data;
    if (r.status === 429) {
      const ra = Number(r.headers['retry-after']) || Number(raw && raw.rateLimit && raw.rateLimit.retryAfter) || 15;
      store.updateLink(l.id, { cooldown_until: new Date(Date.now() + (ra + 2) * 1000).toISOString(), last_error: `rate limited — wait ${ra}s`, last_error_at: new Date().toISOString() });
      throw new SupError(`rate limited — wait ${ra}s`, { status: 429, retryAfter: ra, raw });
    }
    if (r.status === 401 || r.status === 403) {
      // invalid keys are limited to 5 tries a minute: stop for 2 minutes
      const c = raw && (typeof raw.error === 'string' ? raw.error : raw.error && raw.error.code) || '';
      const why = CODES[c] ? human(c) : `the supplier refused the API key (${r.status}) — check it`;
      store.updateLink(l.id, { cooldown_until: new Date(Date.now() + 120000).toISOString(), last_error: why, last_error_at: new Date().toISOString() });
      throw new SupError(why, { status: r.status, auth: true, raw });
    }
    const code = raw && (typeof raw.error === 'string' ? raw.error : raw.error && (raw.error.code || raw.error.message)) || raw && raw.code;
    if (/^(invalid_api_key|revoked_api_key)$/.test(String(code || ''))) {
      store.updateLink(l.id, { cooldown_until: new Date(Date.now() + 120000).toISOString(), last_error: human(code), last_error_at: new Date().toISOString() });
      throw new SupError(human(code), { status: r.status, auth: true, raw });
    }
    if (r.status >= 400 || (raw && raw.success === false) || (raw && raw.ok === false) || (raw && raw.error && !raw.products && !raw.services)) {
      const msg = human(code || (raw && raw.message)) || `HTTP ${r.status}`;
      store.updateLink(l.id, { last_error: String(typeof msg === 'string' ? msg : JSON.stringify(msg)).slice(0, 200), last_error_at: new Date().toISOString() });
      throw new SupError(typeof msg === 'string' ? msg : JSON.stringify(msg), { status: r.status, raw });
    }
    store.updateLink(l.id, { last_ok_at: new Date().toISOString(), last_error: null });
    return raw;
  } catch (e) {
    if (e instanceof SupError) throw e;
    store.updateLink(l.id, { last_error: String(e.message).slice(0, 200), last_error_at: new Date().toISOString() });
    throw new SupError(`network: ${e.message}`);
  }
}

// ── detectors ────────────────────────────────────────────────────────────────
const pickKey = (o, names) => { for (const n of names) if (o && o[n] !== undefined && o[n] !== null && o[n] !== '') return o[n]; return undefined; };
const num = (v) => { const n = Number(String(v).replace(/[^0-9.\-]/g, '')); return Number.isFinite(n) ? n : null; };

/** The first array of objects found in the answer (data, products, items, result… or the root). */
function findArray(raw, depth = 0) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object' || depth > 3) return null;
  for (const k of ['data', 'products', 'services', 'items', 'result', 'results', 'list', 'orders']) {
    const v = raw[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') { const a = findArray(v, depth + 1); if (a) return a; }
  }
  for (const v of Object.values(raw)) if (Array.isArray(v) && v.length && typeof v[0] === 'object') return v;
  return null;
}

/** A number that may be nested: 12.19 · "12.19" · {amount: 12.19} · {available: 0} */
function deep(v, keys) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'object') return num(v);
  for (const k of keys) if (v[k] !== undefined && v[k] !== null && typeof v[k] !== 'object') { const n = num(v[k]); if (n !== null) return n; }
  return null;
}
const PRICE_KEYS = ['amount', 'usd', 'value', 'price', 'unit', 'final'];
const STOCK_KEYS = ['available', 'stock', 'in_stock', 'inStock', 'quantity', 'qty', 'count', 'left', 'remaining'];

function normProduct(p) {
  // canboso: { productId, name, description, price: {amount, currency, text}, availability: {available, sold} }
  const priceRaw = pickKey(p, ['price', 'unit_price', 'unitPrice', 'price_usd', 'cost', 'amount']);
  let stock = null;
  for (const k of ['availability', 'stock', 'available', 'in_stock', 'inStock', 'inventory', 'quantity', 'qty', 'count', 'stock_quantity']) {
    if (p[k] === undefined || p[k] === null) continue;
    stock = deep(p[k], STOCK_KEYS);
    if (stock !== null) break;
  }
  return {
    id: String(pickKey(p, ['product_id', 'productId', 'service_id', 'serviceId', 'id', 'sku', 'code'])),
    name: String(pickKey(p, ['name', 'title', 'product_name', 'productName']) || '').trim(),
    price: deep(priceRaw, PRICE_KEYS),
    stock,
    type: String(pickKey(p, ['productType', 'type', 'kind']) || ''),
    status: String(pickKey(p, ['status', 'state']) || ''),
    currency: String(pickKey(p, ['currency', 'cur']) || (priceRaw && typeof priceRaw === 'object' && priceRaw.currency) || ''),
    description: String(pickKey(p, ['description', 'long_description', 'longDescription', 'desc', 'details', 'detail', 'info', 'note', 'notes']) || '').trim(),
    image: String(pickKey(p, ['image', 'image_url', 'imageUrl', 'photo', 'picture', 'thumbnail', 'icon']) || '').trim(),
    promos: Array.isArray(p.promotions) ? p.promotions.length : 0,
    raw: p,
  };
}

function findNumber(raw, names, depth = 0) {
  if (raw === null || raw === undefined || depth > 3) return null;
  if (typeof raw === 'number') return raw;
  if (typeof raw !== 'object') return num(raw);
  const v = pickKey(raw, names);
  if (v !== undefined && typeof v !== 'object') return num(v);
  for (const k of ['data', 'result', 'wallet']) if (raw[k] && typeof raw[k] === 'object') { const n = findNumber(raw[k], names, depth + 1); if (n !== null) return n; }
  return null;
}

/**
 * The purchased items (accounts, codes, links…) as text lines.
 * Looks for arrays of strings, arrays of objects with a content-like field, or a
 * multi-line content string. Returns [] when nothing recognisable is there.
 */
const CONTENT = ['content', 'data', 'item', 'value', 'account', 'accounts', 'code', 'codes', 'key', 'keys', 'credentials', 'text', 'details', 'line', 'delivery', 'delivered', 'delivered_products', 'products', 'items', 'result'];
function findItems(raw, depth = 0) {
  if (raw === null || raw === undefined || depth > 4) return [];
  if (typeof raw === 'string') return raw.includes('\n') ? raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
  if (Array.isArray(raw)) {
    if (raw.every((x) => typeof x === 'string')) return raw.map((s) => s.trim()).filter(Boolean);
    if (raw.every((x) => x && typeof x === 'object')) {
      const out = [];
      for (const o of raw) {
        const v = pickKey(o, ['content', 'account', 'item', 'value', 'code', 'key', 'credentials', 'text', 'data', 'details', 'line']);
        if (typeof v === 'string' && v.trim()) out.push(v.trim());
        else if (v && typeof v === 'object') out.push(JSON.stringify(v));
      }
      if (out.length === raw.length) return out;
    }
    return [];
  }
  if (typeof raw === 'object') {
    for (const k of CONTENT) {
      if (raw[k] === undefined) continue;
      const v = raw[k];
      if (typeof v === 'string' && v.trim() && !['data', 'result'].includes(k)) return v.includes('\n') ? findItems(v) : [v.trim()];
      const got = findItems(v, depth + 1);
      if (got.length) return got;
    }
    for (const k of ['data', 'result', 'order']) if (raw[k] && typeof raw[k] === 'object') { const g = findItems(raw[k], depth + 1); if (g.length) return g; }
  }
  return [];
}

// ── API ──────────────────────────────────────────────────────────────────────
async function products(l) {
  const raw = await call(l, 'get', kindOf(l).products);
  const arr = findArray(raw) || [];
  const reserve = Math.max(0, Number(l.stock_reserve) || 0);   // stock the supplier keeps back from API buyers
  const off = (p) => p.status && !/^(active|available|in_stock|instock|on|enabled|true|1|ok|live)$/i.test(p.status);
  return { list: arr.filter((x) => x && typeof x === 'object').map(normProduct).filter((p) => p.id && p.id !== 'undefined')
    .map((p) => (off(p) ? { ...p, stock: 0 } : p))
    .map((p) => (reserve && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - reserve) } : p)), raw };
}
async function balance(l) {
  const raw = await call(l, 'get', kindOf(l).balance);
  const b = findNumber(raw, ['balance', 'wallet_balance', 'walletBalance', 'balance_usd', 'balanceUsd', 'amount', 'available', 'usd']);
  if (b !== null) store.updateLink(l.id, { balance: b, balance_at: new Date().toISOString() });
  return { balance: b, raw };
}
async function orders(l) {
  const raw = await call(l, 'get', kindOf(l).orders);
  return { list: findArray(raw) || [], raw };
}
async function purchase(l, remoteId, qty) {
  const [fp, fq] = [l.field_product || kindOf(l).fields[0], l.field_qty || kindOf(l).fields[1]];
  const body = { [fp]: /^\d+$/.test(String(remoteId)) ? Number(remoteId) : String(remoteId), [fq]: Number(qty) };
  const raw = await call(l, 'post', kindOf(l).purchase, body);
  return {
    items: findItems(raw),
    orderId: (() => { const o = (raw && (raw.data || raw.order || raw)) || {}; const v = pickKey(o, ['order_id', 'orderId', 'id']); return v !== undefined ? String(v) : null; })(),
    total: findNumber(raw, ['total_cost', 'totalCost', 'total', 'total_price', 'totalPrice', 'amount', 'cost', 'charged', 'price']),
    balanceAfter: findNumber(raw, ['balance_after', 'balanceAfter', 'new_balance', 'remaining_balance', 'balance']),
    status: String((raw && (raw.status || (raw.data && raw.data.status) || (raw.order && raw.order.status))) || ''),
    body, raw,
  };
}

/** The items of one order, read again from the supplier (when the order answer had none yet). */
async function orderItems(l, orderId) {
  const K = kindOf(l);
  if (!orderId) return [];
  if (K.orderPath) { const raw = await call(l, 'get', K.orderPath(orderId)); return findItems(raw.order || raw.data || raw); }
  const raw = await call(l, 'get', K.orders);
  const o = (findArray(raw) || []).find((x) => String(pickKey(x, ['order_id', 'orderId', 'id'])) === String(orderId));
  return o ? findItems(o) : [];
}

/** Which API type answers at this site with this key? (one try each, the cheapest call) */
async function detectKind(baseUrl, key) {
  const tries = [];
  for (const kind of ['excalibur', 'reseller', 'telegram-buyer']) {
    const K = KINDS[kind];
    try {
      const r = await axios({ method: 'get', url: `${baseUrl}${K.base}${K.balance}`, headers: { ...K.headers(key), Accept: 'application/json' }, timeout: 20000, validateStatus: () => true });
      if (r.status < 300 && r.data && typeof r.data === 'object' && findNumber(r.data, ['wallet_balance', 'balance', 'balance_usd', 'balanceUsd']) !== null) return { kind, raw: r.data };
      tries.push(`${kind}: HTTP ${r.status}`);
    } catch (e) { tries.push(`${kind}: ${e.message}`); }
  }
  return { kind: null, tries };
}

module.exports = { products, balance, orders, purchase, orderItems, findItems, findArray, normProduct, findNumber, inCooldown, detectKind, CODES, SupError, PATH, KINDS, kindOf };
