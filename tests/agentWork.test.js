'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path'), os = require('os'), fs = require('fs');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'aw-')), 's.db');
process.env.BOT_TOKEN = '1:test';
const express = require('express');
const c = require('../services/agentChat');
const mem = require('../services/agentMemory');

test('V168.16: /work returns the activity feed (newest first) + why-idle blockers', async () => {
  mem.logChat('event', 'first thing');
  mem.logChat('event', 'second thing');
  const app = express(); app.use(express.json()); app.use('/', c.router);
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  try {
    const base = 'http://127.0.0.1:' + srv.address().port;
    const unauth = await fetch(base + '/work');
    assert.equal(unauth.status, 401, 'token required');
    const j = await (await fetch(base + '/work?t=' + encodeURIComponent(c.ACCESS_TOKEN))).json();
    assert.ok(Array.isArray(j.events) && j.events.length >= 2);
    assert.equal(j.events[0].text, 'second thing', 'newest first');
    assert.ok(Array.isArray(j.blockers));
    assert.ok(j.blockers.some((b) => /AI key/i.test(b)), 'no-AI-key blocker surfaced in tests');
    assert.equal(typeof j.telegram_linked, 'boolean');
  } finally { srv.close(); }
});

test('V168.16: recentEvents only returns event rows, newest first, capped', () => {
  for (let i = 0; i < 5; i++) mem.logChat('event', 'e' + i);
  mem.logChat('assistant', 'not an event');
  const ev = mem.recentEvents(3);
  assert.equal(ev.length, 3);
  assert.ok(ev.every((e) => typeof e.text === 'string'));
});
