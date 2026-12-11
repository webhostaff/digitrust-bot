'use strict';
/* 📱 V167.81 dashboard app actions: wallets, orders, products, inbox. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dact-')), 'store.db');
const db = require('../database/db');
const A = require('../services/dashboard/actions');
const sent = [];
A.setup({ bot: { sendMessage: async (id, t) => { sent.push({ id, t }); return { message_id: 1 }; }, getMe: async () => ({ username: 'shop' }) }, adminIds: [42], logger: { info() {}, warn() {} } });
db.prepare("INSERT INTO users (telegram_id, username, balance) VALUES (7, 'ali', 10)").run();
db.prepare("INSERT INTO products (id, title, price, stock_quantity, is_active) VALUES (1, 'Canva Pro', 2, 0, 1)").run();

test('wallet: add and remove with a ledger row and a message to the customer', async () => {
  const r = await A._t.wallet(7, 5, 'Gift', true);
  assert.equal(r.after, 15);
  assert.match(sent.at(-1).t, /credited[\s\S]*\$5\.00[\s\S]*\$15\.00/);
  await A._t.wallet(7, -3, 'Fix', false);
  assert.equal(db.prepare('SELECT balance FROM users WHERE telegram_id=7').get().balance, 12);
  const tx = db.prepare('SELECT type, amount FROM transactions WHERE user_id=7 ORDER BY id').all();
  assert.deepEqual(tx.map((t) => t.type), ['admin_credit', 'admin_debit']);
  await assert.rejects(A._t.wallet(7, -100, 'x', false), /only has/);
});

test('order: refund to wallet once, then refused', async () => {
  const o = db.prepare("INSERT INTO orders (user_id, product_id, quantity, total_price, payment_method, status, paid_at) VALUES (7, 1, 1, 4, 'wallet', 'delivered', datetime('now'))").run().lastInsertRowid;
  const r = await A._t.orderCancel(o, true, true);
  assert.equal(r.refunded, 4);
  assert.equal(db.prepare('SELECT status FROM orders WHERE id=?').get(o).status, 'refunded');
  assert.equal(db.prepare('SELECT balance FROM users WHERE telegram_id=7').get().balance, 16);
  await assert.rejects(A._t.orderCancel(o, true, false), /already refunded/);
});

test('product: price / visibility, then stock lines are added', async () => {
  A._t.productUpdate(1, { price: '2.5', is_active: false, sales_paused: true });
  const p = db.prepare('SELECT price, is_active, sales_paused FROM products WHERE id=1').get();
  assert.deepEqual([p.price, p.is_active, p.sales_paused], [2.5, 0, 1]);
  assert.throws(() => A._t.productUpdate(1, { price: -1 }), /bad price/);
  const r = await A._t.productStock(1, 'acc1@x.com:pass1\nacc2@x.com:pass2\n\n', { announce: false });
  assert.equal(r.added, 2);
  assert.equal(r.after, 2);
});

test('inbox: support list / thread / send go through the support desk', async () => {
  const desk = require('../services/supportDesk');
  const calls = [];
  desk.list = () => ({ available: true, chats: [{ user_id: 7, who: '@ali', unread: 2, state: 'new', last_message: 'hi', mine_last: false, last_at: '2026-12-09 10:00:00', waiting_minutes: 3 }] });
  desk.thread = (id) => ({ user_id: Number(id), who: '@ali', messages: [{ from: 'customer', text: 'hi', at: '2026-12-09 10:00:00' }, { from: 'support', text: 'hello', at: '2026-12-09 10:01:00' }] });
  desk.markRead = async (id) => { calls.push(['read', id]); return { ok: true }; };
  desk.send = async (id, t) => { calls.push(['send', id, t]); return { ok: true }; };
  const l = await A._t.inboxList('support');
  assert.equal(l.chats[0].id, '7');
  assert.equal(l.chats[0].last_at, '2026-12-09T10:00:00Z');
  const t = await A._t.inboxThread('support', '7');
  assert.deepEqual(t.messages.map((m) => m.mine), [false, true]);
  assert.deepEqual(calls[0], ['read', 7]);
  await A._t.inboxSend('support', '7', ' thanks ');
  assert.deepEqual(calls[1], ['send', '7', 'thanks']);
  await assert.rejects(A._t.inboxSend('support', '7', '  '), /empty/);
});

test('inbox: my Telegram account through the linked session', async () => {
  const gram = require('../services/autoPoster/gram');
  const out = [];
  const user = { className: 'User', id: 55, firstName: 'Sami', username: 'sami' };
  gram.configured = () => true;
  gram.ensure = async () => ({
    getDialogs: async () => [{ id: 55, title: 'Sami', entity: user, unreadCount: 3, message: { message: 'yo', date: 1765000000, out: false } },
      { id: 66, title: 'Some bot', entity: { className: 'User', bot: true, id: 66 }, unreadCount: 1, message: { message: 'x', date: 1765000000 } }],
    getMessages: async () => [{ className: 'Message', id: 2, message: 'how much?', date: 1765000100, out: false }, { className: 'Message', id: 1, message: 'hi', date: 1765000000, out: true }],
    sendMessage: async (e, o) => { out.push([e.id, o.message]); },
  });
  const l = await A._t.inboxList('tg');
  assert.deepEqual(l.chats.map((c) => c.id), ['55']);          // bots are not personal chats
  const t = await A._t.inboxThread('tg', '55');
  assert.deepEqual(t.messages.map((m) => m.text), ['hi', 'how much?']);
  await A._t.inboxSend('tg', '55', 'it is 5$');
  assert.deepEqual(out[0], [55, 'it is 5$']);
});

test('V167.82: person panel, quick replies, settings', async () => {
  const p = A._t.person(7);
  assert.equal(p.known, true);
  assert.ok(p.orders.length >= 1);
  assert.equal(A._t.person(999).known, false);
  A._t.saveQuickReplies([{ k: 'wait', t: 'Thanks for waiting' }, { k: '', t: '' }]);
  assert.deepEqual(A._t.quickReplies(), [{ k: 'wait', t: 'Thanks for waiting' }]);
  const s = A._t.settingsSave({ night: { on: false, hours: '23:00-07:00', message: 'Back soon' } });
  assert.equal(s.night.on, false);
  assert.match(s.night.hours, /23:00.07:00/);
  assert.throws(() => A._t.settingsSave({ night: { hours: 'late' } }), /hours look like/);
});

test('V167.82: deposit review — credit once, replay refused', async () => {
  const Q = require('../database/queries');
  db.prepare("INSERT INTO deposit_reviews (txid, user_id, amount, network, reason) VALUES ('0xabc', 7, 25, 'BEP20', 'no match')").run();
  const id = db.prepare("SELECT id FROM deposit_reviews WHERE txid='0xabc'").get().id;
  const before = db.prepare('SELECT balance FROM users WHERE telegram_id=7').get().balance;
  await A._t.depositDecide(id, true);
  assert.equal(db.prepare('SELECT balance FROM users WHERE telegram_id=7').get().balance, before + 25);
  assert.equal(Q.getDepositReview(id).status, 'approved');
  await assert.rejects(A._t.depositDecide(id, true), /already handled/);
});

test('V167.82: new product with stock; broadcast to users runs in the background', async () => {
  const r = await A._t.productCreate({ title: 'Gemini Pro 3 Months', price: '2', description: 'Pro plan', stock: 'k1\nk2\nk3', announce: false });
  assert.equal(r.added, 3);
  assert.equal(db.prepare('SELECT title, price, stock_quantity FROM products WHERE id=?').get(r.id).stock_quantity, 3);
  await assert.rejects(A._t.productCreate({ title: '', price: 2 }), /name is required/);
  const b = await A._t.broadcast({ text: 'Hello **all**', target: 'users' });
  assert.equal(b.running, true);
  await new Promise((res) => setTimeout(res, 300));
  assert.equal(A._t.bcState().running, false);
  assert.match(sent.at(-1).t, /Hello <b>all<\/b>/);
});
