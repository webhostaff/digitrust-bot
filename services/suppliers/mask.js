'use strict';
/**
 * 🙈 Never show a supplier to my customers.
 *
 * Words hidden for a supplier: its name in my panel, its website (canboso.com,
 * canboso), and the owner's own list (their bot @handle, brand, support…).
 * clean() removes from a text every link, @handle and word containing one of
 * them, then drops lines left empty or left as a bare label ("Support:", "Shop:").
 * E-mail addresses and the account lines themselves are kept intact (an account
 * must keep working) — except a line that is only a link/handle to the supplier.
 */
const store = require('./store');

function hostWords(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    const parts = h.split('.');
    return [h, parts.length > 1 ? parts[parts.length - 2] : h];
  } catch (_) { return []; }
}

function wordsFor(l) {
  if (!l) return [];
  let custom = [];
  try { custom = JSON.parse(l.hide_words || '[]'); } catch (_) { custom = []; }
  const extra = custom.flatMap((w) => (/\.[a-z]{2,}$/i.test(String(w)) ? hostWords(`https://${String(w).replace(/^https?:\/\//, '')}`) : []));
  const all = [l.name, ...hostWords(l.base_url), ...custom, ...extra].map((w) => String(w || '').trim().replace(/^@/, '').toLowerCase()).filter((w) => w.length >= 3);
  return [...new Set(all)];
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LABEL_ONLY = /^[\s\-–—•*·:|>()[\]"'`.,!?🔗👉➡️📩📞💬🛒🏪🌐✅❗️⚠️]*((support|contact|admin|owner|shop|store|website|site|channel|group|bot|telegram|tg|link|buy|order|from|by|seller|supplier|liên hệ|hỗ trợ)\s*[:\-–—]?\s*)*[\s\-–—•*·:|>()[\]"'`.,!?🔗👉➡️📩📞💬🛒🏪🌐✅❗️⚠️]*$/i;

// Words that carry no information once the supplier's name/link is gone ("Contact for help", "Use at:")
const FILLER = new Set(['use', 'at', 'contact', 'for', 'help', 'support', 'via', 'visit', 'message', 'msg', 'dm', 'pm', 'inbox', 'chat',
  'us', 'admin', 'here', 'link', 'go', 'to', 'our', 'the', 'please', 'pls', 'with', 'on', 'in', 'from', 'by', 'and', 'or', 'any', 'more',
  'info', 'information', 'questions', 'question', 'issues', 'problem', 'problems', 'join', 'channel', 'group', 'bot', 'telegram', 'tg',
  'website', 'site', 'web', 'shop', 'store', 'buy', 'order', 'official', 'now', 'today', 'see', 'check', 'it', 'this', 'out', 'liên', 'hệ', 'hỗ', 'trợ', 'tại']);
function onlyFiller(line) {
  const words = line.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  return words.length <= 6 && words.every((w) => FILLER.has(w));
}

/** { text, removed } — removed = how many things were taken out. */
function clean(text, words, { autoHandles = false } = {}) {
  if (!text || ((!words || !words.length) && !autoHandles)) return { text: text || '', removed: 0 };
  const W = (words && words.length ? words : ['\u0001never\u0001']).map(esc).join('|');
  const reUrl = new RegExp(`(?:https?:\\/\\/)?(?:www\\.)?[\\w.-]*(?:${W})[\\w.-]*(?:\\.[a-z]{2,})?(?:\\/[^\\s)]*)?`, 'gi');
  const reTme = new RegExp(`(?:https?:\\/\\/)?t\\.me\\/[\\w+]*(?:${W})\\w*\\S*`, 'gi');
  const reHandle = new RegExp(`@\\w*(?:${W})\\w*`, 'gi');
  const reWord = new RegExp(`\\b[\\w-]*(?:${W})[\\w-]*\\b`, 'gi');
  const reEmail = /[\w.+-]+@[\w-]+\.[\w.]+/g;
  let removed = 0;
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    // keep e-mail addresses untouched (accounts must keep working)
    const emails = [];
    let l = line.replace(reEmail, (m) => { emails.push(m); return `\u0000${emails.length - 1}\u0000`; });
    const before = l;
    if (autoHandles) {
      l = l.replace(/(?:https?:\/\/)?(?:t|telegram)\.me\/\S+/gi, () => { removed++; return ''; })
        .replace(/(^|[^\w@])@[A-Za-z]\w{3,}/g, (m, pre) => { removed++; return pre; });
    }
    l = l.replace(reTme, () => { removed++; return ''; })
      .replace(reUrl, () => { removed++; return ''; })
      .replace(reHandle, () => { removed++; return ''; })
      .replace(reWord, () => { removed++; return ''; });
    if (l !== before) {
      l = l.replace(/\(\s*\)|\[\s*\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.!?:;])/g, '$1')
        .replace(/\s+\b(at|from|by|on|via|with|in|of|to|tại|của)\b(?=\s*[,.!?:;]|\s*$)/gi, '').trim();
      if (!l || (LABEL_ONLY.test(l) && !/\u0000/.test(l)) || (onlyFiller(l) && !/\u0000/.test(l))) continue;   // nothing useful left
    }
    out.push(l.replace(/\u0000(\d+)\u0000/g, (_, i) => emails[Number(i)]));
  }
  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n').trim(), removed };
}

