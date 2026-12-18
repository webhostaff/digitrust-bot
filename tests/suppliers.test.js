'use strict';
/* 🔌 Suppliers: real database + real stock path, the supplier's HTTP API simulated. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sup-')), 'store.db');
process.env.BOT_TOKEN = '1:test';

const axios = require('axios');
const db = require('../database/db');
const store = require('../services/suppliers/store');
const client = require('../services/suppliers/client');
const engine = require('../services/suppliers/engine');
const sup = require('../services/suppliers');
const T = sup._test;

// ── simulated supplier ──
const calls = []; let api = {};
axios.defaults.adapter = async (config) => {
  const u = new URL(config.url);
  calls.push({ method: config.method, path: u.pathname, headers: config.headers, body: config.data ? JSON.parse(config.data) : null });
  const h = api[`${config.method.toUpperCase()} ${u.pathname}`];
  const r = h ? await h(config) : { status: 404, data: { message: 'no route' } };
  return { status: r.status || 200, statusText: '', headers: r.headers || {}, data: r.data, config };
};
const sent = []; const deleted = [];
const bot = {
  sendMessage: async (c, text, o) => { sent.push({ c, text, o }); return { message_id: sent.length }; },
  editMessageText: async (text, o) => { sent.push({ c: o.chat_id, text, o, edit: true }); return true; },
  deleteMessage: async (c, id) => { deleted.push(id); return true; },
  answerCallbackQuery: async () => true,
};
T.setBot(bot, [42]);
store.init();
const q = (data) => ({ id: 'x', data, from: { id: 42 }, message: { chat: { id: 42 }, message_id: 5 } });
const say = (text, id = 100) => T.onMessage({ message_id: id, text, from: { id: 42 }, chat: { id: 42 } });
const last = () => sent[sent.length - 1];

db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (7,'Gemini Pro 1 Year',2.5,1,0)").run();
const P = '/api/v2/telegram-buyer';
let balanceNow = 10;
api = {
  [`GET ${P}/balance`]: () => ({ data: { success: true, data: { balance: balanceNow, currency: 'USD' } } }),
  [`GET ${P}/products`]: () => ({ data: { success: true, data: [{ id: 55, name: 'Gemini Pro 12M', price: '1.20', stock: 40 }, { id: 56, name: 'Canva Pro', price: 0.5, stock: 0 }] } }),
  [`GET ${P}/orders`]: () => ({ data: { data: [{ order_id: 'A1', total: 2.4 }] } }),
  [`POST ${P}/purchase`]: (cfg) => {
    const b = JSON.parse(cfg.data);
    const n = b.quantity;
    balanceNow -= 1.2 * n;
    return { data: { success: true, data: { order_id: `O${calls.length}`, total: Number((1.2 * n).toFixed(2)), balance: balanceNow,
      items: Array.from({ length: n }, (_, i) => ({ content: `acc${calls.length}_${i}@mail.com:pass${i}` })) } } };
  },
};

test('add a supplier: the key message is deleted, the balance is read', async () => {
  await T.route('sup_add', q('sup_add'));
  await say('tgb_c24669aa1699966eeb3d3a5086ac592c575358b85d7a1c50', 777);
  assert.ok(deleted.includes(777), 'the key is removed from the chat');
  await T.route('sup_url_canboso', q('sup_url_canboso'));
  await say('Canboso');
  const l = store.links()[0];
  assert.equal(l.base_url, 'https://canboso.com');
  assert.equal(l.balance, 10);
  const c = calls.find((x) => x.path.endsWith('/balance'));
  assert.equal(c.headers['X-API-Key'], 'tgb_c24669aa1699966eeb3d3a5086ac592c575358b85d7a1c50');
  assert.match(last().text, /Connected\. Balance \$10\.00/);
  assert.ok(!sent.some((m) => /c24669aa1699966eeb3d3a5086ac592c575358b85d7a1c50/.test(m.text)), 'the full key is never shown');
});

test('their products are read and one is linked to my product', async () => {
  const l = store.links()[0];
  await T.route(`sup_prod_${l.id}_0`, q(`sup_prod_${l.id}_0`));
  assert.match(last().text, /🟢 <b>Gemini Pro 12M<\/b>\n\s+💵 \$1\.20 {2}· {2}📦 40/);
  await T.route(`sup_pick_${l.id}_0`, q(`sup_pick_${l.id}_0`));
  await T.route(`sup_to_${l.id}_7`, q(`sup_to_${l.id}_7`));
  const m = store.mapsOf(l.id)[0];
  assert.equal(m.product_id, 7); assert.equal(m.remote_id, '55'); assert.equal(m.remote_price, 1.2);
});

test('buy now: items go into MY stock with supplier and unit cost', async () => {
  const m = store.mapsOf(store.links()[0].id)[0];
  await T.route(`sup_buy_${m.id}`, q(`sup_buy_${m.id}`));
  await say('2');
  assert.match(last().text, /Buy <b>2<\/b>/);
  await T.route(`sup_buyok_${m.id}_2`, q(`sup_buyok_${m.id}_2`));
  assert.match(last().text, /added <b>2<\/b>/);
  const p = db.prepare('SELECT stock_quantity FROM products WHERE id=7').get();
  assert.equal(p.stock_quantity, 2);
  const rows = db.prepare('SELECT * FROM product_items WHERE product_id=7').all();
  assert.equal(rows.length, 2);
  assert.equal(rows[0].supplier, 'Canboso');
  assert.equal(Number(rows[0].unit_cost), 1.2);
  const body = calls.filter((c) => c.path.endsWith('/purchase')).pop().body;
  assert.deepEqual(body, { product_id: 55, quantity: 2 });
});

test('an answer without readable items: NOTHING added, owner told with the raw answer', async () => {
  const m = store.mapsOf(store.links()[0].id)[0];
  const before = db.prepare('SELECT stock_quantity s FROM products WHERE id=7').get().s;
  const save = api[`POST ${P}/purchase`];
  api[`POST ${P}/purchase`] = () => ({ data: { success: true, message: 'Order created', order: { id: 'Z9', status: 'processing' } } });
  sent.length = 0;
  const r = await engine.buy(m.id, 1);
  api[`POST ${P}/purchase`] = save;
  assert.equal(r.status, 'review');
  assert.equal(db.prepare('SELECT stock_quantity s FROM products WHERE id=7').get().s, before);
  assert.ok(sent.some((x) => /needs your eyes/.test(x.text) && /nothing was added/.test(x.text)));
  assert.match(store.buy(r.buyId).raw, /Order created/);
});

test('429: the link waits Retry-After and makes NO call meanwhile', async () => {
  const l = store.links()[0];
  const save = api[`GET ${P}/balance`];
  api[`GET ${P}/balance`] = () => ({ status: 429, headers: { 'retry-after': '12' }, data: { message: 'Too many requests' } });
  await assert.rejects(client.balance(store.link(l.id)), /wait 12s/);
  const n = calls.length;
  await assert.rejects(client.balance(store.link(l.id)), /paused/);
  assert.equal(calls.length, n, 'no request while paused');
  api[`GET ${P}/balance`] = save;
  store.updateLink(l.id, { cooldown_until: null });
});

test('auto restock: under the minimum → refill; capped by the daily max and by the balance', async () => {
  const l = store.links()[0];
  const m = store.mapsOf(l.id)[0];
  db.prepare('UPDATE products SET stock_quantity=1 WHERE id=7').run();
  store.updateMap(m.id, { auto: 1, min_stock: 3, refill_to: 6, max_per_day: 100 });
  store.updateLink(l.id, { balance: 100 });
  await engine.autoTick();
  assert.equal(db.prepare('SELECT stock_quantity s FROM products WHERE id=7').get().s, 6, 'refilled 1 → 6');
  await engine.autoTick();
  assert.equal(db.prepare('SELECT stock_quantity s FROM products WHERE id=7').get().s, 6, 'nothing more above the minimum');

  db.prepare('UPDATE products SET stock_quantity=0 WHERE id=7').run();
  store.updateLink(l.id, { balance: 2.5 });              // affords 2 at 1.20
  await engine.autoTick();
  assert.equal(db.prepare('SELECT stock_quantity s FROM products WHERE id=7').get().s, 2, 'bought only what the balance pays');

  db.prepare('UPDATE products SET stock_quantity=0 WHERE id=7').run();
  store.updateLink(l.id, { balance: 0.5 }); sent.length = 0;
  const n = calls.filter((c) => c.path.endsWith('/purchase')).length;
  await engine.autoTick();
  assert.equal(calls.filter((c) => c.path.endsWith('/purchase')).length, n, 'no purchase when it cannot pay');
  assert.ok(sent.some((x) => /balance too low/.test(x.text)));
});

test('field names can be changed for another supplier', async () => {
  const l = store.links()[0];
  await T.route(`sup_fields_${l.id}`, q(`sup_fields_${l.id}`));
  await say('productId qty');
  const save = api[`POST ${P}/purchase`];
  let body = null;
  api[`POST ${P}/purchase`] = (cfg) => { body = JSON.parse(cfg.data); return { data: { items: ['k1'] } }; };
  store.updateLink(l.id, { balance: 100 });
  await engine.buy(store.mapsOf(l.id)[0].id, 1);
  api[`POST ${P}/purchase`] = save;
  assert.deepEqual(body, { productId: 55, qty: 1 });
});

test('the overview shows each supplier status, balance and the 24 h activity', async () => {
  const [txt] = T.home();
  assert.match(txt, /Canboso/);
  assert.match(txt, /1 product\(s\) · 🤖 1 auto/);
});

test('🚚 dropship: shown stock = what the supplier has AND my wallet can pay', async () => {
  const dropship = require('../services/suppliers/dropship');
  const l = store.links()[0];
  db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (8,'Gemini Pro (dropship)',2.5,1,0)").run();
  const mid = store.addMap({ link_id: l.id, product_id: 8, remote_id: '55', remote_name: 'Gemini Pro 12M', remote_price: 1.2 });
  store.updateLink(l.id, { field_product: 'product_id', field_qty: 'quantity', cooldown_until: null });
  balanceNow = 6;                                         // pays 5 at 1.20
  await T.route(`sup_drop_${mid}`, q(`sup_drop_${mid}`));
  assert.equal(store.map(mid).dropship, 1);
  assert.equal(db.prepare('SELECT stock_quantity s FROM products WHERE id=8').get().s, 5, 'min(their 40, wallet 5)');
  assert.match(last().text, /Dropship ON/);
  assert.match(last().text, /\+\$1\.30<\/b> per item/, 'margin shown');
});

test('🚚 a customer pays from the wallet: the bot buys from the supplier, delivers, charges', async () => {
  const dropship = require('../services/suppliers/dropship');
  const qx = require('../database/queries');
  db.prepare("INSERT INTO users (telegram_id, username, balance) VALUES (9001,'buyer',20)").run();
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status) VALUES (9001,8,2,5,'wallet','pending')").run().lastInsertRowid;
  const before = calls.filter((c) => c.path.endsWith('/purchase')).length;
  const r = await dropship.ensureStock(8, 2, { orderId: oid });
  assert.equal(r.ok, true); assert.equal(r.bought, 2);
  assert.equal(calls.filter((c) => c.path.endsWith('/purchase')).length, before + 1, 'one purchase for 2 items');
  const res = qx.deliverOrderAndChargeWallet(oid, 8, 2, 9001, 5);
  assert.equal(res.result, 'ok');
  const o = db.prepare('SELECT status, delivered_content FROM orders WHERE id=?').get(oid);
  assert.equal(o.status, 'delivered');
  assert.match(o.delivered_content, /@mail\.com:pass/);
  assert.equal(db.prepare('SELECT balance FROM users WHERE telegram_id=9001').get().balance, 15, 'customer charged');
  const items = db.prepare("SELECT supplier, unit_cost FROM product_items WHERE order_id=?").all(oid);
  assert.equal(items.length, 2); assert.equal(items[0].supplier, 'Canboso');
});

test('🚚 supplier fails → customer NOT charged, order not delivered, owner told', async () => {
  const dropship = require('../services/suppliers/dropship');
  const qx = require('../database/queries');
  const save = api[`POST ${P}/purchase`];
  api[`POST ${P}/purchase`] = () => ({ status: 500, data: { message: 'out of stock' } });
  sent.length = 0;
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status) VALUES (9001,8,1,2.5,'wallet','pending')").run().lastInsertRowid;
  const r = await dropship.ensureStock(8, 1, { orderId: oid });
  api[`POST ${P}/purchase`] = save;
  assert.equal(r.ok, false);
  const res = qx.deliverOrderAndChargeWallet(oid, 8, 1, 9001, 2.5);
  assert.notEqual(res.result, 'ok');
  assert.equal(db.prepare('SELECT balance FROM users WHERE telegram_id=9001').get().balance, 15, 'not charged');
  assert.ok(sent.some((m) => /Dropship purchase failed/.test(m.text) && new RegExp(`#${oid}`).test(m.text)));
});

test('🚚 two customers at the same second: one purchase each, nobody gets the other\'s item', async () => {
  const dropship = require('../services/suppliers/dropship');
  store.updateLink(store.links()[0].id, { cooldown_until: null }); balanceNow = 50;
  const before = calls.filter((c) => c.path.endsWith('/purchase')).length;
  const [a, b] = await Promise.all([dropship.ensureStock(8, 1), dropship.ensureStock(8, 2)]);
  assert.ok(a.ok && b.ok);
  assert.equal(require('../database/items').getAvailableCount(8), 2, 'second buyer topped up only what was missing');
  assert.ok(calls.filter((c) => c.path.endsWith('/purchase')).length - before <= 2);
});

test('🚚 the reseller API buys before its delivery (middleware)', async () => {
  const dropship = require('../services/suppliers/dropship');
  db.prepare("DELETE FROM product_items WHERE product_id=8 AND status='available'").run();
  const mw = dropship.middleware();
  await new Promise((done) => mw({ body: { product_id: '8', quantity: '1' } }, {}, done));
  assert.ok(require('../database/items').getAvailableCount(8) >= 1);
  let called = false;
  await new Promise((done) => mw({ body: { product_id: '7', quantity: '1' } }, {}, () => { called = true; done(); }));
  assert.ok(called, 'a normal product passes straight through');
});

test('💵 my price: fixed, +$, +% (follows their price), never below their price', async () => {
  const dropship = require('../services/suppliers/dropship');
  const pricing = require('../services/suppliers/pricing');
  assert.deepEqual(pricing.parse('2,50'), { kind: 'fixed', value: 2.5 });
  assert.deepEqual(pricing.parse('+0.5'), { kind: 'add', value: 0.5 });
  assert.deepEqual(pricing.parse('+30 %'), { kind: 'pct', value: 30 });
  assert.equal(pricing.parse('abc'), null);
  const m = store.mapsOf(store.links()[0].id).find((x) => x.product_id === 8);
  const price = () => db.prepare('SELECT price FROM products WHERE id=8').get().price;
  store.updateLink(store.links()[0].id, { cooldown_until: null });

  await T.route(`sup_price_${m.id}`, q(`sup_price_${m.id}`)); await say('1.00');
  assert.match(last().text, /below their price/, 'refused: loss on every sale');
  await say('2.50');
  assert.equal(price(), 2.5);
  await T.route(`sup_price_${m.id}`, q(`sup_price_${m.id}`)); await say('+30%');
  assert.equal(price(), 1.56, '1.20 + 30 %');
  assert.match(last().text, /follows their price/);

  // the supplier raises its price → my price follows, and I am told
  const save = api[`GET ${P}/products`];
  api[`GET ${P}/products`] = () => ({ data: { data: [{ id: 55, name: 'Gemini Pro 12M', price: '1.50', stock: 40 }] } });
  sent.length = 0;
  await dropship.syncOne(m.id);
  api[`GET ${P}/products`] = save;
  assert.equal(price(), 1.95, '1.50 + 30 %');
  assert.ok(sent.some((x) => /1\.56 → <b>1\.95<\/b>/.test(x.text)));

  await T.route(`sup_price_${m.id}`, q(`sup_price_${m.id}`)); await say('off');
  assert.equal(store.map(m.id).price_rule, null);
});

test('⬇️ import: full name, full description, picture, my price, category; announced in channel + group', async () => {
  const qx = require('../database/queries');
  qx.setSetting('updates_channel_id', '-100111'); qx.setSetting('updates_group_id', '-100222');
  const photos = [];
  bot.sendPhoto = async (chat, photo, o) => { photos.push({ chat, photo, o }); return { photo: [{ file_id: 'small' }, { file_id: 'TG_FILE_ID' }] }; };
  bot.getMe = async () => ({ username: 'DigiShopBot' });
  const DESC = 'ChatGPT Plus for 1 month on YOUR account.\n✅ GPT-5 access\n✅ Image generation\nDelivered in 5 minutes.';
  api[`GET ${P}/products`] = () => ({ data: { data: [
    { id: 55, name: 'Gemini Pro 12M', price: '1.20', stock: 40 },
    { id: 57, name: 'ChatGPT Plus 1 Month — Private Account (Full Warranty)', price: 3, stock: 10, description: DESC, image_url: 'https://img.example/p.png' }] } });
  const l = store.links()[0];
  store.updateLink(l.id, { cooldown_until: null }); balanceNow = 100;
  db.prepare("INSERT INTO categories (name, emoji) VALUES ('AI tools','🤖')").run();
  await T.route(`sup_rel_${l.id}`, q(`sup_rel_${l.id}`));
  await T.route(`sup_card_${l.id}_1`, q(`sup_card_${l.id}_1`));
  assert.match(last().text, /Delivered in 5 minutes/, 'the card shows the full description');
  await T.route(`sup_imp_${l.id}_1`, q(`sup_imp_${l.id}_1`));
  await say('+50%');
  assert.match(last().text, /Which <b>category<\/b>/);
  const cat = db.prepare("SELECT id FROM categories WHERE name='AI tools'").get().id;
  photos.length = 0;
  await T.route(`sup_cat_${cat}`, q(`sup_cat_${cat}`));
  const p = db.prepare("SELECT * FROM products WHERE title LIKE 'ChatGPT Plus 1 Month%'").get();
  assert.equal(p.title, 'ChatGPT Plus 1 Month — Private Account (Full Warranty)', 'full name');
  assert.equal(p.description, DESC, 'full description');
  assert.equal(p.price, 4.5, '3 + 50 %');
  assert.equal(p.category_id, cat);
  assert.equal(p.image_file_id, 'TG_FILE_ID', 'the picture kept as a Telegram photo');
  assert.equal(p.stock_quantity, 10, 'their stock (my wallet pays more)');
  const m = store.mapsOf(l.id).find((x) => x.product_id === p.id);
  assert.equal(m.dropship, 1);
  const chats = photos.filter((x) => x.photo === 'TG_FILE_ID').map((x) => x.chat);
  assert.deepEqual(chats.sort(), ['-100111', '-100222'], 'announced in the channel and the group');
  assert.match(last().text, /Imported/); assert.match(last().text, /Announced in your channel and group/);
});

test('📣 back in stock is announced once (no spam), and a price drop is announced', async () => {
  const dropship = require('../services/suppliers/dropship');
  const announce = require('../services/suppliers/announce');
  const l = store.links()[0];
  const p = db.prepare("SELECT id FROM products WHERE title LIKE 'ChatGPT Plus 1 Month%'").get();
  const m = store.mapsOf(l.id).find((x) => x.product_id === p.id);
  const photos = [];
  bot.sendPhoto = async (chat, photo, o) => { photos.push({ chat, o }); return { photo: [{ file_id: 'x' }] }; };
  announce._last.clear();
  db.prepare('UPDATE products SET stock_quantity=0 WHERE id=?').run(p.id);
  const settle = () => new Promise((r) => setTimeout(r, 80));     // announcements go out in the background
  await dropship.syncOne(m.id); await settle();
  assert.equal(photos.length, 2, 'back in stock → channel + group');
  db.prepare('UPDATE products SET stock_quantity=0 WHERE id=?').run(p.id);
  await dropship.syncOne(m.id); await settle();
  assert.equal(photos.length, 2, 'not again within 6 h');
  // the supplier lowers its price 3 → 2: my price follows 4.50 → 3.00 and a price drop is announced
  api[`GET ${P}/products`] = () => ({ data: { data: [{ id: 57, name: 'ChatGPT Plus 1 Month — Private Account (Full Warranty)', price: 2, stock: 10 }] } });
  await dropship.syncOne(m.id); await settle();
  assert.equal(db.prepare('SELECT price FROM products WHERE id=?').get(p.id).price, 3);
  assert.equal(photos.length, 4, 'price drop announced in channel + group');
});

test('canboso real answers: nested price {amount} and stock {availability.available} are read (0 stays 0)', () => {
  const raw = { success: true, lang: 'en', walletCurrency: 'USD', products: [
    { productId: '6af6ad3c97bebbcda89207b3', name: 'CDK Slot Antigravity 20x Random Credits 1 Month (no warranty)', description: 'CDK Slot…\nCDK redeem period: 7 Days', emoji: 'antigravity',
      productType: 'account', price: { amount: 12.19, currency: 'USD', text: '$12.19' }, availability: { available: 0, sold: 249 }, promotions: [] },
    { productId: '6a4e06eb3450ba4fbb9e3297', name: 'Admin Family Flow Veo3', description: 'x', productType: 'account',
      price: { amount: 8.5, currency: 'USD', text: '$8.50' }, availability: { available: 7, sold: 3 }, promotions: [] }] };
  const list = client.findArray(raw).map(client.normProduct);
  assert.deepEqual(list.map((p) => [p.id, p.price, p.stock, p.currency]), [
    ['6af6ad3c97bebbcda89207b3', 12.19, 0, 'USD'], ['6a4e06eb3450ba4fbb9e3297', 8.5, 7, 'USD']]);
  assert.match(list[0].description, /redeem period/);
  const bal = { success: true, lang: 'en', botSource: 'binance', walletCurrency: 'USD', balance: 0, balanceUsd: 0, balanceText: '$0.00', usdtBalance: 0 };
  assert.equal(client.findNumber(bal, ['balance', 'wallet_balance', 'amount']), 0);
});


test('🔍 their products: search by words, in-stock filter, available first; buttons still open the right product', async () => {
  const l = store.links()[0];
  api[`GET ${P}/products`] = () => ({ data: { products: [
    { productId: 'a1', name: 'Canva Pro 1 Year', price: { amount: 2 }, availability: { available: 0 } },
    { productId: 'b2', name: 'ChatGPT Plus ApplePay 1 Month', price: { amount: 4.29 }, availability: { available: 94 } },
    { productId: 'c3', name: 'ChatGPT Plus Apple Pay 1 Month (24-hour warranty)', price: { amount: 6.55 }, availability: { available: 3 } },
    { productId: 'd4', name: 'Gemini Ultra', price: { amount: 9 }, availability: { available: 0 } }] } });
  store.updateLink(l.id, { cooldown_until: null });
  await T.route(`sup_rel_${l.id}`, q(`sup_rel_${l.id}`));
  let t = last().text;
  assert.ok(t.indexOf('ChatGPT Plus Apple Pay') < t.indexOf('Canva Pro'), 'available products first');
  await T.route(`sup_find_${l.id}`, q(`sup_find_${l.id}`)); await say('chatgpt plus');
  t = last().text;
  assert.match(t, /“chatgpt plus” → <b>2<\/b> found/);
  assert.ok(!/Canva|Gemini/.test(t));
  const btn = last().o.reply_markup.inline_keyboard.flat().find((b) => /4\.29/.test(b.text));
  await T.route(btn.callback_data, q(btn.callback_data));
  assert.match(last().text, /ChatGPT Plus ApplePay 1 Month<\/b>/, 'the button opens that exact product');
  assert.match(last().text, /\$4\.29/);
  await T.route(`sup_clr_${l.id}`, q(`sup_clr_${l.id}`));
  await T.route(`sup_only_${l.id}`, q(`sup_only_${l.id}`));
  t = last().text;
  assert.ok(!/Canva Pro|Gemini Ultra/.test(t), 'out-of-stock hidden');
  assert.match(t, /Showing only products in stock/);
  await T.route(`sup_only_${l.id}`, q(`sup_only_${l.id}`));
});

test('🙈 the supplier is never shown to customers: delivered items, imported name/description, own hidden words, no picture', async () => {
  const dropship = require('../services/suppliers/dropship');
  const qx = require('../database/queries');
  const l = store.links()[0];
  store.updateLink(l.id, { cooldown_until: null, hide_words: null }); balanceNow = 100;
  // 1) a purchased account that mentions the supplier
  const save = api[`POST ${P}/purchase`];
  api[`POST ${P}/purchase`] = () => ({ data: { success: true, data: { total: 1.2, items: [
    { content: 'acc9@gmail.com:Pw9!\nSupport: @CanbosoBot\nThank you for buying at Canboso!\nhttps://canboso.com/orders/77' }] } } });
  db.prepare("DELETE FROM product_items WHERE product_id=8 AND status='available'").run();
  db.prepare("INSERT OR IGNORE INTO users (telegram_id, username, balance) VALUES (9002,'b2',20)").run();
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status) VALUES (9002,8,1,2.5,'wallet','pending')").run().lastInsertRowid;
  const r = await dropship.ensureStock(8, 1, { orderId: oid });
  api[`POST ${P}/purchase`] = save;
  assert.equal(r.ok, true);
  assert.equal(qx.deliverOrderAndChargeWallet(oid, 8, 1, 9002, 2.5).result, 'ok');
  const delivered = db.prepare('SELECT delivered_content c FROM orders WHERE id=?').get(oid).c;
  assert.match(delivered, /acc9@gmail\.com:Pw9!/, 'the account itself intact');
  assert.ok(!/canboso/i.test(delivered), `no supplier mention in: ${delivered}`);

  // 2) import: name and description cleaned, own word hidden too, picture skipped
  await T.route(`sup_hide_${l.id}`, q(`sup_hide_${l.id}`)); await say('@CanbosoBot, thuanai');
  assert.match(last().text, /thuanai/);
  api[`GET ${P}/products`] = () => ({ data: { products: [{ productId: 'z9', name: 'Canboso Gemini Ultra 1M',
    description: 'Gemini Ultra family slot.\nUse at: ultra.thuanai.pro\nContact @CanbosoBot for help\nWarranty 28 days.', image: 'https://img.example/x.png',
    price: { amount: 5 }, availability: { available: 4 } }] } });
  const photos = []; bot.sendPhoto = async (c, ph) => { photos.push(ph); return { photo: [{ file_id: 'F' }] }; };
  await T.route(`sup_rel_${l.id}`, q(`sup_rel_${l.id}`));
  await T.route(`sup_impn_${l.id}_0`, q(`sup_impn_${l.id}_0`));
  await say('+20%');
  photos.length = 0;
  await T.route('sup_cat_0', q('sup_cat_0'));
  const p = db.prepare("SELECT * FROM products WHERE title LIKE '%Gemini Ultra 1M%'").get();
  assert.equal(p.title, 'Gemini Ultra 1M');
  assert.equal(p.description, 'Gemini Ultra family slot.\nWarranty 28 days.');
  assert.equal(p.image_file_id, null, 'imported without their picture');
  assert.ok(!photos.includes('https://img.example/x.png'));
  assert.match(last().text, /mention\(s\) of the supplier removed/);
});

test('🤖 automatic: any @handle / t.me link removed with no list typed; websites asked once with hide/keep', async () => {
  const hider = require('../services/suppliers/mask');
  const l = store.links()[0];
  store.updateLink(l.id, { hide_words: null, keep_words: null, asked_domains: null, auto_hide: 1, cooldown_until: null });
  const item = 'acc@gmail.com:pw\nQuestions? @ShopHelpDesk or https://t.me/ShopHelpDesk\nUse at: ultra.thuanai.pro';
  let c = hider.cleanFor(l.id, item);
  assert.equal(c.text, 'acc@gmail.com:pw\nUse at: ultra.thuanai.pro', 'handle and t.me gone, e-mail and activation site kept');
  store.updateLink(l.id, { auto_hide: 0 });
  assert.match(hider.cleanFor(l.id, item).text, /@ShopHelpDesk/, 'switch OFF keeps them');
  store.updateLink(l.id, { auto_hide: 1 });

  api[`GET ${P}/products`] = () => ({ data: { products: [
    { productId: 'w1', name: 'Gemini Ultra', description: 'Use at: ultra.thuanai.pro\nHelp: https://shopx.vn/help\nPay at payments.google.com', price: { amount: 5 }, availability: { available: 2 } },
    { productId: 'w2', name: 'Veo3', description: 'Guide: https://shopx.vn/guide · mail me at bob@shopx.vn', price: { amount: 6 }, availability: { available: 2 } }] } });
  sent.length = 0;
  await T.route(`sup_rel_${l.id}`, q(`sup_rel_${l.id}`));
  const ask = sent.find((m) => /websites found in their products/.test(m.text));
  assert.ok(ask, 'asked');
  assert.match(ask.text, /shopx\.vn<\/code> — in 2 product/);
  assert.match(ask.text, /ultra\.thuanai\.pro/);
  assert.ok(!/google\.com/.test(ask.text), 'known brands never asked');
  const btns = ask.o.reply_markup.inline_keyboard;
  const hideShop = btns.find((r) => /shopx/.test(r[0].text))[0].callback_data;
  const keepThuan = btns.find((r) => /thuanai/.test(r[0].text))[1].callback_data;
  const qq = (data) => ({ ...q(data), message: { chat: { id: 42 }, message_id: 5, reply_markup: { inline_keyboard: btns } } });
  bot.editMessageReplyMarkup = async () => true;
  await T.route(hideShop, qq(hideShop)); await T.route(keepThuan, qq(keepThuan));
  const fresh = store.link(l.id);
  assert.ok(JSON.parse(fresh.hide_words).includes('shopx.vn'));
  assert.ok(JSON.parse(fresh.keep_words).includes('ultra.thuanai.pro'));
  c = hider.cleanFor(l.id, 'Help: https://shopx.vn/help\nUse at: ultra.thuanai.pro');
  assert.equal(c.text, 'Use at: ultra.thuanai.pro', 'hidden site removed, kept site stays');
  sent.length = 0;
  await T.route(`sup_rel_${l.id}`, q(`sup_rel_${l.id}`));
  assert.ok(!sent.some((m) => /websites found/.test(m.text)), 'not asked again');
});

test('⚔️ Excalibur API (arrsnetworkzone.in): add, detect, products, buffer, order → stock, pace, errors', async () => {
  const dropship = require('../services/suppliers/dropship');
  const qx = require('../database/queries');
  const E = '/api/v1';
  let lastOrderBody = null; let balanceE = 150.5;
  api[`GET ${E}/me`] = (cfg) => (cfg.headers['X-API-Key'] === 'AK_TESTKEY_0000000001' ? { data: { chat_id: 123456789, first_name: 'John Doe', wallet_balance: balanceE } } : { status: 401, data: { error: 'Invalid API key' } });
  api[`GET ${E}/products`] = () => ({ data: { services: [{ service_id: 'S_01', name: 'Gemini Pro 1 Month', price: 10.0, stock: 142 }, { service_id: 'S_02', name: 'Canva Pro', price: 2, stock: 0 }] } });
  api[`POST ${E}/order`] = (cfg) => {
    lastOrderBody = JSON.parse(cfg.data);
    if (balanceE < 10 * lastOrderBody.quantity) return { status: 400, data: { error: 'Insufficient balance' } };
    balanceE -= 10 * lastOrderBody.quantity;
    return { data: { success: true, order_id: 'API_ABC123XYZ', service_id: lastOrderBody.service_id, quantity: lastOrderBody.quantity, total_cost: 10 * lastOrderBody.quantity, new_balance: balanceE,
      products: Array.from({ length: lastOrderBody.quantity }, (_, i) => `CODE_${12345 + i}`) } };
  };
  api[`GET ${E}/orders`] = () => ({ data: { success: true, orders: [{ order_id: 'TRXN12345', service: 'Gemini Pro', quantity: 1, amount: 10, status: 'success' }] } });

  // add it with the "Another site" path: detected automatically from /docs
  await T.route('sup_add', q('sup_add')); await say('AK_TESTKEY_0000000001', 901);
  await T.route('sup_url_other', q('sup_url_other')); await say('https://arrsnetworkzone.in/docs');
  assert.match(last().text, /Found: <b>Excalibur Shop Bot API \(v1\)<\/b>/);
  await say('Excalibur');
  const l = store.links().find((x) => x.name === 'Excalibur');
  assert.equal(l.kind, 'excalibur'); assert.equal(l.field_product, 'service_id');
  assert.equal(store.link(l.id).balance, 150.5, 'wallet_balance read');
  const me = calls.filter((c) => c.path === `${E}/me`).pop();
  assert.ok(!('Authorization' in me.headers), 'only X-API-Key, as documented');

  // products + buffer
  let list = (await client.products(store.link(l.id))).list;
  assert.deepEqual(list.map((p) => [p.id, p.name, p.price, p.stock]), [['S_01', 'Gemini Pro 1 Month', 10, 142], ['S_02', 'Canva Pro', 2, 0]]);
  await T.route(`sup_res_${l.id}`, q(`sup_res_${l.id}`)); await say('100');
  list = (await client.products(store.link(l.id))).list;
  assert.equal(list[0].stock, 42, 'their API buffer of 100 removed');

  // a dropship sale: their order endpoint, their field names, codes delivered, cost recorded
  db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (30,'Gemini Pro 1M',12,1,0)").run();
  const mid = store.addMap({ link_id: l.id, product_id: 30, remote_id: 'S_01', remote_name: 'Gemini Pro 1 Month', remote_price: 10 });
  store.updateMap(mid, { dropship: 1 });
  db.prepare("INSERT OR IGNORE INTO users (telegram_id, username, balance) VALUES (9300,'ex',50)").run();
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status) VALUES (9300,30,1,12,'wallet','pending')").run().lastInsertRowid;
  const t0 = Date.now();
  const r = await dropship.ensureStock(30, 1, { orderId: oid });
  assert.equal(r.ok, true);
  assert.deepEqual(lastOrderBody, { service_id: 'S_01', quantity: 1 });
  assert.equal(qx.deliverOrderAndChargeWallet(oid, 30, 1, 9300, 12).result, 'ok');
  assert.match(db.prepare('SELECT delivered_content c FROM orders WHERE id=?').get(oid).c, /CODE_12345/);
  assert.equal(Number(db.prepare('SELECT unit_cost FROM product_items WHERE order_id=?').get(oid).unit_cost), 10);
  assert.equal(store.link(l.id).balance, 140.5, 'new_balance read');

  // pace: never faster than their 3 requests/second
  const stamps = [];
  for (let i = 0; i < 3; i++) { await client.balance(store.link(l.id)); stamps.push(Date.now()); }
  assert.ok(stamps[2] - stamps[0] >= 750, `spaced (${stamps[2] - stamps[0]} ms)`);

  // their error format
  balanceE = 1;
  const bad = await engine.buy(mid, 1);
  assert.equal(bad.status, 'failed'); assert.match(bad.error, /Insufficient balance/);
  void t0;
});

test('💎 premiumasset Reseller API: Bearer key, price_usd, inactive product, late keys fetched, error codes', async () => {
  process.env.SUP_RECHECK_MS = '30';
  const R = '/api/public/reseller';
  let created = false, lastBody = null;
  const authOk = (cfg) => cfg.headers.Authorization === 'Bearer RK_live_test_123456';
  api[`GET ${R}/me`] = (cfg) => (authOk(cfg) ? { data: { balance: 25.5, currency: 'USD' } } : { status: 401, data: { error: 'invalid_api_key' } });
  api[`GET ${R}/products`] = () => ({ data: { products: [
    { product_id: 'p1', name: 'ChatGPT Plus 1M', price_usd: 4.5, stock: 7, status: 'active' },
    { product_id: 'p2', name: 'Old thing', price_usd: 1, stock: 5, status: 'inactive' }] } });
  api[`POST ${R}/orders`] = (cfg) => { lastBody = JSON.parse(cfg.data); created = true; return { data: { order_id: 'O1', status: 'processing', keys: [], balance_after: 21 } }; };
  api[`GET ${R}/orders`] = () => ({ data: { orders: [{ order_id: 'O1', status: 'completed', keys: created ? ['KEY-AAA-111'] : [] }] } });

  await T.route('sup_add', q('sup_add')); await say('RK_live_test_123456', 951);
  await T.route('sup_url_prem', q('sup_url_prem')); await say('PremiumAsset');
  const l = store.links().find((x) => x.name === 'PremiumAsset');
  assert.equal(l.kind, 'reseller'); assert.equal(store.link(l.id).balance, 25.5);
  const me = calls.filter((c) => c.path === `${R}/me`).pop();
  assert.equal(me.headers.Authorization, 'Bearer RK_live_test_123456'); assert.ok(!('X-API-Key' in me.headers));
  const list = (await client.products(store.link(l.id))).list;
  assert.deepEqual(list.map((p) => [p.id, p.price, p.stock]), [['p1', 4.5, 7], ['p2', 1, 0]], 'price_usd read; an inactive product is not sellable');

  db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (40,'ChatGPT Plus',6,1,0)").run();
  const mid = store.addMap({ link_id: l.id, product_id: 40, remote_id: 'p1', remote_name: 'ChatGPT Plus 1M', remote_price: 4.5 });
  const r = await engine.buy(mid, 1);
  assert.equal(r.status, 'ok', 'keys fetched from the order history when the order answer had none');
  assert.deepEqual(lastBody, { product_id: 'p1', quantity: 1 });
  assert.equal(db.prepare("SELECT raw_content FROM product_items WHERE product_id=40").get().raw_content, 'KEY-AAA-111');
  assert.equal(store.link(l.id).balance, 21, 'balance_after read');

  api[`POST ${R}/orders`] = () => ({ status: 400, data: { error: 'insufficient_balance' } });
  const bad = await engine.buy(mid, 1);
  assert.equal(bad.status, 'failed'); assert.match(bad.error, /not enough balance in your supplier wallet/);
  api[`GET ${R}/me`] = () => ({ status: 403, data: { error: 'revoked_api_key' } });
  await assert.rejects(client.balance(store.link(l.id)), /revoked/);
  assert.ok(client.inCooldown(store.link(l.id)) > 0, 'a revoked key pauses the supplier (no hammering)');
  store.updateLink(l.id, { cooldown_until: null });
});
