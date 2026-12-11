'use strict';
/* 🔬 V168.01: product remove / stock, bot study (fake Telegram), watch list, promotion auto-publish limit. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bst-')), 'store.db');
const db = require('../database/db');
const q = require('../database/queries');

// a fake Telegram account with one shop bot
const screens = {
  start: { text: 'Welcome to SuperShop 🔥\nJoin our channel t.me/supershopch\n💰 Earn 10% with referral', buttons: [['🛍 Products', 'p'], ['💳 Top up', 't'], ['📞 Support', 's']] },
  p: { text: 'Products:\nNetflix Premium 1M — 2.5$ 🔥 best seller\nSpotify Premium 3M — 4$\nCanva Pro 1Y — 1.2$', buttons: [['Netflix', 'n'], ['🔙 Back', 'start']] },
  n: { text: 'Netflix Premium 1 Month\nPrice: 2.5$\nStock: 14', buttons: [['Buy now', 'buy'], ['🔙 Back', 'p']] },
};
let cur = 'start'; const pressed = [];
const msg = (k) => ({ id: 1, out: false, message: screens[k].text, replyMarkup: { rows: screens[k].buttons.map(([t, d]) => ({ buttons: [{ text: t, data: Buffer.from(d) }] })) },
  click: async ({ text }) => { const b = screens[k].buttons.find(([t]) => text(t)); pressed.push(b[0]); if (screens[b[1]]) cur = b[1]; } });
const client = {
  getEntity: async (u) => ({ username: String(u).replace('@', ''), bot: true, firstName: 'SuperShop' }),
  invoke: async () => ({ fullUser: { about: 'Cheap premium accounts — @supershopch' } }),
  sendMessage: async (e, { message }) => { if (message === '/start') cur = 'start'; },
  getMessages: async () => [msg(cur)],
};
const gp = require.resolve('../services/autoPoster/gram');
require.cache[gp] = { id: gp, filename: gp, loaded: true, exports: { configured: () => true, ensure: async () => client, whoami: async () => ({ id: 1 }) } };
const tools = require('../services/agentTools');
const C = require('../services/agentControl');

test('bot study: walks the menus (never Top up / Buy / Support), reads the catalogue, finds channel and marketing', async () => {
  // a cheaper seller of the same product in the synced index → probable source
  const st = require('../services/scout/store'); st.init();
  st.upsertChat({ id: '9', title: 'Wholesale Accounts', username: 'wholesaleacc', type: 'channel' });
  st.saveMessages('9', [{ msg_id: 1, date: Math.floor(Date.now() / 1000) - 3600, text: 'Netflix Premium 1M only 1.6$ wholesale', views: 50 }]);
  const r = await tools.runTool('tg_bot_study', { bot: '@supershopbot', screens: 8 });
  assert.ok(!r.error, r.error);
  assert.ok(pressed.includes('🛍 Products'));
  assert.ok(!pressed.some((p) => /Top up|Buy|Support/.test(p)), `pressed: ${pressed}`);
  const netflix = r.catalogue.find((c) => /netflix/i.test(c.item));
  assert.equal(netflix.price_usd, 2.5); assert.equal(netflix.hot, true);
  assert.ok(r.catalogue.some((c) => /canva/i.test(c.item) && c.price_usd === 1.2));
  assert.ok(r.links.includes('supershopch'));
  assert.ok(r.marketing_features.includes('referral'));
  assert.equal(r.probable_sources[0].username, 'wholesaleacc');
});

test('products: hide / delete and stock add / remove / clear', async () => {
  const pid = q.insertProduct({ title: 'Spotify Premium – 3 Months', description: 'x', warranty: '', price: 4, requiresEmail: 0, imageFileId: null, stockQuantity: 5, salesCount: 0 });
  const add = await tools.runTool('propose_stock_change', { product: String(pid), op: 'add', n: '10' });
  assert.match(add.title, /5 → 15/);
  await tools.performAction(tools.takeAction(add.action_id));
  assert.equal(db.prepare('SELECT stock_quantity FROM products WHERE id=?').get(pid).stock_quantity, 15);
  const clr = await tools.runTool('propose_stock_change', { product: 'spotify premium', op: 'clear' });
  await tools.performAction(tools.takeAction(clr.action_id));
  assert.equal(db.prepare('SELECT stock_quantity FROM products WHERE id=?').get(pid).stock_quantity, 0);
  const hide = await tools.runTool('propose_product_remove', { product: String(pid), mode: 'hide' });
  C.setFullControl(true);
  assert.equal(await C.maybeAutoApply(hide, null), null, 'remove always asks, even with full control');
  C.setFullControl(false);
  await tools.performAction(tools.takeAction(hide.action_id));
  assert.equal(db.prepare('SELECT is_active FROM products WHERE id=?').get(pid).is_active, 0);
  const del = await tools.runTool('propose_product_remove', { product: String(pid), mode: 'delete' });
  await tools.performAction(tools.takeAction(del.action_id));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM products WHERE id=?').get(pid).n, 0);
});

test('watch list + promotion posts publish by themselves only when allowed, max N a day', async () => {
  const w = tools.TOOLS.tg_watch.run({ op: 'add', chat: 'https://t.me/SuperShopBot', note: 'competitor' });
  assert.equal(w.watch[0].username, 'supershopbot');
  const mem = require('../services/agentMemory');
  q.setSetting('updates_channel_id', '-100123');
  const post = () => tools.runTool('propose_post', { target: 'channel', text: '<b>Netflix</b> back in stock', schedule_at: '2099-01-01 12:00' });
  let p = await post();
  assert.equal(await C.maybeAutoApply(p, null, { proactive: 'promo' }), null, 'auto publish off → waits for ✅');
  mem.setState('ap_promo_auto', '1'); mem.setState('ap_promo_per_day', '1');
  const r1 = await C.maybeAutoApply(p, { sendMessage: async () => ({}) }, { proactive: 'promo' });
  assert.equal(r1 && r1.ok, true, JSON.stringify(r1));
  p = await post();
  assert.equal(await C.maybeAutoApply(p, null, { proactive: 'promo' }), null, 'daily limit reached');
  assert.equal(await C.maybeAutoApply(await post(), null, { proactive: null }), null, 'a normal chat post still asks');
});
