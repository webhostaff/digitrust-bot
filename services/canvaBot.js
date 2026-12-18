'use strict';

/**
 * Canva Teams invites, automated.
 *
 * A headless Chromium, logged in once as the shop's Canva account, opens the
 * team's People page for each order, invites the customer's email, and reads
 * back the personal invite link. One customer = one personal invite; the link
 * is tied to their email, exactly as doing it by hand.
 *
 * Why it is built the careful way:
 *   - LOGIN ONCE. The session (cookies + storage) is written to disk and
 *     reused, so the daily "enter a code" step happens a handful of times a
 *     month, not on every invite. When it does expire, the owner is told and
 *     re-logs through a one-time remote link — no credentials touch this code.
 *   - ONE AT A TIME. Invites run through a lock; two orders never drive the
 *     same browser at once (that is what trips Canva's automation checks).
 *   - HUMAN PACING. A minimum gap and small random delays between invites, so
 *     it does not machine-gun the team.
 *   - FAILS SAFE. Any doubt (not logged in, page changed, no link) → the order
 *     falls back to the manual fast lane. It never marks an order delivered
 *     without a real link.
 *
 * Enabled only when CANVA_AUTOMATION=1 and Playwright is installed. Off, the
 * shop behaves exactly as before.
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const mem = require('./agentMemory');

const ENABLED = process.env.CANVA_AUTOMATION !== '0';   // V167.92: on by itself (CANVA_AUTOMATION=0 turns it off)

/**
 * Where the Canva session lives.
 *
 * It used to default to /tmp, which Railway wipes on every deploy — so every
 * redeploy silently logged Canva out and orders fell back to manual. Now it
 * sits next to the database (DB_PATH is on the persistent volume). An explicit
 * CANVA_DATA_DIR still wins, EXCEPT the old '/tmp/canva-session' value that
 * .env.example used to suggest: nobody chose that on purpose, and honouring it
 * would keep the "logged out after every deploy" bug alive.
 */
const LEGACY_TMP_DIR = '/tmp/canva-session';
function resolveDataDir() {
  const explicit = (process.env.CANVA_DATA_DIR || '').trim();
  if (explicit && explicit !== LEGACY_TMP_DIR) return explicit;
  const dbPath = (process.env.DB_PATH || '').trim();
  if (dbPath) return path.join(path.dirname(path.resolve(dbPath)), 'canva-session');
  return LEGACY_TMP_DIR; // no volume configured — nothing better to do
}
const DATA_DIR = resolveDataDir();
const STORAGE = path.join(DATA_DIR, 'storage.json');
/**
 * Is DATA_DIR really on a mounted volume? v109 only checked "not /tmp", which
 * would happily say ✅ for a folder inside the image that a deploy wipes too.
 * On Linux, /proc/mounts lists every mount: the deepest mount point containing
 * DATA_DIR tells us. The container root ('/', usually overlay) is NOT
 * persistent; a Railway volume shows up as its own mount (e.g. /app/data).
 * Returns null when it cannot tell (non-Linux dev machine).
 */
function volumeCheck(dir) {
  try {
    const target = path.resolve(dir);
    let best = null;
    for (const line of fs.readFileSync('/proc/mounts', 'utf8').split('\n')) {
      const [, mp, type] = line.split(' ');
      if (!mp) continue;
      const m = mp.replace(/\\040/g, ' ');
      if (target === m || target.startsWith(m === '/' ? '/' : m + '/')) {
        if (!best || m.length > best.mp.length) best = { mp: m, type };
      }
    }
    if (!best) return null;
    const persistent = best.mp !== '/' && !['tmpfs', 'overlay', 'ramfs'].includes(best.type);
    return { persistent, mount: best.mp, type: best.type };
  } catch (_) { return null; }
}
const VOLUME = volumeCheck(DATA_DIR);
const PERSISTENT = VOLUME ? VOLUME.persistent : !DATA_DIR.startsWith('/tmp');
const PEOPLE_URL = process.env.CANVA_PEOPLE_URL_TEST || 'https://www.canva.com/settings/people';   // the env var exists only for tests
const MIN_GAP_MS = process.env.CANVA_PEOPLE_URL_TEST ? 0 : 20 * 1000;   // never two invites closer than this (0 only in tests)
const NAV_TIMEOUT = 45 * 1000;

let playwright = null;
let chromium = null;
try {
  if (ENABLED || process.env.AUTODESK_AUTOMATION !== '0') {   // the Autodesk invites share the browser
    playwright = require('playwright-core');
    chromium = require('@sparticuz/chromium');
  }
} catch (e) {
  logger.warn(`[canva] automation requested but libraries missing: ${e.message}`);
}

const available = () => !!(ENABLED && playwright && chromium);

// ── Session on disk ───────────────────────────────────────────────────────────

function ensureDir() { try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (_) {} }

// ── Session from a Railway variable (CANVA_SESSION) ───────────────────────────
//
// For owners who would rather log in on their own computer than through the
// remote-login page: export the canva.com cookies (e.g. the "Cookie-Editor"
// browser extension → Export → JSON) and paste them into CANVA_SESSION.
// Accepted shapes, raw or base64-encoded:
//   - Cookie-Editor / EditThisCookie export: a JSON ARRAY of cookies
//   - a Playwright storageState object: { cookies: [...], origins: [...] }
//
// The variable only SEEDS the session file. The bot keeps refreshing that file
// after each invite (Canva rotates cookies), so the file is usually fresher
// than the variable. We therefore import the variable only when its content
// CHANGED since the last import (hash kept in agent_state) — pasting a new
// value re-seeds; a mere redeploy keeps the warmer on-disk session.

const SAME_SITE = { no_restriction: 'None', none: 'None', lax: 'Lax', strict: 'Strict' };

