'use strict';
/**
 * 🎙 A short AI voice-over for the short (OpenAI text-to-speech).
 * Silent shorts are swiped away; a voice saying the hook in the first second
 * keeps people watching. The script is ~22 words (≈ 9 s), English, from the
 * real facts (hook, product, price, one benefit, call to action).
 * Models tried in order (YT_TTS_MODEL first); an unknown parameter is dropped
 * and the request retried, like the images.
 */
const axios = require('axios');
// V168.18: site-set OpenAI key (DB) first, env fallback.
const KEY = () => { try { return String(require('../agentMemory').getState('ai_openai_key', '') || '').trim() || process.env.OPENAI_API_KEY || ''; } catch (_) { return process.env.OPENAI_API_KEY || ''; } };

function script(meta, products, priceText, handle) {
  const name = String(meta.product_label || products[0].title || '').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const hook = String(meta.hook && meta.hook.top ? meta.hook.top : '').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  const benefit = String((meta.benefits || [])[0] || '').toLowerCase();
  const tg = String(handle || '').replace(/^@/, '');
  return [hook ? `${hook.replace(/[.!?]*$/, '')}?` : '', `${name}, ${priceText}.`, benefit ? `${benefit.replace(/^\w/, (c) => c.toUpperCase())}.` : '',
    tg ? 'Order it on Telegram. The link is on my channel.' : 'The link is on my channel.'].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 260);
}

async function speak(text, { voice = process.env.YT_TTS_VOICE || 'onyx' } = {}) {
  if (!KEY()) throw new Error('OPENAI_API_KEY not set');
  const models = [...new Set([process.env.YT_TTS_MODEL, 'gpt-4o-mini-tts', 'tts-1'].map((m) => String(m || '').trim()).filter(Boolean))];
  const tried = [];
  for (const model of models) {
    let body = { model, voice, input: text, format: 'mp3', speed: 1.08,
      instructions: 'Energetic, friendly, confident promo voice. Fast pace, clear, smiling.' };
    for (let i = 0; i < 4; i++) {
      try {
        const r = await axios.post('https://api.openai.com/v1/audio/speech', body, {
          headers: { Authorization: `Bearer ${KEY()}` }, responseType: 'arraybuffer', timeout: 90000,
        });
        return Buffer.from(r.data);
      } catch (e) {
        let msg = '';
        try { msg = JSON.parse(Buffer.from(e.response && e.response.data || '').toString()).error.message; } catch (_) { msg = e.message; }
        const unk = /Unknown parameter: '([\w.]+)'/i.exec(msg);
        if (e.response && e.response.status === 400 && unk && unk[1] in body) { const b = { ...body }; delete b[unk[1]]; body = b; continue; }
        tried.push(`${model}: ${msg}`);
        if (/billing|credits|quota|insufficient/i.test(msg)) throw new Error(tried.join(' · '));
        break;
      }
    }
  }
  throw new Error(tried.join(' · ') || 'no voice model');
}

module.exports = { script, speak };
