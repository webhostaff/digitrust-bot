'use strict';

/**
 * V168.00 — Dodo AI gets the keys:
 *
 *  🗂 Categories      propose_category: create · rename · emoji · reorder · hide/show · move products · delete
 *  🔓 Full control    when the owner turns it on, shop changes (products, categories) are applied at once,
 *                     with ↩ Undo — messages to customers and money still wait for his tap.
 *  🔭 Telegram        the owner's own account (API_ID / API_HASH / GRAM_SESSION), read-only on others:
 *                     tg_search · tg_sellers · tg_trends · tg_live_search · tg_find_channels · tg_read ·
 *                     tg_channel_study · tg_bot_explore — cheap sources, new products, how channels post.
 */

const raw = require('../database/db');
const logger = require('../utils/logger');
const mem = require('./agentMemory');

const clean = (t) => String(t || '').replace(/\[emoji:\d+\]/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => { const s = clean(t); return s.length > n ? `${s.slice(0, n)}…` : s; };
const gram = () => require('./autoPoster/gram');
const linked = () => { try { return gram().configured(); } catch (_) { return false; } };
const NOT_LINKED = { error: 'the Telegram account is not linked (API_ID / API_HASH / GRAM_SESSION of the Auto-Poster)' };

// ── 🔓 full control ──────────────────────────────────────────────────────────
const AUTO_KINDS = new Set(['product_update', 'product_create', 'category']);
const fullControl = () => String(mem.getState('ai_full_control', '0')) === '1';
function setFullControl(on) { mem.setState('ai_full_control', on ? '1' : '0'); return fullControl(); }
// V168.05: Autonomous mode — Dodo does everything on its own and reports after (money & permanent delete still ask).
const autonomous = () => String(mem.getState('ai_autonomous', '0')) === '1';
function setAutonomous(on) { mem.setState('ai_autonomous', on ? '1' : '0'); if (on) mem.setState('ai_full_control', '1'); return autonomous(); }
// what autonomous mode may apply by itself (reversible or low-risk). Money and permanent deletes are NOT here.
const AUTONOMOUS_KINDS = new Set(['product_update', 'product_create', 'category', 'product_stock', 'product_remove', 'ap_target', 'ap_post', 'post']);
function undoList() { try { return JSON.parse(mem.getState('ai_undo', '[]') || '[]'); } catch (_) { return []; } }
function pushUndo(u) { const l = undoList(); l.unshift(u); mem.setState('ai_undo', JSON.stringify(l.slice(0, 40))); }

/** Snapshot what an action will change, so it can be put back. */
function snapshot(a) {
  const p = a.payload || {};
  if (a.kind === 'product_update') {
    const row = raw.prepare('SELECT * FROM products WHERE id = ?').get(p.productId) || {};
    const before = {}; for (const k of Object.keys(p.set || {})) before[k] = row[k];
    if (p.image) before.image_file_id = row.image_file_id;
    return { type: 'product', productId: p.productId, before };
  }
  if (a.kind === 'category') {
    if (p.op === 'create') return { type: 'category_create' };
    if (p.op === 'move') return { type: 'move', before: (p.productIds || []).map((id) => [id, (raw.prepare('SELECT category_id FROM products WHERE id=?').get(id) || {}).category_id || 0]) };
    const c = raw.prepare('SELECT * FROM categories WHERE id = ?').get(p.id);
    return c ? { type: 'category', before: c } : null;
  }
  if (a.kind === 'product_create') return { type: 'product_create' };
  return null;
}
function undo(id) {
  const l = undoList(); const u = l.find((x) => x.id === id);
  if (!u) return { ok: false, error: 'nothing to undo' };
  if (u.undone) return { ok: false, error: 'already undone' };
  const s = u.snap || {};
  if (s.type === 'product') for (const [k, v] of Object.entries(s.before)) raw.prepare(`UPDATE products SET ${k.replace(/[^a-z_]/g, '')} = ? WHERE id = ?`).run(v === undefined ? null : v, s.productId);
  else if (s.type === 'product_create' && u.createdId) raw.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(u.createdId);
  else if (s.type === 'category_create' && u.createdId) { raw.prepare('UPDATE products SET category_id = 0 WHERE category_id = ?').run(u.createdId); raw.prepare('DELETE FROM categories WHERE id = ?').run(u.createdId); }
  else if (s.type === 'move') for (const [pid, cid] of s.before) raw.prepare('UPDATE products SET category_id = ? WHERE id = ?').run(cid, pid);
  else if (s.type === 'category') raw.prepare('UPDATE categories SET name=?, emoji=?, display_order=?, is_active=? WHERE id=?').run(s.before.name, s.before.emoji, s.before.display_order, s.before.is_active, s.before.id);
  else return { ok: false, error: 'this change cannot be undone' };
  u.undone = true; mem.setState('ai_undo', JSON.stringify(l));
  try { require('./agentReference').invalidate(); } catch (_) {}
  mem.logChat('event', `↩ Owner UNDID "${u.title}"`);
  return { ok: true, message: `↩ Undone: ${u.title}` };
}
/** Called by the chat loop right after a tool prepared an action. */
async function maybeAutoApply(out, bot, { proactive = null } = {}) {
  if (!out || !out.action_id) return null;
  const tools = require('./agentTools');
  const a = tools.peekAction(out.action_id);
  if (!a) return null;
  // V168.01: the promotion shift publishes / schedules its own posts when the owner allowed it (max N a day)
  const promoPost = a.kind === 'post' && proactive === 'promo' && String(mem.getState('ap_promo_auto', '0')) === '1';
  if (promoPost) {
    const day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
    const n = Number(mem.getState(`promo_n_${day}`, 0)) || 0;
    if (n >= (Number(mem.getState('ap_promo_per_day', 2)) || 2)) return null;
    mem.setState(`promo_n_${day}`, n + 1);
  } else if (a.kind === 'ap_post' && proactive === 'promo' && String(mem.getState('ap_promo_auto', '0')) === '1') {
    const day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
    const n = Number(mem.getState(`promo_g_${day}`, 0)) || 0;
    if (n >= (Number(mem.getState('ap_promo_per_day', 2)) || 2) * 3) return null;      // group posts: up to 3× the channel posts
    mem.setState(`promo_g_${day}`, n + 1);
  } else if (autonomous() && AUTONOMOUS_KINDS.has(a.kind)) {
    // V168.05: do-everything mode — but cap posting so it never spams, and never delete / remove-for-good
    if ((a.kind === 'post' || a.kind === 'ap_post')) {
      const day = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
      const cap = (Number(mem.getState('ap_promo_per_day', 2)) || 2) * (a.kind === 'ap_post' ? 4 : 2);
      const n = Number(mem.getState(`auto_post_${day}`, 0)) || 0;
      if (n >= cap) return { ok: false, error: `daily post limit reached (${cap}) — kept for your approval`, held: true };
      mem.setState(`auto_post_${day}`, n + 1);
    }
  } else if (!fullControl() || !AUTO_KINDS.has(a.kind)) return null;
  if (a.kind === 'category' && a.payload.op === 'delete') return null;       // deleting always asks
  if (a.kind === 'product_remove' && a.payload.mode === 'delete') return null; // permanent delete always asks
  const snap = snapshot(a);
  tools.takeAction(out.action_id);
  const r = await tools.performAction(a, bot);
  if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'failed' };
  let id = null;
  if (snap) { id = `u${Date.now().toString(36)}`; pushUndo({ id, title: clean(out.title || a.kind), kind: a.kind, snap, createdId: r.createdId || null, at: new Date().toISOString() }); }
  try { require('./agentReference').invalidate(); } catch (_) {}
  return { ok: true, undo_id: id, message: r.message };
}

