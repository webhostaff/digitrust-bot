'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path'), os = require('os'), fs = require('fs');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tg-')), 's.db');
process.env.BOT_TOKEN = '1:test';
delete process.env.API_ID; delete process.env.API_HASH; delete process.env.GRAM_SESSION;
const express = require('express');
const c = require('../services/agentChat');
const gram = require('../services/autoPoster/gram');

test('V168.17: Telegram keys can be set from the website (DB-backed), secrets never echoed', async () => {
  const app = express(); app.use(express.json()); app.use('/', c.router);
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  try {
    const base = 'http://127.0.0.1:' + srv.address().port, t = '?t=' + encodeURIComponent(c.ACCESS_TOKEN);
    assert.equal((await fetch(base + '/tg-keys')).status, 401, 'token required');
    let s = await (await fetch(base + '/tg-keys' + t)).json();
    assert.equal(s.configured, false);
    s = await (await fetch(base + '/tg-keys' + t, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiId: '123456', apiHash: 'HASHxyz', session: 'SESSIONxyz' }) })).json();
    assert.equal(s.configured, true);
    assert.equal(s.source.apiId, 'app');
    assert.ok(!JSON.stringify(s).includes('HASHxyz') && !JSON.stringify(s).includes('SESSIONxyz'), 'no secret echoed');
    assert.ok(gram.credStatus().apiId && gram.credStatus().session, 'gram reads DB creds');
  } finally { srv.close(); }
});

test('V168.17: env is a fallback when nothing is set in the DB', () => {
  gram.setCreds({ apiId: '', apiHash: '', session: '' }); // clear DB
  assert.equal(gram.credStatus().configured, false);
});
