'use strict';
/* 🔔 V168.06: automation notices route to the app feed (default), keep sales in the bot. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nf-')), 'store.db');
process.env.ADMIN_ID = '777';
const NF = require('../services/notifyFeed');

test('default route is app: notices stored, nothing sent to the bot', async () => {
  const sent = [];
  const bot = { sendMessage: async (id, t) => sent.push([id, t]) };
  assert.equal(NF.route(), 'app');
  const r = await NF.pushAutomation(bot, { category: 'shorts', body: '✅ Short #9 is on YouTube' });
  assert.equal(r, 'app');
  assert.equal(sent.length, 0, 'nothing to the bot');
  assert.equal(NF.unread(), 1);
  assert.equal(NF.list()[0].body, '✅ Short #9 is on YouTube');
});

test('route main → sent to the admin DM; off → dropped; channel → the channel', async () => {
  const sent = [];
  const bot = { sendMessage: async (id, t) => sent.push([String(id), t]) };
  NF.setRoute('main');
  await NF.pushAutomation(bot, { body: 'hi' });
  assert.ok(sent.some((x) => x[0] === '777'));
  sent.length = 0; NF.setRoute('off');
  assert.equal(await NF.pushAutomation(bot, { body: 'x' }), 'off');
  assert.equal(sent.length, 0);
  NF.setChannel('-100555'); NF.setRoute('channel');
  await NF.pushAutomation(bot, { body: 'promo' });
  assert.deepEqual(sent[0], ['-100555', 'promo']);
  NF.setRoute('app');
});

test('mark read / all read', () => {
  NF.markAllRead();
  assert.equal(NF.unread(), 0);
});
