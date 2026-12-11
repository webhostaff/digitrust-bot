'use strict';
/**
 * Art direction for the AI images.
 *
 * A professional image prompt is built from fixed parts, never left to chance:
 *   SUBJECT (what) · SETTING · COMPOSITION (9:16, safe zones for captions)
 *   · LIGHTING · CAMERA/RENDER · PALETTE · MOOD · QUALITY · NEGATIVES
 *
 * The text AI only fills the creative SUBJECT/SETTING/PROPS per scene; the
 * rest comes from the product's category and the chosen style preset, so every
 * short of the channel looks like the same brand.
 */

// ── categories: theme, props, palette ─────────────────────────────────────────
const CATEGORIES = [
  { id: 'ai', match: /chat ?gpt|openai|gpt|claude|gemini|copilot|perplexity|midjourney|\bai\b|grok|deepseek/i,
    theme: 'an advanced AI assistant', props: 'a glowing translucent glass orb of light, floating holographic chat bubbles without any text, soft neural-network light filaments',
    palette: 'electric violet, deep indigo and cyan accents' },
  { id: 'design', match: /canva|adobe|photoshop|figma|capcut|envato|freepik|creative/i,
    theme: 'a creative design studio', props: 'floating colourful 3D shapes, color swatch cards, a sleek drawing tablet and stylus, paint splashes frozen mid-air',
    palette: 'vibrant teal, coral and sunny yellow' },
  { id: 'video', match: /netflix|disney|prime video|hbo|max\b|shahid|osn|iptv|crunchyroll|youtube premium|streaming|tv/i,
    theme: 'a premium home-cinema night', props: 'a floating widescreen glowing with abstract light, popcorn, velvet seats, cinematic light beams',
    palette: 'deep crimson, black and warm gold' },
  { id: 'music', match: /spotify|apple music|deezer|tidal|soundcloud|music/i,
    theme: 'immersive music listening', props: 'premium over-ear headphones, glowing sound-wave ribbons, vinyl record reflections',
    palette: 'neon green, black and soft purple' },
  { id: 'vpn', match: /vpn|nord|express ?vpn|surfshark|proton|security|antivirus|kaspersky|norton/i,
    theme: 'online privacy and protection', props: 'a glowing glass shield, a secure padlock made of light, a digital globe network',
    palette: 'cyber blue, steel grey and mint' },
  { id: 'gaming', match: /xbox|playstation|psn|steam|game ?pass|nintendo|gaming|discord nitro|valorant|pubg|fortnite/i,
    theme: 'high-energy gaming', props: 'a sleek game controller, RGB light trails, a gaming headset, dynamic sparks',
    palette: 'neon magenta, electric blue and black' },
  { id: 'study', match: /coursera|udemy|duolingo|grammarly|quillbot|chegg|scribd|linkedin|office|microsoft 365|notion|study|learn/i,
    theme: 'smart productivity and learning', props: 'a minimalist desk with a laptop, a notebook, a coffee cup, floating checklist cards without text',
    palette: 'clean white, warm beige and royal blue' },
];
const GENERIC = { id: 'generic', theme: 'a premium digital subscription', props: 'an elegant gift box opening with light rays, a smartphone with a glowing blank screen, floating 3D icons without symbols',
  palette: 'deep purple, magenta and gold' };

function categoryOf(title) {
  return CATEGORIES.find((c) => c.match.test(String(title || ''))) || GENERIC;
}

// ── style presets (the channel's look) ────────────────────────────────────────
const STYLES = {
  premium3d: {
    label: '💎 Premium 3D',
    render: 'high-end 3D product render, octane-style global illumination, glossy and glassmorphism materials, subtle subsurface glow',
    light: 'dramatic studio lighting, strong rim light, soft key light, volumetric light rays, reflective dark floor',
    camera: 'centered hero composition, slight low angle, 50mm lens look, shallow depth of field with creamy bokeh',
  },
  cinematic: {
    label: '🎬 Cinematic photo',
    render: 'ultra-realistic commercial photography, shot on a full-frame camera, natural textures, film-grade colour grading',
    light: 'moody cinematic lighting, teal-and-orange grade, practical lights, light haze',
    camera: '35mm lens, f/1.8 shallow depth of field, rule-of-thirds composition, foreground bokeh',
  },
  neon: {
    label: '🌆 Neon tech',
    render: 'stylised cyberpunk illustration with crisp detail, synthwave aesthetic, clean vector-like edges mixed with 3D depth',
    light: 'intense neon glow, light bloom, reflections on wet glossy surfaces, dark background',
    camera: 'symmetrical centered composition, wide angle with strong perspective lines',
  },
  minimal: {
    label: '⚪ Minimal clean',
    render: 'minimalist premium advertising render, Apple-style product aesthetic, smooth matte materials, very clean',
    light: 'soft diffused studio light, gentle shadows, bright airy atmosphere',
    camera: 'centered composition with generous negative space, eye-level 85mm lens look',
  },
};
const STYLE_IDS = Object.keys(STYLES);

