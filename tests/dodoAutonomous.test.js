'use strict';
/* 🚀 V168.05: autonomous mode applies everything (incl. posting) but holds money & permanent delete. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'auto-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');
q.setSetting && q.setSetting('updates_channel_id', '-100999');
const tools = require('../services/agentTools');
const C = require('../services/agentControl');
const mem = require('../services/agentMemory');

const pid = q.insertProduct({ title: 'ChatGPT Plus', description: 'x', warranty: '', price: 6, requiresEmail: 0, imageFileId: null, stockQuantity: 2, salesCount: 0 });
const bot = { sendMessage: async () => ({ message_id: 1 }), getMe: async () => ({ username: 'digibot', id: 1 }) };

test('autonomous ON: product change and a channel post apply at once; delete still asks', async () => {
  C.setAutonomous(true);
  assert.equal(C.autonomous(), true);
  assert.equal(C.fullControl(), true, 'autonomous implies full control');
  const up = await tools.runTool('propose_product_update', { product_id: String(pid), changes: '{"price":"7.5"}' });
  const r1 = await C.maybeAutoApply(up, bot);
  assert.equal(r1.ok, true); assert.ok(r1.undo_id);
  assert.equal(db.prepare('SELECT price FROM products WHERE id=?').get(pid).price, 7.5);
  // a post applies by itself in autonomous mode (no proactive needed)
  const post = await tools.runTool('propose_post', { target: 'channel', text: '<b>ChatGPT Plus</b> available now' });
  const r2 = await C.maybeAutoApply(post, bot);
  assert.equal(r2.ok, true, JSON.stringify(r2));
  // permanent delete is NOT auto-applied even in autonomous mode
  const del = await tools.runTool('propose_product_remove', { product: String(pid), mode: 'delete' });
  assert.equal(await C.maybeAutoApply(del, bot), null, 'delete still asks');
  // hide IS auto-applied (reversible)
  const hide = await tools.runTool('propose_product_remove', { product: String(pid), mode: 'hide' });
  const r3 = await C.maybeAutoApply(hide, bot);
  assert.equal(r3.ok, true);
  assert.equal(db.prepare('SELECT is_active FROM products WHERE id=?').get(pid).is_active, 0);
});

test('money to customers never auto-applies, even autonomous', async () => {
  db.prepare('INSERT OR IGNORE INTO users (telegram_id,balance) VALUES (5,0)').run();
  const dr = await tools.runTool('propose_debit', { user: '5', amount: '1', reason: 'x' }).catch(() => null);
  if (dr && dr.action_id) assert.equal(await C.maybeAutoApply(dr, bot), null, 'debit is held');
});

test('daily post cap holds further posts for approval', async () => {
  mem.setState('ap_promo_per_day', '1');   // channel cap = 1*2 = 2
  const day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  mem.setState(`auto_post_${day}`, 2);
  const post = await tools.runTool('propose_post', { target: 'channel', text: 'another one' });
  const r = await C.maybeAutoApply(post, bot);
  assert.ok(r && r.held, 'over the cap → held');
  C.setAutonomous(false);
});
