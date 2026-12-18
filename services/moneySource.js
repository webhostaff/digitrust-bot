'use strict';
/**
 * 🔎 Money source — where did a customer's wallet balance come from?
 *
 * The old "Top-Up History" read only the LAST 20 transactions, so a customer
 * with many purchases showed "No top-ups found" even when deposits existed.
 * This audit reads everything the database knows about the user's money:
 *
 *   IN   every positive transaction (deposit, admin add, refund, referral,
 *        Yamen auto-credit, …)
 *   OUT  wallet-paid orders + wallet charges with no order (DigiPro / Verif) +
 *        admin debits / resets / reversals
 *   GAP  balance now − (IN − OUT) → money with no record
 *
 * plus the raw evidence tables (chain deposits, CryptoBot, NOWPayments,
 * claimed deposit intents, reviews, reversals, referrals, cancelled-but-paid
 * orders) and, from this version on, a balance_log that a SQLite trigger fills
 * on EVERY balance change — so a change made by any code path (or by hand in
 * the database) is caught with its exact time.
 */
const db = require('../database/db');

const WALLET_METHODS = ['wallet', 'balance'];
const LABELS = {
  deposit: '💰 Top-up (crypto)',
  auto_credit_verified_deposit: '🤖 Yamen auto-credit (TxID check)',
  agent_auto_credit: '🤖 Yamen auto-credit',
  admin_credit: '👨‍💼 Admin added',
  refund: '↩️ Refund to wallet',
  referral: '👥 Referral reward',
  referral_cashback: '🎁 Referral cashback',
  preorder: '⏳ Pre-order',
  purchase: '🛒 Purchase',
  digipro: '🔑 DigiPro charge',
  verif: '🤖 Verif charge',
  admin_debit: '👨‍💼 Admin removed',
  admin_reset: '🔄 Wallet reset',
  admin_cancel: '❌ Top-up cancelled',
};
const label = (t) => LABELS[t] || `• ${t}`;

