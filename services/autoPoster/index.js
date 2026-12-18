'use strict';
/**
 * Auto-Poster — the "📣 Auto-Poster" section of the main bot (a port of POOST).
 *
 * Posts the shop's best sellers into the owner's Telegram GROUPS from the
 * owner's own account (GramJS), on a schedule, with per-group rules and an
 * approval mode. Self-contained: all callbacks are namespaced `ap_`, it keeps
 * its own small text-flow state, and it only answers its own admin.
 *
 *   init(bot, { adminIds, logger }) — wire listeners + start the 60s scheduler.
 *   open(chatId)                    — show the main menu (admin-panel button).
 */
const content = require('./content');
const ads = require('./ads');
const store = require('./store');
const gram = require('./gram');

let BOT = null;
let ADMINS = new Set();
let LOG = console;
const flows = new Map();   // userId -> { state, data }

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isAdmin = (id) => ADMINS.has(Number(id));
const B = (text, callback_data) => ({ text, callback_data });
const kb = (rows) => ({ inline_keyboard: rows });

function send(chatId, text, markup) {
  return BOT.sendMessage(chatId, text, { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true }).catch((e) => LOG.warn && LOG.warn(`[autoposter] send: ${e.message}`));
}
function editMsg(q, text, markup) {
  return BOT.editMessageText(text, { chat_id: q.message.chat.id, message_id: q.message.message_id, parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true })
    .catch(() => send(q.message.chat.id, text, markup));
}
function clearMarkup(q) {
  return BOT.editMessageReplyMarkup({ inline_keyboard: [] }, { chat_id: q.message.chat.id, message_id: q.message.message_id }).catch(() => {});
}

function whenIso(iso) {
  const ms = Date.parse(iso);
  const p = content.localParts(ms), pn = content.localParts(content.nowMs());
  const dayDiff = Math.round((Date.UTC(p.y, p.mo, p.d) - Date.UTC(pn.y, pn.mo, pn.d)) / content.DAY_MS);
  const day = dayDiff === 0 ? 'Today' : dayDiff === 1 ? 'Tomorrow' : `${String(p.d).padStart(2, '0')}/${String(p.mo + 1).padStart(2, '0')}`;
  return `${day} ${content.fmt12(p.hh, p.mm)}`;
}

// ── premium custom-emoji entities for an auto-written post ──────────────────────
function premiumEntitiesFor(text) {
  const prem = store.premiumMap();
  const byChar = {};
  for (const v of Object.values(prem)) if (v.ch && v.doc) byChar[v.ch] = v.doc;
  if (!Object.keys(byChar).length) return null;
  const ents = [];
  const chars = Array.from(text);        // code points
  let off = 0;                            // UTF-16 offset
  for (const ch of chars) {
    const len = ch.length;               // UTF-16 units (1 or 2)
    if (byChar[ch]) ents.push({ offset: off, length: len, document_id: byChar[ch] });
    off += len;
  }
  return ents.length ? ents : null;
}
// custom-emoji entities carried by a Telegram message the owner typed
function entitiesOf(message) {
  const out = [];
  for (const e of (message.entities || [])) {
    if (e.type === 'custom_emoji' && e.custom_emoji_id) out.push({ offset: e.offset, length: e.length, document_id: String(e.custom_emoji_id) });
  }
  return out.length ? JSON.stringify(out) : null;
}

// ── publishing ──────────────────────────────────────────────────────────────
async function publish(qid) {
  const it = store.item(qid);
  if (!it) return '❌ Not found.';
  if (it.status === 'sent') return 'ℹ️ Already posted.';
  if (it.max_len && it.text.length > it.max_len) return `❌ ${it.text.length} characters — the group's limit is ${it.max_len}. Edit it first.`;
  if (!gram.configured()) { store.setItem(qid, { status: 'failed', error: 'user account not configured' }); return '❌ Your account is not linked (⚙️ Settings → 🔑).'; }
  try {
    let ents = null;
    if (it.entities_json) { try { ents = JSON.parse(it.entities_json); } catch (_) { ents = null; } }
    else if (!it.edited) ents = premiumEntitiesFor(it.text);
    const { id } = await gram.sendMessage(it.target, it.text, ents);
    store.setItem(qid, { status: 'sent', message_id: id, sent_at: content.isoUtc(content.nowMs()), error: null });
    return `✅ Posted in ${it.title}.`;
  } catch (err) {
    const secs = gram.floodSeconds(err);
    if (secs) {
      const later = content.nowMs() + (secs + 60) * 1000;
      store.setItem(qid, { status: 'planned', run_at: content.isoUtc(later), error: `wait ${secs}s` });
      return `⏳ Telegram asks to wait — moved later (${secs}s).`;
    }
    store.setItem(qid, { status: 'failed', error: `${(err && err.message) || err}`.slice(0, 300) });
    return `❌ Not posted in ${it.title}: ${(err && err.message) || 'error'}`;
  }
}

function itemCard(it, head = '') {
  const mode = it.mode === 'auto' ? '🤖 auto' : '✋ you approve';
  const limit = it.max_len ? ` · ${it.text.length}/${it.max_len} chars` : ` · ${it.text.length} chars`;
  const txt = `${head}🕒 <b>${whenIso(it.run_at)}</b> · 👥 <b>${esc(it.title)}</b> · ${mode}${limit}${it.edited ? ' · ✏️ edited' : ''}\n━━━━━━━━━━━━━━━━━━\n${esc(it.text)}`;
  return [txt, kb([
    [B('✅ Publish now', `ap_qp_${it.id}`), B('✏️ Edit', `ap_qe_${it.id}`)],
    [B('🔄 New text', `ap_qr_${it.id}`), B('🗑 Skip', `ap_qs_${it.id}`)],
    [B('⬅️ Upcoming', 'ap_up')],
  ])];
}

