'use strict';
/**
 * Auto-Poster user client — the owner's personal account via GramJS (a Telethon
 * for Node). A BOT token cannot post into groups it is not an admin of, so the
 * posts go out from the owner's own account, exactly like POOST did with
 * Telethon. GramJS is pure JS (no native build).
 *
 * Session: a StringSession produced ONCE by `node tools/gramLogin.js` on a
 * machine where the owner can type the login code, then set as GRAM_SESSION.
 * API_ID / API_HASH come from https://my.telegram.org.
 *
 * Everything here is best-effort and lazy: nothing connects until the first
 * post, and the admin UI works even when no session is configured.
 */
let TelegramClient, StringSession, Api, bigInt;
function lib() {
  if (TelegramClient) return true;
  try {
    ({ TelegramClient, Api } = require('telegram'));
    ({ StringSession } = require('telegram/sessions'));
    bigInt = require('big-integer');
    return true;
  } catch (_) { return false; }
}

// V168.17: credentials can be set from the website (kept in the DB) so the owner never needs Railway.
// DB value wins; the Railway env var is only a fallback.
const credGet = (k) => { try { return String(require('../agentMemory').getState(k, '') || '').trim(); } catch (_) { return ''; } };
const CFG = () => ({
  apiId: Number(credGet('tg_api_id') || process.env.API_ID || process.env.GRAM_API_ID || 0),
  apiHash: String(credGet('tg_api_hash') || process.env.API_HASH || process.env.GRAM_API_HASH || '').trim(),
  session: String(credGet('tg_session') || process.env.GRAM_SESSION || process.env.TELETHON_SESSION || '').trim(),
});

function configured() {
  const c = CFG();
  return Boolean(c.apiId && c.apiHash && c.session && lib());
}

// Save credentials from the website and drop the live client so it reconnects with them.
function setCreds({ apiId, apiHash, session } = {}) {
  const mem = require('../agentMemory');
  if (apiId !== undefined) mem.setState('tg_api_id', String(apiId || '').trim() || null);
  if (apiHash !== undefined) mem.setState('tg_api_hash', String(apiHash || '').trim() || null);
  if (session !== undefined) mem.setState('tg_session', String(session || '').trim() || null);
  try { if (client) client.disconnect().catch(() => {}); } catch (_) {}
  client = null; ready = false; meCache = null;
  return credStatus();
}
// Status only — never returns the secret values themselves.
function credStatus() {
  const c = CFG();
  const src = (dbKey, envKeys) => (credGet(dbKey) ? 'app' : (envKeys.some((e) => process.env[e]) ? 'railway' : ''));
  return {
    apiId: !!c.apiId, apiHash: !!c.apiHash, session: !!c.session, configured: configured(),
    source: { apiId: src('tg_api_id', ['API_ID', 'GRAM_API_ID']), apiHash: src('tg_api_hash', ['API_HASH', 'GRAM_API_HASH']), session: src('tg_session', ['GRAM_SESSION', 'TELETHON_SESSION']) },
  };
}

let client = null;
let ready = false;
let meCache = null;

async function getClient() {
  if (!configured()) throw new Error('user account not configured (API_ID / API_HASH / GRAM_SESSION)');
  if (client && ready) return client;
  const c = CFG();
  client = new TelegramClient(new StringSession(c.session), c.apiId, c.apiHash, { connectionRetries: 5, autoReconnect: true });
  await client.connect();
  if (!(await client.isUserAuthorized())) { ready = false; throw new Error('GRAM_SESSION is invalid or not authorized — run tools/gramLogin.js again'); }
  ready = true;
  return client;
}

async function ensure() { return getClient(); }

async function whoami() {
  if (meCache) return meCache;
  const cl = await getClient();
  const me = await cl.getMe();
  meCache = { id: Number(me.id), username: me.username || null, name: [me.firstName, me.lastName].filter(Boolean).join(' ') };
  return meCache;
}

// entities: [{offset,length,document_id}] or [[offset,length,docId]] → GramJS entities
function toEntities(list) {
  if (!list || !list.length) return undefined;
  const out = [];
  for (const e of list) {
    const offset = Array.isArray(e) ? e[0] : e.offset;
    const length = Array.isArray(e) ? e[1] : e.length;
    const doc = Array.isArray(e) ? e[2] : (e.document_id != null ? e.document_id : e.documentId);
    if (offset == null || length == null || doc == null) continue;
    out.push(new Api.MessageEntityCustomEmoji({ offset: Number(offset), length: Number(length), documentId: bigInt(String(doc)) }));
  }
  return out.length ? out : undefined;
}

/** Send a message from the owner's account. Returns { id } or throws (FloodWait carries .seconds). */
async function sendMessage(target, text, entities) {
  const cl = await getClient();
  const msg = await cl.sendMessage(target, { message: text, formattingEntities: toEntities(entities), linkPreview: false });
  return { id: Number(msg.id) };
}

async function editMessage(target, messageId, text, entities) {
  const cl = await getClient();
  await cl.editMessage(target, { message: Number(messageId), text, formattingEntities: toEntities(entities), linkPreview: false });
}

async function deleteMessage(target, messageId) {
  const cl = await getClient();
  await cl.deleteMessages(target, [Number(messageId)], { revoke: true });
}

/** Resolve a @username / t.me link / numeric id to a normalized target + title. */
async function resolve(raw) {
  const cl = await getClient();
  let input = String(raw).trim().replace(/^https?:\/\/t\.me\//i, '@').replace(/^t\.me\//i, '@');
  const target = /^-?\d+$/.test(input) ? Number(input) : input;
  const ent = await cl.getEntity(target);
  const title = ent.title || ent.username || String(ent.id);
  const norm = ent.username ? `@${ent.username}` : String(Number(ent.id));
  return { title, target: norm, id: Number(ent.id) };
}

/** Extract .seconds from a GramJS FloodWait/SlowMode error, else null. */
function floodSeconds(err) {
  if (!err) return null;
  const n = err.seconds != null ? Number(err.seconds) : null;
  const name = String(err.errorMessage || err.className || err.message || '');
  if (n && /FLOOD_WAIT|SLOWMODE_WAIT|FloodWait|SlowModeWait/i.test(name)) return n;
  if (n && Number.isFinite(n)) return n;
  const m = name.match(/FLOOD_WAIT_(\d+)|SLOWMODE_WAIT_(\d+)/);
  return m ? Number(m[1] || m[2]) : null;
}

module.exports = { configured, setCreds, credStatus, ensure, whoami, sendMessage, editMessage, deleteMessage, resolve, floodSeconds };
