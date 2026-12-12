#!/usr/bin/env node
/**
 * WHY YOUR PHONE SHOWS ADS WITHOUT LISTENING — CLEAN FLAT 2D MOTION GRAPHICS (1080×1920 @ 24fps)
 * 1,992 frames (83.000s exact, synced word-for-word to ads_b771ee78.mp3)
 *
 * Strict Style Rules:
 *   - 100% FLAT 2D TYPOGRAPHY (NO 3D text, NO layered bevel extrusions)
 *   - ZERO star glints or sparkles on text/captions
 *   - Sunlit Crisp Paper (#FAFBFD -> #F2F4F8 -> #E9EDF4) + Midnight Slate (#0B111E -> #141E30)
 *   - Electric Indigo-Cobalt (#4F46E5 -> #2563EB) + Obsidian Ink (#111318) + Coral Crimson (#E11D48)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1992; // 83.000s exact
const BENCH_ONLY = process.argv.includes('--bench');

const AUDIO_WAV = 'tmp_ads/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_ads_final.mp4';

// ============================================================================
// COLOR SYSTEM
// ============================================================================
const COL = {
  bgTop: '#FAFBFD',
  bgMid: '#F2F4F8',
  bgBot: '#E9EDF4',

  darkTop: '#0B111E',
  darkBot: '#141E30',

  ink: '#111318',
  slate: '#334155',
  inkSoft: '#525C6E',
  inkMute: '#8B95A8',
  white: '#FFFFFF',

  indigo: '#4F46E5',
  indigoLight: '#6366F1',
  cobalt: '#2563EB',
  sky: '#38BDF8',

  coral: '#E11D48',
  coralDark: '#9F1239',

  emerald: '#0D9488',
};

// ============================================================================
// FONTS (Inter + Noto Serif Display Italic)
// ============================================================================
const FONT_FILES = [
  ['node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'InterRegular'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemiBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtraBold'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-Italic.ttf', 'SerifItalic'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', 'SerifBoldItalic'],
];
for (const [fp, alias] of FONT_FILES) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, alias);
}

// ============================================================================
// EASING & GEOMETRY HELPERS
// ============================================================================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, t0, t1) => clamp((t - t0) / Math.max(1e-6, t1 - t0));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeOutExpo = (x) => {
  const c = clamp(x);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
const easeInOutCubic = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const easeInOutQuart = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};
const springSettle = (x) => {
  const t = clamp(x);
  if (t === 0 || t === 1) return t;
  return 1 - Math.exp(-8.5 * t) * (Math.cos(6.2 * t) + 0.55 * Math.sin(6.2 * t));
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeToneGrad(ctx, tone, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (tone === 'coral') {
    g.addColorStop(0, '#F43F5E');
    g.addColorStop(1, COL.coralDark);
  } else if (tone === 'indigo') {
    g.addColorStop(0, COL.indigoLight);
    g.addColorStop(1, COL.cobalt);
  } else if (tone === 'emerald') {
    g.addColorStop(0, '#14B8A6');
    g.addColorStop(1, '#0F766E');
  } else {
    g.addColorStop(0, '#1E2430');
    g.addColorStop(1, COL.ink);
  }
  return g;
}

// ============================================================================
// PRE-RENDERED BACKDROPS + RADIAL FADED MICRO-GRID HALO
// ============================================================================
function buildSunlitBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, COL.bgTop);
  g.addColorStop(0.55, COL.bgMid);
  g.addColorStop(1, COL.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W * 0.5, H * 0.48);
  ctx.rotate(-0.62);
  const bands = [
    [-920, 290, 'rgba(15, 23, 42, 0.030)'],
    [-460, 260, 'rgba(255, 255, 255, 0.72)'],
    [-40, 210, 'rgba(15, 23, 42, 0.026)'],
    [320, 310, 'rgba(255, 255, 255, 0.62)'],
    [760, 300, 'rgba(15, 23, 42, 0.030)'],
  ];
  for (const [y, h, col] of bands) {
    const bg = ctx.createLinearGradient(0, y - 120, 0, y + h + 120);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(0.32, col);
    bg.addColorStop(0.68, col);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-1500, y - 120, 3000, h + 240);
  }
  ctx.restore();

  const rng = mulberry32(20261212);
  const tile = createCanvas(256, 256);
  const tctx = tile.getContext('2d');
  const td = tctx.createImageData(256, 256);
  for (let i = 0; i < td.data.length; i += 4) {
    const v = 128 + (rng() - 0.5) * 20;
    td.data[i] = v;
    td.data[i + 1] = v;
    td.data[i + 2] = v;
    td.data[i + 3] = 6;
  }
  tctx.putImageData(td, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}

function buildNightBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.darkTop);
  g.addColorStop(1, COL.darkBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return cv;
}

const microGridHalo = (() => {
  const size = 760;
  const step = 48;
  const cv = createCanvas(size, size);
  const gctx = cv.getContext('2d');
  gctx.strokeStyle = 'rgba(17, 19, 24, 0.08)';
  gctx.lineWidth = 1.2;
  gctx.beginPath();
  for (let p = step * 0.5; p < size; p += step) {
    gctx.moveTo(p, 0);
    gctx.lineTo(p, size);
    gctx.moveTo(0, p);
    gctx.lineTo(size, p);
  }
  gctx.stroke();

  gctx.globalCompositeOperation = 'destination-in';
  const rad = gctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.49);
  rad.addColorStop(0, 'rgba(0,0,0,1)');
  rad.addColorStop(0.62, 'rgba(0,0,0,0.40)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = rad;
  gctx.fillRect(0, 0, size, size);
  return cv;
})();

// ============================================================================
// FLAT 2D TYPOGRAPHY HELPERS (ZERO 3D EXTRUSION, ZERO STAR GLINTS)
// ============================================================================
function measureTight(ctx, text, tracking) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

function drawTight(ctx, text, x, y, opts = {}) {
  const {
    font = '800 72px InterExtraBold',
    tracking = -2.0,
    align = 'center',
    color = COL.ink,
    alpha = 1,
    scale = 1,
    dx = 0,
    dy = 0,
  } = opts;
  if (alpha <= 0.005) return 0;

  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.translate(x + dx, y + dy);
  if (scale !== 1) ctx.scale(scale, scale);

  ctx.fillStyle = color;
  const tw = measureTight(ctx, text, tracking);
  let cx = -tw * 0.5;
  if (align === 'left') cx = 0;
  if (align === 'right') cx = -tw;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cx, 0);
    cx += ctx.measureText(text[i]).width + tracking;
  }
  ctx.restore();
  return tw;
}

function drawMaskedText(ctx, text, x, y, progress, opts = {}) {
  const p = easeOutQuart(clamp(progress));
  if (p <= 0.005) return;
  const bandH = opts.bandH || 110;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y - bandH * 0.55, W, bandH * 1.10);
  ctx.clip();
  drawTight(ctx, text, x, y, {
    ...opts,
    alpha: (opts.alpha ?? 1) * clamp(p * 1.5),
    dy: (opts.dy ?? 0) + (1 - p) * bandH * 0.68,
  });
  ctx.restore();
}

function drawFlatHeroText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const { tracking = -fontSize * 0.045, color = COL.ink, alpha = 1, bandH = fontSize * 1.35 } = opts;
  const p = easeOutQuart(clamp(progress));
  if (p <= 0.005 || alpha <= 0.005) return;
  const sc = lerp(0.95, 1.0, p);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, cy - bandH * 0.55, W, bandH * 1.1);
  ctx.clip();
  drawTight(ctx, text, cx, cy, {
    font: `800 ${fontSize}px InterExtraBold`,
    tracking,
    color,
    alpha: alpha * clamp(p * 1.6),
    scale: sc,
    dy: (1 - p) * bandH * 0.48,
  });
  ctx.restore();
}

function drawRibbonText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const {
    padX = 28,
    padY = 12,
    tracking = -fontSize * 0.04,
    onLight = true,
    alpha = 1,
    tone = 'indigo', // 'indigo' | 'coral' | 'emerald' | 'ink'
  } = opts;
  const p = clamp(progress);
  if (p <= 0.01 || alpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = `800 ${fontSize}px InterExtraBold`;
  const tw = measureTight(ctx, text, tracking);
  const bw = tw + padX * 2;
  const bh = fontSize * 1.06 + padY * 2;
  const x0 = cx - bw * 0.5;
  const y0 = cy - bh * 0.5;
  const sweep = easeOutExpo(p);

  ctx.save();
  ctx.shadowColor = onLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = onLight ? 20 : 18;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = makeToneGrad(ctx, tone, x0, y0, x0 + bw, y0 + bh);
  ctx.beginPath();
  ctx.roundRect(x0, y0, bw * sweep, bh, 14);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 - 2, y0 - 8, bw * sweep + 4, bh + 16);
  ctx.clip();
  drawTight(ctx, text, cx, cy + fontSize * 0.02, {
    font: `800 ${fontSize}px InterExtraBold`,
    tracking,
    color: COL.white,
    alpha: clamp((p - 0.08) * 3.0),
  });
  ctx.restore();
  ctx.restore();
}

// ============================================================================
// CLEAN VECTOR ICONS (MIC, SNEAKER, PHONE, WIFI)
// ============================================================================
function drawMicIcon(ctx, cx, cy, scale, color = COL.ink, slashP = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Capsule
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-28, -74, 56, 94, 28);
  ctx.fill();

  // Cradle arc & stand
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -10, 48, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(0, 74);
  ctx.moveTo(-34, 74);
  ctx.lineTo(34, 74);
  ctx.stroke();

  if (slashP > 0.01) {
    const p = easeOutExpo(slashP);
    ctx.strokeStyle = COL.coral;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-74, -74);
    ctx.lineTo(lerp(-74, 74, p), lerp(-74, 74, p));
    ctx.stroke();
  }
  ctx.restore();
}

function drawSneakerIcon(ctx, cx, cy, scale, accent = COL.indigo) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Clean minimalist 2D sneaker silhouette
  ctx.fillStyle = COL.white;
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-115, 28);
  ctx.lineTo(-105, -24);
  ctx.lineTo(-55, -26);
  ctx.lineTo(-28, -60);
  ctx.lineTo(24, -14);
  ctx.quadraticCurveTo(85, -8, 120, 14);
  ctx.quadraticCurveTo(126, 36, 108, 42);
  ctx.lineTo(-106, 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent stripe
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(-72, 6, 132, 16, 8);
  ctx.fill();

  // Midsole line
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-112, 26);
  ctx.lineTo(114, 26);
  ctx.stroke();
  ctx.restore();
}

function drawPhoneOutline(ctx, cx, cy, w, h, dark = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = dark ? 'rgba(0,0,0,0.45)' : 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = dark ? '#1E293B' : COL.white;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 42);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : COL.ink;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Top speaker pill
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.28)' : 'rgba(17,19,24,0.16)';
  ctx.beginPath();
  ctx.roundRect(-42, -h * 0.5 + 22, 84, 10, 5);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// ACT 1 (0.00..6.55s) — NOT LISTENING -> WAY CREEPIER
// ============================================================================
function renderAct1(ctx, sunlitBg, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(t, 0.08, 0.65));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (t < 3.05) {
    const out = 1 - easeOutCubic(norm(t, 2.75, 3.05));
    drawMaskedText(ctx, 'Your phone is', W * 0.5, 370, norm(t, 0.06, 0.45), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: out,
      bandH: 74,
    });
    drawRibbonText(ctx, 'NOT secretly listening', W * 0.5, 472, 58, norm(t, 0.85, 1.45), {
      padX: 30,
      padY: 12,
      tone: 'coral',
      alpha: out,
    });
  } else {
    drawMaskedText(ctx, 'What it is actually doing is', W * 0.5, 370, norm(t, 3.15, 3.65), {
      font: '600 40px InterSemiBold',
      tracking: -0.9,
      color: COL.inkSoft,
      bandH: 72,
    });
    drawFlatHeroText(ctx, 'WAY CREEPIER', W * 0.5, 474, 86, norm(t, 4.65, 5.30), {
      color: COL.indigo,
    });
  }

  // Circle Badge morphing from Slashed Mic -> Algorithmic Radar Eye
  const cx = W * 0.5;
  const cy = 960;
  const enter = springSettle(norm(t, 0.15, 0.80));
  const morphEye = easeInOutCubic(norm(t, 3.55, 4.45));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(enter, enter);

  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.arc(0, 0, 196, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = morphEye > 0.5 ? COL.indigo : COL.ink;
  ctx.lineWidth = 6;
  ctx.stroke();

  if (morphEye < 0.55) {
    ctx.save();
    ctx.globalAlpha = 1 - norm(morphEye, 0.15, 0.55);
    drawMicIcon(ctx, 0, 0, 1.45, COL.ink, norm(t, 1.05, 1.65));
    ctx.restore();
  }
  if (morphEye > 0.30) {
    const ep = norm(morphEye, 0.30, 1.0);
    ctx.save();
    ctx.globalAlpha = ep;
    // Sleek tracking eye + pulsing iris
    ctx.strokeStyle = COL.indigo;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-125, 0);
    ctx.quadraticCurveTo(0, -96 * ep, 125, 0);
    ctx.quadraticCurveTo(0, 96 * ep, -125, 0);
    ctx.stroke();

    ctx.fillStyle = COL.indigo;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * ep, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(14, -14, 14 * ep, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// ACT 2 (6.55..19.15s) — SNEAKER SCENARIO -> NEVER SEARCHED -> 1 HR LATER AD
// ============================================================================
function renderAct2(ctx, sunlitBg, t) {
  const lt = t - 6.55;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  // Sub-beat 2A (lt 0..3.75s): Mention shoes to a friend
  if (lt < 3.75) {
    const out = 1 - easeOutCubic(norm(lt, 3.48, 3.75));
    drawMaskedText(ctx, 'You mention a new pair of', W * 0.5, 350, norm(lt, 0.25, 0.70), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'shoes to a friend', W * 0.5, 446, 62, norm(lt, 1.75, 2.35), {
      padX: 30,
      padY: 12,
      tone: 'indigo',
      alpha: out,
    });

    const sc = springSettle(norm(lt, 0.85, 1.65));
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(W * 0.5, 960);
    ctx.scale(sc, sc);
    drawSneakerIcon(ctx, 0, 0, 1.85, COL.indigo);
    // Sound wave arcs (spoken out loud)
    for (let k = 1; k <= 3; k++) {
      const a = 0.5 + 0.5 * Math.sin(lt * 8 - k);
      ctx.strokeStyle = `rgba(79, 70, 229, ${0.45 * a})`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 220 + k * 42, -0.35, 0.35);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Sub-beat 2B (lt 3.75..6.15s): Never typed, never searched
  if (lt < 6.15) {
    const out = 1 - easeOutCubic(norm(lt, 5.88, 6.15));
    drawMaskedText(ctx, 'You never type it', W * 0.5, 360, norm(lt, 3.80, 4.25), {
      font: '700 48px InterBold',
      tracking: -1.2,
      color: COL.ink,
      alpha: out,
      bandH: 76,
    });
    drawTight(ctx, 'You never search it', W * 0.5, 446, {
      font: 'italic 700 44px SerifBoldItalic',
      color: COL.coral,
      alpha: easeOutCubic(norm(lt, 4.65, 5.15)) * out,
    });

    // Empty Search Bar + Clean Cross
    const bw = 680;
    const bh = 112;
    const cx = W * 0.5;
    const cy = 940;
    ctx.save();
    ctx.globalAlpha = out;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.roundRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh, 56);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = COL.ink;
    ctx.lineWidth = 5;
    ctx.stroke();

    drawTight(ctx, 'Search history: 0 results', cx, cy, {
      font: '600 32px InterSemiBold',
      tracking: -0.6,
      color: COL.inkMute,
    });
    ctx.restore();
    return;
  }

  // Sub-beat 2C (lt 6.15..12.60s): 1 hour later -> Exact pair pops up -> Blame mic
  const blame = lt > 10.20;
  if (!blame) {
    drawMaskedText(ctx, 'An hour later', W * 0.5, 340, norm(lt, 6.20, 6.65), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 72,
    });
    drawRibbonText(ctx, 'exact same shoes in feed', W * 0.5, 436, 54, norm(lt, 7.35, 7.95), {
      padX: 28,
      padY: 12,
      tone: 'indigo',
    });
  } else {
    drawMaskedText(ctx, 'Naturally, you blame', W * 0.5, 340, norm(lt, 10.25, 10.70), {
      font: '600 44px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      bandH: 72,
    });
    drawRibbonText(ctx, 'the microphone', W * 0.5, 436, 62, norm(lt, 10.85, 11.45), {
      padX: 30,
      padY: 12,
      tone: 'coral',
    });
  }

  // Minimalist Phone Feed Card popping up
  const cx = W * 0.5;
  const cy = 980;
  drawPhoneOutline(ctx, cx, cy, 440, 740, false);

  const adPop = springSettle(norm(lt, 7.45, 8.20));
  if (adPop > 0.01) {
    ctx.save();
    ctx.translate(cx, cy - 20);
    ctx.scale(adPop, adPop);
    ctx.fillStyle = '#EEF2FF';
    ctx.beginPath();
    ctx.roundRect(-176, -180, 352, 340, 28);
    ctx.fill();
    drawSneakerIcon(ctx, 0, -25, 1.05, COL.indigo);
    drawTight(ctx, 'SPONSORED AD', 0, 112, {
      font: '800 24px InterExtraBold',
      tracking: 1.5,
      color: COL.indigo,
    });
    ctx.restore();
  }

  if (blame) {
    const mp = springSettle(norm(lt, 10.45, 11.10));
    ctx.save();
    ctx.translate(cx + 165, cy - 310);
    ctx.scale(mp, mp);
    ctx.fillStyle = COL.coral;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    drawMicIcon(ctx, 0, 0, 0.45, COL.white, 0);
    ctx.restore();
  }
}

// ============================================================================
// ACT 3 (19.15..27.80s) — 24/7 RECORDING BURNS BATTERY & DATA -> CAUGHT IN A DAY
// ============================================================================
function renderAct3(ctx, sunlitBg, t) {
  const lt = t - 19.15;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (lt < 5.90) {
    drawMaskedText(ctx, 'Recording millions 24/7', W * 0.5, 340, norm(lt, 0.15, 0.65), {
      font: '700 46px InterBold',
      tracking: -1.3,
      color: COL.ink,
      bandH: 74,
    });
    drawRibbonText(ctx, 'burns battery & data fast', W * 0.5, 440, 56, norm(lt, 2.25, 2.95), {
      padX: 28,
      padY: 12,
      tone: 'coral',
    });

    // Two Clean Draining Bars: Battery & Mobile Data
    const drain = easeInOutCubic(norm(lt, 1.80, 4.90));
    const drawMeter = (label, cy, pct) => {
      const bx = 210;
      const bw = W - 420;
      drawTight(ctx, label, bx, cy - 52, {
        font: '700 32px InterBold',
        align: 'left',
        color: COL.ink,
      });
      drawTight(ctx, `${Math.round(pct * 100)}%`, bx + bw, cy - 52, {
        font: '800 34px InterExtraBold',
        align: 'right',
        color: pct < 0.35 ? COL.coral : COL.indigo,
      });
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(bx, cy, bw, 46, 23);
      ctx.fill();
      ctx.fillStyle = pct < 0.35 ? COL.coral : COL.indigo;
      ctx.beginPath();
      ctx.roundRect(bx, cy, Math.max(46, bw * pct), 46, 23);
      ctx.fill();
    };
    drawMeter('BATTERY LEVEL', 820, lerp(0.92, 0.08, drain));
    drawMeter('CELLULAR DATA CAP', 1050, lerp(0.88, 0.04, drain));
    return;
  }

  // Caught in a day
  drawMaskedText(ctx, 'Security experts would', W * 0.5, 360, norm(lt, 5.95, 6.45), {
    font: 'italic 700 46px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 74,
  });
  drawRibbonText(ctx, 'catch it in a day', W * 0.5, 458, 66, norm(lt, 6.65, 7.25), {
    padX: 30,
    padY: 12,
    tone: 'indigo',
  });

  // Clean Vector Security Shield
  const sc = springSettle(norm(lt, 6.00, 6.75));
  ctx.save();
  ctx.translate(W * 0.5, 960);
  ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(79, 70, 229, 0.22)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = makeToneGrad(ctx, 'indigo', -140, -180, 140, 180);
  ctx.beginPath();
  ctx.moveTo(0, -185);
  ctx.lineTo(155, -125);
  ctx.lineTo(155, 20);
  ctx.quadraticCurveTo(155, 135, 0, 195);
  ctx.quadraticCurveTo(-155, 135, -155, 20);
  ctx.lineTo(-155, -125);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';

  drawTight(ctx, '24h', 0, 0, {
    font: '800 84px InterExtraBold',
    tracking: -2.5,
    color: COL.white,
  });
  ctx.restore();
}

// ============================================================================
// ACT 4 (27.80..34.50s) — DO NOT NEED YOUR MIC -> 3 INVISIBLE TRICKS
// ============================================================================
function renderAct4(ctx, sunlitBg, t) {
  const lt = t - 27.80;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (lt < 3.45) {
    const out = 1 - easeOutCubic(norm(lt, 3.18, 3.45));
    drawMaskedText(ctx, 'Ad companies do not need', W * 0.5, 360, norm(lt, 0.15, 0.65), {
      font: '600 44px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawFlatHeroText(ctx, 'YOUR MIC', W * 0.5, 466, 92, norm(lt, 1.35, 1.95), {
      color: COL.coral,
      alpha: out,
    });

    ctx.save();
    ctx.globalAlpha = out;
    drawMicIcon(ctx, W * 0.5, 960, 1.55, COL.inkMute, norm(lt, 1.45, 2.15));
    ctx.restore();
    return;
  }

  // Three Invisible Tricks Staggered Pillars
  drawMaskedText(ctx, 'They use instead', W * 0.5, 340, norm(lt, 3.55, 4.00), {
    font: 'italic 700 46px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 72,
  });
  drawRibbonText(ctx, '3 invisible tricks', W * 0.5, 438, 66, norm(lt, 4.05, 4.65), {
    padX: 32,
    padY: 12,
    tone: 'indigo',
  });

  const labels = [
    ['01', 'Proximity'],
    ['02', 'Scroll'],
    ['03', 'Your Brain'],
  ];
  for (let i = 0; i < 3; i++) {
    const p = springSettle(norm(lt, 4.10 + i * 0.28, 4.75 + i * 0.28));
    if (p <= 0.01) continue;
    const x = W * 0.5 + (i - 1) * 280;
    const y = 940;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p, p);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = COL.indigo;
    ctx.lineWidth = 5;
    ctx.stroke();

    drawTight(ctx, labels[i][0], 0, -14, {
      font: '800 54px InterExtraBold',
      color: COL.indigo,
    });
    drawTight(ctx, labels[i][1], 0, 40, {
      font: '600 24px InterSemiBold',
      color: COL.inkSoft,
    });
    ctx.restore();
  }
}

// ============================================================================
// ACT 5 (34.50..50.15s) — DARK NIGHT TECH BEAT: TRICK #1 PROXIMITY TRACKING
// ============================================================================
function renderAct5(ctx, nightBg, t) {
  const lt = t - 34.50;
  ctx.drawImage(nightBg, 0, 0);

  if (lt < 2.55) {
    drawMaskedText(ctx, 'FIRST TRICK', W * 0.5, 360, norm(lt, 0.15, 0.55), {
      font: '800 32px InterExtraBold',
      tracking: 3.0,
      color: COL.sky,
      bandH: 60,
    });
    drawRibbonText(ctx, 'Proximity tracking', W * 0.5, 456, 62, norm(lt, 0.70, 1.30), {
      padX: 30,
      padY: 12,
      onLight: false,
      tone: 'indigo',
    });
  } else if (lt < 9.25) {
    drawMaskedText(ctx, 'Same table · Same Wi-Fi', W * 0.5, 340, norm(lt, 2.65, 3.15), {
      font: '700 44px InterBold',
      tracking: -1.1,
      color: COL.white,
      bandH: 72,
    });
    drawRibbonText(ctx, 'Apps link your phones', W * 0.5, 438, 56, norm(lt, 6.80, 7.45), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'indigo',
    });
  } else {
    drawMaskedText(ctx, 'Your friend searched shoes', W * 0.5, 340, norm(lt, 9.35, 9.85), {
      font: '600 42px InterSemiBold',
      tracking: -0.9,
      color: 'rgba(255,255,255,0.84)',
      bandH: 72,
    });
    drawRibbonText(ctx, 'Ad sent to YOU too', W * 0.5, 438, 60, norm(lt, 12.50, 13.15), {
      padX: 30,
      padY: 12,
      onLight: false,
      tone: 'coral',
    });
  }

  // Two Phones Side-by-Side Linked by Wi-Fi Arcs
  const yPhone = 1020;
  const xYou = W * 0.5 - 245;
  const xFriend = W * 0.5 + 245;

  // Pulsing Wi-Fi Node Centered Above Phones
  const wifiP = easeOutCubic(norm(lt, 2.50, 3.50));
  if (wifiP > 0.01) {
    ctx.save();
    ctx.globalAlpha = wifiP;
    for (let k = 1; k <= 3; k++) {
      const pulse = 0.5 + 0.5 * Math.sin(lt * 5 - k * 0.8);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.25 + 0.45 * pulse})`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(W * 0.5, 730, 32 * k, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
    ctx.fillStyle = COL.sky;
    ctx.beginPath();
    ctx.arc(W * 0.5, 730, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPhoneOutline(ctx, xYou, yPhone, 280, 480, true);
  drawPhoneOutline(ctx, xFriend, yPhone, 280, 480, true);
  drawTight(ctx, 'YOU', xYou, yPhone + 290, {
    font: '800 30px InterExtraBold',
    tracking: 1.5,
    color: COL.white,
  });
  drawTight(ctx, 'FRIEND', xFriend, yPhone + 290, {
    font: '800 30px InterExtraBold',
    tracking: 1.5,
    color: COL.sky,
  });

  // Animated Dashed Link Connecting Phones (lt > 6.8s)
  const linkP = easeOutExpo(norm(lt, 6.85, 7.65));
  if (linkP > 0.01) {
    ctx.save();
    ctx.strokeStyle = COL.indigoLight;
    ctx.lineWidth = 8;
    ctx.setLineDash([18, 14]);
    ctx.lineDashOffset = -lt * 95;
    ctx.beginPath();
    ctx.moveTo(xFriend - 140, yPhone);
    ctx.lineTo(lerp(xFriend - 140, xYou + 140, linkP), yPhone);
    ctx.stroke();
    ctx.restore();
  }

  // Friend's Search ("shoes") -> Ad Packet Shooting to YOUR phone!
  if (lt > 9.40) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(xFriend - 105, yPhone - 110, 210, 62, 16);
    ctx.fill();
    drawTight(ctx, 'shoes', xFriend, yPhone - 79, {
      font: '700 30px InterBold',
      color: COL.sky,
    });
    ctx.restore();
  }

  const sendP = easeInOutCubic(norm(lt, 12.60, 13.70));
  if (sendP > 0.01) {
    const sx = lerp(xFriend, xYou, sendP);
    const sy = yPhone + Math.sin(sendP * Math.PI) * -90;
    ctx.save();
    ctx.fillStyle = COL.indigo;
    ctx.beginPath();
    ctx.roundRect(sx - 85, sy - 60, 170, 120, 24);
    ctx.fill();
    drawSneakerIcon(ctx, sx, sy, 0.58, COL.sky);
    ctx.restore();
  }
}

// ============================================================================
// ACT 6 (50.15..63.80s) — TRICK #2 SCROLL TRACKING (MILLISECOND SLOWDOWN)
// ============================================================================
function renderAct6(ctx, sunlitBg, t) {
  const lt = t - 50.15;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (lt < 7.15) {
    drawMaskedText(ctx, 'SECOND TRICK', W * 0.5, 320, norm(lt, 0.15, 0.55), {
      font: '800 30px InterExtraBold',
      tracking: 3.0,
      color: COL.indigo,
      bandH: 56,
    });
    drawRibbonText(ctx, 'Scroll tracking', W * 0.5, 412, 62, norm(lt, 0.70, 1.30), {
      padX: 30,
      padY: 12,
      tone: 'indigo',
    });

    // Phone scrolling fast -> pauses abruptly on sneaker card -> ticks milliseconds
    const cx = W * 0.5;
    const cy = 990;
    drawPhoneOutline(ctx, cx, cy, 430, 740, false);

    // Scroll offset scrolls upward smoothly and stops dead-center on Sneaker card (idx === 3)
    const scrollT = Math.min(lt, 3.80);
    const scrollOffset = scrollT < 2.2 ? scrollT * 360 : lerp(2.2 * 360, 1080, easeOutCubic(norm(scrollT, 2.2, 3.8)));

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 190, cy - 310, 380, 620, 24);
    ctx.clip();

    for (let idx = 0; idx < 6; idx++) {
      const cardY = cy + idx * 360 - scrollOffset;
      const isShoeCard = idx === 3;
      ctx.fillStyle = isShoeCard ? '#EEF2FF' : '#F1F5F9';
      ctx.beginPath();
      ctx.roundRect(cx - 165, cardY - 140, 330, 280, 24);
      ctx.fill();
      if (isShoeCard) {
        drawSneakerIcon(ctx, cx, cardY - 20, 0.95, COL.indigo);
        drawTight(ctx, 'DWELL DETECTED', cx, cardY + 95, {
          font: '800 22px InterExtraBold',
          tracking: 1.2,
          color: COL.indigo,
        });
      }
    }
    ctx.restore();

    if (lt > 3.55) {
      const ms = Math.round(lerp(0, 640, easeOutCubic(norm(lt, 3.55, 6.20))));
      drawRibbonText(ctx, `${ms} ms pause`, cx, 1450, 48, norm(lt, 3.60, 4.10), {
        padX: 28,
        padY: 11,
        tone: 'coral',
      });
    }
    return;
  }

  // Age + Location + Habits -> Predicts what you want
  drawMaskedText(ctx, 'Age  ·  Location  ·  Habits', W * 0.5, 360, norm(lt, 7.20, 7.75), {
    font: '700 44px InterBold',
    tracking: -1.0,
    color: COL.ink,
    bandH: 72,
  });
  drawRibbonText(ctx, 'Predicts before you speak', W * 0.5, 456, 54, norm(lt, 10.20, 10.85), {
    padX: 28,
    padY: 12,
    tone: 'indigo',
  });

  const tags = ['AGE', 'LOCATION', 'HABITS'];
  for (let i = 0; i < 3; i++) {
    const p = springSettle(norm(lt, 7.35 + i * 0.35, 8.05 + i * 0.35));
    const x = lerp(W * 0.5 + (i - 1) * 290, W * 0.5, easeInOutCubic(norm(lt, 10.10, 10.95)));
    const y = lerp(840, 960, easeInOutCubic(norm(lt, 10.10, 10.95)));
    const fade = 1 - easeOutCubic(norm(lt, 10.60, 11.10));
    if (p > 0.01 && fade > 0.01) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, y);
      ctx.scale(p, p);
      ctx.fillStyle = COL.white;
      ctx.strokeStyle = COL.indigo;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-115, -48, 230, 96, 24);
      ctx.fill();
      ctx.stroke();
      drawTight(ctx, tags[i], 0, 0, {
        font: '800 30px InterExtraBold',
        tracking: 1.0,
        color: COL.indigo,
      });
      ctx.restore();
    }
  }

  const predP = springSettle(norm(lt, 10.80, 11.45));
  if (predP > 0.01) {
    ctx.save();
    ctx.translate(W * 0.5, 980);
    ctx.scale(predP, predP);
    ctx.fillStyle = COL.indigo;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, Math.PI * 2);
    ctx.fill();
    drawSneakerIcon(ctx, 0, 0, 1.15, COL.sky);
    ctx.restore();
  }
}

// ============================================================================
// ACT 7 (63.80..74.40s) — TRICK #3 YOUR OWN BRAIN (LAST WEEK IGNORED -> TODAY NOTICED)
// ============================================================================
function renderAct7(ctx, sunlitBg, t) {
  const lt = t - 63.80;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (lt < 6.75) {
    drawMaskedText(ctx, 'THIRD TRICK', W * 0.5, 330, norm(lt, 0.15, 0.55), {
      font: '800 30px InterExtraBold',
      tracking: 3.0,
      color: COL.indigo,
      bandH: 56,
    });
    drawRibbonText(ctx, 'Your own brain', W * 0.5, 424, 64, norm(lt, 0.70, 1.30), {
      padX: 30,
      padY: 12,
      tone: 'indigo',
    });
  } else {
    drawMaskedText(ctx, 'You only noticed it today', W * 0.5, 340, norm(lt, 6.85, 7.35), {
      font: '700 46px InterBold',
      tracking: -1.2,
      color: COL.ink,
      bandH: 74,
    });
    drawRibbonText(ctx, 'because you talked about it', W * 0.5, 438, 52, norm(lt, 8.15, 8.75), {
      padX: 28,
      padY: 12,
      tone: 'indigo',
    });
  }

  // Faint Ignored Card Last Week -> Snaps Into Sharp Focus Today!
  const focusP = easeInOutCubic(norm(lt, 6.80, 7.65));
  const cx = W * 0.5;
  const cy = 960;
  const cardAlpha = lerp(0.32, 1.0, focusP);
  const sc = lerp(0.88, 1.08, focusP);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.globalAlpha = cardAlpha;
  ctx.shadowColor = `rgba(15, 23, 42, ${lerp(0.05, 0.20, focusP)})`;
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.roundRect(-240, -200, 480, 400, 36);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = focusP > 0.5 ? COL.indigo : '#CBD5E1';
  ctx.lineWidth = focusP > 0.5 ? 7 : 4;
  ctx.stroke();

  drawSneakerIcon(ctx, 0, -25, 1.45, focusP > 0.5 ? COL.indigo : COL.inkMute);
  drawTight(ctx, focusP > 0.5 ? 'TODAY · NOTICED' : 'LAST WEEK · IGNORED', 0, 128, {
    font: '800 30px InterExtraBold',
    tracking: 0.8,
    color: focusP > 0.5 ? COL.indigo : COL.inkMute,
  });
  ctx.restore();
}

// ============================================================================
// ACT 8 (74.40..83.00s) — FINALE: PREDICTING YOU BETTER THAN YOURSELF
// ============================================================================
function renderAct8(ctx, sunlitBg, t) {
  const lt = t - 74.40;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 920 - 380);
  ctx.restore();

  if (lt < 5.20) {
    drawMaskedText(ctx, 'Not reading your mind', W * 0.5, 420, norm(lt, 0.15, 0.65), {
      font: 'italic 700 48px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 76,
    });
    drawFlatHeroText(ctx, 'PREDICTING YOU', W * 0.5, 534, 82, norm(lt, 2.35, 3.00), {
      color: COL.indigo,
    });
    drawTight(ctx, 'better than you know yourself', W * 0.5, 626, {
      font: '600 36px InterSemiBold',
      tracking: -0.7,
      color: COL.ink,
      alpha: easeOutCubic(norm(lt, 3.45, 4.10)),
    });

    // Clean Concentric Prediction Reticle
    const cx = W * 0.5;
    const cy = 1040;
    for (let k = 0; k < 3; k++) {
      const r = (95 + k * 68) * springSettle(norm(lt, 0.40 + k * 0.22, 1.25 + k * 0.22));
      ctx.strokeStyle = k === 0 ? COL.indigo : 'rgba(79, 70, 229, 0.28)';
      ctx.lineWidth = k === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = COL.indigo;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * springSettle(norm(lt, 0.35, 0.90)), 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Final Question: "Be honest. Do you still think it is the mic?"
    drawMaskedText(ctx, 'Be honest.', W * 0.5, 480, norm(lt, 5.25, 5.75), {
      font: 'italic 700 54px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 82,
    });
    drawFlatHeroText(ctx, 'STILL THINK', W * 0.5, 620, 88, norm(lt, 5.65, 6.20), {
      color: COL.ink,
    });
    drawRibbonText(ctx, "it's the mic?", W * 0.5, 738, 72, norm(lt, 6.05, 6.65), {
      padX: 34,
      padY: 14,
      tone: 'coral',
    });

    drawMicIcon(ctx, W * 0.5, 1080, 1.35, COL.inkMute, norm(lt, 6.25, 7.00));

    drawTight(ctx, 'made by mia', W * 0.5, 1340, {
      font: '600 24px InterSemiBold',
      tracking: 2.2,
      color: COL.inkMute,
      alpha: easeOutCubic(norm(lt, 7.10, 7.80)),
    });
  }
}

// ============================================================================
// TRANSITIONS
// ============================================================================
function txBrightSweep(ctx, a, b, rawP) {
  const p = easeInOutQuart(clamp(rawP));
  if (p < 0.5) ctx.drawImage(a, 0, 0);
  else ctx.drawImage(b, 0, 0);
  const flash = Math.sin(p * Math.PI);
  ctx.fillStyle = `rgba(250, 251, 253, ${Math.pow(flash, 0.85) * 0.96})`;
  ctx.fillRect(0, 0, W, H);
}

function txCleanSlide(ctx, a, b, rawP, axis = 'x') {
  const p = easeInOutQuart(clamp(rawP));
  if (axis === 'x') {
    const dx = W * p;
    ctx.drawImage(a, -dx, 0);
    ctx.drawImage(b, W - dx, 0);
  } else {
    const dy = H * p;
    ctx.drawImage(a, 0, -dy);
    ctx.drawImage(b, 0, H - dy);
  }
}

function txCircleIris(ctx, a, b, rawP, cy = H * 0.5) {
  const p = easeInOutQuart(clamp(rawP));
  ctx.drawImage(a, 0, 0);
  const maxR = Math.hypot(W * 0.5, Math.max(cy, H - cy)) + 40;
  ctx.save();
  ctx.beginPath();
  ctx.arc(W * 0.5, cy, p * maxR, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(b, 0, 0);
  ctx.restore();
}

function renderSceneAt(ctx, sunlitBg, nightBg, t) {
  if (t < 6.55) renderAct1(ctx, sunlitBg, t);
  else if (t < 19.15) renderAct2(ctx, sunlitBg, t);
  else if (t < 27.80) renderAct3(ctx, sunlitBg, t);
  else if (t < 34.50) renderAct4(ctx, sunlitBg, t);
  else if (t < 50.15) renderAct5(ctx, nightBg, t);
  else if (t < 63.80) renderAct6(ctx, sunlitBg, t);
  else if (t < 74.40) renderAct7(ctx, sunlitBg, t);
  else renderAct8(ctx, sunlitBg, t);
}

// ============================================================================
// STREAMING FFMPEG PIPE
// ============================================================================
async function main() {
  const sunlitBg = buildSunlitBackdrop();
  const nightBg = buildNightBackdrop();
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
  const tStart = Date.now();

  const mainC = createCanvas(W, H);
  const ctx = mainC.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  if (BENCH_ONLY) {
    const sampleTimes = [2.0, 14.0, 22.0, 31.0, 42.0, 56.0, 68.0, 81.0];
    const b0 = Date.now();
    for (let rep = 0; rep < 3; rep++) {
      for (const st of sampleTimes) {
        renderSceneAt(ctx, sunlitBg, nightBg, st);
        ctx.getImageData(0, 0, W, H);
      }
    }
    const elapsed = (Date.now() - b0) / 1000;
    const nFrames = sampleTimes.length * 3;
    console.log(`BENCH: ${nFrames} frames in ${elapsed.toFixed(2)}s -> ${(nFrames / elapsed).toFixed(2)} fps`);
    return;
  }

  const encoder = spawn(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
      '-i', AUDIO_WAV,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level:v', '4.1',
      '-pix_fmt', 'yuv420p', '-crf', '19', '-maxrate', '4000k', '-bufsize', '8000k',
      '-g', String(FPS * 2), '-keyint_min', String(FPS), '-sc_threshold', '40', '-bf', '2',
      '-vsync', 'passthrough',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart', '-shortest',
      OUT_MP4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  encoder.stdin.setMaxListeners(0);
  const waitDrain = () =>
    new Promise((resolve, reject) => {
      const onDrain = () => {
        encoder.stdin.removeListener('error', onErr);
        resolve();
      };
      const onErr = (err) => {
        encoder.stdin.removeListener('drain', onDrain);
        reject(err);
      };
      encoder.stdin.once('drain', onDrain);
      encoder.stdin.once('error', onErr);
    });

  const boundaries = [
    { at: 6.55, style: 'slideX' },
    { at: 19.15, style: 'bright' },
    { at: 27.80, style: 'slideY' },
    { at: 34.50, style: 'iris', cy: 960 },
    { at: 50.15, style: 'bright' },
    { at: 63.80, style: 'slideX' },
    { at: 74.40, style: 'bright' },
  ];
  const TR = 0.28;

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx++) {
    const t = frameIdx / FPS;
    const bnd = boundaries.find((b) => Math.abs(t - b.at) < TR / 2);

    if (bnd) {
      const p = norm(t, bnd.at - TR / 2, bnd.at + TR / 2);
      renderSceneAt(ctxA, sunlitBg, nightBg, Math.min(bnd.at - 0.01, t));
      renderSceneAt(ctxB, sunlitBg, nightBg, Math.max(bnd.at + 0.01, t));
      if (bnd.style === 'slideX') txCleanSlide(ctx, bufA, bufB, p, 'x');
      else if (bnd.style === 'slideY') txCleanSlide(ctx, bufA, bufB, p, 'y');
      else if (bnd.style === 'iris') txCircleIris(ctx, bufA, bufB, p, bnd.cy);
      else txBrightSweep(ctx, bufA, bufB, p);
    } else {
      renderSceneAt(ctx, sunlitBg, nightBg, t);
    }

    if (t > 82.65) {
      ctx.fillStyle = `rgba(250, 251, 253, ${norm(t, 82.65, 83.00) * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }

    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }

    if ((frameIdx + 1) % 200 === 0 || frameIdx + 1 === TOTAL_FRAMES) {
      const pct = (((frameIdx + 1) / TOTAL_FRAMES) * 100).toFixed(0);
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      process.stdout.write(`\rRendered ${frameIdx + 1}/${TOTAL_FRAMES} (${pct}%) in ${el}s [${((frameIdx + 1) / Math.max(0.1, Number(el))).toFixed(2)} fps]`);
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg encoder exit ${code}`))));
    encoder.on('error', reject);
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`\nDONE Phone Ad Tracking Reel -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
