# V168.25 — Cut/expired seat renews today: bridge days are FREE (pay the month only)

- 🔄 **A seat whose time has ended (cut by you, or lapsed) now renews from today.** The few "bridge" days up to the cycle's end day are given FREE as a bonus — the customer pays for the full month(s) only, no per-day surcharge. Example: a seat that ended 2026-12-17 renewing on the 18th → 1 month = exactly the monthly price (e.g. $14.00), and it still lands on the shared cycle day (the 20th).
- 💬 The customer message now says so clearly: "Your seat had ended, so this renewal starts today: you get N bonus day(s) free … you pay for the months only."
- ✅ A LIVE seat (still has time left) is unchanged — its bridge days are still priced normally, so nobody gets free time they didn't lose.

# V168.24 — Home: "Yesterday" tab, Custom date range, and day-to-day comparison

- 🗓️ **"Yesterday" tab** on the Home dashboard — its numbers compared with the day before (Yesterday · vs the day before).
- 🆚 **Today vs Yesterday** made explicit: the Today tab now reads "Today · vs yesterday", so the ↑/↓ deltas clearly mean today against yesterday.
- 📅 **Custom date range** — a "Custom" button opens two date pickers (from → to); the range is inclusive and is compared with the equal-length period just before it. Works across all KPIs, the sales chart, top products and payment methods.
- Includes everything from V168.23 (refined professional LIGHT design — not dark; safe paced auto-posting instead of a 66-in-seconds burst).

# V168.23 — Refined (not recoloured) design + SAFE auto-posting (no 66-in-seconds)

