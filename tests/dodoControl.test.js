'use strict';
/* 🔓 V168.00: categories, full control with undo, Telegram research tools. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ctl-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');
const tools = require('../services/agentTools');
const C = require('../services/agentControl');

const pid = q.insertProduct({ title: 'Netflix Premium – 1 Month', description: 'x', warranty: '', price: 3, requiresEmail: 0, imageFileId: null, stockQuantity: 5, salesCount: 0 });

test('categories: create, move products, rename — via cards', async () => {
  const c = await tools.runTool('propose_category', { op: 'create', name: 'Streaming', emoji: '🎬', order: '2' });
  assert.ok(c.action_id);
  const r = await tools.performAction(tools.takeAction(c.action_id));
  assert.equal(r.ok, true);
  const cat = db.prepare("SELECT * FROM categories WHERE name='Streaming'").get();
  assert.equal(cat.emoji, '🎬');
  const mv = await tools.runTool('propose_category', { op: 'move', category: 'streaming', product_ids: String(pid) });
  await tools.performAction(tools.takeAction(mv.action_id));
  assert.equal(db.prepare('SELECT category_id FROM products WHERE id=?').get(pid).category_id, cat.id);
  // a category inside "changes" of a product update works too
  const up = await tools.runTool('propose_product_update', { product_id: String(pid), changes: JSON.stringify({ category: 'Streaming', price: '3.5' }) });
  assert.ok(up.action_id, JSON.stringify(up));
  const list = await tools.runTool('list_categories', {});
  assert.ok(list.some((x) => x.name === 'Streaming' && x.products === 1));
});

test('full control: shop changes apply at once and can be undone; delete still asks', async () => {
  C.setFullControl(true);
  const up = await tools.runTool('propose_product_update', { product_id: String(pid), changes: '{"price":"4.9"}' });
  const auto = await C.maybeAutoApply(up, null);
  assert.equal(auto.ok, true);
  assert.equal(db.prepare('SELECT price FROM products WHERE id=?').get(pid).price, 4.9);
  const u = C.undo(auto.undo_id);
  assert.equal(u.ok, true);
  assert.equal(db.prepare('SELECT price FROM products WHERE id=?').get(pid).price, 3);
  const cat = db.prepare("SELECT id FROM categories WHERE name='Streaming'").get();
  const del = await tools.runTool('propose_category', { op: 'delete', category: String(cat.id) });
  assert.equal(await C.maybeAutoApply(del, null), null, 'delete is never automatic');
  C.setFullControl(false);
  const up2 = await tools.runTool('propose_product_update', { product_id: String(pid), changes: '{"price":"9"}' });
  assert.equal(await C.maybeAutoApply(up2, null), null, 'off → a card as before');
});

test('Telegram tools: search the synced index, group sellers, refuse buy buttons', async () => {
  const st = require('../services/scout/store'); st.init();
  st.upsertChat({ id: '1', title: 'Cheap Premium Shop', username: 'cheapshop', type: 'channel' });
  st.upsertChat({ id: '2', title: 'Accounts Bot', username: 'accbot', type: 'bot' });
  const now = Math.floor(Date.now() / 1000);
  st.saveMessages('1', [{ msg_id: 1, date: now - 3600, text: 'Netflix Premium 1 month only $1.8 🔥', views: 900 }, { msg_id: 2, date: now - 7200, text: 'Netflix premium private $2.2', views: 300 }]);
  st.saveMessages('2', [{ msg_id: 1, date: now - 1800, text: 'NETFLIX PREMIUM 1M = 1.5$', views: 0 }]);
  const s = await tools.runTool('tg_search', { query: 'netflix premium', days: 7 });
  assert.equal(s.total, 3);
  const sel = await tools.runTool('tg_sellers', { query: 'netflix premium', days: 7 });
  assert.equal(sel.sellers[0].username, 'accbot'); assert.equal(sel.sellers[0].lowest_usd, 1.5);
  assert.equal(sel.sellers[1].offers, 2);
  const buy = await tools.runTool('tg_bot_explore', { bot: '@accbot', press: 'Buy now' });
  assert.match(buy.error, /never pressed|not linked/);
});
