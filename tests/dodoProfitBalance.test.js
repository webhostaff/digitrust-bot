'use strict';
/* V168.04: profit recalculation + forgotten-balance bot finder. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pb-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');
const now = Math.floor(Date.now() / 1000);
const client = {
  getDialogs: async () => [
    { id: 1, title: 'Old Supplier Bot', date: now - 40 * 86400, entity: { bot: true, username: 'oldsupp' } },
    { id: 2, title: 'Active Bot', date: now - 1 * 86400, entity: { bot: true, username: 'activebot' } },
    { id: 3, title: 'A Channel', date: now, entity: { broadcast: true, username: 'ch' } },
  ],
  getMessages: async (ent) => ent.username === 'oldsupp'
    ? [{ className: 'Message', out: false, message: 'Your wallet balance: $12.50 USDT' }]
    : [{ className: 'Message', out: false, message: 'Welcome! Choose a product.' }],
};
const gp = require.resolve('../services/autoPoster/gram');
require.cache[gp] = { id: gp, filename: gp, loaded: true, exports: { configured: () => true, ensure: async () => client, whoami: async () => ({ id: 1 }) } };
const tools = require('../services/agentTools');

test('profit_report uses cost prices, flags products without a cost', async () => {
  const a = q.insertProduct({ title: 'Netflix', description: 'x', warranty: '', price: 5, requiresEmail: 0, imageFileId: null, stockQuantity: 9, salesCount: 0 });
  const b = q.insertProduct({ title: 'Spotify', description: 'x', warranty: '', price: 3, requiresEmail: 0, imageFileId: null, stockQuantity: 9, salesCount: 0 });
  db.prepare('UPDATE products SET cost_price=2 WHERE id=?').run(a);   // b has no cost
  db.prepare('INSERT OR IGNORE INTO users (telegram_id) VALUES (9)').run();
  for (let i = 0; i < 3; i++) db.prepare(`INSERT INTO orders (user_id,product_id,quantity,total_price,status,created_at) VALUES (9,?,1,5,'delivered',datetime('now','-2 days'))`).run(a);
  db.prepare(`INSERT INTO orders (user_id,product_id,quantity,total_price,status,created_at) VALUES (9,?,1,3,'delivered',datetime('now','-2 days'))`).run(b);
  const r = await tools.runTool('profit_report', { days: 30 });
  const na = r.products.find((x) => x.id === a);
  assert.equal(na.cost, 6); assert.equal(na.profit, 9); assert.equal(na.margin, 60);
  assert.equal(r.products.find((x) => x.id === b).cost_set, false);
  assert.equal(r.products_without_cost, 1);
  assert.equal(r.total_profit_known, 9);
});

test('forgotten balances: finds a bot with leftover credit, skips active/no-balance', async () => {
  const r = await tools.runTool('tg_forgotten_balances', { min_days_idle: 7 });
  assert.equal(r.bots_with_balance.length, 1);
  assert.equal(r.bots_with_balance[0].bot, '@oldsupp');
  assert.equal(r.bots_with_balance[0].balance, 12.5);
  assert.ok(r.bots_with_balance[0].days_since_used >= 39);
});
