'use strict';
/**
 * 🎵 Nasheeds (voice only, no instruments) for the shorts.
 *
 * The owner sends the audio files to the bot (📺 → 🎵 Nasheed → ➕). They are
 * kept on the volume next to the database (…/yt/audio) and listed in
 * yt_settings.nasheeds. The bot never downloads audio from the internet: only
 * files the owner has the right to use.
 *
 * Setting `nasheed`: 'off' · 'random' · '<id>'.  `nasheed_vol`: 0.1 – 1.5.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const store = require('./store');

function dir() {
  const dbPath = process.env.DB_PATH || './data/store.db';
  const d = path.join(path.dirname(path.resolve(dbPath)), 'yt', 'audio');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
function list() {
  let a = [];
  try { a = JSON.parse(store.get('nasheeds') || '[]'); } catch (_) { a = []; }
  return a.filter((x) => x && x.file && fs.existsSync(path.join(dir(), x.file)));
}
function save(a) { store.set('nasheeds', JSON.stringify(a)); }

function probeSeconds(file) {
  return new Promise((resolve) => {
    execFile('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', file],
      { timeout: 20000 }, (err, out) => {
        if (err) return resolve(null);
        try {
          const j = JSON.parse(out);
          if (!j.streams || !j.streams.length) return resolve(null);    // no audio inside
          resolve(Number(j.format && j.format.duration) || null);
        } catch (_) { resolve(null); }
      });
  });
}

/** Add a file (Buffer) → { ok, item } or { ok:false, reason }. */
async function add(buf, name, ext = 'mp3') {
  if (!buf || !buf.length) return { ok: false, reason: 'empty file' };
  if (buf.length > 20 * 1024 * 1024) return { ok: false, reason: 'file over 20 MB' };
  const id = crypto.randomBytes(4).toString('hex');
  const safeExt = /^[a-z0-9]{2,5}$/i.test(ext) ? ext.toLowerCase() : 'mp3';
  const file = `${id}.${safeExt}`;
  const full = path.join(dir(), file);
  fs.writeFileSync(full, buf);
  const seconds = await probeSeconds(full);
  if (!seconds) { try { fs.unlinkSync(full); } catch (_) {} return { ok: false, reason: 'this file has no readable audio' }; }
  const item = { id, name: String(name || `Nasheed ${id}`).replace(/[<>]/g, '').slice(0, 60), file, seconds: Math.round(seconds) };
  save([...list(), item]);
  return { ok: true, item };
}

function remove(id) {
  const a = list();
  const it = a.find((x) => x.id === id);
  if (!it) return false;
  try { fs.unlinkSync(path.join(dir(), it.file)); } catch (_) {}
  save(a.filter((x) => x.id !== id));
  if (store.get('nasheed') === id) store.set('nasheed', 'random');
  return true;
}

/** The file to put on the next short, or null (off / none uploaded). */
function pick() {
  const mode = store.get('nasheed') || 'off';
  if (mode === 'off') return null;
  const a = list();
  if (!a.length) return null;
  const it = mode === 'random' ? a[Math.floor(Math.random() * a.length)] : (a.find((x) => x.id === mode) || null);
  return it ? { ...it, path: path.join(dir(), it.file) } : null;
}

function label() {
  const mode = store.get('nasheed') || 'off';
  if (mode === 'off') return 'OFF';
  if (mode === 'random') return `random (${list().length})`;
  const it = list().find((x) => x.id === mode);
  return it ? it.name : 'OFF';
}

module.exports = { dir, list, add, remove, pick, label };
