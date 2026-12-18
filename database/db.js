'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('../config');
const { TIER_NUMBERS } = require('../utils/bulkTiers');

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema creation ───────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    telegram_id   INTEGER UNIQUE NOT NULL,
    username      TEXT,
    first_name    TEXT,
    last_name     TEXT,
    balance       REAL    DEFAULT 0.0,
    is_banned     INTEGER DEFAULT 0,
    created_at    TEXT    DEFAULT (datetime('now')),
    last_seen     TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT    NOT NULL,
    description     TEXT,
    warranty        TEXT,
    price           REAL    NOT NULL,
    image_file_id   TEXT,
    requires_email  INTEGER DEFAULT 1,
    is_active       INTEGER DEFAULT 1,
    sold_count      INTEGER DEFAULT 0,
    stock_quantity  INTEGER DEFAULT 0,
    sales_count     INTEGER DEFAULT 0,
    item_type       TEXT    DEFAULT 'key',
    bulk_min_qty    INTEGER DEFAULT 0,
    bulk_discount   REAL    DEFAULT 0,
    bulk_tier1_qty  INTEGER DEFAULT 0,
    bulk_tier1_price REAL   DEFAULT 0,
    bulk_tier2_qty  INTEGER DEFAULT 0,
    bulk_tier2_price REAL   DEFAULT 0,
    bulk_tier3_qty  INTEGER DEFAULT 0,
    bulk_tier3_price REAL   DEFAULT 0,
    bulk_tier4_qty  INTEGER DEFAULT 0,
    bulk_tier4_price REAL   DEFAULT 0,
    created_at      TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS product_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id      INTEGER NOT NULL,
    item_type       TEXT    NOT NULL DEFAULT 'key',
    raw_content     TEXT    NOT NULL,
    email           TEXT,
    password        TEXT,
    recovery        TEXT,
    status          TEXT    NOT NULL DEFAULT 'available',
    sold_to_user_id INTEGER,
    sold_at         TEXT,
    order_id        INTEGER,
    created_at      TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS stock (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id  INTEGER NOT NULL,
    content     TEXT    NOT NULL,
    is_sold     INTEGER DEFAULT 0,
    order_id    INTEGER,
    added_at    TEXT    DEFAULT (datetime('now')),
    sold_at     TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id           INTEGER NOT NULL,
    product_id        INTEGER NOT NULL,
    quantity          INTEGER NOT NULL,
    email             TEXT,
    total_price       REAL    NOT NULL,
    payment_method    TEXT,
    status            TEXT    DEFAULT 'pending',
    delivered_content TEXT,
    created_at        TEXT    DEFAULT (datetime('now')),
    paid_at           TEXT,
    FOREIGN KEY (user_id)    REFERENCES users(telegram_id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS categories (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    emoji         TEXT    DEFAULT '',
    display_order INTEGER DEFAULT 999,
    is_active     INTEGER DEFAULT 1,
    created_at    TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS resellers (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    api_key       TEXT UNIQUE NOT NULL,
    balance       REAL DEFAULT 0,
    is_active     INTEGER DEFAULT 1,
    total_spent   REAL DEFAULT 0,
    orders_count  INTEGER DEFAULT 0,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reseller_orders (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    reseller_id     INTEGER NOT NULL,
    product_id      INTEGER NOT NULL,
    quantity        INTEGER NOT NULL,
    unit_price      REAL NOT NULL,
    total           REAL NOT NULL,
    delivered_items TEXT,
    status          TEXT DEFAULT 'completed',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_reseller_orders ON reseller_orders(reseller_id);

  CREATE TABLE IF NOT EXISTS billing_cycles (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    start_day     INTEGER NOT NULL,
    end_day       INTEGER NOT NULL,
    is_active     INTEGER DEFAULT 1,
    created_at    TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chatgpt_subscriptions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id        INTEGER NOT NULL,
    user_id         INTEGER NOT NULL,
    email           TEXT,
    start_date      TEXT NOT NULL,
    end_date        TEXT NOT NULL,
    days_remaining  INTEGER NOT NULL,
    base_price      REAL NOT NULL,
    extra_month     INTEGER DEFAULT 0,
    final_price     REAL NOT NULL,
    status          TEXT DEFAULT 'pending',
    notified_3d     INTEGER DEFAULT 0,
    notified_1d     INTEGER DEFAULT 0,
    notified_0d     INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    type          TEXT    NOT NULL,
    amount        REAL    NOT NULL,
    description   TEXT,
    ref_id        TEXT    UNIQUE,
    order_id      INTEGER,
    status        TEXT    DEFAULT 'completed',
    created_at    TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(telegram_id)
  );

  CREATE TABLE IF NOT EXISTS nowpayments_invoices (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_user_id INTEGER NOT NULL,
    order_id         TEXT    UNIQUE NOT NULL,
    amount           REAL    NOT NULL,
    invoice_id       TEXT,
    invoice_url      TEXT,
    payment_id       TEXT,
    payment_status   TEXT    DEFAULT 'waiting',
    tx_hash          TEXT,
    credited         INTEGER DEFAULT 0,
    purpose          TEXT    DEFAULT 'wallet_topup',
    related_order_id INTEGER,
    created_at       TEXT    DEFAULT (datetime('now')),
    updated_at       TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS pending_payments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   INTEGER,
    user_id    INTEGER NOT NULL,
    amount     REAL    NOT NULL,
    type       TEXT    DEFAULT 'order',
    ref_id     TEXT,
    status     TEXT    DEFAULT 'waiting',
    created_at TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    message     TEXT    NOT NULL,
    admin_reply TEXT,
    status      TEXT    DEFAULT 'open',
    created_at  TEXT    DEFAULT (datetime('now')),
    replied_at  TEXT,
    FOREIGN KEY (user_id) REFERENCES users(telegram_id)
  );

  CREATE TABLE IF NOT EXISTS referrals (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    referrer_id INTEGER NOT NULL,
    referred_id INTEGER NOT NULL UNIQUE,
    reward_paid INTEGER DEFAULT 0,
    created_at  TEXT    DEFAULT (datetime('now')),
    rewarded_at TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS cryptobot_invoices (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_user_id INTEGER NOT NULL,
    order_id         TEXT    UNIQUE NOT NULL,
    invoice_id       TEXT    NOT NULL,
    amount           REAL    NOT NULL,
    purpose          TEXT    NOT NULL DEFAULT 'wallet_topup',
    related_order_id INTEGER,
    invoice_url      TEXT,
    mini_app_url     TEXT,
    web_app_url      TEXT,
    paid_asset       TEXT,
    paid_amount      TEXT,
    paid_at          TEXT,
    credited         INTEGER DEFAULT 0,
    created_at       TEXT    DEFAULT (datetime('now')),
    updated_at       TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS back_in_stock_notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    created_at TEXT    DEFAULT (datetime('now')),
    UNIQUE(user_id, product_id),
    FOREIGN KEY (user_id)    REFERENCES users(telegram_id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS bep20_deposits (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    tx_hash     TEXT    NOT NULL UNIQUE,
    amount      REAL    NOT NULL,
    currency    TEXT    NOT NULL DEFAULT 'USDT',
    network     TEXT    NOT NULL DEFAULT 'BEP20',
    from_addr   TEXT,
    to_addr     TEXT,
    status      TEXT    NOT NULL DEFAULT 'completed',
    created_at  TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(telegram_id)
  );

  -- Generic used-TxID table for Binance API verified deposits (TRC20 + BEP20 + Binance Pay orderIds).
  -- An identifier can never be used twice across the entire bot.
  CREATE TABLE IF NOT EXISTS refund_requests (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER NOT NULL,
    order_id        INTEGER NOT NULL,
    reason          TEXT,
    status          TEXT DEFAULT 'pending',
    amount          REAL DEFAULT 0,
    method          TEXT,
    admin_note      TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    resolved_at     TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS used_txids (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    txid        TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    user_id     INTEGER NOT NULL,
    amount      REAL    NOT NULL,
    network     TEXT    NOT NULL,
    asset       TEXT    NOT NULL DEFAULT 'USDT',
    address     TEXT,
    created_at  TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(telegram_id)
  );

  -- CryptoBot invoices (for wallet top-ups).
  -- Tracks invoice state so the webhook + manual checks can credit only once.
  CREATE TABLE IF NOT EXISTS cryptobot_invoices (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id    INTEGER NOT NULL UNIQUE,
    user_id       INTEGER NOT NULL,
    asset         TEXT    NOT NULL,
    amount        REAL    NOT NULL,
    status        TEXT    NOT NULL DEFAULT 'active', -- active | paid | expired
    pay_url       TEXT,
    credited      INTEGER DEFAULT 0,
    paid_at       TEXT,
    created_at    TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(telegram_id)
  );
`);

// ── Live migrations for existing databases ────────────────────────────────────
const existingUserCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!existingUserCols.includes('language')) db.exec("ALTER TABLE users ADD COLUMN language TEXT DEFAULT 'en'");
if (!existingUserCols.includes('is_vip')) db.exec('ALTER TABLE users ADD COLUMN is_vip INTEGER DEFAULT 0');
if (!existingUserCols.includes('vip_unlocked_at')) db.exec('ALTER TABLE users ADD COLUMN vip_unlocked_at TEXT DEFAULT NULL');
// V143: 1 = this person earns nothing from referrals (cashback, reward, VIP unlock). Their wallet is untouched.
if (!existingUserCols.includes('referral_blocked')) db.exec('ALTER TABLE users ADD COLUMN referral_blocked INTEGER DEFAULT 0');
// V168.08: 1 = this buyer is NOT counted in sales / revenue / profit stats (the owner's own purchases).
if (!existingUserCols.includes('not_counted')) db.exec('ALTER TABLE users ADD COLUMN not_counted INTEGER DEFAULT 0');

const existingProductCols = db.prepare('PRAGMA table_info(products)').all().map((c) => c.name);
if (!existingProductCols.includes('stock_quantity')) db.exec('ALTER TABLE products ADD COLUMN stock_quantity INTEGER DEFAULT 0');
if (!existingProductCols.includes('sales_count'))   db.exec('ALTER TABLE products ADD COLUMN sales_count INTEGER DEFAULT 0');
// V142: 1 = the VIP / rank discount does NOT apply to this product (the customer pays the normal price).
if (!existingProductCols.includes('no_rank_discount')) db.exec('ALTER TABLE products ADD COLUMN no_rank_discount INTEGER DEFAULT 0');
if (!existingProductCols.includes('item_type'))     db.exec("ALTER TABLE products ADD COLUMN item_type TEXT DEFAULT 'key'");
if (!existingProductCols.includes('bulk_min_qty'))  db.exec('ALTER TABLE products ADD COLUMN bulk_min_qty INTEGER DEFAULT 0');
if (!existingProductCols.includes('bulk_discount')) db.exec('ALTER TABLE products ADD COLUMN bulk_discount REAL DEFAULT 0');
if (!existingProductCols.includes('bulk_tier1_qty'))   db.exec('ALTER TABLE products ADD COLUMN bulk_tier1_qty INTEGER DEFAULT 0');
if (!existingProductCols.includes('bulk_tier1_price')) db.exec('ALTER TABLE products ADD COLUMN bulk_tier1_price REAL DEFAULT 0');
if (!existingProductCols.includes('bulk_tier2_qty'))   db.exec('ALTER TABLE products ADD COLUMN bulk_tier2_qty INTEGER DEFAULT 0');
if (!existingProductCols.includes('bulk_tier2_price')) db.exec('ALTER TABLE products ADD COLUMN bulk_tier2_price REAL DEFAULT 0');
if (!existingProductCols.includes('bulk_tier3_qty'))   db.exec('ALTER TABLE products ADD COLUMN bulk_tier3_qty INTEGER DEFAULT 0');
if (!existingProductCols.includes('bulk_tier3_price')) db.exec('ALTER TABLE products ADD COLUMN bulk_tier3_price REAL DEFAULT 0');
// V167.14: any product can be linked to the payment-bridge bot (newbot.js).
// 1 = this product is sold by the new bot; 0 = it is not.
if (!existingProductCols.includes('newbot_linked')) db.exec('ALTER TABLE products ADD COLUMN newbot_linked INTEGER DEFAULT 0');
// V161.4: order_id on replacement_requests (older DBs created the table without it)
try {
  const replCols = db.prepare("PRAGMA table_info(replacement_requests)").all().map((c) => c.name);
  if (replCols.length && !replCols.includes('order_id')) db.exec('ALTER TABLE replacement_requests ADD COLUMN order_id INTEGER');
} catch (_) {}

// V141: bulk tiers 4..MAX_BULK_TIERS (utils/bulkTiers.js). Empty = not shown, not applied.
for (const n of TIER_NUMBERS) {
  for (const [col, type] of [[`bulk_tier${n}_qty`, 'INTEGER'], [`bulk_tier${n}_price`, 'REAL']]) {
    if (!existingProductCols.includes(col)) db.exec(`ALTER TABLE products ADD COLUMN ${col} ${type} DEFAULT 0`);
  }
}
if (!existingProductCols.includes('instruction'))   db.exec('ALTER TABLE products ADD COLUMN instruction TEXT DEFAULT NULL');
if (!existingProductCols.includes('display_order')) db.exec('ALTER TABLE products ADD COLUMN display_order INTEGER DEFAULT 999');
if (!existingProductCols.includes('category_id'))   db.exec('ALTER TABLE products ADD COLUMN category_id INTEGER DEFAULT 0');
if (!existingProductCols.includes('wholesale_price')) db.exec('ALTER TABLE products ADD COLUMN wholesale_price REAL DEFAULT 0');
if (!existingProductCols.includes('is_chatgpt_business')) db.exec('ALTER TABLE products ADD COLUMN is_chatgpt_business INTEGER DEFAULT 0');
// V167.7 — product that sends the buyer to the DigiPro activation bot (like ChatGPT Business mode).
if (!existingProductCols.includes('is_digipro')) db.exec('ALTER TABLE products ADD COLUMN is_digipro INTEGER DEFAULT 0');
if (!existingProductCols.includes('last_sold_at'))         db.exec('ALTER TABLE products ADD COLUMN last_sold_at TEXT DEFAULT NULL');
if (!existingProductCols.includes('last_stale_reminder_at')) db.exec('ALTER TABLE products ADD COLUMN last_stale_reminder_at TEXT DEFAULT NULL');

// payment_proof was referenced by chatgpt-bot.js's confirmPayment() but never
// actually existed in the orders table — every UPDATE using it was silently
// failing inside a bare try/catch, so paid ChatGPT Business orders stayed at
// status='pending' forever even though the customer/admin saw a confirmation.
const existingOrderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
if (!existingOrderCols.includes('payment_proof')) db.exec('ALTER TABLE orders ADD COLUMN payment_proof TEXT DEFAULT NULL');

// V66: Clean leading whitespace and zero-width characters from product titles.
//
// This runs on EVERY boot, and it used to strip `[emoji:ID]` markers as well —
// which is where every premium product icon went on every deploy. The markers
// ARE the icons: remove them and the product is left with a plain emoji, so the
// shop owner re-entered them by hand after each update, only to lose them again
// on the next restart. Category icons survived because they are stored in their
// own column, which this never touched.
//
// Whitespace cleaning is still worth doing; the marker strip is not, and is
// removed. Nothing else in the codebase rewrites a product title on startup.
try {
  const products = db.prepare('SELECT id, title FROM products').all();
  const updateStmt = db.prepare('UPDATE products SET title = ? WHERE id = ?');
  let cleaned = 0;
  for (const p of products) {
    if (!p.title) continue;
    const original = p.title;
    const cleaned_title = String(original)
      .replace(/^[\s\u00A0\u200B\u200C\u200D\u2060\uFEFF]+/, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    if (cleaned_title !== original) {
      updateStmt.run(cleaned_title, p.id);
      cleaned++;
    }
  }
  if (cleaned > 0) console.log(`[MIGRATION] Cleaned whitespace in ${cleaned} product title(s)`);
} catch (e) {
  console.error('[MIGRATION] Title cleanup error:', e.message);
}
if (!existingProductCols.includes('preorder_enabled')) db.exec('ALTER TABLE products ADD COLUMN preorder_enabled INTEGER DEFAULT 0');
if (!existingProductCols.includes('preorder_max'))     db.exec('ALTER TABLE products ADD COLUMN preorder_max INTEGER DEFAULT 0');
if (!existingProductCols.includes('preorder_count'))   db.exec('ALTER TABLE products ADD COLUMN preorder_count INTEGER DEFAULT 0');
// V167.18: a pre-order product can be LINKED to an "original" product. When
// that original product is restocked, the reserved pre-orders on this product
// are auto-delivered from the original's fresh stock. 0 = not linked.
if (!existingProductCols.includes('preorder_source_id')) db.exec('ALTER TABLE products ADD COLUMN preorder_source_id INTEGER DEFAULT 0');
// V167.19: a pre-order can carry its own special price (0 = use the normal price).
if (!existingProductCols.includes('preorder_price')) db.exec('ALTER TABLE products ADD COLUMN preorder_price REAL DEFAULT 0');
// V167.24: per-product panel name. If set, the product's DELIVERED emails are
// tracked under this panel in the 🗂 Panels dashboard. Empty = not tracked.
if (!existingProductCols.includes('panel_name')) db.exec("ALTER TABLE products ADD COLUMN panel_name TEXT DEFAULT ''");
// V167.34: a FEATURED product shows prominently (big, between categories and
// Other Products). verif_linked bridges it to the verif (Gemini) bot: buying it
// credits that bot's wallet by the quantity bought.
if (!existingProductCols.includes('is_featured'))  db.exec('ALTER TABLE products ADD COLUMN is_featured INTEGER DEFAULT 0');
if (!existingProductCols.includes('verif_linked')) db.exec('ALTER TABLE products ADD COLUMN verif_linked INTEGER DEFAULT 0');
// V167.34: if set, tapping the product opens this link (e.g. the verif bot)
// instead of starting a purchase — a doorway, not a product to buy.
if (!existingProductCols.includes('link_url'))     db.exec("ALTER TABLE products ADD COLUMN link_url TEXT DEFAULT ''");
if (!existingProductCols.includes('cost_price'))       db.exec('ALTER TABLE products ADD COLUMN cost_price REAL DEFAULT 0');

// Refund requests new columns (V19)
try { const cols = db.prepare('PRAGMA table_info(refund_requests)').all().map(c => c.name);
  if (!cols.includes('affected_account')) db.exec("ALTER TABLE refund_requests ADD COLUMN affected_account TEXT DEFAULT NULL");
  if (!cols.includes('photo_file_id'))    db.exec("ALTER TABLE refund_requests ADD COLUMN photo_file_id TEXT DEFAULT NULL");
  if (!cols.includes('refund_method'))    db.exec("ALTER TABLE refund_requests ADD COLUMN refund_method TEXT DEFAULT NULL");
  if (!cols.includes('crypto_network'))   db.exec("ALTER TABLE refund_requests ADD COLUMN crypto_network TEXT DEFAULT NULL");
  if (!cols.includes('wallet_address'))   db.exec("ALTER TABLE refund_requests ADD COLUMN wallet_address TEXT DEFAULT NULL");
} catch (e) {}
if (!existingProductCols.includes('premium_emoji_id')) db.exec('ALTER TABLE products ADD COLUMN premium_emoji_id TEXT DEFAULT NULL');

// ── Default settings for referral cashback ─────────────────────────────
try {
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('referral_cashback_enabled', '1')").run();
  // V143 master switch: '0' stops EVERY referral earning (cashback, first-purchase reward, VIP unlock).
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('referral_program_enabled', '1')").run();
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('referral_cashback_pct', '2')").run();
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('referral_min_order', '5')").run();
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('preorder_auto_deliver', '0')").run();
} catch (e) {}

// ── Preorders table ───────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS emoji_library (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT UNIQUE NOT NULL,
    emoji_id    TEXT NOT NULL,
    fallback    TEXT DEFAULT '🎁',
    created_at  TEXT DEFAULT (datetime('now'))
  );
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS preorders (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id        INTEGER,
    user_id         INTEGER NOT NULL,
    product_id      INTEGER NOT NULL,
    quantity        INTEGER NOT NULL,
    email           TEXT,
    total_paid      REAL    NOT NULL,
    payment_method  TEXT,
    status          TEXT    DEFAULT 'reserved',  -- reserved | delivered | refunded
    created_at      TEXT    DEFAULT (datetime('now')),
    delivered_at    TEXT,
    delivered_content TEXT,
    FOREIGN KEY (user_id)    REFERENCES users(telegram_id),
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (order_id)   REFERENCES orders(id)
  );
`);


// ── Refunds table ─────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS refunds (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id        INTEGER NOT NULL UNIQUE,
    user_id         INTEGER NOT NULL,
    product_id      INTEGER NOT NULL,
    original_price  REAL    NOT NULL,
    refund_amount   REAL    NOT NULL,
    warranty_days   INTEGER NOT NULL,
    end_date        TEXT    NOT NULL,
    status          TEXT    DEFAULT 'completed',
    created_at      TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (order_id)   REFERENCES orders(id),
    FOREIGN KEY (user_id)    REFERENCES users(telegram_id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Migration for nowpayments_invoices: purpose + related_order_id
const existingNowCols = db.prepare('PRAGMA table_info(nowpayments_invoices)').all().map((c) => c.name);
if (!existingNowCols.includes('purpose')) {
  db.exec("ALTER TABLE nowpayments_invoices ADD COLUMN purpose TEXT DEFAULT 'wallet_topup'");
}
if (!existingNowCols.includes('related_order_id')) {
  db.exec('ALTER TABLE nowpayments_invoices ADD COLUMN related_order_id INTEGER');
}

// Migration for cryptobot_invoices: rebuild if the schema differs from expected.
// Older bot versions created this table with different column names (e.g.
// `telegram_user_id NOT NULL` instead of `user_id`). Rather than patch each
// possible legacy shape, we detect drift and rebuild the table cleanly.
// Data preservation: best-effort copy of any rows that match expected columns.
const expectedCryptobotCols = [
  'id', 'invoice_id', 'user_id', 'asset', 'amount',
  'status', 'pay_url', 'credited', 'paid_at', 'created_at',
];
const existingCryptobotCols = db.prepare('PRAGMA table_info(cryptobot_invoices)').all().map((c) => c.name);

if (existingCryptobotCols.length > 0) {
  const hasAllExpected   = expectedCryptobotCols.every((c) => existingCryptobotCols.includes(c));
  const hasLegacyColumns = existingCryptobotCols.some((c) => !expectedCryptobotCols.includes(c));

  if (!hasAllExpected || hasLegacyColumns) {
    // Rebuild the table from scratch with the correct schema.
    db.exec('BEGIN');
    try {
      db.exec('ALTER TABLE cryptobot_invoices RENAME TO cryptobot_invoices_old');
      db.exec(`
        CREATE TABLE cryptobot_invoices (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_id    INTEGER NOT NULL UNIQUE,
          user_id       INTEGER NOT NULL,
          asset         TEXT    NOT NULL,
          amount        REAL    NOT NULL,
          status        TEXT    NOT NULL DEFAULT 'active',
          pay_url       TEXT,
          credited      INTEGER DEFAULT 0,
          paid_at       TEXT,
          created_at    TEXT    DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(telegram_id)
        )
      `);

      // Best-effort copy: only columns that exist in BOTH old and new.
      const commonCols = expectedCryptobotCols.filter((c) =>
        existingCryptobotCols.includes(c) && c !== 'id'
      );
      // If old table had `telegram_user_id` but no `user_id`, copy from it.
      if (existingCryptobotCols.includes('telegram_user_id') && !existingCryptobotCols.includes('user_id')) {
        const others = commonCols.filter((c) => c !== 'user_id');
        if (others.length > 0) {
          const cols = ['user_id', ...others].join(', ');
          const src  = ['telegram_user_id', ...others].join(', ');
          try { db.exec(`INSERT INTO cryptobot_invoices (${cols}) SELECT ${src} FROM cryptobot_invoices_old`); }
          catch (e) { /* ignore — keep going with a fresh empty table */ }
        }
      } else if (commonCols.length > 0) {
        const colList = commonCols.join(', ');
        try { db.exec(`INSERT INTO cryptobot_invoices (${colList}) SELECT ${colList} FROM cryptobot_invoices_old`); }
        catch (e) { /* ignore */ }
      }

      db.exec('DROP TABLE cryptobot_invoices_old');
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      // Last resort: drop the broken table; the CREATE TABLE IF NOT EXISTS at the
      // top of this file will recreate it on next boot.
      try { db.exec('DROP TABLE IF EXISTS cryptobot_invoices_old'); } catch {}
      try { db.exec('DROP TABLE IF EXISTS cryptobot_invoices'); } catch {}
      db.exec(`
        CREATE TABLE cryptobot_invoices (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_id    INTEGER NOT NULL UNIQUE,
          user_id       INTEGER NOT NULL,
          asset         TEXT    NOT NULL,
          amount        REAL    NOT NULL,
          status        TEXT    NOT NULL DEFAULT 'active',
          pay_url       TEXT,
          credited      INTEGER DEFAULT 0,
          paid_at       TEXT,
          created_at    TEXT    DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(telegram_id)
        )
      `);
    }
  }
}

// ── Default settings ──────────────────────────────────────────────────────────
// ── Auto-enable Join Required when group/channel IDs are configured ──────────
// If either REQUIRED_GROUP_ID or REQUIRED_CHANNEL_ID is set in environment,
// join_required_enabled defaults to '1' automatically.
const autoJoinEnabled = (config.requiredGroupId || config.requiredChannelId) ? '1' : '0';

const defaultSettings = [
  ['store_name',                    config.storeName],
  ['welcome_message',               'Buy premium digital products instantly.'],
  ['support_message',               'Our team will respond within 24 hours.'],
  ['min_deposit',                   String(config.minDeposit)],
  ['maintenance_mode',              '0'],
  ['join_required_enabled',         autoJoinEnabled],
  ['required_group_id',             config.requiredGroupId],
  ['required_group_link',           config.requiredGroupLink],
  ['required_channel_id',           config.requiredChannelId],
  ['required_channel_link',         config.requiredChannelLink],
  ['updates_channel_id',            config.updatesChannelId],
  ['updates_group_id',              config.updatesGroupId],
  ['product_notifications_enabled', '1'],
  ['stock_notifications_enabled',   '1'],
  ['referral_reward',               String(config.referralReward)],
  ['stale_product_reminder_enabled',     '0'],
  ['stale_product_threshold_days',       '3'],
  ['stale_product_reminder_cooldown_hr', '24'],
];

const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of defaultSettings) insertSetting.run(k, v);

// ── Force-sync join-gate + updates targets from environment ──────────────────
// Every restart, env vars in Railway are the source of truth.
const upsertSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
if (config.requiredGroupId || config.requiredChannelId) {
  upsertSetting.run('join_required_enabled', '1');
}
if (config.requiredGroupId)     upsertSetting.run('required_group_id',     config.requiredGroupId);
if (config.requiredGroupLink)   upsertSetting.run('required_group_link',   config.requiredGroupLink);
if (config.requiredChannelId)   upsertSetting.run('required_channel_id',   config.requiredChannelId);
if (config.requiredChannelLink) upsertSetting.run('required_channel_link', config.requiredChannelLink);
if (config.updatesChannelId)    upsertSetting.run('updates_channel_id',    config.updatesChannelId);
if (config.updatesGroupId)      upsertSetting.run('updates_group_id',      config.updatesGroupId);


// ── Seed defaults for ChatGPT Business ─────────────
try {
  // Renewal time of each cycle on its start day ("14:32"), recorded by the
  // admin pressing the button when the workspace is actually billed. NULL =
  // the cycle opens at 00:00, as before.
  const cycleCols = db.prepare('PRAGMA table_info(billing_cycles)').all().map((c) => c.name);
  if (!cycleCols.includes('start_time')) db.exec('ALTER TABLE billing_cycles ADD COLUMN start_time TEXT DEFAULT NULL');

  const cycleCount = db.prepare('SELECT COUNT(*) AS n FROM billing_cycles').get().n;
  if (cycleCount === 0) {
    db.prepare('INSERT INTO billing_cycles (start_day, end_day) VALUES (?, ?)').run(26, 25);
    db.prepare('INSERT INTO billing_cycles (start_day, end_day) VALUES (?, ?)').run(16, 15);
    console.log('[SEED] Default billing cycles created (26-25, 16-15)');
  }
  const priceSet = db.prepare(`SELECT value FROM settings WHERE key='chatgpt_monthly_price'`).get();
  if (!priceSet) {
    db.prepare(`INSERT INTO settings (key, value) VALUES ('chatgpt_monthly_price', '50')`).run();
    console.log('[SEED] Default ChatGPT monthly price set to $50');
  }
} catch (e) { console.error('[SEED] Error:', e.message); }

// ══════════════════════════════════════════════════════════════════════════════
// V2 MIGRATIONS — support read-receipts, refund eligibility, manual delivery,
// stock alerts and the admin notification centre.
//
// Every statement below is additive and idempotent: new columns are only added
// when missing and new tables use CREATE TABLE IF NOT EXISTS, so running this
// against an existing production database never drops or rewrites data.
// ══════════════════════════════════════════════════════════════════════════════

// ── products: refund eligibility, delivery mode, stock alert config ──────────
{
  const cols = db.prepare('PRAGMA table_info(products)').all().map((c) => c.name);

  // Refund eligibility. Default 1 (=eligible) keeps the current behaviour for
  // every product that already exists; the admin opts individual items out.
  if (!cols.includes('refund_enabled')) {
    db.exec('ALTER TABLE products ADD COLUMN refund_enabled INTEGER DEFAULT 1');
  }
  // 'auto'   → stock is consumed and delivered instantly (existing behaviour)
  // 'manual' → payment is taken, then a manual-delivery task is opened for admin
  if (!cols.includes('delivery_type')) {
    db.exec("ALTER TABLE products ADD COLUMN delivery_type TEXT DEFAULT 'auto'");
  }
  // Per-product low-stock alert threshold. 0/NULL → fall back to the global setting.
  if (!cols.includes('low_stock_threshold')) {
    db.exec('ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER DEFAULT 0');
  }
  // Latch flags so the same alert is never repeated while stock stays low/empty.
  // Both are reset to 0 the moment stock is replenished above the threshold.
  if (!cols.includes('oos_notified')) {
    db.exec('ALTER TABLE products ADD COLUMN oos_notified INTEGER DEFAULT 0');
  }
  if (!cols.includes('low_notified')) {
    db.exec('ALTER TABLE products ADD COLUMN low_notified INTEGER DEFAULT 0');
  }
}

// ── support_messages ─────────────────────────────────────────────────────────
// Created here (not only inside support-bot.js) so the main bot can read the
// unread counter even when SUPPORT_BOT_TOKEN is not configured.
db.exec(`
  CREATE TABLE IF NOT EXISTS support_messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    username    TEXT,
    first_name  TEXT,
    direction   TEXT NOT NULL,
    content     TEXT,
    media_type  TEXT,
    file_id     TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    is_read     INTEGER DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_support_msgs_user ON support_messages(user_id, id);
`);
{
  const cols = db.prepare('PRAGMA table_info(support_messages)').all().map((c) => c.name);
  // Exact moment support opened the message — powers the ✓✓ timestamp.
  if (!cols.includes('read_at')) {
    db.exec('ALTER TABLE support_messages ADD COLUMN read_at TEXT DEFAULT NULL');
  }
  // Telegram's id for this message in the CUSTOMER's chat. Without it a reply
  // cannot be recalled — deleting needs the id, and it was never stored.
  if (!cols.includes('tg_msg_id')) {
    db.exec('ALTER TABLE support_messages ADD COLUMN tg_msg_id INTEGER DEFAULT NULL');
  }
  // Set when a reply is recalled. The row is kept rather than removed so the
  // transcript still shows that something was sent and then withdrawn.
  if (!cols.includes('deleted_at')) {
    db.exec('ALTER TABLE support_messages ADD COLUMN deleted_at TEXT DEFAULT NULL');
  }
}

// ── support_threads ──────────────────────────────────────────────────────────
// One row per customer. Holds the delivery/read indicator state so ✓ → ✓✓
// survives a bot restart, and remembers whether the one-time welcome was sent.
db.exec(`
  CREATE TABLE IF NOT EXISTS support_threads (
    user_id              INTEGER PRIMARY KEY,
    welcomed             INTEGER DEFAULT 0,
    status_msg_id        INTEGER,
    status_state         TEXT    DEFAULT 'none',
    pending_count        INTEGER DEFAULT 0,
    last_customer_msg_at TEXT,
    last_read_at         TEXT,
    created_at           TEXT    DEFAULT (datetime('now'))
  );
`);

// ── V161: replacement (compensation) feature ────────────────────────────────
// A pool of spare working links the staff pre-load (e.g. Gemini). When a customer's
// link is dead, support hands one from the pool instantly, and the bot counts how
// many were used so the owner can claim them back from the supplier in one tap.
db.exec(`
  CREATE TABLE IF NOT EXISTS replacement_stock (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    kind        TEXT    NOT NULL DEFAULT 'gemini',   -- which product family
    link        TEXT    NOT NULL,
    status      TEXT    NOT NULL DEFAULT 'available', -- available | used
    added_by    INTEGER,
    added_at    TEXT    DEFAULT (datetime('now')),
    used_for    INTEGER,                              -- the replacement_requests.id it was given to
    used_at     TEXT,
    claimed     INTEGER NOT NULL DEFAULT 0,           -- 1 once the owner reclaimed it from the supplier
    claimed_at  TEXT
  );
  CREATE INDEX IF NOT EXISTS repl_stock_avail ON replacement_stock(kind, status);

  CREATE TABLE IF NOT EXISTS replacement_requests (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL,
    username     TEXT,
    kind         TEXT    NOT NULL DEFAULT 'gemini',
    order_id     INTEGER,                             -- the order the customer gave (validated, in warranty)
    bad_link     TEXT,                                -- the link the customer says is dead
    reason       TEXT,                                -- 'link_dead' | 'other'
    detail       TEXT,                                -- free text for "other"
    status       TEXT    NOT NULL DEFAULT 'pending',  -- pending | replaced | rejected | closed
    stock_id     INTEGER,                             -- the replacement_stock row given
    sent_link    TEXT,
    created_at   TEXT    DEFAULT (datetime('now')),
    handled_by   INTEGER,
    handled_at   TEXT
  );
  CREATE INDEX IF NOT EXISTS repl_req_status ON replacement_requests(status, created_at);
`);

// V164: what each spare link COST (a snapshot of the purchase price when it entered the pool) and a counter
// that can be reset: archived = 1 means "counted before the last reset". replacement_resets keeps every reset.
try {
  const stockCols = db.prepare("PRAGMA table_info(replacement_stock)").all().map((c) => c.name);
  if (stockCols.length && !stockCols.includes('cost'))     db.exec('ALTER TABLE replacement_stock ADD COLUMN cost REAL NOT NULL DEFAULT 0');
  if (stockCols.length && !stockCols.includes('archived')) db.exec('ALTER TABLE replacement_stock ADD COLUMN archived INTEGER NOT NULL DEFAULT 0');
  // V165: every link remembers the stock batch it came from
  if (stockCols.length && !stockCols.includes('batch_id')) db.exec('ALTER TABLE replacement_stock ADD COLUMN batch_id INTEGER');
} catch (_) {}

db.exec(`
  -- V165: one row per "add stock" action (by hand or taken from sale stock). The price is fixed per batch.
  CREATE TABLE IF NOT EXISTS replacement_batches (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    kind       TEXT NOT NULL DEFAULT 'gemini',
    source     TEXT NOT NULL DEFAULT 'manual',   -- manual | sale_stock
    price      REAL NOT NULL DEFAULT 0,
    qty        INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    created_by INTEGER
  );
  CREATE TABLE IF NOT EXISTS replacement_resets (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    kind       TEXT NOT NULL DEFAULT 'gemini',
    reset_at   TEXT DEFAULT (datetime('now')),
    reset_by   INTEGER,
    used       INTEGER NOT NULL DEFAULT 0,
    unclaimed  INTEGER NOT NULL DEFAULT 0,
    amount     REAL    NOT NULL DEFAULT 0,
    unit_price REAL    NOT NULL DEFAULT 0
  );
`);
try {
  const rc = db.prepare("PRAGMA table_info(replacement_resets)").all().map((c) => c.name);
  if (rc.length && !rc.includes('breakdown')) db.exec("ALTER TABLE replacement_resets ADD COLUMN breakdown TEXT");
} catch (_) {}

// ── manual_deliveries ────────────────────────────────────────────────────────
// A paid order that needs a human to hand over the product.
// UNIQUE(order_id) is the duplicate guard: an order can never open two tasks.
db.exec(`
  CREATE TABLE IF NOT EXISTS manual_deliveries (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id          INTEGER NOT NULL UNIQUE,
    user_id           INTEGER NOT NULL,
    product_id        INTEGER NOT NULL,
    quantity          INTEGER NOT NULL,
    email             TEXT,
    total_paid        REAL    NOT NULL,
    payment_method    TEXT,
    status            TEXT    DEFAULT 'pending',
    admin_note        TEXT,
    delivered_content TEXT,
    notified_at       TEXT,
    seen_at           TEXT,
    created_at        TEXT    DEFAULT (datetime('now')),
    updated_at        TEXT    DEFAULT (datetime('now')),
    delivered_at      TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_manual_status ON manual_deliveries(status, id);
  CREATE INDEX IF NOT EXISTS idx_manual_user   ON manual_deliveries(user_id);

  -- The chat_id/message_id of the red "not activated yet" card sent to the
  -- admin for a seat, so a later automatic activation (see
  -- services/cgbGuard.js's webhook, or the manual "Activate & Notify"
  -- button) can repaint THAT SAME message green instead of only sending a
  -- separate confirmation. One row per order; overwritten if a card is ever
  -- resent for the same order.
  -- Telegram Business: the owner's PERSONAL private chats, delivered to the
  -- store bot once the owner connects it (Settings → Telegram Business →
  -- Chatbots). Text only, kept 30 days, so Yamen can show who is waiting
  -- and draft replies. is_owner = 1 for the owner's own messages.
  CREATE TABLE IF NOT EXISTS business_messages (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    connection_id TEXT    NOT NULL,
    chat_id       INTEGER NOT NULL,
    from_id       INTEGER,
    from_name     TEXT,
    username      TEXT,
    is_owner      INTEGER NOT NULL DEFAULT 0,
    message_id    INTEGER,
    text          TEXT,
    created_at    TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_business_chat ON business_messages(chat_id, id);

  -- "Seen" in Yamen's app (the owner opened the chat, or tapped 👁). A chat is
  -- seen while seen_id >= its newest incoming message; a new message from
  -- them makes it new again. Nothing is sent to Telegram: the other person
  -- never gets ✓✓ from this.
  CREATE TABLE IF NOT EXISTS business_seen (
    chat_id  INTEGER PRIMARY KEY,
    seen_id  INTEGER NOT NULL,
    seen_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS cgb_admin_cards (
    order_id   INTEGER PRIMARY KEY,
    chat_id    INTEGER NOT NULL,
    message_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);
// Where the delivery message landed in the customer's chat, so a wrong
// delivery can be recalled (deleted) later.
{
  const mdCols = db.prepare('PRAGMA table_info(manual_deliveries)').all().map((c) => c.name);
  if (!mdCols.includes('delivery_msg_id'))  db.exec('ALTER TABLE manual_deliveries ADD COLUMN delivery_msg_id INTEGER');
  if (!mdCols.includes('delivery_bot_id'))  db.exec('ALTER TABLE manual_deliveries ADD COLUMN delivery_bot_id TEXT');
  if (!mdCols.includes('recalled_at'))      db.exec('ALTER TABLE manual_deliveries ADD COLUMN recalled_at TEXT');
}


// ── admin_notifications ──────────────────────────────────────────────────────
// Persistent inbox for the admin. dedupe_key is UNIQUE, so INSERT OR IGNORE
// makes every notification write idempotent — the same event can fire twice
// (webhook retry, double click) and only one row is ever stored.
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_notifications (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    type        TEXT    NOT NULL,
    title       TEXT    NOT NULL,
    body        TEXT,
    ref_type    TEXT,
    ref_id      TEXT,
    dedupe_key  TEXT    UNIQUE,
    is_read     INTEGER DEFAULT 0,
    created_at  TEXT    DEFAULT (datetime('now')),
    read_at     TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_admin_notif_unread ON admin_notifications(is_read, id);
`);

// ── Default settings for the new features ────────────────────────────────────
try {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  ins.run('low_stock_threshold_default', '5');   // used when a product has none of its own
  ins.run('admin_notify_enabled',        '1');   // master switch for admin push messages
  ins.run('admin_notify_chat_id',        '');    // optional private admin channel/group
  ins.run('support_welcome_message',
    '👋 Welcome to Customer Support!\n\n' +
    'Send your question or issue here and our team will reply as soon as possible.\n\n' +
    'You can send text, photos or voice messages.');
} catch (e) {
  console.error('[MIGRATION V2] settings seed error:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V3 SECURITY MIGRATIONS — deposit ownership binding
//
// Background: the USDT deposit address is a single SHARED address. Every
// transaction sent to it is publicly visible on BscScan / Tronscan, including
// its TxID, amount and timestamp. Treating "knows the TxID" as proof of
// ownership is therefore not authentication at all — anyone can read the
// explorer and claim any transfer that has not been claimed yet.
//
// The fix is amount reservation: before transferring, a user reserves a UNIQUE
// amount (base + random 6-decimal suffix) for a limited time. A deposit is then
// matched to that reservation by (network + exact amount + time window), so a
// stolen TxID no longer proves anything — the thief's own reservation will not
// match the amount they are trying to claim.
// ══════════════════════════════════════════════════════════════════════════════

db.exec(`
  CREATE TABLE IF NOT EXISTS deposit_intents (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL,
    network       TEXT    NOT NULL,
    base_amount   REAL    NOT NULL,
    unique_amount REAL    NOT NULL,
    status        TEXT    DEFAULT 'open',
    created_ms    INTEGER NOT NULL,
    expires_ms    INTEGER NOT NULL,
    claimed_txid  TEXT,
    claimed_at    TEXT,
    created_at    TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_intent_lookup ON deposit_intents(status, network, unique_amount);
  CREATE INDEX IF NOT EXISTS idx_intent_user   ON deposit_intents(user_id, status);
`);

// Two people must never be able to hold the same reservation at the same time.
// A partial UNIQUE index enforces that only among rows that are still open.
try {
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_intent_open_unique
    ON deposit_intents(network, unique_amount) WHERE status = 'open';
  `);
} catch (e) {
  console.error('[MIGRATION V3] partial index error:', e.message);
}

// Deposits that arrived but match no reservation. They are NEVER auto-credited;
// the admin reviews each one and approves it to the rightful owner.
db.exec(`
  CREATE TABLE IF NOT EXISTS deposit_reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    txid        TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    user_id     INTEGER NOT NULL,
    amount      REAL    NOT NULL,
    network     TEXT,
    address     TEXT,
    insert_time INTEGER,
    reason      TEXT,
    status      TEXT    DEFAULT 'pending',
    admin_note  TEXT,
    admin_id    INTEGER,
    created_at  TEXT    DEFAULT (datetime('now')),
    resolved_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_dep_review_status ON deposit_reviews(status, id);
`);

// Audit trail for every balance reversal an admin performs.
db.exec(`
  CREATE TABLE IF NOT EXISTS balance_reversals (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER NOT NULL,
    amount         REAL    NOT NULL,
    txid           TEXT,
    reason         TEXT,
    admin_id       INTEGER,
    balance_before REAL,
    balance_after  REAL,
    created_at     TEXT    DEFAULT (datetime('now'))
  );
`);

try {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  // How old an on-chain deposit may be when its TxID is submitted.
  // Deliberately tight. A transfer older than this can no longer be claimed
  // automatically — this is the control that stops harvested TxIDs. Legitimate
  // stragglers are NOT lost: they fall through to the manual review queue.
  ins.run('deposit_max_age_minutes', '15');
  // 1 = require a matching reservation (SECURE). 0 = legacy behaviour (UNSAFE).
  ins.run('deposit_strict_mode', '1');
  // How long a reserved amount stays valid.
  ins.run('deposit_intent_ttl_minutes', '30');
  // "Running low" alerts are off by default — they bury the out-of-stock rows
  // that actually need action. Set to '1' to bring them back.
  ins.run('stock_low_alerts_enabled', '0');
  // ChatGPT Business seats: a simple on/off rather than a stock count, because
  // seats are not consumed one at a time from a shelf.
  ins.run('cgb_out_of_stock', '0');
  ins.run('cgb_out_of_stock_message',
    'Seats are sold out at the moment. We restock regularly — check back soon.');
} catch (e) {
  console.error('[MIGRATION V3] settings seed error:', e.message);
}

// Deposits Binance has seen but not yet credited (status != 1). Recorded so
// support can see who is waiting, instead of finding out from a complaint.
// The row is removed as soon as the deposit clears.
db.exec(`
  CREATE TABLE IF NOT EXISTS pending_deposits (
    txid        TEXT PRIMARY KEY COLLATE NOCASE,
    user_id     INTEGER NOT NULL,
    amount      REAL,
    network     TEXT,
    insert_time INTEGER,
    attempts    INTEGER DEFAULT 1,
    first_seen  TEXT DEFAULT (datetime('now')),
    last_seen   TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_pending_dep_user ON pending_deposits(user_id);
`);

// One-off backfill: older stock alerts were stored with a generic title
// ("Product is out of stock"), so every row in the notification list looked
// identical. The product name has always been present in the body — this
// lifts it into the title so historical alerts become readable too.
try {
  const stale = db.prepare(`
    SELECT id, type, body FROM admin_notifications
    WHERE type IN ('stock_out','stock_low')
      AND (title = 'Product is out of stock' OR title = 'Product is running low')
  `).all();

  const setTitle = db.prepare('UPDATE admin_notifications SET title = ? WHERE id = ?');
  for (const row of stale) {
    // body starts with: "📦 <b>Product:</b> NAME\n"
    const m = String(row.body || '').match(/<b>Product:<\/b>\s*([^\n<]+)/);
    const name = m ? m[1].trim() : '';
    if (!name) continue;
    const qm = String(row.body || '').match(/<b>Remaining:<\/b>\s*<b>(\d+)<\/b>/);
    setTitle.run(
      row.type === 'stock_out'
        ? `Out of stock — ${name.slice(0, 40)}`
        : `Low stock (${qm ? qm[1] : '?'} left) — ${name.slice(0, 34)}`,
      row.id
    );
  }
  if (stale.length) console.log(`[MIGRATION] Rewrote ${stale.length} stock alert title(s)`);
} catch (e) {
  console.error('[MIGRATION] stock alert title backfill:', e.message);
}

// ── Stock alerts become a LIVE list, not a log ───────────────────────────────
// Two clean-ups, both one-off and safe to re-run:
//   1. Drop every "running low" alert — that feature is off by default now.
//   2. Drop "out of stock" alerts for products that are back in stock, since
//      the row no longer describes reality.
// From here on, restocking deletes the alert automatically (services/stockAlerts.js).
try {
  const lowGone = db.prepare("DELETE FROM admin_notifications WHERE type = 'stock_low'").run().changes;

  const staleOut = db.prepare(`
    DELETE FROM admin_notifications
    WHERE type = 'stock_out'
      AND ref_type = 'product'
      AND CAST(ref_id AS INTEGER) IN (
        SELECT id FROM products WHERE COALESCE(stock_quantity, 0) > 0
      )
  `).run().changes;

  // Alerts whose product was deleted outright are meaningless too.
  const orphans = db.prepare(`
    DELETE FROM admin_notifications
    WHERE type IN ('stock_out','stock_low')
      AND ref_type = 'product'
      AND CAST(ref_id AS INTEGER) NOT IN (SELECT id FROM products)
  `).run().changes;

  if (lowGone || staleOut || orphans) {
    console.log(`[MIGRATION] Stock alerts cleaned: ${lowGone} low, ${staleOut} restocked, ${orphans} orphaned`);
  }

  // Re-arm the latches for anything currently in stock, so a future sell-out
  // still raises a fresh alert.
  db.prepare('UPDATE products SET oos_notified = 0, low_notified = 0 WHERE COALESCE(stock_quantity,0) > 0').run();
} catch (e) {
  console.error('[MIGRATION] stock alert cleanup:', e.message);
}

// Per-customer pricing: one agreed price for one customer on one product.
// UNIQUE(user_id, product_id) means re-setting a price updates it rather than
// stacking duplicates, so there is never ambiguity about which price applies.
db.exec(`
  CREATE TABLE IF NOT EXISTS customer_prices (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    price      REAL    NOT NULL,
    note       TEXT,
    created_by INTEGER,
    created_at TEXT    DEFAULT (datetime('now')),
    updated_at TEXT    DEFAULT (datetime('now')),
    min_qty    INTEGER DEFAULT 1,
    qty_limit  INTEGER DEFAULT 0,
    UNIQUE(user_id, product_id, min_qty)
  );
  CREATE INDEX IF NOT EXISTS idx_cust_price_user ON customer_prices(user_id);

  -- How much of a customer's allowance each order consumed.
  -- order_id is the PRIMARY KEY, so replaying a payment (webhook retry, double
  -- tap) can never double-count. Remaining allowance is derived from the SUM of
  -- these rows rather than a stored counter, so it cannot drift out of sync.
  CREATE TABLE IF NOT EXISTS customer_price_usage (
    order_id   INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    units      INTEGER NOT NULL,
    created_at TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_cpu_lookup ON customer_price_usage(user_id, product_id);
`);

// How many units of an order were covered by a special-price allowance.
// Stored on the order because payment can complete long after checkout, by
// which time the session holding this number may be gone.
try {
  const oCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!oCols.includes('allowance_units')) {
    db.exec('ALTER TABLE orders ADD COLUMN allowance_units INTEGER DEFAULT 0');
  }
} catch (e) {
  console.error('[MIGRATION] allowance_units:', e.message);
}

// qty_limit turns the special price into a limited allowance: N units at the
// agreed price, then back to the normal price.
try {
  const cols = db.prepare('PRAGMA table_info(customer_prices)').all().map((c) => c.name);
  if (cols.length && !cols.includes('qty_limit')) {
    db.exec('ALTER TABLE customer_prices ADD COLUMN qty_limit INTEGER DEFAULT 0');
  }
} catch (e) {
  console.error('[MIGRATION] qty_limit:', e.message);
}

// Older installs created customer_prices with UNIQUE(user_id, product_id) and
// no min_qty, which cannot express "this price from 20 units up". SQLite cannot
// drop a UNIQUE constraint, so the table is rebuilt — copying every existing
// row in as a min_qty = 1 tier, which is exactly what they meant before.
try {
  const cpCols = db.prepare('PRAGMA table_info(customer_prices)').all().map((c) => c.name);
  if (cpCols.length && !cpCols.includes('min_qty')) {
    db.exec('BEGIN');
    db.exec('ALTER TABLE customer_prices RENAME TO customer_prices_old');
    db.exec(`
      CREATE TABLE customer_prices (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        price      REAL    NOT NULL,
        note       TEXT,
        created_by INTEGER,
        created_at TEXT    DEFAULT (datetime('now')),
        updated_at TEXT    DEFAULT (datetime('now')),
        min_qty    INTEGER DEFAULT 1,
        UNIQUE(user_id, product_id, min_qty)
      );
    `);
    db.exec(`
      INSERT INTO customer_prices (user_id, product_id, price, note, created_by, created_at, min_qty)
      SELECT user_id, product_id, price, note, created_by, created_at, 1 FROM customer_prices_old
    `);
    db.exec('DROP TABLE customer_prices_old');
    db.exec('CREATE INDEX IF NOT EXISTS idx_cust_price_user ON customer_prices(user_id)');
    db.exec('COMMIT');
    console.log('[MIGRATION] customer_prices rebuilt with quantity tiers');
  }
} catch (e) {
  try { db.exec('ROLLBACK'); } catch (e2) { /* nothing to roll back */ }
  console.error('[MIGRATION] customer_prices rebuild:', e.message);
}

// Remove pending-deposit rows recorded before 'not_found' was separated from
// 'pending'. They carry no amount because Binance never saw the transfer, and
// showed up in the payments list as "$0.00".
try {
  const junk = db.prepare(
    'DELETE FROM pending_deposits WHERE amount IS NULL OR amount = 0'
  ).run().changes;
  if (junk) console.log(`[MIGRATION] Removed ${junk} unverified pending deposit row(s)`);
} catch (e) { /* table may not exist yet on a fresh install */ }

// Self-service API keys. Any customer can mint one from the bot menu; there is
// no application step. The key identifies a telegram user, and purchases are
// charged to that user's normal wallet at that user's normal price — so the API
// and the bot can never disagree about price, stock or balance.
db.exec(`
  CREATE TABLE IF NOT EXISTS api_keys (
    api_key      TEXT    PRIMARY KEY,
    user_id      INTEGER NOT NULL UNIQUE,
    is_active    INTEGER DEFAULT 1,
    requests     INTEGER DEFAULT 0,
    last_used_at TEXT,
    created_at   TEXT    DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
`);

// ══════════════════════════════════════════════════════════════════════════════
// V4 — SPEND RANKS
//
// Replaces the flat, hardcoded 5% VIP discount with configurable tiers the
// admin edits from the panel: each tier is a spend threshold and a percentage.
//
// Counting starts at ZERO when the system is switched on. `rank_spend` is a
// separate counter rather than a SUM over the orders table on purpose — a
// customer who already spent thousands must not wake up at the top tier the day
// this ships. Only purchases made from here on move a customer up.
//
// The old `is_vip` flag is untouched. Existing VIPs keep their discount for
// life; see resolveDiscountPct in database/queries.js.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userCols.includes('rank_spend')) {
    db.exec('ALTER TABLE users ADD COLUMN rank_spend REAL DEFAULT 0');
  }
  if (!userCols.includes('rank_started_at')) {
    db.exec('ALTER TABLE users ADD COLUMN rank_started_at TEXT DEFAULT NULL');
  }
} catch (e) {
  console.error('[MIGRATION V4] rank columns:', e.message);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS rank_tiers (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    emoji        TEXT    DEFAULT '🏅',
    min_spend    REAL    NOT NULL DEFAULT 0,
    discount_pct REAL    NOT NULL DEFAULT 0,
    created_at   TEXT    DEFAULT (datetime('now'))
  );
`);

try {
  const n = db.prepare('SELECT COUNT(*) AS n FROM rank_tiers').get().n;
  if (n === 0) {
    // Starting values only — every number here is editable from
    // /admin → 🏆 Ranks. The two the shop owner specified ($600 → 5%,
    // $1100 → 10%) are used as given; the rest fill in around them.
    const ins = db.prepare('INSERT INTO rank_tiers (name, emoji, min_spend, discount_pct) VALUES (?, ?, ?, ?)');
    ins.run('BUYER',    '🛒', 0,    0);
    ins.run('SILVER',   '🥈', 300,  3);
    ins.run('GOLD',     '🥇', 600,  5);
    ins.run('PLATINUM', '💠', 1100, 10);
    ins.run('DIAMOND',  '💎', 2000, 15);
    console.log('[SEED] Default rank tiers created');
  }
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  ins.run('rank_system_enabled', '1');
  // What a grandfathered VIP keeps. Matches the old hardcoded 5%.
  ins.run('legacy_vip_discount_pct', '5');
  ins.run('rank_system_started_at', new Date().toISOString().slice(0, 10));
} catch (e) {
  console.error('[SEED] rank tiers:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V4b — ChatGPT Business renewals
//
// A seat is sold per billing cycle, so the interesting question is always "will
// this customer keep it next cycle?". `renew_intent` records their answer, which
// is what lets the shop know how many seats to hold before the cycle turns
// rather than finding out on the day.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const cgbCols = db.prepare('PRAGMA table_info(chatgpt_subscriptions)').all().map((c) => c.name);
  const addCol = (name, decl) => {
    if (!cgbCols.includes(name)) db.exec(`ALTER TABLE chatgpt_subscriptions ADD COLUMN ${name} ${decl}`);
  };
  addCol('workspace',     "TEXT DEFAULT NULL");
  addCol('renew_intent',  "TEXT DEFAULT NULL");   // 'yes' | 'no' | NULL = undecided
  addCol('renew_set_at',  "TEXT DEFAULT NULL");
  addCol('renewed_from',  "INTEGER DEFAULT NULL"); // previous subscription id
  // The existing notified_3d/1d/0d columns were never written by anything. A
  // dedicated column is added rather than reusing one of them so the reminder
  // day stays configurable without the column name having to lie about it.
  addCol('reminder_sent', "INTEGER DEFAULT 0");
  // Daily reminders from the day before the seat ends to the day the next
  // cycle opens: the last day one was sent, and how many.
  addCol('reminder_last_date', "TEXT DEFAULT NULL");
  addCol('reminder_count',     "INTEGER DEFAULT 0");
} catch (e) {
  console.error('[MIGRATION V4b] cgb renewal columns:', e.message);
}

try {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  ins.run('cgb_reminder_days', '2');            // how many days before expiry to remind
  ins.run('cgb_reminder_enabled', '1');
  ins.run('cgb_workspace_name', 'chatgpt_Team'); // shown on the details card
  // Renewal bulk discounts as "months:percent" pairs. Longer commitments are
  // cheaper per month, which is the whole reason to offer them — a customer who
  // pays 12x the monthly price up front has no reason to prefer it.
  ins.run('cgb_renew_discounts', '3:3,6:5,12:8');
  // 23:59 includes the end day, which is what "until the 25th" means to a buyer.
  ins.run('cgb_cycle_end_time', '23:59');
  // Guard against typos, not a sales limit. Real stock is the true cap.
  ins.run('max_qty_per_order', '2000');
  // V140: the cap went from 500 to 2000. INSERT OR IGNORE cannot change a value
  // that is already stored, so a database still holding the old default is
  // moved ONCE (marker below). A value the owner set himself is left alone.
  if (!db.prepare("SELECT 1 FROM settings WHERE key = 'max_qty_migrated_v140'").get()) {
    db.prepare("UPDATE settings SET value = '2000' WHERE key = 'max_qty_per_order' AND value = '500'").run();
    ins.run('max_qty_migrated_v140', '1');
  }
} catch (e) {
  console.error('[SEED] cgb renewal settings:', e.message);
}

try {
  const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!orderCols.includes('rank_counted')) {
    // Marks an order whose value has already been added to the buyer's rank.
    // The ChatGPT Business bot confirms payment from a webhook that can fire
    // more than once, and without this a retry would inflate the counter.
    db.exec('ALTER TABLE orders ADD COLUMN rank_counted INTEGER DEFAULT 0');
  }
} catch (e) {
  console.error('[MIGRATION V4] rank_counted:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V5 — SUPPLIERS
//
// Recorded per stock item, not per product: a shop restocks the same product
// from different suppliers, and when an account stops working the only useful
// question is "who sold me THIS one" — which the product row cannot answer.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const itemCols = db.prepare('PRAGMA table_info(product_items)').all().map((c) => c.name);
  if (!itemCols.includes('supplier')) {
    db.exec('ALTER TABLE product_items ADD COLUMN supplier TEXT DEFAULT NULL');
  }
  if (!itemCols.includes('batch_note')) {
    db.exec('ALTER TABLE product_items ADD COLUMN batch_note TEXT DEFAULT NULL');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_items_supplier ON product_items(supplier)');
} catch (e) {
  console.error('[MIGRATION V5] supplier columns:', e.message);
}

// ── One-off cleanup: unpaid checkout leftovers ────────────────────────────────
// Rows inserted before 'awaiting_payment' existed are indistinguishable from
// real seats by status alone — but their ORDER tells the truth. A subscription
// whose order was never paid was never a subscription.
try {
  const res = db.prepare(`
    UPDATE chatgpt_subscriptions
    SET status = 'awaiting_payment'
    WHERE status = 'pending'
      AND order_id IN (
        SELECT id FROM orders WHERE status IN ('pending', 'cancelled', 'expired')
      )
  `).run();
  if (res.changes) {
    console.log(`[MIGRATION V5] ${res.changes} unpaid ChatGPT subscription row(s) hidden from customers`);
  }
} catch (e) {
  console.error('[MIGRATION V5] cgb cleanup:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V6 — PER-CUSTOMER ChatGPT Business PRICING
//
// A separate table from `customer_prices`: that one is keyed on a product row,
// and a ChatGPT seat has no product — its price is computed from a monthly rate
// and the days left in the cycle. Forcing it into the product table would mean
// inventing a fake product just to hold a number.
// ══════════════════════════════════════════════════════════════════════════════
db.exec(`
  CREATE TABLE IF NOT EXISTS cgb_user_prices (
    user_id       INTEGER PRIMARY KEY,
    monthly_price REAL    NOT NULL,
    note          TEXT,
    created_by    INTEGER,
    created_at    TEXT    DEFAULT (datetime('now')),
    updated_at    TEXT    DEFAULT (datetime('now'))
  );
`);

// ══════════════════════════════════════════════════════════════════════════════
// V7 — TIME-LIMITED PRODUCTS
//
// An account that expires on a fixed date is worth less every day it waits. The
// shop sets the end date once and the price falls on its own, because a price
// that has to be edited daily is a price that will be wrong most days.
//
// Only the end date and a per-day rate are stored. The current price is derived
// on read — a stored "today's price" would be stale the moment the process
// sleeps through midnight, and there is no cron to depend on this way.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const cols = db.prepare('PRAGMA table_info(products)').all().map((c) => c.name);
  if (!cols.includes('sub_end_date'))     db.exec('ALTER TABLE products ADD COLUMN sub_end_date TEXT DEFAULT NULL');
  if (!cols.includes('sub_price_per_day'))db.exec('ALTER TABLE products ADD COLUMN sub_price_per_day REAL DEFAULT 0');
  if (!cols.includes('sub_min_price'))    db.exec('ALTER TABLE products ADD COLUMN sub_min_price REAL DEFAULT 0');
  if (!cols.includes('sub_base_title'))   db.exec('ALTER TABLE products ADD COLUMN sub_base_title TEXT DEFAULT NULL');
  // Below this many days remaining the product stops selling itself.
  if (!cols.includes('sub_min_days'))     db.exec('ALTER TABLE products ADD COLUMN sub_min_days INTEGER DEFAULT 3');
  // Stock that never runs out — for a subscription the shop can issue at will.
  if (!cols.includes('unlimited_stock'))  db.exec('ALTER TABLE products ADD COLUMN unlimited_stock INTEGER DEFAULT 0');
  // V167.6 — sales paused: the product stays listed and keeps its stock, but cannot be bought.
  if (!cols.includes('sales_paused'))     db.exec('ALTER TABLE products ADD COLUMN sales_paused INTEGER DEFAULT 0');
} catch (e) {
  console.error('[MIGRATION V7] subscription columns:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V8 — ORDER SOURCE
//
// Records HOW an order was placed. Inferring it from "does this customer hold
// an API key" was wrong in both directions: a reseller who also buys in the bot
// had every purchase counted as an API sale, and a key issued after a purchase
// retroactively relabelled it. The order itself is the only thing that knows.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const cols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!cols.includes('source')) {
    db.exec("ALTER TABLE orders ADD COLUMN source TEXT DEFAULT 'bot'");
    db.exec('CREATE INDEX IF NOT EXISTS idx_orders_source ON orders(source)');
  }
} catch (e) {
  console.error('[MIGRATION V8] order source:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V9 — PER-BATCH COST
//
// products.cost_price is one number for the product's whole life, so the moment
// a supplier changes their price every past batch is silently re-valued and the
// profit figures rewrite themselves. Cost belongs to the units it was paid for,
// which is the batch.
// ══════════════════════════════════════════════════════════════════════════════
try {
  const cols = db.prepare('PRAGMA table_info(product_items)').all().map((c) => c.name);
  if (!cols.includes('unit_cost')) {
    db.exec('ALTER TABLE product_items ADD COLUMN unit_cost REAL DEFAULT NULL');
  }
} catch (e) {
  console.error('[MIGRATION V9] unit_cost:', e.message);
}

// ══════════════════════════════════════════════════════════════════════════════
// V10 — DIGIPRO ORDER MIRROR (V167.8)
//
// A DigiPro purchase only ever moved money in `transactions` — it never showed
// up as an order, so the customer couldn't see it in "My Orders" and the admin
// couldn't see it in Profit Reports. This maps DigiPro's own `ref` to the order
// row services/digiproLink.js mirrors it into, so a later refund can find and
// cancel that same order.
// ══════════════════════════════════════════════════════════════════════════════
db.exec(`
  CREATE TABLE IF NOT EXISTS digipro_orders (
    ref      TEXT PRIMARY KEY,
    order_id INTEGER NOT NULL
  );
`);

// V167.35: mirror of orders made in the Verif bot, so they appear in the
// customer's history here. ref = the verif order id (idempotency).
db.exec(`
  CREATE TABLE IF NOT EXISTS verif_orders (
    ref      TEXT PRIMARY KEY,
    order_id INTEGER NOT NULL
  );
`);

module.exports = db;
