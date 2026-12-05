'use strict';
/**
 * Auto-Poster ad generator — a faithful JS port of POOST's ads.py.
 *
 * An AD is a ready-to-copy text listing many products with prices, best sellers
 * first (🔥), each with its own premium emoji when saved, ending with the store
 * bot @name (or "Check Bio: @handle"). generateAd returns { text, entities }
 * where entities = [[utf16Offset, utf16Length, docId], …] so premium emojis
 * survive when the text is sent from a Premium account.
 */
const content = require('./content');

const HEAD = {
  en: ['🔥 Best sellers — in stock now', '💎 Premium accounts, best prices', '🛒 Fresh stock today', '⚡️ Instant delivery — pick yours', '🎯 Hot deals of the day', '✨ Top picks this week', '🚀 Everything you need, one bot'],
  ar: ['🔥 الأكثر مبيعاً — متوفر الآن', '💎 حسابات بريميوم بأفضل الأسعار', '🛒 ستوك جديد اليوم', '⚡️ تسليم فوري — اختر منتجك', '🎯 عروض اليوم', '✨ أفضل الاختيارات هذا الأسبوع', '🚀 كل ما تحتاجه في بوت واحد'],
};
const TAG = {
  en: ['✅ Instant delivery · 💳 Crypto / Binance Pay', '🔒 Private accounts · ⚡️ Automatic delivery', '💬 Support 24/7 · ✅ Warranty', '🚀 Order in 30 seconds', ''],
  ar: ['✅ تسليم فوري · 💳 الدفع بالكريبتو / Binance Pay', '🔒 حسابات خاصة · ⚡️ تسليم تلقائي', '💬 دعم 24/7 · ✅ ضمان', '🚀 اطلب في 30 ثانية', ''],
};
const SEC_BEST = { en: ['🔥 Best sellers', '🏆 Most wanted', '⭐ Top sellers'], ar: ['🔥 الأكثر مبيعاً', '🏆 الأكثر طلباً', '⭐ الأفضل مبيعاً'] };
const SEC_MORE = { en: ['📦 Also available', '➕ More in stock', '🛍 And also'], ar: ['📦 متوفر أيضاً', '➕ المزيد في الستوك', '🛍 وأيضاً'] };
const FOOT_BOT = { en: ['🤖 Order: {b}', '🛒 Buy now: {b}', '👉 {b}', '📲 Open the bot: {b}', '🛍 Shop here: {b}'], ar: ['🤖 اطلب من: {b}', '🛒 اشترِ الآن: {b}', '👉 {b}', '📲 افتح البوت: {b}', '🛍 تسوّق من: {b}'] };
const FOOT_BIO = { en: ['Check Bio: {h}', '👉 Check Bio: {h}', '📩 Check Bio: {h}', '🔗 Check Bio: {h}'], ar: ['Check Bio: {h}', '👉 Check Bio: {h}', '📩 Check Bio: {h}', '🔗 Check Bio: {h}'] };
const SEP = [' · ', ' ➜ ', ': ', ' | ', ' = '];
const HOT = ' 🔥';
const LAYOUTS_BEST = ['list', 'compact'];
const LAYOUTS_MOST = ['list', 'sections', 'compact', 'sections'];
const HARD_CAP = 4000;

function u16(s) { return Buffer.from(String(s), 'utf16le').length / 2; }
function fmt(tpl, map) { return tpl.replace(/\{(\w)\}/g, (_, k) => map[k] != null ? map[k] : ''); }

// One product → tokens: a token is a string, or ['E', char, docId] for a premium emoji.
function item(p, aliases, premium, hot, sep) {
  const name = content.shortName(p.title, aliases);
  if (!name) return null;
  const pe = content.premiumIcon(p, premium);
  const icon = pe ? [['E', pe.ch, pe.doc]] : [content.iconFor(p.title)];
  return icon.concat([` ${name}${sep}${content.money(p.price)}${hot ? HOT : ''}`]);
}

