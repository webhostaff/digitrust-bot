'use strict';
/* 🖥 Dashboard: real HTTP server, seeded shop data. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dash-')), 'store.db');
process.env.BOT_TOKEN = '1:test';
process.env.PUBLIC_BASE_URL = 'https://shop.example.app';
const express = require('express');
const db = require('../database/db');
const dash = require('../services/dashboard');
const auth = require('../services/dashboard/auth');

const sent = [];
const H = { message: [], callback_query: [] }; const deleted = [];
const bot = { onText() {}, on(ev, fn) { (H[ev] = H[ev] || []).push(fn); }, sendMessage: async (c, t, o) => { sent.push({ c, t, o }); return {}; },
  answerCallbackQuery: async () => {}, deleteMessage: async (c, id) => { deleted.push(id); }, editMessageReplyMarkup: async () => {} };
const tap = (data) => H.callback_query.forEach((fn) => fn({ id: 'q', data, from: { id: 42 }, message: { chat: { id: 42 }, message_id: 9 } }));
const type = (text, id) => H.message.forEach((fn) => fn({ message_id: id, text, from: { id: 42 }, chat: { id: 42 } }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const app = express(); app.set('trust proxy', true);
dash.init(bot, { app, adminIds: [42], logger: { info() {}, warn() {} }, storeName: 'DIGITRUST' });
let base, srv;

const ago = (d, h = 12) => new Date(Date.now() - d * 86400000 - h * 3600000).toISOString().slice(0, 19).replace('T', ' ');
test.before(async () => {
  db.prepare("INSERT INTO users (telegram_id, username, balance, created_at) VALUES (1,'alice',5,?),(2,'bob',0,?),(3,'carol',12.5,?)").run(ago(40), ago(3), ago(1));
  db.prepare("INSERT INTO products (id,title,price,cost_price,is_active,stock_quantity,low_stock_threshold) VALUES (1,'Gemini Pro',4,1,1,2,3),(2,'Canva Pro',2,0.5,1,50,3)").run();
  const o = db.prepare('INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status,delivered_content,created_at) VALUES (?,?,?,?,?,?,?,?)');
  const id1 = o.run(1, 1, 1, 4, 'wallet', 'delivered', 'secret@mail.com:SuperPass123', ago(1)).lastInsertRowid;
  o.run(2, 2, 2, 4, 'binance', 'delivered', 'c1\nc2', ago(2));
  o.run(1, 1, 1, 4, 'wallet', 'cancelled', null, ago(2));
  o.run(3, 2, 1, 2, 'bep20', 'paid', null, ago(10));
  o.run(2, 1, 1, 4, 'wallet', 'delivered', 'x', ago(45));          // outside 30 days
  db.prepare("INSERT INTO product_items (product_id, raw_content, status, order_id, unit_cost, supplier) VALUES (1,'secret@mail.com:SuperPass123','sold',?,1.5,'Canboso')").run(id1);
  db.prepare("INSERT INTO transactions (user_id,type,amount,description,created_at) VALUES (1,'deposit',20,'USDT BEP20',?)").run(ago(1));
  srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  base = `http://127.0.0.1:${srv.address().port}`;
});
test.after(() => srv && srv.close());

const get = (p, cookie, h = {}) => fetch(base + p, { redirect: 'manual', headers: { ...(cookie ? { cookie } : {}), ...h } });
let cookie = '';

test('signed out: the sign-in page, and the API refuses', async () => {
  const r = await get('/admin');
  assert.match(await r.text(), /Enter your password/);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal((await get('/admin/api/overview')).status, 401);
});

test('the bot sends a one-time link; it signs in once with a safe cookie', async () => {
  await dash._test.sendLink(42, 42);
  const url = new URL(sent.pop().o.reply_markup.inline_keyboard[0][0].url);
  assert.equal(url.origin, 'https://shop.example.app');
  const r = await get(`/admin/login?c=${url.searchParams.get('c')}`);
  assert.equal(r.status, 302);
  const sc = r.headers.get('set-cookie');
  assert.match(sc, /HttpOnly/); assert.match(sc, /Secure/); assert.match(sc, /SameSite=Strict/); assert.match(sc, /Path=\/admin/);
  cookie = sc.split(';')[0];
  assert.ok(sent.some((m) => /New dashboard sign-in/.test(m.t)), 'owner told about the sign-in');
  assert.equal((await get(`/admin/login?c=${url.searchParams.get('c')}`)).status, 400, 'the link works only once');
  assert.equal((await get('/admin/login?c=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')).status, 400);
  assert.match(await (await get('/admin', cookie)).text(), /Sales over time|const PAGES/);
  const tok = decodeURIComponent(cookie.split('=')[1]);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM dash_sessions').all()).includes(tok), 'only a hash is stored');
});

test('home numbers: revenue, orders, profit from real item costs, alerts', async () => {
  const d = await (await get('/admin/api/overview?r=30d', cookie)).json();
  assert.equal(d.kpis.revenue, 10, '4 + 4 + 2 (paid/delivered, 30 days)');
  assert.equal(d.kpis.orders, 3);
  assert.equal(d.kpis.cost, 1.5 + 1 + 0.5, 'item cost when known, else cost_price × qty');
  assert.equal(d.kpis.profit, 7);
  assert.equal(d.kpis.deposits, 20);
  assert.equal(d.series.length, 30);
  assert.ok(d.alerts.some((a) => /low or out of stock/.test(a.text)));
  assert.equal(d.top[0].title, 'Canva Pro', '$6 in 30 days vs $4');
});

test('home period filters: yesterday + custom range (with previous-period comparison)', async () => {
  const y = await (await get('/admin/api/overview?r=yesterday', cookie)).json();
  assert.equal(y.range, 'yesterday');
  assert.equal(y.series.length, 1, 'yesterday is a single day');
  assert.ok(y.kpis && y.prev, 'current day + the day-before comparison');
  const c = await (await get('/admin/api/overview?r=custom:2026-12-01:2026-12-03', cookie)).json();
  assert.equal(c.range, 'custom:2026-12-01:2026-12-03', 'custom window echoed back');
  assert.equal(c.series.length, 3, 'inclusive 3-day window');
  assert.equal(typeof c.kpis.revenue, 'number');
  assert.ok(c.prev, 'compared with the equal-length window before');
});

test('delivered accounts are never sent to the browser', async () => {
  const list = await (await get('/admin/api/orders?q=', cookie)).text();
  const one = await (await get('/admin/api/order/1', cookie)).text();
  const cust = await (await get('/admin/api/customer/1', cookie)).text();
  for (const t of [list, one, cust]) assert.ok(!/SuperPass123|secret@mail\.com/.test(t), 'no delivered content');
  const o = JSON.parse(one);
  assert.equal(o.delivered, 1); assert.equal(o.cost.c, 1.5); assert.equal(o.cost.s, 'Canboso');
});

test('search and filters', async () => {
  const d = await (await get('/admin/api/orders?q=bob', cookie)).json();
  assert.equal(d.total, 2);
  const c = await (await get('/admin/api/customers?q=carol', cookie)).json();
  assert.equal(c.rows[0].balance, 12.5);
  const low = await (await get('/admin/api/products?filter=low', cookie)).json();
  assert.deepEqual(low.map((p) => p.title), ['Gemini Pro']);
});

test('log out everywhere closes every session', async () => {
  const r = await fetch(base + '/admin/logout-all', { method: 'POST', headers: { cookie } });
  assert.equal(r.status, 200);
  assert.equal((await get('/admin/api/overview', cookie)).status, 401);
});

const post = (p, body, cookie, ip = '10.0.0.1') => fetch(base + p, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });

test('passwords are set from Telegram; the messages are deleted; they must differ', async () => {
  tap('dash_pw'); await wait(20); type('MyDash#2026', 501); await wait(20);
  tap('dash_gpw'); await wait(20); type('MyDash#2026', 502); await wait(20);
  assert.ok(sent.some((m) => /Not saved: it must be different/.test(m.t)), 'same as the dashboard one → refused');
  tap('dash_gpw'); await wait(20); type('snake123', 503); await wait(20);
  assert.deepEqual(deleted.slice(-3), [501, 502, 503], 'every password message deleted');
  const rows = JSON.stringify(db.prepare('SELECT * FROM dash_secrets').all());
  assert.ok(!/MyDash|snake123/.test(rows), 'only hashes stored');
});

test('the lock screen: dashboard password → dashboard; game password AND any wrong code → Snake only', async () => {
  const lock = await (await get('/admin')).text();
  assert.doesNotMatch(lock, /type="password"|<form/, 'nothing a browser could offer to save');
  assert.match(lock, /autocomplete="off"/); assert.match(lock, /<canvas id="cv"/); assert.match(lock, /manifest\.webmanifest/);
  const g = await post('/admin/password', { p: 'snake123' });
  assert.deepEqual(await g.json(), { go: 'game' });
  assert.equal(g.headers.get('set-cookie'), null, 'the game password gives NO session');
  const d = await post('/admin/password', { p: 'MyDash#2026' });
  assert.deepEqual(await d.json(), { go: 'dash' });
  const c = d.headers.get('set-cookie').split(';')[0];
  assert.equal((await get('/admin/api/overview', c)).status, 200);
  assert.ok(sent.some((m) => /unlocked with the password/.test(m.t)), 'owner told');
  const w = await post('/admin/password', { p: 'nope' }, null, '10.0.0.2');
  assert.deepEqual(await w.json(), { go: 'game' }, 'a wrong code looks exactly like the game code');
  assert.equal(w.headers.get('set-cookie'), null);
});

test('8 wrong passwords from one address → even the right one only opens Snake there', async () => {
  for (let i = 0; i < 8; i++) await post('/admin/password', { p: `bad${i}` }, null, '10.9.9.9');
  const r = await post('/admin/password', { p: 'MyDash#2026' }, null, '10.9.9.9');
  assert.deepEqual(await r.json(), { go: 'game' }, 'silently refused');
  assert.equal(r.headers.get('set-cookie'), null);
  assert.deepEqual(await (await post('/admin/password', { p: 'MyDash#2026' }, null, '10.1.1.1')).json(), { go: 'dash' }, 'other addresses are not blocked');
});

test('V167.84 app lock: opening locks, the code unlocks, any other code → Snake, idle / background lock again', async () => {
  const d = await post('/admin/password', { p: 'MyDash#2026' }, null, '10.2.2.2');
  const c = d.headers.get('set-cookie').split(';')[0];
  assert.equal((await get('/admin/api/overview', c)).status, 200, 'just signed in: open');
  await wait(10);
  const auth = require('../services/dashboard/auth');
  db.prepare('UPDATE dash_sessions SET unlocked_at = ?').run(Date.now() - 60000);
  await post('/admin/seen', {}, c);                                   // switched to another app a moment
  await get('/admin', c);                                             // …and opened again: NOT locked (V167.92)
  assert.equal((await get('/admin/api/overview', c)).status, 200, 'a quick app switch does not lock');
  db.prepare('UPDATE dash_sessions SET seen_at = ?').run(Date.now() - 11 * 60000);   // away 11 min (phone asleep)
  const html = await (await get('/admin', c)).text();
  assert.match(html, /id="lockS" class="on"/);
  assert.equal((await get('/admin/api/overview', c)).status, 423, 'opening the app locks it');
  const g = await post('/admin/unlock', { p: '1234' }, c);
  assert.deepEqual(await g.json(), { go: 'game' });
  assert.equal((await get('/admin/api/overview', c)).status, 423, 'still locked');
  const u = await post('/admin/unlock', { p: 'MyDash#2026' }, c);
  assert.deepEqual(await u.json(), { go: 'dash' });
  assert.equal((await get('/admin/api/overview', c)).status, 200);
  assert.equal(auth.idleMin(), 0, 'default: no idle lock (only screen off)');
  assert.equal((await get('/admin/api/overview', c, { 'X-Idle': '99999' })).status, 200, 'idle alone does not lock by default');
  auth.setIdleMin(5);
  assert.equal((await get('/admin/api/overview', c, { 'X-Idle': String(5 * 60 + 5) })).status, 423, 'idle lock when he turned it on');
  auth.setIdleMin(0);
  await post('/admin/unlock', { p: 'MyDash#2026' }, c);
  await post('/admin/lock', {}, c);
  assert.equal((await get('/admin/api/overview', c)).status, 423, 'went to the background → locked');
  for (let i = 0; i < 5; i++) await post('/admin/unlock', { p: 'x' + i }, c);
  assert.equal((await get('/admin/api/overview', c)).status, 401, '5 wrong codes → that browser is signed out');
  assert.ok(sent.some((m) => /5 wrong codes/.test(m.t)), 'owner told');
  assert.match(await (await get('/admin/play')).text(), /play\(\);/);
});

test('installable app: manifest, service worker, icons; the Snake look changes name and icon', async () => {
  let m = await (await get('/admin/manifest.webmanifest')).json();
  assert.equal(m.display, 'standalone'); assert.equal(m.start_url, '/admin'); assert.equal(m.name, 'Dodo');
  tap('dash_look'); await wait(30);
  m = await (await get('/admin/manifest.webmanifest')).json();
  assert.equal(m.name, 'Snake'); assert.match(m.icons[0].src, /snake-192\.png/);
  assert.match(await (await get('/admin')).text(), /🐍 Snake/);
  const sw = await get('/admin/sw.js');
  assert.equal(sw.headers.get('service-worker-allowed'), '/admin/');
  const ic = await get('/admin/icon/snake-512.png');
  assert.equal(ic.headers.get('content-type'), 'image/png');
  assert.equal((await get('/admin/icon/../../package.json')).status, 404);
});

test('V168.08: a not-counted buyer (owner self-purchase) drops out of sales & profit', async () => {
  // An earlier test signs everyone out, so get a fresh session for this one.
  await dash._test.sendLink(42, 42);
  const c = new URL(sent.pop().o.reply_markup.inline_keyboard[0][0].url).searchParams.get('c');
  const ck = (await get(`/admin/login?c=${c}`)).headers.get('set-cookie').split(';')[0];
  const prod = async () => (await (await get('/admin/api/products', ck)).json()).find((p) => p.id === 2);
  const post = (on) => fetch(base + '/admin/api/customer/2/notcounted', { method: 'POST', headers: { cookie: ck, 'content-type': 'application/json' }, body: JSON.stringify({ on }) });
  const before = await prod();
  assert.equal((await post(true)).status, 200);
  const cust = await (await get('/admin/api/customer/2', ck)).json();
  assert.equal(cust.not_counted, 1, 'flag surfaced on the customer');
  const after = await prod();
  assert.equal(before.sold30 - after.sold30, 1, "bob's one 30-day order leaves the product's sold30");
  assert.equal(+(before.rev30 - after.rev30).toFixed(2), 4, 'and his $4 leaves rev30');
  await post(false);
  assert.equal((await prod()).sold30, before.sold30, 'counting him again restores it');
});

test('V168.20: /admin/api/agent/map returns the live-agent map data', async () => {
  await dash._test.sendLink(42, 42);
  const code = new URL(sent.pop().o.reply_markup.inline_keyboard[0][0].url).searchParams.get('c');
  const ck = (await get(`/admin/login?c=${code}`)).headers.get('set-cookie').split(';')[0];
  const r = await get('/admin/api/agent/map', ck);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.ok(Array.isArray(j.places) && Array.isArray(j.watch) && Array.isArray(j.ideas));
  assert.ok(j.stats && typeof j.stats.chats === 'number');
  assert.ok(j.agent && typeof j.agent.linked === 'boolean');
});

test('speed: customers, products and home stay fast on a big shop (no full scan per row)', () => {
  const data = require('../services/dashboard/data');
  const tx = db.transaction(() => {
    const iu = db.prepare("INSERT INTO users (telegram_id, username, created_at) VALUES (?,?,datetime('now'))");
    for (let i = 0; i < 6000; i++) iu.run(500000 + i, 'p' + i);
    const io = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status,created_at) VALUES (?,?,1,2,'wallet','delivered',datetime('now', ?))");
    for (let i = 0; i < 15000; i++) io.run(500000 + (i * 7919) % 6000, 1 + (i % 2), `-${i % 60} days`);
  });
  tx();
  const time = (fn) => { const s = Date.now(); fn(); return Date.now() - s; };
  assert.ok(time(() => data.customers({})) < 1500, 'customers under 1.5 s');
  assert.ok(time(() => data.products({})) < 1500, 'products under 1.5 s');
  assert.ok(time(() => data.overview('90d')) < 1500, 'home under 1.5 s');
  const idx = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_orders_user'").get();
  assert.ok(idx, 'orders indexed by customer');
});
