'use strict';
/* 🧠 V167.96 Dodo AI: style / market / opportunities tools, product pictures, key settings, the app bridge. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dodo-')), 'store.db');
delete process.env.OPENAI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
const db = require('../database/db');
const q = require('../database/queries');
const tools = require('../services/agentTools');

const p1 = q.insertProduct({ title: '[emoji:5310259124817134249]ChatGPT Plus – 1 Month | Private Account', description: '✅ Full access\n⏳ 30 days', warranty: 'Full warranty', price: 6.9, requiresEmail: 0, imageFileId: 'PHOTO1', stockQuantity: 0, salesCount: 40 });
const p2 = q.insertProduct({ title: 'Canva Pro – 1 Year | Invite', description: '✅ Pro', warranty: '1 year', price: 1.5, requiresEmail: 1, imageFileId: null, stockQuantity: 9, salesCount: 3 });
const u = 777001;
db.prepare('INSERT OR IGNORE INTO users (telegram_id, username) VALUES (?, ?)').run(u, 'buyer');
for (let i = 0; i < 6; i++) db.prepare(`INSERT INTO orders (user_id, product_id, quantity, total_price, status, created_at) VALUES (?, ?, 1, 6.9, 'delivered', datetime('now', ?))`).run(u, p1, `-${i + 1} days`);

test('product_style returns the closest products first, with icon and photo info', async () => {
  const r = await tools.runTool('product_style', { like: 'chatgpt' });
  assert.equal(r.examples[0].id, p1);
  assert.equal(r.examples[0].icon, '5310259124817134249');
  assert.equal(r.examples[0].has_photo, true);
  assert.match(r.habits.titles_with_premium_icon, /^1\/2/);
});

test('sales_opportunities: a best seller out of stock comes first', async () => {
  const r = await tools.runTool('sales_opportunities', { days: 30 });
  assert.equal(r.opportunities[0].kind, 'restock');
  assert.equal(r.opportunities[0].product_id, p1);
});

test('propose_product can reuse the photo of a similar product', async () => {
  const r = await tools.runTool('propose_product', { title: 'ChatGPT Plus – 3 Months | Private Account', price: '18', description: 'x', image_from: String(p1) });
  assert.ok(r.action_id, JSON.stringify(r));
  assert.match(r.summary, /photo/);
  const a = tools.takeAction(r.action_id);
  assert.equal(a.payload.imageFileId, 'PHOTO1');
});

test('the picture tool says plainly when there is no OpenAI key', async () => {
  const r = await tools.runTool('generate_product_image', { prompt: 'ChatGPT Plus cover' });
  assert.match(r.error, /OpenAI key/);
});

test('the app reaches the assistant with its own sign-in; the key is masked and the old app redirects', async () => {
  const express = require('express');
  const ac = require('../services/agentChat');
  const app = express();
  app.use('/admin/api/ai', (req, res, next) => { req.headers['x-agent-token'] = ac.ACCESS_TOKEN; ac.router(req, res, next); });
  app.use('/agent', ac.router);
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const k = await (await fetch(`${base}/admin/api/ai/ai-key`)).json();
    assert.equal(k.openai, null);
    const bad = await fetch(`${base}/admin/api/ai/ai-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ openai_key: 'hello' }) });
    assert.equal(bad.status, 400);
    require('../services/agentMemory').setState('ai_openai_key', 'sk-test_abcdefghijklmnopqrstuvwxyz1234');
    ac.reloadAI();
    const k2 = await (await fetch(`${base}/admin/api/ai/ai-key`)).json();
    assert.equal(k2.provider, 'openai'); assert.equal(k2.openai, 'sk-te…1234'); assert.equal(k2.source, 'app');
    assert.equal(ac.openaiKey(), 'sk-test_abcdefghijklmnopqrstuvwxyz1234');
    const old = await fetch(`${base}/agent/`, { redirect: 'manual' });
    assert.equal(old.status, 302); assert.equal(old.headers.get('location'), '/admin#ai');
    assert.equal((await fetch(`${base}/agent/ai-key`)).status, 401, 'without the app sign-in: no access');
  } finally { srv.close(); require('../services/agentMemory').setState('ai_openai_key', null); ac.reloadAI(); }
});

test('V167.97 autopilot queue: kept in the database, approve does it, reject teaches', async () => {
  const Q = require('../services/agentAutopilot');
  const tools2 = require('../services/agentTools');
  const mem = require('../services/agentMemory');
  // a product change prepared while the owner was away
  const out = await tools2.runTool('propose_product_update', { product_id: String(p2), changes: '{"price":"1.9"}' });
  const qid = Q.record(out, { source: 'autopilot' });
  assert.ok(qid);
  assert.equal(Q.count(), 1);
  // the same change again → replaces the old one, still one waiting
  Q.record(await tools2.runTool('propose_product_update', { product_id: String(p2), changes: '{"price":"1.9"}' }), { source: 'autopilot' });
  assert.equal(Q.count(), 1);
  const express = require('express');
  const ac = require('../services/agentChat');
  const app = express();
  app.use('/ai', (req, res, next) => { req.headers['x-agent-token'] = ac.ACCESS_TOKEN; ac.router(req, res, next); });
  const srv = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const list = await (await fetch(`${base}/ai/queue`)).json();
    assert.equal(list.pending, 1);
    const id = list.items[0].id;
    const r = await fetch(`${base}/ai/queue/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(db.prepare('SELECT price FROM products WHERE id=?').get(p2).price, 1.9);
    assert.equal(Q.count(), 0);
    // a reply draft, rejected with a reason → remembered
    const d = await tools2.runTool('propose_reply', { user_id: String(u), text: 'Hello, refund done!', why: 'refund' });
    Q.record(d, { source: 'autopilot' });
    const id2 = Q.list()[0].id;
    await fetch(`${base}/ai/queue/${id2}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'never promise refunds' }) });
    assert.equal(Q.count(), 0);
    assert.ok(mem.listMemory(50).some((m) => /never promise refunds/.test(m.text)));
    // conversations for the sidebar
    mem.logChat('user', 'first question'); mem.logChat('assistant', 'answer'); mem.logChat('divider', ''); mem.logChat('user', 'second chat');
    const th = await (await fetch(`${base}/ai/threads`)).json();
    assert.equal(th.threads[0].title, 'second chat');
    assert.ok(th.threads.some((t) => t.title === 'first question' && t.to));
  } finally { srv.close(); }
});

test('V167.98 reference: the whole shop on one page, in every request', () => {
  const ref = require('../services/agentReference');
  ref.invalidate();
  const t = ref.get();
  assert.match(t, /^SALES: today/);
  assert.match(t, new RegExp(`#${p1} \\| ChatGPT Plus – 1 Month \\| Private Account \\| \\$6\\.90`));
  assert.match(t, /OUT OF STOCK BUT SELLING: #\d+ ChatGPT Plus/);
  assert.match(t, /SUPPORT WAITING FOR AN ANSWER: \d+/);
  assert.ok(t.length < 20000, 'stays compact');
});

test('V167.98 a model that keeps calling tools still gives an answer (last step: tools off)', async () => {
  const axios = require('axios');
  const { Readable } = require('node:stream');
  const mem = require('../services/agentMemory');
  mem.setState('ai_openai_key', 'sk-test_abcdefghijklmnopqrstuvwxyz1234'); mem.setState('ai_model', 'gpt-5-mini'); mem.setState('openai_prev', null);
  const ac = require('../services/agentChat'); ac.reloadAI();
  const orig = axios.post; const bodies = [];
  axios.post = async (url, body) => {
    bodies.push(body);
    const sse = (ev) => `data: ${JSON.stringify(ev)}\n\n`;
    const resp = body.tool_choice === 'none'
      ? { id: 'r' + bodies.length, output: [{ type: 'message', content: [{ type: 'output_text', text: 'Final answer' }] }], usage: {} }
      : { id: 'r' + bodies.length, output: [{ type: 'function_call', call_id: 'c' + bodies.length, name: 'products_list', arguments: '{}' }], usage: {} };
    const chunks = body.tool_choice === 'none' ? [sse({ type: 'response.output_text.delta', delta: 'Final answer' })] : [];
    chunks.push(sse({ type: 'response.completed', response: resp }));
    return { data: Readable.from(chunks) };
  };
  try {
    const evs = [];
    const r = await ac.__runTurnForTest({ text: 'what sells best and what is out of stock?', mode: 'auto', emit: (e) => evs.push(e) });
    const text = typeof r === 'string' ? r : (r && (r.reply || r.text)) || evs.filter((e) => e.type === 'delta').map((e) => e.text).join('');
    assert.match(text, /Final answer/);
    assert.equal(bodies.at(-1).tool_choice, 'none');
    assert.ok(bodies.length <= 12);
    assert.match(bodies[0].instructions, /SHOP REFERENCE/);
  } finally { axios.post = orig; mem.setState('ai_openai_key', null); mem.setState('ai_model', null); ac.reloadAI(); }
});
