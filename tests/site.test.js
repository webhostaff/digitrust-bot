'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), 'store.db');
process.env.BOT_TOKEN = '1:test';
const express = require('express');
const db = require('../database/db');
const site = require('../services/site');

test('website: browser home, JSON kept for monitors, privacy and terms meet the Google requirements', async () => {
  db.prepare("INSERT INTO products(title,price,is_active,stock_quantity) VALUES ('ChatGPT Plus 1 Month',5,1,3),('Gone Product',3,1,0)").run();
  const app = express();
  site.mount(app, { config: { storeName: 'DIGITRUST Store', supportUsername: 'Support1' } });
  site._test.setBotUsername('DigiTrustBot');
  app.get('/', (_q, r) => r.json({ status: 'running' }));
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = async (p, h) => { const r = await fetch(base + p, { headers: h || {} }); return { s: r.status, t: r.headers.get('content-type'), b: await r.text() }; };
  try {
    const home = await get('/', { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
    assert.match(home.t, /text\/html/);
    assert.ok(home.b.includes('https://t.me/DigiTrustBot?start=site'));
    assert.ok(home.b.includes('ChatGPT Plus 1 Month') && !home.b.includes('Gone Product'), 'only products in stock');
    const mon = await get('/');
    assert.match(mon.t, /json/);
    const pr = await get('/privacy');
    for (const must of ['YouTube API Services', 'https://www.youtube.com/t/terms', 'https://policies.google.com/privacy', 'https://security.google.com/settings/security/permissions', 'Support1'])
      assert.ok(pr.b.includes(must), `privacy mentions ${must}`);
    const tr = await get('/terms');
    assert.ok(tr.b.includes('agree to be bound by the') && tr.b.includes('not affiliated'));
    assert.equal((await get('/privacy-policy')).s, 200);
    process.env.GOOGLE_SITE_VERIFICATION = '<meta name="google-site-verification" content="AbC_12-xyz" />';
    assert.ok((await get('/', { accept: 'text/html' })).b.includes('<meta name="google-site-verification" content="AbC_12-xyz">'));
    process.env.GOOGLE_SITE_VERIFICATION_FILE = 'google1a2b3c.html';
    const f = await get('/google1a2b3c.html');
    assert.equal(f.b, 'google-site-verification: google1a2b3c.html');
    assert.equal((await get('/google999.html')).s, 404);
  } finally { srv.close(); }
});
