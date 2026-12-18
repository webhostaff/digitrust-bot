'use strict';
/**
 * 🔭 Scout "Ask" — a question in any language → the right messages are found
 * in the index (and live in Telegram's own search) → the AI answers ONLY from
 * them, with numbered sources the dashboard turns into links.
 *
 * AI: the free Gemini key first (GEMINI_API_KEY), then OpenAI, then Claude.
 * Without any AI it still answers with the best matches + cheapest prices.
 */
const axios = require('axios');
const store = require('./store');
const analyze = require('./analyze');

const KEYS = () => ({ gemini: process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY || '', openai: process.env.OPENAI_API_KEY || '', anthropic: process.env.ANTHROPIC_API_KEY || '' });
const dead = {};

async function llm(system, user, { json = false, timeout = 25000 } = {}) {
  const k = KEYS();
  const order = ['gemini', 'openai', 'anthropic'].filter((p) => k[p] && !(dead[p] > Date.now()));
  let lastErr = 'no AI key (add a free GEMINI_API_KEY in Railway)';
  for (const p of order) {
    try {
      if (p === 'gemini') {
        for (const model of [process.env.SCOUT_GEMINI_MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(Boolean)) {
          try {
            const gen = { temperature: 0.2, maxOutputTokens: 1500, thinkingConfig: { thinkingBudget: 0 } };
            if (json) gen.responseMimeType = 'application/json';
            const r = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
              systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: gen,
            }, { headers: { 'x-goog-api-key': k.gemini, 'content-type': 'application/json' }, timeout });
            const out = ((r.data.candidates || [])[0]?.content?.parts || []).map((x) => x.text || '').join('');
            if (out) return { text: out, provider: `Gemini (${model})` };
          } catch (e) {
            const st = e.response?.status;
            if (st === 503 || st === 500 || st === 404 || e.code === 'ECONNABORTED') { lastErr = `gemini ${model}: ${st || 'timeout'}`; continue; }
            throw e;
          }
        }
        continue;
      }
      if (p === 'openai') {
        const r = await axios.post('https://api.openai.com/v1/chat/completions', {
          model: process.env.SCOUT_OPENAI_MODEL || 'gpt-4o-mini', temperature: 0.2, max_tokens: 1500,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }], ...(json ? { response_format: { type: 'json_object' } } : {}),
        }, { headers: { Authorization: `Bearer ${k.openai}` }, timeout });
        return { text: r.data.choices?.[0]?.message?.content || '', provider: 'OpenAI' };
      }
      const r = await axios.post('https://api.anthropic.com/v1/messages', {
        model: process.env.SCOUT_CLAUDE_MODEL || 'claude-sonnet-4-6', max_tokens: 1500, system, messages: [{ role: 'user', content: user }],
      }, { headers: { 'x-api-key': k.anthropic, 'anthropic-version': '2023-06-01' }, timeout });
      return { text: (r.data.content || []).map((c) => c.text || '').join(''), provider: 'Claude' };
    } catch (e) {
      const d = e.response && e.response.data;
      lastErr = `${p}: ${(d && d.error && (d.error.message || d.error.type)) || e.message}`.slice(0, 200);
      if (/quota|billing|credit|insufficient/i.test(lastErr) || [401, 403, 429].includes(e.response?.status)) dead[p] = Date.now() + 10 * 60000;
    }
  }
  const err = new Error(lastErr); err.noAi = true; throw err;
}

/** Live: Telegram's own global search over everything the account can see (not only what is indexed). */
async function liveSearch(q, limit = 40) {
  try {
    const g = require('../autoPoster/gram');
    if (!g.configured()) return [];
    const cl = await g.ensure();
    const { Api } = require('telegram');
    const r = await cl.invoke(new Api.messages.SearchGlobal({
      q: String(q).slice(0, 100), filter: new Api.InputMessagesFilterEmpty(), minDate: 0, maxDate: 0,
      offsetRate: 0, offsetPeer: new Api.InputPeerEmpty(), offsetId: 0, limit,
    }));
    const names = new Map();
    for (const c of r.chats || []) names.set(String(c.id), { title: c.title, username: c.username, type: c.broadcast ? 'channel' : 'group', ch: c.className === 'Channel' });
    for (const u of r.users || []) names.set(String(u.id), { title: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username, username: u.username, type: u.bot ? 'bot' : 'private' });
    const sync = require('./sync');
    return (r.messages || []).filter((m) => m.className === 'Message').map((m) => {
      const p = m.peerId || {};
      const id = String(p.channelId || p.chatId || p.userId || '');
      const n = names.get(id) || { title: id, type: 'other' };
      const text = sync.textOf(m);
      const link = n.username ? (n.type === 'channel' || n.type === 'group' ? `https://t.me/${n.username}/${m.id}` : `https://t.me/${n.username}`) : (n.ch ? `https://t.me/c/${id}/${m.id}` : '');
      return { chat_id: id, msg_id: Number(m.id), date: Number(m.date), text, title: n.title, username: n.username, type: n.type, link, price: store.minPrice(text), live: true };
    }).filter((x) => x.text);
  } catch (_) { return []; }
}