// Every image is a 9:16 short frame with captions in the top and bottom thirds.
const COMPOSITION = 'vertical 9:16 frame for a YouTube Short; the main subject sits in the middle third; ' +
  'the top 25% and bottom 25% stay calm and darker (empty negative space for captions)';
const QUALITY = 'award-winning advertising key visual, sharp focus on the subject, rich contrast, 8k detail, professional colour grading';
const NEGATIVE = 'Strictly no text, no letters, no numbers, no words, no captions, no logos, no brand names, no trademarks, ' +
  'no UI screenshots, no watermarks, no signatures, no real or famous people, no distorted hands, no clutter.';

// The four roles a short's images play, in order.
const ROLES = [
  { id: 'hero', brief: 'HERO shot: the product idea as a striking centrepiece object, maximum wow-effect, scroll-stopping',
    subject: (c) => `a striking sculptural centrepiece that symbolises ${c.theme}` },
  { id: 'use', brief: 'IN USE: hands of an anonymous person (face not visible) enjoying the product on a laptop or phone, aspirational lifestyle',
    subject: (c) => `anonymous hands holding a smartphone with a glowing blank screen, enjoying ${c.theme}` },
  { id: 'benefit', brief: 'BENEFIT: a visual metaphor of the main benefit (speed, savings, unlocking premium features), dynamic energy',
    subject: (c) => `a golden key turning in a glowing lock of light, unlocking ${c.theme} instantly` },
  { id: 'cta', brief: 'CALL TO ACTION background: celebratory reveal, bursting light, confetti of glowing particles, feeling of a great deal',
    subject: (c) => `a premium gift box bursting open with light, revealing ${c.theme}` },
];
/**
 * Build the final prompt for image i.
 * creative = { subject, setting, props, mood } written by the text AI (any may be empty).
 */
function imagePrompt({ title, style = 'premium3d', role = 0, creative = {} }) {
  const cat = categoryOf(title);
  const st = STYLES[style] || STYLES.premium3d;
  const r = ROLES[role % ROLES.length];
  const clean = (s) => String(s || '').replace(/["<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const subject = clean(creative.subject) || r.subject(cat);
  const parts = [
    `${r.brief}.`,
    `Subject: ${subject}.`,
    `Setting: ${clean(creative.setting) || `a sleek, premium environment that suggests ${cat.theme}`}.`,
    `Props: ${clean(creative.props) || cat.props}.`,
    `Mood: ${clean(creative.mood) || 'exciting, premium, trustworthy, modern'}.`,
    `Colour palette: ${cat.palette}.`,
    `Composition: ${COMPOSITION}.`,
    `Lighting: ${st.light}.`,
    `Camera/render: ${st.camera}; ${st.render}.`,
    `Quality: ${QUALITY}.`,
    NEGATIVE,
  ];
  return parts.join(' ');
}

/**
 * A full "poster" thumbnail like the best-performing Shorts covers: huge headline,
 * price badge, checklist, a fictional excited presenter pointing, the product's
 * real logo (from the attached reference image), a Telegram call to action.
 * Unlike the scene images, this one DOES contain text — every word is given exactly.
 */
function posterPrompt({ title, headline, price, benefits = [], cta, handle, hasRef = false }) {
  const cat = categoryOf(title);
  const clean = (s) => String(s || '').replace(/["<>]/g, '').replace(/\s+/g, ' ').trim();
  const items = benefits.map(clean).filter(Boolean).slice(0, 4);
  return [
    'Design a vertical 9:16 YouTube Shorts thumbnail poster, extremely eye-catching, high-energy, professional ad style,',
    'like the top-performing tech-deal thumbnails: bold 3D comic-style typography with thick outlines and drop shadows,',
    `saturated ${cat.palette} background with glow, light rays and sparkles, strong contrast, every element big and readable on a phone.`,
    '',
    'LAYOUT (top to bottom):',
    hasRef
      ? '1. TOP: the product logo exactly as in the attached reference image (keep its shapes, colours and lettering unchanged), large, with a glow.'
      : `1. TOP: a glossy 3D icon that symbolises ${cat.theme} (no brand logo).`,
    `2. HEADLINE in huge bold white letters with a yellow highlight bar: "${clean(headline)}"`,
    `3. PRICE BADGE, giant yellow 3D numbers on a red/black burst: "${clean(price)}"`,
    '4. A fictional, excited young presenter (illustrated, not a real or famous person) pointing with surprise at a smartphone that shows a checklist with green check marks:',
    ...items.map((b, i) => `   ✓ "${b}"${i === items.length - 1 ? '' : ''}`),
    `5. BOTTOM: a blue rounded button with a paper-plane Telegram-style icon and the text "${clean(cta)}", and under it "${clean(handle)}" in bold.`,
    '',
    'TEXT RULES: write every quoted text exactly, spelled correctly, in English; no other words anywhere; no watermarks.',
    'Keep the top 6% and bottom 4% free of important text (phone UI overlays).',
  ].join('\n');
}

module.exports = { categoryOf, STYLES, STYLE_IDS, ROLES, imagePrompt, NEGATIVE, posterPrompt };