// ── scheduler tick ────────────────────────────────────────────────────────────
let ticking = false;
async function tick() {
  if (ticking) return; ticking = true;
  try {
    // refresh the best-sellers snapshot (and rewrite unedited planned posts) every ~6h
    const last = store.get('products_at');
    if (!last || content.nowMs() - Date.parse(last) > 6 * 3600 * 1000) {
      const items = store.bestSellers(40);
      if (items.length) { store.saveProducts(items); store.refreshUnedited(); }
    }
    store.plan(content.nowMs());
    const nowIso = content.isoUtc(content.nowMs());
    // V168.23: never burst — send at most a few auto posts per tick; the rest wait for later ticks.
    const MAX_AUTO = Math.max(1, parseInt(process.env.AP_MAX_PER_TICK || '1', 10) || 1);
    let autoSent = 0;
    for (const it of store.due(nowIso)) {
      if (!it.enabled) { store.claim(it.id, 'planned', 'skipped'); continue; }
      if (it.mode === 'auto') {
        if (autoSent >= MAX_AUTO) break; // leave the backlog for the next ticks
        autoSent++;
        const res = await publish(it.id);
        if (res.startsWith('❌')) notifyAdmins(`${esc(res)}\n\n${esc((store.item(it.id) || {}).error || '')}`);
      } else if (store.claim(it.id, 'planned', 'waiting')) {
        const [txt, markup] = itemCard(store.item(it.id), '✋ <b>Ready to post — your OK</b>\n');
        notifyAdmins(txt, markup, { approve: { kind: 'ap_item', id: it.id } });
      }
      await new Promise((r) => setTimeout(r, 2000 + Math.random() * 4000));
    }
  } catch (e) { LOG.warn && LOG.warn(`[autoposter] tick: ${e.message}`); }
  finally { ticking = false; }
}
function notifyAdmins(text, markup, meta) {
  // V168.06: route automation notices out of the main bot when the owner asked
  try {
    const nf = require('../notifyFeed');
    if (nf.route() !== 'main') { nf.pushAutomation(BOT, { category: 'autoposter', body: text, buttons: markup && markup.inline_keyboard, meta }); return; }
  } catch (_) {}
  for (const id of ADMINS) send(id, text, markup);
}

// ── screens ─────────────────────────────────────────────────────────────────
function mainMenu() {
  const linked = gram.configured();
  const txt = '📣 <b>Auto-Poster</b>\nPosts your best sellers in your groups from your own account.\n\n'
    + `🔑 Account: <b>${linked ? '✅ linked' : '❌ not linked'}</b>\n`
    + (linked ? '' : '<i>Link your account in ⚙️ Settings → 🔑 to start posting.</i>');
  return [txt, kb([
    [B('📋 Upcoming', 'ap_up'), B('👥 Groups', 'ap_groups')],
    [B('✍️ Write a post', 'ap_write'), B('🎯 Generate ads', 'ap_ads')],
    [B('⚙️ Settings', 'ap_settings')],
  ])];
}

function upcomingView() {
  const items = store.upcoming(12);
  if (!items.length) return ['📋 <b>Upcoming</b>\n\nNothing planned. Add a group (👥 Groups) and set the store bot (⚙️ Settings).', kb([[B('⬅️ Menu', 'ap_open')]])];
  const lines = ['📋 <b>Upcoming</b> — tap a number to see, edit or publish it\n'];
  const rows = []; let row = [];
  items.forEach((it, i) => {
    const flag = it.mode !== 'auto' ? '✋' : '🤖';
    const wait = it.status === 'waiting' ? ' · ⏳ waits for your OK' : '';
    const first = it.text.split('\n')[0].slice(0, 40);
    lines.push(`<b>${i + 1}.</b> ${whenIso(it.run_at)} · ${esc(it.title)} ${flag}${wait}\n    <i>${esc(first)}</i>`);
    row.push(B(String(i + 1), `ap_q_${it.id}`));
    if (row.length === 6) { rows.push(row); row = []; }
  });
  if (row.length) rows.push(row);
  rows.push([B('⬅️ Menu', 'ap_open')]);
  return [lines.join('\n'), kb(rows)];
}

function groupsView() {
  const gs = store.groups();
  const lines = ['👥 <b>Groups</b>\n'];
  const rows = [];
  for (const g of gs) {
    const mode = g.mode === 'auto' ? '🤖 auto' : '✋ you approve';
    const link = g.style === 'bot' ? 'bot name' : 'Check Bio';
    const lim = g.max_len ? `≤${g.max_len} chars` : 'no limit';
    lines.push(`${g.enabled ? '🟢' : '⏸'} <b>${esc(g.title)}</b> · ${mode} · ${link} · ${lim} · ${g.per_day}/day · ${content.fmtWindow(g.start_h, g.start_m, g.end_h, g.end_m)}`);
    rows.push([B(`${g.enabled ? '🟢' : '⏸'} ${g.title}`.slice(0, 40), `ap_g_${g.id}`)]);
  }
  if (!gs.length) lines.push('No group yet.');
  if (gs.length) { const allAuto = gs.every((g) => g.mode === 'auto'); lines.push(allAuto ? '\n🤖 <b>All groups post by themselves.</b>' : ''); rows.push([B(allAuto ? '✋ Switch all to "I approve"' : '🤖 All groups: Auto (post by itself)', 'ap_allauto')]); }
  rows.push([B('➕ Add a group', 'ap_ga')]);
  rows.push([B('⬅️ Menu', 'ap_open')]);
  return [lines.join('\n'), kb(rows)];
}

