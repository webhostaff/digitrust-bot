'use strict';
/**
 * 📺 YouTube Shorts — makes a short from the shop's products and posts it.
 *
 * Pipeline (one short):
 *   pick product(s) (least recently featured, in stock, not paused, not excluded)
 *   → YouTube autocomplete keywords → AI metadata (hook, captions, SEO title,
 *     description with the bot link, tags, hashtags, comment, image prompts)
 *   → AI images → ffmpeg 1080×1920 silent short + thumbnail
 *   → review (Telegram preview, ✅ to upload) or upload by itself
 *   → follow-up: custom thumbnail once YouTube finished processing, then the
 *     comment with the bot link once the video is public.
 *
 * init(bot, { adminIds, logger, app }) — listeners, 60 s scheduler, OAuth route.
 * Callbacks are namespaced `yt_`; only admins can use them.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
// V168.18: the OpenAI key set from the website (DB) wins; env is only a fallback.
const aiKey = () => { try { return String(require('../agentMemory').getState('ai_openai_key', '') || '').trim() || process.env.OPENAI_API_KEY || ''; } catch (_) { return process.env.OPENAI_API_KEY || ''; } };

const store = require('./store');
const ai = require('./ai');
const video = require('./video');
const yt = require('./youtube');
const art = require('./prompts');
const tt = require('./tiktok');
const audio = require('./audio');
const research = require('./research');
const voiceTts = require('./voice');

let BOT = null;
let ADMINS = new Set();
let LOG = console;
let BOT_USERNAME = '';
let busy = null;                 // { since, what } while a short is being made
const flows = new Map();

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const B = (text, callback_data) => ({ text, callback_data });
const kb = (rows) => ({ inline_keyboard: rows });
const isAdmin = (id) => ADMINS.has(Number(id));

function send(chatId, text, markup) {
  return BOT.sendMessage(chatId, text, { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true })
    .catch((e) => LOG.warn && LOG.warn(`[yt] send: ${e.message}`));
}
function editMsg(q, text, markup) {
  return BOT.editMessageText(text, { chat_id: q.message.chat.id, message_id: q.message.message_id, parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true })
    .catch(() => send(q.message.chat.id, text, markup));
}
function notifyAdmins(text, markup) {
  // V168.06: automation notices go to the in-app feed (or wherever the owner routed them), not the main bot
  try {
    const nf = require('../notifyFeed');
    if (nf.route() !== 'main') { nf.pushAutomation(BOT, { category: 'shorts', body: text, buttons: markup && markup.inline_keyboard }); return; }
  } catch (_) {}
  for (const id of ADMINS) send(id, text, markup);
}

// ── time (shop-local, same offset as the Auto-Poster: AP_TZ_OFFSET_MIN, default Tunis +60) ──
const offsetMin = () => { const v = parseInt(process.env.AP_TZ_OFFSET_MIN, 10); return Number.isFinite(v) ? v : 60; };
function localParts(ms) {
  const d = new Date(ms + offsetMin() * 60000);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}
const pad = (n) => String(n).padStart(2, '0');
function parseTimes(text) {
  const out = [];
  for (const tok of String(text || '').split(/[\s,;]+/).filter(Boolean)) {
    const m = tok.match(/^(\d{1,2})(?:[:h.](\d{2}))?$/i);
    if (!m) return null;
    const h = Number(m[1]), mi = Number(m[2] || 0);
    if (h > 23 || mi > 59) return null;
    out.push(`${pad(h)}:${pad(mi)}`);
  }
  return [...new Set(out)].sort().slice(0, 6);
}
const times = () => parseTimes(store.get('times')) || ['19:00'];

// ── links & paths ────────────────────────────────────────────────────────────
function botLink() {
  const u = BOT_USERNAME || process.env.STORE_BOT_USERNAME || '';
  return u ? `https://t.me/${u}?start=yt` : '';
}
/** The Gemini activation bot's link (product link → VERIF_BOT_URL), tagged ?start=yt. */
function spotLink(p) {
  let u = String(store.get('spot_link') || (p && p.link) || process.env.VERIF_BOT_URL || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `https://t.me/${u.replace(/^@/, '')}`;
  if (/^https:\/\/t\.me\/[A-Za-z0-9_]+\/?$/i.test(u)) u = `${u.replace(/\/$/, '')}?start=yt`;
  return u;
}
function handleOf(link) {
  const m = /t\.me\/([A-Za-z0-9_]+)/i.exec(link || '');
  return m ? `@${m[1]}` : '';
}

function baseUrl() {
  let manual = '';
  try { manual = require('../../database/queries').getSetting('api_base_url', ''); } catch (_) {}
  const pick = [manual, process.env.PUBLIC_BASE_URL, process.env.RAILWAY_PUBLIC_DOMAIN, process.env.RAILWAY_STATIC_URL]
    .map((x) => String(x || '').trim()).find(Boolean) || '';
  if (!pick) return '';
  const withScheme = pick.startsWith('http') ? pick : `https://${pick}`;
  try { return new URL(withScheme).origin; } catch (_) { return withScheme.replace(/\/+$/, ''); }
}
const redirectUri = () => process.env.YT_REDIRECT_URI || (baseUrl() ? `${baseUrl()}/yt/oauth/callback` : '');
function workDir(id) {
  const dbPath = process.env.DB_PATH || './data/store.db';
  return path.join(path.dirname(path.resolve(dbPath)), 'yt', String(id));
}

// ── the product's own image from the shop (Telegram file) ────────────────────
async function productImage(p, { force = false } = {}) {
  if (!p || !p.image || (!force && store.get('logo') !== '1') || !BOT || !BOT.getFileLink) return null;
  try {
    const url = await BOT.getFileLink(p.image);
    const r = await require('axios').get(url, { responseType: 'arraybuffer', timeout: 30000 });
    return Buffer.from(r.data);
  } catch (e) { LOG.warn && LOG.warn(`[yt] product image #${p.id}: ${e.message}`); return null; }
}

let lastImageAlarm = 0;
/** Every AI image failed: tell the owner why (once per 12 h), with the usual fix. */
function imageAlarm(err) {
  if (Date.now() - lastImageAlarm < 12 * 3600000) return;
  lastImageAlarm = Date.now();
  const verify = /verif|organization/i.test(err);
  notifyAdmins('🖼 <b>The AI images failed</b> — shorts are made with your product photos as background until this is fixed (they are still published).\n' +
    `OpenAI said: <code>${esc(String(err).slice(0, 220))}</code>\n\n` +
    (verify ? '👉 OpenAI asks to <b>verify your organization</b> for its image model: platform.openai.com → Settings → Organization → General → Verify. It takes a few minutes; then press 🩺 Check.'
      : /quota|billing|insufficient|credits/i.test(err) ? '👉 Your OpenAI balance or limit is used up: platform.openai.com → Settings → Billing → add credits.'
        : '👉 Press 📺 → 🩺 Check to test the key again.'), kb([[B('🩺 Check', 'yt_check')]]));
}

// ── V167.71: shorts already uploaded with raw "[emoji:5312…]" markers ─────────
const EMOJI_MARK = /\[\s*emoji\s*:\s*\d+\s*\]/i;
function badShorts() {
  try {
    return require('../../database/db').prepare(`SELECT * FROM yt_videos WHERE status = 'uploaded' AND video_id IS NOT NULL
      AND (lower(COALESCE(title,'')) LIKE '%[emoji:%' OR lower(COALESCE(description,'')) LIKE '%[emoji:%') ORDER BY id DESC LIMIT 50`).all()
      .filter((r) => EMOJI_MARK.test(r.title || '') || EMOJI_MARK.test(r.description || ''));
  } catch (_) { return []; }
}
const unmark = (s) => store.plain(String(s || '').replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, ''));
async function fixBadShorts(mode) {
  const out = { done: 0, failed: [] };
  for (const r of badShorts()) {
    try {
      if (mode === 'del') {
        await yt.remove(r.video_id);
        store.updateVideo(r.id, { status: 'skipped', error: 'deleted from YouTube: raw emoji text on the video' });
      } else {
        let tags = []; try { tags = JSON.parse(r.tags_json || '[]').map(unmark).filter(Boolean); } catch (_) {}
        const title = unmark(r.title).slice(0, 100) || 'Premium digital deal #shorts';
        const description = String(r.description || '').replace(/\[\s*emoji\s*:\s*\d+\s*\]/gi, '').slice(0, 4900);
        await yt.update(r.video_id, { title, description, tags, lang: store.get('lang') });
        store.updateVideo(r.id, { title, description, tags_json: JSON.stringify(tags) });
      }
      out.done++;
    } catch (e) { out.failed.push(`#${r.id}: ${ai.errText ? ai.errText(e) : e.message}`); }
  }
  return out;
}

// ── the pipeline ─────────────────────────────────────────────────────────────
/**
 * Makes one short. how = 'upload' (straight to YouTube), 'review' (preview in
 * Telegram with ✅ Upload), 'test' (preview only). Returns the row id.
 */
