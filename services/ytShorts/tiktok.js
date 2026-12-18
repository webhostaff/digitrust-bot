'use strict';
/**
 * TikTok Content Posting API — the same shorts, posted to a TikTok account.
 *
 * Two modes (setting tt_mode):
 *   inbox  (default) scope video.upload — the video lands in the TikTok app's
 *          inbox as a draft; the owner opens it and taps Post. Works for an
 *          app TikTok has not audited yet, and the account can stay public.
 *   direct scope video.publish — published by itself. Until TikTok audits the
 *          app, direct posts are only allowed to a PRIVATE account and are
 *          private (SELF_ONLY); after the audit, public.
 *
 * Needs TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET (developers.tiktok.com app with
 * Login Kit + Content Posting API). Tokens live in yt_settings (tt_*).
 * TikTok captions have no clickable links and the API cannot comment, so the
 * caption points to the link in the profile bio.
 */
const fs = require('fs');
const axios = require('axios');
const store = require('./store');

const API = 'https://open.tiktokapis.com';
const clientKey = () => process.env.TIKTOK_CLIENT_KEY || '';
const clientSecret = () => process.env.TIKTOK_CLIENT_SECRET || '';
const configured = () => !!(clientKey() && clientSecret());
const connected = () => configured() && !!store.get('tt_refresh');
const mode = () => (store.get('tt_mode') === 'direct' ? 'direct' : 'inbox');
const scopes = () => (mode() === 'direct' ? 'user.info.basic,video.publish,video.upload' : 'user.info.basic,video.upload');

class TtError extends Error {
  constructor(msg, { code = '', status = 0, fatalAuth = false } = {}) { super(msg); this.code = code; this.status = status; this.fatalAuth = fatalAuth; }
}
function wrapErr(e, where) {
  if (e instanceof TtError) return e;
  const r = e && e.response; const d = r && r.data;
  const er = d && d.error;
  const code = (er && (er.code || er)) || (d && d.error) || '';
  const msg = (er && er.message) || (d && (d.error_description || d.message)) || (e && e.message) || String(e);
  const c = typeof code === 'string' ? code : '';
  return new TtError(`${where}: ${c ? c + ' — ' : ''}${msg}`.slice(0, 300),
    { code: c, status: r ? r.status : 0, fatalAuth: ['invalid_grant', 'access_token_invalid', 'invalid_request'].includes(c) && /token/i.test(where) });
}
/** TikTok answers 200 with error.code !== 'ok' for many failures. */
function check(r, where) {
  const er = r && r.data && r.data.error;
  if (er && er.code && er.code !== 'ok') throw new TtError(`${where}: ${er.code} — ${er.message || ''}`.slice(0, 300), { code: er.code, status: r.status });
  return r.data && r.data.data;
}

// ── OAuth ────────────────────────────────────────────────────────────────────
function authUrl(state, redirect) {
  const q = new URLSearchParams({ client_key: clientKey(), scope: scopes(), response_type: 'code', redirect_uri: redirect, state });
  return `https://www.tiktok.com/v2/auth/authorize/?${q}`;
}
async function token(params, where) {
  try {
    const r = await axios.post(`${API}/v2/oauth/token/`, new URLSearchParams({ client_key: clientKey(), client_secret: clientSecret(), ...params }).toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 20000 });
    if (r.data && r.data.error && !r.data.access_token) throw new TtError(`${where}: ${r.data.error} — ${r.data.error_description || ''}`, { code: r.data.error, fatalAuth: where !== 'token exchange' });
    return r.data;   // { access_token, expires_in, refresh_token, refresh_expires_in, open_id, scope }
  } catch (e) { const w = wrapErr(e, where); if (where !== 'token exchange') w.fatalAuth = w.fatalAuth || w.status === 400 || w.status === 401; throw w; }
}
const exchange = (code, redirect) => token({ code, grant_type: 'authorization_code', redirect_uri: redirect }, 'token exchange');

