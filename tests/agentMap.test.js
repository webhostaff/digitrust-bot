'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path'), os = require('os'), fs = require('fs');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'map-')), 's.db');
process.env.BOT_TOKEN = '1:test';
const express = require('express');
const c = require('../services/agentChat');

test('V168.19: /map returns places, finds and stats for the work map (token-gated)', async () => {
  const app = express(); app.use(express.json()); app.use('/', c.router);
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  try {
    const base = 'http://127.0.0.1:' + srv.address().port;
    assert.equal((await fetch(base + '/map')).status, 401, 'token required');
    const j = await (await fetch(base + '/map?t=' + encodeURIComponent(c.ACCESS_TOKEN))).json();
    assert.ok(Array.isArray(j.places) && Array.isArray(j.watch) && Array.isArray(j.ideas) && Array.isArray(j.events));
    assert.ok(j.stats && typeof j.stats.chats === 'number' && typeof j.stats.memories === 'number');
    assert.ok(j.agent && typeof j.agent.linked === 'boolean');
  } finally { srv.close(); }
});
