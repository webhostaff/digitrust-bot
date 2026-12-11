'use strict';
/* ChatGPT Business bot: 📋 Pending orders button + quieter admin messages.
 * Loads the REAL chatgpt-bot.js with a fake Telegram client. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const Module = require('node:module');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cgbp-'));
process.env.DB_PATH = path.join(TMP, 'store.db');
process.env.BOT_TOKEN = '1:test';
process.env.CHATGPT_BOT_TOKEN = '2:test';
process.env.ADMIN_ID = '42';
delete process.env.CGB_RENEWAL_PAID_MSG;

// fake node-telegram-bot-api
const sent = []; const handlers = { text: [], on: {} };
class FakeBot {
  constructor() {}
  onText(re, fn) { handlers.text.push([re, fn]); }
  on(ev, fn) { (handlers.on[ev] = handlers.on[ev] || []).push(fn); }
  async sendMessage(chat, text, o) { sent.push({ chat, text, o }); return { chat: { id: chat }, message_id: sent.length }; }
  async editMessageText(text, o) { sent.push({ chat: o.chat_id, text, o, edit: true }); return true; }
  async editMessageReplyMarkup() { return true; }
  async answerCallbackQuery() { return true; }
  async getMe() { return { username: 'CgbTestBot' }; }
  processUpdate() {}
  stopPolling() {}
}
// any other Telegram method the bot calls (setMyCommands, sendPhoto…) simply succeeds
const AnyBot = new Proxy(FakeBot, { construct(T, args) {
  return new Proxy(new T(...args), { get(o, k) { return k in o ? o[k] : async () => true; } });
} });
const origLoad = Module._load;
Module._load = function (req, ...rest) { return req === 'node-telegram-bot-api' ? AnyBot : origLoad.call(this, req, ...rest); };

const db = require('../database/db');
const cgb = require('../chatgpt-bot');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function adminSays(text) {
  const msg = { message_id: 1, date: 0, text, from: { id: 42, is_bot: false, first_name: 'a' }, chat: { id: 42, type: 'private' } };
  for (const fn of handlers.on.message || []) await fn(msg);
  for (const [re, fn] of handlers.text) { const m = re.exec(text); if (m) await fn(msg, m); }
  await wait(30);
}

const ymd = (d) => d.toISOString().slice(0, 10);
const today = new Date(Date.now() + 60 * 60000);
const future = new Date(today.getTime() + 3 * 86400000);

test.before(() => {
  db.prepare("INSERT INTO users (telegram_id, username) VALUES (1001,'alice'),(1002,'bob'),(1003,'carol')").run();
  db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (1,'ChatGPT Business',15.2,1,1)").run();
  const ord = db.prepare("INSERT INTO orders (user_id, product_id, quantity, total_price, payment_method, status) VALUES (?,1,1,15.2,'binance',?)");
  const sub = db.prepare(`INSERT INTO chatgpt_subscriptions (order_id,user_id,email,start_date,end_date,days_remaining,base_price,final_price,status,renewed_from)
                          VALUES (?,?,?,?,?,30,15.2,15.2,?,?)`);
  const o1 = ord.run(1001, 'paid').lastInsertRowid; sub.run(o1, 1001, 'a@x.co', ymd(today), ymd(new Date(today.getTime() + 29 * 86400000)), 'pending', null);
  const o2 = ord.run(1002, 'paid').lastInsertRowid; sub.run(o2, 1002, 'b@x.co', ymd(future), ymd(new Date(future.getTime() + 29 * 86400000)), 'pending', 1);
  const o3 = ord.run(1003, 'cancelled').lastInsertRowid; sub.run(o3, 1003, 'c@x.co', ymd(today), ymd(today), 'pending', null);
  const o4 = ord.run(1003, 'delivered').lastInsertRowid; sub.run(o4, 1003, 'd@x.co', ymd(today), ymd(today), 'active', null);
  db.prepare("INSERT INTO settings(key,value) VALUES('cgb_handoff_failures', ?)").run(JSON.stringify({ [o1]: { email: 'a@x.co', panel: 'Panel_22', reason: 'the invite bot has no panel "Panel_22"' }, 99999: { reason: 'old' } }));
});

test('the 📋 Pending orders button is installed once, at the bottom', async () => {
  await wait(8300);
  const m = sent.find((x) => /stay at the bottom/.test(x.text));
  assert.ok(m, 'one-time message with the button');
  assert.ok(m.o.reply_markup.keyboard.flat().some((b) => b.text === '📋 Pending orders'), 'pending button among the quick buttons');
  assert.equal(m.o.reply_markup.is_persistent, true);
});

test('tapping it lists every paid seat waiting, split now / later, with hand-off problems', async () => {
  sent.length = 0;
  await adminSays('📋 Pending orders');
  const m = sent.find((x) => /Pending orders<\/b>/.test(x.text));
  assert.ok(m, 'summary sent');
  assert.match(m.text, /Activate now · 1/);
  assert.match(m.text, /a@x\.co/);
  assert.match(m.text, /not handed to the invite bot: the invite bot has no panel/);
  assert.match(m.text, /Paid, activate later · 1/);
  assert.match(m.text, /b@x\.co.*💙/s, 'renewals marked');
  assert.ok(!/c@x\.co/.test(m.text), 'a cancelled order is not pending');
  assert.ok(!/d@x\.co/.test(m.text), 'an active seat is not pending');
  assert.match(m.text, /Not handed to the invite bot: <b>1<\/b>/, 'stale failure records ignored');
  assert.ok(JSON.stringify(m.o.reply_markup).includes('adm_pending'));
  assert.equal(sent.filter((x) => !x.edit).length, 1, 'the button is not taken as input by other handlers');
});

test('an activation clears the order from the problems list', async () => {
  const sub = db.prepare("SELECT * FROM chatgpt_subscriptions WHERE email='a@x.co'").get();
  const r = await cgb.activateAndNotifySeat(sub.order_id).catch((e) => ({ ok: false, reason: e.message }));
  assert.ok(r && r.ok, `activation: ${r && r.reason}`);
  const fails = JSON.parse(db.prepare("SELECT value FROM settings WHERE key='cgb_handoff_failures'").get().value);
  const st = db.prepare('SELECT status FROM chatgpt_subscriptions WHERE id=?').get(sub.id).status;
  assert.equal(st, 'active');
  assert.ok(!fails[sub.order_id], 'failure record removed on activation');
});

test.after(() => { setTimeout(() => process.exit(0), 50); });
