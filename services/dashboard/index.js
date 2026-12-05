'use strict';
/**
 * 🖥 Admin dashboard on the shop's website: https://<domain>/admin
 *
 *   GET  /admin              the dashboard (or the "sign in from Telegram" page)
 *   GET  /admin/login?c=…    one-time code from the bot → session cookie → /admin
 *   POST /admin/logout       this browser · POST /admin/logout-all  every browser
 *   GET  /admin/api/*        read-only JSON (session required)
 *
 * Telegram: /dashboard or /admin → 🖥 Dashboard (callback dash_link) sends the
 * owner a one-time link (10 min). Only ADMIN_IDS can ask for one.
 */
const fs = require('fs');
const path = require('path');
const auth = require('./auth');
const data = require('./data');
const page = require('./page');

let BOT = null; let ADMINS = new Set(); let LOG = console; let STORE = 'DIGITRUST';
const flows = new Map();                      // admin id → 'dash' | 'game' (waiting for a password)
const wrongByIp = new Map();
const look = () => { try { return require('../../database/queries').getSetting('dash_look', 'admin') === 'snake' ? 'snake' : 'admin'; } catch (_) { return 'admin'; } };
function notifyAdmins(text) { if (BOT) for (const a of ADMINS) BOT.sendMessage(a, text).catch(() => {}); }

function baseUrl() {
  let manual = '';
  try { manual = require('../../database/queries').getSetting('api_base_url', ''); } catch (_) {}
  const pick = [process.env.PUBLIC_BASE_URL, manual, process.env.RAILWAY_PUBLIC_DOMAIN].map((x) => String(x || '').trim()).find(Boolean) || '';
  if (!pick) return '';
  const u = pick.startsWith('http') ? pick : `https://${pick}`;
  try { return new URL(u).origin; } catch (_) { return u.replace(/\/+$/, ''); }
}

