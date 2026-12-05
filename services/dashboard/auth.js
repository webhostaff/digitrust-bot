'use strict';
/**
 * 🖥 Dashboard — login without a password.
 *
 * The owner asks the bot for a link (/admin → 🖥 Dashboard, or /dashboard).
 * The link holds a one-time code (10 minutes). Opening it creates a session:
 * a random token in an HttpOnly, Secure, SameSite=Strict cookie, valid 7 days.
 * Only SHA-256 hashes of codes and tokens are stored, so a copy of the database
 * cannot be used to log in. "Log out everywhere" deletes every session.
 */
const crypto = require('crypto');
const db = require('../../database/db');

const CODE_TTL = 10 * 60000;
const SESSION_TTL = 7 * 24 * 3600000;
const COOKIE = 'dash_s';
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dash_codes (hash TEXT PRIMARY KEY, admin_id INTEGER, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS dash_secrets (kind TEXT PRIMARY KEY, value TEXT NOT NULL, set_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS dash_sessions (hash TEXT PRIMARY KEY, admin_id INTEGER, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
                                              last_seen INTEGER, ip TEXT, agent TEXT);
  `);
}

function newCode(adminId) {
  const code = crypto.randomBytes(24).toString('base64url');
  db.prepare('DELETE FROM dash_codes WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO dash_codes(hash, admin_id, expires_at) VALUES(?,?,?)').run(sha(code), Number(adminId) || null, Date.now() + CODE_TTL);
  return code;
}

/** One use only. Returns the new session token, or null. */
function useCode(code, { ip = '', agent = '' } = {}) {
  if (!code || String(code).length < 20) return null;
  const row = db.prepare('SELECT * FROM dash_codes WHERE hash=?').get(sha(code));
  if (!row || row.used || row.expires_at < Date.now()) return null;
  const r = db.prepare('UPDATE dash_codes SET used=1 WHERE hash=? AND used=0').run(sha(code));
  if (!r.changes) return null;                                  // two clicks at once: only one wins
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO dash_sessions(hash, admin_id, created_at, expires_at, last_seen, ip, agent) VALUES(?,?,?,?,?,?,?)')
    .run(sha(token), row.admin_id, Date.now(), Date.now() + SESSION_TTL, Date.now(), String(ip).slice(0, 60), String(agent).slice(0, 160));
  return token;
}

function cookieOf(req) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return '';
}

/** The session of this request, or null. */
function session(req) {
  const t = cookieOf(req);
  if (!t) return null;
  const s = db.prepare('SELECT * FROM dash_sessions WHERE hash=?').get(sha(t));
  if (!s || s.expires_at < Date.now()) return null;
  if (!s.last_seen || Date.now() - s.last_seen > 60000) db.prepare('UPDATE dash_sessions SET last_seen=? WHERE hash=?').run(Date.now(), s.hash);
  return s;
}

function setCookie(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL / 1000}`);
}
function clearCookie(res) { res.setHeader('Set-Cookie', `${COOKIE}=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0`); }
function logout(req) { const t = cookieOf(req); if (t) db.prepare('DELETE FROM dash_sessions WHERE hash=?').run(sha(t)); }
function logoutAll() { return db.prepare('DELETE FROM dash_sessions').run().changes; }
function sessions() { return db.prepare('SELECT created_at, last_seen, ip, agent, expires_at FROM dash_sessions WHERE expires_at > ? ORDER BY last_seen DESC').all(Date.now()); }

// ── passwords chosen by the owner (scrypt hashes only) ───────────────────────
//   dash = opens the dashboard · game = opens the Snake game (decoy), no access
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(String(pw), salt, 64).toString('hex')}`;
}
function matches(pw, stored) {
  if (!stored) return false;
  const [salt, h] = stored.split(':');
  const a = Buffer.from(h, 'hex');
  const b = crypto.scryptSync(String(pw), salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const secret = (kind) => (db.prepare('SELECT value FROM dash_secrets WHERE kind=?').get(kind) || {}).value || null;
const hasPassword = (kind = 'dash') => !!secret(kind);

/** Returns '' or the reason it was refused. */
function setPassword(kind, pw) {
  pw = String(pw || '');
  if (!['dash', 'game'].includes(kind)) return 'unknown kind';
  if (pw.length < 6) return 'at least 6 characters';
  if (pw.length > 128) return 'at most 128 characters';
  const other = secret(kind === 'dash' ? 'game' : 'dash');
  if (other && matches(pw, other)) return 'it must be different from the other password';
  db.prepare('INSERT INTO dash_secrets(kind, value, set_at) VALUES(?,?,?) ON CONFLICT(kind) DO UPDATE SET value=excluded.value, set_at=excluded.set_at')
    .run(kind, hashPw(pw), Date.now());
  if (kind === 'dash') db.prepare('DELETE FROM dash_sessions').run();     // a new password signs every browser out
  return '';
}
function clearPassword(kind) { db.prepare('DELETE FROM dash_secrets WHERE kind=?').run(kind); }

/** 'dash' (real), 'game' (decoy) or null. Always computes both hashes: same time either way. */
function checkPassword(pw) {
  const d = matches(pw, secret('dash'));
  const g = matches(pw, secret('game'));
  return d ? 'dash' : g ? 'game' : null;
}

/** A session straight from the password (same cookie as the Telegram link). */
function newSession({ ip = '', agent = '' } = {}) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO dash_sessions(hash, admin_id, created_at, expires_at, last_seen, ip, agent) VALUES(?,?,?,?,?,?,?)')
    .run(sha(token), null, Date.now(), Date.now() + SESSION_TTL, Date.now(), String(ip).slice(0, 60), String(agent).slice(0, 160));
  return token;
}

// global brake: many wrong passwords from anywhere → pause password sign-in 15 min
const wrong = [];
let lockedUntil = 0;
function noteWrong() {
  const now = Date.now();
  while (wrong.length && now - wrong[0] > 10 * 60000) wrong.shift();
  wrong.push(now);
  if (wrong.length >= 20) { lockedUntil = now + 15 * 60000; wrong.length = 0; return true; }
  return false;
}
const locked = () => Date.now() < lockedUntil;

// simple per-IP limiter for the login endpoint (stops guessing)
const tries = new Map();
function tooMany(ip) {
  const now = Date.now();
  const t = (tries.get(ip) || []).filter((x) => now - x < 10 * 60000);
  t.push(now); tries.set(ip, t);
  return t.length > 10;
}

module.exports = { init, newCode, useCode, session, setCookie, clearCookie, logout, logoutAll, sessions, tooMany, COOKIE,
  setPassword, clearPassword, checkPassword, hasPassword, newSession, noteWrong, locked };
