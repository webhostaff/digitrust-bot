'use strict';
/**
 * YouTube Shorts — the renderer (ffmpeg), designed like a paid ad.
 *
 * render({ dir, backgrounds, scenes, handle }) →
 *   { video: <dir>/short.mp4 (1080×1920, 30 fps, H.264, silent track), thumb: <dir>/thumb.jpg, seconds }
 *
 * scenes (in order), each 3.2 s:
 *   { type: 'hook',    top, highlight }        big headline + punchline on a yellow badge
 *   { type: 'product', name, price }           "TODAY'S DEAL" · name · price badge
 *   { type: 'benefit', text, n }               numbered benefit
 *   { type: 'cta',     top, bottom }           call to action + bouncing arrows
 *
 * Design: Anton (headlines) + Poppins (labels), bundled in assets/fonts (OFL).
 * Captions stay inside the Shorts safe zone (not under the bottom UI or the
 * right-hand buttons), fade + slide in, staggered. Backgrounds get a slow zoom,
 * a colour grade, a vignette and a smooth dark gradient top/bottom for contrast.
 * A thin progress bar and the @bot pill run over the whole video.
 * All text goes through files (textfile=), so nothing can break the filter.
 */
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const W = 1080, H = 1920, FPS = 30;
const SCENE_SEC = Number(process.env.YT_SCENE_SEC) || 2.4;   // 5 scenes ≈ 12 s: short shorts keep more viewers to the end
const YELLOW = '0xFFD60A', VIOLET = '0x7B2FF7', INK = '0x0B0B12';

const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts');
const firstFile = (...c) => c.filter(Boolean).find((f) => { try { return fs.statSync(f).isFile(); } catch (_) { return false; } }) || '';
const SYS_BOLD = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'];
const FONTS = {
  head: () => firstFile(process.env.YT_FONT_HEAD, path.join(FONT_DIR, 'Anton-Regular.ttf'), ...SYS_BOLD),
  label: () => firstFile(process.env.YT_FONT_LABEL, path.join(FONT_DIR, 'Poppins-ExtraBold.ttf'), ...SYS_BOLD),
  semi: () => firstFile(path.join(FONT_DIR, 'Poppins-SemiBold.ttf'), ...SYS_BOLD),
  symbol: () => firstFile(...SYS_BOLD),
};
// average glyph width / font size, for fitting lines into the safe width
const WIDTH_K = { head: 0.47, label: 0.66, semi: 0.62, symbol: 0.6 };
const SAFE_W = W * 0.80;

function run(bin, args, timeoutMs = 300000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const tail = String(stderr || '').trim().split('\n').slice(-4).join(' | ');
        return reject(new Error(`${bin} failed: ${tail || err.message}`.slice(0, 400)));
      }
      resolve({ stdout, stderr });
    });
  });
}

let ffOk = null;
async function available() {
  if (ffOk !== null) return ffOk;
  try { await run('ffmpeg', ['-hide_banner', '-version'], 15000); ffOk = !!FONTS.head(); } catch (_) { ffOk = false; }
  return ffOk;
}
const font = () => FONTS.head();

/** Wrap to lines of ≤ max characters, at most `lines` lines. */
function wrap(text, max = 14, lines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const out = []; let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  return out.slice(0, lines).join('\n');
}

const PALETTES = [['0x1a0b3d', '0x7B2FF7'], ['0x061a3d', '0x2575fc'], ['0x3d0b1a', '0xff416c'], ['0x05302a', '0x11998e']];

