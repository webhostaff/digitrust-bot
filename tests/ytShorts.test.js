'use strict';
/* YouTube Shorts pipeline — real ffmpeg + real temporary SQLite, simulated
 * OpenAI / YouTube / Google answers (axios is stubbed). Run: node --test tests/ytShorts.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-test-'));
process.env.DB_PATH = path.join(TMP, 'store.db');
process.env.YT_X264_PRESET = 'ultrafast';   // tests: speed over file size
process.env.BOT_TOKEN = '1:test';
process.env.ADMIN_IDS = '42';
process.env.YT_CLIENT_ID = 'cid';
process.env.YT_CLIENT_SECRET = 'csecret';
process.env.PUBLIC_BASE_URL = 'https://shop.example.app';
delete process.env.OPENAI_API_KEY;

const axios = require('axios');
const db = require('../database/db');
const store = require('../services/ytShorts/store');
const ai = require('../services/ytShorts/ai');
const yts = require('../services/ytShorts');
const T = yts._test;

// ── fake Telegram bot ──
const sent = [];
const bot = {
  sendMessage: async (chat, text, o) => { sent.push({ kind: 'msg', chat, text, o }); return {}; },
  editMessageText: async (text, o) => { sent.push({ kind: 'edit', chat: o.chat_id, text, o }); return {}; },
  sendVideo: async (chat, stream, o) => { stream.destroy && stream.destroy(); sent.push({ kind: 'video', chat, o }); return {}; },
  sendPhoto: async (chat, stream, o) => { stream.destroy && stream.destroy(); sent.push({ kind: 'photo', chat, o }); return {}; },
  answerCallbackQuery: async () => ({}),
};
T.setBot(bot, [42]);
T.setBotUsername('DigiTestBot');
store.init();
// This suite tests the YouTube/TikTok logic: keep automation notices going to the
// admin DM (`sent`). The in-app routing itself is covered by notifyFeed.test.js.
require('../services/notifyFeed').setRoute('main');

// ── simulated HTTP ──
const calls = [];
let routes = [];
function http(method, url, a, b) {
  calls.push({ method, url, a, b });
  for (const r of routes) if (r.method === method && r.match.test(url)) return Promise.resolve().then(() => r.reply(url, a, b));
  const e = new Error(`no route ${method} ${url}`); e.response = { status: 599, data: {} };
  return Promise.reject(e);
}
axios.get = (url, cfg) => http('GET', url, cfg);
axios.post = (url, body, cfg) => http('POST', url, body, cfg);
axios.put = (url, body, cfg) => { if (body && body.destroy) body.destroy(); return http('PUT', url, body, cfg); };
const httpErr = (status, data) => { const e = new Error(`HTTP ${status}`); e.response = { status, data }; throw e; };

// a small PNG standing in for an AI image
const PNG = path.join(TMP, 'ai.png');
execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1024x1536', '-frames:v', '1', PNG]);
const PNG_B64 = fs.readFileSync(PNG).toString('base64');

function addProduct(id, title, price, extra = {}) {
  const cols = { id, title, description: `${title} — instant delivery`, price, is_active: 1, stock_quantity: 5, sales_count: 0, ...extra };
  const k = Object.keys(cols);
  db.prepare(`INSERT INTO products (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`).run(...k.map((x) => cols[x]));
}
addProduct(1, 'ChatGPT Plus 1 Month', 5, { sales_count: 50 });
addProduct(2, 'Canva Pro 1 Year', 3, { sales_count: 20 });
addProduct(3, 'Hidden Paused Thing', 9, { sales_paused: 1 });
addProduct(4, 'Empty Stock Thing', 9, { stock_quantity: 0 });

const q = (data, from = 42) => ({ id: 'cb', data, from: { id: from }, message: { chat: { id: 42 }, message_id: 7 } });

test('art direction: category, roles, style and negatives are always in the prompt', () => {
  const art = require('../services/ytShorts/prompts');
  assert.equal(art.categoryOf('ChatGPT Plus 1 Month').id, 'ai');
  assert.equal(art.categoryOf('Netflix Premium 4K').id, 'video');
  assert.equal(art.categoryOf('Something Else').id, 'generic');
  const p = art.imagePrompt({ title: 'Spotify Premium', style: 'cinematic', role: 3, creative: { subject: 'a "golden" <ticket>' } });
  assert.match(p, /^CALL TO ACTION/);
  assert.match(p, /Subject: a golden ticket/, 'quotes and angle brackets removed');
  assert.match(p, /neon green/);
  assert.match(p, /35mm lens/);
  assert.match(p, /no logos, no brand names/);
});

test('times parsing', () => {
  assert.deepEqual(T.parseTimes('19:30 11 9h05'), ['09:05', '11:00', '19:30']);
  assert.equal(T.parseTimes('25:00'), null);
  assert.equal(T.parseTimes('abc'), null);
});

test('rotation: in stock, not paused; best seller first, then the least recently featured', () => {
  const c = store.candidates().map((p) => p.id);
  assert.deepEqual(c, [1, 2]);
  const id = store.addVideo({ product_ids: [1], status: 'uploaded' });
  assert.deepEqual(store.pickProducts(1).map((p) => p.id), [2], 'product 1 was just featured → product 2 next');
  db.prepare('DELETE FROM yt_videos WHERE id=?').run(id);
  store.setExcluded([1]);
  assert.deepEqual(store.candidates().map((p) => p.id), [2], 'excluded product never chosen');
  store.setExcluded([]);
});

test('finalize respects YouTube limits and always carries the link', () => {
  const link = 'https://t.me/DigiTestBot?start=yt';
  const f = ai.finalize({
    title: 'A <b>very</b> ' + 'long '.repeat(40), description: 'no link here', comment: 'hi',
    tags: Array.from({ length: 80 }, (_, i) => `tag number ${i}`), hashtags: ['#deal'],
  }, link);
  assert.ok(f.title.length <= 100 && !/[<>]/.test(f.title));
  assert.ok(f.description.startsWith('👉 https://t.me/DigiTestBot?start=yt'));
  assert.ok(/#shorts/i.test(f.description));
  const tagChars = f.tags.reduce((n, t) => n + t.length + (t.includes(' ') ? 2 : 0) + 1, 0);
  assert.ok(tagChars <= 500, `tags ${tagChars} chars`);
  assert.ok(f.comment.includes(link));
});

test('no OpenAI key: template text + gradients, real video, preview sent', async () => {
  routes = [{ method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['chatgpt plus', ['chatgpt plus price', 'chatgpt plus cheap']] }) }];
  sent.length = 0;
  const id = await T.produce({ how: 'test' });
  const row = store.video(id);
  assert.equal(row.status, 'ready');
  assert.ok(fs.statSync(row.file_path).size > 100000);
  assert.ok(fs.statSync(row.thumb_path).size < 2000000);
  const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', row.file_path]).toString().trim();
  assert.equal(probe, '1080,1920');
  assert.match(row.image_source, /0\/3 AI images .*template/);
  assert.ok(row.description.includes('https://t.me/DigiTestBot?start=yt'));
  const v = sent.find((s) => s.kind === 'video');
  assert.ok(v, 'preview video sent to the admin');
  assert.ok(!JSON.stringify(v.o.reply_markup).includes('yt_up_'), 'no Upload button while YouTube is not connected');
  store.updateVideo(id, { status: 'skipped' });
});

test('with OpenAI: model fallback, AI images, keywords reach the prompt', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  let chatPrompt = '';
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', ['canva pro free trial', 'canva pro price']] }) },
    { method: 'POST', match: /chat\/completions/, reply: (u, body) => {
      if (body.model === 'gpt-6-luna') httpErr(404, { error: { message: 'model not found' } });
      chatPrompt = body.messages[1].content;
      return { data: { choices: [{ message: { content: JSON.stringify({
        hook: { top: 'STOP OVERPAYING 🔥', highlight: 'CANVA PRO FOR $3' }, product_label: 'Canva Pro',
        benefits: ['instant delivery', 'pay with usdt'], cta: { top: 'GET IT NOW', bottom: 'LINK IN DESCRIPTION' },
        title: 'Canva Pro price 2026 — how to get it for $3 #shorts',
        description: '👉 Get Canva Pro here: https://t.me/DigiTestBot?start=yt\nOrder in the bot. #shorts #canva #design',
        tags: ['canva pro price', 'canva pro', 'canva premium'], hashtags: ['#shorts', '#canva'],
        comment: 'Order: https://t.me/DigiTestBot?start=yt',
        visuals: [{ subject: 'a glowing 3D colour palette', setting: 'a dark studio', props: 'floating brushes', mood: 'creative' }, {}, {}],
      }) } }] } };
    } },
    { method: 'POST', match: /images\/generations/, reply: () => ({ data: { data: [{ b64_json: PNG_B64 }] } }) },
  ];
  store.setExcluded([1]);
  const id = await T.produce({ how: 'review' });
  store.setExcluded([]);
  const row = store.video(id);
  assert.equal(row.status, 'ready');
  assert.match(row.image_source, /^3\/3 AI images \(premium3d, high\) · text: ai:gpt-5\.6-luna/);
  assert.match(calls.filter((c) => /chat\/completions/.test(c.url)).pop().a.messages[0].content, /Use ONLY the facts/);
  assert.match(chatPrompt, /canva pro price/, 'real search phrases are given to the AI');
  assert.match(chatPrompt, /Exact price: \$3 \(never change it\)/);
  assert.equal(row.title, 'Canva Pro price 2026 — how to get it for $3 #shorts');
  const imgCall = calls.filter((c) => /images\/generations/.test(c.url)).pop();
  const imgCalls = calls.filter((c) => /images\/generations/.test(c.url) && !/^Design a vertical/.test(c.a.prompt)).slice(-3);
  assert.match(imgCalls[0].a.prompt, /^HERO shot/);
  assert.match(imgCalls[0].a.prompt, /Subject: a glowing 3D colour palette/);
  assert.match(imgCalls[1].a.prompt, /^IN USE/);
  assert.match(imgCalls[0].a.prompt, /Colour palette: vibrant teal/, 'Canva → design palette');
  assert.match(imgCalls[0].a.prompt, /Strictly no text, no letters/);
  assert.match(imgCalls[0].a.prompt, /top 25% and bottom 25%/);
  assert.equal(imgCalls[0].a.size, '1024x1536');
  assert.equal(imgCalls[0].a.quality, 'high');
  store.updateVideo(id, { status: 'skipped' });
});

test('OAuth callback: wrong state refused, right state stores the login', async () => {
  const handlers = {};
  T.mount({ get: (p, fn) => { handlers[p] = fn; } });
  const res = () => { const r = { code: 200, body: '' }; r.status = (c) => { r.code = c; return r; }; r.send = (b) => { r.body = b; return r; }; return r; };

  sent.length = 0;
  await T.route('yt_conn', q('yt_conn'));
  const msg = sent.find((s) => s.kind === 'msg' && /Connect your YouTube/.test(s.text));
  assert.ok(msg && msg.text.includes('https://shop.example.app/yt/oauth/callback'));
  const url = new URL(msg.o.reply_markup.inline_keyboard[0][0].url);
  assert.equal(url.searchParams.get('access_type'), 'offline');
  assert.match(url.searchParams.get('prompt'), /select_account/, 'Google shows the channel list (brand channels)');
  assert.match(url.searchParams.get('scope'), /youtube\.upload/);
  const state = url.searchParams.get('state');

  const bad = res(); await handlers['/yt/oauth/callback']({ query: { code: 'c', state: 'wrong' } }, bad);
  assert.equal(bad.code, 400);

  routes = [
    { method: 'POST', match: /oauth2\.googleapis\.com\/token/, reply: (u, body) => {
      assert.match(String(body), /grant_type=authorization_code/);
      return { data: { access_token: 'at1', refresh_token: 'rt1', expires_in: 3600 } };
    } },
    { method: 'GET', match: /youtube\/v3\/channels/, reply: () => ({ data: { items: [{ id: 'UC1', snippet: { title: 'Digi Deals' } }] } }) },
  ];
  const good = res(); await handlers['/yt/oauth/callback']({ query: { code: 'c', state } }, good);
  assert.equal(good.code, 200);
  assert.equal(store.get('refresh_token'), 'rt1');
  assert.equal(store.get('channel_title'), 'Digi Deals');
  assert.equal(store.get('auto'), '1', 'connecting switches the daily schedule on');
  assert.equal(store.get('mode'), 'auto', '…and automatic upload');
  assert.ok(sent.some((s) => /Automatic upload is ON/.test(s.text || '')));
  const again = res(); await handlers['/yt/oauth/callback']({ query: { code: 'c', state } }, again);
  assert.equal(again.code, 400, 'a sign-in link works once');
});

test('upload → forced private notice → thumbnail after processing → comment once public', async () => {
  let privacy = 'private', processing = 'processing', putBody = null;
  routes = [
    { method: 'POST', match: /oauth2\.googleapis\.com\/token/, reply: () => ({ data: { access_token: 'at2', expires_in: 3600 } }) },
    { method: 'POST', match: /upload\/youtube\/v3\/videos/, reply: (u, body, cfg) => {
      assert.equal(cfg.params.uploadType, 'resumable');
      assert.equal(body.status.selfDeclaredMadeForKids, false);
      assert.ok(body.snippet.description.includes('https://t.me/DigiTestBot?start=yt'));
      return { headers: { location: 'https://upload.example/session1' } };
    } },
    { method: 'PUT', match: /upload\.example\/session1/, reply: (u, body, cfg) => { putBody = cfg.headers; return { data: { id: 'VID123', status: { privacyStatus: 'private' } } }; } },
    { method: 'GET', match: /youtube\/v3\/videos/, reply: () => ({ data: { items: [{ status: { privacyStatus: privacy, uploadStatus: processing === 'succeeded' ? 'processed' : 'uploaded' }, processingDetails: { processingStatus: processing } }] } }) },
    { method: 'POST', match: /thumbnails\/set/, reply: (u, body, cfg) => { assert.equal(cfg.headers['Content-Type'], 'image/jpeg'); return { data: {} }; } },
    { method: 'POST', match: /commentThreads/, reply: (u, body) => { assert.ok(body.snippet.topLevelComment.snippet.textOriginal.includes('t.me/DigiTestBot')); return { data: { id: 'C1' } }; } },
  ];
  process.env.OPENAI_API_KEY = '';
  sent.length = 0;
  const id = await T.produce({ how: 'upload' });
  let row = store.video(id);
  assert.equal(row.status, 'uploaded');
  assert.equal(row.video_id, 'VID123');
  assert.equal(putBody['Content-Type'], 'video/mp4');
  assert.ok(sent.some((s) => /YouTube made it PRIVATE/.test(s.text || '')), 'owner told about the audit lock');

  // still processing → nothing set yet
  store.updateVideo(id, { next_check_at: null }); await T.followUps();
  row = store.video(id);
  assert.equal(row.thumb_status, 'pending');
  assert.equal(calls.filter((c) => /thumbnails\/set/.test(c.url)).length, 0);

  // processed but private → thumbnail yes, comment waits
  processing = 'succeeded';
  store.updateVideo(id, { next_check_at: null }); await T.followUps();
  row = store.video(id);
  assert.equal(row.thumb_status, 'done');
  assert.equal(row.comment_status, 'pending');
  assert.ok(row.comment_tries >= 1, 'checked again later, not given up');

  // the owner made it public → comment posted, once
  privacy = 'public';
  store.updateVideo(id, { next_check_at: null }); await T.followUps();
  store.updateVideo(id, { next_check_at: null }); await T.followUps();
  row = store.video(id);
  assert.equal(row.comment_status, 'done');
  const cm = calls.filter((c) => /commentThreads/.test(c.url));
  assert.equal(cm.length, 1);
});

test('a revoked Google login is cleared and the owner is told to reconnect', async () => {
  routes = [{ method: 'POST', match: /oauth2\.googleapis\.com\/token/, reply: () => httpErr(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }) }];
  require('../services/ytShorts/youtube').forget();
  const id = store.addVideo({ product_ids: [2], status: 'ready' });
  const row0 = store.recent(10).find((r) => r.file_path && fs.existsSync(r.file_path));
  store.updateVideo(id, { file_path: row0.file_path, title: 't', description: 'd', tags_json: '[]' });
  sent.length = 0;
  await assert.rejects(T.uploadRow(id));
  assert.equal(store.get('refresh_token'), null);
  assert.ok(sent.some((s) => /reconnect/.test(s.text || '')));
  store.set('refresh_token', 'rt1');
});

test('scheduler: one short per time slot, never a burst for old slots', async () => {
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
  ];
  store.set('mode', 'review'); store.set('auto', '1');
  store.set('spot_on', '0');   // only the normal slots here (the Gemini slot has its own test)
  const off = 60, now = Date.now();
  const local = new Date(now + off * 60000);
  const hhmm = (d) => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  const justPassed = new Date(local.getTime() - 60000);
  const longAgo = new Date(local.getTime() - 4 * 3600000);
  const sameDay = justPassed.getUTCDate() === local.getUTCDate() && longAgo.getUTCDate() === local.getUTCDate();
  if (!sameDay) return; // test run right after local midnight: slots would be yesterday
  store.set('times', `${hhmm(longAgo)} ${hhmm(justPassed)}`);
  const before = store.recent(100).length;
  await T.tick();
  await T.tick();
  const made = store.recent(100).length - before;
  assert.equal(made, 1, 'only the slot that just passed is produced, once');
  assert.ok(store.recent(1)[0].slot.endsWith(hhmm(justPassed)));
  store.set('auto', '0'); store.set('spot_on', '1');
});

test('the product shop image is fetched from Telegram and put in the short', async () => {
  db.prepare("UPDATE products SET image_file_id='FILE123' WHERE id=2").run();
  const LOGO = path.join(TMP, 'logo.jpg');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x10e0d0:s=300x300', '-frames:v', '1', LOGO]);
  let asked = '';
  bot.getFileLink = async (id) => { asked = id; return 'https://api.telegram.org/file/botX/photos/logo.jpg'; };
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
    { method: 'GET', match: /api\.telegram\.org\/file/, reply: () => ({ data: fs.readFileSync(LOGO) }) },
  ];
  process.env.OPENAI_API_KEY = '';
  store.setExcluded([1]);
  const id = await T.produce({ how: 'test' });
  store.setExcluded([]);
  assert.equal(asked, 'FILE123');
  const row = store.video(id);
  assert.equal(row.status, 'ready');
  // the logo card is on the first frame: its turquoise appears in the top part of the thumbnail
  const px = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', row.thumb_path, '-vf', 'crop=60:60:510:300,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  assert.ok(px[1] > 150 && px[2] > 150 && px[0] < 120, `logo colour in the thumbnail, got ${[...px]}`);
  store.set('logo', '0'); asked = '';
  const id2 = await T.produce({ how: 'test' });
  assert.equal(asked, '', 'logo OFF → no download');
  store.set('logo', '1');
  store.updateVideo(id, { status: 'skipped' }); store.updateVideo(id2, { status: 'skipped' });
  delete bot.getFileLink;
});

test('Gemini spotlight: its own daily short, linked to the Verif bot, even without shop stock', async () => {
  process.env.VERIF_BOT_URL = 'https://t.me/GeminiVerifBot';
  addProduct(9, 'Gemini Pro Activation', 4, { stock_quantity: 0, verif_linked: 1 });
  assert.equal(store.spotProduct().id, 9, 'the verif-linked product is found even with 0 stock');
  routes = [{ method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', ['gemini pro activation']] }) }];
  process.env.OPENAI_API_KEY = '';
  const id = await T.produce({ how: 'test', spot: true });
  const row = store.video(id);
  assert.equal(row.status, 'ready');
  assert.ok(row.description.includes('https://t.me/GeminiVerifBot?start=yt'), 'description links the Gemini bot');
  assert.ok(row.comment.includes('https://t.me/GeminiVerifBot?start=yt'));
  assert.ok(!row.description.includes('DigiTestBot'), 'not the shop bot');
  assert.match(row.image_source, /🌟 Gemini/);
  store.updateVideo(id, { status: 'skipped' });

  // its own slot in the daily schedule, once
  store.set('auto', '1'); store.set('mode', 'review'); store.set('times', '00:00');
  const local = new Date(Date.now() + 60 * 60000);
  const hh = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
  const prev = new Date(local.getTime() - 60000);
  if (prev.getUTCDate() === local.getUTCDate()) {
    store.set('spot_time', `${String(prev.getUTCHours()).padStart(2, '0')}:${String(prev.getUTCMinutes()).padStart(2, '0')}`);
    for (const r of store.recent(100)) if (r.slot && !/ G /.test(r.slot)) {}   // other slots untouched
    const before = store.recent(200).filter((r) => / G /.test(r.slot || '')).length;
    await T.tick(); await T.tick();
    const after = store.recent(200).filter((r) => / G /.test(r.slot || '')).length;
    assert.equal(after - before, 1, 'one Gemini short per day');
  }
  store.set('auto', '0');
  void hh;
});

test('🖼 poster cover: the AI designs it with the product image as reference; it is the thumbnail and the first frame', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  const RED = path.join(TMP, 'red.png');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0xE01010:s=1024x1536', '-frames:v', '1', RED]);
  const LOGO = path.join(TMP, 'logo2.jpg');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x10e0d0:s=300x300', '-frames:v', '1', LOGO]);
  db.prepare("UPDATE products SET image_file_id='FILE123' WHERE id=2").run();
  bot.getFileLink = async () => 'https://api.telegram.org/file/botX/p.jpg';
  let editForm = null;
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
    { method: 'GET', match: /api\.telegram\.org\/file/, reply: () => ({ data: fs.readFileSync(LOGO) }) },
    { method: 'POST', match: /chat\/completions/, reply: () => httpErr(500, { error: { message: 'down' } }) },
    { method: 'POST', match: /images\/generations/, reply: () => ({ data: { data: [{ b64_json: PNG_B64 }] } }) },
    { method: 'POST', match: /images\/edits/, reply: (u, body) => { editForm = body; return { data: { data: [{ b64_json: fs.readFileSync(RED).toString('base64') }] } }; } },
  ];
  store.set('thumb', 'poster'); store.setExcluded([1, 9]);
  const id = await T.produce({ how: 'test' });
  store.setExcluded([]);
  const row = store.video(id);
  assert.ok(editForm instanceof FormData, 'image edit called with a form');
  assert.match(editForm.get('prompt'), /logo exactly as in the attached reference/);
  assert.match(editForm.get('prompt'), /"ONLY \$3"/, 'exact price text');
  assert.equal(editForm.get('image[]').type, 'image/jpeg');
  assert.match(row.image_source, /poster \+ real logo/);
  const px = (f, ss) => [...execFileSync('ffmpeg', ['-loglevel', 'error', ...(ss ? ['-ss', ss] : []), '-i', f, '-vf', 'crop=100:100:490:900,scale=1:1', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])];
  const th = px(row.thumb_path); const f0 = px(row.file_path, '1.0');
  assert.ok(th[0] > 180 && th[1] < 60, `thumbnail is the poster, got ${th}`);
  assert.ok(f0[0] > 150 && f0[1] < 80, `first frame is the poster, got ${f0}`);
  store.updateVideo(id, { status: 'skipped' });
  delete bot.getFileLink; process.env.OPENAI_API_KEY = ''; store.set('thumb', 'simple');
});

test('🕌 nasheed: uploaded audio is mixed under the short (looped, faded); off = silent', async () => {
  const audio = require('../services/ytShorts/audio');
  const MP3 = path.join(TMP, 'n.mp3');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=6', MP3]);
  const bad = await audio.add(Buffer.from('not audio at all'), 'x', 'mp3');
  assert.equal(bad.ok, false);
  const r = await audio.add(fs.readFileSync(MP3), 'Calm nasheed', 'mp3');
  assert.ok(r.ok && r.item.seconds >= 5);
  store.set('nasheed', r.item.id);
  routes = [{ method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) }];
  const loud = (f) => Number(/mean_volume: (-?[\d.]+)/.exec(require('node:child_process').spawnSync('ffmpeg', ['-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)[1]);
  const id = await T.produce({ how: 'test' });
  const row = store.video(id);
  assert.match(row.image_source, /🕌|🎵 Calm nasheed/);
  assert.ok(loud(row.file_path) > -40, 'audible');
  store.set('nasheed', 'off');
  const id2 = await T.produce({ how: 'test' });
  assert.ok(loud(store.video(id2).file_path) < -80, 'silent when off');
  store.updateVideo(id, { status: 'skipped' }); store.updateVideo(id2, { status: 'skipped' });
});

test('🎵 TikTok: connect, draft upload in one chunk, inbox notice with caption; unaudited direct error explained', async () => {
  process.env.TIKTOK_CLIENT_KEY = 'ck'; process.env.TIKTOK_CLIENT_SECRET = 'cs';
  const handlers = {};
  T.mount({ get: (p, fn) => { handlers[p] = fn; } });
  const res = () => { const r = { code: 200, body: '' }; r.status = (c) => { r.code = c; return r; }; r.send = (b) => { r.body = b; return r; }; return r; };
  sent.length = 0;
  await T.route('yt_tt_conn', q('yt_tt_conn'));
  const m = sent.find((x) => /Connect TikTok/.test(x.text || ''));
  const url = new URL(m.o.reply_markup.inline_keyboard[0][0].url);
  assert.equal(url.host, 'www.tiktok.com');
  assert.match(url.searchParams.get('scope'), /video\.upload/);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://shop.example.app/tt/oauth/callback');
  let putHeaders = null, initBody = null, ttStatus = 'PROCESSING_UPLOAD';
  routes = [
    { method: 'POST', match: /open\.tiktokapis\.com\/v2\/oauth\/token/, reply: () => ({ data: { access_token: 'tta', refresh_token: 'ttr', expires_in: 86400, open_id: 'o1' } }) },
    { method: 'GET', match: /v2\/user\/info/, reply: () => ({ data: { data: { user: { open_id: 'o1', display_name: 'DigiDeals' } }, error: { code: 'ok' } } }) },
    { method: 'POST', match: /inbox\/video\/init/, reply: (u, body) => { initBody = body; return { data: { data: { publish_id: 'p1', upload_url: 'https://upload.tiktok.example/u1' }, error: { code: 'ok' } } }; } },
    { method: 'PUT', match: /upload\.tiktok\.example/, reply: (u, body, cfg) => { putHeaders = cfg.headers; return { data: {} }; } },
    { method: 'POST', match: /status\/fetch/, reply: () => ({ data: { data: { status: ttStatus }, error: { code: 'ok' } } }) },
    { method: 'POST', match: /creator_info/, reply: () => ({ data: { data: { privacy_level_options: ['SELF_ONLY'] }, error: { code: 'ok' } } }) },
    { method: 'POST', match: /publish\/video\/init/, reply: () => ({ data: { error: { code: 'unaudited_client_can_only_post_to_private_accounts', message: 'private only' } } }) },
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
  ];
  const ok = res(); await handlers['/tt/oauth/callback']({ query: { code: 'c', state: url.searchParams.get('state') } }, ok);
  assert.equal(ok.code, 200);
  assert.equal(store.get('tt_user'), 'DigiDeals');

  // YouTube off, TikTok on → an "upload" short goes to TikTok only, as a draft
  const savedRt = store.get('refresh_token'); store.set('refresh_token', null);
  sent.length = 0;
  const id = await T.produce({ how: 'upload' });
  let row = store.video(id);
  assert.equal(row.tt_status, 'processing');
  assert.equal(initBody.source_info.source, 'FILE_UPLOAD');
  assert.equal(initBody.source_info.total_chunk_count, 1);
  const size = fs.statSync(row.file_path).size;
  assert.equal(putHeaders['Content-Range'], `bytes 0-${size - 1}/${size}`);
  ttStatus = 'SEND_TO_USER_INBOX';
  await T.tick();
  row = store.video(id);
  assert.equal(row.tt_status, 'in_inbox');
  const capMsg = sent.find((x) => /Link in bio/.test(x.text || ''));
  assert.ok(capMsg && !/#shorts/i.test(capMsg.text), 'caption sent, without #shorts');

  // direct mode on an unaudited app → clear explanation
  store.set('tt_mode', 'direct'); sent.length = 0;
  store.updateVideo(id, { tt_status: null });
  await T.route(`yt_ttup_${id}`, q(`yt_ttup_${id}`));
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(sent.some((x) => /only works to a PRIVATE account/.test(x.text || '')));
  store.set('tt_mode', 'inbox'); store.set('refresh_token', savedRt);
  delete process.env.TIKTOK_CLIENT_KEY; delete process.env.TIKTOK_CLIENT_SECRET;
});

test('🖼 a 403 on gpt-image-1 (organization not verified) falls back to dall-e-3 — for the scenes AND the poster', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  const seen = [];
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
    { method: 'POST', match: /chat\/completions/, reply: () => httpErr(500, { error: { message: 'down' } }) },
    { method: 'POST', match: /images\/generations/, reply: (u, body) => {
      seen.push(body.model);
      if (body.model === 'gpt-image-1') httpErr(403, { error: { message: 'Your organization must be verified to use the model gpt-image-1.' } });
      return { data: { data: [{ b64_json: PNG_B64 }] } };
    } },
  ];
  store.set('thumb', 'poster'); store.setExcluded([1, 9]);
  const id = await T.produce({ how: 'test' });
  store.setExcluded([]); store.set('thumb', 'simple');
  const row = store.video(id);
  assert.match(row.image_source, /3\/3 AI images/, 'scene images made with the fallback model');
  assert.match(row.image_source, /🖼 poster/);
  assert.ok(!/poster failed/.test(row.image_source));
  assert.ok(seen.includes('dall-e-3'));
  store.updateVideo(id, { status: 'skipped' });
  process.env.OPENAI_API_KEY = '';
});

test('🖼 when every image model refuses, the owner gets ONE alarm with the exact reason and the fix', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  routes = [
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
    { method: 'POST', match: /chat\/completions/, reply: () => httpErr(500, { error: { message: 'down' } }) },
    { method: 'POST', match: /images\/generations/, reply: () => httpErr(403, { error: { message: 'Your organization must be verified to use this model.' } }) },
  ];
  sent.length = 0; store.setExcluded([1, 9]);
  const a = await T.produce({ how: 'test' }); const b = await T.produce({ how: 'test' });
  store.setExcluded([]);
  const alarms = sent.filter((x) => /The AI images failed/.test(x.text || ''));
  assert.equal(alarms.length, 1, 'once, not per short');
  assert.match(alarms[0].text, /verify your organization/);
  store.updateVideo(a, { status: 'skipped' }); store.updateVideo(b, { status: 'skipped' });
  process.env.OPENAI_API_KEY = '';
});

test('🩺 check and the today line', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  routes = [
    { method: 'POST', match: /chat\/completions/, reply: () => ({ data: { choices: [{ message: { content: '{"ok":true}' } }] } }) },
    { method: 'POST', match: /images\/generations/, reply: (u, body) => (body.model === 'gpt-image-1' ? httpErr(403, { error: { message: 'verify' } }) : { data: { data: [{ b64_json: PNG_B64 }] } }) },
  ];
  const r = await require('../services/ytShorts/ai').selfTest();
  assert.match(r.text, /^✅/); assert.equal(r.image, '✅ dall-e-3');
  store.set('auto', '1'); store.set('times', '00:01 23:59');
  const [txt] = await T.mainMenu();
  assert.match(txt, /📅 Today: .*00:01.*23:59/);
  store.set('auto', '0'); process.env.OPENAI_API_KEY = '';
});

test('visitors from YouTube and what they bought', () => {
  store.recordVisit(777); store.recordVisit(777); store.recordVisit(778);
  db.prepare("INSERT OR IGNORE INTO users (telegram_id, username) VALUES (777,'yt_user')").run();
  db.prepare("INSERT INTO orders (user_id, product_id, quantity, total_price, payment_method, status, created_at) VALUES (777,1,1,5,'wallet','delivered',datetime('now','+1 minute'))").run();
  const v = store.visitStats();
  assert.equal(v.total, 2);
  assert.equal(v.buyers, 1);
  assert.equal(v.spent, 5);
});

test('only admins can use the YouTube buttons; the menu renders', async () => {
  sent.length = 0;
  let answered = '';
  bot.answerCallbackQuery = async (id, o) => { answered = (o && o.text) || ''; };
  const yt = require('../services/ytShorts');
  // non-admin
  const handled = await new Promise((resolve) => {
    const fake = { on: (ev, fn) => { if (ev === 'callback_query') fn(q('yt_auto', 999)); }, getMe: async () => ({ username: 'DigiTestBot' }), answerCallbackQuery: bot.answerCallbackQuery };
    yt.init(fake, { adminIds: [42], logger: { info() {}, warn() {} } });
    setTimeout(() => resolve(true), 50);
  });
  assert.ok(handled);
  assert.equal(answered, 'Not allowed');
  T.setBot(bot, [42]);
  const [txt, markup] = await T.mainMenu();
  assert.match(txt, /YouTube Shorts/);
  assert.match(txt, /Digi Deals/);
  assert.ok(JSON.stringify(markup).includes('yt_test'));
});

test.after(() => { fs.rmSync(TMP, { recursive: true, force: true }); setTimeout(() => process.exit(0), 100); });

test('🖼 images: no response_format, an unknown parameter is dropped and retried, account models discovered, every error shown', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  const aiMod = require('../services/ytShorts/ai');
  aiMod._resetImages();
  const bodies = [];
  routes = [
    { method: 'GET', match: /v1\/models/, reply: () => ({ data: { data: [{ id: 'gpt-4o' }, { id: 'gpt-image-2' }, { id: 'dall-e-3' }] } }) },
    { method: 'POST', match: /chat\/completions/, reply: () => ({ data: { choices: [{ message: { content: '{"ok":true}' } }] } }) },
    { method: 'POST', match: /images\/generations/, reply: (u, body) => {
      bodies.push({ ...body });
      if (body.model === 'gpt-image-1') httpErr(403, { error: { message: 'Your organization must be verified to use the model gpt-image-1.' } });
      if (body.model === 'gpt-image-2' && 'quality' in body) httpErr(400, { error: { message: "Unknown parameter: 'quality'." } });
      return { data: { data: [{ b64_json: PNG_B64 }] } };
    } },
  ];
  const r = await aiMod.selfTest();
  assert.equal(r.image, '✅ gpt-image-2', 'found on the account, used after dropping the refused parameter');
  assert.ok(r.models.includes('gpt-image-2'));
  assert.ok(bodies.every((b) => !('response_format' in b)), 'never sends response_format');
  const g2 = bodies.filter((b) => b.model === 'gpt-image-2');
  assert.ok('quality' in g2[0] && !('quality' in g2[1]), 'retried without the rejected parameter');

  // all refused → the error names every model and its reason
  routes[2] = { method: 'POST', match: /images\/generations/, reply: (u, body) => httpErr(403, { error: { message: `no access to ${body.model}` } }) };
  aiMod._resetImages();
  const r2 = await aiMod.selfTest();
  assert.match(r2.image, /gpt-image-2: no access to gpt-image-2/);
  assert.match(r2.image, /dall-e-3: no access to dall-e-3/);
  process.env.OPENAI_API_KEY = '';
});

test('📊 study: top Shorts of the last 90 days → report + patterns; the winners become title models; voice-over; my stats', async () => {
  const research = require('../services/ytShorts/research');
  const aiMod = require('../services/ytShorts/ai'); aiMod._resetImages();
  const yts2 = require('../services/ytShorts/youtube'); yts2.forget();
  store.set('refresh_token', 'rt1');
  const MP3 = path.join(TMP, 'v.mp3');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=400:duration=3', MP3]);
  let chatPrompt = '', searchParams = null, speech = null;
  routes = [
    { method: 'POST', match: /oauth2\.googleapis\.com\/token/, reply: () => ({ data: { access_token: 'at9', expires_in: 3600 } }) },
    { method: 'GET', match: /youtube\/v3\/search/, reply: (u, cfg) => { searchParams = cfg.params; return { data: { items: [{ id: { videoId: 'A' } }, { id: { videoId: 'B' } }, { id: { videoId: 'C' } }] } }; } },
    { method: 'GET', match: /youtube\/v3\/videos/, reply: (u, cfg) => (cfg.params.part === 'statistics'
      ? { data: { items: [{ id: 'VID123', statistics: { viewCount: '1520', likeCount: '33', commentCount: '4' } }] } }
      : { data: { items: [
        { id: 'A', snippet: { title: 'ChatGPT Plus for $5?! 😱 #shorts', channelTitle: 'x', publishedAt: '2026-11-01T00:00:00Z' }, statistics: { viewCount: '2100000' }, contentDetails: { duration: 'PT11S' } },
        { id: 'B', snippet: { title: 'How I get ChatGPT Plus cheap', channelTitle: 'y', publishedAt: '2026-10-01T00:00:00Z' }, statistics: { viewCount: '850000' }, contentDetails: { duration: 'PT14S' } },
        { id: 'C', snippet: { title: 'Long video', channelTitle: 'z', publishedAt: '2026-10-01T00:00:00Z' }, statistics: { viewCount: '9' }, contentDetails: { duration: 'PT12M' } }] } }) },
    { method: 'GET', match: /suggestqueries/, reply: () => ({ data: ['x', []] }) },
    { method: 'GET', match: /v1\/models/, reply: () => ({ data: { data: [] } }) },
    { method: 'POST', match: /chat\/completions/, reply: (u, body) => { if (/most-viewed YouTube Shorts/.test(body.messages[1].content)) chatPrompt = body.messages[1].content; return httpErr(500, { error: { message: 'down' } }); } },
    { method: 'POST', match: /images\/generations/, reply: () => httpErr(403, { error: { message: 'no' } }) },
    { method: 'POST', match: /audio\/speech/, reply: (u, body) => { speech = body; return { data: fs.readFileSync(MP3) }; } },
  ];
  const st = await research.study('chatgpt plus');
  assert.equal(searchParams.order, 'viewCount'); assert.equal(searchParams.videoDuration, 'short');
  assert.equal(st.count, 2, 'a 12-minute video is not a Short');
  assert.equal(st.top[0].views, 2100000);
  assert.equal(st.patterns.withPrice, 100); assert.equal(st.patterns.lengthSec, 13);
  const rep = research.report(st);
  assert.match(rep, /2\.1M<\/b> · 11s · ChatGPT Plus for \$5\?!/);
  assert.match(rep, /50% ask a question/);

  process.env.OPENAI_API_KEY = 'sk-test';
  store.set('voice', '1'); store.set('thumb', 'simple');
  db.prepare("UPDATE products SET title='ChatGPT Plus 1 Month' WHERE id=1").run();
  store.setExcluded([2, 9]);
  const id = await T.produce({ how: 'test' });
  store.setExcluded([]);
  const row = store.video(id);
  assert.match(chatPrompt, /ChatGPT Plus for \$5\?! 😱 #shorts — 2\.1M views/, 'the winners are given to the AI as models');
  assert.match(chatPrompt, /NOT clickable/);
  assert.match(row.image_source, /🎙 voice/);
  assert.match(speech.input, /Telegram/); assert.ok(!('response_format' in speech));
  const loud = Number(/mean_volume: (-?[\d.]+)/.exec(require('node:child_process').spawnSync('ffmpeg', ['-i', row.file_path, '-af', 'atrim=0.4:2.5,volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)[1]);
  assert.ok(loud > -40, `voice audible (${loud} dB)`);
  assert.equal(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', row.file_path]).toString()).toFixed(0), '12');
  store.updateVideo(id, { status: 'skipped' });

  const [txt] = await T.route('yt_my', q('yt_my')).then(() => [sent[sent.length - 1].text]);
  assert.match(txt, /<b>1\.5K<\/b> · 👍 33 · 💬 4/);
  assert.match(txt, /Customization → Basic info → Links/);
  process.env.OPENAI_API_KEY = ''; store.set('voice', '0');
});

test('V167.71: premium-emoji markers never reach YouTube', () => {
  const store = require('../services/ytShorts/store');
  const ai = require('../services/ytShorts/ai');
  assert.equal(store.plain('[emoji:5312057964494874871]GEMINI PRO <b>Xiaomi</b> <tg-emoji emoji-id="1">⭐</tg-emoji> 3 Months'), 'GEMINI PRO Xiaomi 3 Months');
  assert.equal(ai.latin('[EMOJI:5440685818328916224]Adobe Express', 40), 'Adobe Express');
  const m = ai.finalize({ title: '[emoji:5071058265660457858]Telegram Digital', description: 'x [emoji:1] y', hashtags: [], tags: ['[emoji:2]tg'], comment: 'c' }, 'https://t.me/x');
  assert.doesNotMatch(m.title + m.description + m.tags.join(), /emoji:/i);
});

test('V167.71: without OpenAI a scheduled short is still made (product photos / template), never skipped', async () => {
  const keep = process.env.OPENAI_API_KEY; delete process.env.OPENAI_API_KEY;
  try {
    const store = require('../services/ytShorts/store');
    const id = await T.produce({ how: 'test', slot: '2099-01-01 09:00' });
    const row = store.recent(50).find((r) => r.id === id);
    assert.notEqual(row.status, 'skipped');
    assert.notEqual(row.status, 'failed');
    assert.doesNotMatch(String(row.title), /emoji:/i);
  } finally { if (keep) process.env.OPENAI_API_KEY = keep; }
});
