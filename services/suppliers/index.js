'use strict';
/**
 * 🔌 Suppliers — the panel (/admin → 🔌 Suppliers). Callbacks `sup_`, admins only.
 *
 * Overview of every connection (status, balance, today's purchases, problems)
 * → a connection: 💰 balance · 📦 their products (➕ link one to my product)
 *   · 🔗 my linked products · 🧾 my purchases · 📜 their order history
 *   · 🧪 test (raw answers) · ⚙️ field names · ⏸/▶ · 🗑
 * → a product link: 🛒 buy now ×N · 🤖 auto restock rules · 🗑
 */
const store = require('./store');
const client = require('./client');
const engine = require('./engine');
const dropship = require('./dropship');
const pricing = require('./pricing');
const announce = require('./announce');
const hider = require('./mask');

let BOT = null; let ADMINS = new Set(); let LOG = console;
const flows = new Map();
const cache = new Map();                          // link id → { at, list } remote products

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const B = (text, callback_data) => ({ text, callback_data });
const kb = (rows) => ({ inline_keyboard: rows });
const mask = (k) => (k && k.length > 10 ? `${k.slice(0, 6)}…${k.slice(-4)}` : '••••');
const ago = (iso) => {
  if (!iso) return 'never';
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`;
};
const money = (v) => (v === null || v === undefined || v === '' ? '?' : `$${Number(v).toFixed(2)}`);

function send(chatId, text, markup) {
  return BOT.sendMessage(chatId, String(text).slice(0, 4000), { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true }).catch(() => {});
}
function edit(q, text, markup) {
  return BOT.editMessageText(String(text).slice(0, 4000), { chat_id: q.message.chat.id, message_id: q.message.message_id, parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true })
    .catch(() => send(q.message.chat.id, text, markup));
}

function statusIcon(l) {
  if (!l.enabled) return '⏸';
  if (client.inCooldown(l)) return '⏳';
  if (l.last_error && (!l.last_ok_at || Date.parse(l.last_error_at || 0) > Date.parse(l.last_ok_at))) return '🔴';
  return l.last_ok_at ? '🟢' : '⚪';
}

// ── screens ──────────────────────────────────────────────────────────────────
function home() {
  const ls = store.links();
  const lines = ['🔌 <b>Suppliers</b> — buy from other bots, straight into your stock', ''];
  if (!ls.length) lines.push('No supplier yet. Tap ➕ and paste the API key the other bot gave you.');
  for (const l of ls) {
    const t = store.todayStats(l.id);
    const maps = store.mapsOf(l.id);
    lines.push(`${statusIcon(l)} <b>${esc(l.name)}</b> · 💰 ${money(l.balance)}${l.balance_at ? ` (${ago(l.balance_at)})` : ''}`);
    lines.push(`    🔗 ${maps.length} product(s) · 🤖 ${maps.filter((m) => m.auto).length} auto · 24 h: ${t.buys} buy(s), +${t.items} items, ${money(t.spent)}${t.problems ? ` · ⚠️ ${t.problems}` : ''}`);
    if (statusIcon(l) === '🔴') lines.push(`    ❌ ${esc(l.last_error)} (${ago(l.last_error_at)})`);
  }
  lines.push('', '🟢 working · 🔴 last call failed · ⏳ waiting (rate limit) · ⏸ paused');
  return [lines.join('\n'), kb([
    ...ls.map((l) => [B(`${statusIcon(l)} ${l.name}`, `sup_l_${l.id}`)]),
    [B('➕ Add a supplier', 'sup_add'), B('🔄 Refresh', 'sup_open')],
    [B('🔙 Admin Panel', 'admin_panel')],
  ])];
}

function linkView(l, note = '') {
  const maps = store.mapsOf(l.id);
  const t = store.todayStats(l.id);
  const lines = [
    `${statusIcon(l)} <b>${esc(l.name)}</b>`, note,
    `🌐 ${esc(l.base_url)} · 🔑 <code>${esc(mask(l.api_key))}</code>`,
    `🔌 ${esc(client.kindOf(l).label)}${Number(l.stock_reserve) ? ` · 🧱 buffer ${l.stock_reserve}` : ''}`,
    `💰 Balance: <b>${money(l.balance)}</b>${l.balance_at ? ` (${ago(l.balance_at)})` : ''}`,
    `✅ Last OK: ${ago(l.last_ok_at)}${l.last_error ? ` · ❌ ${esc(l.last_error)} (${ago(l.last_error_at)})` : ''}`,
    client.inCooldown(l) ? `⏳ Paused ${client.inCooldown(l)}s more — the supplier asked to wait.` : '',
    `🧾 24 h: ${t.buys} purchase(s), +${t.items} items, ${money(t.spent)}${t.problems ? ` · ⚠️ ${t.problems} problem(s)` : ''}`,
    '',
    maps.length ? '<b>My linked products</b>' : '<i>No product linked yet: 📦 Their products → ➕ next to one.</i>',
    ...maps.map((m) => `${m.dropship ? '🚚' : m.auto ? '🤖' : '✋'} ${esc(m.product_title || `#${m.product_id}`)} ← ${esc(m.remote_name || m.remote_id)} · stock ${m.stock ?? '?'}${m.auto ? ` (refill under ${m.min_stock} → ${m.refill_to})` : ''}`),
  ].filter((x) => x !== '');
  return [lines.join('\n'), kb([
    [B('💰 Balance', `sup_bal_${l.id}`), B('📦 Their products', `sup_rel_${l.id}`)],
    ...maps.map((m) => [B(`${m.dropship ? '🚚' : m.auto ? '🤖' : '✋'} ${String(m.product_title || m.product_id).slice(0, 30)}`, `sup_m_${m.id}`)]),
    [B('🧾 My purchases', `sup_buys_${l.id}`), B('📜 Their orders', `sup_orders_${l.id}`)],
    [B('🧪 Test', `sup_test_${l.id}`), B('⚙️ Field names', `sup_fields_${l.id}`)],
    [B(`🧱 Stock buffer: ${Number(l.stock_reserve) || 0}`, `sup_res_${l.id}`)],
    [B('🙈 Hidden words', `sup_hide_${l.id}`), B(Number(l.auto_hide ?? 1) === 1 ? '🤖 Auto-hide @/t.me: ON' : '🤖 Auto-hide @/t.me: OFF', `sup_autoh_${l.id}`)],
    [B(l.enabled ? '⏸ Pause' : '▶️ Resume', `sup_tog_${l.id}`), B('🔑 New key', `sup_key_${l.id}`), B('🗑 Remove', `sup_del_${l.id}`)],
    [B('🔙 Suppliers', 'sup_open')],
  ])];
}

function mapView(m, note = '') {
  const lines = [
    `🔗 <b>${esc(m.product_title || `#${m.product_id}`)}</b> ← ${esc(m.link_name)}: ${esc(m.remote_name || m.remote_id)}`, note,
    `Their price: ${money(m.remote_price)} · my stock: <b>${m.stock ?? '?'}</b>`,
    `Bought last 24 h: ${store.boughtToday(m.id)} / ${m.max_per_day}`,
    m.dropship
      ? '🚚 <b>Dropship ON</b>: no stock needed — when a customer buys, I buy it from the supplier at that moment and deliver it. My shop shows the stock the supplier has and my wallet can pay.'
      : m.auto
        ? `🤖 <b>Auto restock ON</b>: when my stock is under <b>${m.min_stock}</b>, buy up to <b>${m.refill_to}</b> (max ${m.max_per_day} per 24 h).`
        : '✋ Auto restock OFF — buy by hand with 🛒.',
    (() => {
      const p = (() => { try { return require('../../database/db').prepare('SELECT price FROM products WHERE id=?').get(m.product_id); } catch (_) { return null; } })();
      if (!p || !m.remote_price) return '';
      const gain = p.price - m.remote_price;
      return `💵 My price ${money(p.price)} (${pricing.label(pricing.ruleOf(m))}) − their price ${money(m.remote_price)} = <b>${gain >= 0 ? '+' : ''}${money(gain).replace('$-', '-$')}</b> per item${gain <= 0 ? ' ⚠️ you would sell at a loss' : ''}`;
    })(),
  ].filter((x) => x !== '');
  return [lines.join('\n'), kb([
    [B(m.dropship ? '🚚 Dropship: ON' : '🚚 Dropship: OFF', `sup_drop_${m.id}`), B('💵 My price', `sup_price_${m.id}`)],
    ...(m.dropship ? [[B('🔄 Sync stock now', `sup_sync_${m.id}`)]] : [
      [B('🛒 Buy now', `sup_buy_${m.id}`), B(m.auto ? '🤖 Auto: ON' : '✋ Auto: OFF', `sup_auto_${m.id}`)],
      [B('⚙️ Rules (min · refill · max/day)', `sup_rules_${m.id}`)]]),
    [B('🙈 Clean my product text', `sup_mclean_${m.id}`)],
    [B('🗑 Unlink', `sup_unmap_${m.id}`), B('🔙 Back', `sup_l_${m.link_id}`)],
  ])];
}

const views = new Map();                          // link id → { q, onlyStock } (search + filter of the list)

/** New websites in their products → one message, one tap each: hide from customers, or keep (customers need it). */
function askDomains(l, list) {
  const fresh = store.link(l.id);
  const found = hider.newDomains(fresh, list);
  if (!found.length) return;
  for (const d of found) hider.remember(store.link(l.id), 'asked_domains', d.host);
  const rows = found.map((d) => {
    const b = Buffer.from(d.host).toString('base64url').slice(0, 40);
    return [B(`🙈 Hide ${d.host}`.slice(0, 40), `sup_hd_${l.id}_${b}`), B('✅ Keep', `sup_kp_${l.id}_${b}`)];
  });
  for (const a of ADMINS) send(a, `🌐 <b>${esc(l.name)}</b>: websites found in their products\n` +
    found.map((d) => `• <code>${esc(d.host)}</code> — in ${d.n} product(s)`).join('\n') +
    '\n\n🙈 Hide = the supplier\'s own site, removed from what customers see.\n✅ Keep = the customer needs it (where the product is activated).', kb(rows));
}

async function productsView(l, page) {
  let list;
  const c = cache.get(l.id);
  if (c && Date.now() - c.at < 120000) list = c.list;
  else { list = (await client.products(l)).list; cache.set(l.id, { at: Date.now(), list }); askDomains(l, list); }
  const v = views.get(l.id) || { q: '', onlyStock: false };
  const words = v.q.toLowerCase().split(/\s+/).filter(Boolean);
  // keep each product's position in the full list (buttons point to it)
  let rows = list.map((p, i) => ({ p, i }))
    .filter(({ p }) => !words.length || words.every((w) => `${p.name} ${p.description || ''} ${p.id}`.toLowerCase().includes(w)))
    .filter(({ p }) => !v.onlyStock || (p.stock === null || p.stock > 0));
  const inStock = (p) => (p.stock === null ? 1 : p.stock > 0 ? 2 : 0);
  rows.sort((x, y) => inStock(y.p) - inStock(x.p) || String(x.p.name).localeCompare(String(y.p.name)));

  const per = 8, pages = Math.max(1, Math.ceil(rows.length / per));
  page = Math.min(Math.max(0, page), pages - 1);
  const slice = rows.slice(page * per, page * per + per);
  const linked = new Map(store.mapsOf(l.id).map((m) => [String(m.remote_id), m]));
  const avail = list.filter((p) => p.stock === null || p.stock > 0).length;
  const dot = (p) => (linked.has(p.id) ? '🔗' : p.stock === null ? '⚪' : p.stock > 0 ? '🟢' : '🔴');
  const txt = [
    `📦 <b>${esc(l.name)}</b> — ${list.length} products · 🟢 ${avail} available`,
    v.q ? `🔍 “${esc(v.q)}” → <b>${rows.length}</b> found` : '',
    v.onlyStock ? '🟢 Showing only products in stock' : '',
    '',
    ...slice.map(({ p }, k) => `${page * per + k + 1}. ${dot(p)} <b>${esc(p.name || p.id)}</b>\n     💵 ${money(p.price)}  ·  📦 ${p.stock === null ? '?' : p.stock}${linked.has(p.id) ? `  ·  in my shop: ${esc(linked.get(p.id).product_title || '')}` : ''}`),
    rows.length ? '' : '<i>Nothing matches. Try another word.</i>',
    '🟢 in stock · 🔴 out of stock · 🔗 already in my shop — tap a product to open it.',
  ].filter((x) => x !== '').join('\n');
  const btns = slice.map(({ p, i }, k) => [B(`${page * per + k + 1}. ${dot(p)} ${money(p.price)} · ${String(p.name || p.id).slice(0, 38)}`, `sup_card_${l.id}_${i}`)]);
  const nav = [];
  if (page > 0) nav.push(B('◀', `sup_prod_${l.id}_${page - 1}`));
  if (pages > 1) nav.push(B(`${page + 1}/${pages}`, 'sup_noop'));
  if (page < pages - 1) nav.push(B('▶', `sup_prod_${l.id}_${page + 1}`));
  if (nav.length) btns.push(nav);
  btns.push([B('🔍 Search', `sup_find_${l.id}`), B(v.onlyStock ? '🟢 In stock only: ON' : '🟢 In stock only: OFF', `sup_only_${l.id}`)]);
  if (v.q) btns.push([B('✖ Clear search', `sup_clr_${l.id}`)]);
  btns.push([B('🔄 Reload', `sup_rel_${l.id}`), B('🔙 Back', `sup_l_${l.id}`)]);
  return [txt, kb(btns)];
}

function myProductsView(linkId, remoteId, page) {
  const per = 12, total = store.myProductCount(), pages = Math.max(1, Math.ceil(total / per));
  page = Math.min(Math.max(0, page), pages - 1);
  const ps = store.myProducts(page * per, per);
  const rows = ps.map((p) => [B(`${String(p.title).slice(0, 36)} · stock ${p.stock_quantity}`, `sup_to_${linkId}_${p.id}`)]);
  const nav = [];
  if (page > 0) nav.push(B('◀', `sup_my_${page - 1}`));
  if (pages > 1) nav.push(B(`${page + 1}/${pages}`, 'sup_noop'));
  if (page < pages - 1) nav.push(B('▶', `sup_my_${page + 1}`));
  if (nav.length) rows.push(nav);
  rows.push([B('❌ Cancel', `sup_l_${linkId}`)]);
  return [`🔗 Their product <code>${esc(remoteId)}</code> → which of <b>my</b> products receives it?`, kb(rows)];
}

function buysView(l) {
  const bs = store.buysOf(l.id, 12);
  const icon = { ok: '✅', partial: '⚠️', review: '🧐', failed: '❌' };
  const lines = [`🧾 <b>${esc(l.name)}</b> — my last purchases`, '',
    ...bs.map((b) => `${icon[b.status] || '•'} #${b.id} · ${b.created_at.slice(5, 16).replace('T', ' ')} · ${b.qty} asked → +${b.added} · ${money(b.cost)}${b.trigger === 'auto' ? ' · 🤖' : ''}${b.error ? `\n    ${esc(String(b.error).slice(0, 120))}` : ''}`)];
  if (!bs.length) lines.push('Nothing yet.');
  return [lines.join('\n'), kb([...bs.filter((b) => b.raw).slice(0, 5).map((b) => [B(`🔎 Raw answer #${b.id}`, `sup_raw_${b.id}`)]), [B('🔙 Back', `sup_l_${l.id}`)]])];
}

