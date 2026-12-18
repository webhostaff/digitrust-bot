'use strict';
/* V167.78: Gemini busy → next model at once; thinking off; total time budget. */
const test = require('node:test');
const assert = require('node:assert/strict');
process.env.GEMINI_API_KEY = 'k'; delete process.env.OPENAI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
process.env.LANGUAGETOOL_OFF = '1';
const axios = require('axios');
const calls = [];
axios.post = async (url, body) => {
  calls.push({ url, body });
  if (/flash-lite/.test(url)) { const e = new Error('busy'); e.response = { status: 503, data: { error: { message: 'This model is currently experiencing high demand.' } } }; throw e; }
  return { data: { candidates: [{ content: { parts: [{ text: '{"polished":"Bro, it\'s an automated system!","alt":"It is an automated system, bro."}' }] } }] } };
};
const ra = require('../services/replyAssist');

test('busy Lite model → the next Gemini model answers, with thinking off', async () => {
  const a = await ra.analyze('ITS AN AUTOSYSTE? BRO');
  assert.equal(a.ai, true);
  assert.equal(a.provider, 'gemini');
  assert.equal(a.fixed, "Bro, it's an automated system!");
  assert.match(calls[0].url, /flash-lite/);
  assert.match(calls[1].url, /gemini-flash-latest/);
  assert.deepEqual(calls[1].body.generationConfig.thinkingConfig, { thinkingBudget: 0 });
});

test('everything slow → offline fix inside the time budget', async () => {
  process.env.REPLY_AI_BUDGET_MS = '1200';
  axios.post = () => new Promise(() => {});        // never answers
  const t0 = Date.now();
  const a = await ra.analyze('ITS AN AUTOSYSTE? BRO');
  assert.equal(a.ai, false);
  assert.equal(a.fixed, "It's an automated system, bro?");
  assert.ok(Date.now() - t0 < 3000);
});
