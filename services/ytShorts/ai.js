'use strict';
/**
 * YouTube Shorts — the AI part.
 *
 *  keywords(product, lang)        what people really type in YouTube search
 *                                  (YouTube's own autocomplete; unofficial, so a
 *                                  failure just means "no suggestions")
 *  metadata(products, opts)       hook, on-screen lines, SEO title, description,
 *                                  tags, hashtags, comment, image prompts (JSON)
 *  images(prompts, opts)          AI backgrounds (OpenAI image API), PNG buffers
 *
 * Every step has a fallback so a short is still made without a key:
 * template text and plain gradient backgrounds.
 */
const axios = require('axios');

// V168.18: use the OpenAI key set from the website (DB) first; the Railway env var is only a fallback.
const OPENAI_KEY = () => { try { return String(require('../agentMemory').getState('ai_openai_key', '') || '').trim() || process.env.OPENAI_API_KEY || ''; } catch (_) { return process.env.OPENAI_API_KEY || ''; } };
const LANG_NAME = { en: 'English', ar: 'Arabic', fr: 'French', es: 'Spanish' };

// ── small helpers ────────────────────────────────────────────────────────────
const clean = (s) => String(s == null ? '' : s).replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '').replace(/[<>]/g, '').replace(/\s+\n/g, '\n').trim();
const money = (v) => {
  const n = Number(v) || 0;
  return '$' + (n >= 100 ? n.toFixed(0) : n.toFixed(2).replace(/\.00$/, ''));
};
/** Latin-only, short — the on-video text uses a Latin font. */
const latin = (s, max) => String(s || '').replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

// ── 1) keyword discovery ─────────────────────────────────────────────────────
async function suggest(q, lang) {
  try {
    const r = await axios.get('https://suggestqueries.google.com/complete/search', {
      params: { client: 'firefox', ds: 'yt', hl: lang || 'en', q }, timeout: 6000,
    });
    const data = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    return Array.isArray(data && data[1]) ? data[1].map(String) : [];
  } catch (_) { return []; }
}