// ── callbacks ────────────────────────────────────────────────────────────────
async function onCallback(q) {
  const d = q.data || '';
  if (!d.startsWith('sup_')) return;
  if (!ADMINS.has(Number(q.from.id))) { BOT.answerCallbackQuery(q.id, { text: 'Not allowed' }).catch(() => {}); return; }
  BOT.answerCallbackQuery(q.id).catch(() => {});
  try { await route(d, q); }
  catch (e) { send(q.message.chat.id, `❌ ${esc(e.message)}`); }
}

async function route(d, q) {
  const chatId = q.message.chat.id;
  let x;
  if (d === 'sup_open') return edit(q, ...home());
  if (d === 'sup_noop') return null;
  if (d === 'sup_add') {
    flows.set(q.from.id, { state: 'add_key' });
    return send(chatId, '➕ <b>New supplier</b>\n1/3 · Paste the <b>API key</b> the other bot gave you.\n<i>I delete your message right after, so the key does not stay in the chat.</i>');
  }
  if ((x = d.match(/^sup_url_(canboso|excal|prem|other)$/))) {
    const f = flows.get(q.from.id);
    if (!f || f.state !== 'add_url') return null;
    if (x[1] === 'canboso') { f.url = 'https://canboso.com'; f.kind = 'telegram-buyer'; f.state = 'add_name'; return send(chatId, '3/3 · A <b>name</b> for this supplier (e.g. <code>Canboso</code>).'); }
    if (x[1] === 'prem') { f.url = 'https://premiumasset.in'; f.kind = 'reseller'; f.state = 'add_name'; return send(chatId, '3/3 · A <b>name</b> for this supplier (e.g. <code>PremiumAsset</code>).'); }
    if (x[1] === 'excal') { f.url = 'https://arrsnetworkzone.in'; f.kind = 'excalibur'; f.state = 'add_name'; return send(chatId, '3/3 · A <b>name</b> for this supplier (e.g. <code>Excalibur</code>).'); }
    f.state = 'add_url_text';
    return send(chatId, 'Send the site address, e.g. <code>https://example.com</code> — I find the API type by myself.');
  }
  if ((x = d.match(/^sup_kind_(telegram-buyer|excalibur|reseller)$/))) {
    const f = flows.get(q.from.id);
    if (!f || f.state !== 'add_kind') return null;
    f.kind = x[1]; f.state = 'add_name';
    return send(chatId, '3/3 · A <b>name</b> for this supplier.');
  }
  if ((x = d.match(/^sup_res_(\d+)$/))) {
    const l = store.link(x[1]);
    flows.set(q.from.id, { state: 'reserve', linkId: l.id });
    return send(chatId, `🧱 <b>Stock buffer</b> for ${esc(l.name)}: now <b>${Number(l.stock_reserve) || 0}</b>\n` +
      'Some suppliers keep a minimum stock that API buyers cannot take (e.g. "API purchases only above 100"). Send that number and I subtract it from their stock everywhere (shown stock, dropship). <code>0</code> = none.');
  }
  if ((x = d.match(/^sup_l_(\d+)$/))) { const l = store.link(x[1]); return l ? edit(q, ...linkView(l)) : edit(q, ...home()); }
  if ((x = d.match(/^sup_bal_(\d+)$/))) {
    const l = store.link(x[1]);
    const r = await client.balance(l).catch((e) => ({ error: e.message }));
    return edit(q, ...linkView(store.link(l.id), r.error ? `❌ ${esc(r.error)}` : (r.balance === null ? '⚠️ The answer has no balance I can read — see 🧪 Test.' : `💰 Balance: <b>${money(r.balance)}</b>`)));
  }
  if ((x = d.match(/^sup_prod_(\d+)_(\d+)$/))) { const l = store.link(x[1]); return edit(q, ...(await productsView(l, Number(x[2])))); }
  if ((x = d.match(/^sup_rel_(\d+)$/))) { const l = store.link(x[1]); cache.delete(l.id); return edit(q, ...(await productsView(l, 0))); }
  if ((x = d.match(/^sup_only_(\d+)$/))) { const id = Number(x[1]); const v = views.get(id) || { q: '', onlyStock: false }; views.set(id, { ...v, onlyStock: !v.onlyStock }); return edit(q, ...(await productsView(store.link(id), 0))); }
  if ((x = d.match(/^sup_clr_(\d+)$/))) { const id = Number(x[1]); const v = views.get(id) || {}; views.set(id, { ...v, q: '' }); return edit(q, ...(await productsView(store.link(id), 0))); }
  if ((x = d.match(/^sup_find_(\d+)$/))) {
    flows.set(q.from.id, { state: 'find', linkId: Number(x[1]) });
    return send(chatId, '🔍 Type a word or two from the product name (e.g. <code>chatgpt plus</code>, <code>gemini</code>, <code>canva</code>).');
  }
  if ((x = d.match(/^sup_card_(\d+)_(\d+)$/))) {
    const l = store.link(x[1]);
    const c = cache.get(l.id);
    const p = c && c.list[Number(x[2])];
    if (!p) return send(chatId, 'ℹ️ The list expired — open 📦 Their products again.');
    const txt = [`📦 <b>${esc(p.name || p.id)}</b>`, `${esc(l.name)} · id <code>${esc(p.id)}</code>`,
      `💵 Their price (API): <b>${money(p.price)}</b>${p.stock !== null ? ` · stock ${p.stock}` : ''}${p.promos ? ` · 🏷 ${p.promos} promotion(s)` : ''}`, p.image ? '🖼 has a picture' : '',
      '', p.description ? esc(p.description).slice(0, 2500) : '<i>(no description from the supplier)</i>'].filter((v) => v !== '').join('\n');
    return edit(q, txt, kb([
      [B('⬇️ Import into my shop (dropship)', `sup_imp_${l.id}_${x[2]}`)],
      ...(p.image ? [[B('⬇️ Import WITHOUT their picture', `sup_impn_${l.id}_${x[2]}`)]] : []),
      [B('🔗 Link to one of my products', `sup_pick_${l.id}_${x[2]}`), B('🔎 Raw', `sup_praw_${l.id}_${x[2]}`)],
      [B('🔙 Back', `sup_prod_${l.id}_${Math.floor(Number(x[2]) / 10)}`)],
    ]));
  }
  if ((x = d.match(/^sup_praw_(\d+)_(\d+)$/))) {
    const c = cache.get(Number(x[1]));
    const p = c && c.list[Number(x[2])];
    if (!p) return send(chatId, 'ℹ️ The list expired — open 📦 Their products again.');
    const r = { ...p.raw }; if (typeof r.description === 'string') r.description = r.description.slice(0, 120) + '…';
    return send(chatId, `🔎 <b>Raw answer for this product</b>\n<pre>${esc(JSON.stringify(r, null, 1)).slice(0, 3500)}</pre>`);
  }
  if ((x = d.match(/^sup_imp(n?)_(\d+)_(\d+)$/))) {
    const noPic = x[1] === 'n'; x = [x[0], x[2], x[3]];
    const l = store.link(x[1]);
    const c = cache.get(l.id);
    const p = c && c.list[Number(x[2])];
    if (!p) return send(chatId, 'ℹ️ The list expired — open 📦 Their products again.');
    const dup = store.mapsOf(l.id).find((m) => String(m.remote_id) === String(p.id));
    if (dup) return send(chatId, `ℹ️ Already in your shop as <b>${esc(dup.product_title)}</b>.`, kb([[B('Open it', `sup_m_${dup.id}`)]]));
    flows.set(q.from.id, { state: 'imp_price', linkId: l.id, remote: p, noPic });
    return send(chatId, `⬇️ <b>${esc(p.name)}</b> — their price ${money(p.price)}\n1/2 · Your <b>selling price</b>:\n` +
      '<code>2.50</code> fixed · <code>+0.5</code> their price + $0.50 · <code>+30%</code> their price + 30 %');
  }
  if ((x = d.match(/^sup_cat_(\d+)$/))) {
    const f = flows.get(q.from.id);
    if (!f || f.state !== 'imp_cat') return null;
    flows.delete(q.from.id);
    await edit(q, '⏳ Creating the product…', kb([]));
    return importProduct(chatId, f, Number(x[1]) || null);
  }
  if ((x = d.match(/^sup_pick_(\d+)_(\d+)$/))) {
    const l = store.link(x[1]);
    const c = cache.get(l.id);
    const p = c && c.list[Number(x[2])];
    if (!p) return send(chatId, 'ℹ️ The list expired — open 📦 Their products again.');
    flows.set(q.from.id, { state: 'pick', linkId: l.id, remote: p });
    return edit(q, ...myProductsView(l.id, p.id, 0));
  }
  if ((x = d.match(/^sup_my_(\d+)$/))) {
    const f = flows.get(q.from.id);
    if (!f || f.state !== 'pick') return null;
    return edit(q, ...myProductsView(f.linkId, f.remote.id, Number(x[1])));
  }
  if ((x = d.match(/^sup_to_(\d+)_(\d+)$/))) {
    const f = flows.get(q.from.id);
    if (!f || f.state !== 'pick') return send(chatId, 'ℹ️ That choice expired — open 📦 Their products again.');
    flows.delete(q.from.id);
    const mid = store.addMap({ link_id: Number(x[1]), product_id: Number(x[2]), remote_id: f.remote.id, remote_name: f.remote.name || null, remote_price: f.remote.price ?? null });
    return edit(q, ...mapView(store.map(mid), '✅ Linked. Buy now with 🛒, or turn 🤖 Auto on.'));
  }
  if ((x = d.match(/^sup_m_(\d+)$/))) return edit(q, ...mapView(store.map(x[1])));
  if ((x = d.match(/^sup_drop_(\d+)$/))) {
    const m = store.map(x[1]);
    store.updateMap(m.id, { dropship: m.dropship ? 0 : 1, auto: 0 });
    let note = m.dropship ? '🚚 Dropship OFF — the shop stock is yours again.' : '';
    if (!m.dropship) {
      const shown = await dropship.syncOne(m.id).catch(() => null);
      note = shown === null ? '🚚 Dropship ON — could not read the supplier now; the stock syncs every 5 min.' : `🚚 Dropship ON — the shop now shows <b>${shown}</b> in stock.`;
    }
    return edit(q, ...mapView(store.map(m.id), note));
  }
  if ((x = d.match(/^sup_price_(\d+)$/))) {
    const m = store.map(x[1]);
    flows.set(q.from.id, { state: 'price', mapId: m.id });
    return send(chatId, `💵 <b>Selling price of ${esc(m.product_title)}</b> (their price: ${money(m.remote_price)})\nNow: ${esc(pricing.label(pricing.ruleOf(m)))}\n\nSend one of:\n` +
      '<code>2.50</code> — fixed price $2.50\n<code>+0.5</code> — their price + $0.50 (follows their price)\n<code>+30%</code> — their price + 30 % (follows their price)\n<code>off</code> — no rule (set the price in Edit product)');
  }
  if ((x = d.match(/^sup_sync_(\d+)$/))) {
    const shown = await dropship.syncOne(Number(x[1])).catch(() => null);
    return edit(q, ...mapView(store.map(x[1]), shown === null ? '❌ Could not read the supplier.' : `🔄 Shop stock: <b>${shown}</b>`));
  }
  if ((x = d.match(/^sup_auto_(\d+)$/))) { const m = store.map(x[1]); store.updateMap(m.id, { auto: m.auto ? 0 : 1 }); return edit(q, ...mapView(store.map(m.id))); }
  if ((x = d.match(/^sup_unmap_(\d+)$/))) { const m = store.map(x[1]); store.removeMap(m.id); return edit(q, ...linkView(store.link(m.link_id), '🗑 Unlinked.')); }
  if ((x = d.match(/^sup_buy_(\d+)$/))) {
    flows.set(q.from.id, { state: 'buy', mapId: Number(x[1]) });
    const m = store.map(x[1]);
    return send(chatId, `🛒 How many <b>${esc(m.remote_name || m.remote_id)}</b> to buy for <b>${esc(m.product_title)}</b>? (1–500)\nTheir price: ${money(m.remote_price)} each.`);
  }
  if ((x = d.match(/^sup_buyok_(\d+)_(\d+)$/))) {
    const m = store.map(x[1]);
    await edit(q, `⏳ Buying ${x[2]} × ${esc(m.remote_name || m.remote_id)}…`, kb([]));
    const r = await engine.buy(m.id, Number(x[2]), { trigger: 'manual', chatId });
    const txt = r.status === 'ok' ? `✅ Bought and added <b>${r.added}</b> to <b>${esc(m.product_title)}</b>${r.cost !== null && r.cost !== undefined ? ` · cost ${money(r.cost)}` : ''}.`
      : r.status === 'partial' ? `⚠️ Only <b>${r.added}</b> of ${x[2]} came back — added to stock.`
        : r.status === 'review' ? '🧐 The supplier answered but I could not read the items: nothing added. Check 🔎 the raw answer.'
          : `❌ Not bought: ${esc(r.error)}`;
    return edit(q, ...mapView(store.map(m.id), txt));
  }
  if ((x = d.match(/^sup_rules_(\d+)$/))) {
    flows.set(q.from.id, { state: 'rules', mapId: Number(x[1]) });
    const m = store.map(x[1]);
    return send(chatId, `⚙️ Send three numbers: <b>min · refill to · max per 24 h</b>\nNow: <code>${m.min_stock} ${m.refill_to} ${m.max_per_day}</code>\nExample <code>3 10 50</code>: when stock is under 3, buy up to 10, never more than 50 a day.`);
  }
  if ((x = d.match(/^sup_buys_(\d+)$/))) return edit(q, ...buysView(store.link(x[1])));
  if ((x = d.match(/^sup_raw_(\d+)$/))) {
    const b = store.buy(x[1]);
    return send(chatId, `🔎 <b>Raw answer of purchase #${x[1]}</b> (${esc(b ? b.status : '?')})\n<pre>${esc(String(b && b.raw ? b.raw : b && b.error || '—').slice(0, 3500))}</pre>`);
  }
  if ((x = d.match(/^sup_orders_(\d+)$/))) {
    const l = store.link(x[1]);
    const r = await client.orders(l).catch((e) => ({ error: e.message }));
    if (r.error) return send(chatId, `❌ ${esc(r.error)}`);
    const rows = r.list.slice(0, 10).map((o) => `• ${esc(JSON.stringify(o).slice(0, 220))}`);
    return send(chatId, `📜 <b>${esc(l.name)}</b> — their order history (${r.list.length})\n${rows.join('\n') || 'empty'}`);
  }
  if ((x = d.match(/^sup_test_(\d+)$/))) {
    const l = store.link(x[1]);
    const [b, p] = [await client.balance(l).catch((e) => ({ error: e.message })), await client.products(l).catch((e) => ({ error: e.message }))];
    return send(chatId, [`🧪 <b>Test ${esc(l.name)}</b>`,
      `💰 balance: ${b.error ? `❌ ${esc(b.error)}` : `${b.balance === null ? '⚠️ not found in the answer' : money(b.balance)}`}`,
      `📦 products: ${p.error ? `❌ ${esc(p.error)}` : `${p.list.length} read`}`,
      b.raw ? `\n<b>/balance answer</b>\n<pre>${esc(JSON.stringify(b.raw).slice(0, 900))}</pre>` : '',
      p.raw ? `<b>/products answer</b>\n<pre>${esc(JSON.stringify(p.raw).slice(0, 1600))}</pre>` : ''].filter(Boolean).join('\n'));
  }
  if ((x = d.match(/^sup_fields_(\d+)$/))) {
    const l = store.link(x[1]);
    flows.set(q.from.id, { state: 'fields', linkId: l.id });
    return send(chatId, `⚙️ Names of the purchase fields, as the supplier's documentation says.\nNow: <code>${esc(l.field_product)} ${esc(l.field_qty)}</code>\nSend two words (product field, quantity field), e.g. <code>product_id quantity</code>.`);
  }
  if ((x = d.match(/^sup_(hd|kp)_(\d+)_([\w-]+)$/))) {
    const l = store.link(x[2]);
    const host = Buffer.from(x[3], 'base64url').toString();
    if (!l || !/^[a-z0-9.-]+$/i.test(host)) return null;
    if (x[1] === 'hd') {
      let a = []; try { a = JSON.parse(l.hide_words || '[]'); } catch (_) {}
      if (!a.includes(host)) a.push(host);
      store.updateLink(l.id, { hide_words: JSON.stringify(a) });
    } else hider.remember(l, 'keep_words', host);
    return BOT.answerCallbackQuery(q.id, { text: x[1] === 'hd' ? `🙈 ${host} hidden` : `✅ ${host} kept` }).catch(() => {})
      .then(() => BOT.editMessageReplyMarkup({ inline_keyboard: (q.message.reply_markup?.inline_keyboard || []).filter((r) => !r.some((b) => b.callback_data && b.callback_data.endsWith(x[3]))) },
        { chat_id: chatId, message_id: q.message.message_id }).catch(() => {}));
  }
  if ((x = d.match(/^sup_autoh_(\d+)$/))) {
    const l = store.link(x[1]);
    store.updateLink(l.id, { auto_hide: Number(l.auto_hide) === 1 ? 0 : 1 });
    return edit(q, ...linkView(store.link(l.id)));
  }
  if ((x = d.match(/^sup_hide_(\d+)$/))) {
    const l = store.link(x[1]);
    flows.set(q.from.id, { state: 'hide', linkId: l.id });
    return send(chatId, `🙈 <b>Hidden from customers</b> for ${esc(l.name)}\nAlways: <code>${esc(hider.wordsFor({ ...l, hide_words: '[]' }).join(', '))}</code>\n` +
      `Yours: <code>${esc((() => { try { return JSON.parse(l.hide_words || '[]').join(', ') || '—'; } catch (_) { return '—'; } })())}</code>\n\n` +
      'Send the words to hide too, separated by commas — their bot @handle, brand, support name… (e.g. <code>@CanbosoBot, thuanai</code>). Send <code>none</code> to clear yours.\n' +
      '<i>Removed from every delivered account, and from imported names and descriptions. E-mail addresses are never changed (accounts must keep working).</i>');
  }
  if ((x = d.match(/^sup_mclean_(\d+)$/))) {
    const m = store.map(x[1]);
    const rawDb = require('../../database/db');
    const p = rawDb.prepare('SELECT title, description FROM products WHERE id=?').get(m.product_id);
    const w = hider.wordsFor(store.link(m.link_id));
    const o = hider.optsFor(store.link(m.link_id));
    const t = hider.clean(p.title || '', w, o); const dsc = hider.clean(p.description || '', w, o);
    const n = t.removed + dsc.removed;
    if (n) rawDb.prepare('UPDATE products SET title=?, description=? WHERE id=?').run(t.text || p.title, dsc.text, m.product_id);
    return edit(q, ...mapView(store.map(m.id), n ? `🙈 ${n} mention(s) of the supplier removed from my product.` : '🙈 Nothing to remove — my product does not mention the supplier.'));
  }
  if ((x = d.match(/^sup_tog_(\d+)$/))) { const l = store.link(x[1]); store.updateLink(l.id, { enabled: l.enabled ? 0 : 1 }); return edit(q, ...linkView(store.link(l.id))); }
  if ((x = d.match(/^sup_key_(\d+)$/))) { flows.set(q.from.id, { state: 'newkey', linkId: Number(x[1]) }); return send(chatId, '🔑 Paste the new API key (I delete your message right after).'); }
  if ((x = d.match(/^sup_del_(\d+)$/))) return edit(q, '🗑 Remove this supplier and its product links? Your stock and history stay.', kb([[B('Yes, remove', `sup_delok_${x[1]}`), B('Cancel', `sup_l_${x[1]}`)]]));
  if ((x = d.match(/^sup_delok_(\d+)$/))) { store.removeLink(x[1]); return edit(q, ...home()); }
  return null;
}

