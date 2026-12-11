'use strict';
/* ✍️ V167.99: smart reply uses the app's OpenAI key; "auto" races every AI; the choice is a setting. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'race-')), 'store.db');
process.env.GEMINI_API_KEY = 'g-test'; delete process.env.OPENAI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
const axios = require('axios');
const mem = require('../services/agentMemory');
mem.setState('ai_openai_key', 'sk-test_abcdefghijklmnopqrstuvwxyz1234');
require('../services/agentChat').reloadAI();
const ra = require('../services/replyAssist');

const reply = (polished) => JSON.stringify({ polished, alt: polished + ' Thanks.' });
function mock({ openaiMs, geminiMs }) {
  const calls = [];
  axios.post = async (url, body) => {
    const g = /generativelanguage/.test(url);
    calls.push(g ? 'gemini' : `openai:${body.model}`);
    await new Promise((r) => setTimeout(r, g ? geminiMs : openaiMs));
    if (g) return { data: { candidates: [{ content: { parts: [{ text: reply('Please wait 5 minutes while I check your order (gemini).') }] } }] } };
    return { data: { choices: [{ message: { content: reply('Please wait 5 minutes while I check your order.') } }] } };
  };
  return calls;
}
const orig = axios.post;
test.after(() => { axios.post = orig; });

test('auto: OpenAI (app key) and Gemini at the same time — the fastest wins', async () => {
  ra.setChoice('auto');
  assert.deepEqual(ra.providers(), ['openai', 'gemini']);
  mock({ openaiMs: 50, geminiMs: 600 });
  const t0 = Date.now();
  const a = await ra.analyze('pls wait 5 min i check ur order', { customerText: 'where is my order' });
  assert.equal(a.provider, 'openai'); assert.equal(a.ai, true);
  assert.ok(Date.now() - t0 < 500, 'did not wait for the slow one');
  mock({ openaiMs: 700, geminiMs: 40 });
  assert.equal((await ra.analyze('pls wait 5 min i check ur order')).provider, 'gemini');
});

test('a fixed choice uses that AI, the offline card is instant, "off" uses none', async () => {
  ra.setChoice('openai');
  const calls = mock({ openaiMs: 10, geminiMs: 10 });
  const a = await ra.analyze('pls wait 5 min i check ur order');
  assert.equal(a.provider, 'openai'); assert.deepEqual(calls, ['openai:gpt-4.1-mini']);
  const o = ra.analyzeOffline('PLS WAIT 5 MIN I CHECK');
  assert.equal(o.ai, false); assert.equal(o.pendingAi, true); assert.match(o.fixed, /^Please wait 5 min/i);
  ra.setChoice('off');
  assert.deepEqual(ra.providers(), []);
  assert.match(ra.aiStatus(), /off/);
  ra.setChoice('auto');
});
