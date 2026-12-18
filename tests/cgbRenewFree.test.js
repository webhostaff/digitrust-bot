'use strict';
/* 🔄 Cut/expired seat renews today: bridge days are FREE, customer pays the month(s) only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'renew-')), 'store.db');
process.env.BOT_TOKEN = '1:test';
const raw = require('../database/db');
const cyc = require('../services/cgbCycles');

test.before(() => {
  raw.prepare('DELETE FROM billing_cycles').run();
  raw.prepare('INSERT INTO billing_cycles (start_day, end_day) VALUES (?, ?)').run(21, 20); // cycle ends on the 20th
  raw.prepare("INSERT OR REPLACE INTO settings (key,value) VALUES ('chatgpt_monthly_price','14')").run();
  raw.prepare("INSERT OR REPLACE INTO settings (key,value) VALUES ('cgb_renew_discounts','')").run();
});

const NOW = new Date('2026-12-18T10:00:00'); // today, local-ish

test('expired seat: bridge days are free, 1 month = exactly the monthly price', () => {
  const q = cyc.quoteRenewal({ user_id: 999, end_date: '2026-12-17' }, 1, NOW, { ignoreWindow: true });
  assert.equal(q.kind, 'stub', 'nearest cycle end (20th) is after the seat end → stub');
  assert.ok(q.stub && q.stub.free === true, 'a cut/expired seat gets a FREE bridge');
  assert.equal(q.price, 14, 'customer pays the month only — no extra-day surcharge');
  assert.ok(q.stub.days >= 1, 'still shows the bonus days');
});

test('expired seat: 3 months = 3 × monthly, bridge still free', () => {
  const q = cyc.quoteRenewal({ user_id: 999, end_date: '2026-12-17' }, 3, NOW, { ignoreWindow: true });
  assert.equal(q.stub.free, true);
  assert.equal(q.price, 42, '3 × 14, bridge free');
});

test('live (not expired) seat still pays for its bridge days', () => {
  const q = cyc.quoteRenewal({ user_id: 999, end_date: '2026-12-25' }, 1, NOW, { ignoreWindow: true });
  assert.equal(q.kind, 'stub');
  assert.ok(!q.stub.free, 'a seat with time left is NOT a free bridge');
  assert.ok(q.price > 14, 'the bridge days are charged on top of the month');
});