async function onMessage(msg) {
  if (!msg || !msg.from || !ADMINS.has(Number(msg.from.id))) return;
  const f = flows.get(msg.from.id);
  if (!f) return;
  const text = (msg.text || '').trim();
  const chatId = msg.chat.id;
  if (!text) return;
  const drop = () => BOT.deleteMessage(chatId, msg.message_id).catch(() => {});

  if (f.state === 'add_key') {
    drop();
    if (text.length < 12 || /\s/.test(text)) return send(chatId, '❌ That does not look like an API key. Paste it again.');
    f.key = text; f.state = 'add_url';
    return send(chatId, `🔑 Key saved (<code>${esc(mask(text))}</code>).\n2/3 · Which site is it?`, kb([
      [B('canboso.com', 'sup_url_canboso'), B('arrsnetworkzone.in (Excalibur)', 'sup_url_excal')],
      [B('premiumasset.in (Reseller API)', 'sup_url_prem')],
      [B('Another site (detected automatically)', 'sup_url_other')]]));
  }
  if (f.state === 'add_url_text') {
    if (!/^https?:\/\/[^\s/]+/i.test(text)) return send(chatId, '❌ Send it like <code>https://example.com</code>');
    f.url = text.replace(/\/(api|docs)\b.*$/i, '').replace(/\/+$/, '');
    send(chatId, '🔎 Checking which API this site speaks…');
    const det = await client.detectKind(f.url, f.key);
    if (det.kind) { f.kind = det.kind; f.state = 'add_name'; return send(chatId, `✅ Found: <b>${esc(client.KINDS[det.kind].label)}</b>\n3/3 · A <b>name</b> for this supplier.`); }
    f.state = 'add_kind';
    return send(chatId, `⚠️ I could not recognise it automatically (${esc((det.tries || []).join(' · '))}).\nWhich API type is it?`,
      kb(Object.entries(client.KINDS).map(([k, K]) => [B(K.label, `sup_kind_${k}`)])));
  }
  if (f.state === 'add_name') {
    flows.delete(msg.from.id);
    const id = store.addLink({ name: text.slice(0, 40), base_url: f.url, api_key: f.key, kind: f.kind || 'telegram-buyer' });
    const l = store.link(id);
    const b = await client.balance(l).catch((e) => ({ error: e.message }));
    return send(chatId, ...linkView(store.link(id), b.error ? `⚠️ Added, but the first test failed: ${esc(b.error)}` : `✅ Connected. Balance ${money(b.balance)}. Now 📦 Their products → ➕ to link one.`));
  }
  if (f.state === 'newkey') {
    drop(); flows.delete(msg.from.id);
    store.updateLink(f.linkId, { api_key: text, cooldown_until: null, last_error: null });
    return send(chatId, ...linkView(store.link(f.linkId), '🔑 Key replaced.'));
  }
  if (f.state === 'buy') {
    const n = parseInt(text, 10);
    if (!(n >= 1 && n <= 500)) return send(chatId, '❌ A number from 1 to 500.');
    flows.delete(msg.from.id);
    const m = store.map(f.mapId);
    const est = m.remote_price ? ` ≈ ${money(m.remote_price * n)}` : '';
    return send(chatId, `🛒 Buy <b>${n}</b> × ${esc(m.remote_name || m.remote_id)} from <b>${esc(m.link_name)}</b>${est} and add to <b>${esc(m.product_title)}</b>?`,
      kb([[B('✅ Yes, buy', `sup_buyok_${m.id}_${n}`), B('❌ No', `sup_m_${m.id}`)]]));
  }
  if (f.state === 'reserve') {
    const n = parseInt(text, 10);
    if (!(n >= 0 && n <= 100000)) return send(chatId, '❌ A number, e.g. <code>100</code> (or <code>0</code>).');
    flows.delete(msg.from.id);
    store.updateLink(f.linkId, { stock_reserve: n });
    for (const k of [...cache.keys()]) if (k === f.linkId) cache.delete(k);
    return send(chatId, ...linkView(store.link(f.linkId), `🧱 Stock buffer: <b>${n}</b> — their shown stock is reduced by ${n}.`));
  }
  if (f.state === 'hide') {
    flows.delete(msg.from.id);
    const words = /^none$/i.test(text) ? [] : text.split(/[,\n]+/).map((w) => w.trim().replace(/^@/, '')).filter((w) => w.length >= 3).slice(0, 30);
    store.updateLink(f.linkId, { hide_words: JSON.stringify(words) });
    return send(chatId, ...linkView(store.link(f.linkId), `🙈 Hidden words saved: ${esc(hider.wordsFor(store.link(f.linkId)).join(', '))}`));
  }
  if (f.state === 'find') {
    flows.delete(msg.from.id);
    const v = views.get(f.linkId) || { q: '', onlyStock: false };
    views.set(f.linkId, { ...v, q: text.slice(0, 60) });
    return send(chatId, ...(await productsView(store.link(f.linkId), 0)));
  }
  if (f.state === 'imp_price') {
    const rule = pricing.parse(text);
    if (!rule) return send(chatId, '❌ Send <code>2.50</code>, <code>+0.5</code> or <code>+30%</code>.');
    const price = pricing.priceFor(rule, Number(f.remote.price));
    if (price === null || !(price > 0)) return send(chatId, '❌ Their price is unknown here — send a fixed price, e.g. <code>2.50</code>.');
    if (f.remote.price > 0 && price < f.remote.price) return send(chatId, `❌ ${money(price)} is below their price (${money(f.remote.price)}). Send a higher price.`);
    f.rule = rule; f.price = price; f.state = 'imp_cat';
    let cats = [];
    try { cats = require('../../database/db').prepare('SELECT id, name, emoji FROM categories WHERE COALESCE(is_active,1)=1 ORDER BY display_order, id').all(); } catch (_) {}
    const rows = []; for (let i = 0; i < cats.length; i += 2) rows.push(cats.slice(i, i + 2).map((c) => B(`${c.emoji || '📁'} ${c.name}`.slice(0, 30), `sup_cat_${c.id}`)));
    rows.push([B('📦 No category', 'sup_cat_0')]);
    return send(chatId, `💵 Price: <b>${money(price)}</b> (${esc(pricing.label(rule))})\n2/2 · Which <b>category</b>?`, kb(rows));
  }
  if (f.state === 'price') {
    const m = store.map(f.mapId);
    if (/^off$/i.test(text)) { flows.delete(msg.from.id); store.updateMap(m.id, { price_rule: null }); return send(chatId, ...mapView(store.map(m.id), '💵 Price rule removed.')); }
    const rule = pricing.parse(text);
    if (!rule) return send(chatId, '❌ Send <code>2.50</code>, <code>+0.5</code>, <code>+30%</code> or <code>off</code>.');
    const p = pricing.priceFor(rule, Number(m.remote_price));
    if (p === null) return send(chatId, '❌ Their price is unknown, so a margin cannot be computed — open 📦 Their products once, or send a fixed price.');
    if (m.remote_price > 0 && p < m.remote_price) return send(chatId, `❌ ${money(p)} is below their price (${money(m.remote_price)}): you would lose money on every sale. Send a higher price.`);
    flows.delete(msg.from.id);
    store.updateMap(m.id, { price_rule: JSON.stringify(rule) });
    const r = pricing.apply(store.map(m.id));
    return send(chatId, ...mapView(store.map(m.id), `✅ Selling price: <b>${money(r ? r.price : p)}</b> (${esc(pricing.label(rule))})${rule.kind === 'fixed' ? '' : ' — it follows their price automatically.'}`));
  }
  if (f.state === 'rules') {
    const nums = text.split(/[\s,;]+/).map((v) => parseInt(v, 10));
    if (nums.length !== 3 || nums.some((v) => !(v >= 0)) || nums[1] <= nums[0] || nums[2] < 1) return send(chatId, '❌ Three numbers, "refill to" bigger than "min". Example <code>3 10 50</code>');
    flows.delete(msg.from.id);
    store.updateMap(f.mapId, { min_stock: nums[0], refill_to: nums[1], max_per_day: nums[2] });
    return send(chatId, ...mapView(store.map(f.mapId), '✅ Rules saved.'));
  }
  if (f.state === 'fields') {
    const w = text.split(/\s+/);
    if (w.length !== 2 || !w.every((x) => /^[A-Za-z_][\w]*$/.test(x))) return send(chatId, '❌ Two words, e.g. <code>product_id quantity</code>');
    flows.delete(msg.from.id);
    store.updateLink(f.linkId, { field_product: w[0], field_qty: w[1] });
    return send(chatId, ...linkView(store.link(f.linkId), `✅ Purchase sends <code>{"${esc(w[0])}": …, "${esc(w[1])}": …}</code>`));
  }
}

