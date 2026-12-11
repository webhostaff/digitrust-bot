'use strict';
/**
 * 🌙 Support night mode (V167.72) — 00:00 → 08:00 GMT+1 (Tunisia) by default.
 *
 * During the night:
 *   • a customer who writes gets ONE automatic answer per night ("we are
 *     offline, your message is saved, we answer after 08:00");
 *   • his message is kept UNREAD in the inbox and the staff are NOT pinged
 *     (no buzzing phone at 3 am);
 * at the end of the night the staff get one "🌅 N customers wrote tonight"
 * message with an Inbox button.
 *
 * Settings: support_night_on ('1'), support_night_from ('00:00'),
 * support_night_to ('08:00'), support_night_message (custom text, HTML).
 */
const queries = require('../database/queries');
const db = queries.db || require('../database/db');

const TZ = process.env.SUPPORT_TZ || 'Africa/Tunis';
const DEFAULT_MSG =
  '🌙 <b>Hello, and thank you for your message!</b>\n\n' +
  'Our team is resting right now — we are available every day from <b>08:00</b> to <b>00:00</b> (GMT+1).\n' +
  'Your message is safely saved ✅ and you will be the first one we answer when we are back at <b>08:00</b> (GMT+1).\n\n' +
  'Thank you for your patience and your trust 💙\n' +
  '— DIGITRUST Support';

function ensure() {
  db.exec(`CREATE TABLE IF NOT EXISTS support_night_seen (
    user_id INTEGER NOT NULL, night TEXT NOT NULL, at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, night))`);
}

const hm = (s, d) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return d;
  return +m[1] * 60 + +m[2];
};
/** Local date + minutes of the day in Tunis. */
function local(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + +p.minute };
}

function window() {
  return {
    on: queries.getSetting('support_night_on', '1') === '1',
    from: hm(queries.getSetting('support_night_from', '00:00'), 0),
    to: hm(queries.getSetting('support_night_to', '08:00'), 480),
  };
}
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function label() { const w = window(); return `${fmt(w.from)}–${fmt(w.to)} GMT+1`; }

/** Inside the night window? (handles windows that cross midnight, e.g. 23:00–07:00) */
function isNight(now = new Date()) {
  const w = window();
  if (!w.on || w.from === w.to) return false;
  const { min } = local(now);
  return w.from < w.to ? (min >= w.from && min < w.to) : (min >= w.from || min < w.to);
}

/** A key naming this night: the local date on which it ENDS. */
function nightKey(now = new Date()) {
  const w = window();
  const l = local(now);
  if (w.from > w.to && l.min >= w.from) return local(new Date(now.getTime() + 86400000)).day;
  return l.day;
}

function message() {
  const custom = queries.getSetting('support_night_message', '');
  if (custom && custom.trim()) return custom;
  const w = window();
  return (w.from === 0 && w.to === 480) ? DEFAULT_MSG
    : DEFAULT_MSG.replace(/00:00/g, '\u0000F').replace(/08:00/g, fmt(w.to)).replace(/\u0000F/g, fmt(w.from));
}

/** true the first time this customer writes tonight (then send the auto-answer). */
function firstTonight(userId, now = new Date()) {
  ensure();
  return db.prepare('INSERT OR IGNORE INTO support_night_seen (user_id, night) VALUES (?, ?)').run(Number(userId), nightKey(now)).changes === 1;
}

/** Customers who wrote during the night that just ended (for the morning summary). */
function nightCount(key) {
  ensure();
  return db.prepare('SELECT COUNT(*) n FROM support_night_seen WHERE night = ?').get(key).n;
}

/**
 * Morning summary: checked every minute; sent once, right after the window ends.
 * @param {(text:string, markup:object)=>Promise} sendToStaff
 */
function startMorning(sendToStaff, logger = console) {
  const tick = async () => {
    try {
      const w = window();
      if (!w.on) return;
      const l = local();
      if (l.min < w.to || l.min > w.to + 59) return;              // within the hour after the window
      const key = l.day;
      if (queries.getSetting('support_night_digest_last', '') === key) return;
      queries.setSetting('support_night_digest_last', key);
      const n = nightCount(key);
      if (!n) return;
      let unread = 0;
      try { unread = queries.getSupportUnreadThreads(); } catch (_) {}
      await sendToStaff(
        `🌅 <b>Good morning</b> — <b>${n}</b> customer${n === 1 ? '' : 's'} wrote during the night (${label()}).\n` +
        `They got the automatic night answer. 🔴 Unread conversations now: <b>${unread}</b>.`,
        { inline_keyboard: [[{ text: '📥 Open inbox', callback_data: 'inbox' }]] });
    } catch (e) { logger.warn(`[night] morning summary: ${e.message}`); }
  };
  const t = setInterval(tick, 60000);
  if (t.unref) t.unref();
  return t;
}

module.exports = { isNight, nightKey, message, firstTonight, nightCount, startMorning, label, window, local, DEFAULT_MSG };
