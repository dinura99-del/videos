#!/usr/bin/env node
/**
 * "Dinu's Purple Diary" — Aesthetic & Cute 16:9 YouTube Intro (1920x1080 @ 30fps, 10.000s, 300 frames)
 *
 * Inspired by Korean scrapbook & cozy soft-living Pinterest vlog intros:
 *   - ZERO neon glow effects, ZERO heavy black drop shadows!
 *   - Warm cream dotted journal paper (#FAF7F4) & soft blushed lilac desk (#EFE9F5)
 *   - Palette sampled straight from user's 13 purple aesthetic photos:
 *       #FAF7F4 cream paper | #EFE9F5 lilac linen | #DDD0EC washi | #A788C8 lavender | #3B224D plum ink | #C2A673 antique gold
 *   - Uses ALL 13 user photos in varied handmade frames (arched heart-door cover, Polaroids with
 *     washi tape, scalloped postage stamps, 35mm film frames, circular rotating Lavender Haze CD)
 *   - Subtle 10fps stop-motion wiggle on hand-drawn doodles (ribbon bows, sparkles, lavender sprigs)
 *     paired with silky 30fps page-turn & parallax animation!
 */
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1920;
const H = 1080;
const FPS = 30;
const DUR = 10.0;
const TOTAL_FRAMES = Math.round(FPS * DUR); // 300 frames
const FRAME_BYTES = W * H * 4;

const AUDIO_WAV = 'tmp_diary/diary_audio.wav';
const OUT_MP4 = 'public/assets/dinus_purple_diary_intro.mp4';

// Cozy Pastel Scrapbook Palette (zero neon, zero harsh jet black!)
const PAL = {
  desk: '#EDE6F2',        // soft muted lavender linen desk
  paper: '#FAF7F4',       // warm cream diary page
  paperEdge: '#E6DFEB',   // crisp tactile paper edge
  dot: '#DBD1E3',         // subtle bullet-journal grid dot
  cream: '#FFFFFF',       // clean Polaroid border white
  washi1: 'rgba(205, 184, 224, 0.72)', // translucent pastel lilac tape
  washi2: 'rgba(227, 212, 240, 0.76)', // sheer soft wisteria tape
  washiStripe: 'rgba(255,255,255,0.42)',
  lavender: '#9B7BBF',    // soft wisteria accent
  lavenderSoft: '#C9B3E0',
  plum: '#3E2452',        // rich cozy plum ink (reads crisp without harsh black!)
  plumMid: '#6E5385',     // warm mauve secondary ink
  mauve: '#8E75A3',       // delicate metadata / date text
  gold: '#BA9D6B',        // muted antique gold (matches heart door knocker!)
  flatOffset: 'rgba(62, 36, 82, 0.075)', // whisper-light flat paper contact (NOT a heavy shadow!)
  spineFold: 'rgba(62, 36, 82, 0.085)',
  swatches: ['#F3E7FA', '#DBB6EE', '#B57EDC', '#7F4CA5', '#4B1C71'],
};

const PHOTO_FILES = [
  'public/assets/aistudio/371a42b37d7f54ee763b4c0be71ef05b__1__5c8f631f.jpg', // 00 donuts
  'public/assets/aistudio/fc58e1c1e2b19ab95e676e1b459d167f_dcb49122.jpg',      // 01 purple door + heart knocker
  'public/assets/aistudio/0a18e03653371eaf8cd066ff739da0c1_fcbf3ab2.jpg',      // 02 lit lavender candle
  'public/assets/aistudio/a6e7d4266c5a63e7ae4f5a54d53375b0__1__7fdee398.jpg', // 03 fluffy lilac yarn
  'public/assets/aistudio/28cd233347a3bce9cd5d42bc7c22166f_d352f1cf.jpg',      // 04 plum tulip bouquets
  'public/assets/aistudio/91361e5b62a5eff038d84215dae65d06_692f22b6.jpg',      // 05 lilac ballet flats
  'public/assets/aistudio/2573be2b847c78149ebc93353ef899cd_224b4b62.jpg',      // 06 pastel pumpkins + lavender basket
  'public/assets/aistudio/2403fe5b44feb45fd7d9f64f0f09b987_e0890418.jpg',      // 07 vintage chair + Mozartiana book
  'public/assets/aistudio/55b0bed54287e5fe52b89f9872d51eab__1__28c22f54.jpg', // 08 lilac Converse on petals
  'public/assets/aistudio/7a8aa2f103e7e275b32edbed8f90a070_40e1d6b6.jpg',      // 09 twilight meadow girl + moon
  'public/assets/aistudio/8af729ae610b8bd1e4b6a0405d792668__1__e4102b83.jpg', // 10 fluffy bunny plush with bows
  'public/assets/aistudio/ab98bf1e9805c6aa1b656e2ae67c9558_0b6b6433.jpg',      // 11 purple hex signpost
  'public/assets/aistudio/ce35a49c32ea9b7f42dd3516b8b368d8_e3b37ee8.jpg',      // 12 Lavender Haze CD + sprig
];

// Register authentic dreamy serif + handwritten diary fonts
const FONTS = [
  ['node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2', 'CormR'],
  ['node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2', 'CormM'],
  ['node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2', 'CormSI'],
  ['node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2', 'CormMI'],
  ['node_modules/@fontsource/caveat/files/caveat-latin-500-normal.woff2', 'CaveatM'],
  ['node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2', 'CaveatS'],
  ['node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2', 'CaveatB'],
  ['node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'InterR'],
  ['node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'InterM'],
];
for (const [fp, name] of FONTS) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, name);
}

// Helpers
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeInOutCubic = (x) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOutSpring = (x) => {
  const t = clamp(x);
  if (t === 0 || t === 1) return t;
  return 1 + Math.pow(2, -9 * t) * Math.sin((t - 0.08) * Math.PI * 3.1) * -0.55;
};
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawArchPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

function drawTracked(ctx, text, x, y, track, align = 'center') {
  let tot = 0;
  for (let i = 0; i < text.length; i++) {
    tot += ctx.measureText(text[i]).width + (i < text.length - 1 ? track : 0);
  }
  let cur = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cur, y);
    cur += ctx.measureText(text[i]).width + track;
  }
}