/** Smooth dark gradient (top 34% and bottom 36%), made once per render. */
async function shade(dir) {
  const out = path.join(dir, 'shade.png');
  if (fs.existsSync(out)) return out;
  const a = `255*min(1\,0.78*pow(max(0\,1-Y/(H*0.34))\,1.5)+0.88*pow(max(0\,(Y-H*0.64)/(H*0.36))\,1.5)+0.10)`;
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=black:s=${W}x${H}:d=1,format=rgba,geq=r=0:g=0:b=0:a='${a}'`,
    '-frames:v', '1', out]);
  return out;
}

/** Background i → a graded, shaded 1080×1920 PNG (the AI image, or a gradient). */
async function background(dir, i, buf, plain = false, photo = false) {
  const out = path.join(dir, `bg${i}.png`);
  if (photo && buf) {                              // V167.71: the shop's own product photo (no AI image) — blurred, darkened backdrop
    const raw = path.join(dir, `raw${i}.img`);
    fs.writeFileSync(raw, buf);
    const zoom = [1.0, 1.15, 1.3, 1.08][i % 4];    // a little variety from scene to scene
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf',
      `scale=${Math.round(W * zoom)}:${Math.round(H * zoom)}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,` +
      `boxblur=28:2,eq=brightness=-0.18:saturation=1.35:contrast=1.05,vignette=PI/3.5`, '-frames:v', '1', out]);
    return out;
  }
  if (plain && buf) {                              // a finished poster: only fit it to 1080×1920
    const raw = path.join(dir, `raw${i}.img`);
    fs.writeFileSync(raw, buf);
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`, '-frames:v', '1', out]);
    return out;
  }
  const base = path.join(dir, `base${i}.png`);
  const grade = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,eq=saturation=1.18:contrast=1.06,vignette=PI/4.5`;
  if (buf) {
    const raw = path.join(dir, `raw${i}.img`);
    fs.writeFileSync(raw, buf);
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', grade, '-frames:v', '1', base]);
  } else {
    const [a, b] = PALETTES[i % PALETTES.length];
    try {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i',
        `gradients=s=${W}x${H}:c0=${a}:c1=${b}:x0=0:y0=0:x1=${W}:y1=${H}:d=1`, '-vf', 'vignette=PI/4.5', '-frames:v', '1', base]);
    } catch (_) {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=${b}:s=${W}x${H}:d=1`, '-frames:v', '1', base]);
    }
  }
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', base, '-i', await shade(dir), '-filter_complex', 'overlay=0:0', '-frames:v', '1', out]);
  return out;
}

/** The shop's product image → a rounded white card PNG (size×size), or null. */
async function logoCard(dir, i, buf, size = 500) {
  if (!buf) return null;
  const raw = path.join(dir, `logo${i}.img`);
  const out = path.join(dir, `logo${i}.png`);
  fs.writeFileSync(raw, buf);
  const inner = size - 40, R = Math.round(size * 0.1);
  const corner = `if(gt(abs(X-W/2)\,W/2-${R})*gt(abs(Y-H/2)\,H/2-${R})\,if(lte(hypot(abs(X-W/2)-(W/2-${R})\,abs(Y-H/2)-(H/2-${R}))\,${R})\,255\,0)\,255)`;
  try {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf',
      `scale=${inner}:${inner}:force_original_aspect_ratio=decrease,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=white,format=rgba,` +
      `geq=r='r(X\,Y)':g='g(X\,Y)':b='b(X\,Y)':a='${corner}'`, '-frames:v', '1', out]);
    return out;
  } catch (_) { return null; }       // a broken image never stops the short
}

let fileNo = 0;
function textFile(dir, text) {
  const p = path.join(dir, `txt${++fileNo}.txt`);
  fs.writeFileSync(p, text, 'utf8');
  return p;
}

function fitSize(text, size, face) {
  const longest = Math.max(1, ...String(text).split('\n').map((l) => l.length));
  return Math.max(36, Math.min(size, Math.floor(SAFE_W / (longest * WIDTH_K[face]))));
}

// line advance / font size, per face (Anton caps sit high in their box)
const ADV = { head: 1.04, label: 1.32, semi: 1.32, symbol: 1.3 };
const TEXT_H = { head: 1.22, label: 1.45, semi: 1.45, symbol: 1.4 };   // single-line text_h / font size

function measure(text, { face = 'head', size = 110, box = null }) {
  const fsz = fitSize(text, size, face);
  const lines = String(text).split('\n').filter(Boolean);
  const pad = box ? Math.round(fsz * 0.24) : 0;
  const adv = Math.round(fsz * ADV[face]) + (box ? 2 * pad + Math.round(fsz * 0.06) : 0);
  const h = (lines.length - 1) * adv + Math.round(fsz * TEXT_H[face]) + 2 * pad;
  return { fsz, pad, adv, lines, h };
}

