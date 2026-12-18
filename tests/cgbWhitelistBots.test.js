'use strict';
/* V167.70: a seat whose panel lives on a SECOND invite bot is whitelisted there, not "no panel". */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wl-')), 'store.db');

const hits = [];
function server(panels) {
  return new Promise((res) => {
    const s = http.createServer((req, rsp) => {
      let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
        const j = JSON.parse(b || '{}'); hits.push({ port: s.address().port, panel: j.panel, email: j.email, action: j.action });
        rsp.setHeader('Content-Type', 'application/json');
        if (!panels.includes(j.panel)) { rsp.statusCode = 404; return rsp.end(JSON.stringify({ error: 'unknown_panel' })); }
        rsp.end(JSON.stringify({ ok: true, panel: j.panel, panel_name: `Name ${j.panel}` }));
      });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}
let main, second, guard;
test.before(async () => {
  main = await server(['panel-02']);
  second = await server(['panel-18']);
  process.env.GUARD_AUTO_INVITE_URL = `http://127.0.0.1:${main.address().port}/auto-invite`;
  process.env.GUARD_SECRET = 's3cret';
  const db = require('../database/queries');
  db.setSetting('cgb_invite_bots', JSON.stringify([{ id: 'b2', name: 'Bot 2', origin: `http://127.0.0.1:${second.address().port}`, panel: '' }]));
  guard = require('../services/cgbGuard');
});
test.after(() => { main.close(); second.close(); });

test('panel on the second bot → whitelisted there', async () => {
  const w = await guard.whitelistInGuard({ panel: 'panel-18', email: 'New@Mail.com', expiresOn: '2027-01-01' });
  assert.equal(w.ok, true);
  assert.equal(w.panelName, 'Name panel-18');
  assert.equal(w.bot, 'Bot 2');
  assert.equal(hits.at(-1).email, 'new@mail.com');
});

test('panel on the main bot still works first try', async () => {
  hits.length = 0;
  const w = await guard.whitelistInGuard({ panel: 'panel-02', email: 'a@b.co', action: 'remove' });
  assert.equal(w.ok, true);
  assert.equal(hits.length, 1);
});

test('panel nowhere → clear reason, flagged unknownPanel', async () => {
  const w = await guard.whitelistInGuard({ panel: 'panel-99', email: 'a@b.co' });
  assert.equal(w.ok, false);
  assert.equal(w.unknownPanel, true);
  assert.match(w.reason, /no invite bot has a panel "panel-99" \(asked 2 bots\)/);
});
