'use strict';

/**
 * V168.02 — Dodo AI as the shop's marketer, on Telegram, with the owner's account:
 *
 *   📍 Where to post   tg_postable_groups (groups he is in where posting is allowed + whether ads are tolerated)
 *                      tg_my_channels (channels he can post in) · ap_targets (what the Auto-Poster posts to, with results)
 *   📮 Posting         propose_ap_target (add / tune a group or channel in the Auto-Poster)
 *                      propose_ap_post (an AI-written post for chosen groups/channels at chosen times, with a tracking link)
 *   📊 What works      traffic_sources (visitors / buyers / revenue per tracking link: which group, which post)
 *   📈 Growth          tg_growth_research (growth methods people use, from what the account sees)
 *                      tg_growth_track (subscribers of followed channels & ours, day by day)
 *   🏭 Sourcing        tg_sourcing (how sellers get a product: wholesale, team/family plans, gift cards, official
 *                      resellers…). Methods built on stolen cards, cracked / stolen accounts or payment bypass are
 *                      NOT returned — only counted, so Dodo can warn about them.
 *   💡 Ideas           save_idea / ideas — a board of new, organised ideas (growth, marketing, products).
 */

const raw = require('../database/db');
const logger = require('../utils/logger');
const mem = require('./agentMemory');

