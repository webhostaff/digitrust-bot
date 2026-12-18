'use strict';
/**
 * 🔭 Scout analysis: cheapest offers, what is trending, what is new, what to
 * buy and resell (compared with the shop's own catalogue and prices).
 */
const db = require('../../database/db');
const store = require('./store');

// digital products people resell — the radar watches these words
const WATCH = ['chatgpt', 'openai', 'gemini', 'claude', 'grok', 'perplexity', 'midjourney', 'copilot', 'cursor', 'canva', 'capcut', 'adobe', 'photoshop',
  'netflix', 'spotify', 'youtube', 'disney', 'hbo', 'prime video', 'crunchyroll', 'apple music', 'icloud', 'duolingo', 'coursera', 'udemy', 'linkedin',
  'grammarly', 'quillbot', 'notion', 'figma', 'envato', 'freepik', 'elevenlabs', 'heygen', 'runway', 'kling', 'suno', 'leonardo', 'lovable', 'replit',
  'windsurf', 'deepl', 'nordvpn', 'expressvpn', 'surfshark', 'office', 'microsoft 365', 'windows', 'xbox', 'playstation', 'steam', 'discord nitro',
  'telegram premium', 'scribd', 'semrush', 'ahrefs', 'veo', 'sora', 'google one', 'gmail', 'tiktok', 'instagram', 'turnitin', 'chegg', 'zoom'];
const DAY = 86400;
const now = () => Math.floor(Date.now() / 1000);

function count(q, fromTs, toTs) {
  const fq = store.ftsQuery(q);
  if (!fq) return 0;
  return db.prepare(`SELECT COUNT(*) n FROM scout_fts f JOIN scout_msgs m ON m.id = f.rowid JOIN scout_chats c ON c.id = m.chat_id
    WHERE scout_fts MATCH ? AND c.enabled = 1 AND m.date >= ? AND m.date < ?`).get(fq, fromTs, toTs).n;
}

/**
 * Offers for a product: the LINE of each message that names it, with its price → cheapest first.
 */