function q(sql, ...a) { try { return db.prepare(sql).all(...a); } catch (_) { return []; } }
function one(sql, ...a) { try { return db.prepare(sql).get(...a); } catch (_) { return null; } }
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** Trigger that logs every balance change. Safe to call many times. */
function ensureLog() {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS balance_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        old_balance REAL, new_balance REAL, delta REAL,
        created_at TEXT DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_balance_log_user ON balance_log(user_id, id);
      CREATE TRIGGER IF NOT EXISTS trg_balance_log AFTER UPDATE OF balance ON users
      WHEN IFNULL(OLD.balance, 0) <> IFNULL(NEW.balance, 0)
      BEGIN
        INSERT INTO balance_log (user_id, old_balance, new_balance, delta)
        VALUES (NEW.telegram_id, OLD.balance, NEW.balance, ROUND(IFNULL(NEW.balance,0) - IFNULL(OLD.balance,0), 6));
      END;
      CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    `);
    return true;
  } catch (_) { return false; }
}

function sumBy(rows, key = 'type') {
  const m = new Map();
  for (const r of rows) {
    const k = r[key];
    const e = m.get(k) || { type: k, label: label(k), count: 0, sum: 0 };
    e.count++; e.sum += Number(r.amount) || 0;
    m.set(k, e);
  }
  return [...m.values()].map((e) => ({ ...e, sum: r2(e.sum) })).sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum));
}

/** Match each logged balance change to the record that explains it. */
function explainLog(userId, txs, walletOrders) {
  const log = q('SELECT * FROM balance_log WHERE user_id = ? ORDER BY id DESC LIMIT 200', userId);
  const t = (s) => Date.parse(String(s || '').replace(' ', 'T') + 'Z') || 0;
  const used = new Set();
  const unexplained = [];
  for (const l of log) {
    const at = t(l.created_at), d = Number(l.delta) || 0;
    const near = (x) => Math.abs(t(x) - at) <= 10000;
    let hit = txs.find((x) => !used.has('t' + x.id) && near(x.created_at) && Math.abs(Number(x.amount) - d) < 0.011);
    if (hit) { used.add('t' + hit.id); continue; }
    if (d < 0) {
      hit = walletOrders.find((o) => !used.has('o' + o.id) && near(o.paid_at || o.created_at) && Math.abs(Number(o.total_price) + d) < 0.011);
      if (hit) { used.add('o' + hit.id); continue; }
    }
    unexplained.push({ at: l.created_at, delta: r2(d), before: r2(l.old_balance), after: r2(l.new_balance) });
  }
  return { logged: log.length, since: log.length ? log[log.length - 1].created_at : null, unexplained };
}

function audit(userId) {
  userId = Number(userId);
  ensureLog();
  const user = one('SELECT * FROM users WHERE telegram_id = ?', userId);
  if (!user) return null;
  const balance = r2(user.balance);

  const txs = q('SELECT * FROM transactions WHERE user_id = ? ORDER BY id', userId);
  const orders = q('SELECT id, total_price, payment_method, status, source, created_at, paid_at FROM orders WHERE user_id = ? ORDER BY id', userId);
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const negTxOrder = new Set(txs.filter((x) => Number(x.amount) < 0 && x.order_id).map((x) => Number(x.order_id)));

  // IN
  const plus = txs.filter((x) => Number(x.amount) > 0);
  const credits = sumBy(plus);
  const creditTotal = r2(plus.reduce((s, x) => s + Number(x.amount), 0));

  // OUT — wallet orders (DigiPro mirrors are counted by their own charge row)
  const walletOrders = orders.filter((o) => WALLET_METHODS.includes(String(o.payment_method || '').toLowerCase())
    && o.source !== 'digipro'
    && (o.paid_at || negTxOrder.has(o.id)));
  const walletSpend = r2(walletOrders.reduce((s, o) => s + Number(o.total_price || 0), 0));
  // OUT — charges with no order (DigiPro, Verif, admin debit, resets, reversals …)
  const looseNeg = txs.filter((x) => Number(x.amount) < 0 && !x.order_id);
  // a negative row tied to an order that is NOT a wallet order (external crypto) moved no wallet money
  const debits = sumBy(looseNeg);
  const debitTotal = r2(looseNeg.reduce((s, x) => s + Math.abs(Number(x.amount)), 0));

  const expected = r2(creditTotal - walletSpend - debitTotal);
  const gap = r2(balance - expected);

  // Timeline: first time the wallet was used vs first time money came in
  const firstCredit = plus[0] || null;
  const firstWallet = walletOrders[0] || null;
  const spentBeforeCredit = firstWallet && (!firstCredit || String(firstWallet.paid_at || firstWallet.created_at) < String(firstCredit.created_at));

  // Evidence tables
  const ev = {
    chain: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM bep20_deposits WHERE user_id = ?`, userId),
    txids: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM used_txids WHERE user_id = ?`, userId),
    cryptobot: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM cryptobot_invoices WHERE user_id = ? AND (credited = 1 OR status = 'paid')`, userId),
    nowpay: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM nowpayments_invoices WHERE telegram_user_id = ? AND credited = 1`, userId),
    intents: one(`SELECT COUNT(*) n, IFNULL(SUM(unique_amount),0) s FROM deposit_intents WHERE user_id = ? AND status = 'claimed'`, userId),
    reviews: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM deposit_reviews WHERE user_id = ?`, userId),
    reversals: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM balance_reversals WHERE user_id = ?`, userId),
    referred: one(`SELECT COUNT(*) n, IFNULL(SUM(reward_paid),0) paid FROM referrals WHERE referrer_id = ?`, userId),
    refundReq: one(`SELECT COUNT(*) n, IFNULL(SUM(amount),0) s FROM refund_requests WHERE user_id = ? AND status IN ('approved','completed','refunded')`, userId),
    refundsTbl: one(`SELECT COUNT(*) n, IFNULL(SUM(refund_amount),0) s FROM refunds WHERE user_id = ?`, userId),
  };
  // Paid wallet orders later cancelled with no refund row → the bulk-cancel path refunds without a ledger entry
  const refundedOrderIds = new Set(plus.filter((x) => x.order_id).map((x) => Number(x.order_id)));
  const cancelledPaid = walletOrders.filter((o) => o.status === 'cancelled' && !refundedOrderIds.has(o.id));
  const cancelledPaidSum = r2(cancelledPaid.reduce((s, o) => s + Number(o.total_price || 0), 0));

  const log = explainLog(userId, txs, walletOrders);

  // Plain-language verdict
  const hints = [];
  if (Math.abs(gap) < 0.05) hints.push('✅ The balance matches the records: every dollar is explained above.');
  else if (gap > 0) {
    if (cancelledPaidSum > 0) hints.push(`↩️ ${cancelledPaid.length} paid wallet order(s) were cancelled (${cancelledPaidSum.toFixed(2)}$) with no refund row — cancelled orders give the money back silently. That explains up to ${Math.min(gap, cancelledPaidSum).toFixed(2)}$.`);
    if (spentBeforeCredit) hints.push(`🕰 The customer paid from the wallet on ${String(firstWallet.paid_at || firstWallet.created_at).slice(0, 16)} BEFORE any recorded top-up — the balance existed before transaction logging (old bot / import / manual DB edit).`);
    if (Number(ev.chain?.s) > 0 || Number(ev.txids?.s) > 0) {
      const chainSum = Math.max(Number(ev.chain?.s) || 0, Number(ev.txids?.s) || 0);
      const depositRows = credits.filter((c) => /deposit|auto_credit/.test(c.type)).reduce((s, c) => s + c.sum, 0);
      if (chainSum - depositRows > 0.05) hints.push(`⛓ Blockchain deposits (${chainSum.toFixed(2)}$) are higher than the top-up rows (${depositRows.toFixed(2)}$): a deposit was credited without a ledger row.`);
    }
    if (log.unexplained.some((u) => u.delta > 0)) hints.push('🚨 The balance log caught increase(s) with NO matching record — see "Unexplained changes". That is a direct change (database edit or an old code path).');
    if (!hints.length) hints.push('❓ No record explains this money. It was most likely set before transaction logging existed, or edited directly in the database. Every change from now on is logged with its time.');
  } else {
    hints.push(`ℹ️ The customer has ${Math.abs(gap).toFixed(2)}$ LESS than the records say — usually purchases that charged the wallet without a ledger row, or a manual debit.`);
  }

  return {
    user: { id: userId, name: user.username ? '@' + user.username : (user.first_name || `User ${userId}`), joined: user.created_at },
    balance, credits, creditTotal, walletOrders: walletOrders.length, walletSpend, debits, debitTotal,
    expected, gap, firstCredit, firstWallet, spentBeforeCredit, evidence: ev,
    cancelledPaid: cancelledPaid.map((o) => ({ id: o.id, total: r2(o.total_price), at: o.paid_at || o.created_at })),
    cancelledPaidSum, log, hints,
    recentCredits: plus.slice(-15).reverse().map((x) => ({ id: x.id, type: x.type, label: label(x.type), amount: r2(x.amount), at: x.created_at, desc: x.description || '', order: x.order_id || null })),
  };
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const $ = (n) => `${(Number(n) || 0).toFixed(2)}$`;

/** Telegram HTML report (kept under 4096 chars). */
function report(a) {
  if (!a) return '❌ User not found';
  const L = [];
  L.push(`🔎 <b>Money source — ${esc(a.user.name)}</b>`);
  L.push(`🆔 <code>${a.user.id}</code> · joined ${esc(String(a.user.joined || '').slice(0, 10))}`);
  L.push(`💰 Balance now: <b>${$(a.balance)}</b>\n`);

  L.push('<b>⬆️ Money IN</b>');
  if (!a.credits.length) L.push('  — none recorded');
  for (const c of a.credits) L.push(`  ${esc(c.label)}: <b>${$(c.sum)}</b> (${c.count})`);
  L.push(`  = <b>${$(a.creditTotal)}</b>\n`);

  L.push('<b>⬇️ Money OUT</b>');
  L.push(`  🛒 Wallet orders: <b>${$(a.walletSpend)}</b> (${a.walletOrders})`);
  for (const d of a.debits) L.push(`  ${esc(d.label)}: <b>${$(Math.abs(d.sum))}</b> (${d.count})`);
  L.push(`  = <b>${$(a.walletSpend + a.debitTotal)}</b>\n`);

  L.push(`🧮 Records say: <b>${$(a.expected)}</b>`);
  L.push(Math.abs(a.gap) < 0.05 ? '✅ Matches the balance' : `${a.gap > 0 ? '⚠️ Unexplained extra' : '⚠️ Missing'}: <b>${$(Math.abs(a.gap))}</b>`);
  L.push('');

  const e = a.evidence, row = (icon, name, o, f = 's') => (o && Number(o.n) > 0) ? `  ${icon} ${name}: ${o.n} · ${$(o[f])}` : null;
  const evl = [
    row('⛓', 'Chain deposits', e.chain), row('🧾', 'Used TxIDs', e.txids), row('🤖', 'CryptoBot paid', e.cryptobot),
    row('🌐', 'NOWPayments', e.nowpay), row('🎯', 'Claimed deposit codes', e.intents), row('🕵️', 'Deposit reviews', e.reviews),
    row('⛔', 'Reversed deposits', e.reversals), row('↩️', 'Refund requests approved', e.refundReq), row('🧷', 'Warranty refunds', e.refundsTbl),
    (e.referred && Number(e.referred.n) > 0) ? `  👥 Invited ${e.referred.n} user(s), ${e.referred.paid} rewarded` : null,
    a.cancelledPaid.length ? `  ❌ Paid wallet orders later cancelled: ${a.cancelledPaid.length} · ${$(a.cancelledPaidSum)} (#${a.cancelledPaid.slice(0, 6).map((o) => o.id).join(', #')})` : null,
  ].filter(Boolean);
  if (evl.length) { L.push('<b>📂 Evidence</b>'); L.push(...evl); L.push(''); }

  L.push('<b>🕰 Timeline</b>');
  L.push(`  First money in: ${a.firstCredit ? `${esc(String(a.firstCredit.created_at).slice(0, 16))} · ${esc(label(a.firstCredit.type))} ${$(a.firstCredit.amount)}` : '—'}`);
  L.push(`  First wallet order: ${a.firstWallet ? `${esc(String(a.firstWallet.paid_at || a.firstWallet.created_at).slice(0, 16))} · #${a.firstWallet.id} ${$(a.firstWallet.total_price)}` : '—'}`);
  L.push('');

  if (a.log.unexplained.length) {
    L.push('<b>🚨 Unexplained changes (balance log)</b>');
    for (const u of a.log.unexplained.slice(0, 8)) L.push(`  ${esc(String(u.at).slice(0, 16))}: ${u.delta > 0 ? '+' : ''}${u.delta.toFixed(2)}$ (${u.before.toFixed(2)} → ${u.after.toFixed(2)})`);
    L.push('');
  } else {
    L.push(`<i>📒 Balance log: ${a.log.logged ? `${a.log.logged} change(s) since ${esc(String(a.log.since).slice(0, 16))}, all explained` : 'on — every change from now on is recorded with its time'}.</i>\n`);
  }

  L.push('<b>💡 Verdict</b>');
  L.push(...a.hints.map(esc));
  let out = L.join('\n');
  if (out.length > 4000) out = out.slice(0, 3990) + '…';
  return out;
}

/** Latest money-in rows (all types), for the Top-Up History screen. */
function recentCreditsText(a, max = 15) {
  if (!a || !a.recentCredits.length) return '— none recorded';
  return a.recentCredits.slice(0, max).map((c, i) =>
    `${i + 1}. ${esc(c.label)} <b>${$(c.amount)}</b> <code>#${c.id}</code>\n   📅 ${esc(String(c.at).slice(0, 16))}${c.desc ? `\n   📝 <i>${esc(c.desc.slice(0, 60))}</i>` : ''}`).join('\n\n');
}

module.exports = { ensureLog, audit, report, recentCreditsText, LABELS };