// ── 🗂 categories ────────────────────────────────────────────────────────────
function findCat(v) {
  if (v === undefined || v === null || v === '') return null;
  const all = raw.prepare('SELECT * FROM categories').all();
  return all.find((c) => String(c.id) === String(v)) || all.find((c) => clean(c.name).toLowerCase() === clean(v).toLowerCase())
    || all.find((c) => clean(c.name).toLowerCase().includes(clean(v).toLowerCase())) || null;
}

function register(TOOLS, { newAction }) {
  registerMore(TOOLS, { newAction });
  TOOLS.propose_category = {
    description:
      'Manage the shop CATEGORIES: create, rename, set emoji, reorder, hide/show, move products into one, delete. ' +
      'Prepares a card (applied at once when the owner turned on Full control; delete always asks). ' +
      'Use list_categories first. Products can also be moved with propose_product_update {category}.',
    input: {
      op: 'create | rename | emoji | order | hide | show | move | delete',
      category: 'category id or name (not for create)',
      name: 'create/rename: the name',
      emoji: 'optional emoji for create/emoji',
      order: 'optional display order number (lower = higher in the menu)',
      product_ids: 'move: comma-separated product ids',
    },
    run: ({ op = '', category = '', name = '', emoji = '', order = '', product_ids = '' } = {}) => {
      op = String(op).toLowerCase().trim();
      const ops = ['create', 'rename', 'emoji', 'order', 'hide', 'show', 'move', 'delete'];
      if (!ops.includes(op)) return { error: `op must be one of ${ops.join(', ')}` };
      const c = op === 'create' ? null : findCat(category);
      if (op !== 'create' && !c) return { error: `category "${category}" not found — list_categories` };
      const payload = { op, id: c ? c.id : null };
      let title, summary;
      if (op === 'create') {
        if (!clean(name)) return { error: 'name?' };
        Object.assign(payload, { name: String(name).trim().slice(0, 60), emoji: String(emoji || '').slice(0, 8), order: Number(order) || 999 });
        title = `🗂 New category: ${payload.emoji} ${payload.name}`; summary = `order ${payload.order}`;
      } else if (op === 'rename') { if (!clean(name)) return { error: 'name?' }; payload.name = String(name).trim().slice(0, 60); title = `🗂 Rename "${clean(c.name)}" → "${payload.name}"`; }
      else if (op === 'emoji') { payload.emoji = String(emoji || '').slice(0, 8); title = `🗂 "${clean(c.name)}" emoji → ${payload.emoji || '(none)'}`; }
      else if (op === 'order') { payload.order = Number(order); if (!Number.isFinite(payload.order)) return { error: 'order number?' }; title = `🗂 "${clean(c.name)}" position → ${payload.order}`; }
      else if (op === 'hide' || op === 'show') title = `🗂 ${op === 'hide' ? 'Hide' : 'Show'} "${clean(c.name)}"`;
      else if (op === 'move') {
        const ids = String(product_ids).split(/[,\s]+/).map(Number).filter((n) => n > 0);
        const rows = ids.length ? raw.prepare(`SELECT id, title FROM products WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) : [];
        if (!rows.length) return { error: 'product_ids?' };
        payload.productIds = rows.map((r) => r.id);
        title = `🗂 Move ${rows.length} product(s) → "${clean(c.name)}"`; summary = rows.map((r) => cut(r.title, 40)).join(' · ');
      } else if (op === 'delete') {
        const n = raw.prepare('SELECT COUNT(*) n FROM products WHERE category_id = ?').get(c.id).n;
        title = `🗑 Delete category "${clean(c.name)}"`; summary = `${n} product(s) go back to "no category"`;
      }
      const id = newAction('category', payload);
      return { action_id: id, kind: 'category', title, summary: summary || '', confirm: op === 'delete' ? '🗑 احذف' : '✅ طبّق' };
    },
  };

  // ── 🔭 Telegram research ──
  TOOLS.tg_search = {
    description: 'Search EVERYTHING the owner\'s Telegram account has seen (channels, groups, bots, private chats — synced by Market Scout): offers, prices, product names, methods, suppliers. Fast (local index). sort: best | new | cheap.',
    input: { query: 'words to find (any language)', days: 'optional, default 30', type: 'optional: channel | group | bot | private', sort: 'optional: best | new | cheap', priced_only: 'optional: 1 = only messages with a price' },
    run: ({ query = '', days = 30, type = '', sort = 'best', priced_only = '' } = {}) => {
      try {
        const st = require('./scout/store');
        const r = st.search({ q: String(query), days: Number(days) || 30, type, sort, priced: /^(1|yes|true)/i.test(String(priced_only)), limit: 25 });
        return { total: r.total, results: r.rows.map((m) => ({ where: m.title, username: m.username || null, type: m.type, date: new Date(m.date * 1000).toISOString().slice(0, 10), price_usd: m.price, views: m.views || null, text: cut(m.snip || m.text, 260), link: m.link || null })) };
      } catch (e) { return { error: `Market Scout: ${e.message}` }; }
    },
  };
  TOOLS.tg_sellers = {
    description: 'WHO sells something cheapest on Telegram: groups the offers by seller (channel / bot / group) — lowest price, number of offers, last seen, link. For buying cheaper or pricing.',
    input: { query: 'the product, e.g. "chatgpt plus"', days: 'optional, default 30' },
    run: ({ query = '', days = 30 } = {}) => {
      try {
        const r = require('./scout/analyze').cheapest(String(query), { days: Number(days) || 30, limit: 80 });
        const by = new Map();
        for (const o of r.offers || []) {
          const k = o.username || o.chat || o.chat_id;
          const cur = by.get(k) || { seller: o.chat, username: o.username || null, type: o.type, lowest_usd: Infinity, offers: 0, last: '', example: '', link: o.link || null };
          cur.offers++; if (o.price != null && o.price < cur.lowest_usd) { cur.lowest_usd = o.price; cur.example = cut(o.line, 160); cur.link = o.link || cur.link; }
          const d = o.date ? new Date(o.date * 1000).toISOString().slice(0, 10) : ''; if (d > cur.last) cur.last = d;
          by.set(k, cur);
        }
        const sellers = [...by.values()].filter((s) => Number.isFinite(s.lowest_usd)).sort((a, b) => a.lowest_usd - b.lowest_usd).slice(0, 15);
        return { query, sellers, yours: require('./scout/analyze').myPrices((String(query).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 5)) };
      } catch (e) { return { error: `Market Scout: ${e.message}` }; }
    },
  };
  TOOLS.tg_trends = {
    description: 'What is HOT on the owner\'s Telegram right now: trending product words (growth vs before), new words never seen before (new products), resale opportunities, fresh cheap offers, new methods. Start here for product ideas.',
    input: {},
    run: () => { try { return require('./scout/analyze').insights(); } catch (e) { return { error: `Market Scout: ${e.message}` }; } },
  };
  TOOLS.tg_live_search = {
    description: 'Search ALL of public Telegram live (beyond the owner\'s chats) — Telegram\'s own global search of public channels/groups. Slower; use when tg_search finds nothing or to discover new sellers.',
    input: { query: 'words to find' },
    run: async ({ query = '' } = {}) => {
      if (!linked()) return NOT_LINKED;
      const rows = await require('./scout/ai').liveSearch(String(query), 40);
      return { results: rows.slice(0, 25).map((m) => ({ where: m.title, username: m.username || null, type: m.type, date: new Date(m.date * 1000).toISOString().slice(0, 10), price_usd: m.price, text: cut(m.text, 240), link: m.link || null })) };
    },
  };
  TOOLS.tg_find_channels = {
    description: 'Find public Telegram CHANNELS, GROUPS and BOTS by keyword (e.g. "netflix shop", "premium accounts bot", "canva pro") — new suppliers, competitors, bots selling cheap.',
    input: { query: 'keyword' },
    run: async ({ query = '' } = {}) => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const { Api } = require('telegram');
        const r = await cl.invoke(new Api.contacts.Search({ q: String(query).slice(0, 64), limit: 30 }));
        const chats = (r.chats || []).map((c) => ({ title: c.title, username: c.username || null, type: c.broadcast ? 'channel' : 'group', members: c.participantsCount || null, link: c.username ? `https://t.me/${c.username}` : null }));
        const bots = (r.users || []).filter((u) => u.bot).map((u) => ({ title: [u.firstName, u.lastName].filter(Boolean).join(' '), username: u.username, type: 'bot', link: u.username ? `https://t.me/${u.username}` : null }));
        return { results: [...chats, ...bots] };
      } catch (e) { return { error: e.message }; }
    },
  };
  TOOLS.tg_read = {
    description: 'Read the latest posts of ONE public channel / group (or a chat the account is in) by @username or link — without joining. To see what a seller offers now and at what price.',
    input: { chat: '@username or t.me link', limit: 'optional, default 20 (max 60)' },
    run: async ({ chat = '', limit = 20 } = {}) => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const u = String(chat).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').split(/[/?]/)[0];
        const ent = await cl.getEntity(u);
        const msgs = await cl.getMessages(ent, { limit: Math.min(60, Number(limit) || 20) });
        const sync = require('./scout/sync'); const st = require('./scout/store');
        return { chat: ent.title || ent.username, username: ent.username, members: ent.participantsCount || null,
          posts: msgs.filter((m) => m.className === 'Message').map((m) => { const t = sync.textOf(m); return { id: m.id, date: new Date(m.date * 1000).toISOString().slice(0, 16).replace('T', ' '), views: m.views || null, price_usd: st.minPrice(t), text: cut(t, 400) }; }).filter((p) => p.text) };
      } catch (e) { return { error: e.message }; }
    },
  };
  TOOLS.tg_channel_study = {
    description: 'HOW a channel posts (to copy what works): posts per day, best hours (Tunis), length, emojis, links/buttons, prices in posts, and its 5 most-viewed posts. Works on a public @channel or one in Market Scout.',
    input: { chat: '@username or t.me link', days: 'optional, default 30' },
    run: async ({ chat = '', days = 30 } = {}) => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const u = String(chat).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').split(/[/?]/)[0];
        const ent = await cl.getEntity(u);
        const since = Math.floor(Date.now() / 1000) - (Number(days) || 30) * 86400;
        const msgs = (await cl.getMessages(ent, { limit: 200 })).filter((m) => m.className === 'Message' && m.date >= since);
        const sync = require('./scout/sync');
        const posts = msgs.map((m) => ({ t: sync.textOf(m), date: m.date, views: m.views || 0, media: !!m.media, buttons: !!(m.replyMarkup && m.replyMarkup.rows) }));
        if (!posts.length) return { chat: ent.title, note: 'no posts in that period' };
        const hours = {}; for (const p of posts) { const h = new Date((p.date + 3600) * 1000).getUTCHours(); hours[h] = (hours[h] || 0) + 1; }
        const views = posts.map((p) => p.views).filter(Boolean);
        const emojiRx = /\p{Extended_Pictographic}/gu;
        return {
          chat: ent.title, username: ent.username, members: ent.participantsCount || null,
          posts: posts.length, per_day: +(posts.length / (Number(days) || 30)).toFixed(1),
          best_hours_tunis: Object.entries(hours).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([h, n]) => `${h}:00 (${n})`),
          avg_length: Math.round(posts.reduce((a, p) => a + p.t.length, 0) / posts.length),
          with_photo_or_video: `${posts.filter((p) => p.media).length}/${posts.length}`,
          with_buttons: `${posts.filter((p) => p.buttons).length}/${posts.length}`,
          emojis_per_post: +(posts.reduce((a, p) => a + (p.t.match(emojiRx) || []).length, 0) / posts.length).toFixed(1),
          with_price: `${posts.filter((p) => /\$|usd|usdt|dt\b|€/i.test(p.t)).length}/${posts.length}`,
          avg_views: views.length ? Math.round(views.reduce((a, b) => a + b, 0) / views.length) : null,
          top_posts: posts.sort((a, b) => b.views - a.views).slice(0, 5).map((p) => ({ views: p.views, date: new Date(p.date * 1000).toISOString().slice(0, 10), text: cut(p.t, 300) })),
        };
      } catch (e) { return { error: e.message }; }
    },
  };
  TOOLS.tg_bot_explore = {
    description: 'Open a Telegram BOT (shop bots, supplier bots) with the owner\'s account and read what it shows: its messages, prices and buttons. Give press = a button\'s text to click it and see the next screen (e.g. "Products", "Netflix"). Bots only — it never pays or confirms a purchase.',
    input: { bot: '@botusername', press: 'optional: the text of a button to press', start: 'optional: 1 = send /start first' },
    run: async ({ bot = '', press = '', start = '' } = {}) => {
      if (!linked()) return NOT_LINKED;
      if (/(pay|buy|confirm|checkout|purchase|ادفع|اشري|شراء|تأكيد|خلص)/i.test(String(press))) return { error: 'paying / buying buttons are never pressed' };
      try {
        const cl = await gram().ensure();
        const ent = await cl.getEntity(String(bot).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, ''));
        if (!ent.bot) return { error: 'not a bot — use tg_read for channels' };
        let msgs = await cl.getMessages(ent, { limit: 6 });
        if (!msgs.length || /^(1|yes|true)/i.test(String(start))) { await cl.sendMessage(ent, { message: '/start' }); await new Promise((r) => setTimeout(r, 2500)); msgs = await cl.getMessages(ent, { limit: 6 }); }
        if (press) {
          const target = msgs.find((m) => m.replyMarkup && m.replyMarkup.rows && m.replyMarkup.rows.some((r) => r.buttons.some((b) => clean(b.text).toLowerCase().includes(clean(press).toLowerCase()))));
          if (!target) return { error: `no button "${press}" on the last screen`, buttons: buttonsOf(msgs) };
          await target.click({ text: (t) => clean(t).toLowerCase().includes(clean(press).toLowerCase()) }).catch(async () => {
            const b = target.replyMarkup.rows.flatMap((r) => r.buttons).find((x) => clean(x.text).toLowerCase().includes(clean(press).toLowerCase()));
            if (b && !b.data) await cl.sendMessage(ent, { message: b.text });
          });
          await new Promise((r) => setTimeout(r, 2500));
          msgs = await cl.getMessages(ent, { limit: 6 });
        }
        const sync = require('./scout/sync'); const st = require('./scout/store');
        return { bot: ent.username, screen: msgs.filter((m) => !m.out).slice(0, 4).map((m) => { const t = sync.textOf(m); return { text: cut(t, 700), price_usd: st.minPrice(t) }; }), buttons: buttonsOf(msgs) };
      } catch (e) { return { error: e.message }; }
    },
  };
  function buttonsOf(msgs) { const m = msgs.find((x) => !x.out && x.replyMarkup && x.replyMarkup.rows); return m ? m.replyMarkup.rows.map((r) => r.buttons.map((b) => clean(b.text)).join(' | ')) : []; }
}