- 🎨 **Design elevated, not darkened.** Reverted the all-black theme — the site stays light and clean, but is now more polished and professional: refined typography and heading hierarchy, softer card shadows, rounded pill badges, an accent bar on the active menu item, airier tables with crisp uppercase headers, and a cleaner primary button. The inbox no longer clashes. (The Live Agent map keeps its space look, since it's a visualization.)
- 🛟 **Auto-posting is now safe — never a burst.** Enabling auto-posting no longer fires the whole backlog at once (which would flood-ban the account). Instead:
  - the backlog is **spread out** — about one post every ~8 minutes, starting a few minutes later,
  - only the newest ~40 are kept; older stale ones are skipped,
  - and the sender itself now posts **at most one per tick** as a hard safety cap.
  - The button says so, and a toast confirms "Scheduled N posts · ~1 every 8 min".

# V168.22 — Whole-site dark/neon redesign + fix for posts stuck "waiting"

- 🎨 **The entire dashboard is redesigned**, not just the agent page: a cohesive dark, futuristic theme across every screen — nav, top bar, cards, tables, buttons, chips, tabs, inputs, drawers, the inbox and badges. Glowing active menu item, gradient primary buttons, glassy cards, consistent colours. Nothing moved — it just looks premium now, and stays fast and responsive.
- 🛠 **Why your posts sat for 6 days:** they were queued but each group was in "I approve" mode, so they waited for your OK and never went out (3 sent, 66 waiting). The Live Agent now shows this honestly ("⚠ overdue" on the next-post card) and, on the 📣 Posts tab, a banner: **"66 posts waiting for your OK — [Enable auto-posting]"**. One tap flips every group to auto and turns the posting shift on, so Dodo sends them itself from then on.
- The agent's stat cards and panel keep refreshing every 15s so you can watch the queue drain once auto-posting is on.

# V168.21 — Live Agent: work RESULTS + interactive panel + richer space design

- 📊 **Results, not just scanning.** A row of neon stat cards now shows the real outcomes: Places explored · 📣 Posts published (+ how many this week) · ⏱️ Next post (countdown + which group) · 💡 Ideas found · 💰 Prices tracked · 🧠 Info stored. A mode pill shows "🟢 autopilot · posting · researching".
- 🗂 **Interactive side panel** with three tabs:
  - 📣 Posts — the next scheduled post (with preview + countdown), totals, and the most recent posts it sent,
  - 💡 Ideas — the product/marketing ideas it gathered,
  - 🕒 Activity — the live log of what it did.
- 🖱 **Click any planet** to see its name, type and how many messages were indexed there.
- 🌌 **Richer design**: drifting nebula clouds, a twinkling starfield, a rotating halo around Dodo, glowing orbiting planets, glassmorphism cards — all responsive (reflows to one column + a panel on phone).
- ▶️ "Run now" triggers a pass; everything refreshes every 15s.

# V168.20 — Live Agent dashboard in the MAIN site (futuristic space map)

- 🛰️ New **Live Agent** page, right in the main dashboard's left menu (second item, after Home) — not the separate Dodo AI app. Open it to watch Dodo work in real time.
- 🌌 Space / astronomical design: Dodo is a glowing core at the centre; every Telegram place it discovered orbits around it like a planet (channels, groups, bots, watched competitors — colour-coded, sized by activity), over a twinkling starfield. A probe flies out from Dodo to each place, scans it (pulse), and returns — with a live "🔎 Scanning: …" ticker and neon counters (places explored · info stored · ideas · prices).
- 📱 Fully responsive — fills the screen on desktop and reflows cleanly on phone.
- ▶️ "Run now" triggers an autopilot pass; the map refreshes every 15s and fills in as the agent gathers more.
- It reads the same real data (scout index, watched competitors, ideas, memory) through the main site's own secure API.

# V168.19 — Agent work map (the "spider in the city") + finished the Dodo rename

- 🕸️ New **خريطة العمل (Work map)** view in Dodo AI: Dodo sits at the centre and a live scout travels out along a spider-web to every Telegram place it discovered — channels, groups, bots and the competitors it watches — colour-coded and sized by activity, with a "🔎 exploring: …" ticker and live counters (places discovered · info stored · ideas · prices). It's a real, animated picture of the agent moving through Telegram, gathering and storing everything.
- 🏷 Finished renaming the assistant to **Dodo** everywhere in the app (the page still said "يمان" in the menu, header, chat and hints). The brain already called itself Dodo; now the whole interface matches.
- The map is backed by real data (the scout index, watch list, ideas, memory) and fills in as the agent works; it refreshes every 15s.

# V168.18 — YouTube/TikTok Shorts use the OpenAI key from the website (not Railway)

- ⚠️ Why your Shorts came out plain (template text, simple cover, no voice, no AI images): the OpenAI account has **no credits left** — "You have no credits remaining". That's a billing issue on the OpenAI side, not a bug.
- 🔑 The Shorts generator now uses the **OpenAI key you set on the site** (⚙️) first, env only as a fallback — so you can paste a key that HAS balance (or a different account's key) from the website and images/voice/AI text work again, no Railway needed.
- Fix it either way: add credits at platform.openai.com → Billing, OR set a funded OpenAI key from the site.

# V168.17 — Set the Telegram keys from the website (no more Railway)

- 🔗 In Dodo AI → العمل المستمر (Live work), when the Telegram account isn't linked you now get a form to paste **API ID · API HASH · GRAM_SESSION** right there. They're saved on the server (not Railway) and the agent reconnects immediately — so it can search Telegram and post on its own.
- 🔐 Secrets are write-only from the UI: the page only ever shows whether each key is set and where it came from (app / railway), never the value itself.
- A Railway env var still works as a fallback, but you no longer need it — a key set from the website always wins.
- Combined with the AI/OpenAI key (⚙️) and the 🚀 "Turn on full autonomy" button, everything is now configurable from the site: Dodo thinks, researches, posts and works on its own.

# V168.16 — "Live work" view: see what the agent does on its own + turn on full autonomy

- 🕒 New **العمل المستمر (Live work)** tab in Dodo AI. It shows, in real time (refreshes every 30s):
  - the agent's status — AI brain, Telegram account, autopilot, research shift, auto-posting, image generation (🟢/⚪),
  - **why it's idle** in plain words (e.g. "AI key off", "Telegram not linked", "auto-posting shift off"),
  - a **feed of everything it did on its own** — Telegram research, cheaper sellers found, new groups, posts, ideas, auto-replies,
  - ▶️ run-now, and 🚀 **"Turn on full autonomy"** (one tap: autopilot + Telegram research + auto-posting + autonomous mode).
- ℹ️ Important: the agent already *can* search Telegram like you do (global search for keywords → channels/groups/bots), study competitors, find cheaper suppliers, discover new ad-tolerant groups and post in them, generate images and propose products — these live in its daily **research** and **promotion** shifts. They were simply switched off and invisible. This view switches them on and lets you watch.
- 🖼 Image generation needs the OpenAI key (shown in the status); 🔎 Telegram search/posting needs the linked Telegram account (API_ID / API_HASH / GRAM_SESSION).

# V168.15 — Canva/Autodesk invite: "already a member" → delivered, not-found → invite (hardened)

- ✅ **Already a member → delivered, nothing sent.** The invite automation now detects Canva's "… is already a member of your team" more reliably — including when Canva shows that line away from the typed email — and marks the order delivered without sending a second invite.
- ➕ **Not found → it invites.** A hiccup while searching the member list no longer aborts the order; it falls through and invites the email normally instead of dropping to a manual task.
- (Autodesk already did both; this brings Canva's detection up to the same level.)

If an order still lands as a manual task, check that the product is recognised as Canva/Autodesk (its title or its panel mapping) — tell me the email and I'll trace it.

# V168.14 — Scanner follows the LATEST renewal (old seat + newer manual delivery)

- 🔁 When an email has an old ChatGPT seat that already ended AND a newer **manual** delivery/order, the Scanner now follows whichever reaches furthest into the future — the renewal. Example: misocherie's seat ended 20 Nov, but a 24-day manual plan was delivered 23 Nov, so the account shows **active until 17 Dec**, marked "renewed", instead of the stale "ended / 20 Nov".
- This applies across Bulk check, the Expiry lists (the stale seat is no longer listed to remove) and Lookup (the timeline + status reflect the manual renewal).

# V168.13 — Scanner expiry is now exact PER ORDER (handles a moving end date)

- 🎯 The real bug: for "Time-limited pricing" products you push the end date forward for each new batch. An old order must keep the days **it** paid for — not the product's current end date. mohamed bought a 17-day plan on 30 Nov, so his account ends **17 Dec** — even though the product's end date has since moved to 30 Dec.
- 🧮 The Scanner now recovers each order's real length from **what the customer paid ÷ the price-per-day**, then adds it to the purchase date. So $8.22 ÷ ~$0.48 = 17 days → ends 17 Dec. Marked **(exact)**, with the plan length shown ("30 Nov + 17-day plan").
- Products with a fixed end date but no per-day price still use that date; products with the length in the name still read it; otherwise it falls back to ~30 days.

# V168.12 — Admin can buy paused stock + Auto-Poster "post by itself" in one tap

- 🛒 **Buy stock as admin even when it's paused.** When you (an admin) open a product that shows "⏸ Temporarily unavailable", you now get a working **🛒 Buy stock (admin)** button. The whole purchase goes through normally (wallet, delivery) — the pause only blocks customers, not you. Customers still see the disabled notice.
  - Tip: to keep these self-purchases out of your profit numbers, open your own account in Customers → Profit stats → "Don't count (my own buys)".
- 🤖 **Auto-Poster: one tap to make it post by itself.** In 👥 Groups there's now **"🤖 All groups: Auto (post by itself)"** — it flips every group to auto so posts go out without waiting for your OK (tap again to switch them all back to "I approve"). You can still set each group on its own.

# V168.11 — Exact expiry from the product's end date + Auto-Poster shows your real bot + Scanner sorting

- 🎯 **Exact expiry, not a guess.** For "Time-limited pricing" products (the ones with a fixed end date), the Scanner now reads that **end date straight from the product** — so adith92's "— 15 days" account correctly shows it ends 2026-12-17 (tomorrow), not +30 days. The row is marked **(fixed)** and no longer shows "~".
- 🧮 When there is no fixed end date, it reads the real plan length from the name ("— 15 days" → 15, "1 Month" → 30…) and counts from the activation date. The "— N days" tail is cleaned off the product name shown.
- 🤖 **Auto-Poster shows YOUR bot, not "@bot".** If you never set a store-bot @username, the post now falls back to your real bot's username automatically (e.g. @DigiTrustBot) instead of printing the placeholder "@bot". Set a different one any time in Auto-Poster ⚙️ Settings.
- 🔀 **Bulk check is sortable now.** A "Sort" menu lets you order the result by Status, Days left, End date, Email or Customer — not just the paste order.

# V168.10 — Scanner reads the REAL plan length from the product (15 days ≠ 30)

- 🎯 The estimated expiry now reads the actual number of days **from the product name**: "— 15 days" → 15 days, "1 Month" → 30, "3 months" → 90, "1 year" → 365, "7 days" → 7 (English + Arabic). Before, everything defaulted to ~30 days, so a 15-day account looked like it had 30.
- 🗓 It counts from the **activation date** (the manual delivery) + that plan length → the true expiry. Example: a "— 15 days" account delivered on 02 Dec now ends 17 Dec (tomorrow), not 01 Jan.
- 🏷 The day count shows everywhere: Bulk check and Expiry rows show "📝 manual ~15d", and Lookup shows "activated 2026-12-02 + 15 days".
- Only the word is unknown → it still falls back to ~30 days.

# V168.09 — Scanner now sees emails you delivered manually (+ estimated expiry)

- 🔎 **Every email counts now.** The Scanner used to only know emails that went through the automated ChatGPT-seat flow — so accounts you activated **by hand** showed as "not found" with no dates. It now also reads the **main bot** (orders + manual deliveries) and finds the email even when it is written **inside the delivered text**, not just the email field.
- ⏳ **Estimated expiry + days** for manual subscriptions: when there is no automated seat, the Scanner estimates the end date from the purchase date + the plan length (monthly = ~30 days; it also reads "year / 6 months / 3 months / week" from the product name). These rows are marked **📝 manual / ~** so you know it is an estimate, and the day count finally shows.
- 🔁 **One email, read across your three bots.** Lookup gathers an email's full status from the **main**, **ChatGPT-business** and **private (business)** bots plus support — orders, manual deliveries, seats, complaints and a timeline — in one card, with the estimated expiry on top.
- 📅 Expiry and 📋 Bulk check both include these manual accounts now (estimated ones tagged), so your "to remove" list is complete.

# V168.08 — Cost price in the products list + "don't count" a buyer

- 💵 **Cost price right in the Products list**: each product row now has an editable Cost box — type the purchase price and press Enter, it saves on the spot. The Margin and a new **Profit 30 d** column update live, and a bar at the top shows your total 30-day profit (from your costs) plus how many products still have no cost set.
- 🙈 **A buyer you don't want counted** (your own purchases): open a customer → **Profit stats** → "Don't count (my own buys)". Their orders are then left out of every sales / revenue / profit figure (home KPIs, the chart, per-product sales, and Dodo's profit report). Toggle it back any time.

# V168.07 — Edit list: sold-out products sorted by best-selling

- When you open the product list to **edit / delete / manage stock**, the order is now:
  1. In-stock products first (and pre-order ones count as in stock), kept in your own shop order.
  2. Then the sold-out products — **the most-sold first**, so the popular ones you need to restock are right at the top of that group instead of buried.
- Customers are unaffected: this is only the admin edit list.

# V168.06 — Automation notifications moved out of the main bot

- 🔔 New Notifications page (and a bell in the menu with an unread badge). All the **automation** noise now lands here instead of the main bot:
  • 🔥 Auto-Poster "Ready to post — your OK" — approve or skip right from the card (▶ Post it / 🗑 Skip).
  • 📹 YouTube / TikTok Shorts ("Short #X is on YouTube", upload problems, reconnect notices).
  • 🖼 AI / image-credit errors (e.g. "no credits remaining").
  • 🤖 Autopilot summaries.
- 💰 Sales stay where you want them: orders, wallet top-ups and deliveries still come to the **main bot** as before. Only automation moved.
- Pick where automation goes, any time: on the Notifications page (**App only / Telegram channel / Main bot / Off**) or from the bot:
  • /notifyhere — send them to the current channel/group
  • /notifyapp — in-app Notifications page only (default)
  • /notifymain — back to the main bot (old behaviour)
  • /notifyoff — stop them
- The page polls every 30s and shows the unread count on the bell.

# V168.05 — Autonomous mode + Scanner rebuilt as the Expiry & Renewal Manager

- 🚀 Autonomous mode (Dodo AI → ⚙️): Dodo does EVERYTHING by itself and tells you after — adds products, changes prices & categories, manages stock, adds posting places, writes and posts in your channels & groups (within a daily limit). Each change has ↩ Undo. Only money to customers (credit/refund) and permanent delete still ask. When it is on, Dodo applies instead of asking ("اخدم وحدك" → it just does it).
- 🔎 Scanner rebuilt to match your app — three tabs, all from the shop database:
  • 📅 Expiry: pick a date (or a range), quick chips (yesterday/today/tomorrow/+2/next 7); three stats (in period / to remove / renewed); two lists — To remove (ending, not renewed) and Renewed — each with filter, Copy all, Copy selected, CSV.
  • 📋 Bulk check: paste any list of emails → a table of state, start, end, days left, renewed, order, customer, panel; copy "not found" / "to remove"; CSV.
  • 🔎 Lookup: search any email → its full 360 card (seats, renewals, orders, refunds, customer, complaints, timeline).
- Click any email anywhere in the Scanner to open its full card.

# V168.04 — Expired emails, forgotten bot balances, cost price & profit recalc

- 🔎 Scanner → 📅 Expired & ending emails: ChatGPT accounts whose subscription ended (and was NOT renewed) or ends soon (7/14/30 days), each with its customer, panel, order and renew intent. An email renewed into a later seat is not counted as expired. (The old scanner's "end date" list, in the app.) Dodo tool: ending_emails.
- 💰 Forgotten money: Dodo AI can scan the bots in your Telegram account for leftover wallet balance you topped up and forgot (reads each bot's recent messages for a balance line, many languages; never withdraws). Tool: tg_forgotten_balances. Start-screen chip "💰 Forgotten money in bots".
- 📊 Profit: the product drawer now shows margin, profit/sale and 30-day profit live as you edit the Cost price. New profit_report tool (and "📊 Recalculate profits" chip): per-product and total profit from the cost prices, flagging products with no cost set.

# V168.03 — 🔎 Scanner / Email 360 + copy-image in chats

- New 🔎 Scanner page (and bottom-bar entry): search ANY email (or part of one) → one card with its ChatGPT seats + renewal chain, orders, manual deliveries, refunds, the customer who owns it, every Telegram complaint / delivery mention, a status (active / ending / ended / closed / refunded) and a timeline. "🧠 Ask Dodo AI to handle it" opens the assistant on that account.
- 🛟 Problem / refund scan (last 7–60 days): reads customer messages (support bot, private chats, and the Telegram chats Market Scout synced) for closed / disabled / suspended / lost-access / login / refund complaints — multilingual — each linked to its email, category and confidence, enriched with the real seat/order. (Ported from the uploaded Python scanner; runs live, no separate Python.)
- Dodo AI tools: email_intel (search / full profile) and refund_scan — so the autopilot can triage account problems and prepare replies/refunds.
- Chats: photos now have a ⧉ copy-image button (and ⬇ download, ↗ open); tap a photo for a full-screen view with copy/download. Passwords are never read or shown — emails only.

# V168.02 — Dodo AI: the marketer (posting places, tracking, growth, ideas)

- 📍 Where to post: tg_my_channels (your channels), tg_postable_groups (groups you are in where posting is allowed, with "ads tolerated" from what others post, slow mode, activity), ap_targets (Auto-Poster places + results).
- 📮 Posting: propose_ap_target (add/tune a place in the Auto-Poster: posts/day, hours, auto/approve), propose_ap_post (AI-written post for chosen places at chosen times, different text per place).
- 📊 What works: every Dodo post carries t.me/<bot>?start=src_… — the app shows visitors, new customers, buyers and revenue per group/post (AI → 📊 What works). The promotion shift keeps the winners and tests a new place every few days.
- 📈 Growth: tg_growth_research (ad exchange, shoutouts, giveaways, referral, folders, boosts…) and tg_growth_track (subscribers of followed channels and yours, daily snapshot).
- 💡 Ideas board (AI → 💡 Ideas): 2 new organised ideas a day from the research shift (why, plan, impact, effort); 🚀 starts the work in the chat, ✕ teaches its taste.
- 🏭 tg_sourcing: legal ways to stock a product (wholesale, team/family plans, gift cards, official resellers). Posts about stolen cards, cracked accounts or payment bypass are skipped and only counted as a warning.

# V168.01 — Dodo AI: full product control, bot studies, smart promotion

- Products: hide or delete (propose_product_remove), stock add / remove / set / clear (propose_stock_change; account products: unsold accounts taken out of sale, kept as "removed"). Delete and stock changes always ask, even with full control.
- 🔬 tg_bot_study: walks a bot's menus (never Buy / Top up / Support), reads its catalogue and prices, finds its channels and studies them, guesses its best sellers (sold counters, 🔥 tags, most-viewed posts), its probable sources (same product cheaper elsewhere, same text posted earlier by another channel) and its marketing (referral, bonuses, discounts, giveaways, warranty).
- 🤖 tg_my_bots: the bots in the account. 👁 tg_watch: the competitors Dodo follows.
- 📣 Smart promotion (Dodo AI → ⚙️): every day it studies the followed competitors, then writes N posts for OUR products in our style (imitates what works, never copies or names them) and schedules them at the best hours. "Publish by itself" on → posted automatically (max N a day); off → they wait in 📥 To approve.

# V168.00 — Dodo AI: categories, full control, Telegram researcher

- 🗂 Categories: create, rename, emoji, reorder, hide/show, move products, delete (propose_category). A category can also be set inside a product change.
- 🔓 Full control (Dodo AI → ⚙️): products and categories are changed at once, each with ↩ Undo. Replies to customers, money and deletions still wait for ✅.
- 🔭 Telegram research with the owner's account: tg_search (everything synced), tg_sellers (cheapest seller per product), tg_trends (rising + new products), tg_live_search (all public Telegram), tg_find_channels (channels/groups/bots by keyword), tg_read (a channel's latest posts), tg_channel_study (how a channel posts: hours, format, top posts), tg_bot_explore (open a seller bot, press its buttons — never pays).
- Daily research shift (11:00 by default): trends, new products, cheaper suppliers/bots, posting tips → product cards in 📥 To approve + a short report. 🔭 Research now in ⚙️ or on the start screen.
- It remembers good suppliers, cheap bots and posting tricks, building its market knowledge day after day.

# V167.99 — Smart reply with your OpenAI key, instant reply buttons

- Smart reply (correcting your replies, Telegram support bot + app ✍️) now uses the OpenAI key saved in Dodo AI → ⚙️ (fast models first: gpt-4.1-mini, gpt-4o-mini…).
- Choice in Dodo AI → ⚙️ → "Correcting your replies": ⚡ Auto (OpenAI + Gemini at the same time, the fastest wins) · OpenAI · Gemini (free) · Claude · Off. ▶ Test shows the result and how many seconds it took.
- Support bot: the Smart reply card appears at once (offline fix, buttons work right away) and the AI version replaces it in place a moment later. Buttons answer instantly; the message goes out while the card is tidied.

# V167.98 — Dodo AI: fast, with the whole shop in its head

- SHOP REFERENCE: the whole shop on one page (sales today/7d/30d, every product with price, cost, stock, sold 7d/30d, photo, category; best sellers out of stock; customers waiting with their last message; manual deliveries, refunds, deposits, ChatGPT seats to activate/ending; top customers). Built at start, rebuilt every 5 min and right after a change. Sent with every message → most questions answered with no tool step.
- Speed rules: answer from the reference when it is enough; all needed tools in ONE parallel step; 1–2 steps normally.
- No more "That took too many steps": on the last step tools are switched off and Dodo answers with what it found.

# V167.97 — Dodo AI: ChatGPT-style, autopilot, learns from every ✅ / ✕ / 👎

- ChatGPT-like page: conversations on the left (a drawer on the phone), clean answers with tables, lists, code; 📋 copy · 👍 · 👎 (tell it why) · ↻ try again under every answer; big rounded composer; start screen with ready ideas.
- 🤖 Autopilot: every 3 h (09:00–23:30, changeable) Dodo AI works alone — investigates waiting customers and drafts replies, private chats, the 1–3 actions worth the most money (restock, price vs market, posts). Everything lands in 📥 To approve (kept in the database): ✅ does it (replies editable before sending), ✕ + reason → it remembers.
- It learns from ✅ / ✕ reasons / 👎 reasons and talks like a teammate: checks before answering, prepares instead of explaining, says what each idea is worth, always proposes the next step.

# V167.96 — 🧠 Dodo AI inside the app (Yamen removed)

- New page 🧠 Dodo AI (also in the phone's bottom bar): a chat with the shop's assistant. It builds products (asks what it needs, copies the shop's style, prices from the market, makes or reuses the picture → a card you confirm), digs into customer problems and drafts replies (Send / Open chat / Reject), and finds ways to sell more (restock, prices, posts, win-backs) — you accept or reject, it remembers.
- New tools: product_style, market_prices (Market Scout), sales_opportunities, generate_product_image (OpenAI image model); propose_product can reuse a similar product's photo.
- OpenAI key: AI → ⚙️ (kept on the server, checked before saving, shown masked). Model and daily budget there too. 📚 shows what it learned; you can teach or delete.
- Chats: a 🧠 button drafts the answer for that customer (✅ Send · ✏️ Edit · ✕ Reject).
- Yamen is gone: the separate app now opens Dodo AI; the assistant's name is Dodo everywhere. (KEEP_OLD_AGENT_APP=1 brings the old page back.)

# V167.95 — Autodesk: log in on the server browser

- Autodesk keeps its sign-in inside the page, so cookies alone show "Sign in" (owner's screenshot). New: 🔐 Log in — Autodesk opens on the server's browser, streamed to the phone; sign in once (email, password, code), wait for User Management, tap ✅. Everything is kept (cookies + page storage).
- Telegram /autodesk: 🔐 Log in per panel, ➕ Add a panel (log in). App: Canva · Autodesk → 🔐 Log in / ➕ Add an Autodesk panel (log in).
- The check now stops quickly when the header still says "Sign in".

# V167.94 — Lock when the phone screen locks (Chrome's screen-lock signal)

- The app now listens to the phone's own "screen locked" signal (Idle Detection, Chrome). Chrome asks once ("know when you're actively using this device") — the first time you unlock the app, or Settings → Security → 📱 Lock when the phone screen locks. Allow it: then pressing the power button locks the app at once.
- The sleep detection stays as a second safety.

# V167.93 — Autodesk cookies accepted

- Autodesk sign-in goes through accounts.autodesk.com: paste the export of manage.autodesk.com AND of accounts.autodesk.com one after the other (they are merged).
- The check waits for Autodesk's redirects (up to 45 s) instead of giving up.
- If the check still fails, the cookies are kept (🔄 Check later) and a photo of what Autodesk opened is sent to you on Telegram, with the list of sites the cookies came from.

# V167.92 — Lock only on screen lock; Canva & Autodesk on by themselves

- App lock: only when the phone screen is locked / the device sleeps (or 🔒). Switching apps, closing and re-opening the app soon after no longer asks the code. Re-opened after more than 10 min away (the phone usually slept) → code asked (DASH_AWAY_LOCK_MIN to change).
- Canva and Autodesk automation are on without any Railway variable (CANVA_AUTOMATION=0 / AUTODESK_AUTOMATION=0 turn them off).

# V167.91 — Autodesk auto-invites, Canva panels by cookies, in-stock products first

- 🅰️ Autodesk: paid orders of Autodesk products (Autodesk/AutoCAD/3ds Max… in the name, or /autodeskproduct <id>) are invited by themselves on manage.autodesk.com: Invite users → any name → email → every product ticked → Send invite → Autodesk's confirmation. Already in the team → delivered as confirmed. No seats → next panel. Panels are Autodesk admin accounts logged in with cookies (Telegram /autodesk or the app's Canva · Autodesk page). On with AUTODESK_AUTOMATION=1 (or with CANVA_AUTOMATION=1).
- 🎨 Canva: "🍪 New panel for this product (cookies)" and a 🍪 button per panel (Telegram /canva and the app). The 50-person limit is unchanged.
- Admin → Edit product: products in stock come first.

# V167.90 — Canva: "already a member" + panels per product

- When Canva's invite window says "<email> is already a member of your team", the order is delivered as confirmed (no second invite, no manual task). "Already invited" → the existing invite is reused.
- Each Canva product can have its own panels (its own Canva team). It invites ONLY there, and the next of its panels when one is full. Products without panels use the shared panels (the ones no product took).
- A product listed by hand (/canvaproduct <id>) is automatic even without "Canva" in its name.
- Set it in Telegram (/canva → 🛒 product) or in the app (new 🎨 Canva page). "🔐 New Canva account for this product" makes a panel for that product only.

# V167.89 — ChatGPT Business admin in the app (like the bot's /admin)

- New tab 🛠 Admin: the same buttons as the bot's admin panel — to activate, ending today / tomorrow / 3 / 7 days / other day, paid renewals, email & late requests, add a seat, change email / dates / panel, check renewals, move a day, renewals board, prices.
- New tab 🧹 Old orders: waiting orders older than 7/14/30/60/90 days (or all). Select → Remove (off every list here AND in the bot, customer not told, no refund, kept in history as cancelled) or Cancel + refund (customer told).
- "To activate" rows have a 🗑; the seat card has 🖥 Panel and 🗑 Remove.

# V167.88 — Dodo, old photos, answer any time

- The app is now called **Dodo** (APP_NAME in Railway can change it).
- Private chats: photos/files received BEFORE V167.86 now open too, fetched through your own Telegram account (API_ID / API_HASH / GRAM_SESSION).
- "PEER_ID_INVALID": the bot may answer a private chat only within 24 h of the customer's last message. Past that, Dodo now sends from your own account automatically, so you can answer any time.
- Date labels in a chat no longer pile on top of each other.

# V167.87 — App lock only when the screen turns off

- Switching to another app, opening a photo, picking a file or going back to Telegram no longer locks the app.
- It locks when the phone screen turns off / the phone or PC goes to sleep, and when the app is fully closed and opened again.
- The "lock after no use" timer is now OFF (Settings › Security can turn it back on).

# V167.86 — Photos in private chats + phone-first app

- Private (Business) chats now keep photos, voice notes, videos, files and stickers: the app shows the photo, plays the voice/video, opens the file. You can also send photos/files from the app.
- Messages received BEFORE this update were stored as text only, so they show "from before the update — open it in Telegram".
- Phone: nothing wider than the screen anymore. Tables become clean cards, tabs scroll sideways, forms wrap.
- WhatsApp-style bottom bar (Chats · Seats · Orders · Products · More). "More" opens a grid with every section + Lock + Log out. 🔒 button in the top bar.

# V167.85 — Shopify-style products, real premium emoji, 🤖 ChatGPT Business panel

- Product names show the real Telegram premium emoji (the bot fetches the emoji picture; animated ones as their still image), never "[emoji:5312…]" — in products, orders, customers, home.
- Products page redesigned (Shopify style): photo thumbnails, status pills (Active / Paused / Archived), inventory in words (2 in stock / Out of stock / Unlimited), tabs, search; on the phone a clean list.
- 🤖 ChatGPT Business (menu): Overview (active, to activate, paid early, ending today / tomorrow / 7 days, price, sales 30 d) · To activate (✅ Activate in one tap) · Seats (Active / Ending ≤ 7 days / Waiting / Ended / All, search) · Renewals board (paid, said yes, no answer, won't renew) · Requests (email change: approve / refuse; late renewal: agree / refuse) · Prices (shop monthly price, custom price per customer).

# V167.84 — 🔒 app lock

- The app starts LOCKED every time it is opened or reloaded, and locks again when the screen turns off / the app or tab goes to the background / the browser is closed, and after N minutes without a touch (⚙️ Settings → 🔒 App lock: 1 min … 1 h, default 5). The server enforces it too (every API answers 423 while locked; no request for idle + 2 min = locked).
- The dashboard code unlocks; ANY other code opens the Snake game (/admin/play) — nothing says it was wrong. 5 wrong codes on a locked app sign that browser out and the owner is told in Telegram; 8 wrong codes from one address → only Snake there for a while.
- The code is never saved: no password field and no form anywhere (masked with dots), autocomplete off; the page is not cached.
- Settings: lock delay, 🔒 Lock now, change the code (current + new; every other browser signed out).

# V167.83 — 📱 the app, stage 3: suppliers & Shorts

- 🔌 Suppliers page: cards (balance, linked, last 24 h, on/off switch, last error) · + Add supplier (Canboso / Excalibur / PremiumAsset / any site — API type detected, key stored on the server and shown masked) · per supplier:
  - 📦 Their products: search, in-stock filter, refresh · **Import** (full name + description, supplier name removed, their picture, selling price +30% / +0.5 / 2.50 with live margin, category, 🚚 dropship, announced when in stock) · **Link** to one of your products.
  - 🔗 Linked: dropship / auto-refill switches, selling price rule, min / refill to / max per day, 🛒 buy now into stock, unlink.
  - 🧾 Purchases · ⚙️ Settings: name, on/off, stock buffer, words to hide, 🧪 test, 🔑 new key, delete.
- 📺 Marketing → Shorts: connect / disconnect YouTube, 🧪 test short, 🚀 publish now, 🌟 Gemini spotlight, 🩺 check; every setting (daily on/off, times, spotlight time, publish or wait for ✅, privacy, language, products per short, AI images, quality, thumbnail, style, nasheed + volume, voice-over, logo, TikTok on/off + mode).

# V167.82 — 📱 the app, stage 2 (WhatsApp-style)

- 💬 Inbox redesigned like WhatsApp: avatars, green unread badges, ✓✓, day separators, beige chat background, bubbles; All / Unread / Waiting filters; search.
  - 📷 Photos & files: shown in the chat (Support + My Telegram), 📎 send a photo or a file (caption = what is typed).
  - ⚡ Quick replies: type / or tap ⚡ (edit them in ⚙️ Settings).
  - ✍️ Smart reply: tap a version to send it, right-click / long-press to edit it.
  - ⓘ Customer panel (PC, right side; phone, sheet): wallet, orders, spent, ChatGPT seats — one tap opens the seat or the order.
  - Enter sends on PC (Shift+Enter = new line); refresh every 6 s; alerts on the device.
- 📱 Phone: bottom tab bar (Chats · Seats · Orders · Products · More) with badges; an open chat is full-screen; drawers are full-screen sheets.
- 💵 Payments → Deposits to review: ✅ Credit / Reject (same checks as the bot: TxID replay guard, customer told).
- 🏷 Products → + New product: photo, name, price, cost, category, description, warranty, email, stock, announce.
- 📣 Broadcast: channel + group, or every customer of the bot (background, progress bar).
- ⚙️ Settings: night mode (on/off, hours, message), quick replies, Shorts on/off, TikTok on/off, suppliers on/off, smart-reply status.

# V167.81 — 📱 the dashboard becomes the app (stage 1)

- 💬 **Inbox** (replaces the read-only Support page): Support bot · Private chats (Telegram Business) · My Telegram (your own account through the Auto-Poster login — reply as yourself, opening a chat marks it read). Two panes on PC, one on the phone; ✍️ smart reply (Send improved / other wording / edit); Ctrl+Enter sends; refreshes every 9 s; unread counts in the menu and the tab title; 🔔 browser alerts.
- 🤖 **ChatGPT seats**: tap a seat (or search order # / email / @username) → Activate & tell the customer · Change email (+ invite bot) · Change dates (+30/+7/+1/−1, tell the customer) · Cancel (+ refund to wallet). Same code as the Telegram buttons (cards repainted, customer messages identical).
- 📦 **Orders**: refund to wallet / cancel (customer told); a seat order opens its seat.
- 💰 **Customers**: add / remove wallet balance with a reason (ledger row + customer told), 🔎 Money source, 💬 Messages.
- 🏷 **Products**: tap a product → price, cost, name, visible, paused; ➕ add stock (one per line, supplier, cost) → pre-orders filled, stock alerts, channel & group announcement, back-in-stock subscribers told.

# V167.80 — email change: the new email takes the old one's place everywhere

- After /setemail or an approved email request, the seat's ORDER CARD is redrawn with the new email (green ACTIVATED card with ✏️ Change dates / 🖥 Change panel for an active seat, its usual buttons otherwise), with a line "Email changed on dd/mm hh:mm: old → new". The old stored card is repainted and a fresh copy is sent under the report (later changes edit that copy).
- The order, manual delivery and pre-order rows of the seat (and of its pending renewal) always take the new email, whatever the old row said.

# V167.79 — 🔭 Market Scout (dashboard)

- New dashboard page **🔭 Market Scout**. It reads every channel, group, bot and private chat of your Telegram account with the Auto-Poster login (API_ID / API_HASH / GRAM_SESSION) — read-only, never sends, never marks as read — and indexes the messages (full-text, Arabic + English).
  - ✨ Ask: a question in any language → searches the index + Telegram's live global search → AI answer (free Gemini first) with numbered sources linked to the messages, plus the cheapest offers found and your own price.
  - 💸 Cheapest: price finder per product (reads $, USDT, €, TND; bot buttons too) with your margin.
  - 💡 Ideas: opportunities (cheaper than you sell / products you don't sell yet), trending products (3 days vs 2 weeks), brand-new names, new methods posted this week.
  - 🔎 Search: every message, filters by chat type, date, price, sort by best / newest / cheapest.
  - 📚 Chats: turn any chat off; channels / groups / bots / private chats can each be switched off.
- Sync every 30 min (first pass 1.5 min after boot): last 200 messages / 30 days per new chat, then only new ones; one chat every 1.2 s, FloodWait respected. Messages older than 120 days are removed.

# V167.78 — fast smart reply

- Gemini: "thinking" turned off (a one-line rewrite does not need it — it made answers take 15 s+), Flash-Lite tried first, a busy/slow model hands over to the next one at once, 8 s per call.
- The whole AI rewrite has 10 s (REPLY_AI_BUDGET_MS); after that the offline fix is shown instead of waiting.
- 🏆 My Rank button handler added (log: "Unhandled callback: menu_ranks").

# V167.77 — smart replies use the free Gemini FIRST when GEMINI_API_KEY is set (OpenAI/Claude only as backup). REPLY_AI_PROVIDER to change.

# V167.76 — smart reply with a FREE AI

- ✍️ Smart reply tries every AI that has a key, in order: Claude → OpenAI → **Gemini (free key from aistudio.google.com)**. One without credit is skipped for 30 min (Gemini free limit: 2 min) and the next one answers.
- No AI answered → offline fix + free **LanguageTool** grammar check (no key) — "those account" → "those accounts" …
- Card shows who wrote it: "🤖 Gemini (free)", "📝 grammar check".
- New env: GEMINI_API_KEY, REPLY_GEMINI_MODEL, LANGUAGETOOL_OFF.

# V167.75 — smart reply works better without AI credit

- ✍️ Offline engine: a draft typed in CAPITALS becomes sentence case (USDT, BEP20, ID… and ChatGPT, Gemini, Canva… keep their spelling); "its an/a/the/automatic…" → "it's"; a/an fixed; "…? bro" → "…, bro?"; new shorthand: autosyste → automated system, acc → account, sub → subscription, gogle → Google, sena → send …
- The Smart reply card says why the AI did not rewrite ("⚠️ AI rewrite off — no AI credit left …"), so you know when only spelling was fixed.
- A "no credit" answer no longer makes the bot skip to the next model forever.

# V167.74 — night answer in English only

# V167.73 — friendlier night answer

- 🌙 The automatic night answer is warmer (thanks, opening hours, "you will be the first one we answer", DIGITRUST Support signature), in English + Arabic, and shows hours as GMT+1 instead of "Tunis time". Custom hours (/nighthours) are filled in automatically.

# V167.72 — 🌙 support night mode · shorts without AI credit

- 🌙 Support bot, 00:00 → 08:00 Tunis time: a customer who writes gets ONE automatic answer per night (Arabic + English), his message stays UNREAD in the inbox and the staff are not pinged; when the night ends the staff get one "🌅 N customers wrote during the night" message with 📥 Open inbox. Console: 🌙 Night mode ON/OFF, 👁 See the night answer; /nightmsg <text> (or reset), /nighthours 00:00-08:00.
- 🎬 Shorts keep being published when OpenAI has no credit: the shop's own product photos (blurred, darkened, a bit of zoom per scene) are the backgrounds, with the sharp product picture on top. No emoji codes anywhere (V167.71).

# V167.71 — clean YouTube shorts

- Shop titles carry Telegram premium-emoji markers ("[emoji:5312…]GEMINI PRO"). The shorts used them raw: on the video, in the YouTube title and description. They are now stripped everywhere (product title/description/warranty, AI text, on-video text, tags).
- 📺 YouTube Shorts menu: "🧹 N short(s) with raw [emoji:…] text" → ✏️ Fix titles (videos.update) or 🗑 Delete them (videos.delete).

# V167.70 — email change reaches the right invite bot

- 📧 Email change (/setemail and approved customer requests): the whitelist update was sent only to the MAIN invite bot, so a seat on a panel of another invite bot (e.g. panel-18) got "the invite bot has no panel". Now every invite bot is asked (the one that owns the panel first).
- If the seat's saved panel exists on no bot, its cycle's panel is used and saved on the seat; if that fails too, the message gets a 🖥 Change panel button.
- The order's email now follows the change even when it had spaces/capitals or was empty; an open late-renewal request follows too.

# V167.69 — 🔎 Money source (built on V167.67; the V167.68 speed changes are NOT included)

- Admin → user → **🔎 Money source**: every dollar IN (all transaction types, incl. Yamen auto-credits), every dollar OUT (wallet orders, DigiPro/Verif charges, admin debits), balance the records predict vs the real balance → the unexplained gap, evidence tables (chain deposits, TxIDs, CryptoBot, NOWPayments, deposit codes, reviews, reversals, referrals, refunds, paid orders later cancelled), timeline and a plain verdict.
- **Fix**: 💳 Top-Up History read only the last 20 transactions → customers with many purchases showed "No top-ups found". It now reads all money-in rows and includes Yamen auto-credits.
- **New balance_log**: a SQLite trigger records every balance change (old → new, time), whatever code or person made it. Money source matches each change to its record and flags the ones with none.

# V167.67 — 🔌 Third supplier type: Reseller API (premiumasset.in)

- New API type **reseller** (`/api/public/reseller/{me, products, orders}`, `Authorization: Bearer <key>`): products `product_id, name, price_usd, stock, status`; order `POST /orders {product_id, quantity}` → `order_id, status, keys[], balance_after`; history `GET /orders?limit=20`. ➕ Add a supplier → **premiumasset.in (Reseller API)**, or detected automatically from any site.
- For every supplier type: a product whose status is not active (inactive, disabled…) counts as 0 in stock; **error codes** are translated (invalid_api_key, revoked_api_key, insufficient_balance, insufficient_stock, product_unavailable, order_failed) and a refused/revoked key pauses that supplier 2 min.
- **Late items**: when an order is accepted but its items are not in the answer yet (e.g. status "processing"), the bot reads the order again (3 tries, 4 s apart — Excalibur via /order/{id}, others via their order history) before deciding; only then does it fall back to 🧐 review.
- The other suppliers (canboso, Excalibur) are unchanged and work side by side.
- Test with premiumasset's documented behaviour. All 88 pass.

---

# V167.66 — 🔌 Suppliers: several API types · Excalibur Shop Bot (arrsnetworkzone.in)

- The supplier platform now speaks several API types (`client.KINDS`), one per supplier link:
  - **Telegram buyer API** (canboso…): /api/v2/telegram-buyer/{balance, products, orders, purchase}, fields product_id/quantity.
  - **Excalibur Shop Bot API (v1)** (arrsnetworkzone.in): /api/v1/{me, products, orders, order}, header X-API-Key only, fields service_id/quantity; reads `wallet_balance`, `services[]` (service_id, name, price, stock), the order's `products[]` codes, `total_cost`, `new_balance`, `{"error": …}`.
- ➕ Add a supplier: canboso.com · **arrsnetworkzone.in (Excalibur)** · or **another site, detected automatically** (the bot tries each API type's cheapest call; if none answers, you pick the type).
- Each supplier is paced under its rate limit (Excalibur: 3 requests/second → ≥ 400 ms apart).
- **🧱 Stock buffer** per supplier: subtracts the stock the supplier keeps back from API buyers ("API purchases only above 100") everywhere — shown stock and dropship.
- The supplier page shows its API type and buffer. Everything else (import, dropship, price rules, hidden supplier, announcements) works the same for both types.
- Test with Excalibur's documented answers end to end. All 87 pass.

---

# V167.65 — 📺 Shorts that can get views: study, clickable route, retention

Why the shorts had ~0 views (public): Shorts description/comment links are not clickable (since Aug 2023); a silent 16 s template slideshow 6 times a day is the kind of repetitive, template content YouTube describes as inauthentic and viewers swipe away; titles/thumbnails matter little in the Shorts feed.
- **📊 Study what works** (`services/ytShorts/research.js`): for each product phrase (e.g. "chatgpt plus"), the most-viewed Shorts of the last 90 days (search order=viewCount, videoDuration=short, then their real views and length; videos over 3 min dropped). Report: top titles with views, median views, typical length, and what the winners share (title length, numbers, price/free, questions, emoji, CAPS, frequent words). Cached 3 days (one study = 100 of 10,000 daily API units). The best titles go to the AI as models for every new short (style, never copied).
- **📈 My shorts**: live views, likes, comments of the last 15 shorts; warns when more than 2 a day.
- **Clickable route**: the call to action becomes "LINK ON MY CHANNEL"; description and comment give the Telegram @handle to search and point to the channel's link; Setup guide step 9: add the bot link in YouTube Studio → Customization → Basic info → Links.
- **Retention**: shorts are 12 s (2.4 s per scene, `YT_SCENE_SEC`); **🎙 AI voice-over** (OpenAI TTS, adaptive like the images; `YT_TTS_MODEL`, `YT_TTS_VOICE`) says the hook, product, price, a benefit and where to order; a nasheed plays quietly under it.
- Tests: study, models in the prompt, voice audible, 12 s, live stats. All 86 pass.

---

# V167.64 — ChatGPT Business bot: seat lists that work for big customers · quick buttons · bulk e-mails

**Why "🔄 Renew my seat" only showed old seats**: seats came back sorted by end date OLDEST first, and seats that ended months ago are still "active" in the table — they filled the list (shown as "ends today"), the new ones were never reached, and one button per seat went past Telegram's limit for big customers.
- `services/cgbSeatView.js`: each seat is ⏰ ending soon (≤ 7 days) · 🟢 running · ⏳ waiting · 🔴 ended; ended seats say "ended N days ago".
- **Main menu**: counts line (🟠 ending soon · 🟢 running · ⏳ waiting · 🔴 ended) and the most useful seats first.
- **🔄 Renew / 📋 My seats**: tabs ⏰ Soon · 🟢 All · 🆕 Newest · 🔴 Ended, 8 per page with ◀ ▶, and **🔍 Search an email** (part of an email, several at once).
- **Quick buttons** under the chat (sent once per customer at /start): 🔄 Renew · ✨ Buy a seat · 📋 My seats · 🔍 Find an email; the owner also keeps 📋 Pending orders.
- **Admin · 📧 Find emails · move panel** (admin panel): paste up to 300 emails → each seat with customer, panel, end and order, plus the emails not found → 🖥 Move all to another panel (one confirmation; with or without the invite bot). Each seat goes through the same safe move as 🖥 Change panel (panel name the customer sees, whitelist of the old and new panel); seats already there are skipped; a summary at the end.
- Tests: `tests/cgbSeats.test.js` (real bot code, a reseller with 36 seats). All 85 pass.

---

# V167.63 — 🖼 AI images: no more "Unknown parameter: 'response_format'"

- The fallback to dall-e-3 sent `response_format`, which OpenAI now refuses — so when gpt-image-1 was refused, every image failed. `response_format` is no longer sent to any image model (both base64 and URL answers are read).
- **Adaptive requests**: when OpenAI answers "Unknown parameter: 'x'" (or refuses a size or quality), that field is dropped / changed and the same model is tried again (up to 3 times).
- **Models found on your account**: the bot asks OpenAI which image models your key can use (/v1/models, cached 6 h; a failed lookup is retried after 10 min) and tries them after your pinned ones (`YT_IMAGE_MODEL`, comma-separated) and gpt-image-1.
- **Every error is shown**: when all models fail, the message lists each model and what OpenAI answered (e.g. "gpt-image-1: organization must be verified · dall-e-3: …"). A billing/credits error stops at once (no other model can work).
- 🩺 Check now does a real small image through the same path as the shorts and lists the image models on your account. The poster (with the product logo) uses the same adaptive path.
- Test added; all 81 pass.

---

# V167.62 — 🤖 Hiding the supplier automatically

- **🤖 Auto-hide @/t.me** (per supplier, ON by default): every Telegram @handle and t.me / telegram.me link is removed from delivered items, imported names and descriptions — no list to type. E-mail addresses are never touched.
- **Websites found automatically**: when their product list is loaded, every website in their names/descriptions that is not decided yet is listed in ONE message with a button per site — 🙈 Hide (the supplier's own site: removed for customers) or ✅ Keep (the customer needs it, e.g. where the product is activated). Each site is asked once. Well-known sites (google.com, chatgpt.com, canva.com, …) are never asked and never hidden.
- Hiding a site also hides its base name (shopx.vn → shopx) and removes full links to it (https://shopx.vn/help). More filler lines are dropped ("Visit now").
- Tests: automatic handle/t.me removal, switch OFF, website questions once, hide/keep applied. All 80 pass.

---

# V167.61 — 🙈 Suppliers are never shown to customers

`services/suppliers/mask.js`. Hidden words per supplier = its name in the panel + its website (canboso.com, canboso) + the owner's list (🙈 Hidden words: their bot @handle, brand, support, other sites).
- **Every purchased item** is cleaned before it enters my stock: links, t.me links, @handles and words containing a hidden word are removed; a line left empty or with only filler ("Support:", "Contact for help", "Use at:") is dropped. E-mail addresses and the account itself are never changed (an account must keep working).
- **Import**: the name and description are cleaned the same way (the confirmation says how many mentions were removed); new button **⬇️ Import WITHOUT their picture** (a picture can carry their logo).
- **🙈 Clean my product text** on a linked product cleans a product imported before this version.
- Announcements use the cleaned product texts. The supplier name stays visible only in admin screens.
- Tests: delivered account with their support handle, brand and link → only the account reaches the customer; import name/description cleaned, own words hidden, picture skipped. All 79 pass.

---

# V167.60 — 🔍 Supplier product list: search, filter, clearer

- 📦 Their products: **🔍 Search** (words from the name or description, all must match), **🟢 In stock only** filter, available products first then A→Z, 8 per page, numbered lines with 🟢/🔴/🔗, price and stock on their own line, products already in my shop marked with their name there. **🔄 Reload** refreshes from the supplier; the search and filter stay until ✖ Clear search.
- Product card: the API price is labelled "(API)", the number of promotions is shown, and **🔎 Raw** shows that product's exact answer from the supplier (to compare with the price seen in their own bot).
- Tests: search/filter test added. All 78 pass.

---

# V167.59 — 🔌 Suppliers: canboso's real format

From canboso's real answers (🧪 Test):
- `products[].price` is an object `{amount, currency, text}` → the price is now read from `amount` (before: no price).
- the stock is `availability.available` → now read (before: not found, so a dropship product would have shown 50 in stock even when the supplier had 0). A supplier giving no stock information at all now shows 5 (was 50).
- `productId` (hex), `name`, `description`, `productType` read. Balance `{balance, balanceUsd}` read.
- Regression test with the exact JSON. All 77 tests pass.

---

# V167.58 — ⬇️ Import supplier products · 📣 announce in channel + group

- 📦 Their products → tap one → **full card** (full name, price, stock, full description, picture) → **⬇️ Import into my shop** → your selling price (`2.50` · `+0.5` · `+30%`) → category → created with the supplier's **full name, full description and picture** (Telegram photo), in 🚚 dropship mode with the price rule, stock synced (their stock, limited to what the supplier wallet pays). Importing the same supplier product twice is refused. 🔗 Link to one of my products is still there.
- **Announcements** in the updates channel and group, with the shop's own texts, photo and "🛒 Buy now" button, and the shop's own switches (product / stock notifications):
  - new product at import (when in stock);
  - back in stock (0 → more) after a sync, at most once per 6 h per product;
  - restock after 🛒 Buy now / 🤖 auto restock;
  - price drop when the supplier lowers its price and the margin rule follows, at most once per 24 h.
  Never for a customer's own dropship purchase. Announcements run in the background (a sale is never slowed down).
- Tests: 2 new (import end to end with announcement; back-in-stock once + price drop). All 76 pass.

---

# V167.57 — 💵 Selling price rules for supplier products

/admin → 🔌 Suppliers → supplier → linked product → **💵 My price**, then send:
- `2.50` fixed price · `+0.5` their price + $0.50 · `+30%` their price + 30 % · `off` no rule.
- Margin rules follow the supplier: when their price changes (checked every 5 min), my price is recomputed and the owner is told ("1.56 → 1.95"). A price below theirs is refused when typed, and never set by a margin rule.
- Works for dropship and normal (restock) links. The product's own price in Edit product is what the rule writes; bulk tiers are not touched.
- Test added; all 74 pass.

---

# V167.56 — 🚚 Dropshipping from suppliers

- A product link can be in **🚚 Dropship** mode (/admin → 🔌 Suppliers → supplier → linked product → 🚚 Dropship: ON). No stock needed: the product is on sale, and when a customer buys, the bot buys exactly the missing quantity from the supplier at that moment, puts it in stock, and the shop's normal delivery gives it to the customer (same messages, same history, supplier cost recorded for profit).
- **Shown stock** = items I hold + what the supplier has that my supplier wallet can pay; synced every 5 min (one /products call per supplier), after each sale, and with 🔄. A product the supplier stops selling shows 0.
- Works for every way to buy: wallet, TxID/Binance, CryptoBot, the public API (v2) and the reseller API (v1, via a middleware before its delivery).
- If the supplier purchase fails: the shop's usual out-of-stock path (wallet payments are not charged) + an alert to the owner with the order number. One supplier purchase at a time per product (queue): two buyers at the same second each get their own items. Items bought for a customer never go to pre-orders.
- The panel shows the margin per item (my price − their price) and warns when it is negative. Dropship turns automatic restock off for that product.
- Log: no more "Unhandled callback" warnings for the add-on modules' buttons (ap_, yt_, sup_, dash_) — they were harmless.
- Tests: 5 new in `tests/suppliers.test.js` (stock shown, wallet sale end to end, supplier failure → not charged, two buyers at once, reseller API). All 73 pass.

---

# V167.55 — 🖥 Dashboard: Customers no longer hangs (and the bot no longer freezes)

- Why Customers stayed grey: for every customer the query re-read the whole orders table (orders had no index on customer, product, date or status). On a real-size shop it took 15 s+ — and SQLite calls block Node, so the bot froze meanwhile.
- New indexes (created at start, idempotent): orders(user_id), orders(product_id), orders(created_at), orders(status, created_at), product_items(order_id), transactions(user_id), transactions(type, created_at), transactions(order_id), users(created_at). They also speed up the bot's own order lookups.
- Customers, Products and the Home cost now read the orders once (grouped), not once per row. Measured on 15 000 customers / 36 000 orders: Customers 14.7 s → 0.04 s, Home 5.4 s → 0.06 s.
- Home cached 30 s. A request that takes over 25 s now shows a message instead of an endless grey block.
- Test: speed test on a big dataset. All 68 tests pass.

---

# V167.54 — 🖥 Dashboard: your own password · phone app · 🐍 game password

- **Passwords you choose** (bot: /dashboard → 🔑 Dashboard password, 🐍 Game password). Your message is deleted at once; only scrypt hashes are stored; the two passwords can never be the same; a new dashboard password signs every browser out.
- **Lock screen** (`/admin`, and the start screen of the phone app): one field.
  - dashboard password → the dashboard (7-day session, owner told in Telegram);
  - game password → a Snake game, with **no access of any kind** (no cookie, no data);
  - wrong password → refused. 8 wrong tries from one address → 10 min wait for that address; 20 wrong tries overall → password sign-in paused 15 min (owner told).
  - The one-time Telegram link still works as a backup.
- **Phone app (PWA)**: manifest, service worker, icons. Android Chrome: ⋮ → Install app · iPhone Safari: Share → Add to Home Screen. Opens full screen on the lock screen.
- **🎭 App look**: "Admin" (D icon, "DIGITRUST Admin") or "Snake game" (snake icon, named "Snake", no mention of the dashboard anywhere on the lock screen). Choose before installing.
- Snake: swipe or arrows, starts on the first move, speeds up, best score kept on the phone.
- Tests: 4 new in `tests/dashboard.test.js` (passwords from Telegram, decoy gives no session, limits, manifest/icons/look). All 67 pass.

---

# V167.53 — 🖥 Admin dashboard on the website (Shopify-style)

`https://<domain>/admin` (`services/dashboard/`). Read-only: it never changes the shop.

- **Sign-in without a password**: /dashboard (or /admin → 🖥 Dashboard) sends a one-time link (10 min). The browser stays signed in 7 days (HttpOnly · Secure · SameSite=Strict cookie, path /admin). Only hashes of codes and sessions are stored. The owner is told of every new sign-in; /dashboard_logout_all or Settings → "Log out everywhere". Login tries limited per IP. Strict security headers (CSP, no framing, no-referrer, no-store, noindex).
- **Home**: Today / 7 / 30 / 90 days, compared with the period before: total sales, orders, **profit** (real cost of each sold item from the supplier/cost records, else the product's cost price), average order, new customers, deposits; sales chart; **To do** (low stock, pending orders, ChatGPT seats to activate, unread support, deposits to review, supplier problems, failed shorts); top products; sales by payment method; recent orders.
- **Orders** (status filters with counts, search by #, customer, product, email; side panel with cost and profit), **Products** (stock badges, margin, 30-day sales), **Customers** (spent, wallet, orders; side panel), **Payments**, **ChatGPT seats** (to activate, ending in 7 days, renew intent), **Support** (queue), **Marketing** (YouTube/TikTok shorts, visitors and buyers from videos), **Suppliers**, **Settings** (signed-in browsers).
- Delivered content (accounts, passwords, links) is never sent to the browser.
- Phone layout with a menu button. Home refreshes every minute.
- Tests: `tests/dashboard.test.js` (real HTTP). All 63 project tests pass.

---

# V167.52 — 🔌 Suppliers: buy from other bots straight into your stock

/admin → **🔌 Suppliers** (`services/suppliers/`). Built for "Telegram buyer" APIs like canboso.com (`/api/v2/telegram-buyer/products · balance · orders · purchase`), several suppliers side by side.

- **Overview**: every supplier with 🟢/🔴/⏳/⏸, balance, linked products, last 24 h (purchases, items, spent, problems), the last error.
- **Add**: paste the API key (the message is deleted, only a masked key is ever shown) → site (canboso.com or another) → name → balance test.
- **📦 Their products** (fields detected automatically: id, name, price, stock) → ➕ link one to one of MY products.
- **🛒 Buy now ×N** (with confirmation and the estimated cost) and **🤖 Auto restock** per product: when my stock is under *min*, buy up to *refill to*, at most *max* per 24 h, only what the wallet balance can pay; one alert when the balance is too low or the daily max is reached.
- Bought items go through the shop's normal path: items with **supplier name + unit cost** (profit stays right), stock count, **pre-orders served first**.
- **Safety**: an answer whose items cannot be read → NOTHING is added, the purchase is marked 🧐 and the owner gets the raw answer (🔎). 429 → waits Retry-After and makes no call meanwhile; a refused key pauses 2 min (the supplier allows 5 bad tries a minute).
- **🧪 Test** shows the raw /balance and /products answers; **⚙️ Field names** changes the purchase fields (default `product_id`, `quantity`); **📜 Their orders**; **🧾 My purchases** with raw answers; 🔑 new key; ⏸ pause; 🗑 remove.
- Balance refreshed every 30 min; automatic restock checked every 3 min.
- Tests: `tests/suppliers.test.js` (8). All 57 project tests pass.

---

# V167.51 — Shorts: images that really work + 🩺 · Smart reply that keeps your words

**YouTube Shorts**
- Why the covers were plain purple: when OpenAI refused the image model with **403** (typically "your organization must be verified to use gpt-image-1"), the bot stopped instead of trying the next model, so every short fell back to the gradient — and the poster had no fallback at all. Now 403 tries the next model (dall-e-3) for the scene images and the poster.
- When every image model refuses: ONE alarm per 12 h with OpenAI's exact message and the fix (verify the organization / billing).
- The YouTube "on YouTube" message shows what the short was made with (AI images, poster, nasheed, or the error).
- 📅 **Today** line in 📺: each slot of the day ✅ uploaded · 🟡 waiting for you · ❌ failed · ⚠️ missed (over 3 h late) · 🕒 to come, plus 🌟 Gemini.
- 🩺 **Check**: a real test of OpenAI text, OpenAI images (one small image), YouTube and TikTok logins, the video engine, and the last problems.
- `YT_X264_PRESET` (default medium) — tests use ultrafast.

**Support bot — ✍️ Smart reply**
- It was mixing the customer's message into yours (it wrote "refund of $29.05 to your Binance ID…" when you typed "SEND THE EMAIL WITH THE PROBLEM…") and adding canned "options" about other topics.
- Now it is an editor: it rewrites ONLY your draft (same meaning, same facts), in proper support language, like your ChatGPT example. The customer's message only sets the language. An AI text containing any number, e-mail, link or @ that is not in your draft is thrown away. The second choice is "💡 Other wording" of the same message — no unrelated canned replies.
- Tests: `tests/replyAssist.test.js` with your exact messages.

All 49 tests pass.

---

# V167.50 — 🖼 AI poster covers · 🕌 nasheeds · 🎵 TikTok

- **🖼 Cover: AI poster** (default when OPENAI_API_KEY is set): the AI designs the whole thumbnail like top tech-deal Shorts — huge headline, giant price badge, a checklist on a phone, a fictional excited presenter pointing, a Telegram "Order now" button and the @bot. Every text is given word-for-word. The product's own shop image is sent as a **reference** (images/edits) so the real logo is reproduced instead of invented. The poster is the YouTube thumbnail AND the first frame (so it shows even when YouTube refuses custom thumbnails). Falls back to the simple cover on any error. Toggle: 🖼 Cover.
- **🕌 Nasheed**: upload voice-only nasheeds to the bot (📺 → 🕌 Nasheed → ➕, audio file, caption = name). Use one, 🔀 rotate, 🔇 off, 🔊 volume, ▶ listen, 🗑 remove. Looped if shorter, faded in/out, cut to the video. The bot never downloads audio itself. Default off.
- **🎵 TikTok** (`services/ytShorts/tiktok.js`, route `/tt/oauth/callback`): the same short goes to TikTok when connected. Mode 📥 **Draft** (default, scope video.upload): lands in the TikTok inbox, the bot sends the caption to paste, you tap Post — works before TikTok audits the app and the account stays public. Mode 🚀 **Direct** (video.publish): published by itself; until TikTok audits the app, only to a private account (the bot explains the error). Caption: title + "Link in bio · Telegram @bot" + hashtags (TikTok has no clickable caption links and no comment API). Status follow-up (inbox / published / failed). Publish ✅ = YouTube + TikTok.
- Variables: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` (+ optional `YT_POSTER_MODEL`).
- Tests: 17 in ytShorts.test.js (poster = thumbnail and first frame, reference image sent; audible nasheed / silent when off; TikTok connect, one-chunk upload, inbox notice, unaudited direct error). All project tests pass.

---

# V167.49 — 📋 Pending orders button · quieter ChatGPT bot · 🌟 daily Gemini short

**ChatGPT Business bot**
- 📋 **Pending orders**: a permanent button at the bottom of the owner's chat (installed once, by a single message). One message lists every paid seat waiting: 🔴 activate now / 🔵 paid, activate later (💙 = renewal) with order, email, customer, cycle, the start date, and a ⚠️ line for orders the invite bot could not take. Then counts: not handed to the invite bot, said "renew" but unpaid, email requests, late renewals. Buttons: open the cards, paid renewals, emails, late, 🔄 refresh. `/pending` does the same.
- Less noise: no separate "💰 RENEWAL PAID" message (the blue card already says it; `CGB_RENEWAL_PAID_MSG=1` brings it back); no "Going to renew — payment pending" messages (counted in 📋); "Won't renew" once per seat per 12 h; "NOT handed to the invite bot" once per panel + reason per 6 h (with how many more), every order still listed in 📋 until activated.
- The green card's "Activated on" time is shop time (Tunis), not the server's UTC.

**YouTube Shorts**
- 🌟 **Gemini daily**: its own short every day (default 13:00), about the Gemini product (linked to the Verif bot, or named Gemini — 🎯 to choose), even without shop stock; the link in the description, the comment and the @ on screen open the Gemini bot (`VERIF_BOT_URL`, or the product's link) with `?start=yt`. 🎬 Test Gemini short.

Tests: `tests/cgbPending.test.js` (real chatgpt-bot.js, fake Telegram) + 1 new in `ytShorts.test.js`; all pass.

---

# V167.48 — 📺 Shorts: the right channel · product logos · stronger titles

- **Channel**: the Google sign-in always shows the account/channel list (`prompt=select_account consent`), so a brand channel (e.g. "Digi Sell BOT") can be chosen instead of the personal one. After connecting, the bot names the channel and explains how to switch.
- **Product logo**: the product's own shop image (`products.image_file_id`, the photo set in the bot) is fetched from Telegram and shown as a rounded card on the thumbnail, the first frame (hook) and the product scene. 🏷 button turns it off. A missing/broken image never stops a short. The AI images still never draw logos.
- **Titles**: the AI writes 5 titles on different angles (price shock, curiosity, how-to, benefit, urgency only if true), each starting with the real search phrase, and picks the one with the best predicted click-through.
- **Comment with the link**: while the video is private, checked every 20 min for the first 48 h, so it is posted soon after you switch the video to Public.
- Tests: 13 in `tests/ytShorts.test.js` (logo fetched from Telegram and visible on the thumbnail; channel picker in the sign-in link); all 35 pass.

---

# V167.48 — Google Search Console ownership for the website

- `GOOGLE_SITE_VERIFICATION` = the HTML tag Search Console gives (whole `<meta …>` or only its content) → added to every page of the site.
- or `GOOGLE_SITE_VERIFICATION_FILE` = `google1234abcd.html` → served at `/google1234abcd.html`.
- Needed when Google Auth Platform → Branding says "home page URL is not registered to you".

---

# V167.47 — 🌐 Public website (home · privacy · terms) for Google's OAuth Branding

- `services/site.js`, mounted before the root router. `GET /` in a browser = home page (hero, how it works, products in stock with prices, bot link `?start=site`); scripts and monitors (`*/*`, JSON) still get the old JSON status. `GET /privacy` · `/terms` (+ `/privacy-policy`, `/terms-of-service`, `/robots.txt`).
- The privacy policy and the terms cover what YouTube API Services require: links to the YouTube Terms of Service and the Google Privacy Policy, how to revoke access, what the YouTube integration does (uploads to our own channel only, no viewer data).
- Uses STORE_NAME and SUPPORT_USERNAME. No cookies, no trackers. Light/dark.
- Google Cloud → Google Auth Platform → Branding: Home page `https://<domain>/` · Privacy policy `https://<domain>/privacy` · Terms `https://<domain>/terms` · Authorized domain `<domain>`.
- Test: `tests/site.test.js` (real HTTP).

---

# V167.46 — 📺 Shorts: automatic upload · art-directed AI images · pro copy and design

- **Automatic**: connecting the channel switches ON the daily schedule and "🤖 uploads by itself" (default 19:00 Tunis; change with 🕐).
- **Images** (`services/ytShorts/prompts.js`): every prompt is built as SUBJECT · SETTING · PROPS · MOOD (written by the AI per scene) + the product's category (AI, design, streaming, music, VPN, gaming, study, generic → theme, props, palette) + a channel style (🎨 Premium 3D · Cinematic photo · Neon tech · Minimal clean → lighting, lens, render) + 9:16 composition with caption safe zones + strict negatives (no text, logos, brands, real people). 4 roles: hero, in use (hands only), benefit metaphor, celebratory reveal. Quality default **high**.
- **Copy**: senior-copywriter brief — hook formulas (pattern interrupt, price shock, curiosity), product label, 2 true benefits, CTA; SEO title formula (search phrase first, ≤60 + #shorts); description in a fixed structure (CTA + link, summary, ✅ benefits, 🛒 3 steps, keyword sentence, hashtags); honesty rules (only given facts and exact price).
- **Design**: Anton + Poppins (bundled, `assets/fonts`, OFL), every line centred, stacked layout that never overlaps, fade/slide-in captions, yellow price badge, smooth top/bottom gradient, colour grade + vignette, progress bar, @bot pill, bouncing arrows; thumbnail in the same style.
- Scenes: hook → product + price → benefit 01 → benefit 02 → call to action (multi-product: hook → up to 3 products → CTA).
- Tests: 12 in `tests/ytShorts.test.js`; all 33 project tests pass. Not tested against the live OpenAI / YouTube APIs.

---

# V167.45 — 📺 YouTube Shorts from the products (daily, automatic)

Admin → **📺 YouTube Shorts** (next to 📣 Auto-Poster).

- Each short: one product (or 3 with 📦), least recently featured first, only in stock / active / not paused / not in 🚫. YouTube autocomplete gives the real search phrases → the AI writes the hook, 3 captions, SEO title (#shorts), description (bot link on line 1), tags, hashtags, comment and image prompts — only from the shop's real facts and prices. 1–4 AI images (OpenAI, no text/logos) → ffmpeg 1080×1920, ~16 s, silent (no music), slow zoom + captions → thumbnail (2 MB max).
- 🤖 uploads by itself, or ✋ preview in Telegram with ✅ Upload / 🔁 New version / ❌ Skip. 🎬 Test short never uploads.
- Daily times (Tunis time, up to 6). A slot missed by more than 3 h is skipped (no burst after a restart).
- After the upload: custom thumbnail once YouTube finished processing; the comment with the link once the video is public (checked for 7 days). The API cannot pin a comment.
- Bot link `t.me/<bot>?start=yt`; the screen shows how many people opened the bot from YouTube and how many bought.
- New: `services/ytShorts/` (store, ai, video, youtube, index), tables `yt_settings`, `yt_videos`, `yt_visits`, route `GET /yt/oauth/callback`. Dockerfile installs `ffmpeg fonts-dejavu-core`.
- Variables: `YT_CLIENT_ID`, `YT_CLIENT_SECRET` (+ `PUBLIC_BASE_URL` if needed). Uses the existing `OPENAI_API_KEY`; without it: template text + plain colour backgrounds.
- Limits to know: an API project YouTube has not audited uploads as PRIVATE (the owner is told each time); custom thumbnails need a verified channel.
- Tests: `tests/ytShorts.test.js` (11) — real ffmpeg + temporary database, OpenAI / Google / YouTube simulated. Not tested against the live APIs.

---

# V167.8 — DigiPro purchases now show up as real orders

A DigiPro sale used to only move money (`transactions` — the wallet history). It never became an `orders` row, so the customer couldn't find it in **📦 My Orders** and the admin couldn't see it in **Profit Reports** or the Binance/detailed report. It's now mirrored as a normal, already-delivered order the moment the wallet charge succeeds — same product row (the one with 🔑 DigiPro Activation Mode on), `source = 'digipro'`, `payment_method = 'wallet'` — so every screen that already reads the `orders` table picks it up with no changes of its own.

- On charge: creates one `orders` row (status `delivered`) and links it to DigiPro's own `ref` in a new `digipro_orders` table, so a later refund can find the exact order again.
- On refund: cancels that same order (status → `cancelled`, with a note explaining the amount was returned to the wallet) — the customer's order list reflects the refund too, not just their wallet balance.
- If no product has 🔑 DigiPro Activation Mode on (shouldn't normally happen), the charge still goes through — a warning is just logged — so mirroring can never block a real sale.
- Covered by 5 new automated tests (charge → order created; duplicate ref → no second order; refund → order cancelled; missing product → charge still succeeds; refund of an unknown ref → clean failure, no crash). Not yet tested on the live bots.

---

# V167.7 — DigiPro activation bot linked to the store wallet

A product can now send the buyer to the DigiPro bot (like ChatGPT Business mode): Edit Product → **🔑 Toggle DigiPro Activation Mode**. The product page then shows "Open the activation bot" instead of Buy. The store keeps the WALLET; DigiPro sets the prices and asks the store to charge it.

- New routes (exist only when `DIGIPRO_SECRET` is set): `POST /internal/digipro/{balance,charge,refund}`. HMAC-SHA256 signed (`X-Digipro-Ts`, `X-Digipro-Sign`, ±5 min), integer cents, max `DIGIPRO_MAX_CENTS` (default 50000) per charge, idempotent by `ref` (a retried charge never charges twice; a refund only for a matching charge, once).
- Variables: `DIGIPRO_SECRET` (long random, same on DigiPro as `STORE_API_SECRET`), `DIGIPRO_BOT_USERNAME` (DigiPro bot, no @).
- `/start wallet` opens the wallet (DigiPro's "Top up" button uses it — all payment methods incl. CryptoBot stay in the store).
- Toggling DigiPro mode also sets unlimited stock (no "Out" label, no low-stock alerts); toggling off clears it.
- New column `products.is_digipro` (migrated automatically). Sales appear in the wallet history as `DigiPro — <plan>` and the admins get a message per sale.

---

# V167.6 — Pause sales of a product (stock is kept)

Edit Product → **⏸ Pause sales (keep stock)** / **▶️ Resume sales**. While paused the product stays listed with `⏸ Paused`, its page says *Temporarily unavailable* and has no Buy button, and NOTHING is removed from stock. Blocked everywhere a new sale starts: Buy, order summary/confirm, wallet payment, Binance/USDT/CryptoBot payment start, pre-orders, API v2 purchase/quote and reseller API order (HTTP 409). A crypto transfer a customer already sent before the pause is still settled (never trap their money). New DB column `products.sales_paused` (migrated automatically).

---

# V167.5.2 — Edit / Delete / Stock product lists are paged

✏️ Edit Product, 🗑 Delete Product and 📦 Stock now share one paged picker (20 products per page, Prev/Next). If Telegram refuses to edit the message the list is re-sent as a new message and the real Telegram error is logged as `[ADMIN] product list (…) edit failed: …`. Product titles are HTML-escaped on the edit and stock screens.

---

# V167.5.1 — Stock list no longer looks dead

The 📦 Stock product list is paged (20 per page) and, if Telegram refuses to edit the message, it is re-sent as a new message and the real Telegram error is logged as `[ADMIN] stock list edit failed: …`.

---

# V167.5 — Add another duration (new price) to a product

Edit Product → **➕ Add another duration (new price)**. Type the duration name (e.g. `3 months`) and its price. The bot copies the product (description, warranty, image, category, instruction, delivery/refund settings) as `Title — 3 months` with its own price and its own stock (starts at 0 — add items from its edit page). Buying, wallet, API and reports are untouched because it is a normal product.

---

## V167.4 — Start tomorrow's cycle TODAY (one time, one button)
- Admin → ChatGPT Business → 📅 Cycles → "⏩ Start tomorrow's cycle TODAY (one time)". Tap = ON, tap again = OFF.
- ON: the cycle due to open tomorrow is sold from TODAY to its normal end date, at its normal full-cycle price. The cycle running now is closed to NEW buyers (its panel receives no new seats).
- Untouched: seats already sold, renewals, prices, panels, every other setting.
- It switches itself off at midnight (the date it was turned on), so it can never stay on by mistake.
- ChatGPT Business bot: the "Pay with Binance Pay" button now follows the same Binance Pay ON/OFF switch as the store bot.
- Tested on a temporary database with simulated dates (cycles 26→24, 22→20, 2→30). Not tested on live Telegram.

## V167.3 — Binance Pay button (open / close)
- Admin panel → "🟡 Binance Pay: ON/OFF": one tap opens or closes Binance Pay for customers (orders + wallet top-up). Closed = "unavailable for now".
- The choice is saved in the database; `BINANCE_PAY_ENABLED` is only the starting value.
- Binance Pay needs the Binance API keys to verify payments, so open it only after Binance works again.

## V167.2 — Automatic crediting again (no TxID needed)
- The wallet watcher (every ~40 s, only while a reservation is open) now reads the blockchain: BSC, Tron, Solana, TON (+ Ethereum if enabled).
- A customer who sends the EXACT reserved amount is credited automatically after the transfer is confirmed (≈1–2 min). Pasting the TxID still works.
- Tested with simulated chain answers and a temporary database (credited once, never twice). NOT tested on the live networks.
- Log lines to look for: `[AUTO-DEPOSIT] …` (credited) and `[AUTO-DEPOSIT] <NET> scan failed: …` (a node refused: set the optional keys/endpoints).
- BSC scan covers the last ~4800 blocks (≈1 h); Solana/Tron/TON use their own APIs.

## V167.1 — TON (USDT) verified from the blockchain
- TON is back, checked on TON Center (jetton transfers received by YOUR address). No Binance.
- Set `USDT_TON_ADDRESS` = your Trust Wallet TON address (UQ…). Delete `USDT_TON_MEMO` (no memo is needed any more).
- Optional: `TONCENTER_API_KEY` (free, from the @tonapibot bot) for a higher request limit.
- A TON wallet can show a different hash than the chain records; for wallet top-ups the customer's reserved amount is used as the proof when the hash does not match. For orders the hash must match.
- The same TON transfer can never be used twice, whatever spelling (hex / base64) of its hash is sent.
- Tested with simulated answers only, NOT on the live TON network.

## V167 — Payments straight from the blockchain (no Binance at all)
USDT is verified by reading the transaction on the chain: success, real USDT contract, receiver = YOUR address, amount, time, confirmations.

Networks: **TRC20 (Tron) · ERC20 (Ethereum) · BEP20 (BSC) · Solana**. TON is hidden (it only worked through Binance).

Railway variables (your Trust Wallet receiving addresses, one per network):
- `USDT_TRC20_ADDRESS`  (starts with T)
- `USDT_BEP20_ADDRESS`  (0x…, BSC)
- `USDT_ERC20_ADDRESS`  (0x…, Ethereum) — new
- `USDT_SOL_ADDRESS`    (Solana address) — new
A network with no address is simply not shown.

Optional (recommended for stability): `TRONGRID_API_KEY` (free, trongrid.io), and private endpoints `BSC_RPC_URL`, `ETH_RPC_URL`, `SOLANA_RPC_URL`. The public ones work but are rate-limited.

- `BINANCE_API_KEY/SECRET` are no longer used. To go back to the old path: `PAYMENT_VERIFY=binance`.
- Binance Pay stays off (V166.8).
- The customer still sends the TxID (wallet top-ups still use the unique reserved amount to prove ownership). Automatic detection without a TxID is NOT in this version.
- Tested with simulated blockchain answers only, NOT against the live networks.

## V166.8 — Binance Pay switched off until fixed
- "Pay with Binance Pay" and "Top up with Binance Pay" now read "🟡 Binance Pay — unavailable for now"; tapping shows a notice and goes back to the other methods.
- Turn it back on with the Railway variable `BINANCE_PAY_ENABLED=true`.
- The plain "USDT" method (TRC20/BEP20/TON) is untouched: it still checks deposits through the Binance API.

## V166.6 — Binance report with a chosen period (from → to)
- Admin → 📄 Binance Report → 🗓 Choose dates: send `2026-09-01 2026-10-24` (or `01/09 24/10`), get the Excel + CSV for exactly that period.
- Two new columns: network/method and the shop's receiving wallet.
- Real database records only; nothing is invented. Tested with a temporary database, not on live Telegram.

## V166.5.1 — Paid renewals: period + panel rename
- Each e-mail now shows its period: 📅 start → end.
- New button ✏️ Rename a panel: pick the panel, type a nickname (send "-" to restore). Display only; Guard is untouched.
- Not tested on live Telegram.

## V166.5 — Paid renewals: one simple list (no sub-menus)
- Admin → "Paid renewals" now sends ONE plain message: a title per panel, then one line per e-mail (tap an e-mail to copy it).
- Only two buttons: 🔵 To activate / 🟢 Activated. The nested board, per-panel pages and HTML report from V166.4 were removed.
- Not tested on live Telegram (mock data only).

# V166.4 — 💙 Paid renewals redesigned: a board, one page per panel, and an HTML report

The V166.1 list was one long run of messages. Now (ChatGPT Business bot → 🛠 Admin → 💙 Paid renewals):
- **The board** — ONE message that updates in place: how many are waiting / activated and the money, then **one line per panel** (`🖥 Panel 26 · Day 26 → 24 — 🔵 6 · 💵 $84`). Filters: 🔵 To activate · 🟢 Activated · All.
- **Tap a panel → its own page**: numbered, each renewal = e-mail · customer (@username + id) · order # · "activate on 24 Oct → 24 Nov" · amount · method · paid date/time, 8 per page (◀ ▶). Flags: ⚠️ renewed by ANOTHER customer · 📧 e-mail changed. **📋 Copy the e-mails to activate** sends them in one block.
- **📄 Full report** — an HTML file (opens in any browser, phone or PC): totals, one table per panel, a **search box**, a "Copy e-mails to activate" button per panel, light/dark, printable.

# V166.2 — the panel pick-list works with several invite bots (and when one is off)

- **V166.3**: if a bot's public /health is closed or lists nothing, the list is read with the authenticated status call (`/api/control` + `X-Invite-Secret`, the one 🤖 Invite bots uses) — so the pick-list no longer depends on /health. Panels that only report an id show as `panel-22`.

- 🤖 Panel of a cycle / 📥 default panel: the list was read from the MAIN invite bot only. A panel living on another bot (🤖 Invite bots) was never shown, and when the main bot was off or slow the screen said "could not be reached" and listed nothing. Now **every registered invite bot is asked** (in parallel) and their panels are merged with their names.
- If NO bot answers, the screen still shows the panels the bot **remembers** (⚫: saved names, linked cycles, registered bots) so you can pick one — and it says WHY nothing answered, e.g. `(Main: HTTP 503 · Cycle 18: timeout)`.
- Typing a panel id is now checked against all bots (before, an id from another bot was refused).

# V166.1 — 💙 Paid renewals: its own organised section (who renewed, for what, paid how and when)

ChatGPT Business bot → 🛠 Admin → **💙 Paid renewals**:
- Header: how many renewals and the total amount. Filters: **🔵 To activate · 🟢 Activated (20 days) · 💙 All**.
- Grouped by **panel · cycle** (with the count and sum of each group). Every renewal is one clear card:
  `📧 e-mail` · `👤 @customer + id` · `🧾 order #` · `📅 new period (was until …)` · `💵 amount · payment method · paid date/time`.
- Flags: **⚠️ renewed by ANOTHER customer** (the seat belonged to someone else) and **📧 e-mail changed** (the old e-mail is shown).
- After the cards, one block of e-mails per panel to copy.

# V166 — Smart reply (whole-sentence fix + intent + AI) · 🧮 compensation calculator

**✍️ Smart reply** (support bot, staff replies only — replaces the old typo check):
- Fixes the **whole sentence**: ~600-word spelling dictionary (typos, SMS-speak, brand names: Gemini, ChatGPT, Canva, Gmail…), spacing, punctuation, capital letters, "i" → "I", doubled words, "!!!", a closing full stop; short support phrases ("send me ur email" → "Please send me your email address.").
- **Understands what you mean** (English, Arabic, Tunisian) — invitation sent, need e-mail, please wait, replacement, refund, payment check, delivered, thanks, apology — and offers 1–2 ready professional replies (**💡 Send option**).
- **AI rewrite** when `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` is set (the same keys as Sahbi; optional `REPLY_AI_MODEL`): it reads your draft + the customer's last message, writes it in the **customer's language**, fixes and improves it. If the AI is off, slow or changes a link/e-mail/number, the offline engine answers — a reply is never blocked.
- Never touches links, @handles, #tags, e-mails, order numbers, numbers, prices. Nothing is sent without your tap: ✅ Send improved · 💡 Option · 📤 Send as I wrote.
- Staff home: two switches — Smart reply ON/OFF and Ready-made suggestions ON/OFF.
- Fix: a reply sent through the correction buttons can now be recalled (its message id was stored in the wrong column).

**🧮 Compensation calculator** — support bot ♻️ Replacements → 🧮, and main bot Admin → ♻️ Replacement cost → 🧮:
```
5 × $0.25 = $1.25
2 × $0.45 = $0.90
━━━━━━━━━━━━
7 links = $2.15
```
Periods: Today · 7 days · 30 days · Since last reset · All time (+ what is still to claim from the supplier). **➕ Calculate a number of links**: send `3 x 0.45 + 2 x 0.25` and get the list and total.

# V165.3 — Canva auto-invite: the invite was sent but not "seen" · a crash after payment

- **Canva auto-invite**: the invite WAS reaching Canva (it showed in People with "Invite is valid for N more days") but the bot's check said "does not show in People" and handed the order to manual. Two fixes: (1) the row finder now also matches an address wrapped in extra spans/icons (before it only matched childless elements); (2) if the row is not there yet, the bot **reloads People and looks again** (5 looks over ~25 s) — Canva's list does not always refresh by itself.
- **Crash fixed** (`orderId is not defined`, handlers/buy.js): after a Binance/USDT payment for a manual product (Canva), the order was opened but the code then crashed — so the allowance, referral reward, stock check and admin notice after it were skipped. Now uses the real order id.
- **Link not copied but invite confirmed**: the order is now delivered anyway — the customer is told Canva emailed him an invitation (check Spam) — instead of waiting for a manual task.
- If a Canva invite still fails, the same screenshot/"🔍 Canva page after the invite" message arrives; send it again.

# V165.1 — The price comes from the stock upload (COST)

- **Large Stock Upload**: `COST 0.25` is now **required** for the product that feeds the replacement pool (the DONE command refuses without it).
- Spare links taken from the sale stock **take that COST automatically** (one batch per cost). Links uploaded earlier without a cost are not moved until priced.
- Replacement screens (support bot + Admin → ♻️ Replacement cost) show the links replaced since the last reset **by price**, and the **all-time total** (count = amount).
- Links added by hand still use the price set in the main bot.

# V165 — Replacement links: price per stock, mandatory, reset record

- **Price lives in the main bot** — Admin → ♻️ Replacement cost: set the price of the NEXT stock (or ✅ "same price" in one tap), 🏷 set the price of the CURRENT stock, 📦 batches, 🧾 reset history.
- **Mandatory & one-shot**: the support bot refuses to add stock (by hand or from sale stock) until a price was set for it; adding stock consumes it, so the next stock needs a price again.
- **Every add = a batch**; every link remembers its batch and its cost (old links appear as "Earlier stock").
- **Every Reset records** the number of links and the price(s) (per batch), shown in the confirmation and in the reset history.
- Support bot: the 💲 Purchase price button is removed; clearer Replacements / Spare links screens (current stock, stocks list, batch shown on each handled request).
- A customer's replacement request now arrives as a **message from the customer** (inbox + alert with "Handle" and "Open chat" buttons).
- DB (auto-migrated): `replacement_batches`, `replacement_stock.batch_id`, `replacement_resets.breakdown`.

# V164 — ♻️ Replacements: purchase price per link + 🔄 Reset count

In the support bot, ♻️ Replacements:
- **💲 Purchase price** — what the supplier charges for ONE spare link (e.g. 0.45). Each link keeps the price it had when it entered the pool, so changing the price later does not rewrite old links. The first time you set it, links that never had a price are priced too.
- The screens now show the **value**: used since the last reset, and **what to claim back** from the supplier (e.g. "🟠 3 to claim: $1.35"). The 📥 Claim button shows the amount.
- **🔄 Reset count** — starts the counting again from 0 (used / to claim / value), after a confirmation that shows the numbers. Nothing is deleted: the used links are archived and every reset is saved (date, who, used, unclaimed, amount, price). Spare links still ready are untouched.

# V163 — 💲 Special prices BY PRODUCT (see who has one, remove them together)

Admin menu → **💲 Special Prices**: the products that have special prices (with how many customers each). Open one (e.g. Gemini) to see every customer with a special price on it and their tiers, then:
- **🗑 <name>** removes one customer's special price on that product;
- **🗑 Remove ALL (N)** removes them all — after a confirmation. Those customers pay the public price from then on; their other products are untouched.
Every removal is written to the log.

# V162 — ✍️ spelling auto-correct for staff replies (safe, never silent)

When you reply to a customer and the text has common English typos (teh→the, dont→don't, recieve→receive, adress→address, pls→please …), the bot shows the corrected version with two one-tap buttons: **✅ Send corrected** or **📤 Send as I wrote**. Nothing is ever changed silently, and links, @handles, emails, #tags, numbers and code are never touched. Case is preserved (THANX→THANKS). A clean reply goes straight through with no extra step. Toggle it on/off from the Support Console (✍️ Turn auto-correct ON/OFF); default ON.

# V161.4 — replacement asks for Order ID + 24h warranty, requires https://, and back buttons

- **Customer flow now:** ♻️ Replace → 🚫 doesn't work → **send your Order ID** → the bot checks it is YOUR order and **within 24h of purchase**. If it is someone else's or not found → clear message. If older than 24h → "outside the 24-hour warranty" and it stops (with a 💬 talk-to-support option). If valid → **paste the link, which must start with `https://`** (anything else is refused). The request records the order id and link.
- **Staff card** shows 🧾 Order #… and 🛡 in warranty (~Nh left) / ⌛ warranty passed.
- **After sending a replacement**, buttons appear: 💬 Back to this chat · ♻️ Replacements · 📥 Inbox (you were stuck with the keyboard at the bottom).
- Warranty window is 24h from purchase (orders.created_at); the check is ownership + age.

# V161.3 — replacement reachable from an ordinary chat too

The replace buttons only appeared inside a replacement request, so a customer who wrote the old way ("link don't work" + pasted the link) left staff with no button.
- **In any chat** (💬 open a conversation) there is now **♻️ Send replacement**: one tap opens (or reuses) a replacement request for that exact customer, with the usual ✅ Send a working link / 🔗 paste a link / ❌ reject.
- **Customer nudge:** when a customer types "link not working" or pastes a Gemini link outside the menu, the bot offers a one-tap **♻️ Replace my Gemini link** button (at most once every 6h, never naggy) so they fall into the clean flow.

# V161.2 — fill from sale stock also lowers the product's shown Stock

The ⤵️ move changed the links but not the product's `stock_quantity` counter, so the card still said 106 while the real items were fewer. The move now lowers `stock_quantity` by the same amount, so the card and the pool agree (take 10 → card drops by 10). Note: if the card and the item count already disagreed before this (e.g. 106 shown vs 100 items), that older gap stays until you set the stock to the real number in the admin product screen.

# V161.1 — ⤵️ Fill the spare pool from sale stock

In ♻️ Replacements → 📦 Spare links, a new button **⤵️ Take from sale stock (N available)**. Enter a number; the bot moves that many links from the sale stock of the Gemini product (#10 by default, setting `repl_source_product_id`) into the spare pool. The sale stock drops by exactly that many (100 → 90), the moved links are marked `moved_to_replacement` so they can never be sold, and the spare pool grows by the same count. Asking for more than available moves only what exists. Change the source product any time with the setting.

# V161 — ♻️ Gemini link replacement in the support bot (self-serve, spare stock)

**Customer (support bot):** /start now shows a clean menu. "♻️ Replace a Gemini link that stopped working" → "What is happening?" → "🚫 The link does not work" → paste the dead link. The customer is thanked ("we're checking, a fresh link is coming"). "❓ Something else" or "💬 Something else — talk to support" drops into the normal chat. Minimal taps, friendly wording.

**Staff (♻️ Replacements in the bar):**
- Each request shows the customer, the dead link to check, and how many spare links are in stock.
- **✅ Send a working link now** takes one from the spare pool and delivers it to the customer instantly (no buying first). **🔗 Send a link I paste** sends one you type. **❌ Reject** tells the customer it looks fine.
- **📦 Spare links:** add as many as you want by pasting them (one per line). The pool is used oldest-first.
- The bot counts every spare link used; **📥 Claim N back from supplier** marks them reclaimed in one tap, so you can request the compensation from the supplier for exactly that many.

New tables: replacement_stock, replacement_requests. Nothing is bought automatically; staff always deliver from the pre-loaded pool.

# V160 — 💰 Binance Balance in the admin menu

New button **💰 Binance Balance** (admin menu, next to 📥 Binance Deposits). It reads the wallet with the same API keys the store already uses (read-only): the USDT total split into Funding (where deposits land) and Spot, plus any other coin with a non-zero balance. A 🔄 Refresh button re-reads it. Needs the key's "Enable Reading" permission (already on for deposit verification); the key cannot withdraw.

# V159.2 — Canva invite opens on the current layout ("after invite: 0" fixed)

The invite did nothing ("after invite: 0") because the only openers tried were "Invite people" buttons; on the current Canva layout "Invite people" is a side-nav link and the dialog opens from a "+ Invite" / "Invite members" / "Invite" button. The bot now tries all of those (and ignores the nav link), verifies the dialog actually opened each time, and if none opens it says so clearly ("the invite window did not open — invite by hand, then 🖐") instead of silently reporting 0. The team-wide "Get invite link" is still never clicked.

# V159.1 — Canva: 🍪 Paste session (no IP, professional) · real-browser · optional proxy

The old Canva login drove a visible remote browser click-by-click; some teams/pages made that awkward and it exposed the flow. New, cleaner way:
- **🍪 Paste session** in /canva: on canva.com/settings/people, Cookie-Editor → Export → JSON → paste it (or send as a file if long). The bot cleans the cookies, loads them, checks it reaches the People page, and saves — no clicking, no IP shown. A file is accepted too (a long paste can be cut by Telegram).
- The Canva browser now looks like a real Chrome (modern UA 140, sec-ch-ua/accept-language headers, webdriver hidden, window.chrome, plugins, 8 cores, Win32) — the same hardening as the invite bot.
- **🌐 Proxy (hide IP)** in /canva (or env CANVA_PROXY): route Canva through another address if it is ever blocked by the server IP.
- Fixed a cookie-domain check that let notcanva.com-style cookies through; now only canva.com and its subdomains are kept.
The old web login still works; paste is just the clean alternative.

# V159 — ChatGPT Business bot now reads BINANCE_ID from the env (was hard-coded)

The Binance Pay ID shown on the ChatGPT Business payment screen was hard-coded (263344433), so changing BINANCE_ID in Railway did not change it there (the main store bot already read the env correctly). It now reads `process.env.BINANCE_ID` like everywhere else. Change BINANCE_ID, BINANCE_API_KEY, BINANCE_API_SECRET, USDT_BEP20_ADDRESS, USDT_TRC20_ADDRESS, USDT_TON_ADDRESS, USDT_TON_MEMO in Railway and restart — no code change needed for a new account.

# V158.2 — API: best sellers first (for the posting bot)

`GET /api/v2/products?sort=best` lists the products by units delivered in the last 30 days (best sellers first). The counts are not sent. Without `sort=best` nothing changes. Used by POOST v4 to write posts from your best sellers.

# V158.1 — Canva: one button for a new account · buttons instead of commands

- **🎨 Canva** button in the admin menu (no need to type /canva).
- **🔐 Log in a NEW Canva account**: one tap creates "Panel N" and opens the login page; once you are in, invites go out from that account by itself — no other step. The team-full alert carries the same button.
- The screen shows each account (✅ active · 🔐 · N/50 · ⛔ full) with buttons: ✅ Use · 🔁 Re-login · ✔ Not full · 🗑 (old accounts). /canvaadd etc. still work but are not needed.
- 📥 Binance Deposits: every result has ready buttons — 💎 TON 7d · 30d · 90d · 🟡 BEP20 · 🔴 TRC20 · 📋 All · 🔎 Exact amount.

# V158 — Canva: several panels (a team holds 50) · team-full switch · two invite bugs fixed

**Why order #24075 failed:** the invite window said "Your team has 50 people · team size limit of 50" — the Canva team was FULL, so "Confirm and invite" could not work; the cookie banner was also over the email box.

- **Several Canva panels** (/canva): each panel is a Canva account/team with its OWN session. ✅ Use <panel> = invites go out from it; 🔐 Log in <panel> = the login page logs into THAT panel; ✔ Not full after freeing seats. Add one with `/canvaadd Panel 2`, `/canvarename Panel 1 = Team A`, `/canvaremove Panel 2`. Your current login stays the first panel ("Panel 1"); CANVA_SESSION still fills it.
- **Team full → next panel by itself:** the bot reads "Your team has N people … limit of 50"; when full it sends nothing there, marks the panel ⛔ full, moves to the next logged-in panel that is not full and invites there. The "sent automatically" notice says which panel and the switch; if every panel is full you get "⛔ The Canva team is full" with what to do.
- **Cookie banner:** accepted again once the invite window is open; the email is typed without a click the banner could swallow; "Confirm and invite" retries after accepting it.
- **Bug fixed — every invite after the first failed:** the delivered-links and team-links lists were saved as objects in a text store, read back as "[object Object]", and the next invite threw "Cannot create property … on string". They are JSON now; an old broken value is ignored.
- Tested with a real Chromium against a copy of Canva's People page (your video + the screenshot): full team → nothing sent → switched → invited, the customer's PERSONAL link delivered (never the team-wide link), three invites in a row.

# V157.8 — renewal open 4 days after the cycle starts · then the customer chooses

- **Renewal in the same panel:** open from one day before the seat's last day until **4 days after its cycle's start** (setting `cgb_renew_grace_days`, now 4). Cycle 11 → 9: days 8 to 15.
- **After that, the customer chooses (no request to the admin):**
  - **🔄 Same workspace** — the days left in its own cycle only (e.g. 27 days, $13.68), same email, same panel; or
  - **✨ The panel running now** — what a new buyer gets today (the running cycle with the most days), same email; he is invited into that workspace (the invite goes to that cycle's panel; the old seat's panel is NOT inherited).
  Both are recorded as a renewal of that email (blue card, 💙 Paid renewals).
- Late-renewal requests sent before this version still work (an agreed one opens the "Same workspace" payment).

# V157.7 — 🔀 Move a day: the seats of a closed cycle → another day and panel

For a cycle whose panel was closed and whose emails were moved by hand into another workspace (e.g. the cycle ending on the 5th → panel 11, ending on the 9th): 🛠 → **🔀 Move a day**, or `/moveday 2026-10-05 2026-10-09`.
- Preview first: every seat whose last day is that date (active, waiting or expired), then choose the panel (or keep their panel), then confirm — **✅ Move (customers not told)** or **✅ Move and tell each customer**.
- Each seat: new last day (reminders and the renewal window follow it — 10-09 renews 10 Oct → 9 Nov as usual), an expired seat is active again, the panel is recorded (workspace name, cards, lists, its renewals) and it is put on that panel's whitelist with the new end date (they are already members — nothing is bought).
- Their open late-renewal requests are closed and those customers are told they can renew normally.
- Only seats ending EXACTLY on that date are touched.

# V157.6 — 📧 Change an email: order + old + new works

`/setemail` (and 🛠 → 📧 Change an email) now accepts: `order new` · `order old new` · `order new old` · `old new`. With two emails, the one that is the seat's current email is recognised and the other is the new one. Errors say exactly what is wrong (e.g. which email is the current one) and come with a **📧 Try again** button — before, a second message after an error was silently ignored.

# V157.5 — the order cards are not buried any more

- **🔴 To activate · N** (first button of the 🛠 Admin panel) and **/pending**: every paid seat not activated yet — its card is sent again at the bottom of the chat, with all its buttons. Later changes (activation, dates, panel) edit that newest copy; older copies still work.
- "⏸ invite it yourself" is no longer a separate message: it is a line ON the order card (`⏸ Panel 8 has no invite bot yet — invite it yourself`), gone once the seat is activated.
- The daily "seats ending" list arrives silently (no sound).

# V157.4 — product descriptions in the API

Checked on every route (v2 /products, /product/:id; v1 /products, /product/:id): the `description` field is sent. Two fixes so it is usable: premium-emoji markers (`[emoji:123…]`, `<tg-emoji>`) are removed from it like they already were from the title, and the API docs page now shows `description` (and `warranty`) in its examples.

# V157.3 — the named panels (no bot yet) are in 🖥 Change panel

The names given to cycles with no invite bot yet now appear in 🖥 Change panel as "🏷 Panel 5 (no bot yet)". Moving a seat there: it is taken off its old panel's whitelist, carries the name (card, workspace, lists), and nothing is sent anywhere — the only choice is "✅ Move — I invite it myself". When the cycle with that name is linked to its real panel, 📤 Move also brings the seats you moved there by hand.

# V157.2 — a NAME for a cycle whose panel has no invite bot yet

📅 Manage Cycles → 🤖 (a cycle) → **🏷 Just a name (no bot yet)** → send e.g. `Panel 5`.
- The seats of that cycle carry this name: order cards, 💙 Paid renewals, the workspace stamped at activation and what the customer sees ("Workspace: Panel 5") — instead of another panel's name.
- Their invites are HELD: never sent to another panel (even with "New orders → Panel 26"). You get "⏸ Order #… — invite it yourself". Activation does not whitelist them anywhere.
- Later, when its bot exists: 🤖 → pick the real panel (it replaces the name) → the bot offers **📤 Move the N seat(s) to <panel>**: active seats go on its whitelist with their end date and take its name (they are already members — nothing is bought), seats not activated yet are handed to the invite bot and invited there. Seats you moved by hand (🖥 Change panel) are left alone.
- 🏷 Rename / 🚫 Remove the name on the same screen. The cycles list shows "🏷 Panel 5 (no bot yet)".

# V157.1 — after a date change, the panel follows (one tap)

New dates can put a seat in another cycle — e.g. order #23581 moved to the cycle 11 → 9 — but its panel did not follow: an active seat kept the panel it was activated in ("Panel 26"). Now, after ✏️ Change dates or /setdates, when the new end belongs to a cycle linked to ANOTHER panel, the bot asks: **✅ Move to Panel 11 + invite** · **✅ Move to Panel 11 — I invite it** · **Keep it in Panel 26**. Moving does what 🖥 Change panel does (off the old whitelist, on the new one with the new end date, workspace name updated, card repainted); the customer is not told. A date change that stays in the same panel asks nothing.
Also: 🖥 Change panel now reads where an ACTIVE seat really is (the workspace it was activated in), so the right whitelist is cleaned.

# V157 — 🖥 Change panel for one seat (admin only, the customer is not told)

- On every order card (red, blue and green) a new button **🖥 Change panel**; also `/setpanel <order | email>` and 🛠 → **🖥 Change a panel** (works for hand-added seats too). Only the admin sees and can use it; the customer gets no message.
- Choose the new panel (📍 marks the current one) → confirm: **✅ Move + invite it in the new panel (invite bot)** or **✅ Move — I invite it myself**.
  - Not activated yet: its waiting invite is cancelled in the OLD panel, then it goes to the new one.
  - Active: taken off the old panel's whitelist, put on the new one with its end date (or invited there), and its workspace name changes. It stays a member of the old workspace until you remove it there — the bot reminds you.
- The choice is kept per seat (table `cgb_seat_panels`) and everything follows it: the invite goes STRICTLY to that panel, cancellations, activation (whitelist + workspace name), email changes, the 🖥 line on cards, 💙 Paid renewals — and **its renewals stay in that panel**.

# V156.9 — renewal open until 1 day after the cycle starts · late renewal by request

- **Renewal window:** from one day before the seat's last day until ONE day after its cycle's start date (setting `cgb_renew_grace_days`, now 1). Cycle 11 → 9: days 8 to 12 → 10 Oct → 9 Nov, the monthly price. Same for every cycle and panel.
- **After that — late renewal by request:** the "Renewal is closed" screen has **📨 Ask to renew this email**. The admin gets "⏰ Late renewal request" with the customer, email, panel · cycle and what he would pay: **only the days left in its cycle** (e.g. on 13 Oct: 13 Oct → 9 Nov, 28 days, $14.19), priced like a new buyer of that cycle. **✅ Agree** → the customer gets **💳 Pay the days left** (priced when he pays); **❌ Refuse** → he is told.
- The paid late renewal is an ordinary renewal of that email: blue card, 🔄 Renewal of …, in 💙 Paid renewals. One request per seat; the customer cannot approve it; a refused or already-paid request cannot be paid.
- 🛠 Admin panel: **⏰ Late renewal requests · N**.

# V156.7 — renewal window (all cycles) · blue renewal cards · 💙 paid renewals with panel and cycle

**Renewal window — the same for every cycle and panel.** A seat can be renewed from ONE DAY BEFORE its last day until its cycle's START date (inclusive). Cycle 11 → 9: a seat ending on the 9th renews on the 8th, 9th, 10th or 11th → 10 Oct → 9 Nov, the monthly price. Before: "🕒 Renewal opens soon — from 8 Oct until 11 Oct". After: "⏰ Renewal is closed — buy a new seat". Reminders never start before the window opens.
Every renewal starts the day after the seat's last day (V156.6).

**Cards.** A paid renewal is **blue** — "🔵 RENEWAL PAID — activate it on <start>" — and turns **green** when activated. Each card shows the place: `🖥 Panel: <name> · 🗓 Day 11 → 9`.

**💙 Paid renewals** (🛠 Admin panel): every renewal waiting for activation (🔵) and those activated in the last 20 days (🟢), grouped by panel and cycle, with the customer, order and period, then the emails of each panel in a block to copy.

🔎 Check renewals judges past renewals by the dates they should have had, whatever the window was then; it accepts renewals that started ON the old end day and those that start the next day.

# V156.4 — 📧 email change requests: the customer asks, the admin decides

- Customer: on each seat (📋 My seats → a seat) a new button **📧 Request an email change** → he sends the new email → "Request sent". Nothing changes yet. A new request on the same seat replaces the open one. Pressing "Change Email" during a renewal now offers this request instead of a dead end.
- Admin: the request arrives as a card (customer, order, period, workspace, before → after) with **✅ Approve + invite the new email (invite bot)** · **✅ Approve — I invite it myself** · **❌ Refuse**. Approving does exactly what /setemail does (seat + its pending renewal + order, invite bot, customer told "your request was approved"); refusing tells the customer the seat keeps its email.
- 🛠 Admin panel: **📩 Email requests · N** lists the waiting ones.
- Safe: only the owner of the seat can ask, only the admin can decide, one decision per request (a double tap does nothing), a replaced request cannot be applied, and a request is not applied if the seat's email changed since it was asked. Requests are kept in the table `cgb_email_requests` (created by itself).

# V156.3 — a new email could be sold as the "renewal" of another seat

**What happened (order #23507):** the customer opened the RENEWAL of one of his seats (dates 10-09 → 11-09 in that seat's cycle 11 → 9), then pressed an old "✏️ Change Email" button left from an earlier purchase screen and typed a NEW email. The bot kept the renewal's dates and its link to the old seat, so a brand-new email was sold the old seat's cycle — while a real new seat at that moment went to the running cycle (Day 8 → 6, like #23508).

- A renewal keeps its email: "Change Email" during a renewal is refused with a short explanation (buy a new seat for another email), and a different email typed into a renewal is refused too.
- Every order card now says what it is: 🆕 **New seat**, or 🔄 **Renewal** of `old@email` (ended …).
- `/checkrenewals` (🛠 → 🔎 Check renewals) first lists the "renewals" whose email is not the seat they renew, with a button **🆕 treat as a new seat** that removes the wrong link (the old seat shows as not renewed again and gets its reminders). Then fix its dates with ✏️ Change dates. Real renewals (same email) are never touched.

# V156.2 — a seat starting today was labelled "PAID EARLY" after midnight

The new-order card compared the seat's start date with the SERVER's date. Railway runs on UTC, so between 00:00 and 01:00 in Tunisia the server was still on yesterday, and a seat starting today was shown as 🔵 PAID EARLY — "activate when the new cycle starts", "a renewal, or bought between two cycles" — though it had to be activated now. Both new-order cards (all payments, and CryptoBot) now compare with the shop's local date, like the rest of the bot. The note on a truly early seat no longer says "a renewal".
The dates themselves were right: a new seat joins the cycle that is running (e.g. 10 Oct 00:23 → Day 8 → 6, until 6 Nov).

# V156.1 — ➕ Add a seat: the length buttons never appeared

The length picker of /addseat (and of 🛠 ➕ Add a seat) packed the user id, the email and the date INSIDE each button. Telegram allows 64 bytes per button; even `5626665035 sara@gmail.com` made 81, so Telegram refused the whole message and nothing appeared — no error. The choice now waits in the bot under a short token (valid 15 minutes, one tap = one seat). The typed exact date also accepts `08/11` and `+30`.
Also: the supplier buttons of the stock screen could pass 64 bytes for long supplier names — trimmed.

# V156 — buttons instead of commands · a clearer ChatGPT Business bot · Binance deposits (TON) as buttons

**ChatGPT Business bot — 🛠 Admin panel** (owner only): `/start` → **🛠 Admin panel**, or `/admin`.
- Summary: active seats, waiting for activation, ending today / tomorrow.
- Buttons: 🗓 Ending today · Tomorrow · In 3 days · In 7 days · 📅 Other day — ➕ Add a seat — 📧 Change an email — ✏️ Change dates — 🔎 Check renewals — 🔄 Renewals board — 💰 Custom prices · 💲 Set a price · 🗑 Remove a price — 🔌 Test invite bot.
- A button that needs words (an email, a day…) shows an example, waits for your message, then runs exactly the same command as typing it (❌ Cancel goes back). The typed commands still work.

**ChatGPT Business bot — the customer's first screen**: each seat is listed (email, workspace, until when, days left; 🟠 when 3 days or less, ⏳ waiting for activation), and the buttons say what they do: 🔄 Renew my seat · ✨ Buy a new seat · 📋 My seats — details.

**Main store — 📥 Binance Deposits** (admin menu, next to 🛡 Deposit Review), also `/deposits` with nothing after it:
💎 TON · 7 days / 30 days · 🟡 BEP20 · 🔴 TRC20 · 📋 All networks · 🔎 Find an exact amount. `/deposits 30 TON 1.18` typed by hand works as before.

# V155 — ChatGPT Business: a seat in a chosen panel · lists of seats ending on a day · change a seat's email

All in the ChatGPT Business bot, owner only.

**➕ /addseat — now with a panel (or none) and an end date**
- `/addseat <user id> <email>` → choose the length (as before) → **choose the panel** (from the invite bot, by name) or **⬜ No panel**.
- Or on one line: `/addseat 5626665035 sara@gmail.com 2026-11-30 c30` (end date as `2026-11-30`, `30/11` or `+30`; the last word is the panel id, or `-` for none). Without the panel word, the panel buttons are shown.
- In a panel: the email goes on that panel's whitelist in the invite bot with the end date (alerts the day before and on the day — build 39), the seat records the panel's name, and the customer is told the workspace. If the invite bot refuses, nothing is saved.

**🗓 /ending — the seats that end on a day**
- `/ending` → today and tomorrow · `/ending 2026-10-30` · `/ending 30/10` · `/ending +3`.
- Grouped by workspace, with the customer, the order and ⏳ for seats not activated yet, then all the emails in one block to copy.
- **Every day** at the reminder hour, the bot sends you this list for today and tomorrow (once a day; nothing when no seat ends).

**📧 /setemail — a customer wants another email on his seat**
- `/setemail 20439 new@gmail.com` (by order number) or `/setemail old@gmail.com new@gmail.com` (by the seat's current email — works for hand-added seats too).
- Shows before/after, then: **✅ Change + invite the new email (invite bot)** · **✅ Change — I invite it myself** · ❌ Cancel. Valid 15 minutes, one tap = one change.
- Changes the seat, its renewal that is not active yet, and the order's email. Invite bot: the old email's waiting invite is cancelled (not active yet) or taken off the whitelist (active); the new one is queued for an invite, or put on the whitelist with the seat's end date. The customer is told.
- The OLD email stays a member of the workspace until you remove it (invite bot → 👥 Members → 🗑) — the bot reminds you.

Needs the invite bot build 39.

# V154 — a payment is not lost because the customer tapped another button during it

**What happened:** a customer opens "Pay with Binance Pay", then taps /start or a menu button (that clears the session), then sends the Order ID — the bot ignored it, and the order was never processed.

- The last payment prompt (Binance Pay order, USDT TxID for an order, wallet top-up by TxID or Binance Pay) is remembered (also in the database, table `pay_prompts`, so a restart does not lose it).
- When no other flow is active and the customer sends something that looks like a payment reference (a 9–22 digit Binance Pay / off-chain id, or a 64-character TxID), that prompt is picked back up **only while the payment is still live**: the order is still pending and inside its 20-minute payment window, or the wallet top-up is inside its window. A paid, cancelled or expired payment is never picked back up — nothing else changes.

# V153 — "until a date" products in the API (price per day)

Until now the bot showed "⚡️Chatgpt business invitation — 2 days · $1.20", but the API list (`GET /api/v2/products`) read the table directly and showed the stored base price, no days and no end date.

- **API v2** (`/products`, `/product/:id`, `/quote`, `/purchase`): `price` is today's price for the days left (exactly what the bot shows), the title ends with "— N days", and two new fields: `duration_days` and `time_limited` = `{ ends_on, days_left, price_per_day, min_price, expired, price_tomorrow }` (null for ordinary products). A purchase answers `valid_until` and `duration_days`. A product whose period ended (or has fewer days than its minimum) is refused with 409.
- **API v1 (resellers)**: the same fields; `retail_price` is today's price; `wholesale_price` on a time-limited product is your wholesale price but **never above today's live price** (so a reseller never pays more for 1 day left than a customer). An ended product is `available: false` and refused.
- Ordinary products: nothing changes.

# V152 — the panel name on activation · 🎟 manual orders activated in a panel

**ChatGPT seats**
- The activation message tells the customer the workspace: `🖥 Workspace: <panel name>`. The green order card shows `🖥 Panel`, and the name is saved on the seat (the "workspace" field).
- The name comes from the invite bot when it invited the customer itself (build 39 sends it); otherwise from the panel the seat's cycle is linked to (📅 Manage Cycles → 🤖), or the panel chosen for new orders.
- Activating BY HAND (🔔 Activate & Notify) also puts the email on that panel's whitelist in the invite bot, with the seat's end date — so the invite bot never flags a paying customer as unknown. If the invite bot cannot be reached, the seat is still activated and the card says why the whitelist step failed.

**Manual products (e.g. separate invites sold "until a date", price per day)**
- A manual-delivery task with an email has a new button **🎟 Activate in a panel** (store admin panel, support bot, and the new-task alert).
- Pick the panel (by name) → confirm → the email goes on that panel's whitelist in the invite bot with the product's end date (`sub_end_date`), the customer gets the order with `🖥 Workspace` and `⏳ Valid until`, and the task is closed. The invite bot then alerts you the day before and on the day it ends.
- If the invite bot cannot be reached, nothing is changed and the customer is told nothing.

**Needs** the invite bot **build 39** (its new `/whitelist` route). Same variables as before: `GUARD_AUTO_INVITE_URL`, `GUARD_SECRET`.

# DIGITRUST Bot — Upgrade Notes

Everything here is additive. No existing table is dropped or rewritten, and no
existing feature was removed. The migration runs automatically on boot from
`database/db.js` and is idempotent — restarting any number of times is safe.

---

## V151 — بانل لكل دورة يجلب إيميلاتها + اختيار بانل الدعوات بالاسم (مع Guard build 36)

### 1) باب جديد: `GET /webhook/cgb-seats`
كل بانل في بوت الدعوات يعرف **دورتو** (يوم نهايتها، مثلا "Day 2 → Day 30" ← 30)، ويطلب من المتجر **مقاعد دورتو برك**: المقعد ينتهي دايما في نفس اليوم، فهكا تتعرف الدورة. نفس السر (`GUARD_SECRET`). **ما يخرج من المتجر غير**: الإيميل، رقم الطلب، الحالة، التواريخ، هل هو تجديد. ما يخرجش user id ولا username ولا سعر. الطلب غير المدفوع (awaiting_payment) ما يتبعثش أبدا.

### 2) 📥 اختيار بانل الطلبات الجديدة بالاسم
**ChatGPT ← 📅 Manage Cycles ← 📥 New orders → …**: قائمة بانلات بوت الدعوات **بأسمائها** وحالتها (🟢 يخدم · ⚪ متوقف · 🟡 ينتظر جلسة · 🟠 موقوف لمشكلة). الطلب يمشي لهذا البانل **بالضبط**، وكان البانل متوقف **يستنى فيه** (ما يتحوّلش لبانل آخر، والـGuard يعلمك).
- الأولوية: **ربط الدورة ببانلها (🤖)** ← **البانل الي اخترتو للطلبات** ← بوت خدمة منفصلة (V148) ← `GUARD_PANEL_ID`. كان ما اخترت شي، كل شي كيما قبل.
- نفس الأسماء تتحط في اختيار 🤖 متاع كل دورة.

---

## V150 — تقرير Binance مقتصر: TXID · المستخدم · المنتج · الوقت · السعر

زر **📄 Binance Report** يبعث توا **جدولا واحدا** فيه تعاملات Binance برك، سطر لكل دفعة، من الأقدم:
`# · Date & time (UTC) · TXID · User ID · Username · Product · Price (USDT)`
- **تعاملات Binance** = كل دفعة تحقّق منها البوت على Binance (on-chain، Off-chain، Binance Pay). **ما يدخلش**: CryptoBot وNOWPayments، والطلبات المدفوعة من رصيد المحفظة، ورصيد الأدمن.
- **المنتج**: لو الدفعة دفعت طلب ← اسم المنتج ×الكمية. لو شحن محفظة ← **"Wallet top-up"**. لو TXID اتحقّق وما تسجّلش لا طلب ولا رصيد ← "— (no order or credit recorded)" (ما يتخترعش منتج).
- **السعر بكل أجزائو العشرية**: مبلغ محجوز كيما 10.003 يبقى 10.003 (ما يتقرّبش لـ10).
- إيداعات شافها Binance وما تقيّدتش (محجوزة للمراجعة، تستنى تطابق) **ما تتحطّش في الجدول**، لكن **عددها يتذكر** في الرسالة باش ما يتخبّى شي.
- الأزرار: **All time · Last 30 days · Last 90 days · 🔒 anonymised** (يبدّل المستخدم برمز ثابت U-xxxxxx من غير username). يجيك **Excel + CSV**. إيميلات الحرفاء ما تتحطّش.
- التقرير المفصّل القديم (الطلبات، البوابات الأخرى، صفحة Notes...) باقي، زر **📚 Full detailed report** منفصل.

---

## V149 — تقرير Binance + إيميلات البوت الأصلي + إصلاح إشعار الـAPI

### 1) "🔌 New API Order Paid" ما عادش يطلع في بوت الدعم
كان `index.js` يبدّل `app.get('bot')` ببوت الدعم (باش ردود الدعم تخرج منو)، والإشعار يستعمل نفس المتغيّر فيطلع من بوت الدعم. توا يستعمل `storeBot` (البوت الأصلي) ويوصل لكل الأدمنز من هناك. (مهام التسليم اليدوي تبقى كيما هي في بوت الدعم، لأنو هو الي تتعالج فيه.)

### 2) 📄 Binance Report — زر في لوحة الأدمن الرئيسية
اضغط **📄 Binance Report** ← اختار: **All time** / **Last 30 days** / **Last 90 days** / **All time — users anonymised**. يجيك:
- **ملف Excel** بـ6 صفحات: **Summary** (عدد المدفوعات ومجموعها وحسب الطريقة) · **Transactions** (كل دفعة مرتبة زمنيا من الأقدم: التاريخ بالثانية، الطلب، المستخدم والـusername، المنتج، المدة، المبلغ والعملة، الطريقة/الشبكة، **TXID**، محفظة المستلم والمرسل، حالة الدفع والطلب، تاريخ التسليم، رقم الرسالة، **سلسلة الربط TXID → مستخدم → طلب → منتج → دفع → تسليم**، ومصدر البيانات) · **Orders** (كل الطلبات وشنوّا موّلها) · **Per user** · **Credits without TXID** (رصيد بلا دفع: أدمن، إحالة، استرداد) · **Notes**.
- **ملف CSV** لنفس جدول المعاملات.
- الربط **دقيق مش تخمين**: عند كل دفعة يكتب البوت صف في السجل بنفس الـTXID (إيداع ← المحفظة، أو شراء ← الطلب).
- التحويل الداخلي (Off-chain) يتعرّف عليه بأي صيغة. دفعة اتحقّقت وما تسجّلتش كاملة تتعلّم **CHECK**، ودفعة محجوزة للمراجعة أو تستنى تطابق تتعلّم **PENDING**.
- **الي ما يسجّلوش قاعدة البيانات يتقال بصراحة في صفحة Notes** (مثلا **محفظة المرسل ما تتخزّنش**: Binance ما تعطيهاش للبوت).
- **الخصوصية**: إيميلات الحرفاء **ما تتحطّش** أبدا. النسخة **anonymised** تبدّل المستخدمين برمز ثابت لكل واحد (U-A1B2C3) من غير ID ولا username.
- يخدم بقاعدتك الحقيقية: يقرأ الأعمدة الفعلية للجداول (used_txids, transactions, orders, products, CryptoBot, NOWPayments, deposits, manual_deliveries, chatgpt_subscriptions...).

### 3) 📧 Emails — إيميلات البوت الأصلي (ChatGPT ← 📧 Emails)
- تورّيك الي **دفعوا وما تدعاوش** (ويفصل التجديدات: هذوما أصلا في الـworkspace)، وعدد المقاعد النشطة، وأي بوت دعوات باش يستقبلهم وحالتو.
- **📤 Send N to the invite bot**: يبعثهم للبوت العامل (وكان ربطت دورة ببانل يمشيلو هو). الي اندعى ولا في الطابور يتخطّى، فالإرسال مرتين آمن. وتحصل على ملخّص بالنجاح والفشل وسببو.
- **📋 Show them to copy**: الإيميلات سطر سطر. **📄 Export all seats (CSV)**: كل المقاعد (منتظر ونشط).

---

## V148 — بوت دعوات مستقل لكل بانل، وواحد برك يخدم (يحتاج Guard build 34)

**ChatGPT ← 🤖 Invite bots**: كل بانل عندو بوت دعوات مستقل (خدمة Railway + بوت تيليجرام خاص بيه)، والمتجر هو **لوحة التحويل**:
- القائمة تورّيك كل بوت: 🟢 يخدم · ⚪ مطفي · 🟡 ما عندوش جلسة · 🔴 ما يتوصلش · 🟠 نسخة قديمة — وكم دعوة تستنى في طابورو. والي يمشيلو الطلبات الجديدة معلَّم **👉**.
- **▶️ Make “X” the working bot**: يورّيك قبل ما يعمل شنوّا باش يصير (**شكون ينطفي، شكون يشتغل**) ثم يطفّي البقية **قبل** ما يشغّل X (ما يخدموش مع بعضهم)، ويوجّه الطلبات الجديدة لـ X.
- **أمان**: بوت **فيه دعوات تستنى** ما ينطفيش إلا كان تضغط **⚠️ Switch anyway** (الدعوات ما تضيعش، تستنى لين تشغّلو). X يتفحّص **قبل** أي إطفاء (يتوصل؟ السر مطابق؟ عندو جلسة؟ نسخة 34+؟) ولا شي يتبدّل كان ما ينفعش. كان صدفة جات دعوة وقت التحويل ← يتراجع على كل شي. كان X ما قدرش يشتغل ← يرجّع الي طفّاهم.
- **➕ Add a bot**: `الاسم العنوان` (مثلا `دورة 20 https://guard-20.up.railway.app`). ما يتسجّلش كان ما يردّش، ولا السر غالط (باش غلطة كتابة ما تبعثش طلبات لعدم).
- إلغاء طلب يسأل **كل** البوتات (الطلب ممكن في بوت موش هو العامل توا).
- **القديم يبقى كيما هو**: كان ما تسجّل حتى بوت، كل شي يمشي لـ`GUARD_AUTO_INVITE_URL` كيما قبل. وربط الدورة ببانل (V147) يبقى أقوى من البوت العامل.
- دليل النشر خطوة بخطوة: `GUIDE-bot-per-panel.md` في zip الـGuard. **ثلاث قواعد**: توكن تيليجرام لكل بوت · `id` فريد لكل بانل في `PANELS_JSON` · نفس السر في الكل.

---

## V147 — كل دورة تدعو في بانلها (يحتاج Guard build 33)

**المشكلة**: المتجر كان يبعث **كل** الدعوات لبانل واحد ثابت (`GUARD_PANEL_ID`)، ولا يعرف الدورات. وكل دورة هي workspace مستقل (تاريخ فوترة مستقل)، فالزبون الي شرى دورة 9 يلزم يتدعى في بانل دورة 9.

**الحل**: بوت دعوات واحد، **بانل لكل دورة** (موجود من قبل في الـGuard)، والمتجر يختار البانل **حسب دورة المقعد**.
- **كيف يعرف دورة المقعد**: مقعد دورة "Day 11 → Day 9" ينتهي دايما يوم 9 (شراء جديد، تجديد كامل، وحتى الأيام الأولى لمقعد منقول). فنربطو الدورة بنهايتها.
- **لوحة الأدمن ← 📅 Manage Cycles**: قدّام كل دورة زر **🤖** نختار منو البانل (الأسماء تتجاب من بوت الدعوات نفسو، كان ما يتوصلش تكتب الاسم). الشاشة تذكر كل دورة وبانلها.
- **دورة غير مربوطة**: تمشي للبانل الافتراضي (`GUARD_PANEL_ID`) كيما قبل. **ما يتبدّل شي كان ما ربطت حتى دورة.**
- **وضع صارم**: طلب دورة مربوطة يمشي لبانلها **بالضبط**، **ما يتحوّلش أبدا لبانل آخر** (حتى لو بانل الدورة موقوف، ولا ما عندوش جلسة بعد: الطلب يستنى في طابورو والـGuard يعلمك). الاسم غالط ← الـGuard يرفض والمتجر يعلمك.
- **تنبيه جديد**: كان الطلب ما وصلش للـGuard (البوت طافي، بانل غالط…) تجيك رسالة "⚠️ Order #… was NOT handed to the invite bot" بالسبب. قبل كان سطر في اللوغ برك والزبون يبقى بلا دعوة وما حد يدري.
- إلغاء الطلب يبعث اسم بانل الدورة للـGuard.

---

## V146 — قبول التحويل الداخلي (Off-chain) + السعر المخصّص من كمية معيّنة

### 1) Binance Off-chain Transfer
**العطب**: التحويل من حساب بينانس لحساب بينانس ما عندو TxID بلوكتشين. بينانس يوريه كـ `Off-chain Transfer 418351948005`. اللصق اليدوي كان يرفضو بـ "Invalid TxID format" لأنو يستنى hash (64 حرف). (الإيداع **التلقائي** كان يقبلو أصلا.)
**توا**: الزبون ينجم يلصق **الرقم برك** (`418351948005`) ولا `Off-chain Transfer 418351948005` بأي شكل، في **شحن المحفظة** وفي **دفع طلب بـ USDT**.
- يتبحث عنو في سجل إيداعات حسابك. التحويل الداخلي ما فيهش شبكة وعنوان بلوكتشين، فما نفرضوهمش عليه (يخصّو فقط يكون USDT ومبلغو يطابق الحجز، ويخضع لنفس نافذة الوقت).
- **الحماية من الاستعمال المزدوج**: نفس التحويل يتحسب مستعمَل بأي شكل: `418351948005` = `Off-chain Transfer 418351948005` = `off-chain transfer: 418351948005`. وأي سجل قديم محفوظ بالصيغة الأخرى يتعرف عليه.
- الحجز يتلقّى على أي شبكة (BEP20/TRC20/TON) لأنو ما فما شبكة. غير صاحب الحجز يتشحن. مبلغ ما يطابق حجز ← مراجعة يدوية، ما يتشحنش لحدو.
- رسالة الخطأ وتعليمات الدفع ولّاو يذكرو الرقم هذا (عربي/انجليزي/فيتنامي/اسباني).

### 2) السعر المخصّص يبدا من كمية معيّنة
**العطب**: العمود `min_qty` موجود في قاعدة البيانات لكن **ما ينقرأش**: السعر المخصّص يتطبّق من أول وحدة، وما فما حتى طريقة تحطّ الكمية الدنيا ولا تبدّل سعر موجود.
**توا**:
- في إدخال السعر: **`x20`** = السعر يبدا من 20 وحدة (أقل من هكا يدفع السعر العادي)، **`q100`** = السعر يغطي 100 وحدة في المجموع. مثال: `3.50 x20 q100 جملة`.
- الشراء يطبّق الكمية الدنيا فعلا، وكان عندو شرائح (من 10: 7$، من 50: 5$) الأعلى المستوفاة تتطبّق. تحت الحد الأدنى: السعر العادي (بما فيه أسعار الجملة متاع المنتج).
- **✏️ تعديل** قدّام كل سعر مخصّص (قبل كان حذف وإعادة إنشاء برك): اللي ما تذكرو يبقى كيما هو. `x30` برك يبدّل بداية الكمية، `2.90` برك يبدّل السعر، `q0` يشيل حد الوحدات، `-` في الآخر يمسح الملاحظة. تنجم تبدّل بداية شريحة لكن مش لشريحة موجودة قبل.
- الحريف يشوف في صفحة المنتج "Your special price: 6.00$ from 20 units" وفي ملخّص الطلب: "سعرك الخاص يتطبّق من 20 وحدة".
- الـ API للموزّعين: `special_price.min_quantity`.
- **القديم يبقى كيما هو**: سعر مخصّص بلا حد أدنى يتطبّق من أول وحدة.

---

## V145 — تعديل اشتراك مفعَّل + إعلام الزبون

**`/setdates <order> <أول يوم> <آخر يوم> [ملاحظة للزبون]`** يخدم توا على الاشتراك المفعَّل زادة.

على مقعد **مفعَّل** (الزبون يعرف تواريخو) البوت **ما يبدّل حتى شي قبل ما تأكّد**، ويورّيك:
- التواريخ الحالية والجديدة وعدد الأيام،
- **نفس الرسالة بالضبط الي باش توصل الزبون**،
- تحذير 🚨 كان التاريخ الجديد في الماضي (المقعد يولّي منتهي).
وتحتو 3 أزرار: **✅ طبّق وبلّغ الزبون** · **🔕 طبّق من غير ما تبلّغو** (لتصحيح غلطة ما لاحظها) · **❌ إلغاء**.

- **الملاحظة**: كل كلمة بعد التاريخين تتبعث للزبون (مثال: `/setdates 20439 2026-10-05 2026-11-05 تم نقل حسابك لبانل جديد`).
- الزبون يتبلّغ برسالة: "📅 Your subscription dates were updated" مع تاريخ الانتهاء الجديد (والقديم) وملاحظتك.
- **كان الزبون حاجب البوت**: التواريخ تتبدّل، ويقلك البوت "ما نجمتش نبعثلو، قلّو انت".
- كل ضغطة تخدم **مرة وحدة** (الضغط الثاني ما يعاودش يبعث)، وصالحة 15 دقيقة.
- **التذكيرات** بالانتهاء تتبع التاريخ الجديد وحدها، وعلامات "ذكّرتو" القديمة تتصفّر.
- **سجل** لكل تعديل (من، قبل، بعد، بلّغت ولا لا، الملاحظة) في جدول `cgb_date_edits`.
- البطاقة الخضراء تبقى خضراء وتولّي فيها سطر: "Dates changed on …: 2026-10-30 → 2026-11-05 — customer told"، وفيها زر **✏️ Change dates**.
- **ما يتبدّلش**: السعر الي دفعو، وحالة الاشتراك. المقعد **المنتهي** ما يتعدّلش (لازم تجديد)، ولا الملغى، ولا غير المدفوع.
- مقعد **غير مفعَّل** يتبدّل فورا كيما قبل، من غير تأكيد ومن غير إعلام الزبون.

---

## V144.2 — تجديد الدورة المحذوفة (5 ← 9 الشهر الجاي) + تسليم بلا أوسمة `<code>`

### 1) ChatGPT Business: التجديد
**العطب**: التجديد كان ياخذ نهايتو من "أحسن دورة لمشتري جديد اليوم" (تتبدّل كل ما تزيد دورة ولا تحذف وحدة). بعد حذف دورة، كل التجديدات ولّات تنتهي يوم 30: زبون مقعدو ينتهي 5 تجدّد 5 → 30 (25 يوم بسعر شهر كامل).

**القاعدة توا** (التجديد يتبع دورة الزبون):
- **مقعدو ينتهي في نهاية دورة موجودة** ← يتجدّد لنهايتها الجاية: دورة كاملة، السعر الشهري.
- **ما فما دورة تنتهي هناك** (دورتو تحذفت وتنقل لبانل دورة أخرى) ← التجديد يبدا بـ**الأيام الزايدة** لين أقرب نهاية دورة (بسعر نسبي لأيامها برك)، **وبعدها الشهر الكامل**. مثال: مقعد ينتهي 5 أكتوبر والدورة الجديدة تنتهي 9 ← يتجدّد **من 5 أكتوبر لـ 9 نوفمبر = 35 يوم**: 4 أيام (`4/29 × السعر الشهري` = 2.10$) + شهر كامل (15.20$) = **17.30$**. وبعدها مقعدو ينتهي 9 نوفمبر ويولّي عادي: التجديد الجاي 9 نوفمبر ← 9 ديسمبر بالسعر العادي.
  أشهر أكثر: الأيام الزايدة + الأشهر كاملة (شهرين: 5 أكتوبر ← 9 ديسمبر).
- مقعد منتهي، ولا نهاية يدوية ("Set exact end time") ← كيما قبل.
الزبون يشوف قبل ما يدفع الفترة والسعر وسطر يشرحلو علاش.

**للطلبات الي تخلصت بتواريخ غالطة** (مثل #20439):
- **`/checkrenewals`**: كل تجديد مدفوع ما تفعّلش: الغالط مع التواريخ الصحيحة، **المبلغ الي دفعو، السعر الصحيح، وقداش تردّلو** (↩ بـ ➕ Add User Balance) وأمر جاهز.
- **`/setdates <order> <أول يوم> <آخر يوم>`**: مثال `/setdates 20439 2026-10-05 2026-10-09`. يبدّل التواريخ ويعاود يرسم بطاقتك في نفس المكان. **السعر الي دفعو ما يتبدّلش**: الفرق تحاسبو انت.
- زر **✏️ Change dates** في البطاقة.
- ما يتبدّلش: مقعد تفعّل، ولا ملغى، ولا ما تخلصش.

### 2) التسليم: "CODE CODE"
**العطب**: العناصر تتخزّن بوسم `<code>` (من الي تنسخو)، والتسليم يزيد عليها `<code>` ثانية، وملف الـ .txt الي يتبعث للروابط الطويلة يتكتب بالأوسمة نفسها: `<code>https://…</code>` حرفيا.
**توا**:
- الملف يتبعث **نص عادي**: الروابط برك، واحد بعد واحد.
- المخزون يتخزّن **بلا** `<code>`/`<pre>` (حتى لو لصقتو بيهم). والمخزون القديم الي فيه الوسم يتسلّم بوسم واحد (ما يتكرّرش).
- محتوى فيه `<` ولا `>` ولا `&` (كلمة سر مثلا) يتأمّن، تيليجرام كان يرفض الرسالة الكل.
- نفس الشي في "My Orders" وفي معاينات الأدمن والدعم.
- إصلاح صغير: رسالة "Referral Cashback: $NaN (undefined%)" الفارغة ما عادش تتبعث لما الطلب أقل من الحد الأدنى للكاشباك.

---

## V143 — 🎁 Referrals: إيقاف + أداة تتبع

**الأدمن ← 🎁 Referrals** (زر جديد في القائمة الرئيسية).

- **🔴 Turn the programme OFF**: يوقف **كل** أرباح الإحالات الجديدة: الكاشباك الدائم (2%)، ومكافأة أول شراء (0.20$)، وفتح VIP للمُحيل بعد 3 إحالات. **الي ما يتبدّلش**: الرصيد الي في المحافظ، والـ VIP الي تفتح قبل. روابط الإحالة الجديدة تبقى تتسجّل باش تكمل التتبّع. وكي يفتح الحريف شاشة الإحالة يلقاها تقول "غير متاحة حاليا" (ما فيهاش رابط ولا وعود).
- **🚫 Block his referral earnings**: تحجب شخص واحد برك، والبرنامج يبقى يخدم لغيرو. ما يتلمسش رصيدو.
- **🏆 Who earns most**: ترتيب المُحيلين بالأرباح، وعدد الي أحالهم وكم منهم اشترى. 🚩 على الي فيه علامة تحذير.
- **تفاصيل كل شخص**: كم ربح، كم رصيدو الآن، كل حساب أحالو (كم طلب، كم صرف، **وكم أعطاه**)، آخر العمولات، وعلامات التحذير:
  - 🚩 5 حسابات أو أكثر تصنعوا في أقل من ساعة.
  - ⚡ أغلب الي اشتروا اشتروا في أقل من 10 دقايق من الانضمام.
  - 🟰 كل المشترين صرفوا نفس المبلغ بالضبط.
  هذي **علامات للفحص مش دليل**.
- **📄 Export CSV**: كل العمولات (التاريخ، المُحيل، المُحال، الطلب، المبلغ).
- لسحب حريف: ادفعلو يدويا ثم **➖ Remove User Balance** (فيه اختصار في شاشة الشخص).

---

## V142.1 — بوت الدعم: كل طلبات الحريف (صفحات)

- **الي صار**: زر "📦 Their orders" كان يوريك آخر 20 طلب برك ويكتب "…and 57 more" من غير ما تنجم تشوف الباقي، وهذا بالضبط الوقت الي تحتاج فيه الطلبات القديمة (refund، "ما وصلنيش طلب #15329").
- **توا**: كل 20 طلب في صفحة، وتحت أزرار **◀ Newer / 2/4 / Older ▶** و **⏮ Newest / ⏭ Oldest**. فوق القائمة: عدد الطلبات، ومجموع الي تسلّم، والصفحة (مثلا "orders 21–40 of 77").
- كل حالة ليها أيقونتها: ✅ تسلّم · ⏳ معلّق · ❌ ملغى · 🕐 ينتظر التسليم · 💳 ينتظر الدفع · ↩️ مسترجع.
- عنوان المنتج يتأمّن (ما يكسرش الرسالة كان فيه رموز HTML).

---

## V142 — منتجات بلا خصم VIP

- **زر جديد في تعديل أي منتج: 👑 VIP Discount**. كي تفعّل "Remove the VIP discount here"، الـ VIP والحرفاء الي عندهم رتبة **يشريو المنتج هذا بسعرو العادي**. وتنجم ترجّعو بنفس الزر.
- يتبيّن في شاشة تعديل المنتج: `👑 VIP discount: ✅ Applies` ولا `🚫 Not applied`.
- **الي ما يتبدّلش**: أسعار الجملة (Bulk) تبقى لكل الناس (هي قائمة أسعار المنتج). والسعر الي تحطو لحريف واحد تبقى كيف ما هي.
- **الحريف** يشوف في ملخّص الطلب سطر: "Your 5% VIP discount does not apply to this product — it is sold at its normal price" (باش ما يسألش وين خصمي). الي ما عندوش خصم ما يشوفش السطر.
- يخدم في الشراء العادي وفي الطلب المسبق (Pre-order).
- يمان يعرف: `products_list` ولّى فيه `vip_discount: false` للمنتجات هذي، فما يوعدش بخصم عليها.
- المنتجات الحالية كلها تبقى كيف ما هي (الخصم يخدم) حتى تبدّلها انت.

---

## V141 — حتى 8 شرائح لأسعار الجملة

- كل منتج ولّى عندو **8 شرائح** (Tier 1 … Tier 8) بلاصة 4. شاشة Bulk Pricing تورّي الشرائح الي مضبوطة وزر **➕ Add Tier N** واحد للشريحة الجاية.
- كل الأسعار الي حطيتها قبل ما تتبدّل (تجرّبت على داتابيز بنسخة V140). الأعمدة الجداد تتزاد وحدها كي يقوم البوت.
- الحريف يشوف كل الدرجات: `2000 – 2499 … / 2500 – 2999 … / 5000+ 🔥`.
- شاشة الأدمن:
  - ترتيب الشرائح لازم يبقى سعر ينقص كي الكمية تزيد (نفس القاعدة).
  - تحذير ⚠️ كان الشريحة كميتها أكبر من حد الطلب (2000)، خاطر ما أحد يقدر يوصلها.
  - مثال "شنو يدفع الحريف" يورّي بداية كل شريحة.
- العدد الأقصى مكتوب في مكان واحد: `utils/bulkTiers.js` (`MAX_BULK_TIERS`). كان تحب أكثر من 8، بدّل الرقم هذاكا وقت التحديث الجاي.

---

## V140 — حد الطلب 2000 + شريحة رابعة للأسعار

- **الحد الأقصى للطلب الواحد**: من 500 لـ **2000**. القيمة تتخزّن في الداتابيز (`max_qty_per_order`)، فالتحديث ينقلها مرة وحدة من 500 لـ 2000. كان انت بدّلتها بيدك لرقم آخر (ولا 0 = بلا حد) ما تتمسّش.
- **شريحة رابعة** في Bulk Pricing: من الأدمن ← المنتج ← Bulk Pricing ← **➕ Add Tier 4**. اكتب الكمية والسعر، مثلا `2000 0.40`. كان تخلّيها فارغة، كل شي يخدم كيف قبل.
- الشريحة الرابعة تدخل في الحساب، وفي العرض للحريف (`1500 – 1999 … / 2000+ … 🔥`)، وفي تغيير السعر الأساسي (تتناسب معاه).
- ما تبدّلش: حد الـ API العامة (100 في الطلب) وحد API الموزّعين (50 في الطلب).

---

## V139 — تجديد روابط Gemini خرج من البوت

- بطلب المالك، التجديد ولّى في تطبيق منفصل على Vercel (`diginest-vercel-fast`)، وتنحّى من البوت الكود الي تزاد في V137 (`services/geminiRefresh.js` والتغييرات في التسليم).
- البوت يسلّم الروابط كيف ما هي في المخزون، كيف قبل V137. `GVL_AUTH` ما يلزمش في Railway، وكان زدتو تنجم تفسخو.
- الإضافة للمخزون بملف .txt (V138) مازالت تخدم.
- مع التطبيق تنجم:
  - تجدّد الروابط فيه وترفع `refreshed-links.txt` للبوت بملف.
  - ولا تحط في المخزون "روابط الحريف" (Direct customer links) الي تتجدّد كي يحلّها الحريف.

---

## V138 — إضافة المخزون بملف .txt

- في **Large Stock Upload** (وزادة الإضافة العادية للمخزون) تنجم تبعث **ملف .txt** حتى 20 MB.
- كان الملف فيه `AYMEN` يتقسّم عليها كيف العادة، وإلا **كل سطر عنصر**، وهذا يناسب روابط Gemini.
- الـ `message.txt` الي يعملو Telegram Desktop كي تلصق نص طويل يخدم مباشرة.
- البوت يقلك قداش من عنصر قرا ويورّيك الأول، ومبعد اكتب `DONE` كيف العادة.
- جرّبتها: 3000 رابط (1 MB) تحفظو في 25 ms.

---

## V137 — تجديد روابط Gemini في الخلفية

- كل رابط `serviceactivation.google.com/subscription/new/...` في أي طلب يتجدّد عند المورّد **لحظة التسليم**، والحريف يستلم الرابط الجديد كرابط عادي.
- يخدم في كل طرق التسليم: الشراء بالرصيد، TxID / Binance، CryptoBot، تسليم الطلبات المسبقة، API v2، وAPI الموزّعين v1.
- الكميات الكبيرة: 6 روابط في نفس الوقت، وأقصى حد 90 في الدقيقة (حد المورّد 100).
- رابط ما تجدّدش (المورّد ما يعرفوش، ولا عطل): يتسلّم كيف ما هو ويوصلك تنبيه برقم الطلب.
- سجلّ الطلب ("طلباتي") يحفظ الرابط الجديد.
- المنتجات الأخرى ما يتمسّهاش.

**لازم**: زيد في Railway → Variables:
`GVL_AUTH` = قيمة `auth` متاع المورّد

(اختياري: `GVL_PER_MINUTE` و `GVL_CONCURRENCY`.) بلا `GVL_AUTH` الروابط تتسلّم كيف ما هي، كيف قبل.

---

## V136 — مبلغ الإيداع بزوز أصفار

- المبلغ ولّى يجي هكا: `10.001` لين `10.009`، يعني الزيادة أقل من سنتيم.
- كان التسعة محجوزين في نفس الوقت: `10.0011` لين `10.0099`، وفيه زادة زوز أصفار.
- ونادراً: `10.011` لين `10.099`.
- ما فماش ثلاثة أصفار كيف `29.000350`.
- الرسالة متاع الحريف ولات تقول إنو الزيادة أقل من سنتيم وتتزاد كاملة لرصيدو.

---

## V135 — زيادة صغيرة في مبلغ الإيداع

- الزيادة الي تتحط باش نعرفو الإيداع ولات أقل من 10 سنتيمات في الحالات العادية:
  1. `10.01` لين `10.09`
  2. كان التسعة محجوزين في نفس اللحظة: `10.011` لين `10.099`
  3. ونادراً برشا: `10.101` لين `10.999`
- قبل كانت توصل لـ `10.27`. والزيادة ديما تتزاد كاملة لرصيد الحريف.
- كل شبكة عندها الأرقام متاعها، وما ينجمش زوز حجوزات مفتوحين يكون عندهم نفس المبلغ.

---

## V134 — تصليح الليستات الطويلة

- في V133، كي تكون المحادثات برشا (الخاص ولا الدعم)، الصفوف كانت تدخل في بعضها وما تتقراش، والضغطة تطيح على الصف الي بحذاه.
- توا الصفوف ما تنكمشش مهما كان العدد، والليستة تتحرّك (scroll) عادي. الحجم المصغّر متاع V133 ما تبدّلش.
- جرّبتها بـ 100 محادثة دعم و 40 محادثة خاصة.

---

## V133 — تطبيق يمان أصغر ويجي على قد الشاشة

- الصفوف في الخاص والدعم ولاو أصغر (~46px بلاصة ~64px)، يعني تبان محادثات أكثر في الشاشة.
- الدوائر (الحرف الأول) والأيقونات تصغّرو، والعنوان وشريط الكتابة ولاو أخف.
- الأحجام تتبدّل حسب عرض الشاشة، وتصغر زادة في التليفونات الضيقة (أقل من 380px).
- كل الميزات كيف ما هوما، بدّلت الأحجام برك.

---

## V132 — مزامنة الإيداعات اللحظية · يمان يعرف شنوة أكّدت · ألوان

- **مبلغ الإيداع بزوز أرقام** (`29.37` بلاصة `29.000350`). السنتيمات تتزاد كاملة للحريف.
- **مزامنة لحظية**: كل 40 ثانية (`DEPOSIT_SCAN_SECONDS`) البوت يقرا Binance ويزيد المبلغ المحجوز وحدو، بلا TxID. يغطّي TON (الـ hash يختلف ديما) والتحويلات الداخلية Off-chain. نفس القواعد: الحجز لازم يكون متاع الحريف وقبل التحويل، وما يتزاد شي مرتين.
- **تصليح TON**: الـ fallback بالمبلغ ولّى يشوف كان حجوزات الحريف نفسو، ما عادش يتّهم حريف بريء بإنو "يسرق".
- **يمان**:
  - يوصلو شنوة أكّدت بالأزرار قبل رسالتك الجاية.
  - يرفض يحضّر نفس الإضافة مرتين.
  - يثبّت الـ TxID قبل ما يتبعث للموديل.
  - عندو `system_guide` يشرح السيستام الكل.
- **تنبيهات قصيرة**: الحوايج المتشابهة تتجمّع في سطر واحد، وأقصى حد 5 أسطر.
- **ألوان** في الخاص والدعم: 🔴 ما تقراوش ← 🟢 جاوبت ← 🟡 قريتهم وما جاوبتش.

---

## V131 — يمان يربط الأحداث · قسم الدعم · المحادثات المشاهدة

- **ذاكرة يمان**: كل رد يتحفظ معاه شنوة عمل (الأداة، الحريف، النتيجة)، ويتذكّر الحريف الي يخدم عليه 45 دقيقة. "ومساج" / "زيدو" بلا اسم = نفس الحريف. حد قطع المحادثة طلع من 12k لـ 24k.
- **ما عادش يرد فارغ**: كان عمل عملية وما كتب شي، يكتب وحدو شنوة عمل.
- **التصليح**: "شبيك"، "بهيم"، "ما فهمتش"… ← يمان يعرف إنك تصلّحلو، يصلّح ويحفظ قاعدة. التعلّم الليلي يقرا العمليات والتصليحات.
- **الإيداعات**: الإيداع المتحقق منه في Binance يتحضّر بمبلغو الحقيقي في مسودة وحدة (حتى `AGENT_VERIFIED_CREDIT_CAP`، افتراضياً $500). ما عادش $0.01، وما عادش "$20 والباقي من /admin". الـTxID يتسجّل كي تأكّد، وما يتزادش مرتين.
- **المحادثات الخاصة**: الجديدة فوق، الي جاوبت عليهم في الوسط، والي شفتهم لوطة بـ 👁 (في التطبيق برك، الشخص ما يشوفش ✓✓). رسالة جديدة ترجّعها فوق، ويمان ما ينبّهكش على محادثة شفتها.
- **قسم «رسائل الدعم»**: محادثات بوت الدعم، تجاوب منها (الرد يخرج من بوت الدعم)، ✨ اقتراح، و«يمان يتكفّل» يحضّر كل شي ويستنى موافقتك.
- **زر الإرسال على اليمين.**

جدول جديد واحد (`business_seen`) يتصنع وحدو. متغيّر اختياري: `AGENT_VERIFIED_CREDIT_CAP`.

---

## ⚠️ Before you deploy

| Item | Why it matters |
|---|---|
| Add the `ADMIN_ID` variable | Your numeric Telegram id. Used by the support bot, the ChatGPT bot and admin pushes. Without it the code falls back to a hard-coded id. |
| `DB_PATH` must point at a Railway **Volume** | Otherwise SQLite is wiped on every deploy and everything below is lost with it. |
| Set `deposit_cutoff_ms` to "now" | Blocks every historical TxID immediately — see the security section. |

`ADMIN_ID` is the only new environment variable. Everything else is configured
inside the bot under `/admin → ⚙️ Settings`.

---

# Part 1 — Support bot

## What was wrong

`support-bot.js` sent `"✅ Your message has been sent"` at the end of every
single `bot.on('message')` with no condition, so the customer got it after each
message. `is_read` existed in the table but was only used to count unread
threads for the admin — nothing was ever shown to the customer. And `showChat`
replayed only the last 15 messages via `messages.slice(-15)`, with no way to go
further back.

## What changed

* The per-message auto-reply is gone. The welcome is sent **once per customer
  ever**, latched in `support_threads.welcomed`.
* Read receipts. The customer sees a single status line:
  * `✓ Sent` — stored, support has not opened it
  * `✓✓ Read by support · HH:MM` — a staff member actually opened the chat

  The line is **edited in place**, so ten messages produce one indicator rather
  than ten. State lives in `support_threads` plus
  `support_messages.is_read` / `read_at`, so it is still correct after a restart.
* Full history: pagination (`⬆️ Older` / `⬇️ Newer`), date separators, a
  timestamp on every message, and a clear 📩 Customer / 📤 Support split.
* Attachments can be replayed per page.
* Customer search, and a `📦 Their orders` shortcut inside the chat.
* Staff is now anyone in `ADMIN_IDS`, not only `ADMIN_ID`.

---

# Part 2 — Refund eligibility

## What was wrong

There was no eligibility field at all. `refund_request_start` filtered only on
`status === 'delivered'`, so every delivered order could be refunded.

## What changed

* `Edit Product → 🔄 Refund Eligibility` toggles a product.
* Non-eligible products are filtered out of the customer's refund list.
* Eligibility is re-checked **server-side three times**: when listing, when the
  request is opened, and again at final submit. A forged callback is rejected
  with a clear message.
* The product page warns the buyer *before* purchase when refunds are
  unavailable.

New column: `products.refund_enabled` (default `1`, so nothing changes until you
opt a product out).

---

# Part 3 — Order history

## What was wrong

`ordersListKb` did `orders.slice(0, 10)`. A customer with more than ten orders
simply never saw the older ones — this is the "some products don't appear" issue.

## What changed

* The cap is gone; nothing is hidden.
* Pagination (8 per page) plus date filters: **All / 7 days / 30 days / This
  month / Last month**.
* The header shows "Showing X of Y total" so the customer can see the list is
  complete.
* Manual-delivery orders show their live stage (🕐 waiting, ⚙️ in progress).

---

# Part 4 — Manual delivery

## What was wrong

Every purchase went through `deliverOrder`, which consumes stock immediately.
There was no alternative path for products you hand over yourself.

## What changed

New column `products.delivery_type` (`'auto'` | `'manual'`), toggled from
`Edit Product → 🚚 Delivery Method`.

For a manual product, on successful payment the order becomes
`awaiting_delivery`, **stock items are not consumed**, and a task is opened in
`manual_deliveries`.

Guarantees, and where they come from:

| Guarantee | Mechanism |
|---|---|
| Never created before payment succeeds | the task is opened only after the atomic charge/settle transaction returns `ok` |
| Never duplicated for one order | `UNIQUE(order_id)` + `INSERT OR IGNORE` |
| Never disappears before it is done | it is a database row, not a message |
| No repeated admin pings | `notifyAdmin` dedupe key + `notified_at` latch |

Works on all four payment paths: wallet, USDT, Binance Pay, CryptoBot.
Statuses: `pending → processing → delivered`, plus `cancelled` (cancelling
refunds the wallet automatically).

---

# Part 5 — Manual delivery panel

Available in **both** places, with identical data:

* Support bot: `/manual` or the 📦 button in the inbox
* Admin panel: `/admin → 📦 Manual Delivery`

Status tabs with counters, a 🆕 badge on unreviewed tasks, newest-first ordering,
search (order no. / task id / customer / product / email), and per-task actions.

---

# Part 6 — Stock alerts

## What was wrong

`checkAndNotifyStockLevel` published to the public channel only. Nothing reached
the admin, there was no duplicate protection, and no configurable threshold.

## What changed

* Fires at **0** (sold out) and at the **low threshold**.
* Threshold is per product (`products.low_stock_threshold`), falling back to the
  global `low_stock_threshold_default` setting.
* Latching via `oos_notified` / `low_notified`: sell out → **one** alert; stays
  at zero → silence; restock and sell out again → a **new** alert.
* Hooked into every stock mutation: purchases and all six admin stock actions.
* The alert carries product name, id, price, remaining stock, timestamp, and a
  button that jumps straight to stock management.

---

# Part 7 — Admin notification centre

`/admin → 🔔 Notifications`

* Types: manual delivery, out of stock, low stock, refund request, support message.
* Unread / All tabs, unread counter, pagination, mark-all-as-read.
* Opening a notification marks it read and offers a deep link to the related
  task / request / product.
* Also pushed to `ADMIN_IDS`, `ADMIN_ID` and the optional `admin_notify_chat_id`
  channel.
* **Duplicate protection**: `dedupe_key` is `UNIQUE` and the insert is
  `INSERT OR IGNORE`, so the same event is stored exactly once no matter how many
  times the producing code path runs.

---

# Part 8 — Deposit security (critical)

## The vulnerability

The USDT deposit address is a **single shared address**. Every transfer to it is
public on BscScan / Tronscan — TxID, amount and timestamp included. The old code
treated "knows the TxID" as proof of ownership, which is not authentication at
all: anyone could read the explorer and claim any transfer nobody had claimed yet.

Confirmed in production on 2026-08-05:

```
[VERIFY] MATCH FOUND: amount=1117.7303 ... insertTime=1783860551000
Top-up credited: user=354712964 amount=1117.7303 method=USDT BEP20
```

`insertTime` corresponds to roughly 12 July — a **24-day-old** transfer, claimed
on 5 August. The same flaw explains the user whose BEP20 deposit "never
arrived": somebody else submitted their TxID first, so the real owner's attempt
hit the already-used guard.

## The fix — amount reservation

1. Pick network → 2. enter amount → 3. the bot reserves a **unique** figure
(e.g. `10.004731`) → 4. send exactly that → 5. submit the TxID.

A deposit is matched by **(network + exact amount + time window)**, not by who
types the TxID first. The TxID is now only used to look the transfer up.

### Checks applied, in order

| # | Check | Stops |
|---|---|---|
| 1 | TxID never used before | replay |
| 2 | Binance confirms status=1, USDT, our address | fake claims |
| 3 | Age within `deposit_max_age_minutes` | harvested old TxIDs ← the $1117 attack |
| 4 | Timestamp not in the future | clock manipulation |
| 5 | Amount matches a live reservation | random guessing |
| 6 | Reservation belongs to the submitter | front-running |
| 7 | Transfer post-dates the reservation | back-dating |
| 8 | Reservation consumed atomically | double-claim |

### Timers

| Setting | Value | What it measures |
|---|---|---|
| `deposit_max_age_minutes` | **15 min** | Age of the on-chain transfer when the TxID is submitted. This is the security control. |
| `deposit_intent_ttl_minutes` | **30 min** | How long a reserved amount is held before the transfer must be made. |
| `deposit_strict_mode` | `1` | **Keep at 1.** `0` restores the old, exploitable behaviour. |
| `deposit_cutoff_ms` | existing | Global hard floor — set it to "now" during an incident. |
| `PAYMENT_CONFIRM_VALIDITY_MIN` | 20 min | Unrelated: the order-payment session window in `utils/format.js`. |

### Why 15 minutes does not hurt honest users

From the production log, honest deposits are claimed 1–2 minutes after arrival
(the user is inside the flow), and Binance moves a deposit from status 0 to 1 in
5–46 seconds. 15 minutes leaves wide margin.

More importantly, `services/binance.js` **soft-fails** a late transfer
(`found: true, tooOld: true`) and lets `handlers/wallet.js` decide, because the
right answer depends on the reservation:

| Situation | Outcome |
|---|---|
| Late + valid reservation owned by the submitter | → manual review, credited by admin |
| Late + no reservation | → **hard refused**, never queued (the harvesting attack) |
| Late + reservation owned by someone else | → refused, logged as a theft attempt |

So the window can be tightened aggressively: legitimate failures degrade to a
manual approval, while the attack path is closed outright.

### Admin tools

* `🛡 Deposit Review` — pending / approved / rejected tabs. Approving credits the
  rightful user and records the TxID as used, so it can never be claimed twice.
* `↩️ Reverse a deposit` — `USER_ID AMOUNT [reason]`. The balance is allowed to
  go negative on purpose: if the thief already spent the money, the debt stays
  visible instead of silently vanishing. Written to `balance_reversals`.

---

# Part 9 — Fraud response

`/admin → 👥 Users → [user] → 🚨 Fraud: cancel all orders`

Shows a preview first, then two choices: cancel **without** refund (the default
for fraud) or cancel **with** refund.

In one transaction it:

* cancels every `pending` and `awaiting_delivery` order
* closes the attached manual-delivery tasks
* **returns the stock** and corrects `sold_count` / `sales_count` — otherwise a
  fraud wave silently destroys the inventory numbers
* **rejects the user's pending refund requests**, so stolen credit cannot be
  cashed out to an external wallet
* releases their open deposit reservations
* leaves `delivered` orders untouched and reports the count — those goods are
  gone and rewriting history would corrupt the accounting

---

# Database changes

## New columns on `products`

| Column | Default | Meaning |
|---|---|---|
| `refund_enabled` | `1` | `1` = refunds allowed, `0` = blocked |
| `delivery_type` | `'auto'` | `'auto'` = instant, `'manual'` = opens a task |
| `low_stock_threshold` | `0` | Per-product alert level; `0` uses the global default |
| `oos_notified` / `low_notified` | `0` | Latch flags; cleared automatically on restock |

## New column on `support_messages`

`read_at` — the exact moment support opened the message.

## New tables

| Table | Purpose |
|---|---|
| `support_threads` | ✓/✓✓ indicator state and the one-time welcome latch |
| `manual_deliveries` | Manual delivery tasks. `UNIQUE(order_id)` prevents duplicates |
| `admin_notifications` | Persistent admin inbox. `UNIQUE(dedupe_key)` prevents duplicates |
| `deposit_intents` | Amount reservations, with a partial UNIQUE index on open rows |
| `deposit_reviews` | Deposits held for manual approval |
| `balance_reversals` | Audit log of every reversal |

`orders.status` gains one new value: **`awaiting_delivery`** (paid, waiting on a
human). Existing statuses are untouched.

---

# Pre-existing bugs fixed along the way

| Bug | Impact | Fix |
|---|---|---|
| `logger` used but never required in `handlers/start.js` | `ReferenceError` 15+ times in the production log, on every referral attempt while the referral system was off | imported |
| `escapeHtml` undefined at `index.js:429` | crash on any text message while maintenance mode was on | imported from `utils/format` |
| 9 × `handleAdminCallback(bot, { ...query, data: { ...query.data, data: 'x' } })` | spread a **string** into an object, so `data` became an object and every regex silently failed. Broke: delete category, set category, toggle ChatGPT mode, delete billing cycle, activate/delete reseller, toggle referral, toggle VIP-new-only, VIP broadcast | pass the string directly |
| `ADMIN_RESELLER_NEW_NAME` / `ADMIN_RESELLER_BALANCE` had no text handler | "Add reseller" and "Add balance" did nothing at all | handlers implemented, with API-key generation |
| `db.prepare(...)` + undefined `userId` in `sendDelivery` | VIP unlock on referral purchase never ran, swallowed by `try/catch` | use `dbRaw.prepare` and `order.user_id` |
| `NOT NULL constraint failed: orders.quantity` | crash (×3 in the log) when a user confirmed an order from a stale message after the session expired | session validated before INSERT, friendly "session expired" message |
| Undefined `recovered` in the delete-order log | threw after a successful delete, showing a false error | removed from the log line |
| `admin_product_<id>` callbacks | dead links — that callback does not exist | point to `admin_edit_p_<id>` |
| `answerCallbackQuery(messageId, ...)` | `message_id` passed where `callback_query_id` was expected | corrected |
| `message is not modified` / `message to edit not found` | harmless Telegram races flooding the logs | filtered out of `unhandledRejection` |

---

# Test results

| Suite | Result |
|---|---|
| Migration & features | 27/27 |
| Deposit security (attack simulations) | 14/14 |
| Fraud response | 14/14 |

The security suite replays the exact $1117.73 incident, plus front-running,
replay, amount guessing, back-dating, 400 concurrent reservations with zero
collisions, and reversal leaving a negative-balance debt trail.

## Manual checklist after deploying

- [ ] Send two messages to the support bot as a customer → welcome appears once, one `✓` line
- [ ] Open the chat as staff → the line becomes `✓✓`
- [ ] Restart the bot → the `✓✓` state is still correct
- [ ] Disable refunds on one product → it disappears from the customer's refund list
- [ ] Place more than 10 orders on a test account → all of them are listed, filters work
- [ ] Set a product to manual, buy it → task appears, customer is told it is queued
- [ ] Deliver the task → customer receives it, task moves to ✅
- [ ] Drop a product's stock to 0 → one alert, no repeats; restock → alert re-arms
- [ ] Wallet → USDT → asks for network, then amount, then gives a unique figure
- [ ] `logger is not defined` no longer appears in the log

---

# Part 10 — Later fixes

## Balance comparison bug

A customer with `$1.00` shown against a `$1.00` price was told
**"Insufficient balance"** and could not buy.

Cause: the check was `balance < price - 0.001`, while the interface rounds to
cents. A stored balance of `0.9989` displays as `$1.00` but fails that test.

Fix: `hasEnough()` compares whole cents, restoring the invariant the interface
promises — *if the two displayed figures are equal, the purchase goes through*.
Applied to all three call sites (wallet purchase, manual-delivery purchase,
preorder).

| Balance | Displayed | Price | Old | New |
|---|---|---|---|---|
| 0.9989 | $1.00 | $1.00 | refused | **passes** |
| 0.9951 | $1.00 | $1.00 | refused | **passes** |
| 0.9940 | $0.99 | $1.00 | refused | refused |
| 5.0000 | $5.00 | $5.01 | refused | refused |

## Erase a customer's order data

`🚨 Fraud → 🧹 Erase their order data`, with two levels:

* **🧽 Wipe delivered content** — clears `delivered_content` on their orders and
  manual tasks, so they can no longer read the keys from "My Orders". The rows
  stay, so sales and stock figures remain correct. This is the normal choice.
* **🗑 Delete everything** — removes the order rows entirely. Irreversible, and
  revenue/sales statistics change because those purchases disappear.

Other customers' data is never touched.

## Stock alerts inside the Support Bot

New section: `/alerts`, or the `🔔 Stock Alerts` button in the inbox.

Tabs (All / 🔴 Out of stock / 🟠 Running low), unread counters, pagination, and
mark-all-as-read. It reads the shared `admin_notifications` table, so an alert
raised by the main bot appears here with the same read state — marking it read
in one place marks it read everywhere. Manual-delivery and support-message
notifications are filtered out of this section.

## Reduced the unique-amount suffix

The reservation suffix was `0.000100–0.009999` (up to one cent). It is now
`0.000101–0.000999` — **at most a tenth of a cent**, averaging 0.055 of a cent.

| | Old | New |
|---|---|---|
| Range | 0.000100 – 0.009999 | 0.000101 – 0.000999 |
| Average cost | 0.505 of a cent | **0.055 of a cent** |
| Values per base amount | 9900 | 899 |

The smaller range does not weaken anything: correctness comes from the partial
UNIQUE index on open reservations, not from the size of the range. A collision
simply causes a redraw.

### The suffix is not a fee

Network fees never touch the USDT amount: BEP20 gas is paid in BNB and TRC20 in
TRX/Energy. The exact figure the customer sends is the exact figure Binance
receives, and the whole of it is credited to their wallet. This is visible in
the production log, where amounts like `35.12544802` and `18.12959494` arrived
with full six-decimal precision.

### Separate: the CryptoBot fee

`handlers/wallet.js` adds a fixed fee on top of CryptoBot top-ups, controlled by
the `cryptobot_fee_fixed` setting (default `0.01`). That one **is** a real charge
to the customer. Set it to `0` in `/admin → ⚙️ Settings` if you do not want it.

---

# Part 11 — Support console rework

## The problem

Inline keyboards live on one specific message. Once a few notifications arrive,
the message carrying the buttons has scrolled away and there is no route back to
the inbox — the console becomes unusable exactly when it is busiest.

## Persistent navigation bar

Staff now get a **ReplyKeyboard** pinned to the bottom of the chat:

```
[ 📥 Inbox    ] [ 💳 Payments ]
[ 📦 Delivery ] [ 🔔 Stock    ]
```

It never scrolls away. Every section is one tap from anywhere.

Taps arrive as ordinary text, so they are intercepted **before** the reply
forwarding logic — otherwise tapping `📥 Inbox` during a conversation would send
the literal words "📥 Inbox" to the customer. A tap also abandons any
half-finished input, which is what a person expects from a navigation button.

New commands: `/menu` (show the console), `/payments`. `/close` now returns to
the console instead of printing a bare line.

The send confirmation now names the recipient — `✅ Sent to @username` — so it is
never ambiguous who received a reply.

## 💳 Payments section

Two different problems, clearly separated:

| Tab | Meaning | Action needed |
|---|---|---|
| ⏳ **Awaiting Binance** | The transfer exists on-chain but Binance has not credited it (`status != 1`) | None — it clears on its own |
| 🛡 **Needs review** | The deposit matched no reservation | A human decision, taken in the main bot |

### Pending deposit tracking

New table `pending_deposits`. When `verifyDepositByTxId` reports `status != 1`,
the attempt is recorded with the amount, network, on-chain age and a retry
counter. `ON CONFLICT(txid) DO UPDATE` means repeated attempts bump the counter
instead of creating duplicates, and the row is deleted the moment the deposit
clears.

Support is notified **once per deposit**, not on every retry.

The customer-facing message was also improved: it now shows the amount and
network, and states that support can already see the deposit — so they stop
opening support tickets about it, which is what the tangled log showed happening.

## Stock alerts now name the product

The alert list showed eight identical rows reading "Product is running low"
with only a timestamp to tell them apart — useless when several products are
low at once.

Cause: the product name was written into the notification `body`, but the list
screens render the `title`, which was a fixed string.

Fixed in `services/stockAlerts.js`:

| Before | After |
|---|---|
| `Product is out of stock` | `Out of stock — Netflix Premium 1 Month` |
| `Product is running low` | `Low stock (3 left) — CapCut Pro Team 1 Month` |

The low-stock title also carries the remaining quantity, so you can triage
without opening anything.

### Existing alerts are rewritten too

A one-off backfill in `database/db.js` lifts the product name out of the body of
alerts already stored, so the 17 rows currently in the list become readable
rather than only new ones. Notifications of other types are untouched.

### Duplicate icon fixed

The unread marker was 🔴, the same glyph as the out-of-stock icon, so unread
rows read `🔴 🔴 Product is out of stock`. The marker is now 🆕.

## Stock alerts: live list, not a log

Previously the section accumulated every alert ever raised — 17 rows, mostly
"running low", including products that had long since been restocked. It had
become a history nobody could act on.

It is now a **live status list** answering one question: *what is out of stock
right now?*

### What changed

| | Before | After |
|---|---|---|
| Low-stock alerts | Always on | **Off by default** (`stock_low_alerts_enabled`) |
| After restocking | Alert stayed forever | **Alert is deleted** |
| Tabs | All / Out of stock / Running low | None — one list |
| Empty state | Blank | "✅ Everything is in stock" |

`evaluateStock` now deletes a product's alerts as soon as `stock_quantity > 0`,
and re-arms the latch so a future sell-out raises a fresh one. A product that
sells out → is restocked → sells out again produces exactly two alerts, and only
ever one row in the list at a time.

### Existing rows are cleaned up

A one-off migration removes:

* every `stock_low` alert (the feature is off now)
* `stock_out` alerts for products currently back in stock
* orphaned alerts whose product was deleted

and re-arms the latches on everything currently in stock.

### Bringing low-stock alerts back

`/admin → ⚙️ Settings → 🟠 Low-Stock Alerts On/Off`, or set
`stock_low_alerts_enabled` to `1`.

---

# Part 12 — Console counters, live stock, per-customer pricing

## Support bot: every section shows its own count

The inbox and the console now carry live numbers, so you can see where the work
is without opening anything:

```
🔴 Unread conversations: 12
💳 Payments to handle: 3
📦 Deliveries waiting: 2
🔄 Refund requests: 1
🔴 Out of stock: 8
```

When everything is clear it simply says **"Nothing needs attention."**

## Refund Requests in the support bot

New section (`/refunds`, or the `🔄 Refunds` bar button) listing pending
requests with customer, order, amount, method and reason.

Deliberately **read-only**: approving a refund moves real money, so the decision
stays in the main admin panel. This screen is for triage, with a shortcut to
message the customer.

## Out-of-stock list now reads the products table

Previously it listed stored notification rows, which had to be cleaned up to
stay accurate. It is now a live query:

```sql
SELECT ... FROM products
WHERE COALESCE(stock_quantity,0) <= 0 AND is_active = 1
```

The list therefore **cannot** drift. The moment stock is added the product stops
matching and disappears — no cleanup step, nothing to go wrong. Hidden products
are excluded.

## Per-customer pricing

`/admin → 👥 Users → [user] → 💲 Special Prices`

You **pick the product from a list** and then type only the price, e.g.
`3.50` or `3.50 wholesale deal`.

Typing a product id was the first design and it was a trap: the ordering screen
shows POSITION numbers (`#11` = eleventh in the list), not product ids, so it
was easy to price the wrong product. Tapping removes the ambiguity.

The product id is now also shown on the edit screen (`🆔 Product ID`) for the
times you do need it.

Implemented as a single choke point, `productForCustomer(userId, product)`,
which swaps `product.price` before anything reads it. Because every screen and
the checkout all read that one field, the quoted price and the charged price
cannot diverge. Applied at six sites: four in the buy flow, two in the product
displays.

A negotiated price also **switches off the bulk tiers** for that customer on
that product — the agreed figure is the agreed figure, whatever the quantity.
Other customers keep their tier pricing.

`UNIQUE(user_id, product_id)` means re-setting a price updates it instead of
stacking duplicates.

## Product ordering screen made readable

The old layout packed four buttons into each row (`#N | name | ▲ | ▼`), which
squeezed names into ~22 characters — `⭐Gemin`, `☀️Accou`, `✳️claude` — and with
25 products the screen was unusable.

Now: one product per row at full width, 10 per page, with paging and a header
showing totals. Tapping a product opens a small screen with move up/down, set
exact position, and edit. After a move the list returns to the page that product
is now on, instead of bouncing back to page 1.

## Two more pre-existing bugs fixed

| Bug | Impact |
|---|---|
| `ADMIN_REFUND_AMOUNT` was handled in `admin.js` but never listed in `index.js` | The admin's typed refund amount never reached the handler — refund-by-amount silently did nothing |
| `refreshSortView()` was called with an undefined `productId` in `admin_resetorder` | Introduced during this work and caught before shipping |

---

# Part 13 — Customer API (v2)

Any customer can mint an API key from the bot menu — no application step. The
key identifies one telegram user, and every purchase is charged to that user's
ordinary wallet at that user's ordinary price.

`🔌 API Access` in the main menu shows the key, the wallet balance, request
count, ready-to-paste curl examples, and a button to regenerate the key.

## Endpoints — `/api/v2`

| Method | Path | Purpose |
|---|---|---|
| GET | `/products` | Products, priced for the caller |
| GET | `/product/:id` | One product |
| GET | `/balance` | Wallet balance |
| POST | `/purchase` | Buy, paid from the wallet |
| GET | `/orders` | Order history |
| GET | `/order/:id` | One order, with delivered content |
| GET | `/docs` | Documentation |

Auth: `X-API-Key: sk_...`. Rate limit 60/min, plus a per-key in-flight lock so
two concurrent purchases cannot both pass their own balance check.

## Why it reuses the bot's purchase function

`POST /purchase` calls `deliverOrderAndChargeWallet` — the exact function the
bot uses. One code path, one transaction, one source of truth for balance and
stock. Prices come from `resolveCustomerPricing`, so special prices and
allowances apply through the API automatically.

Manual-delivery products are supported: payment is taken, the order moves to
`awaiting_delivery`, and a task is opened for the admin.

## A serious bug this uncovered in `/api/v1`

The bot delivers from `stock`, falling back from `product_items`. The v1
reseller API read **only** `product_items`. Since the admin's "add stock" writes
to `stock`, that meant:

* `GET /products` reported `stock: 0` on a full shelf
* `POST /order` answered "Out of stock" for every request
* and if both tables ever held rows, the same unit could be sold twice while
  `products.stock_quantity` was decremented for each

v1 now reads and writes the same pool as the bot, in the same order.

Separately, reseller accounts could not be created at all until this session:
`ADMIN_RESELLER_NEW_NAME` had no text handler, so no API key could ever be
issued and v1 was unusable regardless.

## Tests

16/16, run against the real stock layout (rows in `stock`, `product_items`
empty): auth, banned accounts, insufficient balance, insufficient stock, and a
no-double-sell check confirming three stock rows produce exactly three sales.

## Compatibility aliases

Other shops in this market name the same two endpoints differently, so both
spellings are accepted:

| Alias | Same as |
|---|---|
| `GET /me` | `GET /balance` |
| `POST /order` | `POST /purchase` |

A reseller who already wrote code against another supplier can point it here by
changing only the base URL and the key.

## Failed purchases no longer leave pending orders

The order row is created before the atomic charge runs. If the charge fails
(insufficient balance, out of stock), the row is now closed as `cancelled`
instead of sitting in the customer's history as `pending` forever.

---

# Part 14 — Customer Wallets (treasury)

`/admin → 🏦 Customer Wallets`

Shows what the shop is currently holding on customers' behalf:

* total balance across all wallets, and how many customers hold one
* average and largest wallet
* wallets in debt, with the total — these come from reversed deposits that had
  already been spent
* reseller balances (the separate `/api/v1` accounts), when any exist
* lifetime wallet flow: credited in vs spent out, broken down by transaction type
* `🏆 Largest wallets` — top 15 with each one's share of the total

The screen states plainly that this is a **liability, not profit**: the money has
been received, but customers can still spend it or ask for it back.

## Half-a-cent threshold

"Customers with a balance" counts wallets above `0.004`. A balance of `0.002`
displays as `$0.00`, so listing it as funded would contradict what the interface
shows — the same cent-rounding rule used for the purchase check.

## API documentation page

`/api/v2/docs` now serves a real page instead of raw JSON. The machine-readable
version moved to `/api/v2/docs.json`.

It covers: a three-step start (get key → top up → call), every endpoint with a
copy-ready curl request beside its response, the request fields for `/purchase`
marked required / optional / conditional, and a status-code ledger written as
instructions rather than definitions — for a reseller a `402` is not an error,
it means "go top up", so that is what it says.

### `trust proxy`

Railway terminates TLS at its edge and forwards over plain HTTP, so
`req.protocol` reported `http` and every URL printed in the docs was wrong —
resellers would have copied links that do not work. `app.set('trust proxy', true)`
fixes it.

---

# Part 15 — Persistent menu bar for customers

The main bot used inline keyboards only, so the menu scrolled out of reach as
soon as a few messages arrived — the same problem the support console had.

Customers now get a **ReplyKeyboard** pinned to the bottom of the chat:

```
[ 🛍 Products  ] [ 💰 Wallet  ]
[ 📦 My Orders ] [ 💬 Support ]
```

Four buttons, not more: on a phone a third row pushes the conversation off
screen, and everything else is reachable from these four.

Labels are localized, and the bar is re-sent when the language changes so it
never sits in the previous language.

## The risk this had to avoid

Bar taps arrive as **ordinary text messages**. Handled in the wrong order, a tap
on `🛍 Products` during the quantity step would be parsed as a quantity, and
during a top-up it would be parsed as a TxID.

So the interceptor is registered as the **first** `bot.on('message')` handler,
before every input handler, and returns immediately once it matches. A tap also
clears any half-finished input, which is what a person expects from a navigation
button.

Matching is done against **all four languages**, not just the customer's current
one: after switching language the old bar stays on screen until Telegram
replaces it, and those taps must still work.

Matching is exact-equality per label, so ordinary input is never swallowed —
`Products`, `🛍`, `5`, an email, a TxID and `I have a question about 🛍 Products`
all pass through untouched. Verified: 14/14.

## Signatures checked, not assumed

The first version of this called `showProducts(bot, chatId, userId, null)` and
`showSupport(bot, chatId, userId, null)`. Neither takes a `userId` — the calls
were written from memory and would have shown the wrong page. The real
signatures were read from the source and each call is now verified against them
automatically.

---

# Part 16 — Configurable minimum deposit, ChatGPT Business stock

## Minimum deposit was hard-coded

`handlers/wallet.js` opened with `const MIN_DEPOSIT = 1` and used it in seven
places. The `MIN_DEPOSIT` environment variable and the `min_deposit` setting
were both seeded and both **ignored** — changing either did nothing anywhere.

It is now read from settings on every call, so `/admin → ⚙️ Settings →
💵 Minimum Deposit` takes effect immediately with no redeploy. Values below a
cent are supported and displayed without trailing zeros (`0.05`, not
`0.050000`). A blank, non-numeric, zero or negative value falls back to `1`
rather than letting a typo disable the floor entirely.

## ChatGPT Business out-of-stock switch

`/admin → 🤖 ChatGPT Business → 🔴 Mark out of stock`

The panel header shows the current state, and the message customers see is
editable from the same screen.

Stored as a flag rather than a stock count: a seat is not taken off a shelf —
either you can serve another customer or you cannot.

### Checked in two places

* when the offer is drawn, so nobody is quoted a price that cannot be honoured
* again when Order is tapped, because a customer can sit on an old message for
  hours and tap it after seats have sold out

The out-of-stock screen offers `🔄 Check again` so a customer can retry without
restarting.

---

# Part 17 — Recall a reply, copy a customer message

The conversation is rendered as one transcript message, so individual lines
cannot carry buttons. Both actions therefore work the same way: pick from a
short list of recent messages, then act on the one you picked.

Two new buttons in the chat view: `📋 Copy text` and `🗑 Recall reply`.

## 🗑 Recall a reply

Removes one of your own messages from the customer's chat as well as yours.

This needed a schema change: `support_messages.tg_msg_id` now stores the id
Telegram assigns in the **customer's** chat. It was never captured before, and
without it a message cannot be deleted at all.

The row is **marked** deleted, not removed — the transcript keeps showing it,
struck through and tagged `(recalled)`. Support history should not quietly
rewrite itself, and you need to remember what you withdrew.

### The 48-hour limit

Telegram will not let a bot delete its own messages after 48 hours. When that
happens the screen says so plainly and warns that the customer can still see the
message, rather than reporting a success that did not happen.

Replies sent before this update have no `tg_msg_id` and are excluded from the
list — they genuinely cannot be recalled.

## 📋 Copy a customer message

Pick a message and it comes back on its own as a code block, so one tap copies
exactly that text and nothing else.

Wallet addresses, emails and order numbers are painful to select out of a long
transcript on a phone; this is what the feature is for. Media messages are left
out of the list since there is nothing to copy.

Tested: 13/13 — list filtering by direction and customer, a 34-character TRC20
address copied without truncation, recall marking without deleting, no double
recall, and exclusion of replies with no stored message id.

---

# Part 18 — Command menu (desktop fix)

## The problem

Telegram Desktop does not display a ReplyKeyboard the way phones do. It hides it
behind a small icon in the input field, and frequently shows nothing at all — so
the persistent bar added in Part 15 was invisible on a computer.

## The fix

Register the bot's commands with Telegram, which puts a **☰ Menu** button beside
the input. That behaves identically on desktop and phone, so it is the
dependable route in on a computer.

Commands were already implemented in both bots (`/inbox`, `/payments`, …) but
had never been registered, so Telegram did not know they existed and the menu
button never appeared.

### Scoping

Registration is scoped so the wrong people never see the wrong commands:

| Audience | Sees |
|---|---|
| Support bot — customers | `/start` only |
| Support bot — staff | menu, inbox, payments, manual, refunds, alerts, close |
| Main bot — customers | start, products, wallet, orders, support |
| Main bot — admins | the above plus `/admin` |

Staff and admin lists use `BotCommandScopeChat`, registered per chat id.

### First-time staff

Scoped registration fails for anyone who has never opened the bot — Telegram has
no chat to attach the scope to. `ensureStaffCommands()` re-registers on the first
interaction, so a new staff member does not need a restart.

### New shortcuts in the main bot

`/products`, `/wallet`, `/orders`, `/support` open the same screens as the bar.

Verified: none of them is captured by the nav-bar interceptor, and the state
handler already skips any message starting with `/` — so typing a command while
entering a quantity or a TxID does not get parsed as input. 8/8.

---

# Part 19 — ChatGPT Business order cards: red until activated, green after

## Why they looked alike

Two problems compounded:

1. The pending button read `✅ Notify Customer` and the finished one
   `✅ Customer Notified` — **both opened with a green tick**.
2. Pressing the button called `editMessageReplyMarkup`, which changes only the
   button. The message body never changed, so a finished order still said
   "Press the button below to notify the customer".

Scrolling back through a day's orders, nothing distinguished done from pending.

## Now

The whole card is banded — a solid bar top and bottom, so the state reads
correctly even when the card is half scrolled off screen:

```
🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥        🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩
🔴 NOT ACTIVATED YET           🟢 ACTIVATED — customer notified
   — action needed
   …order details…                …order details…
⬇️ Activate the seat, then      ✅ Activated 19/08 17:32.
   press the button below.         The customer has been told.
🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥        🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩
```

The pending button is now `🔔 Activate & Notify Customer` — no tick, since the
tick was half the confusion. After pressing: `✅ Done — customer notified`.

## Rebuilt from the database, not from the message

The first attempt reconstructed the green card by parsing the old message text.
That is fragile: `q.message.text` arrives with HTML already decoded, so
re-escaping it by hand would mangle any address containing `&` or `<`.

The card is now rebuilt from `chatgpt_subscriptions` and `orders` using the
order id already carried in the callback data. If that ever fails, the button
still flips, so a completed order is never left looking untouched.

Both order paths (direct payment and CryptoBot) now share one `orderCard()`
builder instead of two copies of the same message.

---

# Part 20 — Wrong-asset deposits (Binance Pay)

## The attack

Reported by another shop owner: a customer sent ~160,000,000 BTTC — worth a few
cents — where the bot expected 160 USDT. The bot read `amount: 160` (or a large
number) and credited it as dollars, because nothing checked *which asset* had
arrived. Binance Pay carries any listed token, so the amount alone says nothing
about value.

## Where this bot stood

| Path | Before |
|---|---|
| USDT deposit by TxID | **Safe** — the Binance history is queried with `coin: 'USDT'`, and `services/binance.js` re-checks `match.coin` explicitly |
| Binance Pay → wallet top-up | Safe — `handlers/wallet.js` checked `result.currency` |
| Binance Pay → direct purchase | Safe — `handlers/buy.js` checked `result.currency` |
| Binance Pay → **ChatGPT Business** | **VULNERABLE** — only the amount was compared |

`verifyBinancePayOrder` returned `currency` but never checked it, leaving each
caller to remember. Two of the three did; the ChatGPT bot did not.

A $14.94 subscription could therefore be bought with 14.94 BTTC — about
$0.0000067.

## The fix

Two layers:

1. **`services/binance.js`** now rejects any Binance Pay transfer whose
   `currency` is not USDT, before returning `found: true`. Every caller is
   covered whether it remembers to check or not.
2. **`chatgpt-bot.js`** checks the currency itself as well, before the amount
   comparison.

Centralising it in the verifier is the important half: a guard each caller has
to remember will eventually be forgotten again — that is exactly how this one
got through.

---

# Part 21 — Billing cycles use both ends; AI Assistant "Not found"

## Cycles
`calculateBestCycle` read only `end_day`. A cycle of 26 → 24 was treated as
"ends on the 24th", so a buyer on the 25th (a day in no cycle) was sold a
period starting that same day, and every price was split over a fixed 30.

Now, in `services/cgbCycles.js`:
* Inside a cycle: the period runs from today to the cycle end.
* Between two cycles: it starts on the next start day, at full price. The order
  card is blue (paid early) until that day.
* Price = monthly × days ÷ **the cycle's real length** (29 days for 26 Sep → 24 Oct),
  so a whole cycle always costs exactly the monthly price.
* "Add a full month" adds the next whole cycle, not a flat 30 days.
* Day 31 clamps to the month's last day instead of rolling into the next month.

## AI Assistant
* The admin button now tests `<domain>/agent/ping` before showing the link, and
  says why it fails (wrong `/apibase`, domain on another service, old deploy).
* `/apibase` and the assistant keep only the domain — a saved path such as
  `/api/v2` produced `/api/v2/agent/`, a Not found page.
* `/agent` without a trailing slash redirects to `/agent/`; otherwise the page's
  relative calls went to `/chat` at the site root.
* `AGENT_MODEL` naming the other provider's model is ignored with a warning,
  and a provider 404 is reported as "model not found" rather than a bare 404.
* The page's token was substituted with `String.replace`, which swaps only the
  first occurrence. The chat's copy stayed as the literal `__TOKEN__`, so the
  page opened but every message returned "Invalid or missing token". Fixed with
  split/join; the page also prefers the token from its own address bar.

# Part 22 — Smarter assistant, speaks the owner's language

* Replies to the owner in the language and dialect of their last message
  (Tunisian Derja stays Derja). Drafts for customers are English unless the
  owner names another language.
* Strongest model by default: `gpt-6-astra` → `gpt-6-sol` → `gpt-5.6-sol` →
  `gpt-5.5` → `gpt-4o` (Anthropic: `claude-opus-5-5` → `claude-sonnet-5` →
  `claude-sonnet-4-6`). A model the account cannot use is skipped once and the
  working one is remembered. Reasoning effort `high`; refused parameters are
  dropped and retried.
* New tool `support_digest`: every conversation of the last N hours in one call,
  with waiting/unread flags — used for "read the chats and summarise".
* Up to 16 tool rounds per answer (was 8); threads readable up to 300 messages.

# Part 23 — OpenAI Responses API

GPT-6 refused tools + `reasoning_effort` on `/v1/chat/completions` ("Function
tools with reasoning_effort are not supported … use /v1/responses"). Reasoning
models now go through `/v1/responses` with `reasoning.effort = high`, chained
with `previous_response_id` so reasoning carries across tool calls and messages.
The gpt-4 family stays on chat/completions.

# Part 24 — Sahbi: fast, remembers, streams

* **Two tiers, chosen per message** (`services/agentChat.js → pickTier`): fast
  (`gpt-6-sol`, reasoning low) for look-ups and chat; deep (`gpt-6-astra`,
  reasoning high) for summaries, analysis, advice, long messages. The app's mode
  button forces ⚡ / 🧠 or leaves ✨ Auto. Each tier falls back on its own chain.
* **Streaming** (`POST /agent/chat/stream`, server-sent events): words appear as
  they are written, each tool step is shown live, ■ stops the answer and cancels
  the upstream request. `/agent/chat` (non-streaming) still works.
* **Memory** (`services/agentMemory.js`, tables `agent_memory`, `agent_chat`,
  `agent_state`): the assistant's notebook, the only thing it may write. Tools
  `remember`, `update_memory`, `forget`, `recall_memory`, `search_past_chats`.
  Notes are injected into every prompt; the chat log survives restarts and is
  reloaded when the app opens; the OpenAI chain id is persisted and rebuilt from
  the local log if it expires.
* **Awareness**: a live snapshot (waiting chats, manual deliveries, seats to
  activate, refunds, deposit reviews, out-of-stock, today's sales) goes into every
  prompt and into the brief bar at the top of the app — no AI call needed.
* New tool `recent_activity`: one merged timeline across all three bots.
* **Persona**: "Sahbi" — loyal, direct, answers in the owner's own dialect.
* **App**: input grows with the text (Enter = new line on phones), voice input
  (Tunisian / Arabic / French / English), memory panel, copy buttons, markdown,
  new-chat divider, Arabic UI. Page moved to `services/agentPage.html`.

# Part 25 — Sahbi speaks first

`services/agentWatch.js`, started from `index.js`, runs every 5 minutes:

* **Rules (no AI, free)**: customer waiting for a reply longer than N minutes
  (default 30); manual delivery stuck > 30 min; ChatGPT seat due today; deposit
  review pending > 1 h; a product selling fast enough to run out within 24 h (or
  already out while selling); a customer with ≥3 refund requests in 30 days (or
  refunds ≥ half their purchases); the shop silent for 3 h at an hour that
  normally sells; good customers (≥5 orders) who stopped buying 14–60 days ago,
  with a win-back idea. All findings of one tick go out as ONE Telegram message
  from the store bot to the admins, each only once, held back in quiet hours.
* **Briefs (AI, deep tier)**: morning (09:00) and evening (22:30) on the shop's
  clock — what happened, what needs action, 💡 ideas grounded in the data. They
  continue the same conversation, so the owner can reply "tell me more about 2".
* Everything is also shown in the app (amber alert cards, ☀️/🌙 badges), polled
  every 45 s and when the app returns to the foreground.
* Sahbi's prompt now includes the alerts it sent, and it ends answers with one
  data-grounded 💡 idea when it has a good one.
* App → 🧠 → 🔔: toggles, wait threshold, quiet hours, brief times,
  "☀️ brief now" and "🔍 check now". Routes: `/agent/settings`,
  `/agent/brief/now`, `/agent/watch/now`.

# Part 26 — Token diet

* Models: fast = `gpt-6-luna` ($0.10/$0.50 per 1M), deep = `gpt-6-sol` ($2/$10).
  Astra ($10/$50) is no longer in any chain — pin `AGENT_MODEL_DEEP` to use it.
  Reasoning effort: fast low, deep medium.
* Deep tier only for explicit summary/analysis words (or long messages, or the
  🧠 button); can be disabled entirely in the app.
* Conversation chain closed once its input passes 25k tokens (a chained
  response re-bills the whole history every call).
* Smaller everything: 8 tool rounds, tool results capped at 12k chars,
  support_digest 25 threads × 8 messages × 220 chars, recap 6 turns, memory
  2–3.5k chars, 2 recent alerts, output caps 2.5k / 6k.
* Snapshot answers greetings and "what's waiting" with no tool call.
* Usage and cost tracked per day (`agent_state usage_YYYY-MM-DD`); daily cap
  (default $0.50) stops every AI call once reached — rule alerts keep running.
  Shown in the app header and in 🧠 → 🔔.
* AI briefs are opt-in, one per day, on the cheap tier, with a fixed tool budget.

# Part 27 — Seat start date shifted a day on non-UTC servers

`chatgpt-bot.js formatDate` used `toISOString()`, which converts to UTC first.
Cycle dates are wall-clock midnights, so with `TZ` set to anything east of UTC
(e.g. `Africa/Tunis`) a seat bought between cycles was stored as starting
today (25) instead of the cycle start (26), and its card was red instead of
blue. It now formats the calendar day as written. Verified under UTC,
Africa/Tunis, Europe/Paris and America/New_York.

# Part 28 — The running cycle wins

`calculateBestCycle` picked the cycle with the most days even if it had not
started yet, so a buyer on the 25th was pushed to the cycle opening on the 26th.
Now a cycle running today always wins (most days left among the running ones);
a cycle that has not started is used only when none is running. The cycles
panel marks cycles that have not started yet.

# Part 29 — Each cycle's renewal time

* `billing_cycles.start_time` ("HH:MM", shop clock; NULL = 00:00).
* Cycles panel: under each cycle, "⏱ Day N: press at billing time". Pressed on
  the cycle's start day, it records the current time; on any other day it
  refuses. Afterwards the button reads "⏱ Day N renews at 14:32 · reset".
* Before the recorded time on the start day, the new cycle has not opened:
  buyers join the running cycle. From that minute on, they join the new one.
* `localNow` now removes the server's own timezone before applying the shop
  offset, so shop time is right whatever `TZ` the server has (it was shifted
  twice on non-UTC servers).

# Part 30 — API items, renewals round, Sahbi v2

* **API items without `<code>`**: `api-public.js` / `api-reseller.js` return items
  through `plainItem()`, which strips the Telegram formatting tags. Stored
  content and the bot's own messages are unchanged.
* **Renewal reminders** (`chatgpt-bot.js sendRenewalReminders`): daily, at
  `cgb_reminder_hour` (default 10:00 shop time), from `cgb_reminder_start_before`
  days before the seat ends (default 1 → the 23rd for a seat ending the 24th)
  until the day the next cycle opens (the 26th). Buttons: ✅ Yes, renew → payment
  screen; ❌ No → never reminded again. Stops once a renewal is paid. A customer
  who said yes but did not pay gets "💳 Complete payment". Columns
  `reminder_last_date`, `reminder_count`.
* **/renewals dashboard**: round overview (paid & revenue, yes-unpaid, no
  answer, declined, activate now / later) with a list per section, pagination,
  and a button per seat that opens its order card with the Activate button.
  "Renewal paid" admin message restyled with where to activate and a link.
* **Sahbi**: app-only (the watcher no longer writes in Telegram; phone
  notifications from the app instead). New read-only tools: `txid_check` (live
  Binance deposit + Binance Pay lookup combined with the shop's own trace, with a
  verdict), `recent_deposits`, `cgb_cycle_now`, `cgb_renewals`, `cgb_find_seat`,
  `order_lookup`. Tools may be async and run in parallel. Voice notes are
  transcribed server-side (`/agent/transcribe`, gpt-4o-mini-transcribe →
  whisper-1, Derja hint); replies can be read aloud (🔊, phone voice or
  `/agent/tts`). Audio cost counts toward the daily budget. Conversational tone.

# Part 31 — Sahbi adds stock, sees images, talks live

* **Stock**: `find_product` (fuzzy names) and `propose_stock`. The owner pastes
  accounts in any format; the model either passes them joined with AYMEN or has
  the server split the owner's own message (`split_by`: auto / lines /
  blank_lines / aymen / sep:…, header lines dropped, multi-line accounts kept
  whole). Duplicates in the batch or already in stock are skipped. Nothing is
  written until the owner taps ➕ on the preview card → `POST /agent/stock/approve`
  → `services/stockUpload.js`, which does exactly what the panel's DONE does
  (insert, counter, low-stock check, back-in-stock pings, channel post). Drafts
  are single-use and expire after an hour. `app.set('storeBot')` added.
* **Images**: the owner can attach photos (resized on the phone), paste
  screenshots, or attach .txt/.csv lists. `view_customer_media` downloads a
  customer's photos (shown to the model) and voice notes (transcribed).
* **📞 Direct talk**: hands-free loop in the app — listens, detects silence,
  transcribes, answers, speaks, listens again.
* **Learning & personality**: lessons from corrections saved as "lesson" notes
  and applied; a running "business" profile; own opinions. Fast tier thinks at
  medium effort for actions and images.
* **Support bot**: opening a chat's media puts 🔙 Back to chat / 📥 Inbox under the
  LAST attachment instead of above all of them.

# Part 32 — Stock formats Sahbi learns

* The splitter drops list numbering ("1. ", "2) ", "- ", "•") at the start of an
  account, and Arabic notes typed after the last account on the same line.
* `propose_stock` returns `first_account_full`, `odd_accounts` (accounts whose
  shape — @, :, |, links, lines — differs from the rest) and `remembered_format`
  (the owner's saved format notes for that product). Previews show 320 chars.
* Sahbi asks "where does one account start and end?" when the format is new or
  something looks odd, then saves the answer as a "format" note per product and
  stops asking.

# Part 33 — Premium icons no longer switched off by one bad message

`utils/emojiLayer.js` treated any "can't parse entities" / "entity" /
"media_empty" error as a custom-emoji failure. When the emoji in that message
all verified as valid, it concluded Premium was off and paused EVERY icon in
the bot for 15 minutes — after a single failure, often caused by a stray "<"
in an unrelated message.

* Errors are split: strong (DOCUMENT_INVALID, custom emoji, emoji/stickerset
  invalid) vs weak (parse/entity/media). A weak error only retries that one
  message without custom emoji; no quarantine, no pause.
* The 15-minute pause now needs 3 refusals of valid emoji within 2 minutes.
* The last events (what happened, which bot/method, Telegram's message) are
  kept and shown in /emojistatus; Sahbi's `emoji_status` tool reads them and
  the watcher alerts in the app when icons are paused or switched off.

# Part 34 — Yamen

* The assistant is now **Yamen · يمان**, with its own icon (app, header, call
  screen, home-screen install).
* `propose_stock_count` — add N to a manual-fill product's counter (e.g. Claude
  Team Standard); `propose_post` — a post for the channel, group or both, with
  the product photo and a Buy button when a product is attached; the HTML is
  limited to Telegram's tags. Both are confirmed by the owner's tap through
  `POST /agent/action/approve` (single use, 1 h expiry); manual stock runs the
  low-stock check and back-in-stock pings like the panel.
* Voice: in 📞 calls the reply is spoken sentence by sentence while it is still
  being written; talking over Yamen interrupts it; the listener calibrates to
  the room's noise and ends a turn after 0.85 s of silence; speech is a little
  faster (server TTS speed 1.1, playback 1.08, phone voices 1.12).
* Premium icons: the emoji event log is stored in settings (`emoji_incidents`)
  so it survives a redeploy, and every boot verifies all product icons with
  Telegram (no message sent) and records the result — /emojistatus shows it.

# Part 35 — Yamen's studio

`services/agentStudio.js` — everything prepared, applied only on the owner's tap:

* `propose_product` — a new product (title, price, description, warranty,
  after-purchase instruction, category, auto/manual/unlimited delivery, email
  requirement, premium icon, the owner's attached photo, unit cost). The photo
  is uploaded once to the owner's chat to get a reusable Telegram file id.
* `propose_product_update` — price, title, description, warranty,
  instruction, hide/show, category, delivery, cost/wholesale, icon, photo;
  shown as before → after.
* `propose_post` (replaces the V100 one) — channel / group / both / users (every
  customer's DM, sent in the background with a report) / all; product photo or
  the owner's own photo; up to 6 buttons ("Label|url", "Label|product:ID",
  "Label|bot", short ones paired); `schedule_at` on the shop clock. Long text
  with a photo goes as photo + message (caption limit).
* `scheduled_posts` — list or cancel; the watcher publishes due posts every
  minute. `list_categories`.
* Persona: a post-design playbook (launch, restock, flash sale, price drop,
  bundle, news) and a product-writing guide.

# Part 36 — Manual delivery fast lane

Personal invites (Canva Teams) stay manual — one invite per customer email,
nothing automated touching the team — but everything around that step is gone.
`services/mdFast.js` + support bot:

* Task cards: 📋 Email (Telegram copy button — one tap copies the address) and
  🔗 Canva (the team people page). `/mdlink <productId> <url> [must-contain]`
  sets the page and expected content for any other manual product.
* Reply to a task card with the content → delivered. No Deliver button needed.
* Content check: a pasted email, or anything without `canva.com/brand/join`
  for Canva products, is held with "📤 Send anyway" instead of being sent.
* Assembly line: after each delivery the next pending task (same product
  first) comes up armed — paste, next, paste. ⏭ Skip / ⏹ Stop.
* Customers receive a single link as an "✅ Accept invitation" button, with a
  line telling them which email to sign in with.
* Replying to an already delivered task sends nothing.

# Part 37 — Canva Teams auto-invite (opt-in)

`services/canvaBot.js` + `services/canvaLoginPage.js`. Off unless
`CANVA_AUTOMATION=1`; then a paid Canva order invites the customer's email and
delivers the personal join link automatically, with no human step.

* Headless Chromium (`playwright-core` + `@sparticuz/chromium`), logged in ONCE
  via a remote-login page (`/agent/canva/login`, gated by AGENT_TOKEN): it
  streams the login screen and relays taps/typing; only the Canva session is
  saved to disk (`CANVA_DATA_DIR`), never a password.
* Invites are serialised behind a lock with a ≥20 s gap and small random delays
  — never two at once, never machine-gunned.
* Fails safe: not logged in, page changed, or no link → the order drops to the
  manual fast lane (Part 36); an order is never marked delivered without a real
  link. Session expiry clears the saved session and tells the owner to re-login.
* `/canva` in the store bot: status, remote-login link, check, forget session.
  Yamen tool `canva_status`. `nixpacks.toml` adds Chromium's system libraries.

Note: automating Canva Teams carries account risk (it is against Canva's terms
and their anti-automation checks can suspend the team). The safeguards above
reduce it; they do not remove it. The manual fast lane remains the safe default.

# Part 38 — Canva login "nothing happened": diagnosis + reliable Chromium

The remote-login page hung on "opening Canva…" because Chromium could not start
on the server and the failure was swallowed.

* The page now shows the real error and a retry button instead of hanging.
* Chromium resolution is robust: a system Chromium (installed by nixpacks) or
  `CHROMIUM_PATH` is preferred over the Lambda-tuned bundled binary; a missing
  system library is named in the error.
* `nixpacks.toml` now installs `chromium` and sets `CHROMIUM_PATH`.
* `/canva` gained a "🧪 Test browser" button (`selfTest`) that opens the browser,
  loads a test page and reports exactly what works or what is missing — run it
  before logging in.

# Part 39 — "Unexpected token '<'": it was a stale deploy

That error means `/agent/canva/start` returned HTML, not JSON — i.e. the route
did not exist on the running server, so it fell through to a 404 page. The code
was correct; Railway was still serving an older build.

* `/agent/ping` now reports the running `version` and whether `canva` is on, so
  the deployed build can be confirmed at a glance.
* `/version` in the store bot shows a Canva-automation line (and "module missing
  (old build)" when the deploy is stale).
* The login page now detects an HTML (non-JSON) reply and says plainly that the
  deploy is stale and needs a full Redeploy, instead of a raw parse error.

# Part 40 — Yamen: sees images, adds balance, can auto-reply

* **Images now read.** A message with a photo is routed to a vision model
  (gpt-6-sol / claude-sonnet-5) for that turn instead of the text-only luna, so
  Yamen actually reads screenshots, payment proofs and error screens and acts on
  them. (The plumbing existed; the cheap model could not see.)
* **Add balance** — `propose_credit`: a refund/compensation/bonus up to
  `AGENT_CREDIT_CAP` ($20 default), owner taps to confirm; above the cap it
  refuses and points to /admin. Credits the wallet, logs a transaction, and DMs
  the customer.
* **Optional auto-reply** — `send_reply_now`, gated by an app toggle (default
  OFF) AND a safe-category whitelist (how-to, delivery time, instructions,
  stock, greeting). Anything about money, refunds, complaints, promises, prices
  or account problems is always turned into a draft the owner approves — even
  with the toggle on. Setting: app → 🧠 → 🔔 → "💬 نسمحلو يجاوب الحرفاء وحدو".

# Part 41 — Yamen searches the web

* On the OpenAI Responses path, Yamen now has OpenAI's native `web_search`
  (no key, no scraping). It decides when to use it — activation steps, a current
  error, a fact not in the shop data — and a "🌐 يبحث في الويب" status shows while
  it searches. Off with `WEB_SEARCH=0`.
* For the Anthropic / gpt-4 paths, key-free fallback tools `web_search`
  (DuckDuckGo instant-answer API → Lite HTML) and `web_read` (readable page
  text). They degrade gracefully to "search unavailable — answer from what you
  know" if the host blocks them; the native path is unaffected. The fallback
  pair is dropped on the Responses path to avoid a name clash.
* Persona: search only when the answer is not in shop data or Yamen's knowledge;
  read the best result and answer in its own words.

# Part 42 — Canva login: the real bug, a persistent session, CANVA_SESSION (v109)

* **The real cause of the dead login page.** Part 39 blamed a stale deploy; that
  was wrong. The page lives at `/agent/canva/login` and called `canva/start`
  with a *relative* path, which the browser resolves to
  `/agent/canva/canva/start` — a route that never existed → Express's HTML 404
  → "not JSON". Every call is now built from the page's own folder. The page
  script sits inside a template literal (which eats backslashes), so the URL
  building uses plain string ops, not regex. Tested by serving the page and
  hitting every route from both `/login` and `/login/`.
* **Session survives deploys.** It used to live in `/tmp/canva-session`, which
  Railway wipes on each deploy (silent logout). It now sits next to the
  database on the volume (`dirname(DB_PATH)/canva-session`). An explicit
  `CANVA_DATA_DIR` still wins, except the old `/tmp` default.
* **`CANVA_SESSION` variable.** Log in on your own computer, export canva.com
  cookies (Cookie-Editor → Export → JSON), paste into Railway. Raw JSON or
  base64; Cookie-Editor arrays and Playwright storageState both accepted;
  non-Canva cookies dropped. It seeds the session file only when its content
  changes, so a redeploy keeps the fresher on-disk session the bot maintains.
* `/canva` now shows where the session is stored (volume ✅ / /tmp ⚠️) and the
  CANVA_SESSION state (cookie count or the parse error).
* The error on the login page now shows the HTTP code and URL instead of
  guessing a cause.

# Part 43 — Chromium on Railway: a Dockerfile (v110)

* **Why "libnss3.so missing".** Newer Railway projects build with Railpack,
  which ignores `nixpacks.toml` — so neither Chromium nor its libraries were
  ever installed, and the bundled fallback Chromium could not start.
* **`Dockerfile` added.** Railway always uses a Dockerfile when one exists, so
  the build no longer depends on Railway's default builder. Base
  `node:20-bookworm-slim` + Debian's `chromium` package (pulls every library
  it needs) + fonts; `CHROMIUM_PATH=/usr/bin/chromium`. `WORKDIR /app` kept so
  the volume at `/app/data` stays where it was. `.dockerignore` keeps local
  `data/`, logs and `.env` out of the image. `nixpacks.toml` kept as fallback.
* **`package-lock.json` synced.** It lacked `playwright-core` and
  `@sparticuz/chromium`, so `npm ci` refused to install. Existing dependency
  versions unchanged.
* **Real volume check.** v109 said "volume ✅" for any path outside /tmp. The
  session folder is now checked against `/proc/mounts`: only a real separate
  mount (not the container root / overlay / tmpfs) counts. `/canva` shows the
  mount point.
* Error messages now point at the builder setting instead of nixpacks.
* Tested: the bot's own launch code starts a real Chromium and streams a
  screenshot; volume detection against real mounts; the whole v109 suite.
  The Docker build itself cannot run in the sandbox (no Docker).

# Part 44 — "Check login did nothing" + silent invite failures (v111)

* **Check login looked dead.** The main callback router (`handleCallbackQuery`)
  also receives every button tap and answers it at once with an empty reply.
  Telegram accepts one answer per tap, so the Canva result popup, sent 10–30 s
  later, was rejected and swallowed. All `canva_*` buttons now reply with
  MESSAGES: "⏳ Checking…", then the result.
* **Check login sends a screenshot** of what the server sees (plus the URL on
  failure), so a login wall, a security check or a changed page can be told
  apart at a glance.
* **Failed auto-invites were silent.** The failure path called
  `require('./canvaAlert')`, a file that never existed; the throw was
  swallowed, so the owner never learned why an order went manual. It now sends
  a Telegram alert "⚠️ Canva auto-invite failed → manual" with the reason (and
  a hint to paste a fresh CANVA_SESSION when the session expired); the manual
  task still opens as before.
* Tested with a mock Telegram enforcing the one-answer-per-tap rule, the real
  failure path of `openManualDelivery`, and a real Chromium screenshot.

# Part 45 — Canva: catching the invite link for real (v112)

Order #17989 proved the session works (the bot reached People and invited the
email) but ended with "invited, but no link appeared". The link hunt was
rebuilt around three independent sources:

* **Network** — every JSON/text response Canva's app receives is scanned for a
  `canva.com/brand/join?…` URL (JSON-escaped `\/` and `\u0026` handled). The
  invite API reply usually carries it, with no dependence on button labels.
* **Copy hook** — an init script wraps `navigator.clipboard.writeText/write`,
  `execCommand('copy')` and the copy event, so whatever a "Copy link" button
  copies is recorded (headless Chromium cannot read the clipboard back).
* **DOM + pending-invite menu** — inputs/hrefs/text, and the invited row's
  "…" → "Copy invite link".

**Public-link guard (owner's hard rule):** join links seen before the email is
typed (page load, invite dialog) are the team's shared link and are never
accepted; a link already delivered to a different email is rejected too. A
doubtful case goes to manual instead of leaking.

**Failure report:** the admin gets the Canva screenshot, the visible buttons
and the (masked) links seen, plus "Already invited — do NOT invite again" so
the customer does not get two emails. Also stored as `canva_last_failure`.

Tested with real Chromium through the full `inviteEmail()` against a fake
Canva page: link in the network reply; link only behind "…" → Copy invite
link; only the team link available (refused, no leak); reused-link rejection.

# Part 46 — Canva invite rebuilt on the real People page (v113)

The v112 failure screenshot (order #17991) showed Canva's real page and a bug
that made every earlier "invited" report false:

* **The search box was used as the invite box.** Its placeholder is "Search
  members by name or email", which matched `input[placeholder*=email]`, so the
  bot typed the customer's email into SEARCH and never opened the invite
  window. Orders #17989/#17991 were most likely never invited. The invite box is
  now only an input inside the `[role=dialog]` opened by "Invite people".
* **Invite is verified**: after Send, the email is searched and a pending row
  ("Invite is valid…" / Resend · Copy link) must exist. Send clicked but no row
  → `invited: 'maybe'` (owner checks People before inviting again).
* **Link from the row's own "Copy link"**, located as the smallest element
  holding this email + "Copy link" + no other email address — another
  customer's pending link (e.g. the row above) can never be clicked. The v112
  page-wide "Copy link" fallback, which could have hit another row, is gone.
* **Cookie banner** ("Accept all cookies") is accepted first; it covered the
  lower rows. Saved with the session so it appears once.
* **Already pending** → its existing link is reused, no second invite email.
  **Already a member** → no invite, clear reason. Search not listing invites →
  falls back to the full list.
* Failure alert now says which: "Already invited — do NOT invite again",
  "May already be invited — check first", or "Not invited yet".
* Tested with real Chromium on a fake page copying the real layout: banner,
  "…or email" search box, another customer's pending row with its own Copy
  link, members, invite dialog with the team link. 7 scenarios incl. reuse,
  member, broken Send, team-link and reused-link refusal.

* **Matched to the real invite window** (owner's screenshot): "Invite people
  to your team" · suggested-people chips · [Get invite link] · OR · email rows
  "Enter email address…" + role · [Confirm and invite]. The confirm button is
  matched by its exact label; the loose "any invite/send button" fallback is
  gone because it could have hit **Get invite link**, which creates the team's
  public link. No Enter key (several address rows). Dialog found by
  `role=dialog` or, failing that, by its heading.
* Links count only if they appear AFTER clicking the customer's row "Copy
  link"; everything seen before (incl. a team link in the Send reply) is
  baseline. Tested: 10 scenarios; "Get invite link" clicked 0 times.

# Part 47 — the real "Invite sent!" step, and a network-link race closed (v114)

The owner's screenshots showed the step after "Confirm and invite" that v113
didn't know about: Canva shows **"Invite sent! Follow up with a unique
link?"** with the customer's own email and a **Copy link** button, then
**Done**. This is now the primary source — no need to search People at all —
and only trusted when that step shows THIS email (Canva lowercases it) and no
"Get invite link" button. Falls back to the People-row Copy link (v113's path)
if the step doesn't appear, shows a different email, or gives nothing.

**Race condition closed.** Testing found a way the public team link could
still leak: if Canva's "Confirm and invite" network reply happened to carry
the team link and the code read it a moment after the Copy-link click, it
looked "new" and would have been delivered. Fixed three ways:
* a network link only counts if its **request** started after the click (not
  when the reply was read) — closes the timing race directly;
* a link the click's own copy action produced is trusted first, network second;
* any link ever seen as a team/baseline link is now **permanently banned**
  (stored in agent state), so it can never be delivered on ANY later order,
  even a fresh browser session.

Tested: 12 scenarios with real Chromium, including the exact race (team link
in the Send reply, every "Copy" silent) and the permanent ban surviving into
a new invite. "Get invite link" clicked 0 times throughout.

# Part 48 — ChatGPT Business ↔ ChatGPT Business Guard integration (v115)

Wires this bot's ChatGPT Business Guard bot to the separate ChatGPT Business
Guard service, so a paid seat is invited and activated automatically instead
of the admin inviting by hand in Canva... in ChatGPT Business Admin, then
tapping "Activate & Notify Customer" once they notice it worked.

* **Outbound** (`services/cgbGuard.js`): right after a ChatGPT Business order
  is confirmed (both the regular and CryptoBot payment paths), the customer's
  email is POSTed to the guard's `/auto-invite`, joining its normal 10-minute
  batch queue — completely optional, a silent no-op until `GUARD_SECRET` and
  `GUARD_AUTO_INVITE_URL` are set. Never throws: the guard being briefly
  unreachable must not break payment confirmation.
* **Inbound** (`POST /webhook/cgb-guard-status`, mounted only when
  `GUARD_SECRET` is set): the guard calls this back once a batch is verified
  in Pending invites (or fails). On success, the matching pending seat is
  found by email and activated automatically — same effect as the manual
  "🔔 Activate & Notify Customer" button. On failure, the admin is alerted
  with the reason instead, and the seat is left untouched.
* **Shared logic extracted**: `activateAndNotifySeat(orderId)` in
  `chatgpt-bot.js` now derives everything (customer id, days, expiry) from
  the database instead of a callback_data string, so both the manual button
  and the webhook activate a seat identically. It also survives the customer
  having blocked the bot (the seat still activates; only the DM fails).
* **`cgb_admin_cards` table** remembers each order's admin card (chat +
  message id) so an automatic activation repaints the SAME red card green,
  instead of only sending a separate confirmation. Falls back to a fresh
  message when no card was saved (e.g. a hand-added `/addseat`).
* Tested: 13 cases against the real `chatgpt-bot.js` (with only
  better-sqlite3/node-telegram-bot-api mocked — native compilation is
  unavailable in this sandbox) plus `services/cgbGuard.js` in isolation:
  successful activation with and without a saved card, already-active
  no-op, unknown order, a blocked customer, disabled-by-default, and the
  full webhook success/failure/unmatched/unauthorized paths.

# Part 49 — Yamen: autonomous crediting for small verified deposits, deduct balance, CGB seat lookup (v116)

Three additions to Yamen ("services/agentTools.js" + "services/agentChat.js"),
plus a settings toggle in the app (🧠 → settings):

* **`auto_credit_verified_deposit`** — for the exact scenario in the shop's
  own transcripts (a customer's transfer arrived, matched nothing automatic,
  small amount): Yamen may credit it AND reply to the customer with no owner
  tap, but ONLY when:
  - the owner has turned this on (off by default — a new switch next to
    auto-reply in the app),
  - Binance ITSELF confirms the TxID/Pay id (the same check as "check this
    txid" — never the model's or the customer's claim),
  - the verified amount is within `AGENT_AUTO_CREDIT_CAP` (default $10),
  - a rolling 24h total stays within `AGENT_AUTO_CREDIT_DAILY_CAP` (default
    $30) — a circuit breaker so a bug or an unusual run of deposits can't
    silently add up past what was intended,
  - the TxID was never used before.
  Every one of these is enforced in CODE, not left to the model's judgment.
  Any check failing falls back to a normal `propose_credit` draft instead of
  refusing outright — the tool is useful either way. The customer-facing
  message is a FIXED template, never model-authored text. The owner gets a
  Telegram alert after every autonomous credit — never silent.
* **`propose_debit`** — the reverse of `propose_credit` (a correction, balance
  given by mistake): same cap, same owner tap to confirm. Refuses instead of
  going negative.
* **`cgb_new_seats_since`** — every ChatGPT Business seat created since a
  date (default 2026-09-26): email, cycle start/end, days left, status —
  so "what came in since the 26th" or "who's expiring soon" can be answered
  directly.
* Standing instruction added: after a manual deposit correction, Yamen now
  always reminds the customer to follow the deposit steps exactly next time.

Tested (16 new cases): the full money-safety matrix (gate off, real credit,
duplicate TxID rejected, over the per-transaction cap, the daily cap kicking
in after several valid small deposits, not found on Binance, a Binance Pay
match, unknown customer, and confirming the tool has no "amount" input at
all so the model can never supply the credited figure) plus propose_debit,
the performAction "debit" execution, and cgb_new_seats_since's date
filtering and sort order.

# Part 50 — "❌ Cancel order" on ChatGPT Business order cards (v117)

For a customer who asks for a refund before their seat is activated.

* The red (and blue "paid early") admin card now has **❌ Cancel order** under
  Activate. It never cancels on one tap: it opens a confirm step with
  **💰 Cancel + refund $X to wallet**, **🚫 Cancel only (refunded outside)**
  and **↩️ Back**.
* Cancelling flips the seat to `cancelled` with a conditional update first —
  if it was activated a moment earlier (e.g. by the invite bot's callback)
  nothing is refunded. The wallet refund goes through the shop's own
  all-or-nothing `refundWallet` under ref `cgb_cancel_<order>`, so a double
  tap can never refund twice. The order is marked cancelled, the customer is
  told, and the card turns grey (⬛ CANCELLED).
* **Invite bot**: the email is pulled out of its queue (new `/cancel-invite`
  endpoint there, same shared secret) so no seat is bought for a refunded
  order. If it was already being processed or already invited, the card says
  so and tells you to revoke it in ChatGPT.
* A cancelled order can never be activated again — not by an old Activate
  button, not by the invite bot reporting success. Cancelled seats are left
  out of the auto-activation lookup and of the revenue totals.
* Tested: the full cancel flow on the real chatgpt-bot.js (confirm step, back,
  wallet refund, double tap, cancel-only, active seat refused, activation race,
  invite bot busy), the SQL on a real SQLite engine, the new invite-bot SQL on
  a real PostgreSQL, and both ends of the bot-to-bot call.

# Part 51 — /guardtest: see exactly why the two bots aren't talking (v118)

"Nothing happened in the invite bot" looked the same for every cause: a
missing or misspelled variable silently disabled the integration, with not
even a log line.

* Startup log now says `[cgbGuard] integration ON → <url>` or
  `integration OFF — missing: GUARD_AUTO_INVITE_URL, GUARD_SECRET`.
* **/guardtest** (ChatGPT Business bot, admin only, in the ☰ menu) checks the
  whole DIGITRUST → invite-bot link WITHOUT queueing anyone or buying
  anything, and answers in plain words: variable missing, address not a URL,
  invite bot unreachable, secret mismatch, panel not ready, invite bot too old,
  or ✅ ready. It uses /cancel-invite with an address that can never be queued.
* The invite bot's matching **/digitrusttest** checks the other direction
  (green cards). DIGITRUST answers that test address with OK and touches no
  order.
* Tested with the real invite-bot web server and the real DIGITRUST endpoint,
  both directions, five situations each.

# Part 52 — GUARD_AUTO_INVITE_URL copy-paste mistakes (v119)

A real case: every paid order logged `[cgbGuard] could not reach the guard
bot … Invalid URL` — the variable was set, but not a valid address.

* The value is now cleaned up automatically when the mistake is obvious:
  surrounding quotes/spaces, missing `https://`, or only the domain (then
  `/auto-invite` is added).
* If it still isn't a valid address (e.g. the example's `<…>` copied
  literally), the startup log says `integration OFF — GUARD_AUTO_INVITE_URL
  is not a valid address: "…"`, each order logs the same instead of a bare
  "Invalid URL", and /guardtest shows the exact value and what it must look
  like.

# Part 53 — Canva: the customer's own link was being thrown away (v120)

"The invite goes out but the bot finds no link to send": caused by the V114
protection against leaking the team's public link. That rule treated EVERY
join link seen before the "Copy link" click as a team link and banned it
forever. Canva's reply to "Confirm and invite" carries the customer's own
link (that's how the "Invite sent!" window knows it), so the bot banned the
customer's link a second early, then rejected it when "Copy link" produced
exactly that link → "invited, but the link could not be copied".

* Links are now judged by WHEN their request started: before Confirm (page
  load, invite window) → team link, banned as before; after Confirm → kept
  aside, not banned; after the Copy click → candidate.
* A link is still only delivered if this customer's own "Copy link" copied
  it (or a request made after that click returned it), so a team link that
  shows up in the Confirm reply still never reaches a customer.
* The old ban list (`canva_team_links`) is no longer read — it holds
  customers' own links banned by the old rule. New list: `canva_team_links_v2`.
* Tested on the fake Canva page, which now sends the customer's link in the
  Confirm reply like the real site: the V119 code fails exactly like
  production ("invited, but the link could not be copied"), the new code
  delivers it; the team-link-in-reply scenarios were rerun with properly
  escaped JSON (the old fake's escaping had hidden those links from the bot
  entirely) and the team link is still never delivered. All 13 scenarios pass.

# Part 54 — Yamen reads the ChatGPT Business workspace (v121)

* **cgb_workspace_report** (new Yamen tool): the invite bot's workspace
  (members, pending invites, whitelist, invite queue — via its new read-only
  `/api/report`) already JOINED in code with every DIGITRUST seat (order,
  start, end, days left, customer, number of orders). Returns ready-made
  lists: expired but still inside, cancelled but still inside, paid but not
  inside, failed invites, inside but not whitelisted, ending soon, invited not
  accepted, inside with no subscription. With `email`: one person in detail
  plus their order history. If the invite bot can't be reached it says so and
  answers from DIGITRUST data only.
* Why: "Yamen seems dumb" came mostly from the cheap model stitching raw lists
  from several tools. The joining is now done in code; the model only reads
  and explains. Questions about subscriptions, emails, dates and "why" now get
  more thinking on the cheap model; "تقارير" joins the report words that use
  the strong model.
* Tested on realistic mixes (all flag types, the owner never flagged, any-case
  email lookup, latest seat of a repeat customer, invite bot unreachable), the
  SQL on real SQLite, and against the real invite-bot /api/report endpoint.

# Part 55 — Yamen reads the owner's personal private chats (v122)

With Telegram Premium, the owner connects the store bot to his own account
(Telegram → Settings → Telegram Business → Chatbots). Telegram's official
mechanism: no password, disconnect any time from the same screen. (BotFather
→ the store bot → Bot Settings → Business Mode must be ON for it to appear.)

* services/businessInbox.js receives `business_connection` / `business_message`.
  Only a connection made by the OWNER's account is accepted; anyone else who
  connects this bot is ignored. Text only is stored (media as [photo] etc.),
  30 days, in `business_messages`.
* Yamen tools: business_inbox (who is waiting in your private chats and for
  how long, and whether a reply is allowed now — Telegram only allows one
  within 24h of their last message), business_thread (one chat),
  propose_business_reply (a card; sent AS THE OWNER only when he taps).
  No auto-reply in personal chats.
* agentWatch: "📥 X wrote to you privately N minutes ago" alerts, same
  wait-minutes setting as the support inbox.
* These messages never reach the shop's normal command handlers (the Telegram
  library routes them to a separate event).
* Tested on a real SQLite engine (sql.js): stranger connection ignored, owner
  connection saved and confirmed, inbox/waiting logic, @username lookup,
  prepare → tap → sent as the owner, no-permission and 24h refusals, and the
  alert query.

# Part 56 — a separate bot for the owner's private chats (v123)

* `BUSINESS_BOT_TOKEN` (optional): a dedicated bot used ONLY for Telegram
  Business (the owner's personal private chats), so the store bot stays for
  customers and the two never mix. It answers nobody but the owner: /start
  from him explains how to connect it (or says it is connected); anyone
  else gets no reply. Replies Yamen prepares go out through this bot, as the
  owner, only when he taps.
* The store bot still works as before if no dedicated bot is set.
* Tested: no token → nothing starts; stranger /start → silence; owner /start
  → instructions / "connected"; connection saved on the dedicated bot; a
  reply is sent through it and the store bot sends nothing.

# Part 57 — Yamen in private chats: knows who he's talking to, writes like the owner (v124)

In private chats Yamen writes AS the owner, so mistakes cost the most there.

* business_thread now also returns `person`: in a 1-to-1 chat the chat id IS
  the person's Telegram id, so a shop customer is recognised automatically —
  balance, rank, recent orders, ChatGPT seats with days left. business_inbox
  marks which waiting chats are customers.
* `your_recent_replies`: a sample of the owner's OWN recent private messages
  (never anyone else's) as a style guide, so drafts match his length, tone
  and emoji habits.
* A private-chat playbook in Yamen's instructions: read the thread first; sort
  the chat into sale / support / personal / suspicious; check live facts
  (stock, price, order, seat) before stating them; never invent prices, dates
  or promises; don't draft for personal or suspicious chats (warn instead);
  one card per chat; batch "draft replies for everyone waiting".
* Private-chat requests now use the strong model (they are rarer and matter
  more). Keep an eye on the daily budget in the app (🧠 → 🔔 → 💸).
* Tested on real SQLite: customer context, stranger → "not a customer",
  style sample = owner only, inbox customer flags, and the model routing.

# Part 58 — private chats always promote the shop bot (v125)

* Standing rule in Yamen's private-chat playbook: the owner always wants to
  grow the shop bot. In every sale and support chat (never personal or
  suspicious ones) a draft invites the person to order through the bot with
  the REAL link and one short reason that fits (instant delivery, wallet,
  24/7, history and warranty in one place) — once per reply, natural, never
  pushy. ChatGPT Business questions → the ChatGPT bot; order problems → support.
* business_thread returns `shop`: the store bot's real @username (read with
  getMe at startup), CHATGPT_BOT_USERNAME and SUPPORT_BOT_USERNAME. A link that
  isn't configured stays empty; Yamen is told never to invent one.

# Part 59 — an empty private inbox is explained, not just "nothing" (v126)

The owner saw unread badges (12, 4, 1) while Yamen said there were no chats.
Telegram only forwards messages that arrive AFTER the business connection, and
only 1-to-1 chats with people (not groups, channels or other bots) — so older
unread messages are invisible to the bot. business_inbox now returns
`connected_since_utc`, `messages_received_total`, `last_message_received_utc`
and a `note`, and Yamen is told to explain an empty inbox with those facts.

# Part 60 — Yamen: new look, activation counter, learns nightly, better voice (v127)

* **New design** ("Sidi Bou Said at night"): deep sea-blue base, cobalt for the
  owner's messages and main actions, jasmine amber only for things waiting on
  him; IBM Plex Sans Arabic; no gradient washes — cards are told apart by a
  coloured edge (cobalt = a reply to approve, green = stock/action, amber =
  alert). Cards and notes follow their text's own direction, so Arabic lines
  no longer come out in scrambled word order. Every id/class is unchanged,
  so all features keep working. Reviewed from real renders at phone size.
* **Live ChatGPT activation counter** under the header: how many paid seats
  are waiting to be activated and a ticking timer for the oldest; tap it to
  ask Yamen for the list. Paid-early seats (period starts later) are counted
  apart. Endpoint `/agent/cgb-waiting`. Plus an alert when one waits longer
  than the "wait minutes" setting. Replaces the old count pill.
* **Learns every night** (23:30 by default): re-reads the day's conversation
  with the owner and saves up to 6 lessons with the normal memory tool — his
  corrections, rules, how the business works, and misheard words (category
  `vocab`). Skips quiet days; once per night; never saves secrets or other
  people's messages; every lesson is visible/deletable in the memory screen.
  He also saves a lesson immediately whenever the owner corrects him.
* **Voice**: speech-to-text now uses the most accurate model first
  (gpt-4o-transcribe) with a hint written the way the owner talks (Derja in
  Arabic script + French/English shop words) plus real product names and the
  learned `vocab` words. Text-to-speech was ~20% too fast (speed 1.1 +
  "quick, lively" + the app speeding playback up again): now speed 0.95,
  "calm, clear, unhurried", normal playback.

# Part 61 — Yamen becomes an app: side navigation and a Private chats section (v128)

* **App shell** (right-to-left): a side navigation — يمان (the assistant
  chat), المحادثات الخاصة, تفعيلات ChatGPT, التنبيهات, الذاكرة والإعدادات —
  with live badges. Persistent on desktop (≥900px); on a phone it slides in
  from ☰ over a dimmed background. Sections cross-fade; reduced motion is
  respected; the last section is remembered.
* **Private chats** (Telegram Business) as a real messaging view: chat list
  with avatars, "customer" tag, last message and a jasmine "waiting 35 m"
  pill; the open chat shows who they are (balance, last order, ChatGPT days
  left), the conversation, and a composer with **✨ suggest** (Yamen writes a
  reply in your style, with the shop-bot link when it fits, flags scams — the
  text only fills the box) and **➤ send** (goes out as you). Two panes on
  desktop, list → chat on a phone. Telegram's 24h rule is shown before you try.
* **ChatGPT activations** section: each waiting customer with a ticking timer
  and an "ask Yamen" button; **Alerts** section with unread badge.
* API: `GET /agent/business/chats`, `GET /agent/business/thread`,
  `POST /agent/business/suggest` (one tool-free model call, counts toward the
  daily budget, writes nothing to Yamen's chat), `POST /agent/business/send`.
* Reviewed from real renders (desktop 1280 and phone 390): no page errors.
  Tested the endpoints through the real router (token, list, thread, 404,
  suggest sends nothing, send only on ➤).

# Part 62 — Token diet + professional UI pass (v129)

## Tokens: 56–73% less per everyday call
Measured: every call used to send all 56 tool descriptions (~6,900 tokens)
plus every topic's rules (~6,000), ~13,000 tokens before the question itself.
* **Tool groups** (sales, stock, products, posts, support, money, cgb,
  private, web, system). A message gets a small core (lookups, memory) plus
  the groups its words point to, plus the groups of the last 15 minutes (so
  "إيه ابعثو" still works). Yamen loads any other group himself with
  `use_tools`. Anything not in a group stays core, so a new tool is never lost.
* **Instructions split the same way**: a 7.4k-char core (was 19.3k) + topic
  guides sent only with their group. A test checks every line of the old
  instructions still exists somewhere.
* Measured after: greeting ~3,400 (was ~13,000), sales ~3,700, stock ~5,200,
  private ~5,000, TxID ~5,000, daily summary ~9,000.
* Undid the expensive routing added in v124/v127: private-chat words no
  longer force the strong model; the "careful thinking" trigger no longer
  fires on "@", "email", "why"…; ✨ suggestions use the fast model.
* The Responses conversation chain resets at 12k input tokens (was 25k) —
  past that every message re-bills the whole history.
* `prompt_cache_key` on every call so OpenAI reuses its cache for the
  unchanging start (dropped automatically if a model rejects it).
* Nightly learning gets the core only (its transcript no longer drags in
  every tool group).

## UI
* One consistent line-icon set replaces every emoji icon (menu, call, sound,
  new chat, attach, mic, send/stop, refresh, back, suggest, nav).
* Yamen's replies are written straight on the page, full width of a centred
  760px reading column, aligned by their own language; only the owner's
  messages are bubbles.
* One unified composer bar (attach · text · mic · send) in both chats.
* Budget meter in the sidebar (spent / daily cap, model, memory count).
* "@name" keeps the @ in front inside Arabic sentences (alerts and replies).
* Reviewed from real renders, desktop and phone; no page errors.

# Part 63 — Yamen's app, premium layer: depth, light and motion (v130)

"Not professional — make it fluid and beautiful." v129 fixed the structure;
this pass changes the feel. CSS only; no behaviour changed.
* Depth instead of borders: frosted-glass sidebar, headers, cards and
  composer floating over a deep night-sea background with a soft cobalt and
  turquoise glow.
* One signature gradient (cobalt → sea turquoise) used only for the owner's
  messages, the send button, the active section and Yamen's mark/label.
* The waiting counter is now a capsule with a pulsing amber halo instead of
  a solid bar; waiting private chats get an amber ring on the avatar.
* Motion that answers: messages and cards float in with a light spring,
  sections glide, the settings sheet rises, buttons give way when pressed;
  all off under "reduce motion".
* Suggestion chips appear only on an empty chat.
* Fixed during review: the capsule's styles leaked onto waiting chat rows
  (shared class name) — now scoped to the capsule.
* Reviewed from real renders on desktop and phone; no page errors.

## V165.2 — Recall a wrong manual delivery
Delivered task card → **🗑 Recall wrong delivery** → confirm. Deletes the delivery message from the customer's chat (Telegram 48h limit; deliveries made before this update have no stored message id, so only the data is erased), erases delivered info from the order and task, and reopens the task as "processing" so the right item can be delivered.