let cached = { t: '', exp: 0 };
async function accessToken() {
  if (cached.t && Date.now() < cached.exp - 60000) return cached.t;
  const rt = store.get('tt_refresh');
  if (!rt) throw new TtError('TikTok is not connected', { fatalAuth: true });
  const d = await token({ grant_type: 'refresh_token', refresh_token: rt }, 'token refresh');
  if (d.refresh_token && d.refresh_token !== rt) store.set('tt_refresh', d.refresh_token);   // TikTok may rotate it
  cached = { t: d.access_token, exp: Date.now() + (Number(d.expires_in) || 86400) * 1000 };
  return cached.t;
}
function forget() { cached = { t: '', exp: 0 }; }
const auth = async () => ({ Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json; charset=UTF-8' });

async function userInfo(tokenOverride) {
  try {
    const headers = tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : await auth();
    const r = await axios.get(`${API}/v2/user/info/`, { params: { fields: 'open_id,display_name,avatar_url' }, headers, timeout: 20000 });
    const d = check(r, 'user.info');
    return d && d.user ? { id: d.user.open_id, name: d.user.display_name } : null;
  } catch (e) { throw wrapErr(e, 'user.info'); }
}

async function creatorInfo() {
  try {
    const r = await axios.post(`${API}/v2/post/publish/creator_info/query/`, {}, { headers: await auth(), timeout: 20000 });
    return check(r, 'creator_info');
  } catch (e) { throw wrapErr(e, 'creator_info'); }
}

// ── posting (FILE_UPLOAD, one chunk: our shorts are a few MB) ────────────────
async function uploadFile(uploadUrl, file) {
  const size = fs.statSync(file).size;
  try {
    await axios.put(uploadUrl, fs.readFileSync(file), {
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size), 'Content-Range': `bytes 0-${size - 1}/${size}` },
      maxBodyLength: Infinity, maxContentLength: Infinity, timeout: 600000,
    });
  } catch (e) { throw wrapErr(e, 'video upload'); }
}

/** Posts the file. Returns { publish_id, mode, privacy }. */
async function post(file, { caption = '' } = {}) {
  const size = fs.statSync(file).size;
  const source_info = { source: 'FILE_UPLOAD', video_size: size, chunk_size: size, total_chunk_count: 1 };
  if (mode() === 'inbox') {
    let d;
    try { d = check(await axios.post(`${API}/v2/post/publish/inbox/video/init/`, { source_info }, { headers: await auth(), timeout: 30000 }), 'inbox init'); }
    catch (e) { throw wrapErr(e, 'inbox init'); }
    await uploadFile(d.upload_url, file);
    return { publish_id: d.publish_id, mode: 'inbox', privacy: 'draft' };
  }
  const ci = await creatorInfo();
  const opts = (ci && ci.privacy_level_options) || [];
  const privacy = opts.includes('PUBLIC_TO_EVERYONE') ? 'PUBLIC_TO_EVERYONE' : (opts.includes('SELF_ONLY') ? 'SELF_ONLY' : opts[0]);
  const post_info = {
    title: String(caption).slice(0, 2200), privacy_level: privacy,
    disable_duet: false, disable_stitch: false, disable_comment: false,
    brand_content_toggle: false, brand_organic_toggle: true,   // promoting our own business (TikTok's disclosure)
  };
  let d;
  try { d = check(await axios.post(`${API}/v2/post/publish/video/init/`, { post_info, source_info }, { headers: await auth(), timeout: 30000 }), 'direct init'); }
  catch (e) { throw wrapErr(e, 'direct init'); }
  await uploadFile(d.upload_url, file);
  return { publish_id: d.publish_id, mode: 'direct', privacy };
}

async function status(publishId) {
  try {
    const r = await axios.post(`${API}/v2/post/publish/status/fetch/`, { publish_id: publishId }, { headers: await auth(), timeout: 20000 });
    return check(r, 'status');      // { status: PROCESSING_UPLOAD | SEND_TO_USER_INBOX | PUBLISH_COMPLETE | FAILED, fail_reason }
  } catch (e) { throw wrapErr(e, 'status'); }
}

/** The TikTok caption: title (no #shorts) + where the link is + hashtags. */
function caption(row, handle) {
  let tags = [];
  const text = String(row.description || '');
  for (const m of text.matchAll(/#[\p{L}\p{N}_]+/gu)) if (!/^#shorts$/i.test(m[0])) tags.push(m[0]);
  tags = [...new Set(['#fyp', ...tags])].slice(0, 6);
  const title = String(row.title || '').replace(/#shorts/ig, '').trim();
  return `${title}\n\n🔗 Link in bio${handle ? ` · Telegram ${handle}` : ''}\n${tags.join(' ')}`.slice(0, 2200);
}

module.exports = { configured, connected, mode, scopes, authUrl, exchange, userInfo, creatorInfo, post, status, caption, forget, TtError };
