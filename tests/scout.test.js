'use strict';
/* 🔭 Market Scout: index, search, cheapest, insights, sync (fake Telegram client). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'scout-')), 'store.db');
delete process.env.GEMINI_API_KEY; delete process.env.OPENAI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
const db = require('../database/db');
const store = require('../services/scout/store');
const analyze = require('../services/scout/analyze');
const sync = require('../services/scout/sync');
const ai = require('../services/scout/ai');
store.init();
const T = Math.floor(Date.now() / 1000);

test('prices are read in $, USDT, € and TND', () => {
  const p = store.prices('ChatGPT Plus 3.5$ · Gemini $2 · Canva 4 USDT · Netflix 5€ · CapCut 10 DT');
  assert.deepEqual(p.map((x) => x.usd), [3.5, 2, 4, 5.4, 3.2]);
  assert.equal(store.minPrice('no price here 2025'), null);
});

test('messages are indexed and searchable; cheapest finds the line with the price', () => {
  store.upsertChat({ id: '1', title: 'Cheap AI Store', username: 'cheapai', type: 'channel' });
  store.upsertChat({ id: '2', title: 'Supplier Bot', username: 'supbot', type: 'bot' });
  store.upsertChat({ id: '3', title: 'Ali', username: null, type: 'private' });
  store.saveMessages('1', [
    { msg_id: 10, date: T - 3600, text: '🔥 Price list\nChatGPT Plus 1 month — 4.5$\nGemini Pro 3 months — 2$', views: 900, link: 'https://t.me/cheapai/10' },
    { msg_id: 11, date: T - 30 * 86400 + 100, text: 'Old: ChatGPT Plus 9$', views: 10, link: 'https://t.me/cheapai/11' },
  ]);
  store.saveMessages('2', [{ msg_id: 5, date: T - 7200, text: 'Catalogue\n[buttons] ChatGPT Plus 3.9$ | Canva Pro 1$', views: null, link: 'https://t.me/supbot' }]);
  store.saveMessages('3', [{ msg_id: 7, date: T - 600, text: 'bro I have chatgpt plus at 3$ for you', views: null, link: '' }]);
  const s = store.search({ q: 'chatgpt plus' });
  assert.equal(s.total, 4);
  assert.match(s.rows[0].snip, /\[\[/);
  db.prepare("INSERT INTO products (id,title,price,is_active) VALUES (1,'[emoji:1]ChatGPT Plus 1 Month',6,1)").run();
  const c = analyze.cheapest('chatgpt plus', { days: 30 });
  assert.deepEqual(c.offers.map((o) => o.price).slice(0, 3), [3, 3.9, 4.5]);
  assert.equal(c.mine[0].title, 'ChatGPT Plus 1 Month');
  assert.equal(c.offers[2].link, 'https://t.me/cheapai/10');
});

test('a chat turned off disappears from results; type filter works', () => {
  store.setChatEnabled('3', false);
  assert.equal(store.search({ q: 'chatgpt plus' }).total, 3);
  assert.equal(store.search({ q: 'chatgpt', type: 'bot' }).total, 1);
  store.setChatEnabled('3', true);
});

test('insights: trending, opportunities vs my prices, brand-new names', () => {
  store.upsertChat({ id: '4', title: 'Deals 2', username: 'deals2', type: 'channel' });
  store.saveMessages('4', [
    { msg_id: 1, date: T - 1000, text: 'Kimbo AI Pro lifetime 2$ — new!', link: '' },
    { msg_id: 2, date: T - 2000, text: 'Kimbo AI Pro is here', link: '' },
  ]);
  store.saveMessages('1', [{ msg_id: 12, date: T - 500, text: 'Kimbo AI Pro 1.5$', link: '' }]);
  const d = analyze.insights();
  const gpt = d.trending.find((t) => t.term === 'chatgpt');
  assert.ok(gpt && gpt.recent >= 3);
  assert.ok(d.opportunities.some((o) => o.kind === 'cheaper' && o.term === 'chatgpt'));
  assert.ok(d.fresh.some((w) => /kimbo/i.test(w.word)));
});

test('sync reads dialogs with a fake client: buttons kept, my channel posts skipped, private chats optional', async () => {
  const gram = require('../services/autoPoster/gram');
  const dialogs = [
    { id: 100, title: 'Chan', entity: { className: 'Channel', broadcast: true, username: 'chan', id: 100 }, message: { id: 3 } },
    { id: 200, title: 'ShopBot', entity: { className: 'User', bot: true, username: 'shopbot', id: 200 }, message: { id: 2 } },
    { id: 300, title: 'Friend', entity: { className: 'User', bot: false, id: 300, firstName: 'Friend' }, message: { id: 1 } },
  ];
  const msgs = {
    100: [{ className: 'Message', id: 3, date: T - 60, message: 'Perplexity Pro 1$', views: 50 }, { className: 'Message', id: 2, date: T - 90, message: 'my own post 1$', out: true }],
    200: [{ className: 'Message', id: 2, date: T - 60, message: 'Pick a product', replyMarkup: { rows: [{ buttons: [{ text: 'Grok 2$' }, { text: 'Claude 5$' }] }] } }],
    300: [{ className: 'Message', id: 1, date: T - 60, message: 'I sell Grok for 1.2$' }],
  };
  const fake = { getDialogs: async () => dialogs, getMessages: async (ent) => msgs[ent.id] };
  gram.configured = () => true; gram.ensure = async () => fake;
  store.set('private', '0');
  process.env.SCOUT_PACE_MS = '1';
  const r = await sync.syncAll({});
  assert.equal(r.state, 'done');
  assert.equal(store.search({ q: 'perplexity' }).total, 1);
  assert.equal(store.search({ q: 'own post' }).total, 0);
  assert.equal(store.search({ q: 'grok' }).rows[0].type, 'bot');
  assert.equal(store.search({ q: 'grok' }).total, 1);           // private chat was off
  assert.equal(store.chat('100').last_msg_id, 3);
});

test('ask without AI still returns sources and cheapest offers', async () => {
  const r = await ai.ask('Where is the cheapest ChatGPT Plus?', { live: false });
  assert.deepEqual(r.words, ['chatgpt', 'plus']);
  assert.ok(r.sources.length >= 3);
  assert.equal(r.offers[0].price, 3);
  assert.match(r.aiError, /GEMINI_API_KEY/);
});