// lines: list of token-lists (or plain strings) → { text, entities }.
function render(lines) {
  const out = [], ents = [];
  let pos = 0;
  for (const line of lines) {
    const toks = typeof line === 'string' ? [line] : line;
    const buf = [];
    for (const t of toks) {
      if (Array.isArray(t)) { ents.push([pos + u16(buf.join('')), u16(t[1]), t[2]]); buf.push(t[1]); }
      else buf.push(t);
    }
    const s = buf.join('');
    out.push(s);
    pos += u16(s) + 1;   // + the "\n"
  }
  return { text: out.join('\n'), entities: ents };
}

function body(layout, items, bestN, rng, lang) {
  if (layout === 'sections' && items.length > bestN + 1) {
    return [content.choice(rng, SEC_BEST[lang])].concat(items.slice(0, bestN)).concat(['', content.choice(rng, SEC_MORE[lang])]).concat(items.slice(bestN));
  }
  if (layout === 'compact') {
    const out = [];
    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      let line = pair[0].slice();
      if (pair.length > 1) line = line.concat(['   ']).concat(pair[1]);
      out.push(line);
    }
    return out;
  }
  return items.slice();
}

function generateAd(products, { style = 'bot', scope = 'most', maxLen = 0, handle = '', bot = '', aliases = null, premium = null, rng = Math.random, lang = 'en', bestN = 3, avoid = null } = {}) {
  lang = HEAD[lang] ? lang : 'en';
  const pool = (scope === 'best' ? products.slice(0, 5) : products.slice(0, 40));
  if (!pool.length) return { text: '', entities: [] };
  const limit = maxLen ? Math.min(maxLen, HARD_CAP) : HARD_CAP;
  const avoidSet = avoid || new Set();
  let result = { text: '', entities: [] };
  for (let attempt = 0; attempt < 25; attempt++) {
    const sep = content.choice(rng, SEP);
    const layout = content.choice(rng, scope === 'best' ? LAYOUTS_BEST : LAYOUTS_MOST);
    let chosen;
    if (scope === 'best') { chosen = pool.slice(); if (rng() < 0.4) content.shuffle(rng, chosen); }
    else {
      const top = pool.slice(0, bestN); let rest = pool.slice(bestN);
      if (rng() < 0.5) content.shuffle(rng, rest);
      chosen = top.concat(rest);
    }
    const topSet = new Set(pool.slice(0, bestN));
    const items = [];
    for (const p of chosen) {
      const it = item(p, aliases, premium, scope === 'most' && topSet.has(p) && layout !== 'sections', sep);
      if (it) items.push(it);
    }
    const header = content.choice(rng, HEAD[lang]);
    const tag = content.choice(rng, TAG[lang]);
    const foot = style === 'bio' ? fmt(content.choice(rng, FOOT_BIO[lang]), { h: handle || '@support' })
      : fmt(content.choice(rng, FOOT_BOT[lang]), { b: bot || '@bot' });
    let withTag = Boolean(tag) && style !== 'bio';
    let text = '', ents = [], n = items.length;
    while (n >= 1) {
      const b = body(layout, items.slice(0, n), bestN, rng, lang);
      const lines = (header ? [header, ''] : []).concat(b).concat(withTag ? ['', tag] : []).concat(['', foot]);
      ({ text, entities: ents } = render(lines));
      if (text.length <= limit) break;
      if (withTag && n <= 6) { withTag = false; continue; }
      n -= n <= 8 ? 1 : Math.max(1, Math.floor(n / 10));
    }
    if (n < 1 || text.length > limit) { text = foot.slice(0, limit); ents = []; }
    if (text && !avoidSet.has(text)) return { text, entities: ents };
    if (!result.text) result = { text, entities: ents };
  }
  return result;
}

function generateMany(products, count, opts = {}) {
  const seen = new Set(), out = [];
  const n = Math.max(1, Math.min(count, 100));
  for (let i = 0; i < n; i++) {
    const { text, entities } = generateAd(products, { ...opts, avoid: seen });
    if (!text) break;
    seen.add(text);
    out.push({ text, entities });
  }
  return out;
}

module.exports = { generateAd, generateMany, u16 };