function groupView(gid) {
  const g = store.group(gid);
  if (!g) return ['❌ Group not found.', kb([[B('⬅️ Groups', 'ap_groups')]])];
  const nxt = store.upcoming(1, gid);
  const fullDay = +g.start_h * 60 + +(g.start_m || 0) === 0 && +g.end_h >= 24;
  const txt = `👥 <b>${esc(g.title)}</b> · <code>${esc(g.target)}</code>\n━━━━━━━━━━━━━━━━━━\n`
    + `Mode: <b>${g.mode === 'auto' ? '🤖 Auto — posts by itself' : '✋ I approve — nothing without your tap'}</b>\n`
    + `Link: <b>${g.style === 'bot' ? '🤖 the store bot @name' : '📝 Check Bio: ' + esc(store.get('bio_handle', '@…')) + ' (no bot name)'}</b>\n`
    + `Limit: <b>${g.max_len ? g.max_len + ' characters' : 'none'}</b>\n`
    + `🕒 Hours: <b>${content.fmtWindow(g.start_h, g.start_m, g.end_h, g.end_m)}</b>\n`
    + (g.gap_min ? `Posts: every <b>${g.gap_min}–${g.gap_max} min</b> (random), at most <b>${g.per_day || '∞'} a day</b>\n`
      : `Posts: <b>${g.per_day} a day</b>, spread over the hours\n`)
    + (nxt.length ? `\nNext: ${whenIso(nxt[0].run_at)}` : '');
  const rows = [
    [B('🤖 Auto' + (g.mode === 'auto' ? ' ✅' : ''), `ap_gm_${gid}`), B('✋ I approve' + (g.mode !== 'auto' ? ' ✅' : ''), `ap_gm_${gid}`)],
    [B(g.style === 'bot' ? '🤖 Bot name ✅' : '🤖 Bot name', `ap_gy_${gid}`), B(g.style === 'bio' ? '📝 Check Bio ✅' : '📝 Check Bio', `ap_gy_${gid}`)],
    [B('➖', `ap_gdm_${gid}`), B(`✏️ max ${g.per_day}/day`, `ap_gn_${gid}`), B('➕', `ap_gdp_${gid}`)],
    [B(fullDay ? '🌍 FULL DAY' : `🕒 ${content.fmt12(g.start_h, g.start_m)}→${content.fmt12(g.end_h, g.end_m)}`, `ap_gh_${gid}`),
      B(`⏱ ${g.gap_min ? g.gap_min + '–' + g.gap_max + 'm' : 'spread'}`, `ap_gg_${gid}`)],
    [B('🌍 Set FULL DAY (24h)', `ap_gf_${gid}`)],
    [B(`✂️ ${g.max_len || 'no'} limit`, `ap_gl_${gid}`), B('👁 Sample', `ap_gv_${gid}`), B('📜 Last posts', `ap_gp_${gid}`)],
    [B(g.enabled ? '⏸ Pause' : '▶️ Resume', `ap_ge_${gid}`), B('🗑 Remove', `ap_gx_${gid}`)],
    [B('⬅️ Groups', 'ap_groups')],
  ];
  return [txt, kb(rows)];
}

function settingsView() {
  const prods = store.products();
  const al = store.getJson('aliases_json', {});
  const top = prods.slice(0, 8).map((p, i) => `  ${i + 1}. ${esc(content.shortName(p.title, al))} ${content.money(p.price)}`).join('\n') || '  —';
  const txt = '⚙️ <b>Settings</b>\n━━━━━━━━━━━━━━━━━━\n'
    + `🔑 Your account: <b>${gram.configured() ? '✅ linked' : '❌ not linked'}</b>\n`
    + `🤖 Store bot: <b>${esc(store.get('store_bot') || '—')}</b>\n`
    + `📝 Bio handle: <b>${esc(store.get('bio_handle') || '—')}</b>\n`
    + `📦 Best sellers (${prods.length} in stock)${store.get('products_at') ? ' · updated ' + whenIso(store.get('products_at')) : ''}:\n${top}`;
  const rows = [
    [B('🔄 Refresh products', 'ap_sr')],
    [B('🤖 Store bot @name', 'ap_ss_store_bot'), B('📝 Check-Bio @ (your account)', 'ap_ss_bio_handle')],
    [B('⭐ Premium emoji per product', 'ap_pe')],
    [B('🏷 Short names', 'ap_ss_aliases')],
    [B('🔑 How to link my account', 'ap_link')],
    [B('⬅️ Menu', 'ap_open')],
  ];
  return [txt, kb(rows)];
}