/** Parse CANVA_SESSION text into a Playwright storageState, or throw a clear error. */
function parseSessionText(raw, site = 'canva.com') {
  let txt = String(raw || '').trim();
  if (!txt) throw new Error('empty');
  // Railway sometimes gets the value wrapped in quotes by copy-paste.
  if (/^['"].*['"]$/s.test(txt)) txt = txt.slice(1, -1).trim();
  if (!/^[\[{]/.test(txt)) {
    // Not JSON — try base64 (handy when pasting through tools that mangle JSON).
    try { txt = Buffer.from(txt, 'base64').toString('utf8').trim(); } catch (_) {}
  }
  let data;
  try { data = JSON.parse(txt); } catch (e) {
    // V167.93: two exports pasted one after the other ([…][…] — e.g. manage.autodesk.com + accounts.autodesk.com) → merged
    try { data = JSON.parse('[' + txt.replace(/\]\s*,?\s*\[/g, ',').replace(/^\[|\]$/g, '') + ']'); }
    catch (_) { throw new Error('not valid JSON (paste the full export, starting with [ or {)'); }
  }

  const list = Array.isArray(data) ? data : Array.isArray(data && data.cookies) ? data.cookies : null;
  if (!list) throw new Error('no cookies found in the value');

  const cookies = [];
  for (const c of list) {
    if (!c || !c.name || c.value === undefined) continue;
    let domain = String(c.domain || '').trim();
    const host = domain.replace(/^\./, '').toLowerCase();
    if (host !== site && !host.endsWith('.' + site)) continue; // only that site's own cookies (not notcanva.com)
    // Cookie-Editor marks host-only cookies with hostOnly:true and no dot;
    // Playwright wants a leading dot for domain-wide ones — keep as exported.
    const expires = typeof c.expires === 'number' ? c.expires
      : typeof c.expirationDate === 'number' ? Math.floor(c.expirationDate)
      : -1; // session cookie
    let sameSite = SAME_SITE[String(c.sameSite || '').toLowerCase()] || (['Strict', 'Lax', 'None'].includes(c.sameSite) ? c.sameSite : 'Lax');
    const secure = !!c.secure || sameSite === 'None';
    cookies.push({
      name: String(c.name), value: String(c.value), domain,
      path: c.path || '/', expires, httpOnly: !!c.httpOnly, secure, sameSite,
    });
  }
  if (!cookies.length) throw new Error(`the export has no ${site} cookies — export while on ${site}`);
  const origins = (!Array.isArray(data) && Array.isArray(data.origins)) ? data.origins : [];
  return { cookies, origins };
}

let envImport = { used: false, error: null, count: 0 };

/** Seed the session file from CANVA_SESSION when the variable is new or changed. */
function importEnvSession() {
  const raw = process.env.CANVA_SESSION;
  if (!raw || !raw.trim()) return envImport;
  const hash = require('crypto').createHash('sha256').update(raw.trim()).digest('hex').slice(0, 16);
  try {
    const state = parseSessionText(raw);
    envImport = { used: false, error: null, count: state.cookies.length };
    const seen = mem.getState('canva_env_hash', null);
    if (seen === hash && hasSession('main')) return envImport; // already imported; disk copy is fresher
    ensureDir();
    fs.writeFileSync(STORAGE, JSON.stringify(state));                 // CANVA_SESSION is the first panel's ('main')
    mem.setState('canva_env_hash', hash);
    mem.setState('canva_last_login', new Date().toISOString());
    envImport.used = true;
    logger.info(`[canva] session imported from CANVA_SESSION (${state.cookies.length} cookies)`);
  } catch (e) {
    envImport = { used: false, error: e.message, count: 0 };
    logger.warn(`[canva] CANVA_SESSION ignored: ${e.message}`);
  }
  return envImport;
}
// ── V158: several Canva panels (a team holds 50 people) ───────────────────────
// Each panel is a Canva account/team with its OWN session file. One is ACTIVE: invites go out from it. When
// Canva says the team is full, the bot marks it ⛔ and moves to the next logged-in panel that is not full.
// The first panel ('main') keeps the original storage.json, so an existing login keeps working.
function panelList() {
  let v = mem.getState('canva_panels', null);
  try { if (typeof v === 'string') v = JSON.parse(v); } catch (_) { v = null; }        // the memory store keeps text
  const list = Array.isArray(v) && v.length ? v : [{ id: 'main', name: 'Panel 1' }];
  return list.filter((p) => p && p.id);
}
function savePanels(list) { mem.setState('canva_panels', JSON.stringify(list)); }
function activeId() {
  const a = mem.getState('canva_active', 'main');
  return panelList().some((p) => p.id === a) ? a : panelList()[0].id;
}
function setActive(id) { if (panelList().some((p) => p.id === id)) mem.setState('canva_active', id); return activeId(); }
function panelName(id) { return (panelList().find((p) => p.id === id) || {}).name || id; }
function storagePath(id = activeId()) { return id === 'main' ? STORAGE : path.join(DATA_DIR, `storage_${id}.json`); }
function addPanel(name) {
  const clean = String(name || '').replace(/[<>]/g, '').trim().slice(0, 30);
  if (!clean) return { ok: false, reason: 'give it a name' };
  const list = panelList();
  if (list.some((p) => p.name.toLowerCase() === clean.toLowerCase())) return { ok: false, reason: 'a panel with that name exists' };
  let base = clean.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'p';
  let id = base, n = 2;
  while (list.some((p) => p.id === id) || id === 'main') id = `${base}${n++}`;
  list.push({ id, name: clean });
  savePanels(list);
  return { ok: true, id, name: clean };
}
function removePanel(id) {
  if (id === 'main') return { ok: false, reason: 'the first panel cannot be removed (rename it instead)' };
  const list = panelList();
  if (!list.some((p) => p.id === id)) return { ok: false, reason: 'no such panel' };
  savePanels(list.filter((p) => p.id !== id));
  try { fs.unlinkSync(storagePath(id)); } catch (_) {}
  if (mem.getState('canva_active', 'main') === id) mem.setState('canva_active', 'main');
  return { ok: true };
}
function renamePanel(id, name) {
  const clean = String(name || '').replace(/[<>]/g, '').trim().slice(0, 30);
  if (!clean) return { ok: false, reason: 'give it a name' };
  savePanels(panelList().map((p) => (p.id === id ? { ...p, name: clean } : p)));
  return { ok: true, name: clean };
}
function isFull(id) { return !!mem.getState(`canva_full_${id}`, null); }
function setFull(id, on, count = null) {
  mem.setState(`canva_full_${id}`, on ? new Date().toISOString() : null);
  if (count != null) mem.setState(`canva_count_${id}`, count);
}
function memberCount(id) { const v = mem.getState(`canva_count_${id}`, null); return v == null ? null : Number(v); }
function loginTarget() {
  const t = mem.getState('canva_login_target', null);
  return panelList().some((p) => p.id === t) ? t : activeId();
}
function setLoginTarget(id) { if (panelList().some((p) => p.id === id)) mem.setState('canva_login_target', id); }

/**
 * V158.1: "the team is full — I log in a NEW account". One tap: a new panel "Panel N" is created and becomes the
 * login target; once the login succeeds it becomes the ACTIVE one by itself (no other step).
 */
function newAccountForLogin({ productId = null } = {}) {
  const used = new Set(panelList().map((p) => p.name));
  let n = panelList().length + 1;
  while (used.has(`Panel ${n}`)) n++;
  const r = addPanel(`Panel ${n}`);
  if (!r.ok) return r;
  setLoginTarget(r.id);
  // V167.90: a panel opened FOR a product serves that product only — it does not take over the other Canva orders
  if (productId) setProductPanels(productId, [...productPanels(productId), r.id]);
  else mem.setState('canva_activate_on_login', r.id);
  return r;
}

// ── V167.90: panels per product (two Canva products at two prices → each its own team) ──
// { "<product id>": ["panelId", …] }. A product with panels invites ONLY on them (first usable, then the next when
// one is full). A Canva product without panels uses the panels no product has claimed (all, if every one is claimed).
function productMap() {
  let v = mem.getState('canva_product_panels', null);
  try { if (typeof v === 'string') v = JSON.parse(v); } catch (_) { v = null; }
  const ids = new Set(panelList().map((p) => p.id));
  const out = {};
  for (const [k, list] of Object.entries(v && typeof v === 'object' ? v : {})) {
    const l = (Array.isArray(list) ? list : []).filter((x) => ids.has(x));
    if (l.length) out[k] = l;
  }
  return out;
}
function productPanels(pid) { return productMap()[String(pid)] || []; }
function setProductPanels(pid, list) {
  const m = productMap();
  const ids = new Set(panelList().map((p) => p.id));
  const l = [...new Set((list || []).filter((x) => ids.has(x)))];
  if (l.length) m[String(pid)] = l; else delete m[String(pid)];
  mem.setState('canva_product_panels', JSON.stringify(m));
  return l;
}
/** Products that must go through Canva automation even without "canva" in the title. */
function isProductMapped(pid) { return productPanels(pid).length > 0; }
/** The panels an order of this product may use, in order. */
function poolFor(pid) {
  const own = pid != null ? productPanels(pid) : [];
  if (own.length) return { ids: own, own: true };
  const claimed = new Set(Object.values(productMap()).flat());
  const free = panelList().map((p) => p.id).filter((id) => !claimed.has(id));
  return { ids: free.length ? free : panelList().map((p) => p.id), own: false };
}
function panelsStatus() {
  const a = activeId();
  return panelList().map((p) => ({ ...p, active: p.id === a, logged_in: hasSession(p.id), full: isFull(p.id), count: memberCount(p.id) }));
}

function hasSession(id = activeId()) { try { return fs.statSync(storagePath(id)).size > 50; } catch (_) { return false; } }
function forgetSession(id = activeId()) { try { fs.unlinkSync(storagePath(id)); } catch (_) {} }

/** V159: save a pasted Cookie-Editor / storage_state export for a panel, then check it reaches the People page. */
async function importPastedSession(rawText, id = activeId()) {
  if (!available()) return { ok: false, error: 'Canva automation is off (the browser is missing, or CANVA_AUTOMATION=0).' };
  let state;
  try { state = parseSessionText(rawText); }
  catch (e) { return { ok: false, error: `the session is not usable: ${e.message}` }; }
  ensureDir();
  fs.writeFileSync(storagePath(id), JSON.stringify(state));
  setFull(id, false);
  return exclusive(async () => {
    let ctx;
    try {
      ctx = await newContext(true, id);
      const page = await ctx.newPage();
      await page.goto(PEOPLE_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
      const ok = await isOnPeoplePage(page);
      await saveSession(ctx, id);
      await ctx.close().catch(() => {});
      if (!ok) return { ok: false, error: 'the cookies loaded, but Canva did not show the People page (expired or not the team account).', cookies: state.cookies.length };
      if (mem.getState('canva_activate_on_login', null) === id) { setActive(id); mem.setState('canva_activate_on_login', null); }
      mem.setState('canva_last_login', new Date().toISOString());
      return { ok: true, cookies: state.cookies.length, panel: id, panelName: panelName(id) };
    } catch (e) {
      try { if (ctx) await ctx.close(); } catch (_) {}
      return { ok: false, error: e.message.slice(0, 160) };
    }
  });
}
function setProxy(url) { mem.setState('canva_proxy', (url || '').trim() || null); }
function getProxy() { return (mem.getState('canva_proxy', null) || process.env.CANVA_PROXY || '').trim(); }


// ── One shared browser, one invite at a time ──────────────────────────────────

let browser = null;
let lastInviteAt = 0;
let chain = Promise.resolve(); // serialises everything that drives the browser

let launchError = null;

/**
 * Where Chromium is. A real system Chromium (installed by nixpacks) is tried
 * first — it is the most reliable on Railway — then CHROMIUM_PATH if set, then
 * the @sparticuz/chromium binary as a last resort.
 */
async function resolveExecutable() {
  const fsx = require('fs');
  const candidates = [];
  if (process.env.CHROMIUM_PATH) candidates.push(process.env.CHROMIUM_PATH);
  candidates.push('/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable', '/root/.nix-profile/bin/chromium');
  for (const c of candidates) { try { if (c && fsx.existsSync(c)) return { path: c, system: true }; } catch (_) {} }
  const sp = await chromium.executablePath();
  if (sp) return { path: sp, system: false };
  return null;
}

async function launch() {
  if (browser && browser.isConnected()) return browser;
  const exec = await resolveExecutable();
  if (!exec) throw new Error('No Chromium found. Add "chromium" to nixpacks.toml and redeploy, or set CHROMIUM_PATH.');
  // A system Chromium does not want the Lambda-specific flags; the bundled one does.
  const baseArgs = exec.system ? [] : chromium.args;
  try {
    browser = await playwright.chromium.launch({
      args: [...baseArgs, '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      executablePath: exec.path,
      headless: true,
    });
  } catch (e) {
    launchError = `${exec.path}: ${e.message}`;
    const lib = (e.message.match(/error while loading shared libraries: ([^:]+)/) || [])[1];
    throw new Error(lib
      // Only the bundled fallback lacks libraries; a system Chromium brings its
      // own. So this means the build did not install Chromium at all — i.e.
      // Railway is not using our Dockerfile (the Dockerfile fixes exactly this).
      ? `Chromium is missing a system library (${lib}) — the build did not install Chromium. Make sure the Dockerfile is in the repo root and redeploy (Railway → Settings → Builder should say Dockerfile).`
      : `Chromium could not start (${exec.path}): ${e.message.slice(0, 160)}`);
  }
  launchError = null;
  logger.info(`[canva] chromium launched: ${exec.path}${exec.system ? ' (system)' : ' (bundled)'}`);
  browser.on('disconnected', () => { browser = null; });
  return browser;
}

/** A one-shot self-test for /canva: does the browser open and load a page? */
async function selfTest() {
  if (!available()) return { ok: false, error: 'automation off' };
  return exclusive(async () => {
    let ctx;
    try {
      const exec = await resolveExecutable();
      ctx = await newContext(false);
      const page = await ctx.newPage();
      await page.goto('https://example.com', { waitUntil: 'domcontentloaded', timeout: 20000 });
      const title = await page.title();
      return { ok: true, chromium: exec ? exec.path : '?', loaded: title || 'page loaded' };
    } catch (e) {
      return { ok: false, error: e.message.slice(0, 200) };
    } finally {
      if (ctx) await ctx.close().catch(() => {});
    }
  });
}

const CANVA_UA = process.env.CANVA_USER_AGENT
  || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

async function newContext(withSession = true, id = activeId()) {
  return contextWith(withSession && hasSession(id) ? storagePath(id) : undefined);
}
/** V167.91: a browser context on any saved session file (the Autodesk panels use the same browser, one at a time). */
async function contextWith(storageFile) {
  const b = await launch();
  const major = (CANVA_UA.match(/Chrome\/(\d+)/) || [])[1] || '140';
  const ctx = await b.newContext({
    storageState: storageFile,
    viewport: { width: 1280, height: 800 },
    userAgent: CANVA_UA,
    locale: 'en-US',
    timezoneId: process.env.CANVA_TIMEZONE || 'America/New_York',
    extraHTTPHeaders: {
      'sec-ch-ua': `"Chromium";v="${major}", "Google Chrome";v="${major}", "Not?A_Brand";v="99"`,
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'accept-language': 'en-US,en;q=0.9',
    },
  });
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    window.chrome = { runtime: {}, loadTimes: function () {}, csi: function () {}, app: {} };
    Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
    Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 });
    Object.defineProperty(navigator, 'platform', { get: () => 'Win32' });
  });
  return ctx;
}

async function saveSession(context, id = activeId()) {
  ensureDir();
  await context.storageState({ path: storagePath(id) });
}

/** Run `fn` with sole control of the browser (queued behind everything else). */
function exclusive(fn) {
  const run = chain.then(fn, fn);
  // Keep the chain alive regardless of this task's outcome.
  chain = run.then(() => {}, () => {});
  return run;
}

// ── Login state ───────────────────────────────────────────────────────────────

/** Are we still logged in? Loads the People page and looks for the invite UI. */
async function checkLogin() {
  if (!available()) return { ok: false, reason: 'automation off' };
  return exclusive(async () => {
    let ctx;
    try {
      ctx = await newContext(true);
      const page = await ctx.newPage();
      await page.goto(PEOPLE_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
      const loggedIn = await isOnPeoplePage(page);
      if (loggedIn) await saveSession(ctx);
      // A picture of what the server actually sees: "not logged in" alone
      // cannot tell a login wall from a security check or a changed page.
      const shot = await page.screenshot({ type: 'jpeg', quality: 60 }).catch(() => null);
      return { ok: loggedIn, reason: loggedIn ? 'ok' : 'not logged in', url: page.url(), shot };
    } catch (e) {
      let shot = null;
      try { const pg = ctx && ctx.pages()[0]; if (pg) shot = await pg.screenshot({ type: 'jpeg', quality: 60 }); } catch (_) {}
      return { ok: false, reason: e.message, shot };
    } finally {
      if (ctx) await ctx.close().catch(() => {});
    }
  });
}

async function isOnPeoplePage(page) {
  if (/login|signup/i.test(page.url())) return false;
  // Logged-in signal only: the member search box ("Search members by name or
  // email") or an email field. NOT used to find the invite box — that mix-up
  // was the v1/v2 bug; inviting uses the [role=dialog] opened by the button.
  const sel = 'input[type="email"], input[placeholder*="email" i]';
  try {
    await page.waitForSelector(sel, { timeout: 8000 });
    return true;
  } catch (_) {
    // Some layouts hide it behind an "Invite" / "Invite members" button.
    const btn = page.getByRole('button', { name: /invite/i }).first();
    try { if (await btn.isVisible({ timeout: 4000 })) return true; } catch (_) {}
    return false;
  }
}

// ── Remote login: the owner drives a real browser over a link ─────────────────
//
// A short-lived login session opens a Canva login page inside our Chromium and
// streams screenshots to a web page the owner opens; their clicks and typing go
// back to the page. Nothing is stored but the resulting Canva cookies.

let loginSession = null; // { context, page, id, createdAt }

async function startLogin() {
  if (!available()) return { ok: false, error: 'Automation is off (the browser is missing, or CANVA_AUTOMATION=0).' };
  await endLogin();
  try {
    const ctx = await newContext(false);
    const page = await ctx.newPage();
    let navErr = null;
    await page.goto(process.env.CANVA_LOGIN_URL_TEST || 'https://www.canva.com/login', { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
      .catch((e) => { navErr = e.message; });
    if (navErr && !page.url().includes('canva')) {
      await ctx.close().catch(() => {});
      return { ok: false, error: `Opened the browser but could not reach Canva: ${navErr}` };
    }
    loginSession = { context: ctx, page, id: Math.random().toString(36).slice(2, 10), createdAt: Date.now(), panelId: loginTarget() };
    return { ok: true, id: loginSession.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

async function loginShot() {
  if (!loginSession) return null;
  try { return await loginSession.page.screenshot({ type: 'jpeg', quality: 55 }); } catch (_) { return null; }
}

async function loginClick(xRatio, yRatio) {
  if (!loginSession) return;
  const vp = loginSession.page.viewportSize() || { width: 1280, height: 800 };
  await loginSession.page.mouse.click(Math.round(xRatio * vp.width), Math.round(yRatio * vp.height)).catch(() => {});
}
async function loginType(text) { if (loginSession) await loginSession.page.keyboard.type(text, { delay: 30 }).catch(() => {}); }
async function loginKey(key) { if (loginSession) await loginSession.page.keyboard.press(key).catch(() => {}); }

/** Finish login: verify we can reach People, then save the session. */
async function finishLogin() {
  if (!loginSession) return { ok: false, error: 'no login session' };
  const { context, page } = loginSession;
  try {
    await page.goto(PEOPLE_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
    const ok = await isOnPeoplePage(page);
    const pid = loginSession.panelId || activeId();
    if (ok) {
      await saveSession(context, pid); setFull(pid, false);
      if (mem.getState('canva_activate_on_login', null) === pid) { setActive(pid); mem.setState('canva_activate_on_login', null); }   // V158.1
    }
    await endLogin();
    if (ok) mem.setState('canva_last_login', new Date().toISOString());
    return ok ? { ok: true, panel: pid, panelName: panelName(pid) } : { ok: false, error: 'still not logged in — could not reach the People page' };
  } catch (e) {
    await endLogin();
    return { ok: false, error: e.message };
  }
}

async function endLogin() {
  if (loginSession) {
    try { await loginSession.context.close(); } catch (_) {}
    loginSession = null;
  }
}

// ── The invite itself ─────────────────────────────────────────────────────────

/**
 * Invite one email and return its personal join link.
 * @returns {Promise<{ok:true,link:string} | {ok:false,reason:string,needLogin?:boolean}>}
 */
async function inviteEmail(email, { productId = null } = {}) {
  if (!available()) return { ok: false, reason: 'automation off' };
  const clean = String(email || '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return { ok: false, reason: 'invalid email' };
  // V158: the active panel; if its team is full, the next logged-in panel that is not full (once each).
  // V167.90: only the panels of this product's pool (its own panels, or the unclaimed ones).
  const pool = poolFor(productId);
  const curKey = pool.own ? `canva_active_p${productId}` : null;
  const current = () => { const a = curKey ? mem.getState(curKey, null) : activeId(); return pool.ids.includes(a) ? a : pool.ids[0]; };
  const use = (id) => { if (curKey) mem.setState(curKey, id); else setActive(id); };
  const nextIn = (tried) => { const st = Math.max(0, pool.ids.indexOf(current())); for (let k = 1; k <= pool.ids.length; k++) { const p = pool.ids[(st + k) % pool.ids.length]; if (!tried.includes(p) && hasSession(p) && !isFull(p)) return p; } return null; };
  const tried = [];
  const switched = [];
  for (let guard = 0; guard < pool.ids.length + 1; guard++) {
    const id = current();
    if (tried.includes(id)) break;
    tried.push(id);
    if (!hasSession(id)) { const next = nextIn(tried); if (next) { switched.push({ from: id, to: next, why: 'not logged in' }); use(next); continue; } return { ok: false, reason: `not logged in (${panelName(id)})`, needLogin: true, panel: id, panelName: panelName(id), switched }; }
    if (isFull(id)) { const next = nextIn(tried); if (next) { switched.push({ from: id, to: next, why: 'team full' }); use(next); continue; } return { ok: false, reason: `every panel${pool.own ? ' of this product' : ''} is full (${panelName(id)} ${memberCount(id) || 50}/50)`, teamFull: true, panel: id, panelName: panelName(id), switched }; }
    const r = await inviteOnPanel(clean, id);
    if (r.teamFull) {
      setFull(id, true, r.count);
      logger.warn(`[canva] panel ${panelName(id)} is full (${r.count}/${r.limit}) — looking for another panel`);
      const next = nextIn(tried);
      if (next) { switched.push({ from: id, to: next, why: `team full ${r.count}/${r.limit}` }); use(next); continue; }
      return { ...r, ok: false, reason: `team full on ${panelName(id)} (${r.count}/${r.limit}) and no other panel is ready`, panel: id, panelName: panelName(id), switched };
    }
    return { ...r, panel: id, panelName: panelName(id), switched };
  }
  return { ok: false, reason: 'no Canva panel is ready', switched };
}

/** The next panel (in list order, after the active one) that is logged in, not full and not tried yet. */
function nextUsablePanel(tried = []) {
  const list = panelList();
  const start = Math.max(0, list.findIndex((p) => p.id === activeId()));
  for (let k = 1; k <= list.length; k++) {
    const p = list[(start + k) % list.length];
    if (!tried.includes(p.id) && hasSession(p.id) && !isFull(p.id)) return p.id;
  }
  return null;
}

async function inviteOnPanel(clean, panelId) {
  return exclusive(async () => {
    const gap = Date.now() - lastInviteAt;
    if (gap < MIN_GAP_MS) await sleep(MIN_GAP_MS - gap + rand(200, 1200));

    let ctx, page;
    // What we saw, for the link hunt and for the owner's report on failure.
    const trace = { baseline: new Set(), net: new Set(), copied: new Set(), dom: new Set(), postConfirm: new Set(), sent: false, clickAt: 0, confirmAt: 0, reqAfter: new WeakSet(), reqPostConfirm: new WeakSet() };
    try {
      ctx = await newContext(true, panelId);
      await ctx.addInitScript(COPY_HOOK);
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://www.canva.com' }).catch(() => {});
      page = await ctx.newPage();
      // Listen BEFORE navigating. A network link is a candidate ONLY if its
      // REQUEST started after a "Copy link" click; everything else (page load,
      // the invite reply, anything in flight) is baseline. Judging by request
      // start, not by when the reply is read, closes a race the tests caught:
      // a team link in the "Confirm and invite" reply, read a moment late,
      // looked "new" after the click and was delivered.
      page.on('request', (req) => {
        if (trace.confirmAt) trace.reqPostConfirm.add(req);
        if (trace.clickAt) trace.reqAfter.add(req);
      });
      page.on('response', async (resp) => {
        try {
          const ct = (resp.headers()['content-type'] || '').toLowerCase();
          if (!/json|text|javascript/.test(ct)) return;
          const after = trace.reqAfter.has(resp.request());
          for (const l of findJoinLinks(await resp.text())) {
            // Three kinds of link, by WHEN their request started:
            //  - after a "Copy link" click  → a candidate (net);
            //  - after "Confirm and invite" → most likely THIS customer's own
            //    link (Canva's invite reply carries it — that's how the
            //    "Invite sent!" window knows it). Kept aside, NOT banned.
            //    The V114 rule baselined and permanently banned these, so the
            //    customer's link was then rejected when "Copy link" produced
            //    it: "invited, but the link could not be copied";
            //  - before Confirm (page load, invite window) → team/other,
            //    baseline + permanent ban, as before.
            if (after) trace.net.add(l);
            else if (trace.reqPostConfirm.has(resp.request())) trace.postConfirm.add(l);
            else addBaseline(trace, l);
          }
        } catch (_) {}
      });
      await page.goto(PEOPLE_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });

      if (!(await isOnPeoplePage(page))) {
        forgetSession(panelId);
        return { ok: false, reason: 'session expired', needLogin: true };
      }

      const res = await doInvite(page, clean, trace);
      lastInviteAt = Date.now();
      await saveSession(ctx, panelId); // keep the session warm (and the accepted cookie banner)
      if (res.teamFull) return { ok: false, teamFull: true, count: res.count, limit: res.limit, reason: res.reason, invited: false, debug: await failureDebug(page, trace) };
      if (res.count != null) mem.setState(`canva_count_${panelId}`, res.count);
      if (res.link) { rememberLink(res.link, clean); return { ok: true, link: res.link, reused: !!res.reused, alreadyMember: !!res.alreadyMember }; }
      return {
        ok: false,
        reason: res.reason || (res.invited ? 'invited, but the link could not be copied' : 'not invited'),
        invited: res.invited === 'maybe' ? 'maybe' : !!res.invited,
        alreadyMember: !!res.alreadyMember,
        debug: await failureDebug(page, trace),
      };
    } catch (e) {
      return { ok: false, reason: e.message, invited: trace.sent ? true : 'maybe', debug: page ? await failureDebug(page, trace) : null };
    } finally {
      if (ctx) await ctx.close().catch(() => {});
    }
  });
}

/**
 * Drive Canva's People page and come back with THIS email's personal link.
 *
 * Written against the real page (screenshot from order #17991):
 *   People (N) · [Search members by name or email] · [Invite people]
 *   rows: <email> / "Invite is valid for N more days" / Resend · Copy link
 *   + a cookie banner over the bottom of the page on a fresh browser.
 *
 * What went wrong before (v1/v2): the search box's placeholder contains
 * "email", so `input[placeholder*=email]` matched IT — the bot typed the
 * customer's email into SEARCH, never opened the invite dialog, and reported
 * "invited". The invite dialog is now found only as a [role=dialog] opened by
 * the "Invite people" button, and the invite is VERIFIED by searching for the
 * email afterwards (a pending row must exist) before anything is reported.
 *
 * The link comes from that one row's own "Copy link". The row is located as
 * the smallest element holding this email AND a "Copy link" control AND no
 * other email address — so another customer's link can never be clicked.
 * The copy is caught by the network scan and the clipboard hook (headless
 * Chromium cannot read the clipboard back).
 *
 * SAFETY (owner's hard rule — no public team link):
 *   - join links seen before the invite (page load, dialog) are the team's
 *     shared link and are never accepted;
 *   - a link already delivered to a different email is never reused.
 */
async function doInvite(page, email, trace) {
  await acceptCookies(page);
  await sleep(1200);
  for (const l of await domLinks(page)) addBaseline(trace, l);
  for (const l of trace.net) addBaseline(trace, l);
  trace.net.clear();

  // 1) Already in the team? Reuse a pending invite instead of sending a second
  //    email; stop if they are already a member.
  // V168.15: a hiccup in the member search must NOT abort delivery — if we can't find
  // them here, fall through and invite the email normally (not-found → invite).
  let existing = null;
  try { existing = await findRow(page, email); } catch (_) { existing = null; }
  if (existing === 'member') {
    // V167.13: the customer is ALREADY on the team — the invite has already
    // arrived and been accepted at some point, so the order is fulfilled. The
    // presence of their row on the People page IS the confirmation. Try to copy
    // their personal link so the customer can re-open the team; if the member
    // row exposes no "Copy link" (Canva usually hides it once accepted), that is
    // fine — report it as already-a-member so the caller delivers WITHOUT
    // sending anything, instead of opening a manual task for an account the
    // customer already has.
    let memberLink = null;
    try { memberLink = await copyRowLink(page, email, trace); } catch (_) {}
    if (memberLink) { trace.sent = true; trace.reused = true; return { link: memberLink, invited: true, reused: true, alreadyMember: true }; }
    return { reason: 'already a member of the team', invited: false, alreadyMember: true };
  }
  if (existing === 'pending') {
    trace.sent = true; trace.reused = true;
      return { link: await copyRowLink(page, email, trace), invited: true, reused: true };
  }

  // 2) Open the invite dialog (never the search box).
  //    Real dialog (owner's screenshot): "Invite people to your team" ·
  //    Suggested people chips · [Get invite link] · OR · "Invite people via
  //    email" rows [Enter email address…] [Team member ▾] · [Confirm and invite].
  //    "Get invite link" makes the team's PUBLIC link — it is never clicked,
  //    and no loose "any button with invite in it" fallback exists that could
  //    land on it.
  await clearSearch(page);
  // V159.2: Canva's layout varies — the opener can be a button or a nav/link, labelled "Invite people",
  // "Invite members", "Invite", or a "+" on the People page. Try them all; verify the dialog each time.
  let dialog = null;
  const openers = [
    () => page.getByRole('button', { name: /^invite people$/i }).first(),
    () => page.getByRole('button', { name: /invite (people|members|to your team)/i }).first(),
    () => page.getByRole('link', { name: /invite (people|members)/i }).first(),
    () => page.getByRole('button', { name: /^invite$/i }).first(),
    () => page.getByRole('button', { name: /^\+ ?invite/i }).first(),
    () => page.locator('button:has-text("Invite"), a:has-text("Invite")').first(),
  ];
  for (const mk of openers) {
    try {
      const el = mk();
      if (!(await el.count())) continue;
      await el.click({ timeout: 4000 }).catch(() => {});
      await sleep(900);
      await acceptCookies(page);
      dialog = await findInviteDialog(page);
      if (dialog) break;
    } catch (_) {}
  }
  if (!dialog) {
    return { reason: 'the invite window did not open (Canva layout may have changed) — invite by hand, then 🖐', invited: false };
  }
  await sleep(500);
  await acceptCookies(page);                 // V158: the banner can come back over the window (owner's screenshot #24075)
  for (const l of await domLinks(page)) addBaseline(trace, l); // anything already shown = team's

  // V158: "Your team has 50 people. To grow beyond your team size limit of 50 people…" → full: nothing can be sent.
  const size = teamSize(await dialog.innerText().catch(() => ''));
  if (size.full) {
    await page.keyboard.press('Escape').catch(() => {});
    return { reason: `team full (${size.count}/${size.limit})`, invited: false, teamFull: true, count: size.count, limit: size.limit };
  }

  const input = dialog.locator('input[placeholder*="email" i]:not([placeholder*="search" i])').first();
  try { await input.waitFor({ state: 'visible', timeout: 5000 }); }
  catch (_) { return { reason: 'no email box in the invite window', invited: false, count: size.count }; }
  // fill() focuses by itself — no mouse click that a banner over the box could swallow (V158)
  await input.fill(email, { timeout: 8000 });
  // No Enter: with several address rows Enter may jump rows or submit early.
  await sleep(rand(700, 1300));
  // V167.90: Canva checks the address right in the window (owner's screenshot #34501):
  // "<email> is already a member of your team" (Confirm stays grey) → nothing to send, the order is fulfilled.
  // "…has already been invited" → a pending invite: reuse its row link instead of a second email.
  const said = inlineVerdict(await dialog.innerText().catch(() => ''), email);
  if (said) {
    await input.fill('').catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(700);
    if (said === 'member') {
      let memberLink = null;
      try { memberLink = await copyRowLink(page, email, trace); } catch (_) {}
      if (memberLink) { trace.sent = true; trace.reused = true; return { link: memberLink, invited: true, reused: true, alreadyMember: true }; }
      return { reason: 'already a member of the team', invited: false, alreadyMember: true };
    }
    trace.sent = true; trace.reused = true;
    let link = null; try { link = await copyRowLink(page, email, trace); } catch (_) {}
    return link ? { link, invited: true, reused: true } : { reason: 'already invited earlier — the customer can accept Canva\'s email', invited: true, reused: true };
  }

  const confirm = dialog.getByRole('button', { name: /^\s*(confirm and invite|send invitations?|send invite)\s*$/i }).first();
  let sent = false;
  try {
    if (await confirm.isVisible({ timeout: 3000 })) {
      const label = (await confirm.innerText().catch(() => '')) || '';
      if (/get invite link/i.test(label)) throw new Error('refusing the team-link button');
      trace.confirmAt = Date.now();
      try { await confirm.click({ timeout: 6000 }); }
      catch (_) { await acceptCookies(page); await confirm.click({ timeout: 6000 }); }   // V158: a banner in the way
      sent = true;
    }
  } catch (_) {}
  if (!sent) return { reason: 'no "Confirm and invite" button in the invite window', invited: false };

  // 3) The best source: Canva's own follow-up step (owner's screenshot):
  //    "Invite sent! Follow up with a unique link?" · [<email>] [Copy link] · [Done]
  //    That Copy link is THIS person's unique invite link. We only use it when
  //    the step shows this exact email (Canva lowercases it) and the team-wide
  //    "Get invite link" is not on screen.
  const follow = await findFollowUp(page, email);
  if (follow) {
    trace.sent = true;
    const btn = follow.getByRole('button', { name: /^\s*copy link\s*$/i }).first();
    const link = await clickAndCatch(page, btn, email, trace);
    await clickAny(page, [() => follow.getByRole('button', { name: /^\s*done\s*$/i }).first()]).catch(() => false);
    if (link) return { link, invited: true };
    // No link from the dialog — fall through to the People row, below.
  } else {
    await sleep(rand(1500, 2500));
  }
  await page.keyboard.press('Escape').catch(() => {}); // close whatever is still open
  await sleep(800);

  // 4) Fallback: verify via People search and use the row's own Copy link.
  let row = null;
  // V159.3: Canva's People list does not always refresh by itself after an invite (the row was on screen in the
  // owner's screenshot while this check said "not there"). So look, and if it is not there, RELOAD the page and
  // look again — up to 5 looks over ~25 s.
  for (let i = 0; i < 5 && row !== 'pending'; i++) {
    row = await findRow(page, email);
    if (row === 'pending') break;
    if (i >= 1) {
      await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await sleep(3500);
      await acceptCookies(page);
    } else await sleep(2000);
  }
  if (row !== 'pending') {
    if (trace.sent) return { reason: 'invited, but the link could not be copied', invited: true };
    // Send was clicked but nothing confirmed it: it MAY have gone out. 'maybe'
    // makes the owner check People before inviting again (no double email).
    return { reason: 'sent, but the invite does not show in People', invited: 'maybe' };
  }
  trace.sent = true;
  return { link: await copyRowLink(page, email, trace), invited: true };
}

/** What Canva's invite window says about this address, from its text: 'member' | 'invited' | null. */
function inlineVerdict(text, email) {
  const t = String(text || '').toLowerCase().replace(/\s+/g, ' ');
  const e = String(email || '').toLowerCase();
  if (!e || !t.includes(e)) return null;
  const near = (re) => { const i = t.indexOf(e); const seg = t.slice(Math.max(0, i - 40), i + e.length + 120); return re.test(seg); };
  const MEMBER = /already (a )?member|already (in|on|part of) (your|the) team|est déjà membre|ya es miembro/;
  const INVITED = /already (been )?invited|invitation (has )?already|pending invit/;
  if (near(MEMBER)) return 'member';
  if (near(INVITED)) return 'invited';
  // V168.15: Canva sometimes renders the verdict away from the email. Since the invite dialog is about the
  // address we just typed (and the email IS in the text — checked above), trust a clear whole-dialog verdict too.
  if (MEMBER.test(t)) return 'member';
  if (INVITED.test(t)) return 'invited';
  return null;
}

/**
 * Canva's "Invite sent!" follow-up step for THIS email, or null. Accepted only
 * if it shows the email (case-insensitive) and no "Get invite link" button.
 */
async function findFollowUp(page, email) {
  const want = email.toLowerCase();
  const byRole = page.locator('[role="dialog"]').filter({ hasText: /invite sent/i }).last();
  let box = null;
  try { await byRole.waitFor({ state: 'visible', timeout: 10000 }); box = byRole; } catch (_) {}
  if (!box) {
    try {
      const h = page.getByText(/invite sent/i).first();
      await h.waitFor({ state: 'visible', timeout: 3000 });
      const anc = h.locator('xpath=ancestor::*[.//button[normalize-space(.)="Copy link"]][1]');
      if (await anc.count()) box = anc.first();
    } catch (_) {}
  }
  if (!box) return null;
  const ok = await box.evaluate((el, want) => {
    const vals = [...el.querySelectorAll('input,textarea')].map((i) => (i.value || '').toLowerCase());
    const text = (el.innerText || '').toLowerCase();
    const showsEmail = vals.includes(want) || text.includes(want);
    const teamBtn = /get invite link/i.test(el.innerText || '');
    return showsEmail && !teamBtn;
  }, want).catch(() => false);
  return ok ? box : null;
}

/**
 * Click a "Copy link" control and return the link it produces. Only links
 * that appear AFTER this click count; everything seen before joins the
 * baseline (team link, other rows), so it can never be handed out.
 */
async function clickAndCatch(page, locator, email, trace) {
  // Only what THIS click produces counts. Earlier copies/network links are
  // set aside for this click (not banned: they may be this customer's own
  // link, e.g. from the invite reply — permanently banning those is exactly
  // what made the V114 flow reject the right link).
  for (const l of trace.net) trace.baseline.add(l);
  for (const l of await copiedLinks(page)) trace.baseline.add(l);
  trace.net.clear(); trace.copied.clear();
  // What the click itself COPIED is the strongest evidence; network second.
  // A link the click COPIED is accepted even if the invite reply already
  // showed it (that's the normal case); a network-only link still has to
  // come from a request made after the click.
  const pick = () =>
    [...trace.copied].find((l) => (!trace.baseline.has(l) || trace.postConfirm.has(l)) && !isBanned(l, email)) ||
    [...trace.net].find((l) => !trace.baseline.has(l) && !isBanned(l, email)) || null;
  for (let attempt = 0; attempt < 2; attempt++) {
    trace.clickAt = Date.now();
    try { await locator.click({ timeout: 5000 }); } catch (_) { return null; }
    const until = Date.now() + 6000;
    while (Date.now() < until) {
      for (const l of await copiedLinks(page)) trace.copied.add(l);
      const hit = pick(); if (hit) return hit;
      await sleep(400);
    }
  }
  return null;
}

/**
 * The invite window: a [role=dialog] if Canva marks it so, otherwise the
 * element around the "Invite people via email" heading. Returns a Locator.
 */
async function findInviteDialog(page) {
  const byRole = page.locator('[role="dialog"]').filter({ hasText: /invite people/i }).last();
  try { await byRole.waitFor({ state: 'visible', timeout: 6000 }); return byRole; } catch (_) {}
  const heading = page.getByText(/invite people (to your team|via email)/i).first();
  try {
    await heading.waitFor({ state: 'visible', timeout: 4000 });
    // Smallest ancestor that holds both an email box and the confirm button.
    const box = heading.locator('xpath=ancestor::*[.//input[contains(translate(@placeholder,"EMAIL","email"),"email")] and .//button[contains(translate(normalize-space(.),"CONFIRMINVTE","confirminvte"),"confirm")]][1]');
    if (await box.count()) return box.first();
  } catch (_) {}
  return null;
}

/** Type the email into the member search; report 'pending' | 'member' | null. */
async function findRow(page, email) {
  const search = page.locator('input[placeholder*="search" i], input[type="search"]').first();
  let searched = false;
  try {
    if (await search.isVisible({ timeout: 2000 })) { await search.fill(''); await search.fill(email); await sleep(1500); searched = true; }
  } catch (_) {}
  let hit = await scanRows(page, email);
  // Canva's search might not list pending invites — look at the full list too.
  if (!hit && searched) { await clearSearch(page); hit = await scanRows(page, email); }
  return hit;
}

function scanRows(page, email) {
  return page.evaluate(({ email }) => {
    const want = email.toLowerCase();
    const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi;
    // V159.3: match elements whose OWN text holds the email — not only childless ones. Canva's row can wrap the
    // address with extra spans/icons/<br>, and then "no children" matched nothing though the row was on screen.
    const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(' ').toLowerCase();
    const all = [...document.querySelectorAll('body *')].filter((el) =>
      !/^(script|style|noscript)$/i.test(el.tagName) && (own(el).includes(want) || (el.children.length === 0 && (el.textContent || '').toLowerCase().includes(want))));
    for (const leaf of all) {
      let el = leaf;
      for (let d = 0; el && d < 8; d++, el = el.parentElement) {
        const t = (el.innerText || '');
        const emails = (t.match(EMAIL) || []).map((x) => x.toLowerCase());
        if (emails.some((x) => x !== want)) break;            // grew into another person's row
        if (/copy link|resend|invite is valid/i.test(t)) return 'pending';
        if (/team member|admin|owner|designer|student|teacher/i.test(t) && d >= 2) return 'member';
      }
    }
    return null;
  }, { email }).catch(() => null);
}

/** Click "Copy link" inside THIS email's row only, and collect the link. */
async function copyRowLink(page, email, trace) {
  const marked = await page.evaluate(({ email }) => {
    document.querySelectorAll('[data-dt-copy]').forEach((e) => e.removeAttribute('data-dt-copy'));
    const want = email.toLowerCase();
    const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi;
    const leaves = [...document.querySelectorAll('body *')].filter((el) =>
      el.children.length === 0 && (el.textContent || '').toLowerCase().includes(want));
    for (const leaf of leaves) {
      let el = leaf;
      for (let d = 0; el && d < 8; d++, el = el.parentElement) {
        const emails = ((el.innerText || '').match(EMAIL) || []).map((x) => x.toLowerCase());
        if (emails.some((x) => x !== want)) break;             // never leave this person's row
        const ctl = [...el.querySelectorAll('button,a,[role="button"],span')]
          .find((c) => /^\s*copy link\s*$/i.test(c.innerText || c.textContent || ''));
        if (ctl) { ctl.setAttribute('data-dt-copy', '1'); return true; }
      }
    }
    return false;
  }, { email }).catch(() => false);
  if (!marked) return null;
  return clickAndCatch(page, page.locator('[data-dt-copy="1"]').first(), email, trace);
}

async function clearSearch(page) {
  const search = page.locator('input[placeholder*="search" i], input[type="search"]').first();
  try { if (await search.isVisible({ timeout: 1000 })) { await search.fill(''); await sleep(600); } } catch (_) {}
}

/** "Your team has 50 people … team size limit of 50 people" → { count, limit, full } (V158). */
function teamSize(text) {
  const t = String(text || '');
  const m = /team has\s+(\d+)\s+(?:people|members?)/i.exec(t);
  const l = /team size limit of\s+(\d+)/i.exec(t);
  const count = m ? Number(m[1]) : null;
  const limit = l ? Number(l[1]) : 50;
  return { count, limit, full: count != null && count >= limit };
}

/** The cookie banner covers the bottom rows on a fresh browser — accept it once. */
async function acceptCookies(page) {
  await clickAny(page, [
    () => page.getByRole('button', { name: /accept all cookies/i }).first(),
    () => page.getByRole('button', { name: /^accept( all)?$/i }).first(),
  ]).catch(() => false);
}

// ── Link finding ──────────────────────────────────────────────────────────────

const JOIN_RE = /https?:\/\/(?:www\.)?canva\.com\/brand\/join\?[^\s"'<>\\)]+/gi;

/** All brand/join links in a blob of text (JSON-escaped or HTML-escaped). */
function findJoinLinks(text) {
  const t = String(text || '')
    .replace(/\\u002[fF]/g, '/').replace(/\\u0026/g, '&').replace(/\\\//g, '/')
    .replace(/&amp;/g, '&');
  return [...new Set((t.match(JOIN_RE) || []).map((l) => l.replace(/[.,;]+$/, '')))];
}

async function domLinks(page) {
  const blob = await page.evaluate(() => {
    const parts = [];
    document.querySelectorAll('input,textarea').forEach((i) => parts.push(i.value || ''));
    document.querySelectorAll('a[href]').forEach((a) => parts.push(a.href));
    parts.push(document.body ? document.body.innerText : '');
    return parts.join('\n');
  }).catch(() => '');
  return findJoinLinks(blob);
}

async function copiedLinks(page) {
  const list = await page.evaluate(() => (window.__dtCopied || []).slice()).catch(() => []);
  return findJoinLinks(list.join('\n'));
}

/** Installed before any Canva script runs: records what "Copy" buttons copy. */
const COPY_HOOK = `(() => {
  window.__dtCopied = [];
  const rec = (t) => { try { if (t) window.__dtCopied.push(String(t)); } catch (_) {} };
  try {
    if (navigator.clipboard) {
      const w = navigator.clipboard.writeText && navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = (t) => { rec(t); return w ? w(t).catch(() => {}) : Promise.resolve(); };
      const wr = navigator.clipboard.write && navigator.clipboard.write.bind(navigator.clipboard);
      navigator.clipboard.write = async (items) => {
        try { for (const it of items || []) for (const ty of it.types || []) if (/text/.test(ty)) rec(await (await it.getType(ty)).text()); } catch (_) {}
        return wr ? wr(items).catch(() => {}) : undefined;
      };
    }
    const ex = document.execCommand.bind(document);
    document.execCommand = (cmd, ...a) => {
      if (String(cmd).toLowerCase() === 'copy') {
        const sel = document.getSelection && String(document.getSelection());
        const el = document.activeElement;
        rec(sel || (el && el.value));
      }
      return ex(cmd, ...a);
    };
    document.addEventListener('copy', (e) => { try { rec(String(document.getSelection())); } catch (_) {} }, true);
  } catch (_) {}
})();`;

/**
 * A team (baseline) link: remembered for this invite AND permanently, so a
 * link once seen as the team's can never be delivered, in any later order.
 */
function addBaseline(trace, l) {
  trace.baseline.add(l);
  try {
    const ban = memMap('canva_team_links_v2');
    const k = linkKey(l);
    if (!ban[k]) { ban[k] = Date.now(); saveMemMap('canva_team_links_v2', ban); }
  } catch (_) {}
  return false;
}
/**
 * V158: the memory store keeps TEXT. These maps used to be stored as objects, so after the first invite they
 * read back as the string "[object Object]" and the NEXT invite failed ("Cannot create property … on string").
 * Read/write them as JSON; an old broken value reads as an empty map.
 */
function memMap(key) {
  const v = mem.getState(key, null);
  if (v && typeof v === 'object') return v;
  try { const o = JSON.parse(v); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
}
function saveMemMap(key, obj) { mem.setState(key, JSON.stringify(obj)); }

function isBanned(link, email) {
  // v2: the V114 list ('canva_team_links') also holds customers' OWN links
  // banned by the rule fixed above, so it is no longer read.
  const ban = memMap('canva_team_links_v2');
  return !!ban[linkKey(link)] || deliveredElsewhere(link, email);
}

/** Remember which email got which link, to spot a shared (public) link. */
function linkKey(l) { return require('crypto').createHash('sha256').update(l).digest('hex').slice(0, 20); }
function deliveredElsewhere(link, email) {
  const map = memMap('canva_links');
  const who = map[linkKey(link)];
  return !!(who && who !== String(email).toLowerCase());
}
function rememberLink(link, email) {
  const map = memMap('canva_links');
  map[linkKey(link)] = String(email).toLowerCase();
  const keys = Object.keys(map); // keep the last 2000
  if (keys.length > 2000) for (const k of keys.slice(0, keys.length - 2000)) delete map[k];
  saveMemMap('canva_links', map);
}

/** Screenshot + what the page offers + which links were seen, for the owner. */
async function failureDebug(page, trace) {
  const shot = await page.screenshot({ type: 'jpeg', quality: 60 }).catch(() => null);
  const buttons = await describePage(page);
  // Masked, never raw: a team link must not end up pasted anywhere.
  const mask = (l) => l.replace(/(token=)([^&]{4})[^&]*/i, '$1$2…');
  return {
    shot, url: page.url(), buttons,
    links: { team: [...trace.baseline].map(mask), after_invite: [...new Set([...trace.net, ...trace.copied, ...trace.dom])].map(mask) },
  };
}

/** Visible buttons / menu items / links, for the owner's failure report. */
async function describePage(page) {
  return page.evaluate(() => {
    const txt = (el) => (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const seen = new Set(); const out = [];
    document.querySelectorAll('button,[role="button"],[role="menuitem"],a').forEach((el) => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      const t = txt(el); if (t && !seen.has(t)) { seen.add(t); out.push(t); }
    });
    return out.slice(0, 40);
  }).catch(() => []);
}

// ── Small helpers ─────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => Math.floor(a + Math.random() * (b - a));
async function visible(page, sel) { try { return await page.locator(sel).first().isVisible({ timeout: 1500 }); } catch (_) { return false; } }
async function clickAny(page, makers) {
  for (const make of makers) {
    try {
      const el = make();
      if (await el.isVisible({ timeout: 1500 })) { await el.click(); return true; }
    } catch (_) {}
  }
  return false;
}

async function status() {
  return {
    available: available(),
    enabled: ENABLED,
    logged_in: hasSession(),
    active: activeId(),
    active_name: panelName(activeId()),
    panels: panelsStatus(),
    last_login: mem.getState('canva_last_login', null),
    login_in_progress: !!loginSession,
    launch_error: launchError,
    data_dir: DATA_DIR,
    persistent: PERSISTENT,
    mount: VOLUME ? VOLUME.mount : null,
    env_session: process.env.CANVA_SESSION ? (envImport.error ? `error: ${envImport.error}` : `${envImport.count} cookies`) : null,
  };
}

// Seed from CANVA_SESSION once at boot (only matters when automation is on).
if (ENABLED) { try { importEnvSession(); } catch (_) {} }

module.exports = {
  available, status, checkLogin, inviteEmail, selfTest,
  startLogin, loginShot, loginClick, loginType, loginKey, finishLogin, endLogin,
  forgetSession, importEnvSession, importPastedSession, setProxy, getProxy, parseSessionText,
  newAccountForLogin, productPanels, setProductPanels, productMap, isProductMapped, poolFor, panelList, panelsStatus, activeId, setActive, panelName, addPanel, removePanel, renamePanel, setFull, isFull, setLoginTarget, loginTarget, nextUsablePanel,
  browserReady: () => !!(playwright && chromium), contextWith, exclusive, DATA_DIR_PATH: () => DATA_DIR,
  _test: { inlineVerdict, teamSize, storagePath, inviteOnPanel, parseSessionText, resolveDataDir, volumeCheck, findJoinLinks, doInvite, findRow, COPY_HOOK, rememberLink, deliveredElsewhere, isBanned, DATA_DIR, STORAGE },
};
