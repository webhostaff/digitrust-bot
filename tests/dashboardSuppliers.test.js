'use strict';
/* V167.83: suppliers and Shorts settings from the app. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dsup-')), 'store.db');
const db = require('../database/db');
require('../services/suppliers/store').init();
const client = require('../services/suppliers/client');
client.balance = async (l) => { require('../services/suppliers/store').updateLink(l.id, { balance: 42 }); return { balance: 42 }; };
client.detectKind = async () => ({ kind: 'reseller' });
client.products = async () => ({ list: [
  { id: 'p1', name: 'ChatGPT Plus 1 Month by @CheapGuys', description: 'Private account. Contact @CheapGuys', price: 3, stock: 12 },
  { id: 'p2', name: 'Canva Pro', price: 0.5, stock: 0 }] });
require('../services/suppliers/dropship').syncOne = async () => 12;
const A = require('../services/dashboard/actions3');
A.setup({ bot: null, adminIds: [42], logger: { info() {}, warn() {} } });

test('add a supplier: preset, key masked, other site detected', async () => {
  const r = await A._t.add({ preset: 'canboso', key: 'tgb_1234567890abcdef', name: '' });
  assert.equal(r.balance, 42);
  const l = A._t.list().links[0];
  assert.equal(l.name, 'Canboso');
  assert.equal(l.key, 'tgb_••••cdef');
  assert.equal(l.api_key, undefined);
  const r2 = await A._t.add({ preset: 'other', url: 'https://shop.example.com/api/docs', key: 'KEY_abcdefghijkl' });
  assert.equal(r2.kind, 'reseller');
  assert.equal(require('../services/suppliers/store').link(r2.id).base_url, 'https://shop.example.com');
  await assert.rejects(A._t.add({ preset: 'canboso', key: 'short' }), /API key/);
});

test('their products, hide the supplier name, import with a price rule', async () => {
  const id = A._t.list().links[0].id;
  require('../services/suppliers/store').updateLink(id, { hide_words: JSON.stringify(['CheapGuys']) });
  const t = await A._t.theirProducts(id, { stock: true, fresh: true });
  assert.equal(t.rows.length, 1);
  assert.doesNotMatch(t.rows[0].name, /CheapGuys/);
  await assert.rejects(A._t.importOne(id, { remote_id: 'p1', price_rule: '2' }), /below their price/);
  const r = await A._t.importOne(id, { remote_id: 'p1', price_rule: '+30%', picture: false });
  assert.equal(r.price, 3.9);
  const p = db.prepare('SELECT title, description, price FROM products WHERE id=?').get(r.product_id);
  assert.doesNotMatch(p.title + p.description, /CheapGuys/);
  const d = A._t.detail(id);
  assert.equal(d.maps[0].dropship, 1);
  A._t.mapUpdate(d.maps[0].id, { min_stock: 2, refill_to: 10, max_per_day: 20, auto: true });
  assert.throws(() => A._t.mapUpdate(d.maps[0].id, { min_stock: 10, refill_to: 5 }), /bigger/);
});

test('Shorts settings are validated', () => {
  require('../services/ytShorts/store').init && require('../services/ytShorts/store').init();
  const ytm = require('../services/ytShorts');
  if (!ytm.app) return;
  const r = A._t.ytSave({ auto: '1', times: '12.25 17h30 9', privacy: 'unlisted' });
  assert.equal(r.settings.times, '09:00 12:25 17:30');
  assert.equal(r.settings.privacy, 'unlisted');
  assert.throws(() => A._t.ytSave({ privacy: 'secret' }), /privacy/);
  assert.throws(() => A._t.ytSave({ times: 'late' }), /times/);
});