const clean = (t) => String(t || '').replace(/\[emoji:\d+\]/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => { const s = clean(t); return s.length > n ? `${s.slice(0, n)}…` : s; };
const gram = () => require('./autoPoster/gram');
const linked = () => { try { return gram().configured(); } catch (_) { return false; } };
const NOT_LINKED = { error: 'the Telegram account is not linked (API_ID / API_HASH / GRAM_SESSION of the Auto-Poster)' };
const ap = () => { const s = require('./autoPoster/store'); try { s.init(); } catch (_) {} return s; };

// ── tracking links: t.me/<bot>?start=src_<tag> ──────────────────────────────
let srcReady = false;
function ensureSrc() {
  if (srcReady) return;
  raw.exec(`CREATE TABLE IF NOT EXISTS ai_sources (user_id INTEGER NOT NULL, src TEXT NOT NULL, first INTEGER DEFAULT 0, at TEXT DEFAULT (datetime('now')));
    CREATE INDEX IF NOT EXISTS ix_ai_sources ON ai_sources(src, at);`);
  srcReady = true;
}
/** Called from /start: remember where a visitor came from. */
function recordStart(userId, arg) {
  const m = /^src_([a-z0-9_]{1,40})$/i.exec(String(arg || ''));
  if (!m) return false;
  try {
    ensureSrc();
    const known = raw.prepare('SELECT 1 FROM ai_sources WHERE user_id = ? LIMIT 1').get(Number(userId));
    const old = raw.prepare(`SELECT 1 FROM orders WHERE user_id = ? LIMIT 1`).get(Number(userId));
    raw.prepare('INSERT INTO ai_sources (user_id, src, first) VALUES (?, ?, ?)').run(Number(userId), m[1].toLowerCase(), known || old ? 0 : 1);
    return true;
  } catch (e) { logger.warn(`[ai-src] ${e.message}`); return false; }
}
let botUser = '';
async function botUsername() {
  if (botUser) return botUser;
  try { const me = await globalThis.__STORE_BOT__.getMe(); botUser = me.username; } catch (_) {}
  return botUser || process.env.BOT_USERNAME || '';
}
const tag = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'post';

// ── ideas board ──────────────────────────────────────────────────────────────
function ideas() { try { return JSON.parse(mem.getState('ai_ideas', '[]') || '[]'); } catch (_) { return []; } }
function saveIdeas(l) { mem.setState('ai_ideas', JSON.stringify(l.slice(0, 60))); }
function setIdea(id, status) { const l = ideas(); const i = l.find((x) => x.id === id); if (!i) return null; i.status = status; i.decided = new Date().toISOString(); saveIdeas(l); mem.logChat('event', `💡 Owner ${status === 'adopted' ? 'ADOPTED' : 'dropped'} the idea "${i.title}"`); return i; }

// ── growth snapshots ─────────────────────────────────────────────────────────
function growthHistory() { try { return JSON.parse(mem.getState('ai_growth', '{}') || '{}'); } catch (_) { return {}; } }
async function snapshotGrowth() {
  if (!linked()) return 0;
  const day = new Date().toISOString().slice(0, 10);
  const H = growthHistory();
  const list = [...new Set([...(require('./agentControl').watchList().map((w) => w.username)), ...String(mem.getState('ai_own_channels', '') || '').split(',').filter(Boolean)])];
  let n = 0;
  try {
    const cl = await gram().ensure();
    for (const u of list.slice(0, 30)) {
      try {
        const ent = await cl.getEntity(u);
        let count = ent.participantsCount || null;
        if (count == null && ent.className === 'Channel') { const { Api } = require('telegram'); const f = await cl.invoke(new Api.channels.GetFullChannel({ channel: ent })); count = f.fullChat && f.fullChat.participantsCount; }
        if (count == null) continue;
        H[u] = H[u] || {}; H[u][day] = count; n++;
        const days = Object.keys(H[u]).sort(); if (days.length > 120) for (const d of days.slice(0, days.length - 120)) delete H[u][d];
      } catch (_) {}
    }
  } catch (e) { logger.warn(`[growth] ${e.message}`); }
  mem.setState('ai_growth', JSON.stringify(H));
  mem.setState('ai_growth_day', day);
  return n;
}

function register(TOOLS, { newAction }) {
  TOOLS.tg_postable_groups = {
    description: 'GROUPS the owner\'s account is in where it can POST: members, how active, slow mode, whether other sellers post ads there (= ads tolerated), whether it is already in the Auto-Poster. Use it to pick new places to promote.',
    input: { min_members: 'optional, default 200' },
    run: async ({ min_members = 200 } = {}) => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const ds = await cl.getDialogs({ limit: 400 });
        const inAp = new Set(ap().groups().map((g) => String(g.target).replace(/^@/, '').toLowerCase()));
        const out = [];
        for (const d of ds) {
          const e = d.entity;
          if (!e || !(e.megagroup || e.className === 'Chat') || e.broadcast) continue;
          const banned = e.defaultBannedRights || e.bannedRights;
          if (banned && banned.sendMessages) continue;
          const members = e.participantsCount || null;
          if (members != null && members < Number(min_members || 0)) continue;
          out.push({ ent: e, title: d.title, username: e.username || null, id: String(d.id), members, slowmode: e.slowmodeEnabled || false });
        }
        const sync = require('./scout/sync'); const st = require('./scout/store');
        const res = [];
        for (const g of out.slice(0, 40)) {
          let perDay = null, adsSeen = 0;
          try {
            const msgs = (await cl.getMessages(g.ent, { limit: 50 })).filter((m) => m.className === 'Message');
            if (msgs.length > 1) { const span = (msgs[0].date - msgs[msgs.length - 1].date) / 86400; perDay = span > 0 ? +(msgs.length / span).toFixed(1) : msgs.length; }
            adsSeen = msgs.filter((m) => { const t = sync.textOf(m); return st.minPrice(t) != null || /t\.me\/\w+bot|@\w+bot\b/i.test(t); }).length;
          } catch (_) {}
          const target = g.username ? `@${g.username}` : g.id;
          res.push({ title: g.title, target, members: g.members, msgs_per_day: perDay, slowmode: g.slowmode, ads_by_others: `${adsSeen}/50`, ads_tolerated: adsSeen >= 3, in_auto_poster: inAp.has(String(target).replace(/^@/, '').toLowerCase()) });
        }
        res.sort((a, b) => (b.ads_tolerated - a.ads_tolerated) || ((b.members || 0) - (a.members || 0)));
        return { groups: res, note: 'Only post where ads are tolerated; respect slow mode and group rules — a spam report can limit the account.' };
      } catch (e) { return { error: e.message }; }
    },
  };

  TOOLS.tg_my_channels = {
    description: 'CHANNELS and groups the owner OWNS or ADMINS (he can post there): subscribers, last post. Dodo can post in them through the Auto-Poster.',
    input: {},
    run: async () => {
      if (!linked()) return NOT_LINKED;
      try {
        const cl = await gram().ensure();
        const ds = await cl.getDialogs({ limit: 400 });
        const mine = ds.filter((d) => d.entity && (d.entity.creator || (d.entity.adminRights && (d.entity.adminRights.postMessages || d.entity.megagroup))) && (d.entity.broadcast || d.entity.megagroup))
          .map((d) => ({ title: d.title, target: d.entity.username ? `@${d.entity.username}` : String(d.id), type: d.entity.broadcast ? 'channel' : 'group', members: d.entity.participantsCount || null, last_post: d.date ? new Date(d.date * 1000).toISOString().slice(0, 10) : null, owner: !!d.entity.creator }));
        mem.setState('ai_own_channels', mine.filter((c) => c.target.startsWith('@')).map((c) => c.target.slice(1)).join(','));
        const inAp = new Set(ap().groups().map((g) => String(g.target).toLowerCase()));
        return { channels: mine.map((c) => ({ ...c, in_auto_poster: inAp.has(c.target.toLowerCase()) })) };
      } catch (e) { return { error: e.message }; }
    },
  };

  TOOLS.ap_targets = {
    description: 'What the AUTO-POSTER posts to now: each group/channel with mode (auto / approve), posts a day, hours, and results (posted, failed, last error) over 14 days.',
    input: {},
    run: () => {
      const s = ap();
      return { targets: s.groups().map((g) => {
        const r = raw.prepare(`SELECT SUM(status='sent') sent, SUM(status='failed') failed, MAX(sent_at) last, (SELECT error FROM ap_queue WHERE group_id=? AND status='failed' ORDER BY id DESC LIMIT 1) err
          FROM ap_queue WHERE group_id=? AND created_at >= datetime('now','-14 days')`).get(g.id, g.id) || {};
        return { id: g.id, title: g.title, target: g.target, mode: g.mode, per_day: g.per_day, hours: `${g.start_h}:00–${g.end_h}:00`, enabled: !!g.enabled, sent_14d: r.sent || 0, failed_14d: r.failed || 0, last: r.last || null, last_error: r.err || null };
      }) };
    },
  };

  TOOLS.propose_ap_target = {
    description: 'Add a group/channel to the AUTO-POSTER or change one: posts a day, hours, mode (auto = posts by itself, approve = waits for the owner), pause. A card for the owner.',
    input: { target: '@username or id (from tg_postable_groups / tg_my_channels / ap_targets)', title: 'optional name', per_day: 'optional 1–12', hours: 'optional "10-23"', mode: 'optional auto | approve', enabled: 'optional 1 | 0' },
    run: ({ target = '', title = '', per_day = '', hours = '', mode = '', enabled = '' } = {}) => {
      const t = String(target).trim(); if (!t) return { error: 'target?' };
      const set = {};
      if (per_day !== '') set.per_day = Math.max(1, Math.min(12, parseInt(per_day, 10) || 2));
      const h = /^(\d{1,2})\s*-\s*(\d{1,2})$/.exec(String(hours)); if (h) { set.start_h = Math.min(23, +h[1]); set.end_h = Math.min(24, +h[2]); }
      if (['auto', 'approve'].includes(String(mode))) set.mode = mode === 'approve' ? 'approve' : 'auto';
      if (enabled !== '') set.enabled = /^(1|yes|on|true)/i.test(String(enabled)) ? 1 : 0;
      const exists = ap().groups().find((g) => String(g.target).toLowerCase() === t.toLowerCase());
      const id = newAction('ap_target', { target: t, title: String(title || '').slice(0, 60), set });
      return { action_id: id, kind: 'ap_target', title: `${exists ? '⚙️ Auto-Poster' : '➕ Auto-Poster'}: ${title || t}`, summary: Object.entries(set).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'default: 2 posts a day, 10:00–23:00, auto', confirm: '✅ طبّق' };
    },
  };

  TOOLS.propose_ap_post = {
    description: 'An AI-WRITTEN post published from the owner\'s account into chosen Auto-Poster targets at chosen times. A tracking link (t.me/<bot>?start=src_<tag>) is added so traffic_sources later shows which group/post brought buyers. Plain text (no HTML) — Telegram groups show it as written. Respect each group\'s style and limits.',
    input: { targets: 'comma-separated Auto-Poster ids or @usernames', text: 'the post (plain text, emojis ok, ≤ 1000 chars for groups)', at: 'optional "YYYY-MM-DD HH:MM" Tunis time, default in 10 minutes; several targets are spread 7–15 min apart', tag: 'optional short tag for the tracking link (default from the target)' },
    run: async ({ targets = '', text = '', at = '', tag: tg = '' } = {}) => {
      const body = String(text || '').trim();
      if (!body) return { error: 'empty post' };
      if (body.length > 3500) return { error: 'too long' };
      const all = ap().groups();
      const want = String(targets).split(/[,\s]+/).filter(Boolean);
      const chosen = want.map((w) => all.find((g) => String(g.id) === w || String(g.target).toLowerCase() === w.toLowerCase())).filter(Boolean);
      if (!chosen.length) return { error: 'no such Auto-Poster target — ap_targets, or add it with propose_ap_target first' };
      let startMs = Date.now() + 10 * 60000;
      const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})$/.exec(String(at).trim());
      if (m) startMs = Date.parse(`${m[1]}T${m[2]}:${m[3]}:00+01:00`);
      if (!(startMs > Date.now() - 60000)) return { error: 'time in the past' };
      const bu = await botUsername();
      const plan = chosen.map((g, i) => ({ gid: g.id, title: g.title, at: startMs + i * (7 + Math.floor(Math.random() * 9)) * 60000, src: `g${g.id}_${tag(tg || g.title)}`.slice(0, 40) }));
      const id = newAction('ap_post', { text: body, plan, bot: bu });
      return { action_id: id, kind: 'ap_post', title: `📮 Post in ${chosen.length} place(s)`, summary: plan.map((p) => `${p.title} · ${new Date(p.at + 3600e3).toISOString().slice(5, 16).replace('T', ' ')}`).join('\n'),
        preview: body + (bu ? `\n\n👉 https://t.me/${bu}?start=src_…` : ''), confirm: '📮 برمج' };
    },
  };

  TOOLS.traffic_sources = {
    description: 'WHAT WORKS: visitors, new customers, buyers and revenue per tracking link (each group / post / channel Dodo promoted with a src_ link), plus YouTube Shorts visits. Use it to learn which places and which posts sell, and do more of those.',
    input: { days: 'optional, default 30' },
    run: ({ days = 30 } = {}) => {
      ensureSrc();
      const d = Math.max(1, Math.min(180, Number(days) || 30));
      const rows = raw.prepare(`SELECT s.src, COUNT(DISTINCT s.user_id) visitors, SUM(s.first) new_users,
          (SELECT COUNT(DISTINCT o.user_id) FROM orders o WHERE o.user_id IN (SELECT user_id FROM ai_sources x WHERE x.src=s.src) AND o.status IN ('paid','delivered','completed') AND o.created_at >= MIN(s.at)) buyers,
          (SELECT COALESCE(SUM(o.total_price),0) FROM orders o WHERE o.user_id IN (SELECT user_id FROM ai_sources x WHERE x.src=s.src AND x.first=1) AND o.status IN ('paid','delivered','completed')) revenue_new
        FROM ai_sources s WHERE s.at >= datetime('now', ?) GROUP BY s.src ORDER BY visitors DESC LIMIT 40`).all(`-${d} days`);
      const titles = Object.fromEntries(ap().groups().map((g) => [`g${g.id}`, g.title]));
      let yt = null; try { yt = require('./ytShorts/store').visitStats ? require('./ytShorts/store').visitStats() : null; } catch (_) {}
      return { days: d, sources: rows.map((r) => ({ ...r, place: titles[String(r.src).split('_')[0]] || null, revenue_new: +Number(r.revenue_new || 0).toFixed(2) })), youtube: yt, note: rows.length ? undefined : 'no tracked visits yet — posts made with propose_ap_post carry the tracking link' };
    },
  };

  TOOLS.tg_growth_research = {
    description: 'HOW people grow bots and channels — from everything the account sees on Telegram: cross-promotion / ad exchange, paid shoutouts, giveaways, referral rewards, folders, boosts, mini-apps, free products, etc. Returns the methods found with examples, prices of shoutouts and where they were posted. Then think: which fit our shop, in what order, with what budget.',
    input: { focus: 'optional: bot | channel | both' },
    run: ({ focus = 'both' } = {}) => {
      const st = require('./scout/store');
      const TOPICS = {
        'ad exchange / cross-promotion': 'تبادل اعلاني OR تبادل OR "cross promo" OR "cross promotion" OR "ad exchange" OR "S4S" OR "shoutout for shoutout"',
        'paid ads / shoutouts': 'اعلان ممول OR "paid ad" OR "paid promotion" OR shoutout OR "ads price" OR "advertising price" OR "سعر الاعلان"',
        'giveaways / contests': 'giveaway OR مسابقة OR سحب OR "free giveaway" OR هدية',
        'referral rewards': 'referral OR "invite friends" OR احالة OR "ادعو اصدقائك" OR "earn by inviting"',
        'folders / channel lists': 'addlist OR folder OR "chat folder" OR مجلد',
        'boosts / premium': 'boost OR بوست OR "boost channel"',
        'mini apps / games': '"mini app" OR webapp OR "tap to earn" OR لعبة',
        'free samples / trials': '"free trial" OR "free account" OR مجاني OR "free for"',
      };
      const out = [];
      for (const [name, q] of Object.entries(TOPICS)) {
        try {
          const r = st.search({ q, days: 60, limit: 6, sort: 'best', mode: 'or' });
          if (r.total) out.push({ method: name, mentions_60d: r.total, examples: r.rows.slice(0, 4).map((m) => ({ where: m.title, username: m.username || null, date: new Date(m.date * 1000).toISOString().slice(0, 10), price_usd: m.price, text: cut(m.snip || m.text, 220), link: m.link || null })) });
        } catch (_) {}
      }
      out.sort((a, b) => b.mentions_60d - a.mentions_60d);
      return { focus, methods: out, note: out.length ? undefined : 'nothing found in the synced chats — Market Scout may need more chats; try tg_live_search "ad exchange"' };
    },
  };

  TOOLS.tg_growth_track = {
    description: 'Subscribers day by day of the channels Dodo follows (watch list) and the owner\'s own channels → who grows fast (then study HOW with tg_channel_study / tg_bot_study). Snapshots are taken once a day.',
    input: { refresh: 'optional: 1 = take a snapshot now' },
    run: async ({ refresh = '' } = {}) => {
      if (/^(1|yes|true)/i.test(String(refresh))) await snapshotGrowth();
      const H = growthHistory();
      const out = Object.entries(H).map(([u, h]) => {
        const days = Object.keys(h).sort(); const first = h[days[0]], last = h[days[days.length - 1]];
        const wk = days.filter((d) => Date.parse(d) >= Date.now() - 8 * 864e5); const w0 = wk.length ? h[wk[0]] : null;
        return { channel: u, now: last, since: days[0], growth_total: last - first, growth_7d: w0 != null ? last - w0 : null, per_day: days.length > 1 ? +((last - first) / Math.max(1, (Date.parse(days[days.length - 1]) - Date.parse(days[0])) / 864e5)).toFixed(1) : null };
      }).sort((a, b) => (b.growth_7d || 0) - (a.growth_7d || 0));
      return { channels: out, note: out.length ? undefined : 'no snapshot yet — add competitors to the watch list (tg_watch) and run with refresh: 1' };
    },
  };

  const BLOCKED = /\b(cc|ccs|bins?|carding|carded|cvv|fullz|dumps?|cracked|crack(?:ing)?|checker|combo ?list|combolist|stolen|hacked|stealer|logs? (?:shop|for sale|cloud)|bypass(?:ing)? (?:payment|verification)|chargeback|refund method|spoof|fake (?:receipt|card)|vcc gen|card gen)\b|كاردينج|بطاقات مسروقة|مهكر|مسروق|كراك|بين(?:ات)? فيزا/i;
  const LEGIT = /(wholesale|bulk|reseller|resell|partner|official|team plan|family plan|business plan|seats?|invite|gift ?card|voucher|redeem|region(?:al)? price|student|edu(?:cation)? (?:discount|plan)|جملة|موزع|وكيل|رسمي|عائلي|فاميلي|تيم|بطاقات? هدايا|قسيمة)/i;
  TOOLS.tg_sourcing = {
    description: 'HOW sellers GET a product (to stock it ourselves): suppliers and wholesale offers, team / family / business plans resold as seats, gift cards and vouchers, official reseller programs, regional prices… from what the account sees. Posts about stolen cards, BINs, cracked / hacked / "logs" accounts, checkers or payment bypass are NOT returned — only counted, as a warning: never use them.',
    input: { product: 'e.g. "chatgpt plus", "netflix", "canva pro"' },
    run: ({ product = '' } = {}) => {
      const st = require('./scout/store');
      const words = (String(product).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 3);
      if (!words.length) return { error: 'product?' };
      const r = st.search({ q: words.join(' '), days: 90, limit: 200, sort: 'new' });
      let blocked = 0; const legit = []; const other = [];
      for (const m of r.rows) {
        const t = String(m.text || '');
        if (BLOCKED.test(t)) { blocked++; continue; }
        const row = { where: m.title, username: m.username || null, date: new Date(m.date * 1000).toISOString().slice(0, 10), price_usd: m.price, text: cut(t, 260), link: m.link || null };
        if (LEGIT.test(t)) legit.push(row); else if (/(method|طريقة|شرح|how to|guide|tutorial)/i.test(t)) other.push(row);
      }
      return { product, ways_to_stock: legit.slice(0, 15), other_methods: other.slice(0, 8), refused: blocked ? `${blocked} post(s) about stolen cards / cracked accounts / bypass were skipped — illegal, and accounts made that way get banned (refunds, angry customers).` : undefined,
        rule: 'Summarise the LEGAL ways (wholesale, seats of team/family/business plans, gift cards, official resellers) with prices and margins; never give steps for the skipped kind.' };
    },
  };

  TOOLS.save_idea = {
    description: 'Put a NEW IDEA on the owner\'s ideas board (growth, marketing, product, process). Organised: title, why (evidence/numbers), plan (3–6 steps), impact ($/week or users), effort (low/med/high). Ideas he adopts become work; ideas he drops teach you his taste.',
    input: { title: 'short', why: 'the evidence', plan: 'numbered steps', impact: 'expected result', effort: 'low | medium | high', area: 'growth | marketing | product | ops' },
    run: ({ title = '', why = '', plan = '', impact = '', effort = 'medium', area = 'growth' } = {}) => {
      if (!clean(title)) return { error: 'title?' };
      const l = ideas();
      if (l.some((i) => clean(i.title).toLowerCase() === clean(title).toLowerCase())) return { note: 'already on the board' };
      const id = `i${Date.now().toString(36)}`;
      l.unshift({ id, title: String(title).slice(0, 120), why: String(why).slice(0, 600), plan: String(plan).slice(0, 1200), impact: String(impact).slice(0, 200), effort, area, status: 'new', at: new Date().toISOString() });
      saveIdeas(l);
      return { ok: true, id };
    },
  };
  TOOLS.ideas = {
    description: 'The ideas board: new / adopted / dropped ideas (so you do not repeat them and you build on the adopted ones).',
    input: {},
    run: () => ({ ideas: ideas().slice(0, 30).map((i) => ({ id: i.id, title: i.title, area: i.area, status: i.status, at: String(i.at).slice(0, 10) })) }),
  };
}

async function perform(a) {
  if (a.kind === 'ap_target') {
    const s = ap();
    const { target, title, set } = a.payload;
    let gid = (s.groups().find((g) => String(g.target).toLowerCase() === String(target).toLowerCase()) || {}).id;
    if (!gid) {
      let name = title || target;
      try { if (!title && linked()) { const cl = await gram().ensure(); const e = await cl.getEntity(String(target).replace(/^@/, '')); name = e.title || name; } } catch (_) {}
      gid = s.addGroup(name, target);
    }
    if (Object.keys(set || {}).length) s.updateGroup(gid, set);
    return { ok: true, message: `✅ Auto-Poster: ${title || target}` };
  }
  if (a.kind === 'ap_post') {
    const s = ap();
    const { text, plan, bot } = a.payload;
    let n = 0;
    for (const p of plan) {
      const body = bot ? `${text}\n\n👉 https://t.me/${bot}?start=src_${p.src}` : text;
      s.addItem(p.gid, p.at, body, null, 1);
      n++;
    }
    return { ok: true, message: `📮 ${n} منشور تبرمجو في الـ Auto-Poster` };
  }
  return null;
}

module.exports = { register, perform, recordStart, snapshotGrowth, ideas, setIdea, growthHistory, ensureSrc };