async function produce({ slot = null, productIds = null, how = 'review', spot = false } = {}) {
  if (busy) throw new Error(`a short is already being made (${busy.what}, ${Math.round((Date.now() - busy.since) / 1000)}s)`);
  let products, link, handle;
  if (spot) {
    const sp = productIds ? store.productById(productIds[0]) : store.spotProduct();
    if (!sp) throw new Error('no Gemini product: name a product "Gemini…" or link it to the Verif bot, then pick it in 🎯 Gemini product');
    products = [sp];
    link = spotLink(sp);
    if (!link) throw new Error('the Gemini bot link is unknown: set VERIF_BOT_URL in Railway, or the product\'s link');
    handle = handleOf(link);
  } else {
    link = botLink();
    if (!link) throw new Error('the bot username is unknown yet — try again in a minute');
    products = productIds ? store.productsByIds(productIds) : store.pickProducts(Number(store.get('per_video')) || 1);
    if (!products.length) throw new Error('no product to feature (in stock, active, not paused, not excluded)');
    handle = BOT_USERNAME ? `@${BOT_USERNAME}` : '';
  }

  const id = store.addVideo({ slot, product_ids: products.map((p) => p.id), status: 'rendering' });
  busy = { since: Date.now(), what: `#${id}` };
  try {
    const lang = store.get('lang');
    const nImages = Math.min(4, Math.max(1, Number(store.get('images')) || 3));
    const kw = await ai.keywords(products[0], lang);
    // 📊 what already works on YouTube for this product (cached 3 days; one search otherwise)
    const phrase = research.phraseFor(products[0].title);
    let st = research.cached(phrase);
    if (!st && yt.connected()) st = await research.study(phrase, { lang }).catch(() => null);
    const examples = research.examples(st, 8);
    const extraFacts = spot ? `it promotes the Gemini activation bot ${handle || link}: the customer opens it, pays (wallet shared with the shop, or USDT) and the activation is done there. The link in the description and comment opens that bot.` : '';
    const meta = ai.finalize(await ai.metadata(products, { lang, link, keywords: kw, images: nImages, extraFacts, examples, handle }), link);

    // art-directed prompts: role 0 hero · 1 in use · 2 benefit · 3 call to action
    const style = store.get('style');
    const prompts = Array.from({ length: nImages }, (_, i) => art.imagePrompt({
      title: products[Math.min(i, products.length - 1)].title, style, role: i, creative: meta.visuals[i] || {},
    }));
    const imgs = await ai.images(prompts, { quality: store.get('quality') });
    const okImgs = imgs.filter((x) => x.buf).length;
    const imgErr = imgs.find((x) => x.error);
    if (!okImgs && aiKey() && imgErr) imageAlarm(imgErr.error);
    // the scenes: hook → product(s) + price → 2 benefits (single product) → call to action
    const logos = [];
    for (const p of products.slice(0, 3)) logos.push(await productImage(p));
    // V167.71: no AI image (OpenAI credit used up …) → the shop's own product photos, blurred, as backgrounds.
    // The short is still published.
    let photos = [];
    if (!okImgs) {
      for (let i = 0; i < Math.min(3, products.length); i++) photos.push(logos[i] || await productImage(products[i], { force: true }));
      photos = photos.filter(Boolean);
    }
    const usePhoto = !okImgs && photos.length > 0;
    const bg = (role) => (usePhoto ? photos[role % photos.length]
      : (imgs.length ? imgs[Math.min(role, imgs.length - 1)].buf : null));
    const scenes = [{ type: 'hook', top: meta.hook.top, highlight: meta.hook.highlight, bg: bg(0), logo: products.length === 1 ? logos[0] : null }];
    if (products.length > 1) {
      products.slice(0, 3).forEach((p, i) => scenes.push({ type: 'product', name: ai.latin(p.title, 30).toUpperCase(), price: `ONLY ${ai.money(p.price)}`, bg: bg(Math.min(i + 1, 2)), logo: logos[i] }));
    } else {
      scenes.push({ type: 'product', name: meta.product_label, price: `ONLY ${ai.money(products[0].price)}`, bg: bg(1), logo: logos[0] });
      meta.benefits.forEach((b, i) => scenes.push({ type: 'benefit', n: i + 1, text: b, bg: bg(2) }));
    }
    scenes.push({ type: 'cta', top: meta.cta.top, bottom: meta.cta.bottom, bg: bg(3) });
    if (usePhoto) scenes.forEach((sc) => { sc.photoBg = true; });

    // 🖼 the poster thumbnail (also the first frame): texts written exactly + the product's real logo
    let posterNote = '';
    if (store.get('thumb') === 'poster' && aiKey()) {
      const benefits = [...new Set([...meta.benefits, 'INSTANT DELIVERY', 'PAY WITH USDT'].map((b) => b.toUpperCase()))].slice(0, 4);
      try {
        const buf = await ai.poster(art.posterPrompt({
          title: products[0].title, headline: products.length > 1 ? meta.hook.highlight : meta.product_label,
          price: `ONLY ${ai.money(products[0].price)}`, benefits, cta: 'Order now with Telegram Bot', handle, hasRef: !!logos[0],
        }), { ref: logos[0], quality: store.get('quality') });
        scenes[0] = { type: 'poster', bg: buf };
        posterNote = ` · 🖼 poster${logos[0] ? ' + real logo' : ''}`;
      } catch (e) { posterNote = ` · 🖼 poster failed (${ai.errText(e)}), simple cover used`; }
    }
    const na = audio.pick();
    // 🎙 a short voice-over (silent shorts are swiped away)
    let voicePath = null, voiceNote = '';
    if (store.get('voice') === '1' && aiKey()) {
      try {
        const buf = await voiceTts.speak(voiceTts.script(meta, products, `only ${ai.money(products[0].price)}`, handle));
        require('fs').mkdirSync(workDir(id), { recursive: true });
        voicePath = require('path').join(workDir(id), 'voice.mp3');
        require('fs').writeFileSync(voicePath, buf);
        voiceNote = ' · 🎙 voice';
      } catch (e) { voiceNote = ` · 🎙 voice failed (${ai.errText(e)})`; }
    }
    const out = await video.render({
      dir: workDir(id), backgrounds: scenes.map((sc) => sc.bg), scenes, handle,
      audio: na ? na.path : null, audioVolume: Number(store.get('nasheed_vol')) || 0.9, voice: voicePath,
    });
    store.updateVideo(id, {
      status: 'ready', file_path: out.video, thumb_path: out.thumb, title: meta.title, description: meta.description,
      tags_json: JSON.stringify(meta.tags), comment: meta.comment,
      image_source: `${spot ? '🌟 Gemini · ' : ''}${na ? `🎵 ${na.name} · ` : ''}${usePhoto ? `📷 ${photos.length} product photo(s) as background (no AI image) · ` : ''}${okImgs}/${imgs.length} AI images (${style}, ${store.get('quality')})${imgErr && !okImgs ? ` (${imgErr.error})` : ''} · text: ${meta.source}${posterNote}${voiceNote}${examples.length ? ` · 📊 ${examples.length} winning titles as models` : ''}`,
    });
    busy = null;
    if (how === 'upload') await publishRow(id);                   // each platform tells the admins itself
    else await sendPreview(id, { test: how === 'test' });
    return id;
  } catch (e) {
    store.updateVideo(id, { status: 'failed', error: String(e.message || e).slice(0, 300) });
    throw e;
  } finally { busy = null; }
}

function productNames(row) {
  let ids = [];
  try { ids = JSON.parse(row.product_ids); } catch (_) {}
  const map = new Map(store.candidates().map((p) => [p.id, p]));
  return ids.map((i) => (map.get(Number(i)) || { title: `#${i}` }).title).join(', ');
}

async function sendPreview(id, { test = false } = {}) {
  const row = store.video(id);
  let tags = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch (_) {}
  const cap = [
    `🎬 <b>Short #${id}</b>${test ? ' · test (not uploaded)' : ' · waiting for you'}`,
    `📦 ${esc(productNames(row))}`,
    `🏷 <b>${esc(row.title)}</b>`,
    `🔖 ${tags.length} tags · 🖼 ${esc(row.image_source || '')}`,
    '',
    esc(String(row.description || '').slice(0, 420)) + (String(row.description || '').length > 420 ? '…' : ''),
  ].join('\n').slice(0, 1020);
  const buttons = [];
  if (yt.connected() || tt.connected()) buttons.push([B(`✅ Publish${yt.connected() ? ' · YouTube' : ''}${tt.connected() ? ' · TikTok' : ''}`, `yt_up_${id}`)]);
  buttons.push([B('🔁 New version', `yt_regen_${id}`), B('❌ Skip', `yt_skip_${id}`)]);
  buttons.push([B('🖼 Thumbnail', `yt_th_${id}`), B('💬 Comment text', `yt_cm_${id}`)]);
  for (const admin of ADMINS) {
    try {
      await BOT.sendVideo(admin, fs.createReadStream(row.file_path),
        { caption: cap, parse_mode: 'HTML', reply_markup: kb(buttons), supports_streaming: true, width: 1080, height: 1920 },
        { filename: `short-${id}.mp4`, contentType: 'video/mp4' });
    } catch (e) { LOG.warn && LOG.warn(`[yt] preview #${id}: ${e.message}`); send(admin, `${cap}\n\n⚠️ The video could not be sent here: ${esc(e.message)}`, kb(buttons)); }
  }
}