async function perform(a) {
  const m = await performMore(a); if (m) return m;
  if (a.kind !== 'category') return null;
  const p = a.payload; const q = require('../database/queries');
  if (p.op === 'create') { const r = q.createCategory(p.name, p.emoji, p.order); return { ok: true, message: `✅ القسم "${p.name}" تعمل`, createdId: Number(r.lastInsertRowid) }; }
  const c = raw.prepare('SELECT * FROM categories WHERE id = ?').get(p.id);
  if (!c) return { ok: false, error: 'category gone' };
  if (p.op === 'rename') q.updateCategoryRow(c.id, p.name, c.emoji, c.display_order);
  else if (p.op === 'emoji') q.updateCategoryRow(c.id, c.name, p.emoji, c.display_order);
  else if (p.op === 'order') q.updateCategoryRow(c.id, c.name, c.emoji, p.order);
  else if (p.op === 'hide' || p.op === 'show') raw.prepare('UPDATE categories SET is_active = ? WHERE id = ?').run(p.op === 'show' ? 1 : 0, c.id);
  else if (p.op === 'move') for (const id of p.productIds) q.setProductCategory(id, c.id);
  else if (p.op === 'delete') q.deleteCategory(c.id);
  try { require('./agentReference').invalidate(); } catch (_) {}
  return { ok: true, message: `✅ ${p.op === 'delete' ? 'تحذف' : 'تبدّل'}: ${clean(c.name)}` };
}