function secure(res) {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

const ip = (req) => String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();

function mount(app) {
  app.use('/admin', (req, res, next) => { secure(res); next(); });

  const lockPage = (msg = '') => page.loginPage(STORE, msg, { look: look(), hasPassword: auth.hasPassword('dash') });
  app.get('/admin', (req, res) => {
    res.type('html').send(auth.session(req) ? page.app(STORE) : lockPage());
  });

  // ── the phone app: manifest, service worker, icons ──
  app.get('/admin/manifest.webmanifest', (req, res) => {
    const snake = look() === 'snake';
    res.type('application/manifest+json').send(JSON.stringify({
      name: snake ? 'Snake' : `${STORE} Admin`, short_name: snake ? 'Snake' : STORE.slice(0, 12),
      start_url: '/admin', scope: '/admin/', display: 'standalone', orientation: 'portrait',
      background_color: snake ? '#0b1f14' : '#111111', theme_color: snake ? '#10291c' : '#1a1a1a',
      icons: [192, 512].map((n) => ({ src: `/admin/icon/${snake ? 'snake' : 'admin'}-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
    }));
  });
  app.get('/admin/sw.js', (req, res) => {
    res.setHeader('Service-Worker-Allowed', '/admin/');
    res.type('application/javascript').send(`self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',(e)=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',(e)=>{ if(e.request.mode!=='navigate')return;
  e.respondWith(fetch(e.request).catch(()=>new Response('<meta name=viewport content="width=device-width"><p style="font:16px sans-serif;text-align:center;margin-top:40vh">No connection</p>',{headers:{'Content-Type':'text/html'}}))); });`);
  });
  app.get('/admin/icon/:name', (req, res) => {
    const m = /^(admin|snake)-(180|192|512)\.png$/.exec(req.params.name);
    if (!m) return res.status(404).end();
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type('png').send(fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'dashboard', `${m[1]}-${m[2]}.png`)));
  });

  // ── password sign-in: dashboard password → session · game password → Snake only ──
  app.post('/admin/password', require('express').json({ limit: '2kb' }), (req, res) => {
    const who = ip(req);
    if (auth.locked()) return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
    const w = (wrongByIp.get(who) || []).filter((t) => Date.now() - t < 10 * 60000);
    if (w.length >= 8) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
    const pw = String((req.body && req.body.p) || '').slice(0, 200);
    const kind = pw ? auth.checkPassword(pw) : null;
    if (kind === 'dash') {
      auth.setCookie(res, auth.newSession({ ip: who, agent: req.headers['user-agent'] }));
      notifyAdmins(`🖥 Dashboard unlocked with the password\n🌐 ${who || '?'}\n💻 ${String(req.headers['user-agent'] || '').slice(0, 90)}\n\nNot you? /dashboard_logout_all and change the password.`);
      return res.json({ go: 'dash' });
    }
    if (kind === 'game') return res.json({ go: 'game' });          // no access of any kind
    w.push(Date.now()); wrongByIp.set(who, w);
    if (auth.noteWrong()) notifyAdmins('🔒 Many wrong dashboard passwords: password sign-in is paused for 15 minutes.');
    return res.status(401).json({ error: 'Wrong password' });
  });

  app.get('/admin/login', (req, res) => {
    if (auth.tooMany(ip(req))) return res.status(429).type('html').send(lockPage('Too many tries. Wait 10 minutes.'));
    const token = auth.useCode(String(req.query.c || ''), { ip: ip(req), agent: req.headers['user-agent'] });
    if (!token) return res.status(400).type('html').send(lockPage('This link is expired or was already used.'));
    auth.setCookie(res, token);
    LOG.info && LOG.info(`[dashboard] new session from ${ip(req)}`);
    if (BOT) for (const a of ADMINS) BOT.sendMessage(a, `🖥 New dashboard sign-in\n🌐 ${ip(req) || '?'}\n💻 ${String(req.headers['user-agent'] || '').slice(0, 90)}\n\nNot you? /dashboard_logout_all`).catch(() => {});
    res.redirect(302, '/admin');
  });

  app.post('/admin/logout', (req, res) => { auth.logout(req); auth.clearCookie(res); res.json({ ok: true }); });
  app.post('/admin/logout-all', (req, res) => {
    if (!auth.session(req)) return res.status(401).json({ error: 'signed out' });
    auth.logoutAll(); auth.clearCookie(res); res.json({ ok: true });
  });

  const need = (fn) => (req, res) => {
    if (!auth.session(req)) return res.status(401).json({ error: 'signed out' });
    try { res.json(fn(req)); } catch (e) { LOG.warn && LOG.warn(`[dashboard] ${req.path}: ${e.message}`); res.status(500).json({ error: 'server error' }); }
  };
  const str = (v, n = 80) => String(v || '').slice(0, n);
  app.get('/admin/api/overview', need((req) => data.overview(str(req.query.r, 8))));
  app.get('/admin/api/orders', need((req) => data.orders({ q: str(req.query.q), status: str(req.query.status, 20), page: Math.max(0, parseInt(req.query.p, 10) || 0) })));
  app.get('/admin/api/order/:id', need((req) => data.order(parseInt(req.params.id, 10)) || {}));
  app.get('/admin/api/products', need((req) => data.products({ q: str(req.query.q), filter: str(req.query.filter, 10) })));
  app.get('/admin/api/customers', need((req) => data.customers({ q: str(req.query.q), page: Math.max(0, parseInt(req.query.p, 10) || 0) })));
  app.get('/admin/api/customer/:id', need((req) => data.customer(parseInt(req.params.id, 10)) || {}));
  app.get('/admin/api/payments', need(() => data.payments()));
  app.get('/admin/api/chatgpt', need(() => data.chatgpt()));
  app.get('/admin/api/support', need(() => data.support()));
  app.get('/admin/api/marketing', need(() => data.marketing()));
  app.get('/admin/api/suppliers', need(() => data.suppliers()));
  app.get('/admin/api/sessions', need(() => ({ sessions: auth.sessions() })));
}

function menuKb(link) {
  const q = (() => { try { return require('../../database/queries'); } catch (_) { return null; } })();
  return { inline_keyboard: [
    ...(link ? [[{ text: '🖥 Open the dashboard', url: link }]] : []),
    [{ text: `🔑 Dashboard password ${auth.hasPassword('dash') ? '✅' : '— not set'}`, callback_data: 'dash_pw' }],
    [{ text: `🐍 Game password ${auth.hasPassword('game') ? '✅' : '— not set'}`, callback_data: 'dash_gpw' }],
    [{ text: `🎭 App look: ${look() === 'snake' ? 'Snake game' : 'Admin'}`, callback_data: 'dash_look' }, { text: '📲 Install on phone', callback_data: 'dash_install' }],
    ...(q && auth.hasPassword('game') ? [[{ text: '🗑 Remove the game password', callback_data: 'dash_gclear' }]] : []),
  ] };
}

async function sendLink(chatId, adminId) {
  const base = baseUrl();
  if (!base) return BOT.sendMessage(chatId, '❌ The bot does not know its web address. Set PUBLIC_BASE_URL in Railway.');
  const code = auth.newCode(adminId);
  return BOT.sendMessage(chatId,
    `🖥 <b>Admin dashboard</b> · ${base}/admin\n` +
    'The button signs you in once (10 minutes) — do not forward it.\n\n' +
    `🔑 Dashboard password: ${auth.hasPassword('dash') ? '✅ set' : '❌ not set'}\n` +
    `🐍 Game password: ${auth.hasPassword('game') ? '✅ set — it opens a Snake game, never the dashboard' : '— not set'}`,
    { parse_mode: 'HTML', reply_markup: menuKb(`${base}/admin/login?c=${code}`), disable_web_page_preview: true });
}

function installGuide(chatId) {
  const base = baseUrl() || 'https://YOUR-DOMAIN';
  return BOT.sendMessage(chatId,
    `📲 <b>Install the dashboard as an app</b>\nOpen <b>${base}/admin</b> on your phone, then:\n\n` +
    '<b>Android (Chrome)</b>: ⋮ menu → <b>Install app</b> (or "Add to Home screen").\n' +
    '<b>iPhone (Safari)</b>: Share button □↑ → <b>Add to Home Screen</b>.\n\n' +
    'The app opens on the lock screen: your dashboard password opens the dashboard, the game password opens Snake.\n' +
    '🎭 Choose the look <b>before</b> installing (the icon and name are taken when you install).',
    { parse_mode: 'HTML', disable_web_page_preview: true });
}

function init(bot, { app, adminIds = [], logger = console, storeName = 'DIGITRUST' } = {}) {
  BOT = bot; ADMINS = new Set(adminIds.map(Number)); LOG = logger; STORE = storeName;
  auth.init();
  if (app) mount(app);
  bot.onText(/^\/dashboard(?:@\w+)?$/, (msg) => { if (ADMINS.has(Number(msg.from.id))) sendLink(msg.chat.id, msg.from.id).catch(() => {}); });
  bot.onText(/^\/dashboard_logout_all(?:@\w+)?$/, (msg) => {
    if (!ADMINS.has(Number(msg.from.id))) return;
    const n = auth.logoutAll();
    BOT.sendMessage(msg.chat.id, `🔒 ${n} dashboard session(s) closed.`).catch(() => {});
  });
  bot.on('callback_query', (q) => {
    const d = q.data || '';
    if (!d.startsWith('dash_')) return;
    if (!ADMINS.has(Number(q.from.id))) return BOT.answerCallbackQuery(q.id, { text: 'Not allowed' }).catch(() => {});
    BOT.answerCallbackQuery(q.id).catch(() => {});
    const chat = q.message.chat.id;
    if (d === 'dash_link') return sendLink(chat, q.from.id).catch(() => {});
    if (d === 'dash_install') return installGuide(chat).catch(() => {});
    if (d === 'dash_pw' || d === 'dash_gpw') {
      const kind = d === 'dash_pw' ? 'dash' : 'game';
      flows.set(Number(q.from.id), kind);
      return BOT.sendMessage(chat, kind === 'dash'
        ? '🔑 Send the new <b>dashboard password</b> (at least 6 characters). I delete your message right away. Every browser will have to sign in again.'
        : '🐍 Send the <b>game password</b> (at least 6 characters, different from the dashboard one). It opens only the Snake game. I delete your message right away.',
      { parse_mode: 'HTML' }).catch(() => {});
    }
    if (d === 'dash_look') {
      try { const qq = require('../../database/queries'); qq.setSetting('dash_look', look() === 'snake' ? 'admin' : 'snake'); } catch (_) {}
      return BOT.editMessageReplyMarkup(menuKb(null), { chat_id: chat, message_id: q.message.message_id }).catch(() => {})
        .then(() => BOT.sendMessage(chat, `🎭 App look: <b>${look() === 'snake' ? 'Snake game' : 'Admin'}</b> — reinstall the app on the phone to change its icon and name.`, { parse_mode: 'HTML' }).catch(() => {}));
    }
    if (d === 'dash_gclear') { auth.clearPassword('game'); return BOT.sendMessage(chat, '🗑 Game password removed.').catch(() => {}); }
  });
  bot.on('message', (msg) => {
    if (!msg || !msg.from || !ADMINS.has(Number(msg.from.id))) return;
    const kind = flows.get(Number(msg.from.id));
    if (!kind || !msg.text || msg.text.startsWith('/')) return;
    flows.delete(Number(msg.from.id));
    BOT.deleteMessage(msg.chat.id, msg.message_id).catch(() => {});
    const err = auth.setPassword(kind, msg.text.trim());
    BOT.sendMessage(msg.chat.id, err ? `❌ Not saved: ${err}. Tap the button again.`
      : kind === 'dash' ? '✅ Dashboard password saved. Every browser was signed out.' : '✅ Game password saved: it opens only Snake.').catch(() => {});
  });
}

module.exports = { init, mount, _test: { sendLink, setBot: (b, a) => { BOT = b; ADMINS = new Set(a.map(Number)); } } };