/** Real search phrases around the product name, most specific first. */
async function keywords(product, lang = 'en') {
  const base = latin(product.title, 60).toLowerCase().replace(/[^a-z0-9 +.-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!base) return [];
  const head = base.split(' ').slice(0, 3).join(' ');
  const seeds = [head, `${head} cheap`, `${head} price`, `how to get ${head}`, `${head} subscription`];
  const seen = new Set(); const out = [];
  for (const s of seeds) {
    for (const k of await suggest(s, lang)) {
      const key = k.toLowerCase().trim();
      if (key && !seen.has(key)) { seen.add(key); out.push(k); }
    }
    if (out.length >= 20) break;
  }
  return out.slice(0, 20);
}

// ── 2) text model (OpenAI chat, JSON) ────────────────────────────────────────
let workingTextModel = null;
function textChain() {
  const pins = [process.env.YT_TEXT_MODEL, process.env.AGENT_MODEL_FAST, process.env.AGENT_MODEL]
    .map((x) => String(x || '').trim()).filter((m) => m && !/^claude/i.test(m));
  return [...new Set([...(workingTextModel ? [workingTextModel] : []), ...pins, 'gpt-6-luna', 'gpt-5.6-luna', 'gpt-4o-mini'])];
}
const modelMissing = (e) => {
  const st = e.response && e.response.status;
  const msg = JSON.stringify((e.response && e.response.data) || e.message || '');
  // 403 = this key may not use this model (e.g. "organization must be verified") → try the next one
  return st === 404 || st === 403 || (st === 400 && /model/i.test(msg));
};

async function chatJson(system, user) {
  let last = null;
  for (const model of textChain()) {
    try {
      const r = await axios.post('https://api.openai.com/v1/chat/completions', {
        model, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }, { headers: { Authorization: `Bearer ${OPENAI_KEY()}` }, timeout: 90000 });
      workingTextModel = model;
      return JSON.parse(r.data.choices[0].message.content);
    } catch (e) {
      last = e;
      if (!modelMissing(e)) break;
    }
  }
  throw last || new Error('no text model');
}

function productFacts(products) {
  return products.map((p, i) => [
    `Product ${i + 1}: ${p.title}`,
    `Exact price: ${money(p.price)} (never change it)`,
    p.warranty ? `Warranty: ${p.warranty}` : '',
    p.description ? `Shop description: ${p.description.replace(/<[^>]+>/g, ' ').slice(0, 400)}` : '',
  ].filter(Boolean).join('\n')).join('\n\n');
}

// Facts that are true for every product of this shop (safe to use as benefits).
const SHOP_FACTS = [
  'ordered inside a Telegram bot, 24/7',
  'delivered automatically in the Telegram chat after payment',
  'pay with the bot wallet or USDT crypto',
  'support available in Telegram',
];

const up = (s, max) => latin(s, max).toUpperCase();

/** On-screen text + metadata without AI (no key / AI failed). */
function fallbackMeta(products, { link, keywords: kw = [], images = 3 }) {
  const p = products[0];
  const name = latin(p.title, 40) || 'Digital deal';
  const short = up(name.split(/\s+[-–—|(]/)[0], 22);
  const multi = products.length > 1;
  const title = multi
    ? `${short} & more: today's best digital deals #shorts`.slice(0, 100)
    : `${name} for ${money(p.price)} - how to get it fast #shorts`;
  return {
    hook: multi ? { top: 'STOP OVERPAYING', highlight: 'TOP 3 DEALS TODAY' } : { top: `${short}`, highlight: `ONLY ${money(p.price)}` },
    product_label: short,
    benefits: ['INSTANT DELIVERY', 'ORDER IN TELEGRAM'],
    cta: { top: 'GET IT NOW', bottom: 'LINK ON MY CHANNEL' },
    title,
    tags: [...kw, name, `${name} price`, `cheap ${name}`, 'digital subscription', 'telegram bot shop'],
    hashtags: ['#shorts', '#deals', '#digitalproducts'],
    description: [
      `👉 Order here: ${link}`,
      '',
      multi ? 'Today\'s best digital deals, delivered in Telegram.' : `${name} for only ${money(p.price)}, delivered in Telegram.`,
      '',
      ...products.map((x) => `✅ ${x.title} — ${money(x.price)}`),
      '',
      '🛒 How to order:',
      '1. Open the bot with the link above',
      '2. Choose the product and pay (wallet or USDT)',
      '3. Receive it automatically in the chat',
    ].join('\n'),
    comment: `🔗 Order here: ${link}\n💬 Questions? Ask the bot's support.`,
    visuals: Array.from({ length: images }, () => ({})),
  };
}

const COPY_SYSTEM = `You are a senior short-form video copywriter and YouTube SEO specialist.
You write for a digital-products shop that sells through a Telegram bot. Your copy is punchy, premium and HONEST.

HARD RULES
- Use ONLY the facts, product names and exact prices given. Never invent features, durations, discounts, "official", "free", "lifetime", "100%".
- On-screen text: ENGLISH, UPPERCASE, plain ASCII (no emoji, no accents), very short, readable in 1 second.
- No clickbait the video does not deliver. No medical, financial or legal claims.

ON-SCREEN COPY (the video is 5 scenes: hook, product+price, benefit, benefit, call to action)
- hook.top (max 18 chars) + hook.highlight (max 18 chars): a scroll-stopper using ONE formula:
  pattern interrupt ("STOP PAYING FULL PRICE"), price shock ("CHATGPT PLUS" / "ONLY $5"),
  curiosity ("NOBODY TELLS YOU THIS"), direct question ("STILL PAYING $20?" only if true vs the official price you KNOW).
  hook.highlight is the punchline and carries the price when possible.
- product_label (max 22 chars): the clean product name viewers recognise.
- benefits: exactly 2 lines, max 22 chars each, concrete and true (from the facts or shop facts), e.g. "INSTANT DELIVERY", "PAY WITH USDT".
- cta.top (max 18) e.g. "GET IT NOW", cta.bottom (max 22) e.g. "LINK ON MY CHANNEL" (Shorts description links are not clickable).

YOUTUBE SEO
- title_options: 5 different titles, each max 60 characters (without #shorts), each starting with the main search phrase exactly as people type it, then a hook. Use different angles:
  price shock ("CapCut Pro for $2.10? Here's How"), curiosity ("CapCut Pro Cheaper Than You Think"),
  urgency ("CapCut Pro Deal Today Only While Stock Lasts" ONLY if stock is limited), how-to ("How to Get CapCut Pro for $2.10"),
  benefit ("CapCut Pro Unlocked in 2 Minutes"). Title Case, max one emoji, no ALL CAPS words except the product's own.
- title: the option you predict gets the highest click-through rate (copy it exactly) + " #shorts".
- description (700-1300 chars), this exact structure:
  line 1: "👉 " + call to action with the Telegram @handle + "(clickable link on my channel page)" + the bot link
  blank line, 2 sentences: what it is + the exact price + delivered in Telegram (keyword in the first sentence)
  blank line, 3-4 benefit bullets starting with ✅ (true facts only)
  blank line, "🛒 How to order:" then 3 numbered steps (open the bot, choose and pay, receive in the chat)
  blank line, one natural sentence that uses 2-3 other search phrases
  last line: 3-5 hashtags
- tags: 12-15 search phrases, most specific first, mix the given search suggestions with name variants (no hashtags).
- hashtags: 3-5, first is #shorts, then product/category tags.
- comment: friendly, 2 short lines: search the @handle in Telegram (or tap my channel name for the link), invites questions.

VISUALS
- visuals: one object per image {subject, setting, props, mood}, each field one vivid phrase describing a SCENE for an ad image.
  Image 1 = hero object, image 2 = the product in use (hands only, no faces), image 3 = metaphor of the benefit, image 4 = celebratory reveal.
  Never mention text, logos, brand names, UI screenshots or real people.

Return ONE JSON object with keys: hook{top,highlight}, product_label, title_options[5], benefits[2], cta{top,bottom}, title, description, tags[], hashtags[], comment, visuals[].`;

async function metadata(products, { lang = 'en', link, keywords: kw = [], images = 3, extraFacts = '', examples = [], handle = '' } = {}) {
  const fb = fallbackMeta(products, { link, keywords: kw, images });
  if (!OPENAI_KEY()) return { ...fb, source: 'template' };
  const L = LANG_NAME[lang] || 'English';
  const user = [
    productFacts(products),
    '',
    `Shop facts (true for every product): ${SHOP_FACTS.join('; ')}.`,
    extraFacts ? `About this short: ${extraFacts}` : '',
    examples.length ? `The most-viewed YouTube Shorts on this topic right now (title — views). Learn what makes them work (wording, length, angle) and write titles in that winning style for OUR product and price — never copy one:\n${examples.map((e) => `- ${e}`).join('\n')}` : '',
    handle ? `Our Telegram bot: ${handle}. Links in YouTube Shorts descriptions and comments are NOT clickable: always give the @handle to search in Telegram, and say the clickable link is on our channel page.` : '',
    `Bot link: ${link}`,
    kw.length ? `Real YouTube search suggestions (use the best ones word-for-word in title/description/tags): ${kw.join(' | ')}` : 'No search suggestions available: use the phrases people most likely type.',
    products.length > 1 ? 'This short shows several products: the hook announces the deals, product_label is the first product.' : '',
    `Write title, description, tags, hashtags and comment in ${L}. On-screen copy always in English.`,
    `Give exactly ${images} visuals.`,
  ].filter(Boolean).join('\n');
  try {
    const j = await chatJson(COPY_SYSTEM, user);
    const arr = (x) => (Array.isArray(x) ? x : []);
    const hook = j.hook || {};
    const cta = j.cta || {};
    const benefits = arr(j.benefits).map((b) => up(b, 22)).filter(Boolean).slice(0, 2);
    return {
      hook: { top: up(hook.top, 18) || fb.hook.top, highlight: up(hook.highlight, 18) || fb.hook.highlight },
      product_label: up(j.product_label, 22) || fb.product_label,
      benefits: benefits.length === 2 ? benefits : fb.benefits,
      cta: { top: up(cta.top, 18) || fb.cta.top, bottom: up(cta.bottom, 22) || fb.cta.bottom },
      title: clean(j.title) || (Array.isArray(j.title_options) && clean(j.title_options[0]) ? `${clean(j.title_options[0])} #shorts` : fb.title),
      title_options: arr(j.title_options).map(clean).filter(Boolean).slice(0, 5),
      description: clean(j.description) || fb.description,
      tags: arr(j.tags).map(clean).filter(Boolean),
      hashtags: arr(j.hashtags).map((h) => clean(h).replace(/\s+/g, '')).filter((h) => /^#\S+$/.test(h)),
      comment: clean(j.comment) || fb.comment,
      visuals: Array.from({ length: images }, (_, i) => (arr(j.visuals)[i] && typeof arr(j.visuals)[i] === 'object') ? arr(j.visuals)[i] : {}),
      source: `ai:${workingTextModel}`,
    };
  } catch (e) {
    return { ...fb, source: `template (AI failed: ${errText(e)})` };
  }
}

/** YouTube's limits: title ≤100, description ≤5000, tags ≤500 chars, no < >,
 * hashtags only work when there are ≤ 60 of them, the bot link must be there. */
function finalize(meta, link) {
  let title = clean(meta.title).replace(/\s+/g, ' ');
  if (!/#shorts/i.test(title) && title.length <= 92) title += ' #shorts';
  title = title.slice(0, 100);
  let description = clean(meta.description);
  if (!description.includes(link)) description = `👉 ${link}\n\n${description}`;
  const tagsLine = (meta.hashtags || []).slice(0, 5);
  if (!tagsLine.some((h) => /#shorts/i.test(h))) tagsLine.unshift('#shorts');
  if (!tagsLine.every((h) => description.includes(h))) description += `\n\n${tagsLine.join(' ')}`;
  description = description.slice(0, 4900);
  const tags = []; let len = 0;
  for (const t of [...new Set((meta.tags || []).map((x) => clean(x).replace(/[",]/g, '').slice(0, 60)).filter(Boolean))]) {
    const cost = t.length + (t.includes(' ') ? 2 : 0) + 1;
    if (len + cost > 480) break;
    tags.push(t); len += cost;
  }
  let comment = clean(meta.comment);
  if (!comment.includes(link)) comment = `${comment}\n🔗 ${link}`.trim();
  return { ...meta, title, description, tags, comment: comment.slice(0, 900) };
}

// ── 3) images ────────────────────────────────────────────────────────────────

let workingImageModel = null;
let discovered = null;            // image models this key can use (from /v1/models), cached 6 h
let discoveredAt = 0;

/** Image models available on THIS OpenAI account (gpt-image-*, dall-e-*), newest-looking first. */
async function discoverImageModels() {
  if (discovered && Date.now() - discoveredAt < (discovered.length ? 6 * 3600000 : 10 * 60000)) return discovered;   // a failed lookup is retried after 10 min
  try {
    const r = await axios.get('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${OPENAI_KEY()}` }, timeout: 20000 });
    const ids = ((r.data && r.data.data) || []).map((m) => m.id).filter((id) => /^(gpt-image|dall-e|chatgpt-image)/i.test(id));
    ids.sort((x, y) => (/^gpt-image|^chatgpt-image/i.test(y) - /^gpt-image|^chatgpt-image/i.test(x)) || y.localeCompare(x));
    discovered = ids; discoveredAt = Date.now();
  } catch (_) { discovered = []; discoveredAt = Date.now(); }
  return discovered;
}

async function imageChain() {
  const pins = String(process.env.YT_IMAGE_MODEL || '').split(',').map((x) => x.trim()).filter(Boolean);
  const found = await discoverImageModels();
  return [...new Set([workingImageModel, ...pins, 'gpt-image-1', ...found, 'dall-e-3'].filter(Boolean))];
}

/** The body for a model: sizes and quality words differ between model families. NO response_format. */
function imageBody(model, prompt, quality, square = false) {
  const dalle = /dall-e/i.test(model);
  const body = { model, prompt: dalle ? prompt.slice(0, 3900) : prompt, n: 1, size: square ? '1024x1024' : (dalle ? '1024x1792' : '1024x1536') };
  if (quality) body.quality = dalle ? (quality === 'high' ? 'hd' : 'standard') : (['low', 'medium', 'high'].includes(quality) ? quality : 'medium');
  return body;
}

async function pickImage(r) {
  const d = r.data && r.data.data && r.data.data[0];
  if (d && d.b64_json) return Buffer.from(d.b64_json, 'base64');
  if (d && d.url) return Buffer.from((await axios.get(d.url, { responseType: 'arraybuffer', timeout: 60000 })).data);
  throw new Error('empty image answer');
}

/**
 * One request that adapts: when OpenAI says "Unknown parameter: 'x'" or rejects a
 * value (size, quality), that field is dropped/changed and the SAME model is tried
 * again (max 3 times). `send(body)` does the HTTP call.
 */
async function adaptive(body, send) {
  let b = { ...body };
  for (let i = 0; i < 4; i++) {
    try { return await send(b); }
    catch (e) {
      const st = e.response && e.response.status;
      const msg = String((e.response && e.response.data && e.response.data.error && e.response.data.error.message) || '');
      if (st !== 400 || i === 3) throw e;
      const unk = /Unknown parameter: '([\w.]+)'/i.exec(msg);
      if (unk && unk[1] in b) { delete b[unk[1]]; continue; }
      if (/size/i.test(msg) && b.size && b.size !== '1024x1024') { b = { ...b, size: '1024x1024' }; continue; }
      if (/quality/i.test(msg) && 'quality' in b) { delete b.quality; continue; }
      throw e;
    }
  }
  throw new Error('image request failed');
}

/** Tries every model of the chain; on failure the error lists what each model answered. */
async function generate(prompt, quality, { square = false } = {}) {
  const tried = [];
  for (const model of await imageChain()) {
    try {
      const buf = await adaptive(imageBody(model, prompt, quality, square), (body) =>
        axios.post('https://api.openai.com/v1/images/generations', body,
          { headers: { Authorization: `Bearer ${OPENAI_KEY()}` }, timeout: 180000, maxBodyLength: Infinity, maxContentLength: Infinity }).then(pickImage));
      workingImageModel = model;
      return buf;
    } catch (e) {
      tried.push(`${model}: ${errText(e)}`);
      const st = e.response && e.response.status;
      if (st === 401 || /billing|credits|quota|insufficient/i.test(errText(e))) break;   // the key/account itself: no other model will work
    }
  }
  const err = new Error(tried.join(' · ') || 'no image model');
  throw err;
}

const oneImage = (prompt, quality) => generate(prompt, quality);

/** Returns [{ buf | null, error }] — null means "use a gradient". */
async function images(prompts, { quality = 'high' } = {}) {
  if (!OPENAI_KEY()) return prompts.map(() => ({ buf: null, error: 'OPENAI_API_KEY not set' }));
  const out = [];
  for (const p of prompts) {           // one at a time: kinder to rate limits
    try { out.push({ buf: await oneImage(p, quality), error: null }); }
    catch (e) { out.push({ buf: null, error: errText(e) }); }
  }
  return out;
}

/**
 * The poster thumbnail. With a reference image (the product's shop picture) it
 * uses the image EDIT endpoint so the real logo is reproduced; otherwise a
 * plain generation. Returns a Buffer, or throws.
 */
async function poster(prompt, { ref = null, quality = 'high' } = {}) {
  if (!OPENAI_KEY()) throw new Error('OPENAI_API_KEY not set');
  const q = ['low', 'medium', 'high'].includes(quality) ? quality : 'high';
  const headers = { Authorization: `Bearer ${OPENAI_KEY()}` };
  const big = { timeout: 240000, maxBodyLength: Infinity, maxContentLength: Infinity };
  const tried = [];
  if (ref) {
    const models = [...new Set([process.env.YT_POSTER_MODEL, workingImageModel, ...(await imageChain())].map((m) => String(m || '').trim())
      .filter((m) => m && !/dall-e/i.test(m)))];
    for (const model of models) {
      try {
        return await adaptive({ model, prompt, size: '1024x1536', quality: q }, (body) => {
          const form = new FormData();
          for (const [k, v] of Object.entries(body)) form.append(k, String(v));
          const jpg = ref[0] === 0xFF && ref[1] === 0xD8;
          form.append('image[]', new Blob([ref], { type: jpg ? 'image/jpeg' : 'image/png' }), jpg ? 'product.jpg' : 'product.png');
          return axios.post('https://api.openai.com/v1/images/edits', form, { headers, ...big }).then(pickImage);
        });
      } catch (e) {
        tried.push(`${model} (with logo): ${errText(e)}`);
        if (/billing|credits|quota|insufficient/i.test(errText(e))) throw new Error(tried.join(' · '));
      }
    }
  }
  try { return await generate(prompt, q); }
  catch (e) { throw new Error([...tried, e.message].join(' · ')); }
}

/** 🩺 A tiny real test of the keys: one short text call and one small image (same path as the shorts). */
async function selfTest() {
  const out = { text: null, image: null, models: [] };
  if (!OPENAI_KEY()) return { text: 'OPENAI_API_KEY not set', image: 'OPENAI_API_KEY not set', models: [] };
  try { await chatJson('Return {"ok":true} as JSON.', 'ping'); out.text = `✅ ${workingTextModel}`; } catch (e) { out.text = `❌ ${errText(e)}`; }
  out.models = await discoverImageModels();
  try { await generate('a small blue circle on a white background', 'low', { square: true }); out.image = `✅ ${workingImageModel}`; }
  catch (e) { out.image = `❌ ${e.message}`; }
  return out;
}

function errText(e) {
  const d = e && e.response && e.response.data;
  const m = (d && d.error && (d.error.message || d.error.code)) || (e && e.message) || String(e);
  return String(m).slice(0, 180);
}

module.exports = { keywords, metadata, finalize, images, poster, selfTest, adaptive, discoverImageModels,
  _resetImages: () => { workingImageModel = null; discovered = null; discoveredAt = 0; }, money, latin, fallbackMeta, errText, COPY_SYSTEM,
  _models: () => ({ text: workingTextModel, image: workingImageModel }) };
