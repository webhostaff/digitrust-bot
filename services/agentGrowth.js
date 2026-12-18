'use strict';

/**
 * V167.96 — Dodo AI: the tools that make it a product builder and a sales partner.
 *
 *   product_style        how the shop already writes products (titles, descriptions, prices, icons, photos)
 *   market_prices        what the market charges (Market Scout: channels, groups, bots, private chats)
 *   sales_opportunities  what to do this week to sell more (out-of-stock best sellers, slow products, price gaps…)
 *   generate_product_image   a product picture with OpenAI's image model (shown in the chat, used by propose_product)
 *
 * Read-only, except the generated picture, which is only kept in memory until the owner confirms a product.
 */

const raw = require('../database/db');
const logger = require('../utils/logger');

const clean = (t) => String(t || '').replace(/\[emoji:\d+\]/gi, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const GEN = new Map();   // id → { dataUrl, prompt, at }

function genImage(id) { const g = GEN.get(String(id)); return g ? g.dataUrl : null; }

function register(TOOLS) {
  TOOLS.product_style = {
    description:
      'HOW THIS SHOP WRITES ITS PRODUCTS — call it before writing a new product or a new description. Returns real ' +
      'products (optionally of one category or similar to a name): title pattern, icon, description, warranty, price, ' +
      'delivery, email, photo. Copy the style exactly (same title shape, same emoji bullets, same tone).',
    input: { like: 'optional: a product name or word to find similar products', category: 'optional: category id or name' },
    run: ({ like = '', category = '' } = {}) => {
      let rows = raw.prepare(`SELECT p.id, p.title, p.description, p.warranty, p.price, p.delivery_type, p.requires_email, p.unlimited_stock,
          p.image_file_id, p.instruction, p.sales_count, c.name cat FROM products p LEFT JOIN categories c ON c.id = p.category_id
          WHERE COALESCE(p.is_active,1)=1 ORDER BY COALESCE(p.sales_count,0) DESC, p.id DESC`).all();
      if (category) rows = rows.filter((r) => String(r.cat || '').toLowerCase().includes(String(category).toLowerCase()) || String(r.cat) === String(category));
      const words = String(like || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [];
      if (words.length) {
        const score = (r) => words.filter((w) => clean(r.title).toLowerCase().includes(w)).length;
        const near = rows.filter((r) => score(r) > 0).sort((a, b) => score(b) - score(a));
        rows = [...near, ...rows.filter((r) => !near.includes(r))];
      }
      const ex = rows.slice(0, 8).map((r) => ({
        id: r.id, title: clean(r.title), icon: (String(r.title).match(/\[emoji:(\d+)\]/) || [])[1] || null,
        price: r.price, category: clean(r.cat), warranty: r.warranty || '', delivery: r.unlimited_stock ? 'unlimited' : (r.delivery_type || 'auto'),
        requires_email: !!r.requires_email, has_photo: !!r.image_file_id, sold: r.sales_count || 0,
        description: String(r.description || '').slice(0, 600), instruction: String(r.instruction || '').slice(0, 200),
      }));
      const all = raw.prepare('SELECT title, price FROM products WHERE COALESCE(is_active,1)=1').all();
      const withIcon = all.filter((r) => /\[emoji:\d+\]/.test(r.title)).length;
      const pipes = all.filter((r) => / [|–—-] /.test(clean(r.title))).length;
      return {
        examples: ex,
        habits: {
          products: all.length,
          titles_with_premium_icon: `${withIcon}/${all.length}`,
          titles_with_separators: `${pipes}/${all.length} (e.g. "Name – Duration | Type")`,
          price_range: all.length ? `$${Math.min(...all.map((r) => r.price)).toFixed(2)} – $${Math.max(...all.map((r) => r.price)).toFixed(2)}` : '-',
        },
        rule: 'Same title shape, an icon copied from the closest product (emoji_id), description in the same layout and length. Photo: the owner\'s, a generated one, or image_from a similar product.',
      };
    },
  };

  TOOLS.market_prices = {
    description:
      'What the MARKET charges for something — from Market Scout (the owner\'s Telegram channels, groups, bots and ' +
      'private chats). Use it to price a new product, to check if a price is too high, or to find cheaper sources. ' +
      'Returns the cheapest recent offers with where they were seen, and the shop\'s own prices for the same thing.',
    input: { query: 'what to look for, e.g. "chatgpt plus 1 month"', days: 'look back (default 30)' },
    run: ({ query = '', days = 30 } = {}) => {
      try {
        const an = require('./scout/analyze');
        const r = an.cheapest(String(query), { days: Math.min(120, Number(days) || 30), limit: 15 });
        const words = (String(query).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 6);
        return { query, offers: (r.offers || []).slice(0, 15), yours: an.myPrices(words), note: (r.offers || []).length ? undefined : 'no offer seen — Market Scout may not be linked or nothing matched; try other words' };
      } catch (e) { return { error: `Market Scout unavailable: ${e.message}` }; }
    },
  };

  TOOLS.sales_opportunities = {
    description:
      'WHAT TO DO TO SELL MORE — a ranked list of concrete opportunities from the shop\'s own data: best sellers out of ' +
      'stock, products with demand but low stock, products that stopped selling, price above the market, customers who ' +
      'used to buy and stopped, unanswered support. Turn each into an action (restock, price, post, promo, reply).',
    input: { days: 'window, default 30' },
    run: ({ days = 30 } = {}) => {
      const d = Math.max(7, Math.min(120, Number(days) || 30));
      const out = [];
      const sold = raw.prepare(`SELECT p.id, p.title, p.price, p.stock_quantity, p.unlimited_stock, p.delivery_type, COALESCE(p.is_active,1) active,
          SUM(CASE WHEN o.created_at >= datetime('now', ?) THEN o.quantity ELSE 0 END) n_now,
          SUM(CASE WHEN o.created_at < datetime('now', ?) AND o.created_at >= datetime('now', ?) THEN o.quantity ELSE 0 END) n_before,
          SUM(CASE WHEN o.created_at >= datetime('now', ?) THEN o.total_price ELSE 0 END) rev
        FROM products p LEFT JOIN orders o ON o.product_id = p.id AND o.status IN ('paid','delivered','completed')
        GROUP BY p.id`).all(`-${d} days`, `-${d} days`, `-${2 * d} days`, `-${d} days`);
      for (const p of sold) {
        const title = clean(p.title);
        const stock = p.unlimited_stock ? Infinity : Number(p.stock_quantity || 0);
        const perDay = (p.n_now || 0) / d;
        if (p.active && p.delivery_type !== 'manual' && perDay > 0 && stock <= 0) out.push({ score: 90 + perDay * 10, kind: 'restock', product_id: p.id, title, why: `sold ${p.n_now} in ${d} days but is OUT of stock — every day empty loses ~$${(perDay * p.price).toFixed(2)}` });
        else if (p.active && perDay > 0 && stock < perDay * 5) out.push({ score: 70 + perDay * 5, kind: 'low_stock', product_id: p.id, title, why: `${stock} left ≈ ${(stock / perDay).toFixed(1)} days of sales` });
        if ((p.n_before || 0) >= 5 && (p.n_now || 0) <= (p.n_before || 0) * 0.4) out.push({ score: 55 + (p.n_before || 0), kind: 'slowing', product_id: p.id, title, why: `${p.n_before} sold the ${d} days before, only ${p.n_now || 0} now — price, stock or a post?` });
        if (!p.active && (p.n_before || 0) + (p.n_now || 0) >= 5) out.push({ score: 40, kind: 'hidden_seller', product_id: p.id, title, why: `hidden, but sold ${(p.n_before || 0) + (p.n_now || 0)} recently — bring it back?` });
      }
      try {
        const an = require('./scout/analyze');
        for (const p of sold.filter((x) => x.active && (x.n_now || 0) > 0).sort((a, b) => (b.rev || 0) - (a.rev || 0)).slice(0, 8)) {
          const words = (clean(p.title).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).slice(0, 3);
          const r = an.cheapest(words.join(' '), { days: 21, limit: 10 });
          const best = (r.offers || []).filter((o) => o.price > 0).sort((a, b) => a.price - b.price)[0];
          if (best && best.price < p.price * 0.8) out.push({ score: 60, kind: 'market_cheaper', product_id: p.id, title, why: `market offer at $${best.price} (${best.chat || 'a seller'}) vs your $${p.price} — check it (quality/warranty may differ)` });
        }
      } catch (_) {}
      try {
        const lost = raw.prepare(`SELECT o.user_id, u.username, COUNT(*) n, MAX(o.created_at) last, SUM(o.total_price) spent FROM orders o LEFT JOIN users u ON u.telegram_id=o.user_id
          WHERE o.status IN ('paid','delivered','completed') GROUP BY o.user_id HAVING n >= 3 AND last < datetime('now', ?) ORDER BY spent DESC LIMIT 5`).all(`-${d} days`);
        if (lost.length) out.push({ score: 50, kind: 'win_back', why: `${lost.length} good customers stopped buying (e.g. ${lost.map((x) => x.username ? '@' + x.username : x.user_id).slice(0, 3).join(', ')}) — a personal offer?`, customers: lost });
      } catch (_) {}
      try {
        const n = require('./supportDesk').list({ days: 7 }).filter((c) => c.state !== 'replied').length;
        if (n) out.push({ score: 65, kind: 'support', why: `${n} customer chat(s) waiting for an answer — slow replies lose sales` });
      } catch (_) {}
      return { days: d, opportunities: out.sort((a, b) => b.score - a.score).slice(0, 15).map(({ score, ...r }) => r) };
    },
  };

  TOOLS.profit_report = {
    description:
      'Recalculate PROFIT across the shop using the product cost prices: per product (revenue, cost, profit, margin) ' +
      'and the total, over a window. Uses the real per-order cost when it was recorded at sale, otherwise the ' +
      "product's current cost_price. Flags products with no cost set (profit unknown). Use after editing cost prices.",
    input: { days: 'window, default 30' },
    run: ({ days = 30 } = {}) => {
      const d = Math.max(1, Math.min(365, Number(days) || 30));
      const rows = raw.prepare(`SELECT p.id, p.title, p.price, p.cost_price,
          COUNT(o.id) n, COALESCE(SUM(o.total_price),0) revenue, COALESCE(SUM(o.quantity),0) qty
        FROM products p JOIN orders o ON o.product_id=p.id AND o.status IN ('paid','delivered','completed') AND o.created_at >= datetime('now', ?)
          AND o.user_id NOT IN (SELECT telegram_id FROM users WHERE not_counted=1)
        GROUP BY p.id HAVING n > 0 ORDER BY revenue DESC`).all(`-${d} days`);
      let totRev = 0, totProfit = 0, unknown = 0;
      const per = rows.map((r) => {
        const cost = r.cost_price != null && r.cost_price > 0 ? r.cost_price * r.qty : null;
        const profit = cost != null ? r.revenue - cost : null;
        totRev += r.revenue; if (profit != null) totProfit += profit; else unknown++;
        return { id: r.id, title: clean(r.title), sold: r.qty, revenue: +r.revenue.toFixed(2), cost_each: r.cost_price || null, cost: cost != null ? +cost.toFixed(2) : null, profit: profit != null ? +profit.toFixed(2) : null, margin: profit != null && r.revenue ? +(profit / r.revenue * 100).toFixed(0) : null, cost_set: r.cost_price != null && r.cost_price > 0 };
      });
      return { days: d, total_revenue: +totRev.toFixed(2), total_profit_known: +totProfit.toFixed(2), products_without_cost: unknown, products: per,
        note: unknown ? `${unknown} product(s) have no cost price — set it (propose_product_update {cost_price}) so their profit counts.` : undefined };
    },
  };

  TOOLS.generate_product_image = {
    description:
      'Make a product PICTURE with OpenAI\'s image model (needs the OpenAI key). Describe a clean, premium square ' +
      'cover: the brand/app look and colours, a short headline (e.g. "1 YEAR"), no fake logos of other shops, no text ' +
      'errors. Returns image_ref — pass it to propose_product / propose_product_update as image: "<image_ref>". ' +
      'The picture is shown to the owner in the chat. Ask the owner first if they prefer their own photo.',
    input: { prompt: 'what the picture shows', style: 'optional: e.g. "3D glossy", "flat minimal", "dark neon"' },
    run: async ({ prompt = '', style = '' } = {}) => {
      const key = require('./agentChat').openaiKey ? require('./agentChat').openaiKey() : (process.env.OPENAI_API_KEY || '');
      if (!key) return { error: 'no OpenAI key — add it in the app: AI → ⚙️ Settings' };
      const p = `${String(prompt).slice(0, 900)}. Style: ${style || 'premium, clean, modern product cover for a digital subscription shop'}. Square, centered, high contrast, no watermark.`;
      try {
        const axios = require('axios');
        const r = await axios.post('https://api.openai.com/v1/images/generations',
          { model: process.env.AI_IMAGE_MODEL || 'gpt-image-1', prompt: p, size: '1024x1024', n: 1 },
          { headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, timeout: 120000 });
        const d = (r.data && r.data.data && r.data.data[0]) || {};
        let dataUrl = d.b64_json ? `data:image/png;base64,${d.b64_json}` : null;
        if (!dataUrl && d.url) { const img = await axios.get(d.url, { responseType: 'arraybuffer', timeout: 60000 }); dataUrl = `data:image/png;base64,${Buffer.from(img.data).toString('base64')}`; }
        if (!dataUrl) return { error: 'the image model returned nothing' };
        const id = 'gen' + Math.random().toString(36).slice(2, 8);
        GEN.set(id, { dataUrl, prompt: p, at: Date.now() });
        for (const [k, v] of GEN) if (Date.now() - v.at > 6 * 3600e3) GEN.delete(k);
        return { image_ref: id, __show_image: id, note: 'shown to the owner; use image: "' + id + '" in propose_product' };
      } catch (e) {
        const m = e.response?.data?.error?.message || e.message;
        logger.warn(`[ai] image: ${m}`);
        return { error: `image model: ${m}` };
      }
    },
  };
}

module.exports = { register, genImage };
