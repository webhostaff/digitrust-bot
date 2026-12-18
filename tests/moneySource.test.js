'use strict';
/* 🔎 Money source: explains where a wallet balance came from. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'money-')), 'store.db');
const db = require('../database/db');
const ms = require('../services/moneySource');

const ago = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 19).replace('T', ' ');
const tx = db.prepare('INSERT INTO transactions (user_id,type,amount,description,order_id,created_at) VALUES (?,?,?,?,?,?)');
const ord = db.prepare('INSERT INTO orders (user_id,product_id,quantity,total_price,payment_method,status,created_at,paid_at) VALUES (?,?,?,?,?,?,?,?)');

test.before(() => {
  db.prepare("INSERT INTO products (id,title,price) VALUES (1,'Item',2)").run();
  db.prepare("INSERT INTO users (telegram_id, username, balance, created_at) VALUES (7,'oveja',0,?),(8,'clean',0,?),(9,'old',0,?)").run(ago(100), ago(50), ago(50));
  ms.ensureLog();
});

test('top-ups hidden behind 20+ purchases are found; Yamen auto-credit counts as money in', () => {
  tx.run(7, 'deposit', 50, 'USDT', null, ago(90));
  tx.run(7, 'auto_credit_verified_deposit', 100, 'Yamen TxID', null, ago(80));
  for (let i = 0; i < 25; i++) { const o = ord.run(7, 1, 1, 2, 'wallet', 'delivered', ago(70 - i), ago(70 - i)).lastInsertRowid; tx.run(7, 'purchase', -2, 'x', o, ago(70 - i)); }
  db.prepare('UPDATE users SET balance = 100 WHERE telegram_id = 7').run();
  const a = ms.audit(7);
  assert.equal(a.creditTotal, 150);
  assert.equal(a.walletSpend, 50);
  assert.equal(a.expected, 100);
  assert.equal(a.gap, 0);
  assert.match(ms.report(a), /Yamen auto-credit/);
  assert.match(ms.report(a), /Matches the balance/);
});

test('a direct database change is caught by the balance log as unexplained', () => {
  db.prepare('UPDATE users SET balance = balance + 32.16 WHERE telegram_id = 7').run();
  const a = ms.audit(7);
  assert.equal(a.gap, 32.16);
  assert.equal(a.log.unexplained.length >= 1, true);
  assert.equal(a.log.unexplained[0].delta, 32.16);
  assert.match(ms.report(a), /Unexplained changes/);
});

test('logged changes that have a record are explained', () => {
  db.prepare('UPDATE users SET balance = balance + 10 WHERE telegram_id = 8').run();
  tx.run(8, 'admin_credit', 10, 'gift', null, new Date().toISOString().slice(0, 19).replace('T', ' '));
  const a = ms.audit(8);
  assert.equal(a.gap, 0);
  assert.equal(a.log.unexplained.length, 0);
});

test('cancelled paid orders and spending before any top-up are named as causes', () => {
  ord.run(9, 1, 1, 5, 'wallet', 'cancelled', ago(40), ago(40));
  ord.run(9, 1, 1, 3, 'balance', 'delivered', ago(39), ago(39));
  db.prepare('UPDATE users SET balance = 20 WHERE telegram_id = 9').run();
  const a = ms.audit(9);
  assert.equal(a.cancelledPaid.length, 1);
  assert.equal(a.spentBeforeCredit, true);
  const r = ms.report(a);
  assert.match(r, /cancelled/);
  assert.match(r, /BEFORE any recorded top-up/);
  assert.ok(r.length < 4096);
});