/** Create my product from the supplier's: full name, full description, picture, price rule, dropship, announce. */
async function importProduct(chatId, f, categoryId) {
  const q = require('../../database/queries');
  const rawDb = require('../../database/db');
  const l = store.link(f.linkId);
  const p = f.remote;
  let image = null;
  const words = hider.wordsFor(l);
  const t = hider.clean(String(p.name || `Product ${p.id}`), words, hider.optsFor(l));
  const dsc = hider.clean(String(p.description || p.name || ''), words, hider.optsFor(l));
  const hidden = t.removed + dsc.removed;
  if (!f.noPic && /^https?:\/\//i.test(p.image || '')) {
    try {                                       // Telegram fetches the picture once; its file id is kept like any product photo
      const m = await BOT.sendPhoto(chatId, p.image, { caption: `🖼 ${String(p.name).slice(0, 80)}` });
      image = m && m.photo && m.photo.length ? m.photo[m.photo.length - 1].file_id : null;
    } catch (_) { image = null; }
  }
  const id = Number(q.insertProduct({
    title: (t.text || `Product ${p.id}`).slice(0, 250), description: (dsc.text || t.text || '').slice(0, 3800),
    warranty: '', price: f.price, requiresEmail: 0, imageFileId: image, stockQuantity: 0,
  }));
  if (categoryId) { try { rawDb.prepare('UPDATE products SET category_id=? WHERE id=?').run(categoryId, id); } catch (_) {} }
  const mid = store.addMap({ link_id: l.id, product_id: id, remote_id: p.id, remote_name: p.name, remote_price: p.price ?? null });
  store.updateMap(mid, { dropship: 1, auto: 0, price_rule: JSON.stringify(f.rule) });
  const shown = await dropship.syncOne(mid, null, { quiet: true }).catch(() => null);
  let ann = false;
  if (shown > 0) ann = await announce.newProduct(id).catch(() => false);
  return send(chatId, ...mapView(store.map(mid),
    `✅ <b>Imported</b> as product #${id} — 🚚 dropship, ${shown ?? '?'} in stock${image ? ', with its picture' : ''}.` +
    (hidden ? `\n🙈 ${hidden} mention(s) of the supplier removed from the name/description.` : '') +
    (ann ? '\n📣 Announced in your channel and group.' : shown > 0 ? '\n<i>Not announced (new-product announcements are off in your settings).</i>' : '\n<i>Not announced yet: 0 in stock (top up your supplier wallet) — it will be announced when it comes back in stock.</i>')));
}