const SYSTEM = `You are "Scout", a sharp market analyst for DIGITRUST, a shop that resells digital products (AI subscriptions, streaming, software accounts, VPNs, gift cards …) on Telegram.
You get the owner's QUESTION and numbered MESSAGES from the Telegram channels, groups, bots and private chats of his own account.

Answer ONLY from those messages. Never invent a price, a seller, a product or a method.
- Be concrete: product, price (USD), who offers it [n], when. Compare prices; say which is the cheapest and by how much.
- When useful, say what he could buy and resell, and the margin versus "MY SHOP PRICES" when given.
- New methods / ideas: summarise what the method is and where it was posted [n]. Do not give step-by-step instructions for anything illegal or for bypassing payments / accounts; just name and flag it as risky.
- Cite every fact with its number like [3] or [2][7].
- If the messages do not answer, say so clearly and suggest 2-3 better searches.
- Write in the language of the question (Arabic / Tunisian → Arabic; English → English). Short sections, bullet points, no filler.`;

function keywords(q) {
  const STOP = new Set(['what', 'where', 'which', 'who', 'when', 'how', 'the', 'and', 'for', 'is', 'are', 'can', 'find', 'me', 'cheapest', 'cheap', 'best', 'new', 'price', 'prices', 'buy', 'sell', 'resell', 'any', 'some', 'there',
    'ما', 'ماهو', 'وين', 'اين', 'أين', 'شنوة', 'شنية', 'اشنوة', 'ارخص', 'أرخص', 'افضل', 'أفضل', 'سعر', 'اسعار', 'أسعار', 'نلقى', 'نشري', 'هل', 'في', 'من', 'على', 'عن', 'الي', 'اللي', 'متاع', 'جديد', 'جديدة', 'طرق', 'طريقة', 'منتوجات', 'منتجات', 'باش']);
  return [...new Set((String(q).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter((w) => !STOP.has(w)))].slice(0, 8);
}

async function ask(question, { live = true, days = 60 } = {}) {
  const q = String(question || '').trim().slice(0, 500);
  if (!q) throw new Error('empty question');
  const words = keywords(q);
  let pool = [];
  if (words.length) {
    const kq = words.join(' ');
    pool = store.search({ q: kq, days, limit: 40, sort: 'best' }).rows;
    if (pool.length < 12) pool = pool.concat(store.search({ q: kq, days, limit: 40, sort: 'best', mode: 'or' }).rows);
  }
  if (/new|جديد|trend|ترند|idea|فكرة|افكار|أفكار|method|طريق/i.test(q) || !words.length) pool = pool.concat(store.search({ days: 7, limit: 30, sort: 'new', priced: !/method|طريق/i.test(q) }).rows);
  if (live && words.length) pool = pool.concat(await liveSearch(words.join(' '), 30));
  // dedupe, keep the newest 45
  const seen = new Set();
  pool = pool.filter((m) => { const k = `${m.chat_id}|${m.msg_id}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.date - a.date).slice(0, 45);

  const offers = words.length ? analyze.cheapest(words.join(' '), { days, limit: 10 }) : { offers: [], mine: [] };
  const sources = pool.map((m, i) => ({ n: i + 1, title: m.title, username: m.username, type: m.type, date: m.date, link: m.link, price: m.price, text: String(m.text).slice(0, 600) }));
  const ctx = sources.map((s) => `[${s.n}] ${s.type} "${s.title}"${s.username ? ` @${s.username}` : ''} · ${new Date(s.date * 1000).toISOString().slice(0, 10)}${s.price != null ? ` · lowest price in it $${s.price}` : ''}\n${s.text}`).join('\n\n');
  const mine = offers.mine && offers.mine.length ? `MY SHOP PRICES:\n${offers.mine.map((m) => `- ${m.title}: $${m.price}${m.active ? '' : ' (hidden)'}`).join('\n')}\n\n` : '';

  let answer = '', provider = '', aiError = '';
  if (sources.length) {
    try {
      const r = await llm(SYSTEM, `QUESTION: ${q}\n\n${mine}MESSAGES:\n${ctx}`);
      answer = r.text.trim(); provider = r.provider;
    } catch (e) { aiError = e.message; }
  } else {
    answer = '';
  }
  try { require('../../database/db').prepare('INSERT INTO scout_asks (q, answer) VALUES (?, ?)').run(q, answer.slice(0, 8000)); } catch (_) {}
  return { q, words, answer, provider, aiError, sources, offers: offers.offers, mine: offers.mine };
}

module.exports = { ask, llm, liveSearch, keywords, SYSTEM };
