'use strict';
/**
 * YouTube Data API v3 — only what the Shorts pipeline needs.
 *
 *   authUrl(state, redirect)      Google consent screen link
 *   exchange(code, redirect)      code → refresh token (stored by the caller)
 *   channel()                     the connected channel (id, title)
 *   upload(file, meta)            resumable videos.insert  → { id, privacy }
 *   status(id)                    privacy + processing state
 *   setThumbnail(id, jpg)         thumbnails.set (only after processing succeeded)
 *   comment(id, text)             commentThreads.insert
 *
 * Needs YT_CLIENT_ID + YT_CLIENT_SECRET (Google Cloud → OAuth client, "Web
 * application"). The refresh token lives in yt_settings (key refresh_token).
 */
const fs = require('fs');
const axios = require('axios');
const store = require('./store');

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',     // videos.insert, thumbnails.set
  'https://www.googleapis.com/auth/youtube.force-ssl',  // comments, channels.list
];
const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3';

const clientId = () => process.env.YT_CLIENT_ID || '';
const clientSecret = () => process.env.YT_CLIENT_SECRET || '';
const configured = () => !!(clientId() && clientSecret());
const connected = () => configured() && !!store.get('refresh_token');

class YtError extends Error {
  constructor(msg, { reason = '', status = 0, fatalAuth = false } = {}) { super(msg); this.reason = reason; this.status = status; this.fatalAuth = fatalAuth; }
}
function wrapErr(e, where) {
  if (e instanceof YtError) return e;            // already explained (keeps fatalAuth)
  const r = e && e.response;
  const d = r && r.data;
  const er = d && d.error;
  const reason = (er && er.errors && er.errors[0] && er.errors[0].reason) || (typeof er === 'string' ? er : '') || '';
  const msg = (er && er.message) || (d && d.error_description) || (e && e.message) || String(e);
  return new YtError(`${where}: ${reason ? reason + ' — ' : ''}${msg}`.slice(0, 300),
    { reason, status: r ? r.status : 0, fatalAuth: reason === 'invalid_grant' || reason === 'unauthorized_client' });
}

// ── OAuth ────────────────────────────────────────────────────────────────────
function authUrl(state, redirect) {
  const q = new URLSearchParams({
    client_id: clientId(), redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '),
    access_type: 'offline', prompt: 'select_account consent', include_granted_scopes: 'true', state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

async function exchange(code, redirect) {
  try {
    const r = await axios.post('https://oauth2.googleapis.com/token', new URLSearchParams({
      code, client_id: clientId(), client_secret: clientSecret(), redirect_uri: redirect, grant_type: 'authorization_code',
    }).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 20000 });
    return r.data;   // { access_token, refresh_token, expires_in, scope }
  } catch (e) { throw wrapErr(e, 'token exchange'); }
}

let cached = { token: '', exp: 0 };
async function accessToken() {
  if (cached.token && Date.now() < cached.exp - 60000) return cached.token;
  const rt = store.get('refresh_token');
  if (!rt) throw new YtError('YouTube is not connected', { fatalAuth: true });
  try {
    const r = await axios.post('https://oauth2.googleapis.com/token', new URLSearchParams({
      client_id: clientId(), client_secret: clientSecret(), refresh_token: rt, grant_type: 'refresh_token',
    }).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 20000 });
    cached = { token: r.data.access_token, exp: Date.now() + (Number(r.data.expires_in) || 3600) * 1000 };
    return cached.token;
  } catch (e) { throw wrapErr(e, 'token refresh'); }
}
function forget() { cached = { token: '', exp: 0 }; }
const auth = async () => ({ Authorization: `Bearer ${await accessToken()}` });

// ── channel ──────────────────────────────────────────────────────────────────
async function channel(token) {
  try {
    const headers = token ? { Authorization: `Bearer ${token}` } : await auth();
    const r = await axios.get(`${API}/channels`, { params: { part: 'snippet', mine: 'true' }, headers, timeout: 20000 });
    const it = r.data.items && r.data.items[0];
    return it ? { id: it.id, title: it.snippet.title } : null;
  } catch (e) { throw wrapErr(e, 'channels.list'); }
}

// ── upload (resumable) ───────────────────────────────────────────────────────
async function upload(file, { title, description, tags, lang = 'en', privacy = 'public' }) {
  const size = fs.statSync(file).size;
  const body = {
    snippet: { title, description, tags, categoryId: '28', defaultLanguage: lang },
    status: { privacyStatus: privacy, selfDeclaredMadeForKids: false, embeddable: true },
  };
  let location;
  try {
    const r = await axios.post(`${UPLOAD}/videos`, body, {
      params: { uploadType: 'resumable', part: 'snippet,status', notifySubscribers: 'true' },
      headers: { ...(await auth()), 'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(size) },
      timeout: 30000,
    });
    location = r.headers.location;
  } catch (e) { throw wrapErr(e, 'upload start'); }
  if (!location) throw new YtError('upload start: no session URL');
  try {
    const r = await axios.put(location, fs.createReadStream(file), {
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) },
      maxBodyLength: Infinity, maxContentLength: Infinity, timeout: 600000,
    });
    return { id: r.data.id, privacy: r.data.status && r.data.status.privacyStatus };
  } catch (e) { throw wrapErr(e, 'upload'); }
}

