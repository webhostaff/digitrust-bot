'use strict';
/**
 * Public website of the shop, served by the bot itself (no hosting needed).
 *
 *   GET /          home page (browsers only — API clients still get the JSON status)
 *   GET /privacy   privacy policy (covers the YouTube API Services requirements)
 *   GET /terms     terms of service
 *
 * These are the three links the Google OAuth "Branding" page asks for
 * (Application home page · privacy policy · terms of service).
 *
 * mount(app, { bot, config, logger }) — call BEFORE the router that owns "/".
 */
const UPDATED = '2026-11-23';

let BOT_USERNAME = '';
let cache = { at: 0, items: [] };

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (v) => { const n = Number(v) || 0; return '$' + (n >= 100 ? n.toFixed(0) : n.toFixed(2).replace(/\.00$/, '')); };

function products() {
  if (Date.now() - cache.at < 5 * 60000) return cache.items;
  let items = [];
  try { items = require('./ytShorts/store').candidates(); } catch (_) { items = []; }
  items = items.slice().sort((a, b) => b.sales - a.sales).slice(0, 24);
  cache = { at: Date.now(), items };
  return items;
}

function botUrl(start) {
  const u = BOT_USERNAME || process.env.STORE_BOT_USERNAME || '';
  return u ? `https://t.me/${u}${start ? `?start=${start}` : ''}` : '';
}

/** Google Search Console ownership: GOOGLE_SITE_VERIFICATION = the content="…" value
 * of the HTML tag Search Console gives (or the whole <meta …> tag, both work). */
function verifyToken() {
  const raw = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  const m = raw.match(/content\s*=\s*["']([^"']+)["']/i);
  return (m ? m[1] : raw).replace(/[^A-Za-z0-9_\-]/g, '');
}
function verifyMeta() {
  const t = verifyToken();
  return t ? `\n<meta name="google-site-verification" content="${t}">` : '';
}