function premiumView() {
  const prods = store.products();
  const prem = store.getJson('premium_json', {});
  const al = store.getJson('aliases_json', {});
  if (!prods.length) return ['Set the store first (⚙️ Settings → 🔄 Refresh products).', kb([[B('⬅️ Settings', 'ap_settings')]])];
  const rows = prods.slice(0, 20).map((p) => {
    const cur = (prem[`id:${p.id}`] || {}).ch || (p.pe ? '⭐' : '·');
    return [B(`${cur} ${content.shortName(p.title, al)}`.slice(0, 40), `ap_pes_${p.id}`)];
  });
  rows.push([B('⬅️ Settings', 'ap_settings')]);
  const txt = '⭐ <b>Premium emoji per product</b>\nTap a product, then send <b>one premium emoji</b> (needs Telegram Premium on your account). '
    + 'It appears in the auto posts and ads for that product. The current one shows next to each. '
    + '(Products that already have a shop premium emoji show ⭐.)';
  return [txt, kb(rows)];
}

const ADS_DEFAULT = { style: 'bot', scope: 'most', count: 3, lang: 'en', limit: 0, saved: 0 };
function adsCfg() { return { ...ADS_DEFAULT, ...store.getJson('ads_cfg', {}) }; }
function adsView(note = '') {
  const c = adsCfg();
  const prods = store.products();
  const prem = store.premiumMap();
  const nPrem = prods.filter((p) => content.premiumIcon(p, prem)).length;
  const bot = store.storeBot(), handle = store.get('bio_handle');
  let warn = '';
  if (!prods.length) warn += '⚠️ No products yet — refresh in ⚙️ Settings.\n';
  if (c.style === 'bot' && !bot) warn += '⚠️ Store bot @name not set (⚙️ Settings).\n';
  if (c.style === 'bio' && !handle) warn += '⚠️ Check-Bio @ not set (⚙️ Settings).\n';
  const tk = (ok) => ok ? '✅ ' : '';
  const txt = `${note}🎯 <b>Generate ads</b>\n━━━━━━━━━━━━━━━━━━\n`
    + 'Ready-to-copy ads: best sellers first (🔥), prices, each with its premium icon.\n\n'
    + `📦 In stock: <b>${prods.length}</b> · ⭐ with premium icon: <b>${nPrem}</b>\n`
    + `🔗 Ends with: <b>${c.style === 'bot' ? esc(bot || '—') : 'Check Bio: ' + esc(handle || '—')}</b>\n`
    + `📋 Covers: <b>${c.scope === 'best' ? 'the 5 best sellers' : 'most products'}</b> · ✂️ Limit: <b>${c.limit || 'none'}</b> · 🌐 <b>${c.lang === 'en' ? 'English' : 'العربية'}</b>\n`
    + `🔢 Copies: <b>${c.count}</b>\n${warn ? '\n' + warn : ''}`;
  const rows = [
    [B(tk(c.style === 'bot') + '🤖 Bot name', 'ap_ad_s_bot'), B(tk(c.style === 'bio') + '📝 Check Bio', 'ap_ad_s_bio')],
    [B(tk(c.scope === 'most') + '📦 Most', 'ap_ad_c_most'), B(tk(c.scope === 'best') + '⭐ Best 5', 'ap_ad_c_best')],
    [1, 3, 5, 10].map((kk) => B(tk(c.count === kk) + kk, `ap_ad_n_${kk}`)).concat([B('✏️', 'ap_ad_num')]),
    [0, 200, 500, 1000].map((kk) => B(tk(c.limit === kk) + (kk || 'No limit'), `ap_ad_m_${kk}`)),
    [B(tk(c.lang === 'en') + 'English', 'ap_ad_l_en'), B(tk(c.lang === 'ar') + 'العربية', 'ap_ad_l_ar')],
    [B(`🎯 Generate ${c.count} ad${c.count !== 1 ? 's' : ''}`, 'ap_ad_go')],
    [B('⬅️ Menu', 'ap_open')],
  ];
  return [txt, kb(rows)];
}

function writeKb(chosen) {
  const rows = store.groups().map((g) => [B(`${chosen.has(g.id) ? '☑️' : '⬜'} ${g.title}`.slice(0, 40), `ap_wt_${g.id}`)]);
  rows.push([B('🚀 Publish now', 'ap_wn'), B('📥 Next free slot', 'ap_wq')]);
  return kb(rows);
}

