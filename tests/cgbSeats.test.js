'use strict';
/* ChatGPT Business bot: seat lists (renew / my seats), quick buttons, admin bulk e-mails. Real chatgpt-bot.js, fake Telegram. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const Module = require('node:module');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cgbs-'));
process.env.DB_PATH = path.join(TMP, 'store.db'); process.env.BOT_TOKEN = '1:test'; process.env.CHATGPT_BOT_TOKEN = '2:test'; process.env.ADMIN_ID = '42';

const sent = []; const H = { text: [], on: {} };
class FakeBot {
  onText(re, fn) { H.text.push([re, fn]); }
  on(ev, fn) { (H.on[ev] = H.on[ev] || []).push(fn); }
  async sendMessage(chat, text, o) { sent.push({ chat, text, o }); return { chat: { id: chat }, message_id: sent.length }; }
  async editMessageText(text, o) { sent.push({ chat: o.chat_id, text, o, edit: true }); return true; }
}
const AnyBot = new Proxy(FakeBot, { construct(T, a) { return new Proxy(new T(...a), { get(o, k) { return k in o ? o[k] : async () => true; } }); } });
const orig = Module._load;
Module._load = function (req, ...r) {
  if (req === 'node-telegram-bot-api') return AnyBot;
  if (req === './services/cgbPanelChoices') {
    const real = orig.call(this, req, ...r);
    return { ...real, panelChoices: async () => [{ id: 'ph:Panel B', name: 'Panel B' }] };
  }
  return orig.call(this, req, ...r);
};
const db = require('../database/db');
require('../chatgpt-bot');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const msg = (from, text) => ({ message_id: 1, date: 0, text, from: { id: from, is_bot: false, first_name: 'x' }, chat: { id: from, type: 'private' } });
async function say(from, text) { const m = msg(from, text); for (const fn of H.on.message || []) await fn(m); for (const [re, fn] of H.text) { const x = re.exec(text); if (x) await fn(m, x); } await wait(40); }
async function tap(from, data) { for (const fn of H.on.callback_query || []) await fn({ id: 'q', data, from: { id: from }, message: { chat: { id: from }, message_id: 7 } }); await wait(40); }
const lastTo = (who) => [...sent].reverse().find((m) => m.chat === who);
const day = (d) => new Date(Date.now() + 60 * 60000 + d * 86400000).toISOString().slice(0, 10);

const C = 777;
test.before(() => {
  db.prepare("INSERT INTO users (telegram_id, username) VALUES (777,'reseller'),(42,'owner')").run();
  db.prepare("INSERT INTO products (id,title,price,is_active,stock_quantity) VALUES (1,'ChatGPT Business',15.2,1,1)").run();
  const ins = db.prepare(`INSERT INTO chatgpt_subscriptions (order_id,user_id,email,start_date,end_date,days_remaining,base_price,final_price,status,workspace) VALUES (?,?,?,?,?,30,15.2,15.2,?,?)`);
  let o = 1000;
  for (let i = 0; i < 20; i++) ins.run(o++, C, `old${i}@mail.ru`, day(-90), day(-60 - i), 'active', 'chatgpt_Team');      // ended months ago, still "active"
  for (let i = 0; i < 12; i++) ins.run(o++, C, `new${i}@gmail.com`, day(-5), day(25), 'active', 'Panel 26');
  for (let i = 0; i < 3; i++) ins.run(o++, C, `soon${i}@gmail.com`, day(-28), day(2), 'active', 'Panel 26');
  ins.run(o++, C, 'wait0@gmail.com', day(1), day(30), 'pending', null);
});

test('main menu: useful seats first, "ended N days ago" (not "ends today"), counts', async () => {
  sent.length = 0;
  await say(C, '/start');
  const m = sent.find((x) => /Your seats/.test(x.text || ''));
  assert.match(m.text, /🟠 3 ending soon · 🟢 12 running · ⏳ 1 waiting · 🔴 20 ended/);
  const firstSeat = /<code>([^<]+)<\/code>/.exec(m.text)[1];
  assert.match(firstSeat, /^soon/);
  assert.ok(!/old\d+@mail\.ru/.test(m.text.split('… and')[0]), 'old ended seats are not on the first screen');
  assert.ok(!/ends today/.test(m.text));
  assert.ok(sent.some((x) => /Quick buttons/.test(x.text || '') && x.o.reply_markup.keyboard), 'quick buttons sent');
  sent.length = 0;
  await say(C, '/start');
  assert.ok(!sent.some((x) => /Quick buttons/.test(x.text || '')), 'only once');
});

test('🔄 Renew: ending soon first, tabs, 8 per page, never more than Telegram allows', async () => {
  sent.length = 0;
  await tap(C, 'cgb_renew_list');
  let m = lastTo(C);
  assert.match(m.text, /Ending in the next 7 days/);
  const seatBtns = (mm) => mm.o.reply_markup.inline_keyboard.flat().filter((b) => /^cgb_renew_\d+$/.test(b.callback_data));
  assert.equal(seatBtns(m).length, 3);
  await tap(C, 'cgb_sl_r_a_0'); m = lastTo(C);
  assert.equal(seatBtns(m).length, 8); assert.match(m.text, /16 seat\(s\) · page 1\/2/);
  assert.ok(seatBtns(m).every((b) => !/old/.test(b.text)), 'ended seats not mixed in');
  await tap(C, 'cgb_sl_r_n_0'); m = lastTo(C);
  assert.match(seatBtns(m)[0].text, /wait0@gmail\.com/, 'newest order first');
  await tap(C, 'cgb_sl_r_e_0'); m = lastTo(C);
  assert.match(seatBtns(m)[0].text, /old0@mail\.ru — ended 60 days ago/);
  for (const x of sent) if (x.o && x.o.reply_markup && x.o.reply_markup.inline_keyboard) assert.ok(x.o.reply_markup.inline_keyboard.flat().length <= 100);
});

test('🔍 search an e-mail (button and typed), and the quick buttons', async () => {
  await tap(C, 'cgb_sf_r'); await say(C, 'new1');
  let m = lastTo(C);
  assert.match(m.text, /🔍 “new1”/);
  assert.deepEqual(m.o.reply_markup.inline_keyboard.flat().filter((b) => /^cgb_renew_/.test(b.callback_data)).map((b) => b.text.split(' ')[1]).sort(), ['new10@gmail.com', 'new11@gmail.com', 'new1@gmail.com'].sort());
  sent.length = 0;
  await say(C, '📋 My seats'); m = lastTo(C);
  assert.match(m.text, /📋 <b>My seats<\/b>/);
  await say(C, '🔍 Find an email'); await say(C, 'soon2 wait0'); m = lastTo(C);
  assert.equal(m.o.reply_markup.inline_keyboard.flat().filter((b) => /^cgb_details_/.test(b.callback_data)).length, 2);
});

test('📧 admin: paste e-mails → their seats + not found → move them all to another panel', async () => {
  sent.length = 0;
  await tap(42, 'cgb_bk_new');
  await say(42, 'new0@gmail.com, NEW1@gmail.com\nnobody@x.com old3@mail.ru');
  const m = lastTo(42);
  assert.match(m.text, /4 email\(s\)<\/b> · 3 running seat\(s\) found/);
  assert.match(m.text, /Not found \(1\)/); assert.match(m.text, /nobody@x\.com/);
  const mv = m.o.reply_markup.inline_keyboard.flat().find((b) => /Move all 3/.test(b.text));
  assert.ok(mv);
  await tap(42, mv.callback_data);
  const pick = lastTo(42).o.reply_markup.inline_keyboard.flat().find((b) => /Panel B/.test(b.text));
  await tap(42, pick.callback_data);
  const go = sent.filter((x) => x.chat === 42).reverse().find((x) => x.o && x.o.reply_markup && JSON.stringify(x.o.reply_markup).includes('cgb_bk_go_'));
  const goBtn = go.o.reply_markup.inline_keyboard.flat().find((b) => /cgb_bk_go_/.test(b.callback_data));
  await tap(42, goBtn.callback_data); await wait(600);
  const done = [...sent].reverse().find((x) => /Done — Panel B/.test(x.text || ''));
  assert.ok(done, 'summary sent');
  assert.match(done.text, /moved: 3/);
  const ws = db.prepare("SELECT email, workspace FROM chatgpt_subscriptions WHERE email IN ('new0@gmail.com','new1@gmail.com','old3@mail.ru') ORDER BY email").all();
  assert.ok(ws.every((r) => r.workspace === 'Panel B'), JSON.stringify(ws));
});

test.after(() => setTimeout(() => process.exit(0), 50));

test('V167.80: email change moves the order email even when it differed', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const db = require('../database/db');
  const tools = require('../services/cgbSeatTools');
  db.prepare("INSERT OR IGNORE INTO users (telegram_id) VALUES (8801)").run();
  db.prepare("INSERT OR IGNORE INTO products (id,title,price) VALUES (8801,'cgb',3)").run();
  const o = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,email) VALUES (8801,8801,1,3,'typo@x.com')").run().lastInsertRowid;
  const sid = db.prepare("INSERT INTO chatgpt_subscriptions (user_id,order_id,email,end_date,status,base_price,final_price,start_date,days_remaining) VALUES (8801,?,'mega.no004@outlook.com','2027-01-06','active',3,3,'2026-12-08',30)").run(o).lastInsertRowid;
  tools.changeSeatEmail(db, db.prepare('SELECT * FROM chatgpt_subscriptions WHERE id=?').get(sid), 'megastore1024@protonmail.com');
  assert.equal(db.prepare('SELECT email FROM orders WHERE id=?').get(o).email, 'megastore1024@protonmail.com');
  assert.equal(db.prepare('SELECT status FROM chatgpt_subscriptions WHERE id=?').get(sid).status, 'active');
});
