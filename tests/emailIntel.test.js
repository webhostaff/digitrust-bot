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