async function sendAds(chatId) {
  const c = adsCfg();
  const items = store.bestSellers(40);
  if (items.length) store.saveProducts(items);
  const prods = store.products();
  if (!prods.length) { send(chatId, '❌ No products — refresh in ⚙️ Settings.'); return; }
  const made = ads.generateMany(prods, c.count, {
    style: c.style, scope: c.scope, maxLen: Number(c.limit || 0), handle: store.get('bio_handle', ''),
    bot: store.storeBot(), aliases: store.getJson('aliases_json', {}), premium: store.premiumMap(), lang: c.lang,
  });
  if (!made.length) { send(chatId, '❌ Could not generate an ad.'); return; }
  await send(chatId, `🎯 <b>${made.length} ad${made.length !== 1 ? 's' : ''}</b> — hold a message and tap Copy.`);
  const canSave = gram.configured();
  let savedOk = 0, savedErr = '';
  for (const { text, entities } of made) {
    await send(chatId, esc(text));
    if (canSave) {
      // Same ad from YOUR account into Saved Messages, where the premium emojis
      // actually render — copy from there to keep the premium icons.
      try { await gram.sendMessage('me', text, entities); savedOk += 1; }
      catch (e) { savedErr = (e && e.message) || 'error'; }
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  let foot = 'ℹ️ Chars: ' + made.map((m) => m.text.length).join(' · ');
  if (canSave) foot += savedOk ? `\n💾 ${savedOk} premium cop${savedOk === 1 ? 'y' : 'ies'} in your <b>Saved Messages</b> — copy from there to keep the premium icons.`
    : `\n⚠️ Could not write to Saved Messages (${esc(savedErr)}).`;
  await send(chatId, foot, kb([[B('🔄 Generate again', 'ap_ad_go'), B('⚙️ Options', 'ap_ads')]]));
}

// ── callbacks ─────────────────────────────────────────────────────────────────
async function onCallback(q) {
  const d = q.data || '';
  if (!d.startsWith('ap_')) return false;         // not ours
  if (!isAdmin(q.from.id)) { BOT.answerCallbackQuery(q.id, { text: 'Not allowed' }).catch(() => {}); return true; }
  BOT.answerCallbackQuery(q.id).catch(() => {});
  try { await route(d, q); } catch (e) { LOG.warn && LOG.warn(`[autoposter] cb ${d}: ${e.message}`); send(q.message.chat.id, `❌ ${esc(e.message)}`.slice(0, 300)); }
  return true;
}

async function route(d, q) {
  const chatId = q.message.chat.id, userId = q.from.id;
  const m = (re) => { const x = d.match(re); return x ? x[1] : null; };

  if (d === 'ap_open') return editMsg(q, ...mainMenu());
  if (d === 'ap_noop') return;
  if (d === 'ap_up') return editMsg(q, ...upcomingView());
  if (d === 'ap_groups') return editMsg(q, ...groupsView());
  if (d === 'ap_allauto') { const gs = store.groups(); const allAuto = gs.length && gs.every((g) => g.mode === 'auto'); for (const g of gs) store.updateGroup(g.id, { mode: allAuto ? 'approve' : 'auto' }); return editMsg(q, ...groupsView()); }
  if (d === 'ap_settings') return editMsg(q, ...settingsView());
  if (d === 'ap_link') return send(chatId, linkHelp());

  // ── queue item actions ──
  let id;
  if ((id = m(/^ap_q_(\d+)$/))) { const it = store.item(+id); if (it) return editMsg(q, ...itemCard(it)); return; }
  if ((id = m(/^ap_qp_(\d+)$/))) {
    const it = store.item(+id);
    if (!it || !['planned', 'waiting'].includes(it.status) || !store.claim(+id, it.status, 'sending')) return send(chatId, 'ℹ️ Already handled.');
    store.setItem(+id, { status: 'planned' }); await clearMarkup(q); return send(chatId, await publish(+id));
  }
  if ((id = m(/^ap_qs_(\d+)$/))) { const it = store.item(+id); if (it && ['planned', 'waiting'].includes(it.status)) store.setItem(+id, { status: 'skipped' }); await clearMarkup(q); return send(chatId, '🗑 Skipped.'); }
  if ((id = m(/^ap_qr_(\d+)$/))) { const it = store.item(+id); if (it) { store.setItem(+id, { text: store.makeText(store.group(it.group_id)), edited: 0, entities_json: null }); return editMsg(q, ...itemCard(store.item(+id))); } return; }
  if ((id = m(/^ap_qe_(\d+)$/))) { const it = store.item(+id); flows.set(userId, { state: 'edit_item', data: { qid: +id } }); const lim = it && it.max_len ? ` (max ${it.max_len} characters)` : ''; await send(chatId, `✏️ Send the new text${lim}. Premium emojis are kept.`); return send(chatId, it ? it.text : '—'); }

  // ── groups ──
  if (d === 'ap_ga') { flows.set(userId, { state: 'add_group', data: {} }); return send(chatId, '➕ Send the group @username, its t.me link, or its id. <b>Your account must be a member.</b>'); }
  if ((id = m(/^ap_g_(\d+)$/))) return editMsg(q, ...groupView(+id));
  if ((id = m(/^ap_gm_(\d+)$/))) { const g = store.group(+id); if (g) store.updateGroup(+id, { mode: g.mode === 'auto' ? 'approve' : 'auto' }); return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_gy_(\d+)$/))) { const g = store.group(+id); if (g) { store.updateGroup(+id, { style: g.style === 'bot' ? 'bio' : 'bot' }); store.refreshUnedited(); } return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_gdp_(\d+)$/))) { const g = store.group(+id); if (g) store.updateGroup(+id, { per_day: Math.min(1000, +g.per_day + 1) }); replan(+id); return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_gdm_(\d+)$/))) { const g = store.group(+id); if (g) store.updateGroup(+id, { per_day: Math.max(0, +g.per_day - 1) }); replan(+id); return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_ge_(\d+)$/))) { const g = store.group(+id); if (g) store.updateGroup(+id, { enabled: g.enabled ? 0 : 1 }); return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_gf_(\d+)$/))) { store.updateGroup(+id, { start_h: 0, start_m: 0, end_h: 24, end_m: 0 }); replan(+id); return editMsg(q, ...groupView(+id)); }
  if ((id = m(/^ap_gv_(\d+)$/))) { const g = store.group(+id); return send(chatId, '👁 <b>Sample</b> (not saved):\n━━━━━━━━━━━━━━━━━━\n' + esc(store.makeText(g))); }
  if ((id = m(/^ap_gp_(\d+)$/))) {
    const ps = store.published(+id);
    if (!ps.length) return send(chatId, '📜 Nothing posted there yet.');
    for (const p of ps) await send(chatId, `📜 ${whenIso(p.sent_at)}\n━━━━━━━━━━━━━━━━━━\n${esc(p.text)}`, kb([[B('✏️ Edit in the group', `ap_pe_${p.id}`), B('🗑 Delete from the group', `ap_pd_${p.id}`)]]));
    return;
  }
  if ((id = m(/^ap_gx_(\d+)$/))) { const g = store.group(+id); return send(chatId, `🗑 Remove <b>${esc(g.title)}</b>? Its planned posts are dropped.`, kb([[B('🗑 Yes, remove', `ap_gxy_${id}`), B('Cancel', `ap_g_${id}`)]])); }
  if ((id = m(/^ap_gxy_(\d+)$/))) { store.removeGroup(+id); return editMsg(q, ...groupsView()); }
  if ((id = m(/^ap_gn_(\d+)$/))) { flows.set(userId, { state: 'group_perday', data: { gid: +id } }); return send(chatId, '✏️ Max posts per day for this group (e.g. <code>60</code>, up to 1000). <code>0</code> = pause.'); }
  if ((id = m(/^ap_gl_(\d+)$/))) { flows.set(userId, { state: 'group_limit', data: { gid: +id } }); return send(chatId, '✂️ Character limit for this group (e.g. 200), or 0 for none.'); }
  if ((id = m(/^ap_gh_(\d+)$/))) { flows.set(userId, { state: 'group_hours', data: { gid: +id } }); return send(chatId, '🕒 Posting hours (from → to):\n<code>10 23</code> · <code>9:30 22:45</code> · <code>9am 11pm</code> · <code>23 1</code> (overnight) · <code>full</code>'); }
  if ((id = m(/^ap_gg_(\d+)$/))) { flows.set(userId, { state: 'group_gap', data: { gid: +id } }); return send(chatId, '⏱ Gap between two posts, minutes, e.g. <code>30 45</code> (random in range), or <code>0</code> to spread the day.'); }

  // ── posted-message edit/delete ──
  if ((id = m(/^ap_pd_(\d+)$/))) { const it = store.item(+id); if (!it || !it.message_id) return send(chatId, '❌ Not found.'); await gram.deleteMessage(it.target, it.message_id); store.setItem(+id, { status: 'deleted' }); await clearMarkup(q); return send(chatId, '🗑 Deleted from the group.'); }
  if ((id = m(/^ap_pe_(\d+)$/))) { flows.set(userId, { state: 'edit_sent', data: { qid: +id } }); return send(chatId, '✏️ Send the new text — the post is edited in the group.'); }

  // ── write a post ──
  if (d === 'ap_write') { flows.set(userId, { state: 'write', data: {} }); return send(chatId, '✍️ Send the post (premium emojis are kept). Then choose the groups.'); }
  if ((id = m(/^ap_wt_(\d+)$/))) {
    const f = flows.get(userId); if (!f || f.state !== 'write_choose') return;
    const chosen = new Set(f.data.chosen || []); if (chosen.has(+id)) chosen.delete(+id); else chosen.add(+id);
    f.data.chosen = [...chosen];
    return BOT.editMessageReplyMarkup(writeKb(chosen), { chat_id: chatId, message_id: q.message.message_id }).catch(() => {});
  }
  if (d === 'ap_wn' || d === 'ap_wq') {
    const f = flows.get(userId); if (!f || f.state !== 'write_choose') return;
    const chosen = new Set(f.data.chosen || []);
    if (!chosen.size) return send(chatId, 'Choose at least one group.');
    const out = [];
    for (const gid of chosen) {
      const g = store.group(gid);
      if (g.max_len && f.data.text.length > g.max_len) { out.push(`❌ ${g.title}: ${f.data.text.length} chars, limit ${g.max_len}`); continue; }
      if (d === 'ap_wn') { const qid = store.addItem(gid, content.nowMs(), f.data.text, f.data.ents, 1); out.push(await publish(qid)); }
      else { const t = store.nextFreeSlot(gid, content.nowMs()); store.addItem(gid, t, f.data.text, f.data.ents, 1); out.push(`📥 ${g.title}: ${whenIso(content.isoUtc(t))}`); }
    }
    flows.delete(userId); await clearMarkup(q); return send(chatId, out.join('\n'));
  }

  // ── ads ──
  if (d === 'ap_ads') { const items = store.bestSellers(40); if (items.length) store.saveProducts(items); return editMsg(q, ...adsView()); }
  if (d === 'ap_ad_go') return sendAds(chatId);
  if (d === 'ap_ad_num') { flows.set(userId, { state: 'ads_count', data: {} }); return send(chatId, '🔢 How many different ads? Send a number from 1 to 100.'); }
  if (d.startsWith('ap_ad_')) {
    const c = adsCfg(); const parts = d.split('_'); const kk = parts[2], vv = parts.slice(3).join('_');
    if (kk === 's' && ['bot', 'bio'].includes(vv)) c.style = vv;
    else if (kk === 'c' && ['best', 'most'].includes(vv)) c.scope = vv;
    else if (kk === 'n' && /^\d+$/.test(vv)) c.count = Math.max(1, Math.min(100, +vv));
    else if (kk === 'm' && /^\d+$/.test(vv)) c.limit = +vv;
    else if (kk === 'l' && ['en', 'ar'].includes(vv)) c.lang = vv;
    store.set('ads_cfg', JSON.stringify(c));
    return editMsg(q, ...adsView());
  }

  // ── premium emoji per product ──
  if (d === 'ap_pe') { const items = store.bestSellers(40); if (items.length) store.saveProducts(items); return editMsg(q, ...premiumView()); }
  if ((id = m(/^ap_pes_(\d+)$/))) {
    flows.set(userId, { state: 'setting', data: { key: `premium:${id}` } });
    const p = store.products().find((x) => x.id === +id);
    return send(chatId, `⭐ Send ONE premium emoji for <b>${esc(p ? content.shortName(p.title, store.getJson('aliases_json', {})) : id)}</b>.\n`
      + 'Send <code>-</code> to remove it. (A premium emoji only works if your account has Telegram Premium.)');
  }

  // ── settings ──
  if (d === 'ap_sr') { const items = store.bestSellers(40); store.saveProducts(items); store.refreshUnedited(); await send(chatId, `🔄 ${items.length} product(s).`); return editMsg(q, ...settingsView()); }
  if (d.startsWith('ap_ss_')) {
    const key = d.slice('ap_ss_'.length);
    flows.set(userId, { state: 'setting', data: { key } });
    const prompts = {
      store_bot: '🤖 Send the store bot @username (used in normal groups), e.g. @DigiTrustBot',
      bio_handle: '📝 In "Check Bio" groups the post ends with <b>Check Bio: &lt;this&gt;</b>. Send the @username for that — <b>your own account</b>, not the bot.',
      aliases: '🏷 Short names, one per line: <code>Full title = Short name</code>\nCurrent:\n' + (esc(Object.entries(store.getJson('aliases_json', {})).map(([k, v]) => `${k} = ${v}`).join('\n')) || '—'),
    };
    return send(chatId, prompts[key] || 'Send a value:');
  }
}

