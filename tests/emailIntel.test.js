'use strict';
/* 🔎 V168.03 Scanner / Email 360: search, full profile, refund scan. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eint-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');
const E = require('../services/emailIntel');

const pid = q.insertProduct({ title: 'ChatGPT Business Invite', description: 'x', warranty: '', price: 15, requiresEmail: 1, imageFileId: null, stockQuantity: 0, salesCount: 0 });
db.prepare('INSERT OR IGNORE INTO users (telegram_id,username,first_name,balance) VALUES (7,?,?,?)').run('sami', 'Sami', 3.5);
db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at) VALUES (7,?,1,'sami.x@gmail.com',15,'binance','delivered','2026-11-01 10:00')").run(pid);
// a renewal chain: old seat renewed into a new one
db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price) VALUES (1,7,1,'old.sami@gmail.com','2026-09-01','2026-10-01',30,'ended','Panel 1',15,15)").run();
db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price,renewed_from) VALUES (2,7,1,'sami.x@gmail.com','2026-11-01','2026-12-01',30,'active','Panel 3',15,15,1)").run();
const st = require('../services/scout/store'); st.init();
st.upsertChat({ id: '1', title: 'Digi Help', username: 'dighelptbot', type: 'bot' });
const now = Math.floor(Date.now() / 1000);
st.saveMessages('1', [
  { msg_id: 1, date: now - 3600, text: 'my account sami.x@gmail.com was closed i cant login please refund' },
  { msg_id: 2, date: now - 7200, text: 'delivered sami.x@gmail.com end date 2026-12-01' },
  { msg_id: 3, date: now - 1000, text: 'compte fermé, je veux un remboursement' },
]);

test('search finds the email across DB and Telegram', () => {
  const r = E.search('sami.x');
  assert.equal(r[0].email, 'sami.x@gmail.com');
  assert.ok(r[0].seen_in.includes('seat') && r[0].seen_in.includes('order') && r[0].seen_in.includes('telegram'));
});

test('profile gathers seats + renewal chain, order, customer, complaint, status, timeline', () => {
  const p = E.profile('SAMI.X@gmail.com');
  assert.equal(p.email, 'sami.x@gmail.com');
  assert.equal(p.seats.length, 2, 'both seats via renewal chain');
  assert.ok(p.renewal_chain.includes('old.sami@gmail.com'));
  assert.equal(p.orders.length, 1);
  assert.equal(p.customer.username, 'sami');
  assert.equal(p.complaints.length, 1);
  assert.equal(p.complaints[0].complaint, 'closed');
  assert.equal(p.status, 'closed');
  assert.ok(p.timeline.length >= 3);
  assert.equal(E.profile('not an email').error, 'not a valid email');
});

test('refund scan links complaints to emails, categories, confidence; French complaint too', () => {
  const s = E.scan({ days: 14 });
  assert.ok(s.total_complaints >= 1);
  const row = s.by_email.find((x) => x.email === 'sami.x@gmail.com');
  assert.ok(row); assert.ok(row.categories.includes('closed') || row.categories.includes('refund'));
  assert.equal(row.confidence, 'high');
  assert.ok(row.seat, 'linked to the real seat');
  // the French "compte fermé … remboursement" message has no email → without_email
  assert.ok(s.without_email.some((c) => c.category === 'closed' || c.category === 'refund'));
  assert.ok(s.summary.emails_affected >= 1);
});

test('ending/expired: renewed email is not "expired"; ending-soon window works', () => {
  // seat #2 above (sami.x) is active ending 2026-12-01 (past today in CI) — depends on clock; add explicit rows
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price) VALUES (50,7,1,'expired1@gmail.com','2026-09-01','2026-09-30',30,'ended','P1',15,15)").run();
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price) VALUES (51,7,1,'renewedacc@gmail.com','2026-09-01','2026-09-30',30,'ended','P1',15,15)").run();
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price,renewed_from) VALUES (52,7,1,'renewedacc@gmail.com',date('now'),date('now','+25 days'),25,'active','P1',15,15,51)").run();
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price) VALUES (53,7,1,'soon1@gmail.com',date('now','-5 days'),date('now','+3 days'),3,'active','P1',15,15)").run();
  const exp = E.ending({ mode: 'expired' });
  const emails = exp.rows.map((r) => r.email);
  assert.ok(emails.includes('expired1@gmail.com'));
  assert.ok(!emails.includes('renewedacc@gmail.com'), 'renewed account is not expired');
  const soon = E.ending({ mode: 'soon', days: 7 });
  assert.ok(soon.rows.some((r) => r.email === 'soon1@gmail.com' && r.days_left === 3));
});

test('expiry splits ending emails into to-remove vs renewed; bulk status', () => {
  const E2 = require('../services/emailIntel');
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price) VALUES (60,7,1,'remove-me@x.com',date('now','-30 days'),date('now'),0,'active','P1',15,15)").run();
  db.prepare("INSERT INTO chatgpt_subscriptions (id,user_id,order_id,email,start_date,end_date,days_remaining,status,workspace,base_price,final_price,renew_intent) VALUES (61,7,1,'renew-me@x.com',date('now','-30 days'),date('now'),0,'active','P1',15,15,'yes')").run();
  const today = new Date().toISOString().slice(0, 10);
  const e = E2.expiry({ from: today, to: today });
  assert.ok(e.remove.some((r) => r.email === 'remove-me@x.com'));
  assert.ok(e.renewed.some((r) => r.email === 'renew-me@x.com'));
  const bulk = E2.bulkStatus('remove-me@x.com\nrenew-me@x.com\nnobody@x.com\nremove-me@x.com');
  assert.equal(bulk.detected, 3); assert.equal(bulk.dupes, 1);
  assert.equal(bulk.rows.find((r) => r.email === 'nobody@x.com').state, 'not_found');
  assert.equal(bulk.rows.find((r) => r.email === 'renew-me@x.com').renewed, true);
})


test('V168.09: a manually-delivered subscription (no seat) is found with an estimated expiry', () => {
  const E2 = require('../services/emailIntel');
  const today = new Date().toISOString().slice(0, 10);
  // a ChatGPT invite the owner delivered by hand → order + manual_delivery, NO chatgpt_subscriptions row
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at,paid_at) VALUES (7,?,1,'manual1@gmail.com',11.25,'binance','delivered',date('now','-10 days'),date('now','-10 days'))").run(pid).lastInsertRowid;
  db.prepare("INSERT INTO manual_deliveries (order_id,user_id,product_id,quantity,email,total_paid,status,delivered_content,created_at,delivered_at) VALUES (?,7,?,1,'manual1@gmail.com',11.25,'delivered','done',date('now','-10 days'),date('now','-10 days'))").run(oid, pid);
  // an email that only appears INSIDE the delivered text (not the email column)
  db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,delivered_content,created_at,paid_at) VALUES (7,?,1,'',11.25,'binance','delivered','account: inside@gmail.com ready',date('now','-40 days'),date('now','-40 days'))").run(pid);

  const bulk = E2.bulkStatus('manual1@gmail.com\ninside@gmail.com');
  const r1 = bulk.rows.find((r) => r.email === 'manual1@gmail.com');
  assert.notEqual(r1.state, 'not_found', 'the manual email is FOUND, not missing');
  assert.equal(r1.estimated, true);
  assert.equal(r1.order_id, oid);
  assert.equal(r1.days_left, 20, 'bought 10 days ago → ~30-day estimate → 20 left');
  assert.equal(r1.state, 'active');
  const r2 = bulk.rows.find((r) => r.email === 'inside@gmail.com');
  assert.notEqual(r2.state, 'not_found', 'email inside the delivered text is found too');
  assert.equal(r2.state, 'expired', 'bought 40 days ago → ~30-day estimate already passed');

  const prof = E2.profile('manual1@gmail.com');
  assert.ok(prof.estimate && prof.estimate.estimated, 'profile carries the estimate');

  const d20 = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  const exp = E2.expiry({ from: d20, to: d20 });
  assert.ok(exp.remove.some((x) => x.email === 'manual1@gmail.com' && x.estimated), 'manual sub lands on its estimated expiry day');

  const s = E2.search('inside');
  assert.ok(s.some((x) => x.email === 'inside@gmail.com'), 'search pulls the email out of the delivered text');
})


test('V168.10: the real plan length is read from the product name (e.g. "— 15 days"), not a flat 30', () => {
  const E2 = require('../services/emailIntel');
  const pid15 = q.insertProduct({ title: 'Chatgpt business invitation — 15 days', description: 'x', warranty: '', price: 7.25, requiresEmail: 1, imageFileId: null, stockQuantity: 0, salesCount: 0 });
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at,paid_at) VALUES (7,?,1,'adith15@yahoo.com',7.25,'binance','delivered',date('now','-5 days'),date('now','-5 days'))").run(pid15).lastInsertRowid;
  db.prepare("INSERT INTO manual_deliveries (order_id,user_id,product_id,quantity,email,total_paid,status,delivered_content,created_at,delivered_at) VALUES (?,7,?,1,'adith15@yahoo.com',7.25,'delivered','done',date('now','-5 days'),date('now','-5 days'))").run(oid, pid15);
  const r = E2.bulkStatus('adith15@yahoo.com').rows[0];
  assert.equal(r.days, 15, 'reads 15 days from the title');
  assert.equal(r.days_left, 10, 'delivered 5 days ago, 15-day plan → 10 left (not 25)');
  const p = E2.profile('adith15@yahoo.com');
  assert.equal(p.estimate.days, 15);
})


test('V168.11: a time-limited-pricing product gives an EXACT expiry from sub_end_date (not a guess)', () => {
  const E2 = require('../services/emailIntel');
  const end = new Date(Date.now() + 1 * 864e5).toISOString().slice(0, 10); // dies tomorrow
  const pid = q.insertProduct({ title: 'Chatgpt business invitation — 15 days', description: 'x', warranty: '', price: 7.25, requiresEmail: 1, imageFileId: null, stockQuantity: 0, salesCount: 0 });
  db.prepare('UPDATE products SET sub_base_title=?, sub_end_date=? WHERE id=?').run('Chatgpt business invitation', end, pid);
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at,paid_at) VALUES (7,?,1,'fixed1@yahoo.com',7.25,'binance','delivered',date('now','-13 days'),date('now','-13 days'))").run(pid).lastInsertRowid;
  db.prepare("INSERT INTO manual_deliveries (order_id,user_id,product_id,quantity,email,total_paid,status,delivered_content,created_at,delivered_at) VALUES (?,7,?,1,'fixed1@yahoo.com',7.25,'delivered','done',date('now','-13 days'),date('now','-13 days'))").run(oid, pid);
  const r = E2.bulkStatus('fixed1@yahoo.com').rows[0];
  assert.equal(r.exact, true, 'uses the fixed end date, exact');
  assert.equal(r.estimated, false);
  assert.equal(r.end, end, 'end = product sub_end_date');
  assert.equal(r.days_left, 1, 'dies tomorrow');
  assert.equal(r.product, 'Chatgpt business invitation', 'base title, "— 15 days" suffix stripped');
  const p = E2.profile('fixed1@yahoo.com');
  assert.equal(p.estimate.exact, true);
  assert.equal(p.estimate.end, end);
})


test('V168.13: time-limited product whose end date moved → each order keeps the days it PAID for', () => {
  const E2 = require('../services/emailIntel');
  // product end date has since been pushed to +40d; price/day 0.50
  const movedEnd = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
  const pid = q.insertProduct({ title: 'Chatgpt business invitation — 40 days', description: 'x', warranty: '', price: 20, requiresEmail: 1, imageFileId: null, stockQuantity: 0, salesCount: 0 });
  db.prepare('UPDATE products SET sub_base_title=?, sub_end_date=?, sub_price_per_day=?, sub_min_days=? WHERE id=?').run('Chatgpt business invitation', movedEnd, 0.50, 1, pid);
  // bought 8 days ago, paid $5.00 → 10-day plan → ends in 2 days (NOT at the moved +40d end)
  const oid = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at,paid_at) VALUES (7,?,1,'priced1@x.com',5.00,'wallet','delivered',date('now','-8 days'),date('now','-8 days'))").run(pid).lastInsertRowid;
  db.prepare("INSERT INTO manual_deliveries (order_id,user_id,product_id,quantity,email,total_paid,status,delivered_content,created_at,delivered_at) VALUES (?,7,?,1,'priced1@x.com',5.00,'delivered','done',date('now','-8 days'),date('now','-8 days'))").run(oid, pid);
  const r = E2.bulkStatus('priced1@x.com').rows[0];
  assert.equal(r.priced, true, 'days recovered from the price paid');
  assert.equal(r.days, 10, '$5.00 / $0.50 per day = 10 days');
  assert.equal(r.days_left, 2, 'bought 8 days ago, 10-day plan → 2 left (not 40)');
  assert.equal(r.exact, true);
  const p = E2.profile('priced1@x.com');
  assert.equal(p.estimate.priced, true);
  assert.equal(p.estimate.days, 10);
})


test('V168.14: an old ended seat + a newer manual renewal → shows the renewal (active), not the stale seat', () => {
  const E2 = require('../services/emailIntel');
  const pid = q.insertProduct({ title: 'Chatgpt business invitation — 20 days', description: 'x', warranty: '', price: 9, requiresEmail: 1, imageFileId: null, stockQuantity: 0, salesCount: 0 });
  db.prepare('UPDATE products SET sub_base_title=?, sub_end_date=?, sub_price_per_day=?, sub_min_days=? WHERE id=?')
    .run('Chatgpt business invitation', new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10), 0.50, 1, pid);
  // an OLD seat that ended 20 days ago
  const oldOrd = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,status,created_at,paid_at) VALUES (7,?,1,'reneweds@x.com',14,'delivered',date('now','-50 days'),date('now','-50 days'))").run(pid).lastInsertRowid;
  db.prepare("INSERT INTO chatgpt_subscriptions (email,order_id,user_id,start_date,end_date,days_remaining,base_price,final_price,status,renew_intent) VALUES ('reneweds@x.com',?,7,date('now','-50 days'),date('now','-20 days'),0,14,14,'active','yes')").run(oldOrd);
  // a NEWER manual renewal: bought 3 days ago, $5 → 10-day plan → ends in 7 days
  const newOrd = db.prepare("INSERT INTO orders (user_id,product_id,quantity,email,total_price,payment_method,status,created_at,paid_at) VALUES (7,?,1,'reneweds@x.com',5.00,'wallet','delivered',date('now','-3 days'),date('now','-3 days'))").run(pid).lastInsertRowid;
  db.prepare("INSERT INTO manual_deliveries (order_id,user_id,product_id,quantity,email,total_paid,status,delivered_content,created_at,delivered_at) VALUES (?,7,?,1,'reneweds@x.com',5.00,'delivered','done',date('now','-3 days'),date('now','-3 days'))").run(newOrd, pid);
  const r = E2.bulkStatus('reneweds@x.com').rows[0];
  assert.equal(r.state, 'active', 'the newer manual renewal is active, not the ended seat');
  assert.equal(r.days_left, 7, '10-day plan bought 3 days ago → 7 left');
  assert.equal(r.renewed, true, 'marked as renewed from the old seat');
  const p = E2.profile('reneweds@x.com');
  assert.ok(p.estimate && p.estimate.renewed_from_seat, 'profile shows the renewal overrides the ended seat');
  assert.notEqual(p.status, 'ended');
})