function cheapest(q, { days = 30, limit = 40 } = {}) {
  const words = (String(q).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 6);
  if (!words.length) return { q, offers: [] };
  let res = store.search({ q, days, limit: 200, sort: 'new' });
  if (!res.rows.length && words.length > 1) res = store.search({ q, days, limit: 200, sort: 'new', mode: 'or' });
  const offers = [];
  const seen = new Set();
  for (const r of res.rows) {
    // a line can list several products ("Grok 2$ | Claude 5$"): cut it into pieces first
    const lines = String(r.text).split(/\n+/).flatMap((l) => l.split(/\s+[|•·]\s+|;\s*|,\s+(?=[A-Za-z\u0600-\u06FF])/));
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].toLowerCase();
      const hits = words.filter((w) => line.includes(w)).length;
      if (!hits || hits < Math.min(2, words.length)) continue;
      let p = store.prices(lines[i]);
      if (!p.length && lines[i + 1]) p = store.prices(lines[i + 1]);   // name on one line, price on the next
      if (!p.length) continue;
      const price = Math.min(...p.map((x) => x.usd));
      const key = `${r.chat_id}|${price}|${line.slice(0, 40)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      offers.push({ price, line: lines[i].trim().slice(0, 200), next: p.length && !store.prices(lines[i]).length ? lines[i + 1].trim().slice(0, 120) : '',
        chat: r.title, username: r.username, type: r.type, date: r.date, link: r.link, chat_id: r.chat_id, msg_id: r.msg_id });
    }
  }
  offers.sort((a, b) => a.price - b.price || b.date - a.date);
  const mine = myPrices(words);
  return { q, offers: offers.slice(0, limit), mine, scanned: res.rows.length };
}

/** The shop's own products that match these words, with their price. */
function myPrices(words) {
  if (!words.length) return [];
  try {
    const rows = db.prepare(`SELECT id, title, price, IFNULL(is_active, 1) active FROM products`).all();
    const plain = (s) => String(s || '').replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '').replace(/<[^>]+>/g, '').trim();
    return rows.filter((p) => { const t = plain(p.title).toLowerCase(); return words.every((w) => t.includes(w)); })
      .map((p) => ({ id: p.id, title: plain(p.title), price: Number(p.price) || 0, active: !!p.active })).slice(0, 8);
  } catch (_) { return []; }
}

/** Words that started showing up in the last 3 days and never before (new products / new methods). */
function newWords() {
  const t3 = now() - 3 * DAY;
  const msgs = db.prepare(`SELECT m.chat_id, m.text FROM scout_msgs m JOIN scout_chats c ON c.id = m.chat_id WHERE c.enabled = 1 AND m.date >= ? ORDER BY m.date DESC LIMIT 4000`).all(t3);
  const tally = new Map();
  const STOP = new Set(['the', 'and', 'for', 'with', 'you', 'your', 'this', 'that', 'from', 'buy', 'price', 'only', 'month', 'months', 'year', 'days', 'account', 'accounts', 'new', 'now', 'available', 'stock', 'order', 'contact', 'telegram', 'channel', 'group', 'join', 'link', 'free', 'best', 'cheap', 'sale', 'offer', 'premium', 'plus', 'pro', 'lifetime', 'private', 'shared', 'buttons', 'file']);
  for (const m of msgs) {
    const words = new Set((m.text.match(/\b[A-Z][A-Za-z0-9]{3,}(?:\s(?:Pro|Plus|Max|Ultra|AI|Premium|Business|Team|Go|One))?\b/g) || []).map((w) => w.trim()));
    for (const w of words) {
      const k = w.toLowerCase();
      if (STOP.has(k) || /^\d/.test(k)) continue;
      const e = tally.get(k) || { word: w, n: 0, chats: new Set() };
      e.n++; e.chats.add(m.chat_id); tally.set(k, e);
    }
  }
  const out = [];
  for (const e of [...tally.values()].filter((x) => x.n >= 3 && x.chats.size >= 2).sort((a, b) => b.n - a.n).slice(0, 60)) {
    if (count(e.word, 0, t3) === 0) out.push({ word: e.word, n: e.n, chats: e.chats.size });
    if (out.length >= 15) break;
  }
  return out;
}

function insights() {
  const t = now();
  const trending = [];
  for (const w of WATCH) {
    const recent = count(w, t - 3 * DAY, t + 60);
    if (!recent) continue;
    const before = count(w, t - 17 * DAY, t - 3 * DAY);
    const per3 = before / (14 / 3);
    const c = cheapest(w, { days: 14, limit: 1 });
    trending.push({ term: w, recent, before, growth: Math.round(((recent - per3) / Math.max(1, per3)) * 100), from: c.offers[0] ? c.offers[0].price : null, mine: c.mine });
  }
  trending.sort((a, b) => b.growth - a.growth || b.recent - a.recent);

  // opportunities vs my catalogue
  const opp = [];
  for (const tr of trending) {
    if (tr.from == null) continue;
    const myMin = tr.mine.filter((m) => m.active && m.price > 0).reduce((a, m) => (a == null || m.price < a ? m.price : a), null);
    if (myMin == null && tr.recent >= 3) opp.push({ kind: 'missing', term: tr.term, from: tr.from, recent: tr.recent, text: `You don't sell “${tr.term}” — ${tr.recent} posts in 3 days, seen from $${tr.from.toFixed(2)}` });
    else if (myMin != null && tr.from < myMin * 0.75) opp.push({ kind: 'cheaper', term: tr.term, from: tr.from, mine: myMin, text: `“${tr.term}” offered at $${tr.from.toFixed(2)} — you sell from $${myMin.toFixed(2)} (margin $${(myMin - tr.from).toFixed(2)})` });
  }

  const methods = store.search({ q: 'method طريقة trick tutorial guide شرح new جديد', mode: 'or', days: 7, sort: 'new', limit: 12 }).rows;
  return { trending: trending.slice(0, 15), opportunities: opp.slice(0, 15), fresh: newWords(), methods, stats: store.stats() };
}

module.exports = { cheapest, insights, newWords, myPrices, WATCH };