async function uploadRow(id) {
  const row = store.video(id);
  if (!row) throw new Error('not found');
  if (row.status === 'uploaded') return notifyAdmins(`ℹ️ Short #${id} is already on YouTube.`);
  if (!['ready', 'failed'].includes(row.status) || !row.file_path || !fs.existsSync(row.file_path)) throw new Error(`short #${id} cannot be uploaded (${row.status})`);
  if (!yt.connected()) throw new Error('YouTube is not connected');
  store.updateVideo(id, { status: 'uploading', error: null });
  let tags = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch (_) {}
  try {
    const want = store.get('privacy');
    const r = await yt.upload(row.file_path, { title: row.title, description: row.description, tags, lang: store.get('lang'), privacy: want });
    store.updateVideo(id, {
      status: 'uploaded', video_id: r.id, privacy: r.privacy || want, uploaded_at: new Date().toISOString(),
      thumb_status: 'pending', comment_status: 'pending', next_check_at: new Date(Date.now() + 120000).toISOString(),
    });
    const forced = want !== 'private' && r.privacy === 'private';
    notifyAdmins(
      `✅ <b>Short #${id} is on YouTube</b>\n🏷 ${esc(row.title)}\n🔗 https://youtube.com/shorts/${r.id}\n🧩 ${esc(row.image_source || '')}\n` +
      (forced
        ? '\n🔒 <b>YouTube made it PRIVATE.</b> Your Google Cloud project is not audited yet, so every API upload is locked to private. ' +
          'Open YouTube Studio and make it Public by hand, or pass the API audit (📺 → ❓ Setup guide, step 7).'
        : '') +
      '\n🖼 The thumbnail is set once YouTube finishes processing; the comment with the link once the video is public.');
  } catch (e) {
    store.updateVideo(id, { status: 'failed', error: String(e.message).slice(0, 300) });
    if (e.fatalAuth) { store.set('refresh_token', null); yt.forget(); }
    notifyAdmins(`❌ <b>Upload of short #${id} failed</b>\n${esc(e.message)}` +
      (e.fatalAuth ? '\n\n🔌 Google refused the saved login — reconnect: 📺 YouTube Shorts → 🔗 Connect.' : '') +
      (e.reason === 'quotaExceeded' || e.reason === 'uploadLimitExceeded' ? '\n\n⏳ Daily YouTube limit reached — it resets at midnight Pacific time.' : ''),
      kb([[B('🔁 Try the upload again', `yt_up_${id}`)]]));
    throw e;
  }
}

/** YouTube and TikTok, whichever are connected and not done yet. Never throws. */
async function publishRow(id) {
  const row = store.video(id);
  if (!row) return;
  if (yt.connected() && row.status !== 'uploaded') await uploadRow(id).catch(() => {});
  if (tt.connected() && store.get('tt_on') === '1' && !store.video(id).tt_status) await tiktokRow(id).catch(() => {});
}

async function tiktokRow(id) {
  const row = store.video(id);
  if (!row || !row.file_path || !fs.existsSync(row.file_path)) throw new Error(`short #${id}: no video file`);
  store.updateVideo(id, { tt_status: 'uploading', tt_error: null });
  const handle = handleOf(row.description) || (BOT_USERNAME ? `@${BOT_USERNAME}` : '');
  try {
    const r = await tt.post(row.file_path, { caption: tt.caption(row, handle) });
    store.updateVideo(id, { tt_status: 'processing', tt_publish_id: r.publish_id });
    notifyAdmins(`🎵 <b>Short #${id} sent to TikTok</b> (${r.mode === 'inbox' ? 'as a draft' : `direct · ${esc(r.privacy)}`})\n` +
      (r.mode === 'inbox' ? '📥 Open the TikTok app → Inbox → the upload notification → Post. Paste the caption the bot sends you when it is ready.' : ''));
  } catch (e) {
    store.updateVideo(id, { tt_status: 'failed', tt_error: String(e.message).slice(0, 300) });
    if (e.fatalAuth) { store.set('tt_refresh', null); tt.forget(); }
    const hint = /unaudited_client_can_only_post_to_private_accounts/.test(e.message)
      ? '\n\n🔒 TikTok has not audited your app yet: direct posting only works to a PRIVATE account. Switch 🎵 TikTok mode to 📥 Draft, or make the account private until the audit.'
      : /spam_risk|reached_active_user_cap/.test(e.message) ? '\n\n⏳ TikTok\'s daily limit for API posts was reached — it resets tomorrow.' : '';
    notifyAdmins(`❌ <b>TikTok: short #${id} not posted</b>\n${esc(e.message)}${hint}` + (e.fatalAuth ? '\n\n🔌 Reconnect TikTok: 📺 → 🎵 TikTok.' : ''),
      kb([[B('🔁 Try TikTok again', `yt_ttup_${id}`)]]));
    throw e;
  }
}

async function ttFollowUps() {
  for (const row of store.ttFollowUps()) {
    let st;
    try { st = await tt.status(row.tt_publish_id); } catch (e) { if (e.fatalAuth) return; continue; }
    const s = st && st.status;
    if (s === 'SEND_TO_USER_INBOX') {
      store.updateVideo(row.id, { tt_status: 'in_inbox' });
      notifyAdmins(`📥 <b>Short #${row.id} is in your TikTok inbox</b>\nOpen TikTok → Inbox → tap the notification → paste this caption → Post:`);
      notifyAdmins(`<code>${esc(tt.caption(row, handleOf(row.description) || (BOT_USERNAME ? `@${BOT_USERNAME}` : '')))}</code>`);
    } else if (s === 'PUBLISH_COMPLETE') {
      store.updateVideo(row.id, { tt_status: 'published' });
      notifyAdmins(`✅ <b>Short #${row.id} is published on TikTok.</b>`);
    } else if (s === 'FAILED') {
      store.updateVideo(row.id, { tt_status: 'failed', tt_error: String(st.fail_reason || 'failed') });
      notifyAdmins(`❌ TikTok could not process short #${row.id}: ${esc(st.fail_reason || 'no reason given')}`);
    }
  }
}

/** After an upload: custom thumbnail (after processing), then the comment (when public). */
async function followUps() {
  for (const row of store.followUps()) {
    const later = (min) => new Date(Date.now() + min * 60000).toISOString();
    let st;
    try { st = await yt.status(row.video_id); }
    catch (e) { store.updateVideo(row.id, { next_check_at: later(15) }); if (e.fatalAuth) return; continue; }
    if (!st) { store.updateVideo(row.id, { thumb_status: 'failed: video not found', comment_status: 'failed: video not found' }); continue; }
    if (st.upload === 'rejected' || st.upload === 'failed') {
      store.updateVideo(row.id, { thumb_status: 'skipped', comment_status: 'skipped', error: `YouTube ${st.upload}: ${st.rejection}` });
      notifyAdmins(`⚠️ YouTube ${st.upload} short #${row.id} (${esc(st.rejection || 'no reason given')}).`);
      continue;
    }
    store.updateVideo(row.id, { privacy: st.privacy });
    const ageMin = (Date.now() - Date.parse(row.uploaded_at || row.created_at)) / 60000;
    let next = 360;

    if (row.thumb_status === 'pending') {
      if (st.processing === 'succeeded' || st.upload === 'processed') {
        try { await yt.setThumbnail(row.video_id, row.thumb_path); store.updateVideo(row.id, { thumb_status: 'done' }); }
        catch (e) {
          store.updateVideo(row.id, { thumb_status: `failed: ${e.reason || e.message}`.slice(0, 120) });
          if (e.status === 403) notifyAdmins('🖼 YouTube refused the custom thumbnail (403). Custom thumbnails need a <b>verified channel</b>: youtube.com/verify (phone number). The video itself is fine.');
        }
      } else if (ageMin > 180) store.updateVideo(row.id, { thumb_status: 'failed: processing took too long' });
      else next = Math.min(next, 3);
    }

    if (row.comment_status === 'pending') {
      if (st.privacy === 'public' || st.privacy === 'unlisted') {
        try { await yt.comment(row.video_id, row.comment); store.updateVideo(row.id, { comment_status: 'done' }); }
        catch (e) { store.updateVideo(row.id, { comment_status: `failed: ${e.reason || e.message}`.slice(0, 120) }); }
      } else {
        const tries = (row.comment_tries || 0) + 1;
        store.updateVideo(row.id, { comment_tries: tries });
        if (ageMin < 48 * 60) next = Math.min(next, 20);   // first 2 days: notice "made public" within 20 min
        if (ageMin > 7 * 1440) store.updateVideo(row.id, { comment_status: 'skipped: still private after 7 days' });
      }
    }
    store.updateVideo(row.id, { next_check_at: later(next) });
  }
}