function layout(cfg, title, body) {
  const name = esc(cfg.storeName || 'DIGITRUST Store');
  const bot = botUrl('site');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${name}</title>
<meta name="description" content="${name} — digital products delivered instantly through our Telegram bot.">${verifyMeta()}
<style>
:root{--bg:#f7f7fb;--card:#ffffff;--ink:#14141f;--muted:#5d5d70;--line:#e6e6ef;--accent:#6d28d9;--accent-ink:#ffffff;--gold:#ffd60a;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0d0d14;--card:#171722;--ink:#f1f1f7;--muted:#a3a3b8;--line:#2a2a3a;--accent:#8b5cf6;--accent-ink:#ffffff;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}header,footer,main{max-width:980px;margin:0 auto;padding:0 20px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:20px;padding-bottom:20px}
.brand{font-weight:800;font-size:20px;text-decoration:none;color:var(--ink);letter-spacing:.2px}
nav a{margin-left:16px;text-decoration:none;color:var(--muted);font-size:15px}nav a:hover{color:var(--ink)}
.hero{padding:48px 0 24px}.hero h1{font-size:clamp(30px,6vw,48px);line-height:1.1;margin:0 0 14px}
.hero p{color:var(--muted);font-size:18px;max-width:640px;margin:0 0 26px}
.btn{display:inline-block;background:var(--accent);color:var(--accent-ink);padding:14px 24px;border-radius:12px;font-weight:700;text-decoration:none}
.btn:hover{filter:brightness(1.08)}
h2{font-size:24px;margin:44px 0 16px}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px}
.card b{display:block;margin-bottom:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.price{display:inline-block;margin-top:8px;background:var(--gold);color:#111;font-weight:800;padding:2px 10px;border-radius:8px}
.doc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:28px;margin:10px 0 30px}
.doc h1{margin-top:0;font-size:30px}.doc h2{font-size:20px;margin:28px 0 8px}.doc li{margin:4px 0}
.muted{color:var(--muted)}footer{padding-top:24px;padding-bottom:40px;color:var(--muted);font-size:14px;border-top:1px solid var(--line);margin-top:40px}
footer a{color:var(--muted);margin-right:14px}
</style></head><body>
<header><a class="brand" href="/">${name}</a>
<nav><a href="/#products">Products</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>${bot ? `<a href="${esc(bot)}">Open the bot</a>` : ''}</nav></header>
<main>${body}</main>
<footer><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a>${cfg.supportUsername ? `<a href="https://t.me/${esc(cfg.supportUsername)}">Contact</a>` : ''}
<p>© ${new Date().getUTCFullYear()} ${name}. Product names and trademarks belong to their respective owners; ${name} is an independent reseller and is not affiliated with them.</p></footer>
</body></html>`;
}

function homePage(cfg) {
  const bot = botUrl('site');
  const items = products();
  const list = items.length
    ? `<div class="grid">${items.map((p) => `<div class="card"><b>${esc(p.title)}</b><span class="price">${money(p.price)}</span></div>`).join('')}</div>`
    : '<p class="muted">The catalogue is shown inside the bot.</p>';
  return layout(cfg, 'Digital products, delivered instantly', `
<section class="hero">
  <h1>Digital products,<br>delivered in seconds.</h1>
  <p>${esc(cfg.storeName || 'Our shop')} sells subscriptions, accounts and digital services through a Telegram bot. Choose a product, pay, and receive it automatically in the chat — 24/7.</p>
  ${bot ? `<a class="btn" href="${esc(bot)}">Open the Telegram bot</a>` : ''}
</section>
<h2>How it works</h2>
<div class="steps">
  <div class="card"><b>1 · Open the bot</b><span class="muted">Start our Telegram bot — no account to create.</span></div>
  <div class="card"><b>2 · Choose and pay</b><span class="muted">Pick a product and pay with your wallet balance or USDT.</span></div>
  <div class="card"><b>3 · Receive it</b><span class="muted">Delivery arrives automatically in the chat. Support is one message away.</span></div>
</div>
<h2 id="products">Products</h2>
${list}
<p class="muted">Prices and stock change; the bot always shows the current ones.</p>`);
}

function privacyPage(cfg) {
  const name = esc(cfg.storeName || 'DIGITRUST Store');
  const contact = cfg.supportUsername ? `<a href="https://t.me/${esc(cfg.supportUsername)}">@${esc(cfg.supportUsername)}</a> on Telegram` : 'our support in the Telegram bot';
  return layout(cfg, 'Privacy Policy', `<article class="doc">
<h1>Privacy Policy</h1>
<p class="muted">Last updated: ${UPDATED}</p>
<p>This policy explains what ${name} ("we") collects when you use our Telegram bot, this website and our YouTube channel, and how we use it.</p>

<h2>1. Information we collect</h2>
<ul>
<li><b>Telegram account data</b>: your Telegram user ID, username, display name and language, received when you start the bot.</li>
<li><b>Orders and payments</b>: the products you order, amounts, wallet balance, payment method, and payment references such as blockchain transaction IDs.</li>
<li><b>Information you give us</b>: for example an e-mail address needed to activate a product, and the messages you send to support.</li>
<li><b>Visit source</b>: when you open the bot from one of our links (for example from YouTube), we record that you came from that link, to measure which channels work.</li>
</ul>
<p>This website uses no cookies, no analytics and no advertising trackers.</p>

<h2>2. How we use it</h2>
<ul>
<li>To process and deliver your orders and verify payments.</li>
<li>To provide customer support and handle refunds or replacements.</li>
<li>To prevent fraud and abuse and to keep records required by law.</li>
<li>To understand, in aggregate, how customers find us.</li>
</ul>

<h2>3. Sharing</h2>
<p>We do not sell your personal data. We share it only when needed to deliver what you bought (for example, the e-mail address you provide is used to invite you to the service you purchased), when a payment must be verified on a public blockchain or with a payment provider, or when the law requires it.</p>

<h2>4. YouTube API Services</h2>
<p>Our YouTube channel publishes videos using <b>YouTube API Services</b>. This integration only uploads videos, thumbnails and comments to <b>our own</b> channel. It does not access, collect or store any information about viewers or about any other YouTube account.</p>
<ul>
<li>By watching or interacting with our videos you are also subject to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>.</li>
<li>Google's handling of data is described in the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</li>
<li>Access granted to our application can be revoked at any time on the <a href="https://security.google.com/settings/security/permissions">Google security settings page</a>.</li>
</ul>

<h2>5. Retention and security</h2>
<p>Order and payment records are kept as long as needed for accounting, warranty and legal obligations. Other data is kept while your account is in use. Access is limited to the shop's administrators.</p>

<h2>6. Your choices</h2>
<p>You can ask us to show, correct or delete your personal data by contacting ${contact}. Some records (for example completed payments) may have to be kept where the law requires it.</p>

<h2>7. Children</h2>
<p>Our services are not intended for children under 13, and we do not knowingly collect their data.</p>

<h2>8. Changes and contact</h2>
<p>We may update this policy; the date above shows the latest version. Questions: ${contact}.</p>
</article>`);
}

function termsPage(cfg) {
  const name = esc(cfg.storeName || 'DIGITRUST Store');
  const contact = cfg.supportUsername ? `<a href="https://t.me/${esc(cfg.supportUsername)}">@${esc(cfg.supportUsername)}</a> on Telegram` : 'our support in the Telegram bot';
  return layout(cfg, 'Terms of Service', `<article class="doc">
<h1>Terms of Service</h1>
<p class="muted">Last updated: ${UPDATED}</p>
<p>By using the ${name} Telegram bot, this website or our YouTube channel you agree to these terms.</p>

<h2>1. The service</h2>
<p>We sell digital products (such as subscriptions, accounts, licences and activation links) through our Telegram bot. Each product page in the bot describes what you receive, its duration and its warranty.</p>

<h2>2. Orders and payment</h2>
<ul>
<li>Prices are shown in the bot at the time of purchase, in US dollars.</li>
<li>Payments are made with the bot wallet or the payment methods offered in the bot. A crypto payment must be sent to the exact address and amount shown.</li>
<li>Delivery is usually automatic in the chat; some products are activated manually within the time shown in the bot.</li>
</ul>

<h2>3. Warranty, replacements and refunds</h2>
<p>Each product has the warranty stated on its page in the bot. Within that warranty we replace or refund faulty products. Products that were delivered correctly and used, or problems caused by a change you made, are not refundable.</p>

<h2>4. Acceptable use</h2>
<p>You agree to use the products according to the rules of the service they belong to, not to resell our products without permission, and not to abuse the bot, its referral programme or its payment system. We may refuse or cancel orders in case of fraud or abuse.</p>

<h2>5. Trademarks</h2>
<p>Product and brand names belong to their respective owners. ${name} is an independent reseller and is not affiliated with, endorsed by or sponsored by those companies.</p>

<h2>6. YouTube</h2>
<p>Our YouTube content uses YouTube API Services. By using our YouTube channel you agree to be bound by the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. See also our <a href="/privacy">Privacy Policy</a> and the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>

<h2>7. Liability</h2>
<p>Our services are provided "as is". To the extent allowed by law, our total liability for any order is limited to the amount you paid for that order.</p>

<h2>8. Changes and contact</h2>
<p>We may update these terms; the date above shows the latest version. Questions: ${contact}.</p>
</article>`);
}

function sendHtml(res, html) {
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=300');
  res.send(html);
}

function mount(app, { bot, config = {}, logger = console } = {}) {
  if (bot && bot.getMe) bot.getMe().then((me) => { BOT_USERNAME = (me && me.username) || ''; }).catch(() => {});
  const cfg = { storeName: config.storeName, supportUsername: config.supportUsername };

  // "/" stays JSON for monitors and scripts; a browser gets the home page
  app.get('/', (req, res, next) => {
    if (req.accepts(['json', 'html']) !== 'html') return next();   // */* (curl, monitors) → JSON
    try { sendHtml(res, homePage(cfg)); } catch (e) { logger.warn && logger.warn(`[site] home: ${e.message}`); next(); }
  });
  app.get(['/privacy', '/privacy-policy'], (_req, res) => sendHtml(res, privacyPage(cfg)));
  app.get(['/terms', '/terms-of-service'], (_req, res) => sendHtml(res, termsPage(cfg)));
  // Search Console "HTML file" method: GOOGLE_SITE_VERIFICATION_FILE=google1234abcd.html
  app.get(/^\/google[0-9a-f]+\.html$/i, (req, res, next) => {
    const want = String(process.env.GOOGLE_SITE_VERIFICATION_FILE || '').trim().replace(/^\/+/, '');
    const name = req.path.slice(1);
    if (!want || want.toLowerCase() !== name.toLowerCase()) return next();
    res.type('text/html').send(`google-site-verification: ${name}`);
  });
  app.get('/robots.txt', (_req, res) => res.type('text/plain').send('User-agent: *\nAllow: /\n'));
}

module.exports = { mount, _test: { homePage, privacyPage, termsPage, setBotUsername: (u) => { BOT_USERNAME = u; } } };