function replan(gid) {
  const db = require('../../database/db');
  try { db.prepare("UPDATE ap_queue SET status='skipped' WHERE group_id=? AND status='planned' AND edited=0").run(gid); } catch (_) {}
  store.plan(content.nowMs());
}

function linkHelp() {
  return '🔑 <b>Link your account</b>\n━━━━━━━━━━━━━━━━━━\n'
    + 'Posting into your groups needs your own account (a bot can only post where it is admin).\n\n'
    + '1. Get <b>API_ID</b> and <b>API_HASH</b> once at <code>https://my.telegram.org</code> → API development tools.\n'
    + '2. On your computer run:\n<code>API_ID=12345 API_HASH=xxxx node tools/gramLogin.js</code>\n'
    + '3. Type your phone + the code. It prints a long <b>GRAM_SESSION</b>.\n'
    + '4. In Railway (this bot) set <b>API_ID</b>, <b>API_HASH</b>, <b>GRAM_SESSION</b> and redeploy.\n\n'
    + '<i>Keep GRAM_SESSION secret — it is like a password for your account.</i>';
}

// ── text flows ────────────────────────────────────────────────────────────────
async function onMessage(msg) {
  if (!msg || !msg.from || !isAdmin(msg.from.id)) return false;
  const f = flows.get(msg.from.id);
  if (!f) return false;                 // not in an Auto-Poster flow → let the main bot handle it
  const chatId = msg.chat.id, text = (msg.text || '').trim();
  try { return await handleFlow(f, msg, chatId, text); }
  catch (e) { LOG.warn && LOG.warn(`[autoposter] flow ${f.state}: ${e.message}`); flows.delete(msg.from.id); send(chatId, `❌ ${esc(e.message)}`.slice(0, 300)); return true; }
}

