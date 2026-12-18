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
  // V167.84: every time the app is opened (or reloaded) it starts LOCKED — the code is asked again.
  app.get('/admin', (req, res) => {
    const s = auth.session(req);
    if (!s) return res.type('html').send(lockPage());
    // V167.92: the owner wants the lock ONLY when the phone screen is locked. Re-opening the app after switching
    // apps does not lock. Only if the app was away a long time (the phone usually slept / dropped the page) it does.
    const AWAY = Math.max(1, Number(process.env.DASH_AWAY_LOCK_MIN) || 10) * 60000;
    if (auth.hasPassword('dash') && !auth.justUnlocked(s) && (!s.seen_at || Date.now() - s.seen_at > AWAY)) auth.lockSession(s);
    res.set('Cache-Control', 'no-store');
    res.type('html').send(page.app(STORE));
  });
  // the decoy: Snake, started at once (what any wrong code leads to)
  app.get('/admin/play', (req, res) => { res.set('Cache-Control', 'no-store'); res.type('html').send(page.loginPage(STORE, '', { look: 'snake', hasPassword: true, autoplay: true })); });
  // the app tells the server it went to the background (screen off, app switched, tab closed)
  // V167.92: the app went to the background — remember when (re-opening soon after does not lock)
  app.post('/admin/seen', (req, res) => { const s = auth.session(req); if (s && !s.locked) require('../../database/db').prepare('UPDATE dash_sessions SET seen_at=? WHERE hash=?').run(Date.now(), s.hash); res.status(204).end(); });
  app.post('/admin/lock', (req, res) => { const s = auth.session(req); if (s) auth.lockSession(s); res.status(204).end(); });
  // unlock: the dashboard code opens the app; ANY other code opens the Snake game (nothing says it was wrong)
  app.post('/admin/unlock', require('express').json({ limit: '2kb' }), (req, res) => {
    const s = auth.session(req);
    if (!s) return res.status(401).json({ error: 'signed out' });
    const pw = String((req.body && req.body.p) || '').slice(0, 200);
    if (pw && !auth.locked() && auth.checkPassword(pw) === 'dash') { auth.unlockSession(s); return res.json({ go: 'dash' }); }
    if (auth.noteWrongOn(s)) notifyAdmins(`🔒 5 wrong codes on the locked dashboard app\n🌐 ${ip(req) || '?'}\n💻 ${String(req.headers['user-agent'] || '').slice(0, 90)}\n\nThat browser was signed out.`);
    if (auth.noteWrong()) notifyAdmins('🔒 Many wrong dashboard codes: sign-in is paused for 15 minutes.');
    return res.json({ go: 'game' });
  });
  // every API call: signed in? unlocked? (423 = locked → the app shows its lock screen)
  app.use('/admin/api', (req, res, next) => {
    const s = auth.session(req);
    if (!s) return res.status(401).json({ error: 'signed out' });
    if (auth.hasPassword('dash') && auth.gate(s, req.headers['x-idle']) === 'locked') return res.status(423).json({ locked: true });
    next();
  });
  app.post('/admin/api/security', require('express').json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    if ('idle_min' in b) { const e = auth.setIdleMin(b.idle_min); if (e) return res.status(400).json({ error: e }); }
    if (b.new_code) {
      if (!auth.matches(String(b.current || ''), auth.secret('dash'))) return res.status(400).json({ error: 'the current code is wrong' });
      const e = auth.setPassword('dash', String(b.new_code));
      if (e) return res.status(400).json({ error: e });
      auth.setCookie(res, auth.newSession({ ip: ip(req), agent: req.headers['user-agent'] }));     // every other browser is signed out
      notifyAdmins('🔑 The dashboard code was changed from the app. Every other browser was signed out.');
    }
    res.json({ ok: true, idle_min: auth.idleMin() });
  });
  app.get('/admin/api/security', (req, res) => res.json({ idle_min: auth.idleMin(), game: auth.hasPassword('game') }));

  // ── the phone app: manifest, service worker, icons ──
  app.get('/admin/manifest.webmanifest', (req, res) => {
    const snake = look() === 'snake';
    res.type('application/manifest+json').send(JSON.stringify({
      name: snake ? 'Snake' : STORE, short_name: snake ? 'Snake' : STORE.slice(0, 12),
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
    // V167.84: a wrong code opens Snake like the game code — nothing tells a stranger it was wrong.
    // Too many tries → Snake for everyone (even the right code) for a while, and the owner is told.
    const w = (wrongByIp.get(who) || []).filter((t) => Date.now() - t < 10 * 60000);
    if (auth.locked() || w.length >= 8) return res.json({ go: 'game' });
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
    return res.json({ go: 'game' });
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
  // 📱 V167.81: the app — actions (inbox replies, seats, wallets, orders, products)
  try { const act = require('./actions'); act.setup({ bot: BOT, adminIds: [...ADMINS], logger: LOG }); act.mount(app, { isAdmin: (req) => !!auth.session(req), json: require('express').json({ limit: '32kb' }) }); }
  catch (e) { LOG.warn && LOG.warn(`[dashboard] actions: ${e.message}`); }
  try { const a3 = require('./actions3'); a3.setup({ bot: BOT, adminIds: [...ADMINS], logger: LOG }); a3.mount(app, { isAdmin: (req) => !!auth.session(req), json: require('express').json({ limit: '32kb' }) }); }
  catch (e) { LOG.warn && LOG.warn(`[dashboard] actions3: ${e.message}`); }
  try { const a4 = require('./actions4'); a4.setup({ bot: BOT, adminIds: [...ADMINS], logger: LOG }); a4.mount(app, { isAdmin: (req) => !!auth.session(req), json: require('express').json({ limit: '1mb' }) }); }
  catch (e) { LOG.warn && LOG.warn(`[dashboard] actions4: ${e.message}`); }
  // 🧠 Dodo AI (V167.96): the assistant's own routes, reached from the app with the app's sign-in (the gate above)
  app.use('/admin/api/ai', (req, res, next) => {
    let ac; try { ac = require('../agentChat'); } catch (e) { return res.status(503).json({ error: `assistant unavailable: ${e.message}` }); }
    req.headers['x-agent-token'] = ac.ACCESS_TOKEN;
    return ac.router(req, res, next);
  });
  // 🔭 Market Scout (V167.79)
  // 🔔 Notifications feed (V168.06) — automation notices live here, not in the main bot
  try {
    const NF = require('../notifyFeed'); const JN = require('express').json({ limit: '8kb' });
    const gate = (req, res) => { if (!auth.session(req)) { res.status(401).json({ error: 'locked' }); return false; } return true; };
    app.get('/admin/api/notify', (req, res) => { if (!gate(req, res)) return; res.json({ route: NF.route(), channel: NF.channelId() || null, unread: NF.unread(), items: NF.list({ limit: Number(req.query.limit) || 50 }) }); });
    app.get('/admin/api/notify/unread', (req, res) => { if (!gate(req, res)) return; res.json({ unread: NF.unread() }); });
    app.post('/admin/api/notify/read', JN, (req, res) => { if (!gate(req, res)) return; res.json((req.body && req.body.id) ? NF.markRead(req.body.id) : NF.markAllRead()); });
    app.post('/admin/api/notify/clear', JN, (req, res) => { if (!gate(req, res)) return; res.json(NF.clearRead()); });
    app.post('/admin/api/notify/route', JN, (req, res) => { if (!gate(req, res)) return; res.json({ route: NF.setRoute(String((req.body || {}).route || 'app')) }); });
    app.post('/admin/api/notify/approve', JN, async (req, res) => { if (!gate(req, res)) return;
      const b = req.body || {}; const meta = b.meta || {};
      try {
        let r = { ok: false, error: 'unknown action' };
        if (meta.approve && meta.approve.kind === 'ap_item') r = b.skip ? require('../autoPoster').skipItem(meta.approve.id) : await require('../autoPoster').approveItem(meta.approve.id);
        if (b.id) NF.markRead(b.id);
        res.json(r);
      } catch (e) { res.status(500).json({ error: e.message }); }
    });
  } catch (e) { LOG.warn && LOG.warn(`[dashboard] notify: ${e.message}`); }

  // 🔎 Scanner / Email 360 (V168.03)
  try {
    const E = require('../emailIntel'); const J = require('express').json({ limit: '32kb' });
    app.get('/admin/api/scan/search', (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json({ results: E.search(String(req.query.q || '')) }); });
    app.get('/admin/api/scan/email', (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json(E.profile(String(req.query.email || ''))); });
    app.get('/admin/api/scan/run', (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json(E.scan({ days: req.query.days || 14 })); });
    app.get('/admin/api/scan/ending', (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json(E.ending({ mode: String(req.query.mode || 'soon'), days: req.query.days || 14, from: req.query.from || '', to: req.query.to || '' })); });
    app.get('/admin/api/scan/expiry', (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json(E.expiry({ from: req.query.from || '', to: req.query.to || '' })); });
    app.post('/admin/api/scan/bulk', J, (req, res) => { if (!auth.session(req)) return res.status(401).json({ error: 'locked' }); res.json(E.bulkStatus(String((req.body || {}).text || ''))); });
  } catch (e) { LOG.warn && LOG.warn(`[dashboard] scanner: ${e.message}`); }
  try { require('../scout').mount(app, { isAdmin: (req) => !!auth.session(req), json: require('express').json({ limit: '8kb' }) }); }
  catch (e) { LOG.warn && LOG.warn(`[dashboard] scout: ${e.message}`); }
  app.get('/admin/api/overview', need((req) => data.overview(str(req.query.r, 40))));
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
  // V168.20: live agent map data for the main-site Agent dashboard (places explored + what it gathered).
  app.get('/admin/api/agent/map', need(() => {
    const safe = (fn, d) => { try { return fn(); } catch (_) { return d; } };
    const places = safe(() => require('../scout/store').chats().slice(0, 48).map((c) => ({ name: c.title || c.username || ('chat ' + c.id), type: c.type || 'channel', msgs: Number(c.msgs) || 0, username: c.username || '' })), []);
    const watch = safe(() => require('../agentControl').watchList().map((w) => ({ name: w.username, type: 'competitor' })), []);
    const ideas = safe(() => require('../agentPromo').ideas().slice(0, 24).map((i) => ({ title: i.title, area: i.area || '', status: i.status || '' })), []);
    const ss = safe(() => require('../scout/store').stats(), {});
    const events = safe(() => require('../agentMemory').recentEvents(40), []);
    const ap = safe(() => require('../agentAutopilot').settings(), {});
    const stats = { chats: ss.chats != null ? ss.chats : places.length, messages: ss.messages || 0, prices: ss.priced || 0, ideas: ideas.length, memories: safe(() => require('../agentMemory').listMemory().length, 0) };
    const linked = safe(() => require('../autoPoster/gram').configured(), false);
    const aiKey = safe(() => !!(require('../agentChat').hasKey && require('../agentChat').hasKey()), false);
    const on = ap.on === '1', research = ap.research_on === '1', promo = ap.promo_on === '1';
    // V168.21: real work results — posts published, what's queued next, drafts.
    const db = require('../../database/db');
    const g1 = (sql) => { try { return db.prepare(sql).get() || {}; } catch (_) { return {}; } };
    const postsTotal = g1("SELECT COUNT(*) n FROM ap_queue WHERE status='sent'").n || 0;
    const posts7d = g1("SELECT COUNT(*) n FROM ap_queue WHERE status='sent' AND sent_at >= datetime('now','-7 days')").n || 0;
    const queued = g1("SELECT COUNT(*) n FROM ap_queue WHERE status IN ('planned','waiting')").n || 0;
    const nxt = safe(() => db.prepare("SELECT q.run_at, q.text, g.title FROM ap_queue q LEFT JOIN ap_groups g ON g.id=q.group_id WHERE q.status IN ('planned','waiting') ORDER BY q.run_at ASC LIMIT 1").get(), null);
    const recentPosts = safe(() => db.prepare("SELECT q.sent_at, q.text, g.title FROM ap_queue q LEFT JOIN ap_groups g ON g.id=q.group_id WHERE q.status='sent' ORDER BY q.sent_at DESC LIMIT 8").all().map((r) => ({ at: r.sent_at, group: r.title || '', text: String(r.text || '').replace(/\s+/g, ' ').slice(0, 90) })), []);
    const apGroups = safe(() => require('../autoPoster/store').groups(), []);
    const groupsAuto = apGroups.filter((g) => g.mode === 'auto').length;
    const overdue = safe(() => db.prepare("SELECT COUNT(*) n FROM ap_queue WHERE status IN ('planned','waiting') AND run_at < datetime('now')").get().n, 0) || 0;
    const results = { posts_total: postsTotal, posts_7d: posts7d, queued, overdue, groups_total: apGroups.length, groups_auto: groupsAuto, next: nxt ? { at: nxt.run_at, group: nxt.title || '', preview: String(nxt.text || '').replace(/\s+/g, ' ').slice(0, 90) } : null, recent: recentPosts };
    return { agent: { linked, ai_key: aiKey, on, research, promo }, places, watch, ideas, events, stats, results };
  }));
  app.post('/admin/api/agent/run', need(() => { try { const Q = require('../agentAutopilot'); if (!(require('../agentChat').hasKey && require('../agentChat').hasKey())) return { ok: false, error: 'Add the AI key first (Dodo AI → ⚙️).' }; Q.runOnce({ force: true }).catch(() => {}); return { ok: true, started: true }; } catch (e) { return { ok: false, error: e.message }; } }));
  // V168.23: flip every group to auto + enable posting, AND spread the backlog so it drips out safely
  // (one every GAP minutes, capped) — never 66 posts in seconds, which would get the account flood-banned.
  app.post('/admin/api/agent/autopost', need((req) => { try {
    const st = require('../autoPoster/store'); const db = require('../../database/db');
    const gs = st.groups(); gs.forEach((g) => st.updateGroup(g.id, { mode: 'auto' }));
    require('../agentAutopilot').saveSettings({ promo_on: '1', promo_auto: '1' });
    const gapMin = Math.max(5, Math.min(60, parseInt(req.body && req.body.gap_min, 10) || 8));
    const maxN = Math.max(5, Math.min(200, parseInt(req.body && req.body.max, 10) || 40));
    const rows = db.prepare("SELECT id FROM ap_queue WHERE status IN ('planned','waiting') ORDER BY id DESC").all();
    let scheduled = 0, dropped = 0;
    rows.forEach((r, i) => {
      if (i < maxN) { const t = new Date(Date.now() + (3 + i * gapMin) * 60000).toISOString(); db.prepare("UPDATE ap_queue SET status='planned', run_at=? WHERE id=?").run(t, r.id); scheduled++; }
      else { db.prepare("UPDATE ap_queue SET status='skipped' WHERE id=?").run(r.id); dropped++; }
    });
    return { ok: true, groups: gs.length, scheduled, dropped, gap_min: gapMin };
  } catch (e) { return { ok: false, error: e.message }; } }));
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
  BOT = bot; ADMINS = new Set(adminIds.map(Number)); LOG = logger; STORE = String(process.env.APP_NAME || 'Dodo').trim() || 'Dodo';   // V167.88: the app is called Dodo (APP_NAME to change)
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