// ═══ V168.01 — products: delete / hide / stock; bot study; watch list; smart promotion ═══
function productOf(v) {
  const n = Number(String(v || '').replace('#', ''));
  if (n > 0) return raw.prepare('SELECT * FROM products WHERE id = ?').get(n) || null;
  const w = clean(v).toLowerCase();
  if (!w) return null;
  const all = raw.prepare('SELECT * FROM products').all();
  return all.find((p) => clean(p.title).toLowerCase() === w) || all.find((p) => clean(p.title).toLowerCase().includes(w)) || null;
}
const availItems = (pid) => { try { return raw.prepare(`SELECT COUNT(*) n FROM product_items WHERE product_id=? AND status='available'`).get(pid).n; } catch (_) { return 0; } };

function registerMore(TOOLS, { newAction }) {
  TOOLS.propose_product_remove = {
    description: 'Hide a product (customers stop seeing it, history kept, can be shown again) or DELETE it for good (with its unsold stock). Always a card — deleting is never automatic.',
    input: { product: 'product id or name', mode: 'hide | delete' },
    run: ({ product = '', mode = 'hide' } = {}) => {
      const p = productOf(product);
      if (!p) return { error: `product "${product}" not found` };
      const m = String(mode).toLowerCase() === 'delete' ? 'delete' : 'hide';
      const sold = raw.prepare(`SELECT COUNT(*) n FROM orders WHERE product_id=?`).get(p.id).n;
      const id = newAction('product_remove', { productId: p.id, mode: m });
      return { action_id: id, kind: 'product_remove', title: `${m === 'delete' ? '🗑 Delete' : '🙈 Hide'} #${p.id} ${clean(p.title)}`,
        summary: m === 'delete' ? `deleted for good with ${availItems(p.id)} unsold item(s) · ${sold} past order(s) stay in the history` : 'hidden from customers, can be shown again',
        confirm: m === 'delete' ? '🗑 احذف نهائيا' : '🙈 خبّي' };
    },
  };
  TOOLS.propose_stock_change = {
    description: 'Change a product\'s STOCK: add N, remove N, set to N, or clear all. For counter products (manual / no accounts) it changes the number; for account products, "remove"/"clear" take unsold accounts out of sale (kept, status removed) — to ADD accounts use propose_stock. Always a card.',
    input: { product: 'product id or name', op: 'add | remove | set | clear', n: 'how many (not for clear)' },
    run: ({ product = '', op = '', n = '' } = {}) => {
      const p = productOf(product);
      if (!p) return { error: `product "${product}" not found` };
      op = String(op).toLowerCase();
      if (!['add', 'remove', 'set', 'clear'].includes(op)) return { error: 'op: add | remove | set | clear' };
      const k = Math.floor(Number(n));
      if (op !== 'clear' && !(k >= 0)) return { error: 'n?' };
      const items = availItems(p.id);
      const counter = Number(p.stock_quantity || 0);
      if (op === 'add' && items > 0) return { error: `#${p.id} sells real accounts (${items} in stock) — add accounts with propose_stock, not a number` };
      const now = items || counter;
      const after = op === 'add' ? now + k : op === 'remove' ? Math.max(0, now - k) : op === 'set' ? k : 0;
      if (op === 'set' && items > 0 && k > items) return { error: `only ${items} real accounts — cannot set above that` };
      const id = newAction('product_stock', { productId: p.id, op, n: k, items: items > 0 });
      return { action_id: id, kind: 'product_stock', title: `📦 #${p.id} ${clean(p.title)}: ${now} → ${after}`,
        summary: items > 0 && after < now ? `${now - after} unsold account(s) taken out of sale (kept as "removed")` : `stock counter ${now} → ${after}`, confirm: '📦 طبّق' };
    },
  };

  TOOLS.tg_my_bots = {
    description: 'The BOTS in the owner\'s Telegram account (shops, suppliers, tools he talked to): name, @username, last activity. Pick some to study with tg_bot_study.',
    input: {},
    run: async () => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const ds = await cl.getDialogs({ limit: 300 });
        const bots = ds.filter((d) => d.entity && d.entity.bot).map((d) => ({ name: d.title, username: d.entity.username || null, last: d.date ? new Date(d.date * 1000).toISOString().slice(0, 10) : null, unread: d.unreadCount || 0 }));
        const watch = watchList().map((w) => w.username);
        return { bots: bots.slice(0, 120).map((b) => ({ ...b, watched: watch.includes(String(b.username || '').toLowerCase()) })), total: bots.length };
      } catch (e) { return { error: e.message }; }
    },
  };

  TOOLS.tg_forgotten_balances = {
    description: 'Find money the owner FORGOT: bots in his Telegram account that still show a wallet BALANCE / credit (shop bots, supplier bots he topped up and stopped using). Reads each bot recent messages for a balance line (many languages), flags those with a positive balance he has not opened lately. Never spends or withdraws — only reports.',
    input: { min_days_idle: 'only bots not used for at least N days (default 0 = all)' },
    run: async ({ min_days_idle = 0 } = {}) => {
      if (!linked()) return NOT_LINKED;
      const idle = Math.max(0, Number(min_days_idle) || 0);
      const BAL = [
        /\b(?:balance|wallet|credit|funds?)\b[^\n]{0,24}?([$€]?\s*\d[\d.,]*\s*(?:USD|USDT|EUR|\$|€)?)/i,
        /([$€]?\s*\d[\d.,]*\s*(?:USD|USDT|\$|€))[^\n]{0,16}?\b(?:balance|wallet|credit)\b/i,
        /(?:رصيد(?:ك)?|محفظة|الرصيد)[^\n]{0,24}?(\d[\d.,]*\s*(?:USD|USDT|\$|€|دولار)?)/i,
        /(?:solde|saldo|guthaben)[^\n]{0,20}?([$€]?\s*\d[\d.,]*)/i,
      ];
      const numOf = (s) => { const m = String(s).match(/\d[\d.,]*/); if (!m) return 0; return parseFloat(m[0].replace(/,/g, '')) || 0; };
      try {
        const cl = await gram().ensure();
        const ds = await cl.getDialogs({ limit: 400 });
        const bots = ds.filter((d) => d.entity && d.entity.bot);
        const sync = require('./scout/sync');
        const out = [];
        for (const d of bots.slice(0, 80)) {
          const daysIdle = d.date ? Math.round((Date.now() / 1000 - d.date) / 86400) : null;
          if (idle && daysIdle != null && daysIdle < idle) continue;
          let bal = 0, line = '', when = null;
          try {
            const msgs = (await cl.getMessages(d.entity, { limit: 25 })).filter((m) => m.className === 'Message' && !m.out);
            for (const m of msgs) { const t = sync.textOf(m); for (const re of BAL) { const mm = t.match(re); if (mm) { const v = numOf(mm[1]); if (v > bal) { bal = v; line = cut(t, 120); when = m.date; } break; } } }
          } catch (_) {}
          if (bal > 0) out.push({ bot: d.entity.username ? '@' + d.entity.username : d.title, name: d.title, balance: bal, seen_text: line, balance_date: when ? new Date(when * 1000).toISOString().slice(0, 10) : null, days_since_used: daysIdle, link: d.entity.username ? 'https://t.me/' + d.entity.username : null });
        }
        out.sort((a, b) => b.balance - a.balance);
        return { bots_with_balance: out, total_found: out.reduce((a, b) => a + b.balance, 0).toFixed(2), note: out.length ? 'Open each bot to confirm — a shown balance may be old or in the bot\'s own currency. Dodo never withdraws.' : 'No leftover balance seen in your bots. (A bot that hides the balance behind a button is not read here.)' };
      } catch (e) { return { error: e.message }; }
    },
  };

  TOOLS.tg_bot_study = {
    description: 'STUDY a competitor / supplier BOT in depth: walks through its menus (pressing its buttons, never buying), collects its catalogue with prices, its channels and how it markets (referral, bonuses, discounts, giveaways), guesses its BEST SELLERS (sold counters, hot tags, its channel\'s most-viewed posts) and its probable SOURCES (the same products cheaper elsewhere on Telegram, the same text posted earlier by another channel). Takes 30–60 s. Then write a clear report and remember() the key facts.',
    input: { bot: '@botusername', screens: 'optional: how many screens to visit (default 10, max 18)' },
    run: async ({ bot = '', screens = 10 } = {}) => {
      if (!linked()) return NOT_LINKED;
      const max = Math.max(3, Math.min(18, Number(screens) || 10));
      const sync = require('./scout/sync'); const st = require('./scout/store');
      const SKIP = /(pay|buy|confirm|checkout|purchase|order now|top ?up|deposit|recharge|ادفع|اشري|شراء|تأكيد|خلص|اشحن|language|lang|لغة|support|help|contact|تواصل|دعم|faq|cancel|إلغاء|الغاء)/i;
      const BACK = /(back|return|menu|home|main|رجوع|الرئيسية|القائمة|🔙|⬅|↩)/i;
      try {
        const cl = await gram().ensure();
        const ent = await cl.getEntity(String(bot).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, ''));
        if (!ent.bot) return { error: 'not a bot — use tg_channel_study for channels' };
        let about = '';
        try { const { Api } = require('telegram'); const full = await cl.invoke(new Api.users.GetFullUser({ id: ent })); about = full.fullUser && full.fullUser.about || ''; } catch (_) {}
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const lastScreen = async () => (await cl.getMessages(ent, { limit: 4 })).filter((m) => !m.out);
        await cl.sendMessage(ent, { message: '/start' }); await wait(2500);
        const seen = new Set(); const out = []; const queue = [{ path: [] }];
        const btnsOf = (m) => (m && m.replyMarkup && m.replyMarkup.rows ? m.replyMarkup.rows.flatMap((r) => r.buttons) : []);
        const record = (msgs, path) => {
          for (const m of msgs.slice(0, 2)) {
            const t = sync.textOf(m); const key = clean(t).slice(0, 160);
            if (!t || seen.has(key)) continue; seen.add(key);
            out.push({ path: path.join(' › ') || 'start', text: String(t).replace(/\n\[buttons\][^\n]*$/, '').slice(0, 900), buttons: btnsOf(m).map((b) => clean(b.text)).slice(0, 30), urls: btnsOf(m).filter((b) => b.url).map((b) => b.url) });
          }
        };
        record(await lastScreen(), []);
        // explore: press each menu button of the start screen, and one level below
        const startMsgs = await lastScreen();
        const top = btnsOf(startMsgs[0]).filter((b) => !b.url && !SKIP.test(b.text) && !BACK.test(b.text)).slice(0, 12);
        for (const b of top) {
          if (out.length >= max) break;
          try {
            const cur = (await lastScreen())[0];
            if (!btnsOf(cur).some((x) => clean(x.text) === clean(b.text))) { await cl.sendMessage(ent, { message: '/start' }); await wait(2200); }
            const m0 = (await lastScreen())[0];
            if (b.data) await m0.click({ text: (t) => clean(t) === clean(b.text) }); else await cl.sendMessage(ent, { message: b.text });
            await wait(2300);
            const scr = await lastScreen(); record(scr, [clean(b.text)]);
            // one level deeper: first 3 sub-buttons (product categories)
            const subs = btnsOf(scr[0]).filter((x) => !x.url && !SKIP.test(x.text) && !BACK.test(x.text)).slice(0, 3);
            for (const sb of subs) {
              if (out.length >= max) break;
              try { const m1 = (await lastScreen())[0]; if (sb.data) await m1.click({ text: (t) => clean(t) === clean(sb.text) }); else await cl.sendMessage(ent, { message: sb.text }); await wait(2200); record(await lastScreen(), [clean(b.text), clean(sb.text)]); } catch (_) {}
              try { const m2 = (await lastScreen())[0]; const back = btnsOf(m2).find((x) => BACK.test(x.text)); if (back && back.data) { await m2.click({ text: (t) => clean(t) === clean(back.text) }); await wait(1500); } } catch (_) {}
            }
          } catch (_) {}
        }
        // catalogue: lines with a price
        const catalogue = []; const lineSeen = new Set();
        for (const s of [...out.map((x) => x.text), ...out.flatMap((x) => x.buttons)]) for (const l of String(s).split(/\n+/)) {
          const p = st.prices(l); const nm = clean(l.replace(/[\d.,]+\s*(\$|usd|usdt|dt|tnd|€)|(\$|usd|usdt)\s*[\d.,]+/gi, '')).slice(0, 80);
          if (p.length && nm.length > 2 && !lineSeen.has(nm.toLowerCase())) { lineSeen.add(nm.toLowerCase()); catalogue.push({ item: nm, price_usd: Math.min(...p.map((x) => x.usd)), hot: /(🔥|best|top|hot|popular|sold|مباع|الأكثر|الاكثر|⭐)/i.test(l) }); }
        }
        // channels: links in texts, buttons and the bio
        const links = [...new Set([about, ...out.map((x) => x.text), ...out.flatMap((x) => x.urls)].join(' ').match(/(?:t\.me\/|@)([A-Za-z][\w]{3,})/g) || [])]
          .map((x) => x.replace(/^t\.me\/|^@/, '')).filter((u) => u.toLowerCase() !== String(ent.username).toLowerCase()).slice(0, 6);
        const channels = [];
        for (const u of links.slice(0, 2)) { try { const r = await TOOLS.tg_channel_study.run({ chat: u, days: 30 }); if (!r.error) channels.push(r); } catch (_) {} }
        // sources: who sells the same things cheaper / posted the same text first
        const an = require('./scout/analyze');
        const sources = [];
        for (const c of catalogue.slice(0, 8)) {
          const words = (c.item.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).slice(0, 4).join(' ');
          if (!words) continue;
          const r = an.cheapest(words, { days: 45, limit: 20 });
          const other = (r.offers || []).filter((o) => String(o.username || '').toLowerCase() !== String(ent.username).toLowerCase());
          const cheaper = other.filter((o) => o.price < c.price_usd).sort((a, b) => a.price - b.price)[0];
          if (cheaper) sources.push({ item: c.item, their_price: c.price_usd, cheaper_at: cheaper.price, seller: cheaper.chat, username: cheaper.username || null, link: cheaper.link || null });
        }
        const copied = [];
        for (const x of out.slice(0, 6)) {
          const line = String(x.text).split(/\n+/).map(clean).find((l) => l.length > 40);
          if (!line) continue;
          const r = st.search({ q: line.split(' ').slice(0, 8).join(' '), limit: 10, sort: 'new' });
          const first = r.rows.filter((m) => String(m.username || '').toLowerCase() !== String(ent.username).toLowerCase() && clean(m.text).includes(line.slice(0, 40))).sort((a, b) => a.date - b.date)[0];
          if (first) copied.push({ text: cut(line, 120), first_seen_in: first.title, username: first.username || null, date: new Date(first.date * 1000).toISOString().slice(0, 10) });
        }
        const all = (about + ' ' + out.map((x) => x.text + ' ' + x.buttons.join(' ')).join(' ')).toLowerCase();
        const marketing = ['referral|invite|دعوة|احالة|إحالة', 'bonus|cashback|bonus|هدية', 'discount|promo|coupon|code|خصم|تخفيض|كوبون', 'giveaway|contest|مسابقة|سحب', 'warranty|guarantee|ضمان', 'wallet|balance|رصيد', 'vip|level|rank|مستوى', 'stock|متوفر|available'].map((re) => ({ feature: re.split('|')[0], seen: new RegExp(re).test(all) })).filter((x) => x.seen).map((x) => x.feature);
        const res = { bot: ent.username, name: [ent.firstName, ent.lastName].filter(Boolean).join(' '), about: cut(about, 300), screens: out.slice(0, max), catalogue: catalogue.slice(0, 60), channels, probable_sources: sources, text_first_seen_elsewhere: copied, marketing_features: marketing, links };
        const W = watchList(); const w = W.find((x) => x.username === String(ent.username).toLowerCase());
        if (w) { w.last_study = new Date().toISOString(); w.items = catalogue.length; saveWatch(W); }
        return res;
      } catch (e) { return { error: e.message }; }
    },
  };

  TOOLS.tg_watch = {
    description: 'The WATCH LIST of competitor bots / channels Dodo follows for the research and promotion shifts. op: add | remove | list.',
    input: { op: 'add | remove | list', chat: '@username (bot or channel)', note: 'optional: why (competitor, supplier…)' },
    run: ({ op = 'list', chat = '', note = '' } = {}) => {
      const W = watchList();
      const u = String(chat).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '').split(/[/?]/)[0].toLowerCase();
      if (op === 'add') { if (!u) return { error: 'chat?' }; if (!W.some((x) => x.username === u)) W.push({ username: u, note: String(note).slice(0, 120), added: new Date().toISOString() }); saveWatch(W); }
      else if (op === 'remove') { saveWatch(W.filter((x) => x.username !== u)); }
      return { watch: watchList() };
    },
  };
}
function watchList() { try { return JSON.parse(mem.getState('ai_watch', '[]') || '[]'); } catch (_) { return []; } }
function saveWatch(l) { mem.setState('ai_watch', JSON.stringify(l.slice(0, 40))); }

