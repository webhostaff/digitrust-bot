'use strict';

/**
 * V167.91 — Autodesk invites, automated (like Canva).
 *
 * The owner's steps (screenshots of manage.autodesk.com):
 *   User Management → [Invite users] → "Invite users" window, tab "Invite Single":
 *   First name · Last name (any name) · Email address · Assign products: tick EVERY product in the list
 *   (3ds Max, AutoCAD Web, AutoCAD…, Fusion…) → [Send invite] → Autodesk says the invite was sent to the email.
 *
 * Panels = Autodesk admin accounts, each logged in by pasting its cookies (Cookie-Editor → Export → JSON).
 * Same headless browser as Canva, one job at a time. Any doubt → the order falls back to a manual task.
 * On by itself; AUTODESK_AUTOMATION=0 turns it off.
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const mem = require('./agentMemory');
const canva = require('./canvaBot');

const USERS_URL = process.env.AUTODESK_USERS_URL || 'https://manage.autodesk.com/uma/user-list/users';
const NAV_TIMEOUT = 45000;
const MIN_GAP_MS = 8000;
let lastAt = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.floor(Math.random() * (b - a));
const enabled = () => process.env.AUTODESK_AUTOMATION !== '0';   // V167.92: on by itself (AUTODESK_AUTOMATION=0 turns it off)
const available = () => enabled() && canva.browserReady();

// ── panels (one per Autodesk admin account) ──────────────────────────────────
function panelList() {
  let v = mem.getState('adsk_panels', null);
  try { if (typeof v === 'string') v = JSON.parse(v); } catch (_) { v = null; }
  return (Array.isArray(v) ? v : []).filter((p) => p && p.id);
}
function savePanels(l) { mem.setState('adsk_panels', JSON.stringify(l)); }
function dir() { const d = canva.DATA_DIR_PATH(); try { fs.mkdirSync(d, { recursive: true }); } catch (_) {} return d; }
function storagePath(id) { return path.join(dir(), `autodesk_${id}.json`); }
function hasSession(id) { try { return fs.statSync(storagePath(id)).size > 50; } catch (_) { return false; } }
function panelName(id) { return (panelList().find((p) => p.id === id) || {}).name || id; }
function isFull(id) { return !!mem.getState(`adsk_full_${id}`, null); }
function setFull(id, on) { mem.setState(`adsk_full_${id}`, on ? new Date().toISOString() : null); }
function addPanel(name) {
  const list = panelList();
  let n = list.length + 1; const used = new Set(list.map((p) => p.name));
  const clean = String(name || '').replace(/[<>]/g, '').trim().slice(0, 30) || (() => { while (used.has(`Autodesk ${n}`)) n++; return `Autodesk ${n}`; })();
  if (used.has(clean)) return { ok: false, reason: 'a panel with that name exists' };
  let id = 'a' + (clean.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10) || 'p'); let k = 2; const base = id;
  while (list.some((p) => p.id === id)) id = `${base}${k++}`;
  list.push({ id, name: clean }); savePanels(list);
  return { ok: true, id, name: clean };
}
function removePanel(id) {
  if (!panelList().some((p) => p.id === id)) return { ok: false, reason: 'no such panel' };
  savePanels(panelList().filter((p) => p.id !== id));
  try { fs.unlinkSync(storagePath(id)); } catch (_) {}
  return { ok: true };
}
function panelsStatus() {
  const a = mem.getState('adsk_active', null);
  return panelList().map((p) => ({ ...p, logged_in: hasSession(p.id), full: isFull(p.id), active: p.id === a, last: mem.getState(`adsk_last_${p.id}`, null), seats: mem.getState(`adsk_seats_${p.id}`, null) }));
}

// ── which orders are Autodesk ────────────────────────────────────────────────
function productIds() { let v = mem.getState('adsk_products', null); try { if (typeof v === 'string') v = JSON.parse(v); } catch (_) { v = null; } return Array.isArray(v) ? v.map(Number) : []; }
function setProduct(pid, on) { const s = new Set(productIds()); if (on) s.add(Number(pid)); else s.delete(Number(pid)); mem.setState('adsk_products', JSON.stringify([...s])); return [...s]; }
function isAutodeskProduct(product) {
  if (!product) return false;
  if (productIds().includes(Number(product.id))) return true;
  return /autodesk|autocad|3ds ?max|fusion 360|revit|maya\b/i.test(String(product.title || ''));
}

// ── cookies ──────────────────────────────────────────────────────────────────
async function importCookies(raw, id) {
  if (!canva.browserReady()) return { ok: false, error: 'the browser is not installed on the server' };
  let state;
  try { state = canva.parseSessionText(raw, 'autodesk.com'); } catch (e) { return { ok: false, error: `the cookies are not usable: ${e.message}` }; }
  fs.writeFileSync(storagePath(id), JSON.stringify(state));
  setFull(id, false);
  const chk = await checkLogin(id);
  // V167.93: the cookies stay saved even when the check fails (a slow page is not a bad session); the photo shows what Autodesk opened
  if (!chk.ok) return { ok: false, error: chk.reason, cookies: state.cookies.length, shot: chk.shot || null, url: chk.url || '', kept: true, hosts: [...new Set(state.cookies.map((c) => c.domain.replace(/^\./, '')))] };
  if (!mem.getState('adsk_active', null)) mem.setState('adsk_active', id);
  return { ok: true, cookies: state.cookies.length, panel: id, panelName: panelName(id) };
}
async function onUsersPage(page) {
  // the site goes through accounts.autodesk.com and back by itself when the session is good — give it time
  const t0 = Date.now(); const until = t0 + 45000;
  while (Date.now() < until) {
    // header still says "Sign in" after the page settled → the session is not recognised (owner's screenshot V167.93)
    if (Date.now() - t0 > 15000 && await page.getByRole('button', { name: /^\s*sign in\s*$/i }).or(page.getByRole('link', { name: /^\s*sign in\s*$/i })).first().isVisible().catch(() => false)
      && !(await page.getByRole('button', { name: /invite users/i }).first().isVisible().catch(() => false))) return false;
    await dismiss(page);
    if (await page.getByRole('button', { name: /invite users/i }).first().isVisible().catch(() => false)) return true;
    if (await page.getByRole('heading', { name: /user management/i }).first().isVisible().catch(() => false)) {
      if (await page.getByRole('button', { name: /invite users/i }).first().waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false)) return true;
    }
    const u = page.url();
    // a real sign-in form (email / password field) → the cookies are not enough
    if (/accounts\.autodesk\.com|signin|login/i.test(u) && await page.locator('input[type="password"], input[type="email"], #userName').first().isVisible().catch(() => false)) {
      await sleep(4000);
      if (await page.locator('input[type="password"], input[type="email"], #userName').first().isVisible().catch(() => false)) return false;
    }
    await sleep(1500);
  }
  return false;
}
async function checkLogin(id) {
  return canva.exclusive(async () => {
    let ctx;
    try {
      ctx = await canva.contextWith(hasSession(id) ? storagePath(id) : undefined);
      const page = await ctx.newPage();
      await page.goto(USERS_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
      await dismiss(page);
      const ok = await onUsersPage(page);
      if (ok) { await ctx.storageState({ path: storagePath(id) }); return { ok: true }; }
      const url = page.url();
      let shot = null; try { shot = await page.screenshot({ type: 'jpeg', quality: 60 }); } catch (_) {}
      const signin = /accounts\.autodesk\.com|signin|login/i.test(url) || await page.getByText(/^\s*sign in\s*$/i).first().isVisible().catch(() => false);
      return { ok: false, url, shot, signin,
        reason: signin
          ? 'Autodesk does not see you signed in with these cookies (its sign-in lives on accounts.autodesk.com and in the page itself). Easiest: 🔐 Log in on the server browser.'
          : `User Management did not open (page: ${url.slice(0, 90)})` };
    } catch (e) { return { ok: false, reason: e.message.slice(0, 160) }; }
    finally { if (ctx) await ctx.close().catch(() => {}); }
  });
}
async function dismiss(page) {
  for (const re of [/^accept all/i, /^accept$/i, /^got it$/i, /^ok$/i]) {
    try { const b = page.getByRole('button', { name: re }).first(); if (await b.isVisible({ timeout: 500 })) await b.click({ timeout: 2000 }); } catch (_) {}
  }
}

/** What the page says about the result: 'sent' | 'exists' | 'noseats' | null. */
function verdict(text, email) {
  const t = String(text || '').toLowerCase().replace(/\s+/g, ' ');
  if (/already (exists|a member|been invited|in (the|your) team|added)|user already|is already/.test(t)) return 'exists';
  if (/no (more )?seats|not enough seats|exceed(s|ed)? (the )?(number of )?(available )?seats|0 of \d+ seats available/.test(t) && !/\b[1-9]\d* of \d+ seats available/.test(t)) return 'noseats';
  if (/invit(e|ation)s? (has been |have been |was |were )?sent|sent (an )?invit|successfully invited|invited successfully/.test(t)) return 'sent';
  if (email && t.includes(String(email).toLowerCase()) && /invit/.test(t) && /sent/.test(t)) return 'sent';
  return null;
}