// ── scheduler ────────────────────────────────────────────────────────────────
let lastCleanup = 0;
const announced = new Set();
async function tick() {
  if (store.get('auto') === '1' && !busy) {
    const now = Date.now();
    const p = localParts(now);
    for (const t of times()) {
      const [h, m] = t.split(':').map(Number);
      const slotMs = Date.UTC(p.y, p.mo, p.d, h, m) - offsetMin() * 60000;
      const slot = `${p.y}-${pad(p.mo + 1)}-${pad(p.d)} ${t}`;
      if (now < slotMs || now > slotMs + 3 * 3600000 || store.slotTaken(slot)) continue;
      const how = store.get('mode') === 'auto' && (yt.connected() || tt.connected()) ? 'upload' : 'review';
      if (store.get('mode') === 'auto' && !yt.connected() && !tt.connected() && !announced.has(slot)) {
        announced.add(slot);
        notifyAdmins('📺 YouTube is not connected, so today\'s short comes to you as a preview instead of being uploaded.');
      }
      try { await produce({ slot, how }); }
      catch (e) {
        LOG.warn && LOG.warn(`[yt] scheduled short ${slot}: ${e.message}`);
        if (!store.slotTaken(slot)) store.updateVideo(store.addVideo({ slot, product_ids: [], status: 'failed' }), { error: e.message });
        notifyAdmins(`❌ Scheduled short (${slot}) failed: ${esc(e.message)}`);
      }
      break;                                   // one short per tick
    }
    // 🌟 the Gemini spotlight: its own short every day
    const st = parseTimes(store.get('spot_time')) || ['13:00'];
    if (store.get('spot_on') === '1' && !busy && st.length) {
      const [h, m] = st[0].split(':').map(Number);
      const slotMs = Date.UTC(p.y, p.mo, p.d, h, m) - offsetMin() * 60000;
      const slot = `${p.y}-${pad(p.mo + 1)}-${pad(p.d)} G ${st[0]}`;
      if (now >= slotMs && now <= slotMs + 3 * 3600000 && !store.slotTaken(slot)) {
        const how = store.get('mode') === 'auto' && (yt.connected() || tt.connected()) ? 'upload' : 'review';
        try { await produce({ slot, how, spot: true }); }
        catch (e) {
          if (!store.slotTaken(slot)) store.updateVideo(store.addVideo({ slot, product_ids: [], status: 'failed' }), { error: e.message });
          notifyAdmins(`❌ Gemini short (${slot}) failed: ${esc(e.message)}`);
        }
      }
    }
  }
  if (yt.connected()) await followUps().catch((e) => LOG.warn && LOG.warn(`[yt] follow-up: ${e.message}`));
  if (tt.connected()) await ttFollowUps().catch((e) => LOG.warn && LOG.warn(`[tt] follow-up: ${e.message}`));
  if (Date.now() - lastCleanup > 6 * 3600000) {
    lastCleanup = Date.now();
    for (const r of store.staleFiles(3)) {
      try { fs.rmSync(path.dirname(r.file_path || r.thumb_path), { recursive: true, force: true }); } catch (_) {}
      store.updateVideo(r.id, { file_path: null, thumb_path: null });
    }
  }
}

// ── screens ──────────────────────────────────────────────────────────────────
const LANGS = ['en', 'ar', 'fr', 'es'];
const QUALS = ['low', 'medium', 'high'];
const PRIVS = ['public', 'unlisted', 'private'];
const cycle = (arr, v) => arr[(arr.indexOf(v) + 1) % arr.length];

async function mainMenu() {
  const ffOk = await video.available();
  const ch = store.get('channel_title');
  const next = store.pickProducts(Number(store.get('per_video')) || 1);
  const last = store.recent(1)[0];
  const v = store.visitStats();
  const on = store.get('auto') === '1';
  const auto = store.get('mode') === 'auto';
  const txt = [
    '📺 <b>YouTube Shorts</b>',
    '',
    `📡 Channel: ${yt.connected() ? `✅ <b>${esc(ch || 'connected')}</b>` : (yt.configured() ? '❌ not connected' : '❌ YT_CLIENT_ID / YT_CLIENT_SECRET missing')}`,
    `🎵 TikTok: ${tt.connected() ? `✅ <b>${esc(store.get('tt_user') || 'connected')}</b> · ${tt.mode() === 'inbox' ? '📥 draft in the app' : '🚀 direct'}${store.get('tt_on') === '1' ? '' : ' · paused'}` : (tt.configured() ? '❌ not connected' : '❌ TIKTOK_CLIENT_KEY / SECRET missing')}`,
    `🖼 Cover: ${store.get('thumb') === 'poster' ? 'AI poster (texts + real logo)' : 'simple'} · 🕌 Nasheed: ${esc(audio.label())}`,
    `🧠 AI: ${aiKey() ? '✅ OpenAI key' : '⚠️ no OpenAI key → template text + plain backgrounds'}`,
    `🎞 Video engine: ${ffOk ? '✅ ffmpeg' : '❌ ffmpeg missing (redeploy with the new Dockerfile)'}`,
    '',
    `⏰ Daily: ${on ? `🟢 ON at ${times().join(', ')}` : '⚪ OFF'} · ${auto ? '🤖 uploads by itself' : '✋ preview first'}`,
    `🎨 ${(art.STYLES[store.get('style')] || art.STYLES.premium3d).label} · 🖼 ${store.get('images')} AI images · ✨ ${store.get('quality')}`,
    `🌐 ${store.get('lang')} · 👁 ${store.get('privacy')} · 📦 ${store.get('per_video')}/short`,
    `🔗 Link: ${esc(botLink() || '…')}`,
    (() => {
      const sp = store.spotProduct();
      return `🌟 Gemini daily: ${store.get('spot_on') === '1' ? `ON at ${store.get('spot_time')}` : 'OFF'} · ${esc(sp ? sp.title : 'no product')} · ${esc(spotLink(sp) || 'VERIF_BOT_URL missing')}`;
    })(),
    `➡️ Next: ${esc(next.map((p) => p.title).join(', ') || 'no product available')}`,
    todayLine(),
    '',
    `👥 From YouTube: ${v.total} started the bot (${v.week} this week) · 🛒 ${v.buyers} bought · ${ai.money(v.spent)}`,
    last ? `🕘 Last: #${last.id} ${esc(last.status)}${last.video_id ? ` · youtube.com/shorts/${last.video_id}` : ''}` : '',
    busy ? `⏳ Making short ${busy.what}…` : '',
  ].filter((x) => x !== '').join('\n');
  return [txt, kb([
    [yt.connected() ? B('🔌 Disconnect YouTube', 'yt_disc') : B('🔗 Connect YouTube', 'yt_conn')],
    [B('🎵 TikTok', 'yt_tt'), B(store.get('thumb') === 'poster' ? '🖼 Cover: AI poster' : '🖼 Cover: simple', 'yt_thumb'), B('🕌 Nasheed', 'yt_na')],
    [B('🎬 Test short (no upload)', 'yt_test'), B('⬆️ Make & upload now', 'yt_now')],
    [B(on ? '🟢 Daily ON' : '⚪ Daily OFF', 'yt_auto'), B('🕐 Times', 'yt_times')],
    [B(auto ? '🤖 Uploads by itself' : '✋ Preview first', 'yt_mode'), B(`🌐 ${store.get('lang')}`, 'yt_lang')],
    [B(`🖼 ${store.get('images')} images`, 'yt_imgs'), B(`✨ ${store.get('quality')}`, 'yt_qual')],
    [B(`📦 ${store.get('per_video')} per short`, 'yt_per'), B(`👁 ${store.get('privacy')}`, 'yt_priv')],
    [B(`🎨 ${(art.STYLES[store.get('style')] || art.STYLES.premium3d).label}`, 'yt_style'), B(store.get('logo') === '1' ? '🏷 Product logo: ON' : '🏷 Product logo: OFF', 'yt_logo')],
    [B(store.get('spot_on') === '1' ? '🌟 Gemini daily ON' : '🌟 Gemini daily OFF', 'yt_spot'), B('🕐 Gemini time', 'yt_spot_time')],
    [B('🎯 Gemini product', 'yt_spotp'), B('🎬 Test Gemini short', 'yt_spot_test')],
    [B('🚫 Products to skip', 'yt_ex_0'), B('📜 History', 'yt_hist')],
    [B('📊 Study what works', 'yt_study'), B('📈 My shorts', 'yt_my')],
    [B(store.get('voice') === '1' ? '🎙 Voice: ON' : '🎙 Voice: OFF', 'yt_voice')],
    ...(badShorts().length ? [[B(`🧹 ${badShorts().length} short(s) with raw [emoji:…] text`, 'yt_bad')]] : []),
    [B('🩺 Check', 'yt_check'), B('❓ Setup guide', 'yt_help'), B('🔄 Refresh', 'yt_open')],
    [B('🔙 Admin Panel', 'admin_panel')],
  ])];
}

const ttRedirect = () => process.env.TIKTOK_REDIRECT_URI || (baseUrl() ? `${baseUrl()}/tt/oauth/callback` : '');

function ttView(note = '') {
  const lines = [
    '🎵 <b>TikTok</b> — the same shorts, on your TikTok account',
    note,
    '',
    `Account: ${tt.connected() ? `✅ <b>${esc(store.get('tt_user') || 'connected')}</b>` : (tt.configured() ? '❌ not connected' : '❌ add TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Railway')}`,
    `Mode: ${tt.mode() === 'inbox' ? '📥 <b>Draft</b> — lands in your TikTok inbox, you tap Post (works now, account stays public)' : '🚀 <b>Direct</b> — published by itself (until TikTok audits your app: only to a PRIVATE account, private posts)'}`,
    `Posting: ${store.get('tt_on') === '1' ? '🟢 ON' : '⚪ paused'}`,
    '',
    '<i>TikTok captions have no clickable links and the API cannot comment: the caption says "Link in bio" — put your bot link in your TikTok profile bio.</i>',
    tt.configured() ? '' : '\n<b>Setup:</b> developers.tiktok.com → Manage apps → create an app → add <b>Login Kit</b> and <b>Content Posting API</b> → Redirect URI: <code>' + esc(ttRedirect() || 'https://YOUR-DOMAIN/tt/oauth/callback') + '</code> → copy Client key / Client secret to Railway. Website, terms and privacy: your /, /terms and /privacy pages.',
  ].filter((x) => x !== '');
  return [lines.join('\n'), kb([
    [tt.connected() ? B('🔌 Disconnect TikTok', 'yt_tt_disc') : B('🔗 Connect TikTok', 'yt_tt_conn')],
    [B(tt.mode() === 'inbox' ? '📥 Mode: Draft' : '🚀 Mode: Direct', 'yt_tt_mode'), B(store.get('tt_on') === '1' ? '🟢 Posting ON' : '⚪ Posting paused', 'yt_tt_on')],
    [B('🔙 Back', 'yt_open')],
  ])];
}