/** One animated caption (every line centred on its own) whose block starts at pixel `top`. */
function cap(dir, text, { face = 'head', size = 110, top = 800, color = 'white', box = null, delay = 0, slide = 42, still = false }) {
  const m = measure(text, { face, size, box });
  const a = still ? '1' : `if(lt(t\\,${delay})\\,0\\,min(1\\,(t-${delay})/0.32))`;
  const dy = still ? '0' : `${slide}*(1-min(1\\,max(0\\,(t-${delay})/0.32)))`;
  const style = box ? `:box=1:boxcolor=${box}:boxborderw=${m.pad}`
    : `:shadowcolor=black@0.75:shadowx=0:shadowy=${Math.round(m.fsz * 0.06)}:borderw=${Math.max(2, Math.round(m.fsz * 0.03))}:bordercolor=black@0.6`;
  return m.lines.map((line, i) => {
    const file = textFile(dir, line);
    return `drawtext=fontfile='${FONTS[face]()}':textfile='${file}':expansion=none:fontsize=${m.fsz}:fontcolor=${color}:alpha='${a}'${style}` +
      `:x=(w-text_w)/2:y=${top + m.pad + i * m.adv}+${dy}`;
  }).join(',');
}

/** Stack blocks vertically (never overlapping), centred on `centre` (fraction of H). */
function stack(dir, blocks, centre = 0.46, gap = 34, maxBottom = 0.74) {
  const ms = blocks.map((b) => measure(b.text, b));
  const total = ms.reduce((n, m) => n + m.h, 0) + gap * (blocks.length - 1);
  let top = Math.round(H * centre - total / 2);
  top = Math.max(Math.round(H * 0.16), Math.min(top, Math.round(H * maxBottom) - total));   // Shorts safe zone
  return blocks.map((b, i) => { const f = cap(dir, b.text, { ...b, top }); top += ms[i].h + (b.gapAfter != null ? b.gapAfter : gap); return f; }).join(',');
}

function sceneText(dir, sc) {
  if (sc.type === 'poster') return '';           // the poster already carries its own text
  const low = sc.logoFile ? 0.66 : null;   // with a logo card on top, captions move down
  const lim = sc.logoFile ? 0.79 : 0.74;
  if (sc.type === 'hook') {
    return stack(dir, [
      { text: wrap(sc.top, 16, 2), face: 'head', size: 150, delay: 0.05 },
      { text: wrap(sc.highlight, 16, 2), face: 'head', size: 140, color: INK, box: `${YELLOW}@1`, delay: 0.35 },
    ], low || 0.45, low ? 34 : 46, lim);
  }
  if (sc.type === 'product') {
    return stack(dir, [
      { text: "TODAY'S DEAL", face: 'label', size: 50, color: YELLOW, slide: 20, gapAfter: 18 },
      { text: wrap(sc.name, low ? 18 : 16, 2), face: 'head', size: low ? 110 : 135, delay: 0.15 },
      { text: sc.price, face: 'head', size: low ? 140 : 160, color: INK, box: `${YELLOW}@1`, delay: 0.45 },
    ], low || 0.46, low ? 30 : 46, lim);
  }
  if (sc.type === 'benefit') {
    return stack(dir, [
      { text: String(sc.n).padStart(2, '0'), face: 'head', size: 120, color: YELLOW, slide: 20, gapAfter: 10 },
      { text: wrap(sc.text, 14, 3), face: 'head', size: 130, delay: 0.2 },
    ], 0.44);
  }
  const parts = stack(dir, [
    { text: wrap(sc.top, 16, 2), face: 'head', size: 150, color: YELLOW, delay: 0.05 },
    { text: sc.bottom, face: 'label', size: 60, color: 'white', box: `${VIOLET}@0.95`, delay: 0.35 },
  ], 0.42, 50);
  if (!FONTS.symbol()) return parts;
  const arrows = textFile(dir, '↓  ↓  ↓');
  return parts + `,drawtext=fontfile='${FONTS.symbol()}':textfile='${arrows}':expansion=none:fontsize=96:fontcolor=white` +
    `:shadowcolor=black@0.7:shadowy=5:alpha='if(lt(t\\,0.6)\\,0\\,1)':x=(w-text_w)/2:y=h*0.62+18*sin(t*7)`;
}