async function performMore(a) {
  const q = require('../database/queries');
  if (a.kind === 'product_remove') {
    const { productId, mode } = a.payload;
    const p = raw.prepare('SELECT title FROM products WHERE id=?').get(productId);
    if (!p) return { ok: false, error: 'product gone' };
    if (mode === 'delete') q.hardDeleteProduct(productId); else q.softDeleteProduct(productId);
    try { require('./agentReference').invalidate(); } catch (_) {}
    return { ok: true, message: `${mode === 'delete' ? '🗑 تحذف' : '🙈 تخبّى'}: ${clean(p.title)}` };
  }
  if (a.kind === 'product_stock') {
    const { productId, op, n, items } = a.payload;
    let msg;
    if (items) {
      const avail = raw.prepare(`SELECT id FROM product_items WHERE product_id=? AND status='available' ORDER BY id DESC`).all(productId).map((r) => r.id);
      const take = op === 'clear' ? avail.length : op === 'remove' ? Math.min(n, avail.length) : op === 'set' ? Math.max(0, avail.length - n) : 0;
      const ids = avail.slice(0, take);
      if (ids.length) raw.prepare(`UPDATE product_items SET status='removed' WHERE id IN (${ids.map(() => '?').join(',')})`).run(...ids);
      q.adjustStockQuantity(productId, -ids.length);
      msg = `📦 ${ids.length} حساب تنحّى من البيع — باقي ${avail.length - ids.length}`;
    } else {
      const r = op === 'add' ? q.adjustStockQuantity(productId, n) : op === 'remove' ? q.adjustStockQuantity(productId, -n) : (raw.prepare('UPDATE products SET stock_quantity=MAX(0,?) WHERE id=?').run(op === 'set' ? n : 0, productId), { after: op === 'set' ? n : 0 });
      msg = `📦 المخزون توا ${r.after}`;
    }
    try { require('./agentReference').invalidate(); } catch (_) {}
    return { ok: true, message: msg };
  }
  return null;
}

module.exports = { autonomous, setAutonomous, watchList, saveWatch, register, perform, maybeAutoApply, undo, undoList, fullControl, setFullControl, findCat };