function open(chatId) { return send(chatId, ...home()); }

function init(bot, { adminIds = [], logger = console } = {}) {
  BOT = bot; ADMINS = new Set(adminIds.map(Number)); LOG = logger;
  store.init();
  engine.setup(bot, [...ADMINS], logger);
  announce.setup(bot, logger);
  dropship.setup({ logger, notify: (t) => { for (const a of ADMINS) BOT.sendMessage(a, t, { parse_mode: 'HTML' }).catch(() => {}); } });
  setInterval(() => { dropship.syncAll().catch((e) => LOG.warn && LOG.warn(`[dropship] sync: ${e.message}`)); }, 5 * 60000);
  bot.on('callback_query', (q) => { onCallback(q).catch(() => {}); });
  bot.on('message', (m) => { onMessage(m).catch(() => {}); });
  setInterval(() => { engine.autoTick().catch((e) => LOG.warn && LOG.warn(`[suppliers] tick: ${e.message}`)); }, 3 * 60000);
  // balances refresh every 30 min (one cheap call per supplier, far under the limits)
  setInterval(() => {
    for (const l of store.links()) if (l.enabled && !client.inCooldown(l)) client.balance(l).catch(() => {});
  }, 30 * 60000);
  LOG.info && LOG.info(`[suppliers] ready (${store.links().length} supplier(s))`);
}

module.exports = { init, open, _test: { route, onMessage, home, linkView, mapView, setBot: (b, a) => { BOT = b; ADMINS = new Set(a.map(Number)); engine.setup(b, a, console); announce.setup(b, console); dropship.setup({ notify: (t) => b.sendMessage(a[0], t, {}) }); } } };