function nasheedView(note = '') {
  const a = audio.list();
  const mode = store.get('nasheed') || 'off';
  const rows = a.slice(0, 12).map((it) => [
    B(`${mode === it.id ? '● ' : ''}🕌 ${it.name} · ${it.seconds}s`.slice(0, 48), `yt_na_use_${it.id}`),
    B('▶', `yt_na_try_${it.id}`), B('🗑', `yt_na_del_${it.id}`),
  ]);
  rows.push([B(`${mode === 'random' ? '● ' : ''}🔀 Random`, 'yt_na_rand'), B(`${mode === 'off' ? '● ' : ''}🔇 Off`, 'yt_na_off'), B(`🔊 ${store.get('nasheed_vol')}`, 'yt_na_vol')]);
  rows.push([B('➕ Add a nasheed', 'yt_na_add')], [B('🔙 Back', 'yt_open')]);
  return [[
    '🕌 <b>Nasheed</b> — voice only, calm, under the short',
    note,
    `Now: <b>${esc(audio.label())}</b> · ${a.length} file(s)`,
    'Tap a name to use it on every short, 🔀 to rotate, ▶ to listen.',
    '<i>Only nasheeds you may publish — a copyrighted one can be claimed or muted.</i>',
  ].filter(Boolean).join('\n'), kb(rows)];
}

/** "Today: ✅ 11:00 · ❌ 15:00 · ⏳ 19:00 · 🌟 ✅ 13:00" */
function todayLine() {
  const p = localParts(Date.now());
  const day = `${p.y}-${pad(p.mo + 1)}-${pad(p.d)}`;
  const nowMin = p.hh * 60 + p.mm;
  let rows = [];
  try { rows = store.recent(60).filter((r) => r.slot && r.slot.startsWith(day)); } catch (_) {}
  const icon = (slot, t) => {
    const r = rows.find((x) => x.slot === slot);
    if (r) return { uploaded: '✅', ready: '🟡', rendering: '⏳', uploading: '⬆️', skipped: '⏭', failed: '❌' }[r.status] || '•';
    const [h, m] = t.split(':').map(Number);
    return nowMin > h * 60 + m + 180 ? '⚠️' : '🕒';
  };
  const parts = times().map((t) => `${icon(`${day} ${t}`, t)} ${t}`);
  if (store.get('spot_on') === '1') { const t = (parseTimes(store.get('spot_time')) || ['13:00'])[0]; parts.push(`🌟${icon(`${day} G ${t}`, t)} ${t}`); }
  return `📅 Today: ${store.get('auto') === '1' ? parts.join(' · ') : '⚪ daily OFF'}`;
}

const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n));

/** 📊 Choose what to study: the phrases of my products (most sold first) + a free search. */
function studyMenu() {
  const seen = new Set(); const rows = [];
  for (const p of store.candidates().slice().sort((a, b) => b.sales - a.sales)) {
    const ph = research.phraseFor(p.title);
    if (!ph || seen.has(ph)) continue;
    seen.add(ph);
    const c = research.cached(ph);
    rows.push([B(`📊 ${ph}${c ? ` · median ${fmtN(c.medianViews)}` : ''}`.slice(0, 60), `yt_st_${Buffer.from(ph).toString('base64url').slice(0, 50)}`)]);
    if (rows.length >= 10) break;
  }
  rows.push([B('🔍 Study another phrase', 'yt_stq')], [B('🔙 Back', 'yt_open')]);
  return ['📊 <b>Study: what gets views on YouTube</b>\nThe most-viewed Shorts of the last 90 days for each of your products: titles, views, length, and what the winners have in common. The best titles are used as models for your next shorts.\n<i>One study = 100 of your 10,000 daily API units; kept 3 days.</i>', kb(rows)];
}

async function myShorts() {
  const rows = store.recent(40).filter((r) => r.video_id).slice(0, 15);
  if (!rows.length) return ['📈 <b>My shorts</b>\nNothing uploaded yet.', kb([[B('🔙 Back', 'yt_open')]])];
  const st = await yt.stats(rows.map((r) => r.video_id));
  let total = 0;
  const lines = rows.map((r) => {
    const x = st[r.video_id] || { views: 0, likes: 0, comments: 0 };
    total += x.views;
    return `${x.views ? '👁' : '⚪'} <b>${fmtN(x.views)}</b> · 👍 ${x.likes} · 💬 ${x.comments} · ${esc(String(r.title || '').replace(/#shorts/i, '').slice(0, 48))}`;
  });
  const perDay = times().length + (store.get('spot_on') === '1' ? 1 : 0);
  return [['📈 <b>My last shorts</b> (live from YouTube)', `Total: <b>${fmtN(total)}</b> views on ${rows.length} shorts`, '', ...lines, '',
    perDay > 2 ? `⚠️ ${perDay} shorts a day from one template can look repetitive to YouTube — 1–2 a day, each different, usually does better.` : '',
    '💡 Shorts links are not clickable: put your bot link in YouTube Studio → Customization → Basic info → Links (shown under your channel name).'].filter((x) => x !== '').join('\n'),
  kb([[B('🔄 Refresh', 'yt_my'), B('🔙 Back', 'yt_open')]])];
}

function historyView() {
  const rows = store.recent(10);
  const lines = rows.map((r) => {
    const icon = { uploaded: '✅', ready: '🟡', rendering: '⏳', uploading: '⬆️', skipped: '⏭', failed: '❌' }[r.status] || '•';
    let s = `${icon} #${r.id} ${r.slot ? `(${r.slot}) ` : ''}${esc(String(r.title || '').slice(0, 60))}`;
    if (r.video_id) s += `\n    youtube.com/shorts/${r.video_id} · 👁 ${r.privacy || '?'} · 🖼 ${r.thumb_status || '-'} · 💬 ${r.comment_status || '-'}`;
    if (r.tt_status) s += `\n    🎵 TikTok: ${esc(r.tt_status)}${r.tt_error ? ` (${esc(String(r.tt_error).slice(0, 80))})` : ''}`;
    if (r.error) s += `\n    ⚠️ ${esc(String(r.error).slice(0, 140))}`;
    return s;
  });
  const btns = rows.filter((r) => r.status === 'ready' || r.status === 'failed').slice(0, 4)
    .map((r) => [B(`⬆️ Upload #${r.id}`, `yt_up_${r.id}`), B(`👀 Preview #${r.id}`, `yt_pv_${r.id}`)]);
  return [`📜 <b>Last shorts</b>\n\n${lines.join('\n') || 'Nothing yet.'}`, kb([...btns, [B('🔙 Back', 'yt_open')]])];
}

function excludeView(page = 0) {
  const ex = new Set(store.excludedIds());
  let all = [];
  try {
    all = require('../../database/db').prepare('SELECT id, title FROM products WHERE is_active=1 ORDER BY display_order, id').all();
  } catch (_) {}
  const per = 16, pages = Math.max(1, Math.ceil(all.length / per));
  page = Math.min(Math.max(0, page), pages - 1);
  const rows = all.slice(page * per, page * per + per)
    .map((p) => [B(`${ex.has(p.id) ? '🚫' : '✅'} ${String(p.title).slice(0, 40)}`, `yt_xt_${p.id}_${page}`)]);
  const nav = [];
  if (page > 0) nav.push(B('◀', `yt_ex_${page - 1}`));
  if (pages > 1) nav.push(B(`${page + 1}/${pages}`, 'yt_noop'));
  if (page < pages - 1) nav.push(B('▶', `yt_ex_${page + 1}`));
  if (nav.length) rows.push(nav);
  rows.push([B('🔙 Back', 'yt_open')]);
  return ['🚫 <b>Products in the shorts</b>\n✅ can appear · 🚫 never shown on YouTube. Tap to switch.', kb(rows)];
}

function helpText() {
  const r = redirectUri();
  return [
    '❓ <b>Setup — once</b>',
    '',
    '1️⃣ console.cloud.google.com → new project → <b>APIs &amp; Services → Library</b> → enable <b>YouTube Data API v3</b>.',
    '2️⃣ <b>OAuth consent screen</b>: External, app name, your email. Add the scopes <code>youtube.upload</code> and <code>youtube.force-ssl</code>.',
    '3️⃣ Then press <b>Publish app</b> (In production). In "Testing" Google cancels the login after 7 days. Google will show you an "unverified app" warning when you connect: click Advanced → continue (it is your own app).',
    '4️⃣ <b>Credentials → Create credentials → OAuth client ID → Web application</b>. Authorized redirect URI:',
    r ? `<code>${esc(r)}</code>` : '⚠️ unknown — set PUBLIC_BASE_URL (your Railway domain) first',
    '5️⃣ Railway → Variables: <code>YT_CLIENT_ID</code> and <code>YT_CLIENT_SECRET</code> from step 4. Redeploy.',
    '6️⃣ Here: 🔗 Connect YouTube → sign in with the account that owns the channel → choose the channel.',
    '7️⃣ <b>Important:</b> uploads from a project YouTube has not audited stay <b>private</b>. Make them Public in YouTube Studio, or request the audit: search "YouTube API Services audit and quota extension form".',
    '8️⃣ Custom thumbnails need a verified channel: youtube.com/verify.',
    '9️⃣ Links in Shorts descriptions/comments are not clickable: add your bot link in YouTube Studio → Customization → Basic info → <b>Links</b> (shown under your channel name).',
    '',
    'Daily cost: one upload uses 100 of the 10,000 free API units. The AI images are paid on your OpenAI account (the 🖼 and ✨ buttons change how many and their quality).',
  ].join('\n');
}

