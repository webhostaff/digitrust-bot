'use strict';
/**
 * 📊 What already works on YouTube — measured, not guessed.
 *
 * study(query): the most-viewed Shorts of the last 90 days for a search phrase
 * (search.list order=viewCount, videoDuration=short → videos.list for the real
 * views and length). Kept 3 days per phrase (one search = 100 of the 10 000
 * daily API units).
 *
 * The report gives: top titles with views, median views, typical length, and
 * what the winning titles have in common (length, price/number, question,
 * emoji, CAPS, the most frequent words). The best titles are handed to the AI
 * as models when it writes ours — style, never copied.
 */
const db = require('../../database/db');
const yt = require('./youtube');

function init() {
  db.exec('CREATE TABLE IF NOT EXISTS yt_research (query TEXT PRIMARY KEY, json TEXT NOT NULL, at INTEGER NOT NULL)');
}

const iso = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
function seconds(d) {                       // ISO 8601 duration → seconds
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(String(d || ''));
  return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : null;
}
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const k = Math.floor(s.length / 2); return s.length % 2 ? s[k] : Math.round((s[k - 1] + s[k]) / 2); };
const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'with', 'how', 'is', 'it', 'this', 'that', 'you', 'your', 'my', 'me', 'i', 'shorts', 'short', 'get', 'free', 'vs', 'at', 'by', 'from', 'be', 'are', 'what', 'new']);

function patterns(videos) {
  const titles = videos.map((v) => v.title);
  const pct = (f) => (titles.length ? Math.round((titles.filter(f).length / titles.length) * 100) : 0);
  const words = new Map();
  for (const t of titles) {
    for (const w of new Set(t.toLowerCase().replace(/#\w+/g, ' ').split(/[^\p{L}\p{N}$]+/u).filter((x) => x.length > 2 && !STOP.has(x)))) words.set(w, (words.get(w) || 0) + 1);
  }
  return {
    titleLen: median(titles.map((t) => t.length)),
    withNumber: pct((t) => /\d/.test(t)),
    withPrice: pct((t) => /[$€£]|\bprice\b|\bcheap|\bfree\b/i.test(t)),
    question: pct((t) => /\?/.test(t)),
    emoji: pct((t) => /\p{Extended_Pictographic}/u.test(t)),
    caps: pct((t) => /\b[A-Z]{3,}\b/.test(t.replace(/\b(AI|GPT|PRO|USD|API)\b/g, ''))),
    hashtagShorts: pct((t) => /#shorts/i.test(t)),
    topWords: [...words].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w, n]) => `${w} (${n})`),
    lengthSec: median(videos.map((v) => v.seconds).filter((x) => x)),
  };
}

/** Returns the study (cached 3 days). Throws when YouTube is not connected or the API refuses. */
async function study(query, { lang = 'en', force = false } = {}) {
  init();
  const q = String(query || '').trim().toLowerCase().slice(0, 80);
  if (!q) throw new Error('nothing to search');
  const row = db.prepare('SELECT json, at FROM yt_research WHERE query=?').get(q);
  if (row && !force && Date.now() - row.at < 3 * 86400000) return JSON.parse(row.json);
  const s = await yt.get('search', {
    part: 'snippet', q, type: 'video', videoDuration: 'short', order: 'viewCount', maxResults: 25,
    publishedAfter: iso(Date.now() - 90 * 86400000), relevanceLanguage: lang, safeSearch: 'none',
  });
  const ids = (s.items || []).map((it) => it.id && it.id.videoId).filter(Boolean);
  let videos = [];
  if (ids.length) {
    const d = await yt.get('videos', { part: 'snippet,statistics,contentDetails', id: ids.join(',') });
    videos = (d.items || []).map((it) => ({
      id: it.id, title: it.snippet.title, channel: it.snippet.channelTitle, published: it.snippet.publishedAt,
      views: Number((it.statistics || {}).viewCount || 0), likes: Number((it.statistics || {}).likeCount || 0),
      seconds: seconds((it.contentDetails || {}).duration),
    })).filter((v) => v.seconds === null || v.seconds <= 180).sort((a, b) => b.views - a.views);
  }
  const out = { query: q, at: Date.now(), count: videos.length, medianViews: median(videos.map((v) => v.views)), top: videos.slice(0, 12), patterns: patterns(videos) };
  db.prepare('INSERT INTO yt_research(query, json, at) VALUES(?,?,?) ON CONFLICT(query) DO UPDATE SET json=excluded.json, at=excluded.at').run(q, JSON.stringify(out), Date.now());
  return out;
}

/** A study already in the cache (no API call), or null. */
function cached(query) {
  init();
  const r = db.prepare('SELECT json FROM yt_research WHERE query=?').get(String(query || '').trim().toLowerCase().slice(0, 80));
  return r ? JSON.parse(r.json) : null;
}

/** The search phrase for a product: its main words, without durations and noise. */
function phraseFor(title) {
  return String(title || '').replace(/[\[(].*?[\])]/g, ' ').replace(/\b(\d+\s*(month|months|year|years|day|days|m|y)|lifetime|account|private|shared|link|warranty|full|access|official|subscription)\b/gi, ' ')
    .replace(/[^\p{L}\p{N}+ ]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ').toLowerCase();
}

const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

function report(st) {
  const p = st.patterns;
  return [
    `📊 <b>What works on YouTube for “${st.query}”</b> (top Shorts, last 90 days)`,
    st.count ? `${st.count} shorts · median <b>${fmt(st.medianViews)}</b> views · typical length <b>${p.lengthSec || '?'} s</b>` : 'No shorts found for this phrase.',
    '',
    ...st.top.slice(0, 8).map((v, i) => `${i + 1}. <b>${fmt(v.views)}</b> · ${v.seconds || '?'}s · ${v.title.replace(/[<>&]/g, '')}`),
    '',
    st.count ? '<b>What the winners have in common</b>' : '',
    st.count ? `• title ≈ ${p.titleLen} characters · ${p.withNumber}% with a number · ${p.withPrice}% talk price/free/cheap` : '',
    st.count ? `• ${p.question}% ask a question · ${p.emoji}% use an emoji · ${p.caps}% have a CAPS word · ${p.hashtagShorts}% #shorts` : '',
    st.count && p.topWords.length ? `• most used words: ${p.topWords.join(', ')}` : '',
  ].filter((x) => x !== '').join('\n');
}

/** The models handed to the AI (title + views). */
function examples(st, n = 8) {
  return (st && st.top ? st.top.slice(0, n) : []).map((v) => `${v.title} — ${fmt(v.views)} views`);
}

module.exports = { init, study, cached, phraseFor, report, examples, patterns, seconds };