function drawImageCover(ctx, img, dx, dy, dw, dh, focusX = 0.5, focusY = 0.5, zoom = 1.0) {
  const ir = img.width / img.height;
  const dr = dw / dh;
  let sw = img.width;
  let sh = img.height;
  if (dr > ir) sh = img.width / dr;
  else sw = img.height * dr;
  sw /= zoom;
  sh /= zoom;
  const sx = clamp((img.width - sw) * focusX, 0, img.width - sw);
  const sy = clamp((img.height - sh) * focusY, 0, img.height - sh);
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

// ============================================================================
// TACTILE PAPER TEXTURES & HANDMADE SCRAPBOOK PRIMITIVES (ZERO GLOW / ZERO HEAVY SHADOW!)
// ============================================================================
function buildDotPaperCache() {
  const c = createCanvas(W, H);
  const g = c.getContext('2d');
  g.fillStyle = PAL.paper;
  g.fillRect(0, 0, W, H);

  // Subtle bullet-journal dot grid
  g.fillStyle = PAL.dot;
  for (let y = 36; y < H; y += 36) {
    for (let x = 36; x < W; x += 36) {
      g.beginPath();
      g.arc(x, y, 1.35, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Ultra-fine warm handmade paper fiber speckles
  g.fillStyle = 'rgba(110, 83, 133, 0.028)';
  for (let i = 0; i < 650; i++) {
    g.fillRect(hash(i * 2.7) * W, hash(i * 5.9) * H, 2, 1.5);
  }
  return c;
}

function drawDeskBg(ctx) {
  ctx.fillStyle = PAL.desk;
  ctx.fillRect(0, 0, W, H);
  // Subtle natural linen weave cross-lines (whisper-quiet)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 28) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // Gentle soft morning sunlight diagonal band (natural window light, NOT neon glow!)
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.beginPath();
  ctx.moveTo(180, 0); ctx.lineTo(540, 0); ctx.lineTo(140, H); ctx.lineTo(-220, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(640, 0); ctx.lineTo(760, 0); ctx.lineTo(360, H); ctx.lineTo(240, H);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWashiTape(ctx, x, y, w, h, angle = 0, striped = true, color = PAL.washi1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Hand-torn jagged left & right tape ends
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  const teeth = 5;
  for (let i = 1; i <= teeth; i++) {
    const ty = -h / 2 + (h * i) / teeth;
    const tx = w / 2 + (i % 2 === 1 ? -4 : 2);
    ctx.lineTo(tx, ty);
  }
  ctx.lineTo(-w / 2, h / 2);
  for (let i = teeth - 1; i >= 0; i--) {
    const ty = -h / 2 + (h * i) / teeth;
    const tx = -w / 2 + (i % 2 === 1 ? 4 : -2);
    ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  if (striped) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = PAL.washiStripe;
    ctx.lineWidth = 4;
    for (let sx = -w; sx < w; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, -h);
      ctx.lineTo(sx + h, h);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawPolaroid(ctx, img, cx, cy, pw, ph, angle, caption = '', opts = {}) {
  const pad = opts.pad ?? 18;
  const botPad = opts.botPad ?? 66;
  const imgW = pw - pad * 2;
  const imgH = ph - pad - botPad;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Subtle flat paper contact offset (NO blurry AI drop shadow!)
  ctx.fillStyle = PAL.flatOffset;
  roundRect(ctx, -pw / 2 + 5, -ph / 2 + 6, pw, ph, 3);
  ctx.fill();

  // Crisp cream Polaroid card stock
  ctx.fillStyle = PAL.cream;
  ctx.strokeStyle = PAL.paperEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 3);
  ctx.fill();
  ctx.stroke();

  // Photo window
  ctx.save();
  ctx.beginPath();
  ctx.rect(-pw / 2 + pad, -ph / 2 + pad, imgW, imgH);
  ctx.clip();
  drawImageCover(ctx, img, -pw / 2 + pad, -ph / 2 + pad, imgW, imgH, opts.fx ?? 0.5, opts.fy ?? 0.5, opts.zoom ?? 1.0);
  // Whisper soft warm film tint unifying all photos naturally
  ctx.fillStyle = 'rgba(246, 238, 250, 0.06)';
  ctx.fillRect(-pw / 2 + pad, -ph / 2 + pad, imgW, imgH);
  ctx.restore();

  // Crisp thin photo inner edge
  ctx.strokeStyle = 'rgba(62,36,82,0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-pw / 2 + pad, -ph / 2 + pad, imgW, imgH);

  // Cute handwritten caption underneath
  if (caption) {
    ctx.fillStyle = PAL.plumMid;
    ctx.font = `500 ${opts.capSize ?? 28}px CaveatM`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, 0, ph / 2 - botPad / 2 + 1);
  }

  // Optional washi tape pinning top center or corner
  if (opts.tape === 'top') {
    drawWashiTape(ctx, 0, -ph / 2 + 2, pw * 0.36, 28, opts.tapeAng ?? -0.05, true);
  } else if (opts.tape === 'cornerL') {
    drawWashiTape(ctx, -pw / 2 + 26, -ph / 2 + 14, 96, 26, -0.58, false, PAL.washi2);
  } else if (opts.tape === 'cornerR') {
    drawWashiTape(ctx, pw / 2 - 26, -ph / 2 + 14, 96, 26, 0.58, true, PAL.washi1);
  }
  ctx.restore();
}

function drawPostageStamp(ctx, img, cx, cy, sw, sh, angle, label = '', opts = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Subtle flat offset
  ctx.fillStyle = PAL.flatOffset;
  ctx.fillRect(-sw / 2 + 4, -sh / 2 + 5, sw, sh);

  // Outer white stamp paper with scalloped perforated edges
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(-sw / 2, -sh / 2, sw, sh);

  const step = 16;
  const r = 4.6;
  ctx.fillStyle = opts.bgColor ?? PAL.paper;
  for (let x = -sw / 2 + step / 2; x <= sw / 2 - step / 2 + 0.1; x += step) {
    ctx.beginPath(); ctx.arc(x, -sh / 2, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, sh / 2, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let y = -sh / 2 + step / 2; y <= sh / 2 - step / 2 + 0.1; y += step) {
    ctx.beginPath(); ctx.arc(-sw / 2, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sw / 2, y, r, 0, Math.PI * 2); ctx.fill();
  }

  const m = 15;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-sw / 2 + m, -sh / 2 + m, sw - m * 2, sh - m * 2 - (label ? 18 : 0));
  ctx.clip();
  drawImageCover(ctx, img, -sw / 2 + m, -sh / 2 + m, sw - m * 2, sh - m * 2 - (label ? 18 : 0), opts.fx ?? 0.5, opts.fy ?? 0.5, opts.zoom ?? 1.0);
  ctx.restore();

  if (label) {
    ctx.fillStyle = PAL.mauve;
    ctx.font = '500 12px InterM';
    ctx.textAlign = 'center';
    drawTracked(ctx, label, 0, sh / 2 - 14, 1.8, 'center');
  }
  ctx.restore();
}

function drawArchPhoto(ctx, img, cx, cy, aw, ah, angle, opts = {}) {
  const pad = opts.pad ?? 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Subtle flat offset
  ctx.save();
  ctx.translate(4, 5);
  drawArchPath(ctx, -aw / 2, -ah / 2, aw, ah);
  ctx.fillStyle = PAL.flatOffset;
  ctx.fill();
  ctx.restore();

  // Cream border arch
  drawArchPath(ctx, -aw / 2, -ah / 2, aw, ah);
  ctx.fillStyle = PAL.cream;
  ctx.fill();
  ctx.strokeStyle = opts.borderCol ?? PAL.paperEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner clipped photo arch
  ctx.save();
  drawArchPath(ctx, -aw / 2 + pad, -ah / 2 + pad, aw - pad * 2, ah - pad * 2);
  ctx.clip();
  drawImageCover(ctx, img, -aw / 2 + pad, -ah / 2 + pad, aw - pad * 2, ah - pad * 2, opts.fx ?? 0.5, opts.fy ?? 0.5, opts.zoom ?? 1.0);
  ctx.restore();

  if (opts.tape) {
    drawWashiTape(ctx, 0, -ah / 2 + 8, aw * 0.34, 24, 0.06, false, PAL.washi2);
  }
  ctx.restore();
}

// ============================================================================
// CUTE HAND-DRAWN COQUETTE DOODLES (subtle 8fps stop-motion wiggle!)
// ============================================================================
function drawDoodleBow(ctx, cx, cy, scale = 1, color = PAL.lavender, stepIdx = 0) {
  const wig = (hash(stepIdx * 3.3) - 0.5) * 0.04;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(wig);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-18, -22, -46, -14, -40, 4);
  ctx.bezierCurveTo(-35, 18, -14, 12, 0, 2);
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(18, -22, 46, -14, 40, 4);
  ctx.bezierCurveTo(35, 18, 14, 12, 0, 2);
  ctx.stroke();

  // Hanging ribbon tails
  ctx.beginPath();
  ctx.moveTo(-3, 4);
  ctx.quadraticCurveTo(-16, 22, -22, 38);
  ctx.moveTo(3, 4);
  ctx.quadraticCurveTo(16, 22, 22, 38);
  ctx.stroke();

  // Tiny center knot
  ctx.fillStyle = PAL.paper;
  ctx.beginPath();
  ctx.arc(0, 2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSparkle(ctx, cx, cy, r, color = PAL.gold, stepIdx = 0) {
  const s = 1 + (hash(stepIdx * 7.1 + cx) - 0.5) * 0.14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const na = a + Math.PI / 4;
    const ox = Math.cos(a) * r;
    const oy = Math.sin(a) * r;
    const ix = Math.cos(na) * r * 0.24;
    const iy = Math.sin(na) * r * 0.24;
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLavenderSprig(ctx, cx, cy, scale = 1, angle = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#8F82A6';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(-4, 0, 2, -52);
  ctx.stroke();

  // Delicate tiny lavender buds along upper stem
  const buds = [
    [2, -54], [-7, -42], [9, -40], [-8, -26], [8, -24],
    [-9, -10], [8, -8], [-7, 6], [6, 8],
  ];
  buds.forEach(([bx, by], i) => {
    ctx.fillStyle = i % 2 === 0 ? PAL.lavender : PAL.lavenderSoft;
    ctx.beginPath();
    ctx.ellipse(bx, by, 5.2, 8.5, bx < 0 ? -0.35 : 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawTinyHeart(ctx, cx, cy, s, color = PAL.lavender) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -2, -14, -14, -6, -14);
  ctx.bezierCurveTo(-2, -14, 0, -10, 0, -8);
  ctx.bezierCurveTo(0, -10, 2, -14, 6, -14);
  ctx.bezierCurveTo(14, -14, 12, -2, 0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// OPEN DIARY SPREAD SHELL (reused softly in Scene 2)
// ============================================================================
function drawOpenDiaryBase(ctx, dotPaper) {
  drawDeskBg(ctx);
  const bx = 136;
  const by = 82;
  const bw = W - 272;
  const bh = H - 164;

  // Hardcover lilac linen rim peeking around pages
  ctx.fillStyle = PAL.flatOffset;
  roundRect(ctx, bx - 10, by - 6, bw + 28, bh + 26, 20);
  ctx.fill();
  ctx.fillStyle = '#D6C6E3';
  roundRect(ctx, bx - 18, by - 14, bw + 36, bh + 28, 18);
  ctx.fill();
  ctx.strokeStyle = '#C2B0D1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Stacked subtle page layers peeking right & left
  ctx.fillStyle = '#F0EBF2';
  roundRect(ctx, bx - 6, by + 3, bw + 12, bh - 6, 8);
  ctx.fill();

  // Main warm cream dotted spread
  ctx.save();
  roundRect(ctx, bx, by, bw, bh, 8);
  ctx.clip();
  ctx.drawImage(dotPaper, 0, 0);

  // Delicate center book-spine fold crease (natural, soft, zero heavy black!)
  const spG = ctx.createLinearGradient(W / 2 - 48, 0, W / 2 + 48, 0);
  spG.addColorStop(0, 'rgba(62,36,82,0)');
  spG.addColorStop(0.46, 'rgba(62,36,82,0.065)');
  spG.addColorStop(0.5, 'rgba(62,36,82,0.12)');
  spG.addColorStop(0.54, 'rgba(62,36,82,0.055)');
  spG.addColorStop(1, 'rgba(62,36,82,0)');
  ctx.fillStyle = spG;
  ctx.fillRect(W / 2 - 48, by, 96, bh);
  ctx.restore();

  // Subtle top corner page numbers
  ctx.fillStyle = PAL.mauve;
  ctx.font = '500 16px CormM';
  ctx.textAlign = 'left';
  drawTracked(ctx, 'NO. 01   ·   PURPLE DIARY', bx + 42, by + 46, 2.2, 'left');
  ctx.textAlign = 'right';
  drawTracked(ctx, 'PAGE  14', bx + bw - 42, by + 46, 2.0, 'right');
  ctx.textAlign = 'left';
}

// ============================================================================
// SCENE 1 (0.00..1.85s): CLOSED HARDCOVER DIARY WITH PURPLE HEART DOOR (knock, knock!)
// ============================================================================
function renderScene1Cover(ctx, imgs, dotPaper, t, stepIdx) {
  // Draw Scene 2 base underneath during cover flip (1.32..1.85s)!
  const flipP = easeInOutCubic(norm(t, 1.30, 1.85));
  if (flipP > 0) {
    renderScene2Flipbook(ctx, imgs, dotPaper, 1.85, stepIdx);
    ctx.save();
    ctx.fillStyle = `rgba(237,230,242,${(1 - flipP).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else {
    drawDeskBg(ctx);
  }

  const introPop = easeOutQuart(norm(t, 0.0, 0.55));
  const bookW = 630;
  const bookH = 810;
  const cx = lerp(W / 2, W / 2 - 340, flipP);
  const scaleX = Math.max(0.01, Math.cos(flipP * Math.PI * 0.52));

  // Subtle camera breath
  const breath = lerp(0.95, 1.0, introPop) + Math.sin(t * 2.2) * 0.004;

  ctx.save();
  ctx.translate(cx, H / 2);
  ctx.scale(breath * scaleX, breath);
  ctx.globalAlpha = 1 - norm(flipP, 0.78, 1.0);

  // Subtle flat paper contact
  ctx.fillStyle = PAL.flatOffset;
  roundRect(ctx, -bookW / 2 + 12, -bookH / 2 + 14, bookW, bookH, 20);
  ctx.fill();

  // Cream-lavender linen hardcover body
  ctx.fillStyle = '#E6DCEE';
  roundRect(ctx, -bookW / 2, -bookH / 2, bookW, bookH, 18);
  ctx.fill();
  ctx.strokeStyle = '#CFC0DC';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left stitched cloth spine
  ctx.fillStyle = '#D7C7E4';
  roundRect(ctx, -bookW / 2, -bookH / 2, 54, bookH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(-bookW / 2 + 54, -bookH / 2 + 24);
  ctx.lineTo(-bookW / 2 + 54, bookH / 2 - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // Delicate antique-gold embossed border frame
  const fx = -bookW / 2 + 86;
  const fw = bookW - 122;
  const fy = -bookH / 2 + 44;
  const fh = bookH - 88;
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.5;
  roundRect(ctx, fx, fy, fw, fh, 10);
  ctx.stroke();

  // Top gold monogram eyebrow
  ctx.fillStyle = PAL.plumMid;
  ctx.font = '500 18px CormM';
  drawTracked(ctx, 'PRIVATE  JOURNAL   ·   VOL. 01', fx + fw / 2, fy + 44, 2.8, 'center');

  // Centerpiece Arched Cutout: Photo 01 (Pastel Purple Door with Gold Heart Knocker!)
  const archW = 368;
  const archH = 492;
  const archX = fx + fw / 2;
  const archY = fy + 332;
  drawArchPhoto(ctx, imgs[1], archX, archY, archW, archH, 0, { pad: 12, fx: 0.5, fy: 0.42, zoom: 1.08, borderCol: PAL.gold });

  // Cute acoustic knock-knock rings right around the gold heart knocker!
  for (const kt of [0.74, 1.00]) {
    if (t >= kt && t < kt + 0.55) {
      const kp = (t - kt) / 0.55;
      ctx.strokeStyle = `rgba(186, 157, 107, ${((1 - kp) * 0.72).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(archX, archY - 12, 26 + kp * 92, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Cute handwritten bottom plate text
  ctx.fillStyle = PAL.plum;
  ctx.font = '600 44px CaveatS';
  ctx.textAlign = 'center';
  ctx.fillText('knock to open...', fx + fw / 2, fy + fh - 66);

  // Tiny gold ribbon bookmark peeking from bottom
  ctx.fillStyle = '#C9B3E0';
  ctx.beginPath();
  ctx.moveTo(fx + fw - 72, bookH / 2);
  ctx.lineTo(fx + fw - 44, bookH / 2);
  ctx.lineTo(fx + fw - 44, bookH / 2 + 52);
  ctx.lineTo(fx + fw - 58, bookH / 2 + 38);
  ctx.lineTo(fx + fw - 72, bookH / 2 + 52);
  ctx.closePath();
  ctx.fill();

  drawSparkle(ctx, fx + 40, fy + 92, 11, PAL.gold, stepIdx);
  drawSparkle(ctx, fx + fw - 40, fy + fh - 110, 9, PAL.gold, stepIdx + 2);
  ctx.restore();

  // Gentle side hand-drawn sprigs resting on the desk outside the diary
  if (flipP < 0.6) {
    ctx.save();
    ctx.globalAlpha = (1 - flipP / 0.6) * introPop * 0.85;
    drawLavenderSprig(ctx, 430, 340, 1.35, -0.32);
    drawLavenderSprig(ctx, 1490, 730, 1.4, 0.36);
    drawDoodleBow(ctx, 1480, 290, 1.05, PAL.lavender, stepIdx);
    ctx.restore();
  }
}

// ============================================================================
// SCENE 2 (1.85..4.35s): OPEN DIARY SPREAD + BEAT-SYNCED POLAROID FLIPBOOK
// ============================================================================
const FLIP_SHOTS = [
  { idx: 2,  at: 1.85, cap: 'slow mornings ♡', ang: -0.042, fy: 0.52 },
  { idx: 0,  at: 2.25, cap: 'sweet ube treats', ang: 0.032, fy: 0.50 },
  { idx: 10, at: 2.65, cap: 'soft little joys', ang: -0.025, fy: 0.45 },
  { idx: 5,  at: 3.05, cap: 'ribbon & lace',    ang: 0.038, fy: 0.55 },
  { idx: 8,  at: 3.45, cap: 'petal walks',      ang: -0.036, fy: 0.58 },
  { idx: 4,  at: 3.85, cap: 'fresh plum tulips',ang: 0.020, fy: 0.50 },
];

function renderScene2Flipbook(ctx, imgs, dotPaper, t, stepIdx) {
  drawOpenDiaryBase(ctx, dotPaper);
  const localT = Math.max(0, t - 1.85);

  // LEFT PAGE: Stacked vintage Polaroid flipbook (each previous card subtly peeks beneath!)
  const stackCx = 568;
  const stackCy = 556;
  for (let i = 0; i < FLIP_SHOTS.length; i++) {
    const sh = FLIP_SHOTS[i];
    if (t < sh.at) break;
    const age = t - sh.at;
    const pop = easeOutSpring(norm(age, 0, 0.24));
    const dropY = (1 - easeOutQuart(norm(age, 0, 0.18))) * -36;
    const isTop = i === FLIP_SHOTS.length - 1 || t < FLIP_SHOTS[i + 1].at;
    // Draw only top 3 cards for clean stacked paper look
    if (i < FLIP_SHOTS.findIndex((s) => s.at > t) - 3 && !isTop) continue;

    ctx.save();
    ctx.translate(stackCx, stackCy + dropY);
    const sc = isTop ? lerp(0.94, 1.0, pop) : 0.99;
    ctx.scale(sc, sc);
    drawPolaroid(ctx, imgs[sh.idx], 0, 0, 496, 616, sh.ang, sh.cap, {
      pad: 22, botPad: 82, capSize: 38, fy: sh.fy,
      tape: i % 2 === 0 ? 'top' : 'cornerL',
      tapeAng: i % 2 === 0 ? -0.06 : 0,
    });
    ctx.restore();
  }

  // Cute tiny handwritten counter on bottom-left corner of left page
  const activeIdx = FLIP_SHOTS.reduce((acc, s, i) => (t >= s.at ? i : acc), 0);
  ctx.fillStyle = PAL.mauve;
  ctx.font = '500 26px CaveatM';
  ctx.textAlign = 'center';
  ctx.fillText(`memory  0${activeIdx + 1} / 06`, stackCx, 922);

  // RIGHT PAGE: Curated Scrapbook Spread — Hex Signpost Postage Stamp + Palette Dots + Handwritten Lines!
  const rx = 1046;

  // Handwritten header quote appearing gently line by line
  const lines = [
    { txt: 'welcome to my', at: 0.08, y: 270, size: 54, col: PAL.plumMid },
    { txt: 'little lavender', at: 0.36, y: 342, size: 78, col: PAL.plum, serif: true },
    { txt: 'corner of the internet', at: 0.66, y: 408, size: 48, col: PAL.plumMid },
  ];
  lines.forEach((ln) => {
    const a = easeOutCubic(norm(localT, ln.at, ln.at + 0.36));
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = ln.col;
    ctx.font = ln.serif ? `600 italic ${ln.size}px CormSI` : `600 ${ln.size}px CaveatS`;
    ctx.textAlign = 'left';
    ctx.fillText(ln.txt, rx, ln.y + (1 - a) * 12);
    ctx.restore();
  });

  // Hand-drawn notebook ruled underlines under handwritten note
  ctx.strokeStyle = 'rgba(155,123,191,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rx, 434); ctx.lineTo(1660, 434);
  ctx.stroke();

  // Photo 11 (Purple hex color signpost!) framed as a charming scalloped postage stamp!
  const stampPop = easeOutSpring(norm(localT, 0.45, 0.92));
  ctx.save();
  ctx.translate(1204, 650);
  ctx.scale(stampPop, stampPop);
  drawPostageStamp(ctx, imgs[11], 0, 0, 290, 312, -0.04, 'MY PALETTE', { bgColor: PAL.paper });
  ctx.restore();

  // Circular vintage postmark stamp overlapping edge of postage stamp!
  if (localT > 0.72) {
    ctx.save();
    ctx.globalAlpha = easeOutCubic(norm(localT, 0.72, 1.05)) * 0.55;
    ctx.translate(1344, 526);
    ctx.rotate(0.24);
    ctx.strokeStyle = PAL.lavender;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PAL.plumMid;
    ctx.font = '500 11px InterM';
    ctx.textAlign = 'center';
    ctx.fillText('COZY · VLOG', 0, -4);
    ctx.fillText('DIARY', 0, 12);
    ctx.restore();
  }

  // Right-side cute purple palette swatch card (5 circles popping in rhythmically!)
  const swX = 1435;
  ctx.fillStyle = PAL.mauve;
  ctx.font = '500 14px InterM';
  drawTracked(ctx, 'SHADES OF ME', swX, 558, 2.2, 'left');
  PAL.swatches.forEach((hex, idx) => {
    const sp = easeOutSpring(norm(localT, 0.85 + idx * 0.14, 1.15 + idx * 0.14));
    if (sp <= 0.01) return;
    const cy = 602 + idx * 52;
    ctx.save();
    ctx.translate(swX + 18, cy);
    ctx.scale(sp, sp);
    ctx.fillStyle = hex;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(62,36,82,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = clamp(sp);
    ctx.fillStyle = PAL.plumMid;
    ctx.font = '500 14px InterM';
    ctx.textBaseline = 'middle';
    ctx.fillText(hex, swX + 50, cy + 1);
    ctx.restore();
  });

  // Cute doodles around spread
  drawDoodleBow(ctx, 1628, 240, 0.92, PAL.lavender, stepIdx);
  drawSparkle(ctx, 1020, 232, 11, PAL.gold, stepIdx);
  drawSparkle(ctx, 1656, 862, 10, PAL.lavender, stepIdx + 3);
  drawLavenderSprig(ctx, 260, 242, 0.92, -0.45);
  ctx.textAlign = 'left';
}

// ============================================================================
// SCENE 3 (4.35..6.45s): GLIDING SCRAPBOOK MOODBOARD & ROTATING LAVENDER HAZE CD
// (Showcases ALL remaining photos: yarn 03, pumpkins 06, vintage chair 07, twilight girl 09, CD 12!)
// ============================================================================
function renderScene3Moodboard(ctx, imgs, dotPaper, t, stepIdx) {
  const localT = t - 4.35;
  ctx.drawImage(dotPaper, 0, 0);

  // Subtle top & bottom horizontal linen frame bars for cinematic 16:9 composition
  ctx.fillStyle = PAL.desk;
  ctx.fillRect(0, 0, W, 62);
  ctx.fillRect(0, H - 62, W, 62);
  ctx.strokeStyle = PAL.paperEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 62); ctx.lineTo(W, 62);
  ctx.moveTo(0, H - 62); ctx.lineTo(W, H - 62);
  ctx.stroke();

  // Gentle top ticker label
  ctx.fillStyle = PAL.mauve;
  ctx.font = '500 15px InterM';
  drawTracked(ctx, 'LITTLE THINGS I LOVE   ·   PURPLE ARCHIVE   ·   COZY STORIES', W / 2, 37, 2.8, 'center');

  // Smooth horizontal parallax drift across the 2.1s gallery showcase
  const drift = lerp(42, -48, easeInOutCubic(norm(localT, 0, 2.1)));

  // 1. Far-left: Fluffy Lilac Yarn (03) — crisp scalloped postage stamp
  const p1 = easeOutSpring(norm(localT, 0.05, 0.45));
  ctx.save();
  ctx.translate(238 + drift * 0.8, 355);
  ctx.scale(p1, p1);
  drawPostageStamp(ctx, imgs[3], 0, 0, 286, 336, -0.055, 'COZY KNITS', { bgColor: PAL.paper });
  ctx.restore();

  // 2. Bottom-left: Lavender Pumpkins & Basket (06) — Polaroid taped at corner
  const p2 = easeOutSpring(norm(localT, 0.16, 0.56));
  ctx.save();
  ctx.translate(455 + drift * 1.05, 725);
  ctx.scale(p2, p2);
  drawPolaroid(ctx, imgs[6], 0, 0, 352, 420, 0.045, 'autumn lavender', {
    pad: 16, botPad: 62, capSize: 30, tape: 'cornerR',
  });
  ctx.restore();

  // 3. CENTER HERO: Twilight Meadow Girl in Purple Tulle + Moon (09) — tall graceful arch frame!
  const p3 = easeOutQuart(norm(localT, 0.0, 0.48));
  ctx.save();
  ctx.translate(930 + drift * 0.5, 535 + (1 - p3) * 28);
  drawArchPhoto(ctx, imgs[9], 0, 0, 444, 650, 0, {
    pad: 18, fx: 0.5, fy: 0.36, zoom: 1.04 + localT * 0.025, tape: true, borderCol: PAL.gold,
  });
  ctx.restore();

  // Handwritten floating quote crossing lower-center arch gracefully
  const qa = easeOutCubic(norm(localT, 0.42, 0.85));
  ctx.save();
  ctx.globalAlpha = qa;
  ctx.fillStyle = PAL.plum;
  ctx.font = '600 italic 44px CormSI';
  ctx.textAlign = 'center';
  ctx.fillText('romanticizing every soft moment', 930 + drift * 0.4, 922);
  ctx.restore();

  // 4. Top-right: Vintage Lavender Chair + Mozartiana Book (07) — Polaroid
  const p4 = easeOutSpring(norm(localT, 0.22, 0.62));
  ctx.save();
  ctx.translate(1425 + drift * 1.0, 385);
  ctx.scale(p4, p4);
  drawPolaroid(ctx, imgs[7], 0, 0, 344, 418, -0.04, 'quiet afternoons', {
    pad: 16, botPad: 60, capSize: 30, tape: 'top',
  });
  ctx.restore();

  // 5. Bottom-right: Lavender Haze CD (12) — gently rotating inside a crisp circular vinyl cutout!
  const p5 = easeOutSpring(norm(localT, 0.30, 0.72));
  const cdX = 1585 + drift * 0.85;
  const cdY = 740;
  const cdR = 166;
  ctx.save();
  ctx.translate(cdX, cdY);
  ctx.scale(p5, p5);
  // Subtle flat offset
  ctx.fillStyle = PAL.flatOffset;
  ctx.beginPath(); ctx.arc(5, 6, cdR + 10, 0, Math.PI * 2); ctx.fill();
  // Crisp white ring frame
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.arc(0, 0, cdR + 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.paperEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rotating CD photo cropped onto the actual purple disc!
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, cdR, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(localT * 0.48);
  drawImageCover(ctx, imgs[12], -cdR, -cdR, cdR * 2, cdR * 2, 0.60, 0.72, 1.52);
  ctx.restore();

  // Tiny authentic CD spindle center ring
  ctx.fillStyle = PAL.paper;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.paperEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = PAL.plumMid;
  ctx.font = '500 26px CaveatM';
  ctx.textAlign = 'center';
  ctx.fillText('now playing ♪', 0, cdR + 38);
  ctx.restore();

  // Delicate floating doodles
  drawSparkle(ctx, 645, 220, 12, PAL.gold, stepIdx);
  drawSparkle(ctx, 1210, 825, 11, PAL.lavender, stepIdx + 2);
  drawLavenderSprig(ctx, 1785, 270, 1.0, 0.35);
  drawDoodleBow(ctx, 560, 215, 0.9, PAL.lavender, stepIdx + 1);
}

// ============================================================================
// SCENE 4 (6.45..10.00s): "DINU'S PURPLE DIARY" HERO PINBOARD TITLE REVEAL
// ============================================================================
function renderScene4Hero(ctx, imgs, dotPaper, t, stepIdx) {
  const localT = t - 6.45;
  ctx.drawImage(dotPaper, 0, 0);

  // Subtle decorative cream-linen outer border frame (gives crisp finished YouTube polish!)
  ctx.strokeStyle = '#DDD2E6';
  ctx.lineWidth = 2;
  roundRect(ctx, 36, 36, W - 72, H - 72, 14);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186,157,107,0.38)';
  ctx.lineWidth = 1;
  roundRect(ctx, 48, 48, W - 96, H - 96, 10);
  ctx.stroke();

  // 6 curated framing mini-Polaroids / stamps around the OUTER edges (huge airy space for title!)
  const float = (phase) => Math.sin(localT * 1.9 + phase) * 5;

  const frames = [
    // Left cluster
    { type: 'polaroid', img: 10, x: 256, y: 270, w: 248, h: 296, ang: -0.11, at: 0.18, cap: 'bunny ♡', tape: 'top' },
    { type: 'stamp',    img: 0,  x: 222, y: 585, w: 204, h: 238, ang: 0.08,  at: 0.33, cap: 'SWEET' },
    { type: 'polaroid', img: 8,  x: 318, y: 842, w: 236, h: 278, ang: -0.07, at: 0.48, cap: 'petal walks', tape: 'cornerR' },
    // Right cluster
    { type: 'arch',     img: 9,  x: 1662, y: 292, w: 232, h: 318, ang: 0.09, at: 0.60, tape: true },
    { type: 'polaroid', img: 2,  x: 1712, y: 632, w: 228, h: 272, ang: -0.09,at: 0.72, cap: 'cozy', tape: 'cornerL' },
    { type: 'stamp',    img: 4,  x: 1585, y: 865, w: 204, h: 236, ang: 0.06, at: 0.84, cap: 'BLOOMS' },
  ];

  frames.forEach((fr, i) => {
    const sp = easeOutSpring(norm(localT, fr.at, fr.at + 0.42));
    if (sp <= 0.01) return;
    ctx.save();
    ctx.translate(fr.x, fr.y + float(i * 1.4));
    ctx.scale(sp, sp);
    if (fr.type === 'polaroid') {
      drawPolaroid(ctx, imgs[fr.img], 0, 0, fr.w, fr.h, fr.ang, fr.cap, {
        pad: 12, botPad: 44, capSize: 23, tape: fr.tape,
      });
    } else if (fr.type === 'stamp') {
      drawPostageStamp(ctx, imgs[fr.img], 0, 0, fr.w, fr.h, fr.ang, fr.cap, { bgColor: PAL.paper });
    } else {
      drawArchPhoto(ctx, imgs[fr.img], 0, 0, fr.w, fr.h, fr.ang, {
        pad: 10, fy: 0.34, tape: fr.tape, borderCol: PAL.gold,
      });
    }
    ctx.restore();
  });

  // CENTERPIECE TITLE LOCKUP (Pure, clean, luminous paper typography — ZERO glow, ZERO heavy shadow!)
  const bowIn = easeOutSpring(norm(localT, 0.16, 0.56));
  if (bowIn > 0.01) {
    drawDoodleBow(ctx, W / 2, 272, 1.35 * bowIn, PAL.lavender, stepIdx);
  }

  // Eyebrow: WELCOME TO
  const eyeA = easeOutCubic(norm(localT, 0.28, 0.68));
  ctx.save();
  ctx.globalAlpha = eyeA;
  ctx.fillStyle = PAL.mauve;
  ctx.font = '500 22px CormM';
  drawTracked(ctx, 'WELCOME  TO', W / 2, 360 + (1 - eyeA) * 10, 7.5, 'center');
  ctx.restore();

  // Handwritten script: "Dinu's"
  const dinuIn = easeOutQuart(norm(localT, 0.45, 0.95));
  ctx.save();
  ctx.globalAlpha = dinuIn;
  ctx.fillStyle = PAL.lavender;
  ctx.font = '700 132px CaveatB';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("Dinu's", W / 2 - 12, 466 + (1 - dinuIn) * 18);
  ctx.restore();

  // Hero Editorial Serif Italic: "Purple Diary"
  const titleIn = easeOutQuart(norm(localT, 0.66, 1.22));
  ctx.save();
  ctx.globalAlpha = titleIn;
  ctx.fillStyle = PAL.plum;
  ctx.font = '600 italic 156px CormSI';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Purple Diary', W / 2, 594 + (1 - titleIn) * 20);
  ctx.restore();

  // Hand-drawn delicate curved swoosh underline drawing smoothly left -> right!
  const lineP = easeOutCubic(norm(localT, 1.05, 1.62));
  if (lineP > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(W / 2 - 330, 640, 660 * lineP, 60);
    ctx.clip();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 310, 668);
    ctx.quadraticCurveTo(W / 2, 690, W / 2 + 310, 662);
    ctx.stroke();
    ctx.restore();
  }

  // Soft subtitle
  const subA = easeOutCubic(norm(localT, 1.25, 1.72));
  ctx.save();
  ctx.globalAlpha = subA;
  ctx.fillStyle = PAL.plumMid;
  ctx.font = '400 28px CormR';
  drawTracked(ctx, 'cozy vlogs   ·   daily stories   ·   soft moments', W / 2, 742 + (1 - subA) * 8, 2.6, 'center');
  ctx.restore();

  // Tiny cute 5-dot purple palette flourish below subtitle
  PAL.swatches.forEach((hex, idx) => {
    const dp = easeOutSpring(norm(localT, 1.48 + idx * 0.06, 1.76 + idx * 0.06));
    if (dp <= 0.01) return;
    const dx = W / 2 - 56 + idx * 28;
    ctx.save();
    ctx.translate(dx, 796);
    ctx.scale(dp, dp);
    ctx.fillStyle = hex;
    ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  // Cute minimal flat pill tag: "new entry loading..."
  const pillIn = easeOutSpring(norm(localT, 1.85, 2.25));
  if (pillIn > 0.01) {
    ctx.save();
    ctx.translate(W / 2, 872);
    ctx.scale(pillIn, pillIn);
    ctx.fillStyle = '#F2ECF7';
    ctx.strokeStyle = '#DDD0E8';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -158, -24, 316, 48, 24);
    ctx.fill();
    ctx.stroke();

    drawTinyHeart(ctx, -118, 4, 0.72, PAL.lavender);
    ctx.fillStyle = PAL.plumMid;
    ctx.font = '500 26px CaveatM';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const dots = '.'.repeat(1 + (Math.floor(localT * 3.2) % 3));
    ctx.fillText(`new entry loading${dots}`, 10, 1);
    ctx.restore();
  }

  // Delicate floating sparkles & pressed lavender flanking the title
  const spA = easeOutCubic(norm(localT, 0.9, 1.35));
  ctx.save();
  ctx.globalAlpha = spA;
  drawSparkle(ctx, W / 2 - 224, 424, 12, PAL.gold, stepIdx);
  drawSparkle(ctx, W / 2 + 216, 444, 10, PAL.lavender, stepIdx + 2);
  drawSparkle(ctx, W / 2 + 372, 628, 11, PAL.gold, stepIdx + 4);
  drawSparkle(ctx, W / 2 - 386, 616, 9, PAL.lavender, stepIdx + 1);
  drawLavenderSprig(ctx, 520, 210, 0.85, -0.55);
  drawLavenderSprig(ctx, 1396, 868, 0.88, 0.52);
  ctx.restore();

  ctx.textAlign = 'left';
}

// ============================================================================
// MAIN COMPOSITOR WITH TACTILE WASHI-TAPE / PAPER PAGE TRANSITIONS
// ============================================================================
function renderFrame(ctx, offCtx, offCanvas, imgs, dotPaper, frameIdx) {
  const t = frameIdx / FPS;
  const stepIdx = Math.floor(frameIdx / 4); // ~7.5fps charming stop-motion doodle wobble!

  if (t < 1.85) {
    renderScene1Cover(ctx, imgs, dotPaper, t, stepIdx);
  } else if (t < 4.35) {
    renderScene2Flipbook(ctx, imgs, dotPaper, t, stepIdx);
  } else if (t < 4.72) {
    // Tactile horizontal washi-tape & paper slide transition (Scene 2 -> Scene 3)
    const p = easeInOutCubic(norm(t, 4.35, 4.72));
    renderScene2Flipbook(ctx, imgs, dotPaper, t, stepIdx);
    offCtx.clearRect(0, 0, W, H);
    renderScene3Moodboard(offCtx, imgs, dotPaper, t, stepIdx);
    const wx = lerp(W, 0, p);
    ctx.drawImage(offCanvas, wx, 0);
    // Decorative pastel washi ribbon leading the paper edge!
    ctx.fillStyle = '#DDD0EC';
    ctx.fillRect(wx - 22, 0, 24, H);
  } else if (t < 6.45) {
    renderScene3Moodboard(ctx, imgs, dotPaper, t, stepIdx);
  } else if (t < 6.82) {
    // Soft upward paper page turn (Scene 3 -> Scene 4 Hero Title)
    const p = easeInOutCubic(norm(t, 6.45, 6.82));
    renderScene3Moodboard(ctx, imgs, dotPaper, t, stepIdx);
    offCtx.clearRect(0, 0, W, H);
    renderScene4Hero(offCtx, imgs, dotPaper, t, stepIdx);
    const wy = lerp(H, 0, p);
    ctx.drawImage(offCanvas, 0, wy);
    ctx.fillStyle = '#E5DAF0';
    ctx.fillRect(0, wy - 18, W, 20);
  } else {
    renderScene4Hero(ctx, imgs, dotPaper, t, stepIdx);
  }

  // Gentle cream fade-in (0.00..0.28s) and clean cream fade-out (9.42..10.00s) for easy YouTube editing!
  if (t < 0.28) {
    ctx.fillStyle = `rgba(250,247,244,${(1 - easeOutCubic(t / 0.28)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  } else if (t > 9.42) {
    ctx.fillStyle = `rgba(250,247,244,${easeInOutCubic(norm(t, 9.42, 10.0)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

async function main() {
  const tStart = Date.now();
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

  console.log('Loading 13 lavender aesthetic photos...');
  const imgs = await Promise.all(PHOTO_FILES.map((p) => loadImage(p)));
  const dotPaper = buildDotPaperCache();

  const encoder = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
    '-i', AUDIO_WAV,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level:v', '4.1',
    '-pix_fmt', 'yuv420p', '-crf', '18', '-maxrate', '6000k', '-bufsize', '12000k',
    '-g', String(FPS * 2), '-keyint_min', String(FPS), '-sc_threshold', '40', '-bf', '2',
    '-vsync', 'passthrough',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', '-shortest',
    OUT_MP4,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  encoder.stdin.setMaxListeners(0);

  const waitDrain = () => new Promise((resolve, reject) => {
    const onDrain = () => { encoder.stdin.removeListener('error', onErr); resolve(); };
    const onErr = (err) => { encoder.stdin.removeListener('drain', onDrain); reject(err); };
    encoder.stdin.once('drain', onDrain);
    encoder.stdin.once('error', onErr);
  });

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const offCanvas = createCanvas(W, H);
  const offCtx = offCanvas.getContext('2d');

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    renderFrame(ctx, offCtx, offCanvas, imgs, dotPaper, f);
    const px = ctx.getImageData(0, 0, W, H).data;
    const ok = encoder.stdin.write(Buffer.from(px.buffer, px.byteOffset, FRAME_BYTES));
    if (!ok) await waitDrain();
    if ((f + 1) % 60 === 0 || f === TOTAL_FRAMES - 1) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      console.log(`Rendered ${f + 1}/${TOTAL_FRAMES} (${Math.round(((f + 1) / TOTAL_FRAMES) * 100)}%) in ${el}s`);
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)));
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`DONE -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames @ ${FPS}fps, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => { console.error(err); process.exit(1); });