async function render({ dir, backgrounds, scenes, handle, poster = null, audio = null, audioVolume = 0.9, voice = null }) {
  if (!(await available())) throw new Error('ffmpeg or the fonts are missing on the server (rebuild with the new Dockerfile)');
  if (!Array.isArray(scenes) || !scenes.length) throw new Error('no scenes');
  fs.mkdirSync(dir, { recursive: true });

  const bgs = [];
  for (let i = 0; i < scenes.length; i++) {
    const src = backgrounds.length ? backgrounds[i % backgrounds.length] : null;
    bgs.push(await background(dir, i, src, scenes[i].type === 'poster', !!scenes[i].photoBg));
  }

  const frames = Math.round(SCENE_SEC * FPS);
  for (let i = 0; i < scenes.length; i++) scenes[i].logoFile = await logoCard(dir, i, scenes[i].logo, 400);
  const inputs = []; const chains = [];
  scenes.forEach((_, i) => inputs.push('-i', bgs[i]));
  let next = scenes.length;
  const logoIdx = scenes.map((sc) => {
    if (!sc.logoFile) return -1;
    inputs.push('-loop', '1', '-t', String(SCENE_SEC), '-i', sc.logoFile);
    return next++;
  });
  scenes.forEach((sc, i) => {
    const z = i % 2 === 0 ? 'min(1.0+0.0011*on\\,1.10)' : 'max(1.10-0.0011*on\\,1.0)';
    const base = `[${i}:v]scale=${Math.round(W * 1.1)}:${Math.round(H * 1.1)},zoompan=z='${z}':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${W}x${H}:fps=${FPS}`;
    const tail = [sceneText(dir, sc), `fade=t=in:st=0:d=0.2,fade=t=out:st=${(SCENE_SEC - 0.2).toFixed(2)}:d=0.2,setsar=1,format=yuv420p[v${i}]`].filter(Boolean).join(',');
    if (logoIdx[i] >= 0) {
      chains.push(`[${logoIdx[i]}:v]format=rgba,fade=t=in:st=0.1:d=0.35:alpha=1[lg${i}]`);
      chains.push(`${base}[z${i}]`);
      chains.push(`[z${i}][lg${i}]overlay=x=(W-w)/2:y=${Math.round(H * 0.145)}:eof_action=pass:format=auto,${tail}`);
    } else chains.push(`${base},${tail}`);
  });
  const n = scenes.length;
  const total = SCENE_SEC * n;
  let post = scenes.map((_, i) => `[v${i}]`).join('') + `concat=n=${n}:v=1:a=0[cat]`;
  // progress bar (top) + @bot pill, over the whole video
  post += `;color=c=${YELLOW}:s=${W}x10:r=${FPS}[bar];[cat][bar]overlay=x='-w+w*t/${total.toFixed(2)}':y=58:shortest=1[pb]`;
  if (handle) {
    const hf = textFile(dir, handle);
    post += `;[pb]drawtext=fontfile='${FONTS.semi()}':textfile='${hf}':expansion=none:fontsize=42:fontcolor=white:box=1:boxcolor=${VIOLET}@0.9:boxborderw=18:x=(w-text_w)/2:y=128[v]`;
  } else post += ';[pb]null[v]';

  const video = path.join(dir, 'short.mp4');
  const T = total.toFixed(2);
  // sound: a voice-over (first), a nasheed (looped, faded; quiet under the voice), or silence
  const audioIn = []; const parts = []; let idx = next;
  const hasVoice = voice && fs.existsSync(voice);
  const hasSong = audio && fs.existsSync(audio);
  if (hasVoice) {
    audioIn.push('-i', voice);
    post += `;[${idx}:a]adelay=250|250,volume=1.6,apad,atrim=0:${T},asetpts=N/SR/TB,aformat=sample_rates=44100:channel_layouts=stereo[vo]`;
    parts.push('[vo]'); idx++;
  }
  if (hasSong) {
    audioIn.push('-stream_loop', '-1', '-i', audio);
    const vol = hasVoice ? 0.22 : Math.min(1.5, Math.max(0.05, Number(audioVolume) || 0.9));
    post += `;[${idx}:a]atrim=0:${T},asetpts=N/SR/TB,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0, total - 1.2).toFixed(2)}:d=1.2,volume=${vol},aformat=sample_rates=44100:channel_layouts=stereo[na]`;
    parts.push('[na]'); idx++;
  }
  let audioMap;
  if (parts.length === 2) { post += ';[vo][na]amix=inputs=2:duration=first:normalize=0[aout]'; audioMap = '[aout]'; }
  else if (parts.length === 1) { post += `;${parts[0]}anull[aout]`; audioMap = '[aout]'; }
  else { audioIn.push('-f', 'lavfi', '-t', T, '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100'); audioMap = `${idx}:a`; }
  await run('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...audioIn,
    '-filter_complex', `${chains.join(';')};${post}`,
    '-map', '[v]', '-map', audioMap, '-t', T,
    '-c:v', 'libx264', '-preset', process.env.YT_X264_PRESET || 'medium', '-crf', '20', '-r', String(FPS), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', (hasVoice || hasSong) ? '128k' : '64k', '-shortest', '-movflags', '+faststart', '-threads', '2', video], 900000);

  const thumb = path.join(dir, 'thumb.jpg');
  const posterIdx = scenes.findIndex((x) => x.type === 'poster');
  if (posterIdx >= 0) {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', bgs[posterIdx], '-frames:v', '1', '-q:v', '3', thumb]);
    if (fs.statSync(thumb).size > 1900000) {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', thumb, '-q:v', '8', thumb + '.jpg']);
      fs.renameSync(thumb + '.jpg', thumb);
    }
    for (const f of fs.readdirSync(dir)) if (!['short.mp4', 'thumb.jpg'].includes(f)) { try { fs.unlinkSync(path.join(dir, f)); } catch (_) {} }
    return { video, thumb, seconds: total };
  }
  // thumbnail: hero background, headline + yellow punchline + product label + @bot
  const hook = scenes.find((s) => s.type === 'hook') || { top: '', highlight: '' };
  const prod = scenes.find((s) => s.type === 'product');
  const st = { still: true };
  const blocks = [
    { text: wrap(hook.top, 13, 2), face: 'head', size: 180, ...st },
    { text: wrap(hook.highlight, 13, 2), face: 'head', size: 165, color: INK, box: `${YELLOW}@1`, ...st },
  ];
  if (prod) blocks.push({ text: wrap(prod.name, 22, 2), face: 'label', size: 64, ...st });
  const logoSrc = (prod && prod.logo) || hook.logo || null;
  const thumbLogo = logoSrc ? await logoCard(dir, 'th', logoSrc, 430) : null;
  let tf = stack(dir, blocks, thumbLogo ? 0.60 : 0.47, thumbLogo ? 40 : 52, thumbLogo ? 0.77 : 0.74);
  if (handle) tf += ',' + cap(dir, handle, { face: 'semi', size: 50, top: Math.round(H * 0.80), box: `${VIOLET}@0.9`, ...st });
  if (thumbLogo) {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', bgs[0], '-i', thumbLogo, '-filter_complex',
      `[0:v][1:v]overlay=x=(W-w)/2:y=${Math.round(H * 0.08)},${tf}`, '-frames:v', '1', '-q:v', '3', thumb]);
  } else {
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', bgs[0], '-vf', tf, '-frames:v', '1', '-q:v', '3', thumb]);
  }
  if (fs.statSync(thumb).size > 1900000) {          // YouTube thumbnail limit: 2 MB
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', thumb, '-q:v', '8', thumb + '.jpg']);
    fs.renameSync(thumb + '.jpg', thumb);
  }

  for (const f of fs.readdirSync(dir)) {
    if (!['short.mp4', 'thumb.jpg'].includes(f)) { try { fs.unlinkSync(path.join(dir, f)); } catch (_) {} }
  }
  return { video, thumb, seconds: total };
}

module.exports = { render, available, wrap, font, SCENE_SEC };
