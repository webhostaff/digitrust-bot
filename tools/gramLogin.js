'use strict';
/**
 * One-time login to produce the GRAM_SESSION string for the Auto-Poster.
 *
 * Run it on a machine where you can type the login code Telegram sends you:
 *
 *     API_ID=12345 API_HASH=abcdef... node tools/gramLogin.js
 *
 * It asks for your phone number, the code, and (if set) your 2FA password, then
 * prints a long GRAM_SESSION string. Copy it into the bot's Railway variables as
 * GRAM_SESSION (and keep API_ID / API_HASH the same). The session is like a
 * password for your account — never share it.
 *
 * Get API_ID / API_HASH once from https://my.telegram.org → API development tools.
 */
const readline = require('readline');

const apiId = Number(process.env.API_ID || process.env.GRAM_API_ID || 0);
const apiHash = String(process.env.API_HASH || process.env.GRAM_API_HASH || '').trim();

if (!apiId || !apiHash) {
  console.error('❌ Set API_ID and API_HASH first:\n   API_ID=12345 API_HASH=xxxx node tools/gramLogin.js');
  process.exit(1);
}

let TelegramClient, StringSession;
try {
  ({ TelegramClient } = require('telegram'));
  ({ StringSession } = require('telegram/sessions'));
} catch (_) {
  console.error('❌ GramJS is not installed. Run:  npm install telegram  (then re-run this script).');
  process.exit(1);
}

function ask(q, hide = false) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    if (hide) {
      const onData = (ch) => {
        ch = String(ch);
        if (ch === '\n' || ch === '\r' || ch === '\u0004') process.stdout.write('\n');
        else process.stdout.write('*');
      };
      process.stdin.on('data', onData);
      rl.question(q, (a) => { process.stdin.removeListener('data', onData); rl.close(); resolve(a.trim()); });
    } else {
      rl.question(q, (a) => { rl.close(); resolve(a.trim()); });
    }
  });
}

(async () => {
  const client = new TelegramClient(new StringSession(''), apiId, apiHash, { connectionRetries: 5 });
  await client.start({
    phoneNumber: () => ask('📱 Phone number (with country code, e.g. +216...): '),
    phoneCode: () => ask('💬 Login code Telegram just sent you: '),
    password: () => ask('🔐 Two-step password (leave empty if none): ', true),
    onError: (err) => console.error('⚠️', err && err.message ? err.message : err),
  });
  const me = await client.getMe();
  const session = client.session.save();
  console.log('\n✅ Logged in as', (me.username ? '@' + me.username : me.firstName), '(' + me.id + ')');
  console.log('\n================  GRAM_SESSION  ================\n');
  console.log(session);
  console.log('\n===============================================');
  console.log('\nSet this as GRAM_SESSION in Railway (with the same API_ID / API_HASH). Keep it secret.');
  await client.disconnect();
  process.exit(0);
})().catch((e) => { console.error('❌', e && e.message ? e.message : e); process.exit(1); });
