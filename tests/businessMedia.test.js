'use strict';
/* 📷 V167.86 private-chat photos/voice/files are kept and shown in the app. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bmed-')), 'store.db');
const db = require('../database/db');
const mem = require('../services/agentMemory');
const BI = require('../services/businessInbox');

const handlers = {}; const sent = [];
const bot = { on: (ev, f) => { handlers[ev] = f; },
  sendPhoto: async (id, buf, opts) => { sent.push({ id, opts }); return { message_id: 9, photo: [{ file_id: 'small' }, { file_id: 'OUTBIG' }] }; },
  sendDocument: async () => ({ message_id: 10, document: { file_id: 'DOC1' } }) };
BI.attach(bot, 'business');
mem.setState('business_connection', JSON.stringify({ id: 'bc1', enabled: true, owner_id: 1, bot: 'business', can_reply: true }));

test('a photo from a customer is stored with its file id and served back', async () => {
  handlers.business_message({ business_connection_id: 'bc1', chat: { id: 555, type: 'private', username: 'noman' }, from: { id: 555, first_name: 'Noman' }, message_id: 3, photo: [{ file_id: 'thumb' }, { file_id: 'BIG' }] });
  handlers.business_message({ business_connection_id: 'bc1', chat: { id: 555, type: 'private' }, from: { id: 555 }, message_id: 4, voice: { file_id: 'VOICE' } });
  const t = BI.thread({ chat: 555 });
  assert.deepEqual(t.messages.map((m) => [m.media, m.has_file]), [['photo', true], ['voice', true]]);
  const m = BI.mediaOf(t.messages[0].id, 555);
  assert.equal(m.fileId, 'BIG'); assert.equal(m.bot, bot);
  assert.equal(BI.mediaOf(t.messages[0].id, 999), null, 'another chat cannot read it');
});

test('old placeholder rows are marked old; sending a photo stores it as mine', async () => {
  db.prepare("INSERT INTO business_messages (connection_id, chat_id, from_id, is_owner, text) VALUES ('bc1', 555, 555, 0, '[photo]')").run();
  assert.equal(BI.thread({ chat: 555 }).messages.at(-1).media, 'old');
  const r = await BI.sendMedia(555, { buffer: Buffer.from('x'), filename: 'a.png', contentType: 'image/png', caption: 'here' });
  assert.equal(r.ok, true); assert.equal(sent[0].opts.business_connection_id, 'bc1');
  const last = BI.thread({ chat: 555 }).messages.at(-1);
  assert.equal(last.from, 'you'); assert.equal(last.media, 'photo'); assert.equal(BI.mediaOf(last.id, 555).fileId, 'OUTBIG');
});

test('V167.88: the owner account opens old photos and answers after the 24 h window', async () => {
  const gp = require.resolve('../services/autoPoster/gram');
  const calls = [];
  const cl = {
    getDialogs: async () => [{ id: 555, entity: { className: 'User', id: 555, username: 'noman' }, title: 'Noman' }],
    getMessages: async (e, o) => { calls.push(['get', o.ids[0]]); return [{ id: o.ids[0], media: { photo: {} } }]; },
    downloadMedia: async () => Buffer.from('JPEG'),
    sendMessage: async (e, o) => { calls.push(['send', o.message]); return { id: 777 }; },
  };
  require.cache[gp] = { id: gp, filename: gp, loaded: true, exports: { configured: () => true, whoami: async () => ({ id: 1 }), ensure: async () => cl } };
  const A = require('../services/dashboard/actions');
  A.setup({ bot: { sendMessage: async () => ({}) }, adminIds: [1], logger: { info() {}, warn() {} } });
  const row = db.prepare("INSERT INTO business_messages (connection_id, chat_id, from_id, is_owner, message_id, text) VALUES ('bc1', 555, 555, 0, 41, '[photo]')").run().lastInsertRowid;
  const th = await A._t.inboxThread('business', '555');
  const m = th.messages.find((x) => x.mid === Number(row));
  assert.equal(m.media, 'photo'); assert.equal(m.old, false);
  const f = await A._t.mediaGet('business', '555', row);
  assert.equal(f.buf.toString(), 'JPEG'); assert.deepEqual(calls[0], ['get', 41]);
  // the bot is refused (24 h) → sent from the owner's own account and kept in the thread
  mem.setState('business_connection', JSON.stringify({ id: 'bc1', enabled: true, owner_id: 1, bot: 'gone', can_reply: true }));
  BI.attach({ on() {}, sendMessage: async () => { throw new Error('ETELEGRAM: 400 Bad Request: PEER_ID_INVALID'); } }, 'store');
  await A._t.inboxSend('business', '555', 'Hello again');
  assert.deepEqual(calls.at(-1), ['send', 'Hello again']);
  assert.equal(BI.thread({ chat: 555 }).messages.at(-1).text, 'Hello again');
});
