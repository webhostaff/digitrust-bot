'use strict';
/* 📣 V168.02: posting places, Auto-Poster posts with tracking links, what works, sourcing filter, ideas. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'prm-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');

const now = Math.floor(Date.now() / 1000);
const groupEnt = { megagroup: true, username: 'premiumdeals', participantsCount: 5400, className: 'Channel' };
const client = {
  getDialogs: async () => [
    { id: -1001, title: 'Premium Deals', date: now, entity: groupEnt },
    { id: -1002, title: 'No ads here', date: now, entity: { megagroup: true, participantsCount: 900, defaultBannedRights: { sendMessages: true } } },
    { id: -1003, title: 'My Shop Channel', date: now, entity: { broadcast: true, creator: true, username: 'myshopch', participantsCount: 1200 } },
  ],
  getMessages: async () => Array.from({ length: 20 }, (_, i) => ({ className: 'Message', date: now - i * 1800, message: i % 3 ? 'hello' : 'Netflix 2$ order @cheapbot' })),
  getEntity: async (u) => ({ title: 'Premium Deals', username: String(u).replace('@', '') }),
};
const gp = require.resolve('../services/autoPoster/gram');
require.cache[gp] = { id: gp, filename: gp, loaded: true, exports: { configured: () => true, ensure: async () => client, whoami: async () => ({ id: 1 }) } };
globalThis.__STORE_BOT__ = { getMe: async () => ({ username: 'digitrustbot' }) };
const tools = require('../services/agentTools');
const P = require('../services/agentPromo');

test('where to post: groups that allow posting (ads tolerated first) and the owner\'s channels', async () => {
  const g = await tools.runTool('tg_postable_groups', {});
  assert.equal(g.groups.length, 1, 'the group that forbids messages is skipped');
  assert.equal(g.groups[0].target, '@premiumdeals'); assert.equal(g.groups[0].ads_tolerated, true);
  const c = await tools.runTool('tg_my_channels', {});
  assert.equal(c.channels[0].target, '@myshopch');
});

test('Auto-Poster: add a place, schedule an AI post with a tracking link, then see who bought', async () => {
  const t = await tools.runTool('propose_ap_target', { target: '@premiumdeals', per_day: '3', hours: '11-22', mode: 'approve' });
  await tools.performAction(tools.takeAction(t.action_id));
  const g = db.prepare("SELECT * FROM ap_groups WHERE target='@premiumdeals'").get();
  assert.equal(g.per_day, 3); assert.equal(g.start_h, 11); assert.equal(g.mode, 'approve');
  const p = await tools.runTool('propose_ap_post', { targets: '@premiumdeals', text: '🔥 Netflix Premium 1 month — $2.9, full warranty' });
  assert.ok(p.action_id, JSON.stringify(p));
  await tools.performAction(tools.takeAction(p.action_id));
  const item = db.prepare('SELECT * FROM ap_queue WHERE group_id=? ORDER BY id DESC').get(g.id);
  assert.match(item.text, /https:\/\/t\.me\/digitrustbot\?start=src_g\d+_premium_deals/);
  assert.equal(item.edited, 1, 'kept as written (not rewritten by the template refresh)');
  // a visitor comes from the link and buys
  const src = /start=(src_[a-z0-9_]+)/.exec(item.text)[1];
  db.prepare('INSERT OR IGNORE INTO users (telegram_id, username) VALUES (55, ?)').run('newbuyer');
  assert.equal(P.recordStart(55, src), true);
  const pid = q.insertProduct({ title: 'Netflix Premium', description: 'x', warranty: '', price: 2.9, requiresEmail: 0, imageFileId: null, stockQuantity: 5, salesCount: 0 });
  db.prepare(`INSERT INTO orders (user_id, product_id, quantity, total_price, status) VALUES (55, ?, 1, 2.9, 'delivered')`).run(pid);
  const tr = await tools.runTool('traffic_sources', { days: 7 });
  assert.equal(tr.sources[0].place, 'Premium Deals');
  assert.equal(tr.sources[0].new_users, 1); assert.equal(tr.sources[0].buyers, 1); assert.equal(tr.sources[0].revenue_new, 2.9);
});

test('sourcing: legal ways listed, stolen-card / cracked posts only counted', async () => {
  const st = require('../services/scout/store'); st.init();
  st.upsertChat({ id: '7', title: 'Supplier', username: 'supp', type: 'channel' });
  st.saveMessages('7', [
    { msg_id: 1, date: now - 100, text: 'Netflix wholesale 50 accounts family plan $1.2 each' },
    { msg_id: 2, date: now - 200, text: 'Netflix method with fresh BINs and cvv, carding guide' },
    { msg_id: 3, date: now - 300, text: 'Netflix cracked accounts combo list cheap' },
  ]);
  const r = await tools.runTool('tg_sourcing', { product: 'netflix' });
  assert.equal(r.ways_to_stock.length, 1);
  assert.match(r.refused, /^2 post/);
  assert.ok(!JSON.stringify(r).match(/carding guide|combo list/));
});

test('ideas board: saved once, adopted / dropped', async () => {
  const a = await tools.runTool('save_idea', { title: 'Weekly flash sale on Tuesdays', why: 'Tuesday is our slowest day', plan: '1. pick 2 products 2. post at 19:00', impact: '+$40/week', effort: 'low' });
  assert.ok(a.ok);
  assert.equal((await tools.runTool('save_idea', { title: 'weekly flash sale on tuesdays' })).note, 'already on the board');
  assert.equal(P.setIdea(a.id, 'adopted').status, 'adopted');
});