const FIRST = ['Alex', 'Sam', 'Chris', 'Jordan', 'Taylor', 'Morgan', 'Jamie', 'Robin', 'Casey', 'Riley'];
const LAST = ['Smith', 'Brown', 'Lee', 'Martin', 'Walker', 'Young', 'King', 'Wright', 'Scott', 'Green'];

async function doInvite(page, email) {
  await dismiss(page);
  // 0) already there? search the list first (no second invite)
  try {
    const search = page.getByPlaceholder(/search/i).first();
    if (await search.isVisible({ timeout: 3000 })) {
      await search.fill(email); await sleep(3000);
      const listText = (await page.locator('main, [role="main"], body').first().innerText().catch(() => '')).toLowerCase();
      await search.fill(''); await sleep(800);
      if (listText.includes(email.toLowerCase())) return { ok: true, exists: true };
    }
  } catch (_) {}
  // 1) open "Invite users"
  await page.getByRole('button', { name: /^\s*invite users\s*$/i }).first().click({ timeout: 10000 });
  const dlg = page.locator('[role="dialog"]').filter({ hasText: /invite users/i }).last();
  await dlg.waitFor({ state: 'visible', timeout: 15000 });
  await sleep(rand(500, 900));
  // "Invite Single" tab (default)
  try { const tab = dlg.getByRole('tab', { name: /invite single/i }).first(); if (await tab.isVisible({ timeout: 800 })) await tab.click(); } catch (_) {}
  // 2) names (any) + email
  const field = async (re, idx, val) => {
    let el = dlg.getByLabel(re).first();
    if (!(await el.count())) el = dlg.locator('input[type="text"], input[type="email"], input:not([type])').nth(idx);
    await el.fill(val, { timeout: 8000 });
  };
  await field(/first name/i, 0, FIRST[rand(0, FIRST.length)]);
  await sleep(rand(200, 500));
  await field(/last name/i, 1, LAST[rand(0, LAST.length)]);
  await sleep(rand(200, 500));
  await field(/email/i, 2, email);
  await sleep(rand(600, 1000));
  // 3) Assign products: open the list and tick every product
  const combo = dlg.getByText(/select products from list/i).first();
  let ticked = 0, products = [];
  if (await combo.count()) {
    await combo.click({ timeout: 6000 });
    await sleep(900);
    // each row: [☐] icon  name  "N of 250 seats available" — tick the ones not ticked yet
    let rows = page.locator('[role="option"]');
    if (!(await rows.count())) rows = page.locator('li:has-text("seats available"), [role="listbox"] > *');
    const n = await rows.count();
    for (let i = 0; i < n; i++) {
      const r = rows.nth(i);
      try {
        const box = r.locator('input[type="checkbox"], [role="checkbox"]').first();
        const hasBox = await box.count();
        const on = hasBox ? ((await box.isChecked().catch(() => false)) || (await box.getAttribute('aria-checked')) === 'true')
          : ((await r.getAttribute('aria-selected')) === 'true' || (await r.getAttribute('aria-checked')) === 'true');
        const off = (await r.getAttribute('aria-disabled')) === 'true' || /\b0 of \d+ seats available/i.test(await r.innerText().catch(() => ''));
        if (!on && !off) { await r.click({ timeout: 3000 }); ticked++; await sleep(rand(250, 500)); }
      } catch (_) {}
    }
    try { products = (await page.locator('[role="listbox"], ul:has-text("seats available")').first().innerText({ timeout: 1500 })).split('\n').filter((l) => /seats available/i.test(l)); } catch (_) {}
    // close the list (not the window): click the window's title
    await dlg.getByText(/^\s*invite users\s*$/i).first().click({ timeout: 3000 }).catch(() => {});
    await sleep(600);
  }
  const before = await dlg.innerText().catch(() => '');
  if (verdict(before, email) === 'exists') { await page.keyboard.press('Escape').catch(() => {}); return { ok: true, exists: true }; }
  if (!ticked && /0 of \d+ seats available/i.test(before + products.join(' ')) && !/[1-9]\d* of \d+ seats available/i.test(before + products.join(' '))) return { ok: false, noSeats: true, reason: 'no free seats on this panel' };
  // 4) Send invite
  const send = dlg.getByRole('button', { name: /^\s*send invite/i }).first();
  await send.waitFor({ state: 'visible', timeout: 8000 });
  if (await send.isDisabled().catch(() => false)) return { ok: false, reason: `"Send invite" stayed grey (ticked ${ticked} product(s))` };
  // the user list can already say "Invitation sent" for OTHER people — only NEW messages count
  const regions = async () => (await page.locator('[role="alert"], [role="status"], [role="alertdialog"], [role="dialog"], [aria-live], [class*="toast" i], [class*="notification" i], [class*="flag" i], [class*="snackbar" i]').allInnerTexts().catch(() => [])).join('\n');
  const hits = (t) => (String(t).toLowerCase().match(/invit(e|ation)s? (has been |have been |was |were )?sent|sent (an )?invit|already (exists|a member|been invited)/g) || []).length;
  const baseBody = await page.locator('body').innerText().catch(() => '');
  const baseHits = hits(baseBody);
  const baseRegions = await regions();
  await send.click({ timeout: 8000 });
  // 5) Autodesk confirms the invite went to the email
  for (let i = 0; i < 20; i++) {
    await sleep(1000);
    const reg = await regions();
    let txt = reg !== baseRegions ? reg : '';
    if (!verdict(txt, email)) { const body = await page.locator('body').innerText().catch(() => ''); if (hits(body) > baseHits) txt = body; }
    const v = verdict(txt, email);
    if (v === 'sent') return { ok: true, sent: true, ticked };
    if (v === 'exists') return { ok: true, exists: true };
    if (v === 'noseats') return { ok: false, noSeats: true, reason: 'no free seats on this panel' };
    if (i >= 6 && !(await dlg.isVisible().catch(() => false))) {
      // the window closed by itself — check the list for the email
      const s2 = page.getByPlaceholder(/search/i).first();
      if (await s2.isVisible({ timeout: 1000 }).catch(() => false)) {
        await s2.fill(email); await sleep(3000);
        const lt = (await page.locator('body').innerText().catch(() => '')).toLowerCase();
        if (lt.includes(email.toLowerCase())) return { ok: true, sent: true, ticked };
      }
      break;
    }
  }
  return { ok: false, maybe: true, reason: 'sent, but Autodesk showed no confirmation — check User Management before inviting again' };
}

