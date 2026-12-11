'use strict';
/* V167.85: ChatGPT Business panel data, prices, emoji / product pictures. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dcgb-')), 'store.db');
const db = require('../database/db');
const A = require('../services/dashboard/actions4');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let calls = 0;
const bot = { getCustomEmojiStickers: async (ids) => { calls++; return [{ file_id: 'F' + ids[0], is_animated: true, thumbnail: { file_id: 'T' + ids[0] } }]; }, getFileLink: async (f) => `https://files.example/${f}` };
const axios = require('axios'); axios.get = async (u) => ({ data: PNG, headers: {} });
A.setup({ bot, adminIds: [42], logger: { info() {}, warn() {} } });

test('premium emoji → its picture (animated → still thumbnail), cached', async () => {
  const a = await A._t.emoji('5312057964494874871');
  assert.equal(a.buf.length, PNG.length);
  await A._t.emoji('5312057964494874871');
  assert.equal(calls, 1, 'second time from the cache');
});

test('seats tabs, search, prices', () => {
  db.prepare("INSERT INTO users (telegram_id, username) VALUES (7, 'ismail')").run();
  db.prepare("INSERT INTO products (id,title,price) VALUES (1,'cgb',15)").run();
  const o = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,status) VALUES (7,1,1,15,'paid')").run().lastInsertRowid;
  const t = new Date().toISOString().slice(0, 10);
  db.prepare("INSERT INTO chatgpt_subscriptions (user_id,order_id,email,start_date,end_date,status,base_price,final_price,days_remaining) VALUES (7,?,'a@b.com',?,date(?,'+3 days'),'active',15,15,30)").run(o, t, t);
  db.prepare("INSERT INTO chatgpt_subscriptions (user_id,order_id,email,start_date,end_date,status,base_price,final_price,days_remaining) VALUES (7,?,'c@d.com',?,date(?,'+30 days'),'pending',15,15,30)").run(o + 1, t, t);
  assert.equal(A._t.seats({ tab: 'ending' }).total, 1);
  assert.equal(A._t.seats({ tab: 'pending' }).rows[0].email, 'c@d.com');
  assert.equal(A._t.seats({ tab: 'all', q: '@ismail' }).total, 2);
  const ov = A._t.overview();
  assert.equal(ov.active, 1); assert.equal(ov.to_activate, 1); assert.equal(ov.ending_7, 1);
  assert.equal(A._t.setMonthly(12.5).monthly, 12.5);
  assert.equal(A._t.setCustom({ user: '@ismail', price: 9, note: 'reseller' }).custom[0].monthly_price, 9);
  assert.equal(A._t.delCustom(7).custom.length, 0);
  assert.throws(() => A._t.setCustom({ user: '@nobody', price: 9 }), /not found/);
});

test('V167.89 admin: old waiting orders removed silently, add a seat, panel, ending on a day, move a day', async () => {
  const old = db.prepare("INSERT INTO orders (user_id,product_id,quantity,total_price,status,created_at) VALUES (7,1,1,9,'paid','2026-01-02 10:00:00')").run().lastInsertRowid;
  const sid = db.prepare("INSERT INTO chatgpt_subscriptions (user_id,order_id,email,start_date,end_date,status,base_price,final_price,days_remaining) VALUES (7,?,'old@x.com','2026-01-02','2026-02-01','pending',9,9,30)").run(old).lastInsertRowid;
  const w = A._t.oldWaiting(30);
  assert.deepEqual(w.rows.map((r) => r.email), ['old@x.com'], 'only the old one (the new waiting seat is recent)');
  const r = await A._t.removeWaiting({ ids: [sid] });
  assert.equal(r.removed, 1);
  assert.equal(db.prepare('SELECT status FROM chatgpt_subscriptions WHERE id=?').get(sid).status, 'cancelled');
  assert.equal(db.prepare('SELECT status FROM orders WHERE id=?').get(old).status, 'cancelled');
  assert.equal(A._t.oldWaiting(30).rows.length, 0);
  assert.equal((await A._t.removeWaiting({ ids: [sid] })).skipped, 1, 'twice → skipped');

  const end = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
  const add = A._t.addSeat({ user: '@ismail', email: 'New@Mail.com', end, panel: 'Panel 7' });
  assert.ok(add.id);
  assert.throws(() => A._t.addSeat({ user: '7', email: 'new@mail.com', end }), /already has a seat/);
  assert.throws(() => A._t.addSeat({ user: '@nobody', email: 'z@z.com', end }), /no customer/);
  assert.equal(A._t.endingOn(end).rows[0].email, 'new@mail.com');
  assert.ok(A._t.panels().some((p) => p.name === 'Panel 7'));
  const to = new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10);
  const mv = await A._t.moveDay({ from: end, to, panel: 'Panel 9' });
  assert.equal(mv.moved, 1);
  const s = db.prepare('SELECT end_date, workspace FROM chatgpt_subscriptions WHERE id=?').get(add.id);
  assert.equal(s.end_date, to); assert.equal(s.workspace, 'Panel 9');
});