/** Rewrite a video's title / description / tags (videos.update, scope youtube.force-ssl). */
async function update(id, { title, description, tags, lang = 'en' }) {
  try {
    const r = await axios.put(`${API}/videos`, { id, snippet: { title, description, tags, categoryId: '28', defaultLanguage: lang } },
      { params: { part: 'snippet' }, headers: { ...(await auth()), 'Content-Type': 'application/json; charset=UTF-8' }, timeout: 20000 });
    return { ok: true, title: r.data && r.data.snippet && r.data.snippet.title };
  } catch (e) { throw wrapErr(e, 'videos.update'); }
}

/** Delete a video from the channel (videos.delete). */
async function remove(id) {
  try {
    await axios.delete(`${API}/videos`, { params: { id }, headers: await auth(), timeout: 20000 });
    return { ok: true };
  } catch (e) { throw wrapErr(e, 'videos.delete'); }
}

async function status(id) {
  try {
    const r = await axios.get(`${API}/videos`, { params: { part: 'status,processingDetails', id }, headers: await auth(), timeout: 20000 });
    const it = r.data.items && r.data.items[0];
    if (!it) return null;
    return {
      privacy: it.status.privacyStatus,
      upload: it.status.uploadStatus,                 // uploaded · processed · rejected · failed
      rejection: it.status.rejectionReason || it.status.failureReason || '',
      processing: (it.processingDetails && it.processingDetails.processingStatus) || '',
    };
  } catch (e) { throw wrapErr(e, 'videos.list'); }
}

async function setThumbnail(id, jpg) {
  try {
    await axios.post(`${UPLOAD}/thumbnails/set`, fs.readFileSync(jpg), {
      params: { videoId: id, uploadType: 'media' },
      headers: { ...(await auth()), 'Content-Type': 'image/jpeg' }, timeout: 60000, maxBodyLength: Infinity,
    });
    return true;
  } catch (e) { throw wrapErr(e, 'thumbnails.set'); }
}

async function comment(id, text) {
  try {
    const r = await axios.post(`${API}/commentThreads`, {
      snippet: { videoId: id, topLevelComment: { snippet: { textOriginal: text } } },
    }, { params: { part: 'snippet' }, headers: await auth(), timeout: 20000 });
    return r.data.id;
  } catch (e) { throw wrapErr(e, 'commentThreads.insert'); }
}

/** A read call to the Data API with the channel's login (search, videos…). */
async function get(path, params) {
  try {
    const r = await axios.get(`${API}/${path}`, { params, headers: await auth(), timeout: 25000 });
    return r.data;
  } catch (e) { throw wrapErr(e, `${path}`); }
}

/** Views / likes / comments of my videos (1 unit per 50 videos). */
async function stats(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const d = await get('videos', { part: 'statistics', id: ids.slice(i, i + 50).join(',') });
    for (const it of d.items || []) out[it.id] = { views: Number(it.statistics.viewCount || 0), likes: Number(it.statistics.likeCount || 0), comments: Number(it.statistics.commentCount || 0) };
  }
  return out;
}

module.exports = { SCOPES, configured, connected, authUrl, exchange, channel, upload, update, remove, status, setThumbnail, comment, forget, get, stats, YtError };