async function handleFlow(f, msg, chatId, text) {
  const userId = msg.from.id;
  const done = () => flows.delete(userId);

  if (f.state === 'write') {
    if (!msg.text) return true;
    f.state = 'write_choose'; f.data = { text: msg.text, ents: entitiesOf(msg), chosen: [] };
    await BOT.sendMessage(chatId, `📝 ${msg.text.length} characters. Choose the groups:`, { reply_markup: writeKb(new Set()) });
    return true;
  }
  if (f.state === 'ads_count') {
    done(); const n = parseInt(text, 10);
    if (!(n >= 1 && n <= 100)) { send(chatId, '❌ Send a number from 1 to 100.'); return true; }
    const c = adsCfg(); c.count = n; store.set('ads_cfg', JSON.stringify(c));
    send(chatId, ...adsView()); return true;
  }
  if (f.state === 'edit_item') {
    const qid = f.data.qid; const it = store.item(qid); done();
    if (!it) { send(chatId, '❌ Expired.'); return true; }
    if (!msg.text) return true;
    if (it.max_len && msg.text.length > it.max_len) { send(chatId, `❌ ${msg.text.length} characters — this group allows ${it.max_len}.`); return true; }
    store.setItem(qid, { text: msg.text, entities_json: entitiesOf(msg), edited: 1 });
    send(chatId, ...itemCard(store.item(qid), '✅ <b>Saved</b>\n')); return true;
  }
  if (f.state === 'edit_sent') {
    const qid = f.data.qid; const it = store.item(qid); done();
    if (!it) { send(chatId, '❌ Expired.'); return true; }
    try { await gram.editMessage(it.target, it.message_id, msg.text, entitiesOf(msg) ? JSON.parse(entitiesOf(msg)) : null); store.setItem(qid, { text: msg.text, entities_json: entitiesOf(msg), edited: 1 }); send(chatId, `✅ Edited in ${it.title}.`); }
    catch (e) { send(chatId, `❌ Could not edit: ${esc(e.message)}`); }
    return true;
  }
  if (f.state === 'add_group') {
    done();
    if (!gram.configured()) { send(chatId, '❌ Link your account first (⚙️ Settings → 🔑).'); return true; }
    try { const r = await gram.resolve(text); const gid = store.addGroup(r.title, r.target); await send(chatId, `✅ Added <b>${esc(r.title)}</b>. Set its rules:`); send(chatId, ...groupView(gid)); }
    catch (e) { send(chatId, `❌ Could not open it with your account: ${esc(e.message)}. Is your account a member?`); }
    return true;
  }
  if (f.state === 'group_perday') {
    const gid = f.data.gid; done(); const n = parseInt(text, 10);
    if (!(n >= 0 && n <= 1000)) { send(chatId, '❌ Send a number from 0 to 1000.'); return true; }
    store.updateGroup(gid, { per_day: n }); replan(gid); send(chatId, ...groupView(gid)); return true;
  }
  if (f.state === 'group_limit') {
    const gid = f.data.gid; done(); const n = Math.max(0, parseInt(text, 10));
    if (!Number.isFinite(n)) { send(chatId, '❌ Send a number.'); return true; }
    store.updateGroup(gid, { max_len: n }); store.refreshUnedited(); send(chatId, ...groupView(gid)); return true;
  }
  if (f.state === 'group_hours') {
    const gid = f.data.gid; done(); const w = content.parseWindow(text);
    if (!w) { send(chatId, '❌ Send two times like <code>10 23</code>, <code>9am 11pm</code> — or <code>full</code>.'); return true; }
    store.updateGroup(gid, { start_h: w[0], start_m: w[1], end_h: w[2], end_m: w[3] }); replan(gid); send(chatId, ...groupView(gid)); return true;
  }
  if (f.state === 'group_gap') {
    const gid = f.data.gid; done();
    const nums = text.replace(/-/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => parseInt(x, 10));
    const a = nums[0] || 0, b = nums[1] != null ? nums[1] : a;
    if (!(a >= 0 && a <= b && b <= 600 && (a === 0 || a >= 10))) { send(chatId, '❌ Send two numbers of minutes, e.g. 30 45 (≥10), or 0.'); return true; }
    store.updateGroup(gid, { gap_min: a, gap_max: a ? b : 0 }); replan(gid); send(chatId, ...groupView(gid)); return true;
  }
  if (f.state === 'setting') {
    const key = f.data.key; done(); const v = text;
    if (key && key.startsWith('premium:')) {
      const pid = key.split(':')[1];
      const prem = store.getJson('premium_json', {});
      if (v === '-') { delete prem[`id:${pid}`]; store.set('premium_json', JSON.stringify(prem)); store.refreshUnedited(); send(chatId, '⭐ Removed.'); }
      else {
        const ce = (msg.entities || []).find((e) => e.type === 'custom_emoji' && e.custom_emoji_id);
        if (!ce) { send(chatId, '❌ That is not a premium emoji. Send a Telegram <b>premium</b> emoji (coloured, from a pack), not a normal one.'); return true; }
        const ch = (msg.text || '').substring(ce.offset, ce.offset + ce.length) || '⭐';
        prem[`id:${pid}`] = { ch, doc: String(ce.custom_emoji_id) };
        store.set('premium_json', JSON.stringify(prem)); store.refreshUnedited();
        send(chatId, `⭐ Saved ${ch || '⭐'} for this product — it will appear in its auto posts and ads.`);
      }
      send(chatId, ...premiumView()); return true;
    }
    if (key === 'store_bot' || key === 'bio_handle') { store.set(key, v.startsWith('@') ? v : '@' + v); store.refreshUnedited(); }
    else if (key === 'aliases') {
      const al = {};
      for (const line of v.split('\n')) { const i = line.indexOf('='); if (i > 0) { const a = line.slice(0, i).trim(), b = line.slice(i + 1).trim(); if (a && b) al[a] = b; } }
      store.set('aliases_json', JSON.stringify(al)); store.refreshUnedited();
    }
    send(chatId, ...settingsView()); return true;
  }
  return false;
}

