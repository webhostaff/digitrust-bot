'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
process.env.OPENAI_API_KEY = 'sk-test';
process.env.AGENT_PROVIDER = 'openai';
process.env.BOT_TOKEN = '1:t';
const axios = require('axios');
let reply = null, lastBody = null;
axios.post = async (url, body) => { lastBody = body; return { data: { choices: [{ message: { content: JSON.stringify(reply) } }] } }; };
const ra = require('../services/replyAssist');

const CUSTOMER = 'Please refund my $29.05 to my Binance ID 163993291, the Gemini account stopped working';

test('rewrites ONLY the draft — like the owner\'s ChatGPT example', async () => {
  reply = { polished: 'Please send the email address associated with the affected account, along with all the details of the issue.',
            alt: 'Could you share the email address of the affected account and describe the problem in detail?' };
  const a = await ra.analyze('SEND THE EMAIL WITH THE PROBLEM SENA ALL DETAIL', { customerText: CUSTOMER });
  assert.equal(a.ai, true);
  assert.equal(a.fixed, reply.polished);
  assert.deepEqual(a.suggestions, [reply.alt], 'the option is the same message reworded — no canned refund/email replies');
  assert.equal(a.intent, null);
  assert.match(lastBody.messages[0].content, /NEVER add facts/);
  assert.match(lastBody.messages[1].content, /context ONLY — do not copy anything/);
});

test('an AI text that imports the customer\'s amount or Binance ID is thrown away', async () => {
  reply = { polished: 'Please send an email with all the details regarding the refund of $29.05 to your Binance ID 163993291.', alt: '' };
  const a = await ra.analyze('SEND THE EMAIL WITH THE PROBLEM SENA ALL DETAIL', { customerText: CUSTOMER });
  assert.equal(a.ai, false, 'rejected');
  assert.ok(!/29\.05|163993291/.test(a.fixed));
  assert.ok(a.suggestions.every((x) => !/29\.05|163993291/.test(x)));
});

test('numbers that ARE in the draft are kept and allowed', async () => {
  reply = { polished: "It's due to a Google update that caused some subscriptions to be terminated. These accounts are sold with a 24-hour warranty only.", alt: '' };
  const a = await ra.analyze('ITS AN GOGLE UPDATE THEY END SOME SUB , AND WE SELL THOSE ACC WITH 24 H ONLY', { customerText: CUSTOMER });
  assert.equal(a.ai, true);
  assert.equal(a.fixed, reply.polished);
  assert.deepEqual(a.suggestions, []);
});

test('noNewFacts', () => {
  assert.equal(ra.noNewFacts('wait 5 min', 'Please wait 5 minutes.'), true);
  assert.equal(ra.noNewFacts('wait 5 min', 'Please wait 10 minutes.'), false);
  assert.equal(ra.noNewFacts('send it', 'Send it to bob@x.com'), false);
  assert.equal(ra.noNewFacts('mail bob@x.com', 'Please email bob@x.com.'), true);
});

test('V167.75: a SHOUTED draft is put in sentence case, shorthand fixed, brands/acronyms kept', () => {
  const ra = require('../services/replyAssist');
  assert.equal(ra.fixSentence('ITS AN AUTOSYSTE? BRO').fixed, "It's an automated system, bro?");
  assert.equal(ra.fixSentence('PAY WITH USDT BEP20 TO 0xAbC123 PLS').fixed, 'Pay with USDT BEP20 to 0xAbC123 please.');
  assert.equal(ra.fixSentence('CHATGPT IS WORKING NOW').fixed, 'ChatGPT is working now.');
  assert.equal(ra.fixSentence('an hour later').fixed, 'An hour later.');
});

test('V167.76: LanguageTool matches are applied in place, CAPS acronyms kept', () => {
  const ra = require('../services/replyAssist');
  const t = 'We sell those account with USDT.';
  const out = ra.applyLt(t, [
    { offset: 14, length: 7, replacements: [{ value: 'accounts' }] },
    { offset: 27, length: 4, replacements: [{ value: 'Usdt' }] },
  ]);
  assert.equal(out, 'We sell those accounts with USDT.');
});

test('V167.76: without any key the card explains how to get a free AI', async () => {
  const ra = require('../services/replyAssist');
  process.env.LANGUAGETOOL_OFF = '1';
  const a = await ra.analyze('ITS AN AUTOSYSTE? BRO');
  assert.equal(a.ai, false);
  assert.equal(a.fixed, "It's an automated system, bro?");
  if (!ra.providers().length) assert.match(a.aiOff, /GEMINI_API_KEY/);
});