const optsFor = (l) => ({ autoHandles: !l || l.auto_hide === undefined || l.auto_hide === null || Number(l.auto_hide) === 1 });
const cleanFor = (linkId, text) => { const l = store.link(linkId); return clean(text, wordsFor(l), optsFor(l)); };

// Sites everybody knows: never asked about, never hidden.
const KNOWN = new Set(['google.com', 'g.co', 'gmail.com', 'youtube.com', 'openai.com', 'chatgpt.com', 'canva.com', 'microsoft.com', 'office.com',
  'apple.com', 'icloud.com', 'adobe.com', 'netflix.com', 'spotify.com', 'capcut.com', 'notion.so', 'github.com', 'figma.com', 'grammarly.com',
  'anthropic.com', 'claude.ai', 'x.ai', 'grok.com', 'perplexity.ai', 'midjourney.com', 'duolingo.com', 'coursera.org', 'udemy.com', 'binance.com',
  'facebook.com', 'instagram.com', 'tiktok.com', 'whatsapp.com', 'discord.com', 'zoom.us', 'dropbox.com', 'yahoo.com', 'outlook.com', 'hotmail.com']);
function baseDomain(h) { const p = h.split('.'); return p.slice(-2).join('.'); }

/** Websites in their products that I have not decided about yet → [{ host, n }] (most frequent first). */
function newDomains(l, products) {
  const decided = new Set([...wordsFor(l), ...(() => { try { return JSON.parse(l.keep_words || '[]'); } catch (_) { return []; } })(),
    ...(() => { try { return JSON.parse(l.asked_domains || '[]'); } catch (_) { return []; } })()].map((w) => String(w).toLowerCase()));
  const count = new Map();
  for (const p of products || []) {
    const text = `${p.name || ''}\n${p.description || ''}`;
    for (const m of text.matchAll(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:\/[^\s)]*)?/gi)) {
      const host = m[1].toLowerCase().replace(/^www\./, '');
      if (/@/.test(text.slice(Math.max(0, m.index - 1), m.index))) continue;        // part of an e-mail
      if (KNOWN.has(baseDomain(host)) || /\.(png|jpg|jpeg|gif|webp)$/.test(host)) continue;
      if ([...decided].some((w) => host.includes(w))) continue;
      count.set(host, (count.get(host) || 0) + 1);
    }
  }
  return [...count].map(([host, n]) => ({ host, n })).sort((a, b) => b.n - a.n).slice(0, 8);
}

function remember(l, field, host) {
  let a = [];
  try { a = JSON.parse(l[field] || '[]'); } catch (_) { a = []; }
  if (!a.includes(host)) a.push(host);
  store.updateLink(l.id, { [field]: JSON.stringify(a.slice(-200)) });
}

module.exports = { wordsFor, clean, cleanFor, optsFor, hostWords, newDomains, remember, KNOWN };