async function inviteOn(id, email) {
  return canva.exclusive(async () => {
    const gap = Date.now() - lastAt; if (gap < MIN_GAP_MS) await sleep(MIN_GAP_MS - gap + rand(200, 900));
    let ctx, page;
    try {
      ctx = await canva.contextWith(storagePath(id));
      page = await ctx.newPage();
      await page.goto(USERS_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
      if (!(await onUsersPage(page))) { try { fs.unlinkSync(storagePath(id)); } catch (_) {} return { ok: false, needLogin: true, reason: 'session expired — paste fresh cookies' }; }
      const r = await doInvite(page, email);
      lastAt = Date.now();
      await ctx.storageState({ path: storagePath(id) }).catch(() => {});
      mem.setState(`adsk_last_${id}`, new Date().toISOString());
      if (!r.ok) { try { r.shot = await page.screenshot({ type: 'jpeg', quality: 60 }); } catch (_) {} }
      return r;
    } catch (e) {
      let shot = null; try { if (page) shot = await page.screenshot({ type: 'jpeg', quality: 60 }); } catch (_) {}
      return { ok: false, maybe: true, reason: e.message.slice(0, 160), shot };
    } finally { if (ctx) await ctx.close().catch(() => {}); }
  });
}

/** Invite on the active panel; a panel with no seats / no session → the next one. */
async function inviteEmail(email) {
  if (!available()) return { ok: false, reason: 'automation off' };
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return { ok: false, reason: 'invalid email' };
  const list = panelList().map((p) => p.id);
  if (!list.length) return { ok: false, reason: 'no Autodesk panel yet — add one with its cookies' };
  const act = mem.getState('adsk_active', null);
  const order = [...list.slice(Math.max(0, list.indexOf(act))), ...list.slice(0, Math.max(0, list.indexOf(act)))];
  let last = { ok: false, reason: 'no Autodesk panel is ready' };
  for (const id of order) {
    if (!hasSession(id) || isFull(id)) continue;
    const r = await inviteOn(id, clean);
    if (r.noSeats) { setFull(id, true); last = { ...r, panel: id, panelName: panelName(id) }; continue; }
    if (r.needLogin) { last = { ...r, panel: id, panelName: panelName(id) }; continue; }
    if (r.ok && id !== act) mem.setState('adsk_active', id);
    return { ...r, panel: id, panelName: panelName(id) };
  }
  return last;
}

// ── V167.95: log in on the server's own browser (picture streamed to the owner's phone) ─────────────
// The cookies alone are not enough for Autodesk (its sign-in token lives in the page). Logging in once inside
// our browser keeps everything: cookies + the page storage.
let loginSession = null;
async function startLogin(id) {
  if (!available()) return { ok: false, error: 'the browser is not available on the server' };
  await endLogin();
  if (!panelList().some((p) => p.id === id)) return { ok: false, error: 'no such panel' };
  try {
    const ctx = await canva.contextWith(undefined);
    const page = await ctx.newPage();
    await page.goto(USERS_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT }).catch(() => {});
    loginSession = { context: ctx, page, id, createdAt: Date.now() };
    setTimeout(() => { if (loginSession && Date.now() - loginSession.createdAt > 14 * 60000) endLogin(); }, 15 * 60000).unref?.();
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message.slice(0, 160) }; }
}
async function loginShot() { if (!loginSession) return null; try { return await loginSession.page.screenshot({ type: 'jpeg', quality: 55 }); } catch (_) { return null; } }
async function loginClick(x, y) { if (!loginSession) return; const vp = loginSession.page.viewportSize() || { width: 1280, height: 800 }; await loginSession.page.mouse.click(Math.round(x * vp.width), Math.round(y * vp.height)).catch(() => {}); }
async function loginType(t) { if (loginSession) await loginSession.page.keyboard.type(t, { delay: 30 }).catch(() => {}); }
async function loginKey(k) { if (loginSession) await loginSession.page.keyboard.press(k).catch(() => {}); }
async function finishLogin() {
  if (!loginSession) return { ok: false, error: 'no login open' };
  const { context, page, id } = loginSession;
  try {
    if (!/manage\.autodesk\.com\/uma/.test(page.url())) await page.goto(USERS_URL, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
    const ok = await onUsersPage(page);
    if (ok) { await context.storageState({ path: storagePath(id) }); setFull(id, false); if (!mem.getState('adsk_active', null)) mem.setState('adsk_active', id); }
    await endLogin();
    return ok ? { ok: true, panel: id, panelName: panelName(id) } : { ok: false, error: 'still not signed in — User Management did not open' };
  } catch (e) { await endLogin(); return { ok: false, error: e.message.slice(0, 160) }; }
}
async function endLogin() { if (loginSession) { try { await loginSession.context.close(); } catch (_) {} loginSession = null; } }
async function status() { return { available: available() }; }

module.exports = { startLogin, loginShot, loginClick, loginType, loginKey, finishLogin, endLogin, status, available, enabled, panelList, panelsStatus, addPanel, removePanel, panelName, setFull, isFull, hasSession, importCookies, checkLogin, inviteEmail, isAutodeskProduct, productIds, setProduct, USERS_URL, _test: { verdict, doInvite } };