// ── callbacks ────────────────────────────────────────────────────────────────
async function onCallback(q) {
  const d = q.data || '';
  if (!d.startsWith('yt_')) return false;
  if (!isAdmin(q.from.id)) { BOT.answerCallbackQuery(q.id, { text: 'Not allowed' }).catch(() => {}); return true; }
  BOT.answerCallbackQuery(q.id).catch(() => {});
  try { await route(d, q); }
  catch (e) { LOG.warn && LOG.warn(`[yt] cb ${d}: ${e.message}`); send(q.message.chat.id, `❌ ${esc(e.message)}`.slice(0, 400)); }
  return true;
}

async function route(d, q) {
  const chatId = q.message.chat.id;
  const m = (re) => { const x = d.match(re); return x ? x : null; };
  const reopen = async () => editMsg(q, ...(await mainMenu()));

  if (d === 'yt_open') return reopen();
  if (d === 'yt_noop') return null;
  if (d === 'yt_help') return editMsg(q, helpText(), kb([[B('🔙 Back', 'yt_open')]]));
  if (d === 'yt_hist') return editMsg(q, ...historyView());
  if (d === 'yt_auto') { store.set('auto', store.get('auto') === '1' ? '0' : '1'); return reopen(); }
  if (d === 'yt_mode') { store.set('mode', store.get('mode') === 'auto' ? 'review' : 'auto'); return reopen(); }
  if (d === 'yt_lang') { store.set('lang', cycle(LANGS, store.get('lang'))); return reopen(); }
  if (d === 'yt_qual') { store.set('quality', cycle(QUALS, store.get('quality'))); return reopen(); }
  if (d === 'yt_priv') { store.set('privacy', cycle(PRIVS, store.get('privacy'))); return reopen(); }
  if (d === 'yt_imgs') { store.set('images', String((Number(store.get('images')) % 4) + 1)); return reopen(); }
  if (d === 'yt_spot') { store.set('spot_on', store.get('spot_on') === '1' ? '0' : '1'); return reopen(); }
  if (d === 'yt_spot_time') {
    flows.set(q.from.id, { state: 'spot_time' });
    return send(chatId, `🕐 Send the time of the daily Gemini short (Tunis time), e.g. <code>13:00</code>.\nNow: <b>${esc(store.get('spot_time'))}</b>`);
  }
  if (d === 'yt_spotp') {
    const list = store.spotCandidates();
    const cur = store.spotProduct();
    const rows = list.slice(0, 12).map((p) => [B(`${cur && cur.id === p.id ? '● ' : ''}${p.verif ? '🔗 ' : ''}${p.title}`.slice(0, 60), `yt_spotset_${p.id}`)]);
    rows.push([B('🔙 Back', 'yt_open')]);
    return editMsg(q, list.length
      ? '🎯 <b>Which product is the Gemini short about?</b>\n🔗 = linked to the Verif bot (its link is used).'
      : '🎯 No Gemini product found. Name a product "Gemini…" or link it to the Verif bot in /admin → Edit product.', kb(rows));
  }
  let sp;
  if ((sp = d.match(/^yt_spotset_(\d+)$/))) { store.set('spot_product', sp[1]); return reopen(); }
  if (d === 'yt_spot_test') {
    send(chatId, '⏳ Making the Gemini short… (1–3 minutes)');
    produce({ how: 'test', spot: true }).catch((e) => send(chatId, `❌ The Gemini short failed: ${esc(e.message)}`));
    return null;
  }
  if (d === 'yt_bad') {
    const rows = badShorts();
    return send(chatId, `🧹 <b>${rows.length} short(s) on YouTube show raw emoji codes</b> (from product titles like <code>[emoji:5312…]GEMINI PRO</code>).\n\n` +
      rows.slice(0, 10).map((r) => `• <a href="https://youtube.com/shorts/${esc(r.video_id)}">${esc(String(r.title || '').slice(0, 60))}</a>`).join('\n') +
      `\n\n✏️ <b>Fix titles</b> — cleans the title, description and tags (the text drawn ON the video stays).\n🗑 <b>Delete</b> — removes them from the channel (best: the picture itself shows the codes). New shorts are clean already.`,
      kb([[B('✏️ Fix titles', 'yt_bad_fix'), B('🗑 Delete them', 'yt_bad_del')], [B('🔙 Back', 'yt_open')]]));
  }
  if (d === 'yt_bad_fix' || d === 'yt_bad_del') {
    send(chatId, '⏳ Working…');
    const r = await fixBadShorts(d === 'yt_bad_del' ? 'del' : 'fix');
    return send(chatId, `${d === 'yt_bad_del' ? '🗑 Deleted' : '✏️ Fixed'}: <b>${r.done}</b>` + (r.failed.length ? `\n⚠️ Failed:\n${r.failed.map(esc).join('\n')}` : ''),
      kb([[B('🔙 YouTube Shorts', 'yt_open')]]));
  }
  if (d === 'yt_check') {
    send(chatId, '🩺 Checking OpenAI, YouTube and TikTok… (about 20 seconds)');
    (async () => {
      const r = await ai.selfTest();
      let ytLine = '⚪ not connected', ttLine = '⚪ not connected';
      if (yt.connected()) ytLine = await yt.channel().then((c) => `✅ ${esc(c ? c.title : 'connected')}`).catch((e) => `❌ ${esc(e.message)}`);
      if (tt.connected()) ttLine = await tt.userInfo().then((u) => `✅ ${esc(u ? u.name : 'connected')}`).catch((e) => `❌ ${esc(e.message)}`);
      const fails = store.recent(15).filter((x) => x.status === 'failed' || /failed/.test(x.image_source || '') || x.tt_status === 'failed').slice(0, 5);
      send(chatId, ['🩺 <b>Check</b>', `🧠 AI text: ${esc(r.text)}`, `🖼 AI images: ${esc(r.image)}`,
        `🧩 Image models on your OpenAI account: ${r.models && r.models.length ? esc(r.models.join(', ')) : 'none listed'}`, `📺 YouTube: ${ytLine}`, `🎵 TikTok: ${ttLine}`, `🎞 Video engine: ${(await video.available()) ? '✅' : '❌'}`, '', todayLine(),
        fails.length ? `\n<b>Recent problems</b>\n${fails.map((x) => `#${x.id} ${esc(String(x.error || x.tt_error || x.image_source || '').slice(0, 160))}`).join('\n')}` : ''].join('\n'));
    })().catch((e) => send(chatId, `❌ ${esc(e.message)}`));
    return null;
  }
  if (d === 'yt_voice') { store.set('voice', store.get('voice') === '1' ? '0' : '1'); return reopen(); }
  if (d === 'yt_study') return editMsg(q, ...studyMenu());
  if (d === 'yt_my') {
    if (!yt.connected()) return send(chatId, '❌ Connect YouTube first.');
    return editMsg(q, ...(await myShorts().catch((e) => [`❌ ${esc(e.message)}`, kb([[B('🔙 Back', 'yt_open')]])])));
  }
  if (d === 'yt_stq') { flows.set(q.from.id, { state: 'study' }); return send(chatId, '🔍 Send a search phrase, e.g. <code>chatgpt plus</code> or <code>canva pro cheap</code>.'); }
  { const m2 = d.match(/^yt_st(r?)_([\w-]+)$/);
    if (m2) {
      if (!yt.connected()) return send(chatId, '❌ Connect YouTube first (the study uses its search).');
      const ph = Buffer.from(m2[2], 'base64url').toString();
      send(chatId, `⏳ Studying “${esc(ph)}” on YouTube…`);
      const st = await research.study(ph, { lang: store.get('lang'), force: m2[1] === 'r' }).catch((e) => ({ error: e.message }));
      if (st.error) return send(chatId, `❌ ${esc(st.error)}`);
      return send(chatId, research.report(st), kb([[B('🔄 Study again now', `yt_str_${m2[2]}`), B('📊 Other studies', 'yt_study')]]));
    } }
  if (d === 'yt_thumb') { store.set('thumb', store.get('thumb') === 'poster' ? 'simple' : 'poster'); return reopen(); }
  if (d === 'yt_tt') return editMsg(q, ...ttView());
  if (d === 'yt_tt_mode') { store.set('tt_mode', tt.mode() === 'inbox' ? 'direct' : 'inbox'); return editMsg(q, ...ttView('ℹ️ Mode changed — reconnect TikTok so it grants the right permission.')); }
  if (d === 'yt_tt_on') { store.set('tt_on', store.get('tt_on') === '1' ? '0' : '1'); return editMsg(q, ...ttView()); }
  if (d === 'yt_tt_disc') { store.set('tt_refresh', null); store.set('tt_user', null); tt.forget(); return editMsg(q, ...ttView('🔌 TikTok disconnected.')); }
  if (d === 'yt_tt_conn') {
    if (!tt.configured()) return editMsg(q, ...ttView());
    const r = ttRedirect();
    if (!r) return send(chatId, '❌ Set <code>PUBLIC_BASE_URL</code> in Railway first.');
    const state = crypto.randomBytes(18).toString('hex');
    store.set('tt_state', state); store.set('tt_state_exp', String(Date.now() + 15 * 60000));
    return send(chatId, `🎵 <b>Connect TikTok</b>\nOpen the button, log in with the TikTok account the videos go to, and allow. The link works 15 minutes.\n\nRedirect URI in your TikTok app must be exactly:\n<code>${esc(r)}</code>`,
      kb([[{ text: '🎵 Log in with TikTok', url: tt.authUrl(state, r) }]]));
  }
  if (d === 'yt_na') return editMsg(q, ...nasheedView());
  if (d === 'yt_na_off') { store.set('nasheed', 'off'); return editMsg(q, ...nasheedView()); }
  if (d === 'yt_na_rand') { store.set('nasheed', 'random'); return editMsg(q, ...nasheedView()); }
  if (d === 'yt_na_vol') { const v = [0.5, 0.7, 0.9, 1.1]; const cur = Number(store.get('nasheed_vol')) || 0.9; store.set('nasheed_vol', String(v[(v.indexOf(cur) + 1) % v.length] || 0.9)); return editMsg(q, ...nasheedView()); }
  if (d === 'yt_na_add') {
    flows.set(q.from.id, { state: 'nasheed_add' });
    return send(chatId, '🕌 Send the nasheed as an <b>audio file</b> (mp3, m4a, ogg… max 20 MB). Add a caption to name it.\n\n<i>Use only nasheeds you have the right to publish (yours, or royalty-free / licensed). A copyrighted one can get the short claimed or muted by YouTube or TikTok.</i>');
  }
  let na;
  if ((na = d.match(/^yt_na_use_([a-f0-9]+)$/))) { store.set('nasheed', na[1]); return editMsg(q, ...nasheedView()); }
  if ((na = d.match(/^yt_na_del_([a-f0-9]+)$/))) { audio.remove(na[1]); return editMsg(q, ...nasheedView('🗑 Removed.')); }
  if ((na = d.match(/^yt_na_try_([a-f0-9]+)$/))) {
    const it = audio.list().find((a) => a.id === na[1]);
    if (it) BOT.sendAudio(chatId, fs.createReadStream(path.join(audio.dir(), it.file)), { caption: `🕌 ${it.name}` }, { filename: it.file }).catch(() => {});
    return null;
  }
  if (d === 'yt_logo') { store.set('logo', store.get('logo') === '1' ? '0' : '1'); return reopen(); }
  if (d === 'yt_style') { store.set('style', cycle(art.STYLE_IDS, store.get('style'))); return reopen(); }
  if (d === 'yt_per') { store.set('per_video', store.get('per_video') === '1' ? '3' : '1'); return reopen(); }
  if (d === 'yt_times') {
    flows.set(q.from.id, { state: 'times' });
    return send(chatId, `🕐 Send the daily times (Tunis time), up to 6, e.g. <code>11:00 19:30</code>.\nNow: <b>${times().join(', ')}</b>\nOne short per time.`);
  }

  let x;
  if ((x = m(/^yt_ex_(\d+)$/))) return editMsg(q, ...excludeView(Number(x[1])));
  if ((x = m(/^yt_xt_(\d+)_(\d+)$/))) {
    const id = Number(x[1]); const ex = store.excludedIds();
    store.setExcluded(ex.includes(id) ? ex.filter((i) => i !== id) : [...ex, id]);
    return editMsg(q, ...excludeView(Number(x[2])));
  }

  if (d === 'yt_conn') {
    if (!yt.configured()) return editMsg(q, helpText(), kb([[B('🔙 Back', 'yt_open')]]));
    const r = redirectUri();
    if (!r) return send(chatId, '❌ The bot does not know its public address. Set <code>PUBLIC_BASE_URL</code> (your Railway domain) in Railway, then try again.');
    const state = crypto.randomBytes(18).toString('hex');
    store.set('oauth_state', state); store.set('oauth_state_exp', String(Date.now() + 15 * 60000));
    return send(chatId,
      '🔗 <b>Connect your YouTube channel</b>\nOpen the button and sign in. <b>If you have several channels</b> (for example a personal one and a brand channel), Google shows a list: choose the channel the shorts must go to. The link works for 15 minutes.\n\n' +
      `The redirect URI in Google Cloud must be exactly:\n<code>${esc(r)}</code>`,
      kb([[{ text: '🔗 Sign in with Google', url: yt.authUrl(state, r) }]]));
  }
  if (d === 'yt_disc') {
    return editMsg(q, '🔌 Disconnect YouTube? The bot stops uploading until you connect again.', kb([[B('Yes, disconnect', 'yt_disc_ok'), B('Cancel', 'yt_open')]]));
  }
  if (d === 'yt_disc_ok') { store.set('refresh_token', null); store.set('channel_title', null); store.set('channel_id', null); yt.forget(); return reopen(); }

  if (d === 'yt_test' || d === 'yt_now') {
    if (d === 'yt_now' && !yt.connected() && !tt.connected()) return send(chatId, '❌ Connect YouTube or TikTok first.');
    send(chatId, `⏳ Making the short… (AI text + ${store.get('images')} images + video, about 1–3 minutes)`);
    produce({ how: d === 'yt_now' ? 'upload' : 'test' })
      .catch((e) => send(chatId, `❌ The short failed: ${esc(e.message)}`));
    return null;
  }

  if ((x = m(/^yt_up_(\d+)$/))) {
    send(chatId, `⬆️ Publishing short #${x[1]}…`);
    publishRow(Number(x[1])).catch(() => {});  // each platform reports success/failure itself
    return null;
  }
  if ((x = m(/^yt_ttup_(\d+)$/))) {
    store.updateVideo(Number(x[1]), { tt_status: null });
    tiktokRow(Number(x[1])).catch(() => {});
    return send(chatId, `🎵 Sending short #${x[1]} to TikTok…`);
  }
  if ((x = m(/^yt_skip_(\d+)$/))) {
    const row = store.video(Number(x[1]));
    if (row && row.status !== 'uploaded') store.updateVideo(row.id, { status: 'skipped' });
    return send(chatId, `⏭ Short #${x[1]} skipped.`);
  }
  if ((x = m(/^yt_regen_(\d+)$/))) {
    const row = store.video(Number(x[1]));
    if (!row) return null;
    if (row.status !== 'uploaded') store.updateVideo(row.id, { status: 'skipped' });
    let ids = []; try { ids = JSON.parse(row.product_ids); } catch (_) {}
    send(chatId, '🔁 Making a new version…');
    produce({ productIds: ids.length ? ids : null, how: 'review', spot: /🌟/.test(row.image_source || '') || /\bG\b/.test(row.slot || '') }).catch((e) => send(chatId, `❌ ${esc(e.message)}`));
    return null;
  }
  if ((x = m(/^yt_pv_(\d+)$/))) {
    const row = store.video(Number(x[1]));
    if (!row || !row.file_path || !fs.existsSync(row.file_path)) return send(chatId, 'ℹ️ That file is gone (files are kept 3 days).');
    return sendPreview(row.id, { test: false });
  }
  if ((x = m(/^yt_th_(\d+)$/))) {
    const row = store.video(Number(x[1]));
    if (!row || !row.thumb_path || !fs.existsSync(row.thumb_path)) return send(chatId, 'ℹ️ No thumbnail file.');
    return BOT.sendPhoto(chatId, fs.createReadStream(row.thumb_path), { caption: `🖼 Thumbnail of short #${row.id}` }, { filename: 'thumb.jpg', contentType: 'image/jpeg' });
  }
  if ((x = m(/^yt_cm_(\d+)$/))) {
    const row = store.video(Number(x[1]));
    return send(chatId, `💬 <b>Comment for #${x[1]}</b>\n\n${esc(row ? row.comment : '')}\n\n<i>Posted automatically once the video is public. YouTube's API cannot pin it — pin it in YouTube Studio if you want it on top.</i>`);
  }
  return null;
}

async function onMessage(msg) {
  if (!msg || !msg.from || !isAdmin(msg.from.id)) return false;
  const f = flows.get(msg.from.id);
  if (!f) return false;
  const text = (msg.text || '').trim();
  if (f.state === 'study') {
    flows.delete(msg.from.id);
    if (!yt.connected()) { send(msg.chat.id, '❌ Connect YouTube first.'); return true; }
    send(msg.chat.id, `⏳ Studying “${esc(text)}” on YouTube…`);
    const st = await research.study(text, { lang: store.get('lang') }).catch((e) => ({ error: e.message }));
    if (st.error) send(msg.chat.id, `❌ ${esc(st.error)}`);
    else send(msg.chat.id, research.report(st), kb([[B('🔄 Study again now', `yt_str_${Buffer.from(st.query).toString('base64url').slice(0, 50)}`), B('📊 Other studies', 'yt_study')]]));
    return true;
  }
  if (f.state === 'nasheed_add') {
    const file = msg.audio || msg.voice || msg.document;
    if (!file) { send(msg.chat.id, '❌ Send an audio file (or tap 🔙 to stop).'); return true; }
    flows.delete(msg.from.id);
    try {
      const url = await BOT.getFileLink(file.file_id);
      const r = await require('axios').get(url, { responseType: 'arraybuffer', timeout: 60000 });
      const ext = String(file.file_name || (msg.voice ? 'voice.ogg' : 'audio.mp3')).split('.').pop();
      const name = msg.caption || file.title || file.file_name || 'Nasheed';
      const res = await audio.add(Buffer.from(r.data), name, ext);
      if (!res.ok) { send(msg.chat.id, `❌ ${esc(res.reason)}`); return true; }
      if ((store.get('nasheed') || 'off') === 'off') store.set('nasheed', res.item.id);
      send(msg.chat.id, `✅ Added: <b>${esc(res.item.name)}</b> (${res.item.seconds}s).`, kb([[B('🕌 Nasheeds', 'yt_na')]]));
    } catch (e) { send(msg.chat.id, `❌ Could not read the file: ${esc(e.message)}`); }
    return true;
  }
  if (f.state === 'spot_time') {
    const t = parseTimes(text);
    if (!t || t.length !== 1) { send(msg.chat.id, '❌ One time please, e.g. <code>13:00</code>'); return true; }
    flows.delete(msg.from.id);
    store.set('spot_time', t[0]);
    send(msg.chat.id, `✅ The Gemini short is made every day at <b>${t[0]}</b> (Tunis time).`, kb([[B('📺 YouTube Shorts', 'yt_open')]]));
    return true;
  }
  if (f.state === 'times') {
    const t = parseTimes(text);
    if (!t || !t.length) { send(msg.chat.id, '❌ Not understood. Example: <code>11:00 19:30</code>'); return true; }
    flows.delete(msg.from.id);
    store.set('times', t.join(' '));
    send(msg.chat.id, `✅ Daily times: <b>${t.join(', ')}</b> (Tunis time).`, kb([[B('📺 YouTube Shorts', 'yt_open')]]));
    return true;
  }
  return false;
}

// ── Google sign-in callback ──────────────────────────────────────────────────
function page(title, body) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;line-height:1.5">
<h2>${title}</h2><p>${body}</p></body>`;
}
function mount(app) {
  app.get('/tt/oauth/callback', async (req, res) => {
    const { code, state, error, error_description: ed } = req.query || {};
    const okState = state && state === store.get('tt_state') && Date.now() < Number(store.get('tt_state_exp') || 0);
    if (error) return res.status(400).send(page('TikTok not connected', `TikTok said: ${esc(error)} ${esc(ed || '')}`));
    if (!okState || !code) return res.status(400).send(page('Link expired', 'In Telegram: 📺 YouTube Shorts → 🎵 TikTok → 🔗 Connect TikTok.'));
    store.set('tt_state', null);
    try {
      const tok = await tt.exchange(String(code), ttRedirect());
      if (!tok.refresh_token) return res.status(400).send(page('Not connected', 'TikTok did not return a long-term login. Try again.'));
      const u = await tt.userInfo(tok.access_token).catch(() => null);
      store.set('tt_refresh', tok.refresh_token);
      store.set('tt_user', u ? u.name : (tok.open_id || 'TikTok account'));
      tt.forget();
      notifyAdmins(`✅ <b>TikTok connected</b>: ${esc(store.get('tt_user'))}\nEvery new short also goes to TikTok (${tt.mode() === 'inbox' ? '📥 as a draft in your inbox' : '🚀 directly'}).`, kb([[B('🎵 TikTok', 'yt_tt')]]));
      res.send(page('TikTok connected ✅', `Account: <b>${esc(store.get('tt_user'))}</b>. You can close this page.`));
    } catch (e) { res.status(500).send(page('TikTok not connected', esc(e.message))); }
  });
  app.get('/yt/oauth/callback', async (req, res) => {
    const { code, state, error } = req.query || {};
    const okState = state && state === store.get('oauth_state') && Date.now() < Number(store.get('oauth_state_exp') || 0);
    if (error) return res.status(400).send(page('Not connected', `Google said: ${esc(error)}. Go back to Telegram and try again.`));
    if (!okState || !code) return res.status(400).send(page('Link expired', 'This sign-in link is expired or was already used. In Telegram: 📺 YouTube Shorts → 🔗 Connect YouTube.'));
    store.set('oauth_state', null);
    try {
      const tok = await yt.exchange(String(code), redirectUri());
      if (!tok.refresh_token) {
        return res.status(400).send(page('One more step', 'Google did not give a long-term login. Open myaccount.google.com/permissions, remove this app, then connect again from Telegram.'));
      }
      const ch = await yt.channel(tok.access_token).catch(() => null);
      store.set('refresh_token', tok.refresh_token);
      store.set('channel_id', ch ? ch.id : null);
      store.set('channel_title', ch ? ch.title : null);
      store.set('connected_at', new Date().toISOString());
      yt.forget();
      // the owner wants it automatic: daily schedule ON + upload by itself, from the first connection
      store.set('mode', 'auto');
      if (store.get('auto') !== '1') store.set('auto', '1');
      notifyAdmins(`✅ <b>YouTube connected</b>: ${esc(ch ? ch.title : 'channel')}\n<i>Not the right channel? 📺 → 🔌 Disconnect → 🔗 Connect and pick the other one in Google's list.</i>\n🤖 Automatic upload is ON — one short every day at ${times().join(', ')} (Tunis time).` + (ch ? '' : '\n⚠️ This Google account has no YouTube channel yet — create one, then connect again.'),
        kb([[B('📺 YouTube Shorts', 'yt_open')]]));
      res.send(page('YouTube connected ✅', `Channel: <b>${esc(ch ? ch.title : '—')}</b>. You can close this page and go back to Telegram.`));
    } catch (e) {
      LOG.warn && LOG.warn(`[yt] oauth: ${e.message}`);
      res.status(500).send(page('Not connected', esc(e.message)));
    }
  });
}

