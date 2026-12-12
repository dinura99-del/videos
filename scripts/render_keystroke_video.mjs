#!/usr/bin/env node
/**
 * Renders Mia's AI Acoustic Keystroke / Password Hacking vertical reel
 * (1080x1920, native 24 fps, 1184 frames = 49.333s).
 *
 * Fresh "Acoustic Terminal / Acid-Lime Editorial" visual system:
 *  - Obsidian Pine (#0A0E0C) + Soft Mint-Chalk (#EFF2EE) + Acid Lime (#B8F33B)
 *  - Zero photo backgrounds, zero SaaS cards, zero STEP 01 boxes, zero orange/cobalt/crimson.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1184; // Exact snappy 49.333s @ native 24fps
const FRAME_BYTES = W * H * 4;

const RAW_VIDEO = 'tmp_keystroke50/raw_video.mp4';
const MASTER_AUDIO = 'tmp_keystroke50/master_mix.wav';
const OUT_MP4 = 'public/assets/made_by_mia_keystroke_final.mp4';

// ── Fonts ────────────────────────────────────────────────────────────────────
function regFont(path, family) {
  if (fs.existsSync(path)) {
    GlobalFonts.registerFromPath(path, family);
    return true;
  }
  return false;
}

regFont('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'InterReg');
regFont('node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'InterMed');
regFont('node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemi');
regFont('node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold');
regFont('node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtra');
regFont('node_modules/@fontsource/inter/files/inter-latin-900-normal.woff2', 'InterBlack');

regFont('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf', 'JBMonoReg');
regFont('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf', 'JBMonoMed');
regFont('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-SemiBold.ttf', 'JBMonoSemi');
regFont('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf', 'JBMonoBold');
regFont('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf', 'JBMonoExtra');

regFont('/usr/share/fonts/truetype/noto/NotoSerifDisplay-Italic.ttf', 'SerifItalic');
regFont('/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', 'SerifBoldItalic');

// ── Palette (Fresh: Obsidian Pine + Mint-Chalk + Acid Lime) ─────────────────
const C = {
  dark: '#0A0E0C',
  darkAlt: '#111815',
  darkLine: '#233029',
  chalk: '#EFF2EE',
  chalkAlt: '#E2E7E0',
  chalkLine: '#C7D0C4',
  ink: '#0C120F',
  inkMuted: '#516158',
  lime: '#B8F33B',
  limeDeep: '#3E6B00', // accessible high-contrast dark moss-lime on light chalk
  mint: '#58D68D',
  white: '#F7F9F6',
  sage: '#7F9187',
};

// ── Easing & Math Helpers ───────────────────────────────────────────────────
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - clamp(t), 4);
const easeInOutCubic = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t) => {
  const x = clamp(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const prog = (t, t0, t1) => clamp((t - t0) / Math.max(0.0001, t1 - t0));

// ── Deterministic Micro-Dot Matrix Background (Light or Dark) ───────────────
function createDotTexture(bgColor, dotColor, spacing = 36) {
  const cv = createCanvas(W, H);
  const x = cv.getContext('2d');
  x.fillStyle = bgColor;
  x.fillRect(0, 0, W, H);
  x.fillStyle = dotColor;
  for (let py = 24; py < H; py += spacing) {
    for (let px = 24; px < W; px += spacing) {
      x.fillRect(px, py, 2, 2);
    }
  }
  return cv;
}

const DARK_BG_TEX = createDotTexture(C.dark, 'rgba(184, 243, 59, 0.055)', 44);
const CHALK_BG_TEX = createDotTexture(C.chalk, 'rgba(12, 18, 15, 0.065)', 44);

// ── Minimal Viewfinder Corner Ticks (Cutaways only) ─────────────────────────
function drawCornerTicks(ctx, color, alpha = 0.28) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 2;
  const m = 64;
  const top = 165;
  const bot = 1490;
  const len = 24;
  const corners = [
    [m, top, 1, 1],
    [W - m, top, -1, 1],
    [m, bot, 1, -1],
    [W - m, bot, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * len, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCutawayHeader(ctx, indexTag, titleTag, isLight) {
  ctx.save();
  ctx.font = '24px JBMonoMed';
  ctx.fillStyle = isLight ? C.inkMuted : C.sage;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(indexTag, 96, 206);

  ctx.textAlign = 'right';
  ctx.fillText(titleTag, W - 96, 206);

  ctx.strokeStyle = isLight ? C.chalkLine : C.darkLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 234);
  ctx.lineTo(W - 96, 234);
  ctx.stroke();
  ctx.restore();
}

// ── Tight-Tracked Text Helper (matches editorial stacked kinetic style) ─────
function measureTrackedText(ctx, text, trackingPx) {
  if (!text) return 0;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += trackingPx;
  }
  return w;
}

function drawTrackedText(ctx, text, centerX, y, trackingPx) {
  if (!text) return;
  const totalW = measureTrackedText(ctx, text, trackingPx);
  let x = centerX - totalW / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + trackingPx;
  }
}

// ── Exact Reference-Matched Stacked Overlapping Captions ────────────────────
// Every timestamp verified against 50ms voice energy islands on voice_clean.wav.
// Uses all 3 authentic layout styles from the user's sample video:
//   - topLeft + topRight over hero  ("If the" / Prospects / "have to")
//   - top + hero + bottomRight      ("your" / Content / "is failing")
//   - topLeft/topCenter + hero      ("to" / Understand  |  "we take it off" / Your plate)
const CAPTION_PHRASES = [
  // Clip 1 (0.00 - 11.167s)
  { start: 0.20, end: 1.26, topCenter: 'What if I', hero: 'Told you', atHero: 0.58 },
  { start: 1.28, end: 2.06, topLeft: 'AI can', hero: 'Steal', topRight: 'your', atHero: 1.56, atRight: 1.82 },
  { start: 2.06, end: 2.48, topCenter: 'your', hero: 'Password', atHero: 2.08 },
  { start: 2.48, end: 3.30, topLeft: 'just by', hero: 'Listening', topRight: 'to you', atHero: 2.72, atRight: 3.04 },
  { start: 3.30, end: 3.68, topCenter: 'to you', hero: 'Type?', atHero: 3.30 },
  { start: 3.98, end: 4.54, topCenter: '', hero: 'Researchers', atHero: 3.98 },
  { start: 4.54, end: 5.48, topCenter: 'trained an', hero: 'AI model', atHero: 4.92 },
  { start: 5.52, end: 6.35, topCenter: 'that predicted', hero: 'Keystrokes', atHero: 5.88 },
  // Cutaway 1 covers 6.35 - 9.95 ("with 95% accuracy using nothing more than a nearby")
  { start: 9.95, end: 10.90, topCenter: 'smartphone', hero: 'Microphone.', atHero: 10.18 },

  // Clip 2 (11.167 - 21.917s)
  { start: 11.22, end: 12.40, topLeft: 'Even', hero: 'Worse,', bottomRight: 'it still hit', atHero: 11.48, atBot: 11.98 },
  // Cutaway 2 covers 12.40 - 15.20 ("93% accuracy over a regular Zoom call.")
  { start: 15.40, end: 16.42, topLeft: 'Here is', hero: 'Why', topRight: 'it works:', atHero: 15.72, atRight: 15.96, underline: true },
  // Cutaway 3 covers 16.50 - 22.04 ("every single key sits in a slightly different spot... sound signature.")

  // Clip 3 (21.917 - 34.917s)
  { start: 22.08, end: 23.22, topLeft: 'Our', hero: 'Human ears', bottomRight: 'cannot', atHero: 22.24, atBot: 22.84 },
  { start: 23.22, end: 23.98, topLeft: 'tell the', hero: 'Difference', atHero: 23.44 },
  { start: 24.02, end: 24.92, topCenter: 'between those', hero: 'Clicks,', atHero: 24.42 },
  // Cutaway 4 covers 25.25 - 29.55 ("but AI turns the audio into visual sound waves and spots the exact pattern.")
  { start: 29.78, end: 31.52, topCenter: 'That means a', hero: 'Hacked mic', atHero: 30.68, slash: true },
  { start: 31.58, end: 32.68, topLeft: 'or', hero: 'Background', bottomRight: 'call', atHero: 31.82, atBot: 32.35 },
  { start: 32.88, end: 33.90, topLeft: 'could', hero: 'Expose', topRight: 'your', atHero: 33.28, atRight: 33.68 },
  { start: 33.92, end: 34.78, topCenter: 'private', hero: 'Logins.', atHero: 34.18 },

  // Clip 4 (34.917 - 49.333s)
  { start: 35.04, end: 35.98, topCenter: 'So how', hero: 'Do you', atHero: 35.42 },
  { start: 35.98, end: 37.02, topCenter: 'actually', hero: 'Stay safe?', atHero: 36.28 },
  { start: 37.68, end: 38.25, topCenter: '', hero: 'Experts', atHero: 37.68 },
  // Cutaway 5 covers 38.25 - 42.30 ("recommend using a password manager or fingerprint login,")
  { start: 42.48, end: 43.36, topCenter: 'so you', hero: 'Never', atHero: 42.82 },
  { start: 43.36, end: 44.04, topCenter: 'have to', hero: 'Type them', atHero: 43.65 },
  { start: 44.04, end: 44.82, topCenter: 'type them', hero: 'Out loud.', atHero: 44.18 },
  // Natural pause 44.82 - 46.12 -> floating MIC MUTED toggle
  { start: 46.12, end: 47.18, topLeft: 'Are you', hero: 'Muting', bottomRight: 'your mic', atHero: 46.42, atBot: 46.84 },
  { start: 47.18, end: 48.22, topLeft: 'on', hero: 'Calls', topRight: 'now?', atHero: 47.42, atRight: 47.78 },
  { start: 48.56, end: 49.33, topCenter: 'Tell me', hero: 'Below.', atHero: 48.86, chevron: true },
];

function drawARollCaption(ctx, t) {
  const phrase = CAPTION_PHRASES.find((p) => t >= p.start && t <= p.end);
  if (!phrase) return;

  const exitA = t > phrase.end - 0.06 ? 1 - prog(t, phrase.end - 0.06, phrase.end) : 1;

  // Speech-locked staggered pop timings!
  const heroStart = phrase.atHero ?? phrase.start;
  const topPop = easeOutCubic(prog(t, phrase.start, phrase.start + 0.09));
  const heroPop = easeOutBack(prog(t, heroStart - 0.04, heroStart + 0.11));
  const rightStart = phrase.atRight ?? (heroStart + 0.18);
  const rightPop = easeOutCubic(prog(t, rightStart - 0.03, rightStart + 0.09));
  const botStart = phrase.atBot ?? (heroStart + 0.22);
  const botPop = easeOutCubic(prog(t, botStart - 0.03, botStart + 0.09));

  // Match reference video weight & proportions: InterBold (700) — clean, open counters,
  // crisp -0.030em tracking (letters NEVER jam together!), natural generous width up to 880px.
  let heroSize = 152;
  ctx.save();
  ctx.font = `${heroSize}px InterBold`;
  let heroTrack = -heroSize * 0.030;
  let heroW = measureTrackedText(ctx, phrase.hero, heroTrack);
  const maxHeroW = 880;
  if (heroW > maxHeroW) {
    heroSize = Math.floor(heroSize * (maxHeroW / heroW));
    ctx.font = `${heroSize}px InterBold`;
    heroTrack = -heroSize * 0.030;
    heroW = measureTrackedText(ctx, phrase.hero, heroTrack);
  }

  // Exact center-chest placement matching user's sample video (cy = 1090)
  const heroCy = 1090;
  const smallSize = clamp(Math.round(heroSize * 0.39), 48, 60);
  const smallTrack = -smallSize * 0.022;

  // Small white words rest cleanly right on the top x-height edge (never buried inside letters!)
  const topY = heroCy - heroSize * 0.505;
  const botY = heroCy + heroSize * 0.495;

  ctx.globalAlpha = clamp(exitA);
  ctx.textBaseline = 'middle';

  // 1. GIANT Chartreuse-Lime Hero Word (#D5F94C — exact sample color & soft feathered shadow)
  if (t >= heroStart - 0.05) {
    ctx.save();
    ctx.translate(W / 2, heroCy + (1 - heroPop) * 14);
    const hs = 0.91 + 0.09 * heroPop;
    ctx.scale(hs, hs);
    ctx.font = `${heroSize}px InterBold`;

    // Soft dark depth shadow (NO harsh cartoon black outline stroke!)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#D5F94C';
    drawTrackedText(ctx, phrase.hero, 0, 0, heroTrack);

    // Subtle warm acid-lime bloom pass
    ctx.shadowColor = 'rgba(206, 248, 66, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#D5F94C';
    drawTrackedText(ctx, phrase.hero, 0, 0, heroTrack);
    ctx.restore();
  }

  // Optional clean diagonal accent slash (like "Content" in sample Frame 3, kept in dark/white-lime harmony)
  if (phrase.slash && t >= heroStart + 0.06) {
    const su = easeOutCubic(prog(t, heroStart + 0.06, heroStart + 0.26));
    const sx0 = W / 2 - heroW * 0.49;
    const sx1 = W / 2 + heroW * 0.49;
    const sy0 = heroCy - heroSize * 0.16;
    const sy1 = heroCy + heroSize * 0.14;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(lerp(sx0, sx1, su), lerp(sy0, sy1, su));
    ctx.stroke();
    ctx.restore();
  }

  // 2. Small Crisp Pure-White Supporting Words (InterSemi / InterBold, readable spacing)
  ctx.font = `${smallSize}px InterBold`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#FFFFFF';

  if (phrase.topLeft && phrase.topRight) {
    // Classic sample Frame 1 ("If the"  ...  "have to") aligned neatly over hero shoulders
    const lw = measureTrackedText(ctx, phrase.topLeft, smallTrack);
    const rw = measureTrackedText(ctx, phrase.topRight, smallTrack);
    const leftEdge = W / 2 - heroW / 2 + heroSize * 0.28;
    const rightEdge = W / 2 + heroW / 2 - heroSize * 0.14;
    let lx = Math.max(96 + lw / 2, leftEdge + lw / 2);
    let rx = Math.min(W - 96 - rw / 2, rightEdge - rw / 2);
    // Guarantee clean center gap (>= 72px) between topLeft and topRight!
    const minGap = 72;
    if (rx - rw / 2 - (lx + lw / 2) < minGap) {
      const mid = W / 2;
      lx = mid - minGap / 2 - lw / 2;
      rx = mid + minGap / 2 + rw / 2;
    }

    ctx.save();
    ctx.globalAlpha = clamp(exitA) * topPop;
    drawTrackedText(ctx, phrase.topLeft, lx, topY + (1 - topPop) * 8, smallTrack);
    ctx.restore();

    if (t >= rightStart - 0.04) {
      ctx.save();
      ctx.globalAlpha = clamp(exitA) * rightPop;
      drawTrackedText(ctx, phrase.topRight, rx, topY + (1 - rightPop) * 8, smallTrack);
      ctx.restore();
    }
  } else if (phrase.topLeft) {
    // Sample Frame 2 ("to" tucked cleanly above left side of "Understand")
    const lw = measureTrackedText(ctx, phrase.topLeft, smallTrack);
    const lx = Math.max(96 + lw / 2, W / 2 - heroW * 0.34 + lw * 0.25);
    ctx.save();
    ctx.globalAlpha = clamp(exitA) * topPop;
    drawTrackedText(ctx, phrase.topLeft, lx, topY + (1 - topPop) * 8, smallTrack);
    ctx.restore();
  } else if (phrase.topCenter) {
    // Sample Frame 10 ("we take it off" centered directly above "Your plate")
    ctx.save();
    ctx.globalAlpha = clamp(exitA) * topPop;
    drawTrackedText(ctx, phrase.topCenter, W / 2, topY + (1 - topPop) * 8, smallTrack);
    ctx.restore();
  }

  // Sample Frame 3 ("is failing" tucked cleanly under right side of hero!)
  if (phrase.bottomRight && t >= botStart - 0.04) {
    const bw = measureTrackedText(ctx, phrase.bottomRight, smallTrack);
    const bx = Math.min(W - 96 - bw / 2, W / 2 + heroW * 0.44 - bw / 2);
    ctx.save();
    ctx.globalAlpha = clamp(exitA) * botPop;
    drawTrackedText(ctx, phrase.bottomRight, bx, botY + (1 - botPop) * 8, smallTrack);
    ctx.restore();
  }

  // Subtle curved underline on "Here is Why it works:"
  if (phrase.underline && t >= heroStart) {
    const u = easeOutCubic(prog(t, heroStart + 0.04, heroStart + 0.26));
    const uw = Math.min(360, heroW * 0.96);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 - uw / 2, heroCy + heroSize * 0.45);
    ctx.quadraticCurveTo(W / 2, heroCy + heroSize * 0.39, lerp(W / 2 - uw / 2, W / 2 + uw / 2, u), heroCy + heroSize * 0.45);
    ctx.stroke();
  }

  // Minimal bouncing chevron on "Tell me Below."
  if (phrase.chevron && t >= heroStart) {
    const bob = Math.sin((t - heroStart) * 14) * 6;
    const cy = heroCy + heroSize * 0.56 + bob;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#D5F94C';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 20, cy - 10);
    ctx.lineTo(W / 2, cy + 10);
    ctx.lineTo(W / 2 + 20, cy - 10);
    ctx.stroke();
  }

  ctx.restore();
}

// ── A-Roll Floating Micro-Graphics (Minimal, Zero Heavy Cards) ──────────────
function drawHookPasswordOverlay(ctx, t) {
  if (t < 1.05 || t > 3.70) return;
  const enter = easeOutCubic(prog(t, 1.05, 1.28));
  const exit = 1 - easeOutCubic(prog(t, 3.40, 3.70));
  const alpha = enter * exit;

  const chars = ['P', '@', 's', 's', 'w', '0', 'r', 'd'];
  const times = [1.35, 1.56, 1.77, 1.98, 2.20, 2.41, 2.63, 2.84];
  let revealed = 0;
  for (const ct of times) if (t >= ct) revealed++;

  const cy = 290 + (1 - enter) * 18;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Tiny subtle mono eyebrow
  ctx.font = '22px JBMonoSemi';
  ctx.fillStyle = C.lime;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(revealed >= 8 ? 'DECODED FROM AUDIO' : 'LISTENING TO KEYSTROKES...', W / 2, cy - 58);

  // Floating characters + thin underline slots (NO SaaS rounded box!)
  const slotW = 68;
  const gap = 12;
  const totalW = chars.length * slotW + (chars.length - 1) * gap;
  const x0 = (W - totalW) / 2;

  for (let i = 0; i < chars.length; i++) {
    const sx = x0 + i * (slotW + gap);
    const isRev = i < revealed;
    const isJust = isRev && t - times[i] < 0.16;
    const pop = isJust ? 1 + 0.16 * (1 - (t - times[i]) / 0.16) : 1;

    // Hairline slot underline
    ctx.strokeStyle = isRev ? C.lime : 'rgba(247, 249, 246, 0.35)';
    ctx.lineWidth = isRev ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(sx, cy + 36);
    ctx.lineTo(sx + slotW, cy + 36);
    ctx.stroke();

    ctx.save();
    ctx.translate(sx + slotW / 2, cy - 2);
    ctx.scale(pop, pop);
    if (isRev) {
      ctx.font = '56px JBMonoBold';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(10, 14, 12, 0.85)';
      ctx.strokeText(chars[i], 0, 0);
      ctx.fillStyle = isJust ? C.lime : C.white;
      ctx.fillText(chars[i], 0, 0);
    } else {
      ctx.fillStyle = 'rgba(247, 249, 246, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawMicLiveIndicator(ctx, t) {
  if (t < 30.25 || t > 34.65) return;
  const a = easeOutCubic(prog(t, 30.25, 30.45)) * (1 - easeOutCubic(prog(t, 34.35, 34.65)));
  const blink = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 9.0));
  ctx.save();
  ctx.globalAlpha = a;
  const x = 86;
  const y = 215;
  ctx.fillStyle = 'rgba(10, 14, 12, 0.72)';
  ctx.strokeStyle = 'rgba(184, 243, 59, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, 210, 50, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = C.lime;
  ctx.globalAlpha = a * blink;
  ctx.beginPath();
  ctx.arc(x + 28, y + 25, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = a;
  ctx.font = '22px JBMonoBold';
  ctx.fillStyle = C.white;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIC ACTIVE', x + 48, y + 26);
  ctx.restore();
}

function drawClickRingHint(ctx, t) {
  // Subtle micro-ripple at 24.18s & 24.38s near bottom-right microphone when Mia says "clicks"
  const hits = [24.18, 24.38];
  for (const ht of hits) {
    if (t >= ht && t <= ht + 0.45) {
      const u = (t - ht) / 0.45;
      ctx.save();
      ctx.strokeStyle = C.lime;
      ctx.globalAlpha = (1 - u) * 0.75;
      ctx.lineWidth = 3 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.arc(710, 1020, 26 + u * 115, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawFloatingMicMuteToggle(ctx, t) {
  // Appears during natural pause 44.62 - 46.02s before closing CTA
  if (t < 44.62 || t > 46.02) return;
  const enter = easeOutBack(prog(t, 44.62, 44.84));
  const exit = 1 - easeOutCubic(prog(t, 45.78, 46.02));
  const toggleU = easeInOutCubic(prog(t, 45.14, 45.30));

  ctx.save();
  ctx.globalAlpha = clamp(exit);
  ctx.translate(W / 2, 310);
  ctx.scale(0.88 + 0.12 * enter, 0.88 + 0.12 * enter);

  // Clean horizontal pill track (tactile mute switch)
  ctx.fillStyle = 'rgba(10, 14, 12, 0.82)';
  ctx.strokeStyle = toggleU > 0.5 ? C.lime : 'rgba(247, 249, 246, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-168, -48, 336, 96, 48);
  ctx.fill();
  ctx.stroke();

  // Minimal vector microphone icon on left
  const mx = -98;
  ctx.strokeStyle = toggleU > 0.5 ? C.sage : C.white;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.roundRect(mx - 10, -22, 20, 32, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, 0, 18, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx, 18);
  ctx.lineTo(mx, 28);
  ctx.moveTo(mx - 10, 28);
  ctx.lineTo(mx + 10, 28);
  ctx.stroke();

  // Diagonal acid-lime mute slash draws cleanly across the mic
  if (toggleU > 0.02) {
    ctx.strokeStyle = C.lime;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(mx - 22, -22);
    ctx.lineTo(lerp(mx - 22, mx + 22, toggleU), lerp(-22, 24, toggleU));
    ctx.stroke();
  }

  // Status mono text
  ctx.font = '30px JBMonoBold';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = toggleU > 0.5 ? C.lime : C.white;
  ctx.fillText(toggleU > 0.5 ? 'MIC MUTED' : 'MIC LIVE', -42, 2);
  ctx.restore();
}

// ── CUTAWAY 1 (5.80 - 9.90s): 95% Accuracy — Smartphone Mic (Obsidian Pine) ─
function drawCutaway1_Phone95(ctx, t) {
  const lt = t - 6.35;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.25);
  drawCutawayHeader(ctx, '01 / ACCURACY', 'NEARBY SMARTPHONE MIC', false);

  // Radial Acoustic Arc Meter centered at (540, 650)
  const cx = W / 2;
  const cy = 655;
  const r = 278;
  const fillU = easeOutQuart(prog(lt, 0.10, 1.05));
  const pct = Math.round(95 * fillU);

  // Outer dashed acoustic calibration ticks
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (i / 60) * Math.PI * 2;
    const active = i / 60 <= 0.95 * fillU;
    const r0 = r + 24;
    const r1 = r + (i % 5 === 0 ? 44 : 33);
    ctx.strokeStyle = active ? C.lime : C.darkLine;
    ctx.globalAlpha = active ? 0.85 : 0.7;
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();

  // Base ring track
  ctx.strokeStyle = C.darkLine;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Acid-lime 95% progress arc
  const startAng = -Math.PI / 2;
  const endAng = startAng + Math.PI * 2 * 0.95 * fillU;
  ctx.strokeStyle = C.lime;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAng, endAng);
  ctx.stroke();

  // Huge tabular 95% number
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '210px InterBlack';
  ctx.fillStyle = C.white;
  ctx.fillText(`${pct}`, cx - 22, cy - 10);
  ctx.font = '84px InterBold';
  ctx.fillStyle = C.lime;
  const numW = ctx.measureText(`${pct}`).width;
  ctx.font = '210px InterBlack';
  const bigW = ctx.measureText(`${pct}`).width;
  ctx.font = '82px InterBold';
  ctx.fillText('%', cx - 22 + bigW / 2 + 44, cy - 54);
  void numW;

  ctx.font = '25px JBMonoMed';
  ctx.fillStyle = C.sage;
  ctx.fillText('KEYSTROKE PREDICTION', cx, cy + 112);

  // Lower half: minimal vector Smartphone silhouette with concentric acoustic wave ripples
  const py = 1190;
  const phoneEnter = easeOutBack(prog(lt, 0.55, 1.05));
  ctx.save();
  ctx.translate(cx, py + (1 - phoneEnter) * 40);
  ctx.globalAlpha = clamp(prog(lt, 0.50, 0.80));

  // Expanding thin acoustic rings radiating upward toward the meter
  for (let i = 0; i < 4; i++) {
    const phase = ((lt * 0.85 + i * 0.25) % 1);
    const rr = 65 + phase * 185;
    ctx.strokeStyle = C.lime;
    ctx.globalAlpha = (1 - phase) * 0.42;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -10, rr, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  // Minimal phone outline (flat geometric)
  ctx.fillStyle = C.darkAlt;
  ctx.strokeStyle = C.white;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-64, -112, 128, 224, 22);
  ctx.fill();
  ctx.stroke();

  // Top speaker pill
  ctx.fillStyle = C.sage;
  ctx.beginPath();
  ctx.roundRect(-20, -94, 40, 6, 3);
  ctx.fill();

  // Live micro-waveform inside phone screen
  ctx.strokeStyle = C.lime;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = -38; i <= 38; i += 2) {
    const env = Math.cos((i / 38) * Math.PI * 0.5);
    const wy = Math.sin(i * 0.34 - lt * 14) * 26 * env * (0.55 + 0.45 * Math.sin(lt * 5.2 + i * 0.1));
    if (i === -38) ctx.moveTo(i, wy);
    else ctx.lineTo(i, wy);
  }
  ctx.stroke();

  // Bottom mic dot glowing crisp
  ctx.fillStyle = C.lime;
  ctx.beginPath();
  ctx.arc(0, 86, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '24px JBMonoSemi';
  ctx.fillStyle = C.white;
  ctx.textAlign = 'center';
  ctx.fillText('17 CM AWAY · BUILT-IN MIC', 0, 158);
  ctx.restore();
}

// ── CUTAWAY 2 (12.10 - 15.10s): 93% Over a Zoom Call (Soft Mint-Chalk Flip) ─
function drawCutaway2_Zoom93(ctx, t) {
  const lt = t - 12.40;
  ctx.drawImage(CHALK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.ink, 0.22);
  drawCutawayHeader(ctx, '02 / REMOTE RISK', 'VIDEO CALL AUDIO', true);

  const cx = W / 2;
  const enter = easeOutCubic(prog(lt, 0.0, 0.35));
  const countU = easeOutQuart(prog(lt, 0.06, 0.72));
  const pct = Math.round(93 * countU);

  // Editorial label
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '32px SerifItalic';
  ctx.fillStyle = C.inkMuted;
  ctx.fillText('even over a regular', cx, 365);

  ctx.font = '68px InterBlack';
  ctx.fillStyle = C.ink;
  ctx.fillText('ZOOM CALL', cx, 438);

  // Bold acid-lime highlight strip BEHIND the huge 93% (editorial Swiss contrast)
  const barW = 470 * easeOutCubic(prog(lt, 0.12, 0.48));
  ctx.fillStyle = C.lime;
  ctx.fillRect(cx - barW / 2, 665, barW, 44);

  ctx.font = '252px InterBlack';
  ctx.fillStyle = C.ink;
  ctx.fillText(`${pct}%`, cx, 628);

  ctx.font = '26px JBMonoBold';
  ctx.fillStyle = C.ink;
  ctx.fillText('ACCURACY ON COMPRESSED CALL AUDIO', cx, 785);

  // Live animated single-stroke call waveform spanning full inner width
  const wy0 = 965;
  ctx.strokeStyle = C.chalkLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, wy0);
  ctx.lineTo(W - 96, wy0);
  ctx.stroke();

  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let x = 96; x <= W - 96; x += 6) {
    const nx = (x - 96) / (W - 192);
    const env = Math.sin(nx * Math.PI) ** 1.25;
    // Keystroke spike packets travelling right
    const spike1 = Math.exp(-Math.pow((nx - ((lt * 0.45) % 1)) * 11, 2));
    const spike2 = Math.exp(-Math.pow((nx - ((lt * 0.45 + 0.52) % 1)) * 13, 2));
    const amp = 18 + (spike1 + spike2) * 86;
    const y = wy0 + Math.sin(nx * 54 - lt * 18) * amp * env;
    if (x === 96) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Minimal hairline comparison scale (95% Phone vs 93% Zoom — NO heavy card bars!)
  const sy = 1190;
  const barLeft = 140;
  const barRight = W - 140;
  const span = barRight - barLeft;

  const drawHairlineBar = (y, label, val, fillCol, delay) => {
    const u = easeOutQuart(prog(lt, delay, delay + 0.55));
    ctx.font = '24px JBMonoBold';
    ctx.fillStyle = C.inkMuted;
    ctx.textAlign = 'left';
    ctx.fillText(label, barLeft, y - 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ink;
    ctx.fillText(`${Math.round(val * u)}%`, barRight, y - 28);

    ctx.fillStyle = C.chalkAlt;
    ctx.fillRect(barLeft, y, span, 14);
    ctx.fillStyle = fillCol;
    ctx.fillRect(barLeft, y, span * (val / 100) * u, 14);
  };

  drawHairlineBar(sy, 'PHONE MIC (NEARBY)', 95, C.inkMuted, 0.45);
  drawHairlineBar(sy + 110, 'ZOOM CALL (REMOTE)', 93, C.ink, 0.65);

  // Small acid-lime delta tag on right
  const deltaA = easeOutCubic(prog(lt, 1.25, 1.55));
  ctx.globalAlpha = enter * deltaA;
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.roundRect(cx - 125, sy + 178, 250, 48, 4);
  ctx.fill();
  ctx.font = '22px JBMonoBold';
  ctx.fillStyle = C.lime;
  ctx.textAlign = 'center';
  ctx.fillText('ONLY -2% DROP', cx, sy + 203);

  ctx.restore();
}

// ── CUTAWAY 3 (16.50 - 21.40s): Top-Down Vector Keyboard Signatures ─────────
const KB_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

const KEY_HITS = [
  { t: 16.78, key: 'A', freq: '1.95 kHz', dist: '4.2 cm' },
  { t: 17.36, key: 'S', freq: '2.32 kHz', dist: '6.1 cm' },
  { t: 17.94, key: 'K', freq: '2.76 kHz', dist: '14.8 cm' },
  { t: 18.52, key: 'P', freq: '3.18 kHz', dist: '19.4 cm' },
  { t: 19.18, key: 'E', freq: '2.14 kHz', dist: '7.5 cm' },
  { t: 19.78, key: '7', freq: '2.58 kHz', dist: '13.2 cm' },
  { t: 20.38, key: 'Y', freq: '2.98 kHz', dist: '11.9 cm' },
];

function drawCutaway3_Keyboard(ctx, t) {
  const lt = t - 16.50;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.25);
  drawCutawayHeader(ctx, '03 / MECHANISM', 'UNIQUE SOUND SIGNATURES', false);

  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Crisp editorial headline
  const hEnter = easeOutCubic(prog(lt, 0.0, 0.35));
  ctx.save();
  ctx.globalAlpha = hEnter;
  ctx.font = '58px InterExtra';
  ctx.fillStyle = C.white;
  ctx.fillText('Every key has a', cx, 365);
  ctx.font = '72px SerifBoldItalic';
  ctx.fillStyle = C.lime;
  ctx.fillText('unique position', cx, 444);
  ctx.restore();

  // Compute key coordinates cleanly inside x = [82..998]
  const keyW = 80;
  const keyH = 82;
  const gap = 10;
  const kbTop = 625;
  const keyCenters = {};

  // Active hit for telemetry readout
  let latestHit = KEY_HITS[0];
  for (const h of KEY_HITS) {
    if (t >= h.t) latestHit = h;
  }

  // Minimal outer keyboard chassis hairline
  ctx.strokeStyle = C.darkLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(62, kbTop - 28, W - 124, 4 * (keyH + gap) + 120, 18);
  ctx.stroke();

  // First pass: draw all keys
  for (let r = 0; r < KB_ROWS.length; r++) {
    const row = KB_ROWS[r];
    const rowW = row.length * keyW + (row.length - 1) * gap;
    const x0 = (W - rowW) / 2;
    const y = kbTop + r * (keyH + gap);

    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const x = x0 + c * (keyW + gap);
      keyCenters[ch] = { x: x + keyW / 2, y: y + keyH / 2 };

      // Check if this key was recently pressed
      let pressIntensity = 0;
      for (const h of KEY_HITS) {
        if (h.key === ch && t >= h.t && t <= h.t + 0.56) {
          pressIntensity = Math.max(pressIntensity, 1 - (t - h.t) / 0.56);
        }
      }

      const scale = 1 - pressIntensity * 0.08;
      ctx.save();
      ctx.translate(x + keyW / 2, y + keyH / 2);
      ctx.scale(scale, scale);

      ctx.fillStyle = pressIntensity > 0.15 ? C.lime : C.darkAlt;
      ctx.strokeStyle = pressIntensity > 0.05 ? C.lime : C.darkLine;
      ctx.lineWidth = pressIntensity > 0.15 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-keyW / 2, -keyH / 2, keyW, keyH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '28px JBMonoBold';
      ctx.fillStyle = pressIntensity > 0.15 ? C.ink : C.sage;
      ctx.fillText(ch, 0, 2);
      ctx.restore();
    }
  }

  // Spacebar outline
  const sbY = kbTop + 4 * (keyH + gap);
  ctx.fillStyle = C.darkAlt;
  ctx.strokeStyle = C.darkLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 210, sbY, 420, 62, 10);
  ctx.fill();
  ctx.stroke();

  // Second pass: expanding acoustic ripple rings + spatial mic line from pressed keys!
  const micPt = { x: 132, y: kbTop - 68 };
  // Tiny mic pickup anchor dot
  ctx.fillStyle = C.white;
  ctx.beginPath();
  ctx.arc(micPt.x, micPt.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '20px JBMonoMed';
  ctx.fillStyle = C.sage;
  ctx.textAlign = 'left';
  ctx.fillText('MIC PICKUP', micPt.x + 18, micPt.y + 1);

  for (const h of KEY_HITS) {
    if (t >= h.t && t <= h.t + 0.95) {
      const pt = keyCenters[h.key];
      if (!pt) continue;
      const u = (t - h.t) / 0.95;

      // Dashed distance vector to mic
      if (u < 0.62) {
        ctx.save();
        ctx.strokeStyle = C.lime;
        ctx.globalAlpha = (1 - u / 0.62) * 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(micPt.x, micPt.y);
        ctx.stroke();
        ctx.restore();
      }

      // Two crisp concentric ripple rings
      for (let ri = 0; ri < 2; ri++) {
        const ru = clamp((u - ri * 0.16) / 0.84);
        if (ru <= 0 || ru >= 1) continue;
        ctx.save();
        ctx.strokeStyle = C.lime;
        ctx.globalAlpha = (1 - ru) * 0.72;
        ctx.lineWidth = 2.5 * (1 - ru * 0.5);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 38 + ru * 145, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Bottom live telemetry strip (pure hairline rule + mono readouts — zero boxed cards!)
  const ty = 1235;
  ctx.strokeStyle = C.darkLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, ty - 52);
  ctx.lineTo(W - 96, ty - 52);
  ctx.stroke();

  const cols = [
    ['KEY', latestHit.key, C.lime],
    ['PEAK FREQ', latestHit.freq, C.white],
    ['DISTANCE', latestHit.dist, C.white],
  ];
  for (let i = 0; i < cols.length; i++) {
    const colX = 220 + i * 320;
    ctx.textAlign = 'center';
    ctx.font = '21px JBMonoMed';
    ctx.fillStyle = C.sage;
    ctx.fillText(cols[i][0], colX, ty - 14);
    ctx.font = '44px JBMonoExtra';
    ctx.fillStyle = cols[i][2];
    ctx.fillText(cols[i][1], colX, ty + 40);
  }

  // Tiny micro-waveform signature for the currently pressed key
  const sigSeed = latestHit.key.charCodeAt(0);
  const age = Math.max(0, t - latestHit.t);
  const decay = Math.exp(-age * 2.2);
  ctx.strokeStyle = C.lime;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 180; x <= W - 180; x += 6) {
    const nx = (x - 180) / (W - 360);
    const env = Math.sin(nx * Math.PI) ** 1.8;
    const wy = 1365 + Math.sin(nx * (18 + (sigSeed % 17)) + sigSeed) * (12 + 34 * decay) * env;
    if (x === 180) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
}

// ── CUTAWAY 4 (25.30 - 29.50s): Spectrogram Wave -> Pattern Decode (Chalk) ──
const DECODE_CHARS = [
  { t: 26.05, ch: 'M', nx: 0.14 },
  { t: 26.52, ch: 'i', nx: 0.28 },
  { t: 26.98, ch: 'a', nx: 0.43 },
  { t: 27.45, ch: '_', nx: 0.57 },
  { t: 27.92, ch: '2', nx: 0.72 },
  { t: 28.38, ch: '6', nx: 0.86 },
];

function drawCutaway4_Spectrogram(ctx, t) {
  const lt = t - 25.25;
  ctx.drawImage(CHALK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.ink, 0.22);
  drawCutawayHeader(ctx, '04 / PATTERN AI', 'AUDIO → VISUAL WAVEFORM', true);

  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '56px InterExtra';
  ctx.fillStyle = C.ink;
  ctx.fillText('AI reads sound', cx, 355);
  ctx.font = '72px SerifBoldItalic';
  ctx.fillStyle = C.limeDeep;
  ctx.fillText('as visual waves', cx, 434);

  // Spectrogram bar field (x = 96..984, cy = 790)
  const left = 96;
  const right = W - 96;
  const span = right - left;
  const cy = 795;
  const nBars = 74;
  const barW = 6;
  const step = span / nBars;

  // Scanner X sweeping left -> right smoothly across 25.60..28.80s
  const scanU = clamp(prog(t, 25.58, 28.82));
  const scanX = left + span * scanU;

  // Center baseline
  ctx.strokeStyle = C.chalkLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, cy);
  ctx.lineTo(right, cy);
  ctx.stroke();

  for (let i = 0; i < nBars; i++) {
    const nx = (i + 0.5) / nBars;
    const bx = left + i * step;

    // Synthesize distinct acoustic spike clusters centered at each decoded character!
    let spike = 0;
    for (let k = 0; k < DECODE_CHARS.length; k++) {
      const d = DECODE_CHARS[k];
      const dist = Math.abs(nx - d.nx);
      const heightMod = 0.78 + 0.36 * Math.sin(k * 2.1 + 0.7);
      spike += Math.exp(-Math.pow(dist * 24, 2)) * heightMod;
    }
    const noiseFloor = 0.10 + 0.08 * Math.abs(Math.sin(i * 1.93 + lt * 2.4));
    const liveJitter = 0.90 + 0.10 * Math.sin(lt * 10 + i * 0.7);
    const barH = (26 + Math.min(1.25, spike + noiseFloor) * 195) * liveJitter * easeOutCubic(prog(lt, i * 0.005, i * 0.005 + 0.30));

    const scanned = bx <= scanX;
    const nearScan = Math.abs(bx - scanX) < 28;
    const isPeak = spike > 0.35;

    if (nearScan) {
      ctx.fillStyle = C.lime;
    } else if (scanned && isPeak) {
      ctx.fillStyle = C.ink;
    } else if (scanned) {
      ctx.fillStyle = '#798A80';
    } else {
      ctx.fillStyle = '#BCC6B9';
    }

    ctx.beginPath();
    ctx.roundRect(bx - barW / 2, cy - barH, barW, barH * 2, 3);
    ctx.fill();
  }

  // Sweeping vertical laser scanner line
  if (scanU > 0.01 && scanU < 0.995) {
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(scanX, cy - 255);
    ctx.lineTo(scanX, cy + 255);
    ctx.stroke();

    ctx.fillStyle = C.lime;
    ctx.beginPath();
    ctx.roundRect(scanX - 38, cy - 284, 76, 30, 4);
    ctx.fill();
    ctx.font = '18px JBMonoBold';
    ctx.fillStyle = C.ink;
    ctx.fillText('SCAN', scanX, cy - 268);
  }

  // Matched keycap slots directly aligned under each spike cluster (y = 1170)
  ctx.font = '23px JBMonoBold';
  ctx.fillStyle = C.inkMuted;
  ctx.fillText('MATCHED PATTERN OUTPUT', cx, 1085);

  for (const d of DECODE_CHARS) {
    const px = left + d.nx * span;
    const py = 1185;
    const unlocked = t >= d.t;
    const pop = unlocked ? easeOutBack(prog(t, d.t, d.t + 0.18)) : 0;

    // Vertical connector tick from waveform spike to decoded keycap
    if (unlocked) {
      ctx.save();
      ctx.strokeStyle = C.ink;
      ctx.globalAlpha = 0.25 * pop;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(px, cy + 215);
      ctx.lineTo(px, py - 58);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    const s = unlocked ? 0.85 + 0.15 * pop : 1;
    ctx.scale(s, s);
    ctx.fillStyle = unlocked ? C.ink : C.chalkAlt;
    ctx.strokeStyle = unlocked ? C.ink : C.chalkLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-48, -48, 96, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = '46px JBMonoExtra';
    ctx.fillStyle = unlocked ? C.lime : C.inkMuted;
    ctx.fillText(unlocked ? d.ch : '·', 0, 2);
    ctx.restore();
  }

  // Bottom confidence readout
  const conf = Math.min(95, Math.round(scanU * 95));
  ctx.font = '24px JBMonoSemi';
  ctx.fillStyle = C.ink;
  ctx.fillText(`PATTERN MATCH CONFIDENCE · ${conf}%`, cx, 1315);
}

// ── CUTAWAY 5 (38.00 - 42.30s): Password Manager + Fingerprint Login ────────
function drawCutaway5_StaySafe(ctx, t) {
  const lt = t - 38.25;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.25);
  drawCutawayHeader(ctx, '05 / PROTECTION', 'ZERO-TYPING DEFENSE', false);

  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Two clean beats: Beat A (0..2.1s) Password Manager | Beat B (2.1..4.3s) Fingerprint Login
  const isBeatB = lt >= 2.10;
  const bt = isBeatB ? lt - 2.10 : lt;

  // Step indicator dots (minimal, 2 small ticks)
  ctx.fillStyle = !isBeatB ? C.lime : C.darkLine;
  ctx.fillRect(cx - 44, 290, 38, 5);
  ctx.fillStyle = isBeatB ? C.lime : C.darkLine;
  ctx.fillRect(cx + 6, 290, 38, 5);

  if (!isBeatB) {
    const enter = easeOutBack(prog(bt, 0.0, 0.36));
    const lockU = easeOutCubic(prog(bt, 0.65, 1.15));

    // Minimal Geometric Vault Lock Icon (centered y = 620)
    ctx.save();
    ctx.translate(cx, 610);
    ctx.scale(0.86 + 0.14 * enter, 0.86 + 0.14 * enter);

    // Subtle concentric defense halo
    ctx.strokeStyle = C.darkLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();

    // Shackle drops down to lock cleanly
    const shackleLift = (1 - lockU) * 28;
    ctx.strokeStyle = lockU > 0.8 ? C.lime : C.white;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -46 - shackleLift, 54, Math.PI, 0, false);
    ctx.lineTo(54, -8 - shackleLift * 0.4);
    ctx.moveTo(-54, -46 - shackleLift);
    ctx.lineTo(-54, -8);
    ctx.stroke();

    // Lock body outline
    ctx.fillStyle = C.darkAlt;
    ctx.strokeStyle = lockU > 0.8 ? C.lime : C.white;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-88, -10, 176, 134, 22);
    ctx.fill();
    ctx.stroke();

    // Keyhole dot
    ctx.fillStyle = C.lime;
    ctx.beginPath();
    ctx.arc(0, 48, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-5, 56, 10, 26);
    ctx.restore();

    ctx.font = '68px InterBlack';
    ctx.fillStyle = C.white;
    ctx.fillText('Password', cx, 930);
    ctx.font = '74px SerifBoldItalic';
    ctx.fillStyle = C.lime;
    ctx.fillText('Manager', cx, 1012);

    // Clean auto-fill password line (snaps filled instantly — zero keystrokes!)
    const fillDots = Math.round(12 * easeOutCubic(prog(bt, 0.45, 0.88)));
    const dotSpan = 520;
    const dx0 = cx - dotSpan / 2;
    ctx.strokeStyle = lockU > 0.7 ? C.lime : C.darkLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(dx0 - 38, 1110, dotSpan + 76, 86, 10);
    ctx.stroke();

    for (let i = 0; i < fillDots; i++) {
      const px = dx0 + (i + 0.5) * (dotSpan / 12);
      ctx.fillStyle = C.lime;
      ctx.beginPath();
      ctx.arc(px, 1153, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '24px JBMonoMed';
    ctx.fillStyle = C.sage;
    ctx.fillText('AUTO-FILLED · 0 KEYSTROKES', cx, 1255);
  } else {
    // Beat B: Concentric Geometric Fingerprint Arcs + Horizontal Biometric Sweep
    const drawU = easeOutCubic(prog(bt, 0.0, 0.95));
    const verified = bt >= 1.12;
    const verPop = verified ? easeOutBack(prog(bt, 1.12, 1.42)) : 0;
    const sweepY = lerp(-155, 155, clamp(prog(bt, 0.15, 1.12)));

    ctx.save();
    ctx.translate(cx, 620);

    // Subtle outer frame ring
    ctx.strokeStyle = verified ? C.lime : C.darkLine;
    ctx.lineWidth = verified ? 4 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 212, 0, Math.PI * 2);
    ctx.stroke();

    // 7 crisp geometric fingerprint-style broken concentric arcs
    const arcSpecs = [
      { r: 34, a0: -2.4, a1: 0.9 },
      { r: 58, a0: -2.9, a1: 1.5 },
      { r: 82, a0: -2.1, a1: 2.3 },
      { r: 106, a0: -3.0, a1: 1.9 },
      { r: 130, a0: -2.5, a1: 1.2 },
      { r: 154, a0: -2.8, a1: 2.1 },
      { r: 176, a0: -1.9, a1: 0.7 },
    ];
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    for (let i = 0; i < arcSpecs.length; i++) {
      const s = arcSpecs[i];
      const u = clamp((drawU - i * 0.07) / 0.55);
      if (u <= 0) continue;
      ctx.strokeStyle = verified ? C.lime : (i % 2 === 0 ? C.white : C.sage);
      ctx.beginPath();
      ctx.arc(0, 0, s.r, s.a0, lerp(s.a0, s.a1, u));
      ctx.stroke();
      // Complementary lower ridge arc
      ctx.beginPath();
      ctx.arc(0, 0, s.r, s.a1 + 0.55, lerp(s.a1 + 0.55, s.a0 + Math.PI * 2 - 0.45, u));
      ctx.stroke();
    }

    // Sweeping acid-lime biometric scan line
    if (!verified) {
      ctx.strokeStyle = C.lime;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-185, sweepY);
      ctx.lineTo(185, sweepY);
      ctx.stroke();
    }
    ctx.restore();

    ctx.font = '68px InterBlack';
    ctx.fillStyle = C.white;
    ctx.fillText('Fingerprint', cx, 935);
    ctx.font = '74px SerifBoldItalic';
    ctx.fillStyle = C.lime;
    ctx.fillText('Login', cx, 1018);

    // Status line
    ctx.save();
    ctx.translate(cx, 1155);
    if (verified) ctx.scale(0.92 + 0.08 * verPop, 0.92 + 0.08 * verPop);
    ctx.strokeStyle = verified ? C.lime : C.darkLine;
    ctx.fillStyle = verified ? C.lime : 'transparent';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-185, -36, 370, 72, 6);
    if (verified) ctx.fill();
    else ctx.stroke();

    ctx.font = '26px JBMonoBold';
    ctx.fillStyle = verified ? C.ink : C.sage;
    ctx.fillText(verified ? 'VERIFIED · SILENT' : 'SCANNING BIOMETRIC...', 0, 2);
    ctx.restore();
  }
}

// ── 5 NEW MOTION-GRAPHICS BEATS (Intro + 3 Bridges + Outro -> EXACT 60.00s) ─
function drawBeat_Intro(ctx, t) {
  // 0.000 - 1.500s: Clean Acid-Lime Acoustic Terminal Hook Card
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.30);

  const cx = W / 2;
  const enter = easeOutCubic(prog(t, 0.0, 0.28));
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top subtle live tag
  ctx.fillStyle = C.lime;
  ctx.beginPath();
  ctx.arc(cx - 128, 560, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '24px JBMonoBold';
  ctx.fillStyle = C.sage;
  ctx.fillText('ACOUSTIC SECURITY', cx + 14, 561);

  // Kinetic headline
  ctx.font = '94px InterBlack';
  ctx.fillStyle = C.white;
  ctx.fillText('AI CAN HEAR', cx, 675);

  ctx.font = '106px SerifBoldItalic';
  ctx.fillStyle = C.lime;
  ctx.fillText('your password', cx, 785);

  // Fast 5-keystroke dot bar synced to 0.18..0.70s typing burst
  const keys = ['•', '•', '•', '•', '•'];
  const times = [0.18, 0.31, 0.44, 0.57, 0.70];
  let typed = 0;
  for (const kt of times) if (t >= kt) typed++;
  const slotW = 86;
  const gap = 16;
  const x0 = cx - (keys.length * slotW + (keys.length - 1) * gap) / 2;
  for (let i = 0; i < keys.length; i++) {
    const sx = x0 + i * (slotW + gap);
    const active = i < typed;
    ctx.strokeStyle = active ? C.lime : C.darkLine;
    ctx.lineWidth = active ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(sx, 960);
    ctx.lineTo(sx + slotW, 960);
    ctx.stroke();
    if (active) {
      ctx.fillStyle = C.lime;
      ctx.beginPath();
      ctx.arc(sx + slotW / 2, 922, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Animated soundbar pulse below
  const bars = 28;
  const bw = 7;
  const bGap = 15;
  const bx0 = cx - (bars * (bw + bGap)) / 2;
  for (let i = 0; i < bars; i++) {
    const env = Math.sin((i / (bars - 1)) * Math.PI);
    const h = 10 + env * 62 * (0.4 + 0.6 * Math.abs(Math.sin(t * 16 + i * 0.65)));
    ctx.fillStyle = i % 3 === 0 ? C.lime : C.sage;
    ctx.beginPath();
    ctx.roundRect(bx0 + i * (bw + bGap), 1085 - h / 2, bw, h, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawBeat_Bridge12(ctx, t) {
  // 12.667 - 15.167s: Contrast Flip -> "BUT WHAT ABOUT video calls?"
  const lt = t - 12.667;
  ctx.drawImage(CHALK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.ink, 0.22);
  drawCutawayHeader(ctx, 'NEXT QUESTION', 'REMOTE ATTACK SURFACE', true);

  const cx = W / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Recap tag
  ctx.globalAlpha = easeOutCubic(prog(lt, 0.0, 0.30));
  ctx.font = '28px JBMonoBold';
  ctx.fillStyle = C.inkMuted;
  ctx.fillText('NEARBY PHONE MIC  ·  95%', cx, 610);

  // Subtle horizontal rule expanding outward
  const rw = 420 * easeOutCubic(prog(lt, 0.12, 0.45));
  ctx.strokeStyle = C.chalkLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - rw / 2, 665);
  ctx.lineTo(cx + rw / 2, 665);
  ctx.stroke();

  // Punchy transition question
  const qU = easeOutBack(prog(lt, 0.42, 0.78));
  ctx.globalAlpha = clamp(prog(lt, 0.38, 0.60));
  ctx.font = '76px InterBlack';
  ctx.fillStyle = C.ink;
  ctx.fillText('WHAT ABOUT', cx, 785 + (1 - qU) * 20);

  // Acid-lime highlight strip under italic phrase
  const hlW = 540 * easeOutCubic(prog(lt, 0.85, 1.35));
  ctx.fillStyle = C.lime;
  ctx.fillRect(cx - hlW / 2, 916, hlW, 28);

  ctx.font = '96px SerifBoldItalic';
  ctx.fillStyle = C.ink;
  ctx.fillText('video calls?', cx, 895 + (1 - qU) * 20);

  // Minimal live waveform pulse
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let x = 220; x <= W - 220; x += 6) {
    const nx = (x - 220) / (W - 440);
    const env = Math.sin(nx * Math.PI) ** 1.6;
    const wy = 1095 + Math.sin(nx * 36 - lt * 16) * 32 * env;
    if (x === 220) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBeat_Bridge23(ctx, t) {
  // 25.917 - 28.417s: 3 Keys · 3 Distinct Sound Signatures Wave Comparison
  const lt = t - 25.917;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.25);
  drawCutawayHeader(ctx, '03 / SIGNATURES', '3 KEYS · 3 WAVEFORMS', false);

  const cx = W / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '56px InterExtra';
  ctx.fillStyle = C.white;
  ctx.fillText('Tiny differences,', cx, 365);
  ctx.font = '68px SerifBoldItalic';
  ctx.fillStyle = C.lime;
  ctx.fillText('distinct waves', cx, 440);

  const rows = [
    { key: 'A', freq: '1.95 kHz', dist: '4.2 cm', hitT: 26.20, cycles: 14, y: 690 },
    { key: 'K', freq: '2.76 kHz', dist: '14.8 cm', hitT: 26.88, cycles: 23, y: 920 },
    { key: 'P', freq: '3.18 kHz', dist: '19.4 cm', hitT: 27.56, cycles: 33, y: 1150 },
  ];

  for (const r of rows) {
    const active = t >= r.hitT;
    const age = Math.max(0, t - r.hitT);
    const burst = active ? Math.exp(-age * 2.2) : 0;

    // Minimal keycap square on left
    ctx.fillStyle = active ? C.lime : C.darkAlt;
    ctx.strokeStyle = active ? C.lime : C.darkLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(108, r.y - 46, 92, 92, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = '42px JBMonoExtra';
    ctx.fillStyle = active ? C.ink : C.sage;
    ctx.textAlign = 'center';
    ctx.fillText(r.key, 154, r.y + 2);

    // Waveform track
    const wx0 = 240;
    const wx1 = 760;
    ctx.strokeStyle = C.darkLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wx0, r.y);
    ctx.lineTo(wx1, r.y);
    ctx.stroke();

    ctx.strokeStyle = active ? C.lime : C.sage;
    ctx.globalAlpha = active ? 1 : 0.35;
    ctx.lineWidth = active ? 4 : 2;
    ctx.beginPath();
    for (let x = wx0; x <= wx1; x += 5) {
      const nx = (x - wx0) / (wx1 - wx0);
      const env = Math.sin(nx * Math.PI) ** 1.5;
      const amp = active ? 16 + 46 * burst : 8;
      const wy = r.y + Math.sin(nx * r.cycles - lt * 12) * amp * env;
      if (x === wx0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Frequency label right
    ctx.textAlign = 'right';
    ctx.font = '26px JBMonoBold';
    ctx.fillStyle = active ? C.white : C.sage;
    ctx.fillText(r.freq, W - 108, r.y - 12);
    ctx.font = '20px JBMonoMed';
    ctx.fillStyle = C.sage;
    ctx.fillText(r.dist, W - 108, r.y + 20);
  }
  ctx.restore();
}

function drawBeat_Bridge34(ctx, t) {
  // 41.417 - 43.583s: Chapter Beat -> "HOW TO STAY safe"
  const lt = t - 41.417;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.28);
  drawCutawayHeader(ctx, '05 / DEFENSE', 'PROTECT YOUR LOGINS', false);

  const cx = W / 2;
  const drawU = easeOutCubic(prog(lt, 0.08, 0.95));
  ctx.save();
  ctx.translate(cx, 695);

  // Outer reticle ring
  ctx.strokeStyle = C.darkLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, Math.PI * 2);
  ctx.stroke();

  // Clean geometric vector shield outline drawing smoothly
  ctx.strokeStyle = C.lime;
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash([700]);
  ctx.lineDashOffset = 700 * (1 - drawU);
  ctx.beginPath();
  ctx.moveTo(0, -108);
  ctx.lineTo(86, -72);
  ctx.lineTo(86, 12);
  ctx.quadraticCurveTo(86, 86, 0, 122);
  ctx.quadraticCurveTo(-86, 86, -86, 12);
  ctx.lineTo(-86, -72);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  const textA = easeOutCubic(prog(lt, 0.30, 0.65));
  ctx.save();
  ctx.globalAlpha = textA;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '72px InterBlack';
  ctx.fillStyle = C.white;
  ctx.fillText('HOW TO STAY', cx, 985);
  ctx.font = '102px SerifBoldItalic';
  ctx.fillStyle = C.lime;
  ctx.fillText('safe?', cx, 1085);
  ctx.restore();
}

function drawBeat_Outro(ctx, t) {
  // 58.000 - 60.000s: Minimal 3-Point Defense Summary End Card
  const lt = t - 58.000;
  ctx.drawImage(DARK_BG_TEX, 0, 0);
  drawCornerTicks(ctx, C.lime, 0.28);
  drawCutawayHeader(ctx, 'RECAP', 'STAY SILENT · STAY SAFE', false);

  const cx = W / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '66px InterBlack';
  ctx.fillStyle = C.white;
  ctx.fillText('3 Quick', cx, 420);
  ctx.font = '82px SerifBoldItalic';
  ctx.fillStyle = C.lime;
  ctx.fillText('defenses', cx, 502);

  const items = [
    { num: '01', label: 'Password Manager', sub: 'AUTO-FILL · ZERO TYPING', delay: 0.16 },
    { num: '02', label: 'Fingerprint Login', sub: 'SILENT BIOMETRIC AUTH', delay: 0.46 },
    { num: '03', label: 'Mute Your Mic', sub: 'DURING CALLS & LOGINS', delay: 0.76 },
  ];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const u = easeOutCubic(prog(lt, it.delay, it.delay + 0.30));
    const y = 710 + i * 195;
    ctx.save();
    ctx.globalAlpha = u;
    ctx.translate(0, (1 - u) * 24);

    ctx.strokeStyle = C.darkLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(120, y + 76);
    ctx.lineTo(W - 120, y + 76);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '32px JBMonoBold';
    ctx.fillStyle = C.lime;
    ctx.fillText(it.num, 130, y - 6);

    ctx.font = '46px InterExtra';
    ctx.fillStyle = C.white;
    ctx.fillText(it.label, 215, y - 14);

    ctx.font = '21px JBMonoMed';
    ctx.fillStyle = C.sage;
    ctx.fillText(it.sub, 215, y + 30);
    ctx.restore();
  }

  // Closing verified tag
  const endA = easeOutCubic(prog(lt, 1.05, 1.35));
  ctx.globalAlpha = endA;
  ctx.fillStyle = C.lime;
  ctx.beginPath();
  ctx.roundRect(cx - 190, 1295, 380, 62, 6);
  ctx.fill();
  ctx.font = '24px JBMonoBold';
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'center';
  ctx.fillText('COMMENT BELOW ↓', cx, 1327);
  ctx.restore();
}

// ── Scene Definitions & Smooth Enter/Exit Wipe Transitions (49.333s) ────────
const CUTAWAYS = [
  { start: 6.35, end: 9.95, draw: drawCutaway1_Phone95, wipe: 'aperture' },
  { start: 12.40, end: 15.20, draw: drawCutaway2_Zoom93, wipe: 'vsplit' },
  // Cutaway 3 bridges straight across Clip 2 -> Clip 3 join (21.917s) & exits smoothly onto Clip 3!
  { start: 16.50, end: 22.04, draw: drawCutaway3_Keyboard, wipe: 'aperture' },
  { start: 25.25, end: 29.55, draw: drawCutaway4_Spectrogram, wipe: 'vsplit' },
  { start: 38.25, end: 42.30, draw: drawCutaway5_StaySafe, wipe: 'aperture' },
];

// Direct A-roll clip-join transitions (Clip 1->2 @ 11.167s, Clip 3->4 @ 34.917s)
const CLIP_JOINS = [
  { at: 11.167, half: 0.19, dir: 1 },   // Whip-zoom + left-to-right dark-lime shutter sweep
  { at: 34.917, half: 0.19, dir: -1 },  // Whip-zoom + right-to-left diagonal shutter sweep
];

// Subtle A-roll punch-zoom curve + energetic whip-zoom impulse across clip joins
function getARollTransform(t) {
  let scale = 1.0;
  let tx = 0;

  if (t < 5.80) scale = lerp(1.00, 1.04, t / 5.80);
  else if (t >= 11.167 && t < 12.10) scale = 1.04;
  else if (t >= 15.10 && t < 16.50) scale = lerp(1.03, 1.06, (t - 15.10) / 1.40);
  else if (t >= 22.04 && t < 25.30) scale = lerp(1.00, 1.035, (t - 22.04) / 3.26);
  else if (t >= 29.50 && t < 34.917) scale = lerp(1.01, 1.045, (t - 29.50) / 5.417);
  else if (t >= 34.917 && t < 38.00) scale = 1.00;
  else if (t >= 42.30) scale = lerp(1.00, 1.045, (t - 42.30) / 7.033);

  for (const j of CLIP_JOINS) {
    const dt = t - j.at;
    if (Math.abs(dt) < j.half) {
      if (dt < 0) {
        // Outgoing clip accelerates into zoom + slight horizontal whip
        const u = 1 - Math.abs(dt) / j.half;
        const e = u * u * u;
        scale += e * 0.16;
        tx -= j.dir * e * 68;
      } else {
        // Incoming clip settles smoothly from zoom back to rest
        const u = 1 - dt / j.half;
        const e = u * u;
        scale += e * 0.14;
        tx += j.dir * e * 56;
      }
    }
  }
  return { scale, tx };
}

function drawClipJoinOverlay(ctx, t) {
  for (const j of CLIP_JOINS) {
    const dt = t - j.at;
    if (Math.abs(dt) > j.half) continue;
    const norm = (dt + j.half) / (j.half * 2); // 0 -> 1 across transition
    const peak = Math.sin(norm * Math.PI);      // 0 -> 1 at exact cut -> 0

    ctx.save();
    // Subtle dark dip so the cut hides any head-position jump seamlessly
    ctx.fillStyle = `rgba(10, 14, 12, ${(peak * 0.58).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);

    // Sleek sweeping diagonal shutter ribbon (dark pine + crisp acid-lime leading edge)
    const sweepU = easeInOutCubic(norm);
    const xPos = j.dir > 0 ? lerp(-520, W + 520, sweepU) : lerp(W + 520, -520, sweepU);
    const skew = 220;
    const bandW = 240 * (0.45 + 0.55 * peak);

    ctx.beginPath();
    ctx.moveTo(xPos - bandW / 2 + skew, 0);
    ctx.lineTo(xPos + bandW / 2 + skew, 0);
    ctx.lineTo(xPos + bandW / 2 - skew, H);
    ctx.lineTo(xPos - bandW / 2 - skew, H);
    ctx.closePath();
    ctx.fillStyle = `rgba(10, 14, 12, ${(0.88 * peak).toFixed(3)})`;
    ctx.fill();

    // Crisp acid-lime leading edge hairline
    const edgeX = j.dir > 0 ? xPos + bandW / 2 : xPos - bandW / 2;
    ctx.strokeStyle = C.lime;
    ctx.globalAlpha = Math.min(1, peak * 1.15);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(edgeX + skew, 0);
    ctx.lineTo(edgeX - skew, H);
    ctx.stroke();
    ctx.restore();
  }
}

// ── Streaming Pipe Render Pipeline ──────────────────────────────────────────
async function main() {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const srcCanvas = createCanvas(W, H);
  const srcCtx = srcCanvas.getContext('2d');
  const srcImg = srcCtx.createImageData(W, H);

  const cutCanvas = createCanvas(W, H);
  const cutCtx = cutCanvas.getContext('2d');

  // Subtle bottom chest gradient scrim for A-roll caption contrast (cached once)
  const scrimGrad = ctx.createLinearGradient(0, 920, 0, 1460);
  scrimGrad.addColorStop(0, 'rgba(10, 14, 12, 0)');
  scrimGrad.addColorStop(0.45, 'rgba(10, 14, 12, 0.34)');
  scrimGrad.addColorStop(1, 'rgba(10, 14, 12, 0)');

  const decoder = spawn('ffmpeg', [
    '-v', 'error',
    '-i', RAW_VIDEO,
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-vsync', 'passthrough',
    'pipe:1',
  ]);

  const encoder = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-r', String(FPS),
    '-i', 'pipe:0',
    '-i', MASTER_AUDIO,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-level:v', '4.1',
    '-preset', 'medium',
    '-crf', '20',
    '-maxrate', '3800k',
    '-bufsize', '7600k',
    '-g', String(FPS * 2),
    '-keyint_min', String(FPS),
    '-sc_threshold', '40',
    '-bf', '2',
    '-pix_fmt', 'yuv420p',
    '-vsync', 'passthrough',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-shortest',
    OUT_MP4,
  ]);

  let decErr = '';
  let encErr = '';
  decoder.stderr.on('data', (d) => { decErr += d.toString(); });
  encoder.stderr.on('data', (d) => { encErr += d.toString(); });
  encoder.stdin.setMaxListeners(0);

  const tStart = Date.now();
  let frameIdx = 0;
  let pending = Buffer.alloc(0);

  const writeFrame = (buf) => new Promise((resolve, reject) => {
    if (encoder.stdin.write(buf)) {
      resolve();
    } else {
      const onDrain = () => {
        encoder.stdin.off('error', onErr);
        resolve();
      };
      const onErr = (e) => {
        encoder.stdin.off('drain', onDrain);
        reject(e);
      };
      encoder.stdin.once('drain', onDrain);
      encoder.stdin.once('error', onErr);
    }
  });

  for await (const chunk of decoder.stdout) {
    pending = pending.length === 0 ? chunk : Buffer.concat([pending, chunk]);

    while (pending.length >= FRAME_BYTES && frameIdx < TOTAL_FRAMES) {
      const frameBuf = pending.subarray(0, FRAME_BYTES);
      pending = pending.subarray(FRAME_BYTES);

      const t = frameIdx / FPS;
      const activeCut = CUTAWAYS.find((c) => t >= c.start && t < c.end);

      const wipeDur = 0.18;
      const inEnter = activeCut && (t - activeCut.start < wipeDur);
      const inExit = activeCut && (activeCut.end - t < wipeDur);
      const inTransition = inEnter || inExit;

      // Render A-roll whenever visible (full A-roll OR during cutaway enter/exit reveal)
      if (!activeCut || inTransition) {
        srcImg.data.set(frameBuf);
        srcCtx.putImageData(srcImg, 0, 0);

        const { scale, tx } = getARollTransform(t);
        ctx.save();
        ctx.translate(W / 2 + tx, H * 0.42);
        ctx.scale(scale, scale);
        ctx.drawImage(srcCanvas, -W / 2, -H * 0.42);
        ctx.restore();

        ctx.fillStyle = scrimGrad;
        ctx.fillRect(0, 920, W, 540);

        if (!activeCut) {
          drawHookPasswordOverlay(ctx, t);
          drawClickRingHint(ctx, t);
          drawMicLiveIndicator(ctx, t);
          drawFloatingMicMuteToggle(ctx, t);
          drawARollCaption(ctx, t);
          drawClipJoinOverlay(ctx, t);
        }
      }

      if (activeCut) {
        if (inTransition) {
          const rawU = inEnter
            ? (t - activeCut.start) / wipeDur
            : (activeCut.end - t) / wipeDur;
          const u = easeOutCubic(clamp(rawU));
          activeCut.draw(cutCtx, t);
          ctx.save();
          ctx.beginPath();
          if (activeCut.wipe === 'aperture') {
            const hh = (H / 2) * u;
            ctx.rect(0, H / 2 - hh, W, hh * 2);
          } else {
            const hw = (W / 2) * u;
            ctx.rect(W / 2 - hw, 0, hw * 2, H);
          }
          ctx.clip();
          ctx.drawImage(cutCanvas, 0, 0);
          ctx.restore();

          ctx.strokeStyle = C.lime;
          ctx.lineWidth = 3.5;
          if (activeCut.wipe === 'aperture') {
            const hh = (H / 2) * u;
            ctx.beginPath();
            ctx.moveTo(0, H / 2 - hh);
            ctx.lineTo(W, H / 2 - hh);
            ctx.moveTo(0, H / 2 + hh);
            ctx.lineTo(W, H / 2 + hh);
            ctx.stroke();
          } else {
            const hw = (W / 2) * u;
            ctx.beginPath();
            ctx.moveTo(W / 2 - hw, 0);
            ctx.lineTo(W / 2 - hw, H);
            ctx.moveTo(W / 2 + hw, 0);
            ctx.lineTo(W / 2 + hw, H);
            ctx.stroke();
          }
        } else {
          activeCut.draw(ctx, t);
        }
      }

      // Subtle 4px Acid-Lime progress hairline along very top edge
      ctx.fillStyle = 'rgba(184, 243, 59, 0.18)';
      ctx.fillRect(0, 0, W, 4);
      ctx.fillStyle = C.lime;
      ctx.fillRect(0, 0, W * ((frameIdx + 1) / TOTAL_FRAMES), 4);

      const outData = ctx.getImageData(0, 0, W, H).data;
      await writeFrame(Buffer.from(outData.buffer, outData.byteOffset, outData.byteLength));

      frameIdx++;
      if (frameIdx % 200 === 0 || frameIdx === TOTAL_FRAMES) {
        const el = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`Rendered ${frameIdx}/${TOTAL_FRAMES} frames (${((frameIdx / TOTAL_FRAMES) * 100).toFixed(0)}%) in ${el}s`);
      }
    }
  }

  encoder.stdin.end();
  await new Promise((res, rej) => {
    encoder.on('close', (code) => {
      if (code === 0) res();
      else rej(new Error(`ffmpeg encoder exited with code ${code}: ${encErr}`));
    });
  });

  if (decErr) console.error('Decoder stderr:', decErr);
  const mb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`DONE: ${OUT_MP4} (${mb} MB, ${frameIdx} frames)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