// ── init ──────────────────────────────────────────────────────────────────────
function open(chatId) { return send(chatId, ...mainMenu()); }

function init(bot, opts = {}) {
  BOT = bot;
  ADMINS = new Set((opts.adminIds || []).map(Number));
  LOG = opts.logger || console;
  store.init();
  bot.on('callback_query', (q) => { onCallback(q).catch(() => {}); });
  bot.on('message', (msg) => { onMessage(msg).catch(() => {}); });
  const secs = Math.max(30, parseInt(process.env.AP_TICK_SECONDS || '60', 10) || 60);
  setInterval(() => { tick().catch(() => {}); }, secs * 1000);
  LOG.info && LOG.info(`[autoposter] ready (tick ${secs}s, account ${gram.configured() ? 'linked' : 'NOT linked'})`);
}

/** V168.06: approve / skip a waiting Auto-Poster item from the app's Notifications feed. */
async function approveItem(id) {
  const it = store.item(+id);
  if (!it || !['planned', 'waiting'].includes(it.status) || !store.claim(+id, it.status, 'sending')) return { ok: false, error: 'already handled' };
  store.setItem(+id, { status: 'planned' });
  const r = await publish(+id);
  return { ok: !String(r).startsWith('❌'), message: String(r) };
}
function skipItem(id) { const it = store.item(+id); if (it && ['planned', 'waiting'].includes(it.status)) store.setItem(+id, { status: 'skipped' }); return { ok: true }; }

module.exports = { init, open, approveItem, skipItem };