// ── wiring ───────────────────────────────────────────────────────────────────
function open(chatId) { return mainMenu().then(([t, k]) => send(chatId, t, k)); }

function init(bot, opts = {}) {
  BOT = bot;
  ADMINS = new Set((opts.adminIds || []).map(Number));
  LOG = opts.logger || console;
  store.init();
  research.init();
  if (opts.app) mount(opts.app);
  bot.getMe().then((me) => { BOT_USERNAME = (me && me.username) || ''; }).catch(() => {});
  bot.on('callback_query', (q) => { onCallback(q).catch(() => {}); });
  bot.on('message', (msg) => { onMessage(msg).catch(() => {}); });
  setInterval(() => { tick().catch((e) => LOG.warn && LOG.warn(`[yt] tick: ${e.message}`)); }, 60000);
  LOG.info && LOG.info(`[yt] YouTube Shorts ready (channel ${yt.connected() ? 'connected' : 'not connected'}, daily ${store.get('auto') === '1' ? 'ON' : 'OFF'})`);
}

// V167.83: used by the dashboard app (⚙️ Marketing)
const app = {
  status() {
    return { yt: { configured: yt.configured(), connected: yt.connected(), channel: store.get('channel_title') || null },
      tt: { connected: tt.connected ? tt.connected() : false }, today: String(todayLine()).replace(/<[^>]+>/g, ''), times: times() };
  },
  connectUrl() {
    if (!yt.configured()) throw new Error('YouTube is not set up in Railway (YT_CLIENT_ID / YT_CLIENT_SECRET)');
    const r = redirectUri();
    if (!r) throw new Error('set PUBLIC_BASE_URL (your Railway domain) in Railway first');
    const state = crypto.randomBytes(18).toString('hex');
    store.set('oauth_state', state); store.set('oauth_state_exp', String(Date.now() + 15 * 60000));
    return { url: yt.authUrl(state, r), redirect: r };
  },
  disconnect() { store.set('refresh_token', null); store.set('channel_title', null); store.set('channel_id', null); yt.forget(); return { ok: true }; },
  make(how) {
    if (how === 'upload' && !yt.connected() && !tt.connected()) throw new Error('connect YouTube or TikTok first');
    produce({ how: how === 'upload' ? 'upload' : 'test' }).catch((e) => LOG.warn && LOG.warn(`[yt] app make: ${e.message}`));
    return { ok: true };
  },
  spotlight() { produce({ how: 'test', spot: true }).catch(() => {}); return { ok: true }; },
  async check() {
    const r = await ai.selfTest();
    let ytLine = 'not connected', ttLine = 'not connected';
    if (yt.connected()) ytLine = await yt.channel().then((c) => `✅ ${c ? c.title : 'connected'}`).catch((e) => `❌ ${e.message}`);
    if (tt.connected()) ttLine = await tt.userInfo().then((u) => `✅ ${u ? u.name : 'connected'}`).catch((e) => `❌ ${e.message}`);
    return { text: r.text, image: r.image, models: r.models || [], youtube: ytLine, tiktok: ttLine, video: await video.available() };
  },
  parseTimes,
};

module.exports = { init, open, app, _test: { produce, uploadRow, followUps, tick, parseTimes, mainMenu, route, onMessage, mount,
  setBotUsername: (u) => { BOT_USERNAME = u; }, setBot: (b, admins) => { BOT = b; ADMINS = new Set(admins.map(Number)); } } };
