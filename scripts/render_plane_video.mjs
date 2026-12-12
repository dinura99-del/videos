#!/usr/bin/env node
/**
 * WHY AIRPLANE WINDOWS ARE ROUND — CLEAN MOTION GRAPHICS REEL (1080×1920 @ 24fps)
 * 1,632 frames (68.000s exact, synced word-for-word to plane_b7e1b2a9.mp3)
 *
 * Pure 2D / Sunlit Editorial Motion Graphics:
 *   - Luminous Sunlit Paper (#F8FAFC -> #F1F5F9 -> #E8EEF6) with subtle diagonal window rays
 *   - Unified Sky-to-Royal-Cobalt gradient (#38BDF8 -> #2563EB -> #1D4ED8) + Obsidian Ink (#111318)
 *   - Surgical Structural Crimson (#DC2626) strictly for sharp-corner stress & fracture beats
 *   - Inter + Noto Serif Display Italic editorial typography with masked hairline reveals
 *   - Continuous Prompt-Motion shape morphing (Square r=10 -> Oval r=148, Tank cross-section, 3-pane breather hole)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1632; // 68.000s exact
const BENCH_ONLY = process.argv.includes('--bench');

const AUDIO_WAV = 'tmp_plane/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_plane_final.mp4';

// ============================================================================
// COLOR SYSTEM
// ============================================================================
const COL = {
  bgTop: '#F8FAFC',
  bgMid: '#F1F5F9',
  bgBot: '#E8EEF6',

  darkTop: '#0B101B',
  darkBot: '#151E30',

  ink: '#111318',
  slate: '#334155',
  inkSoft: '#525C6E',
  inkMute: '#8B95A8',
  white: '#FFFFFF',

  sky: '#38BDF8',
  blue: '#3B82F6',
  cobalt: '#2563EB',
  cobaltDark: '#1D4ED8',
  cobaltDeep: '#0F2568',

  crimson: '#DC2626',
  crimsonBright: '#F87171',
  crimsonDark: '#991B1B',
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

function makeCobaltGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, COL.sky);
  g.addColorStop(0.42, COL.blue);
  g.addColorStop(1, COL.cobaltDark);
  return g;
}

function makeCrimsonGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#EF4444');
  g.addColorStop(0.55, COL.crimson);
  g.addColorStop(1, COL.crimsonDark);
  return g;
}

function makeInkGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#1E2430');
  g.addColorStop(1, COL.ink);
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
    [-920, 290, 'rgba(15, 23, 42, 0.036)'],
    [-460, 260, 'rgba(255, 255, 255, 0.72)'],
    [-40, 210, 'rgba(15, 23, 42, 0.032)'],
    [320, 310, 'rgba(255, 255, 255, 0.62)'],
    [760, 300, 'rgba(15, 23, 42, 0.036)'],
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
    const v = 128 + (rng() - 0.5) * 24;
    td.data[i] = v;
    td.data[i + 1] = v;
    td.data[i + 2] = v;
    td.data[i + 3] = 7;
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

  // Subtle ambient stars
  const rng = mulberry32(1954);
  for (let i = 0; i < 48; i++) {
    const sx = rng() * W;
    const sy = rng() * H * 0.72;
    const r = 1.2 + rng() * 1.8;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + rng() * 0.25})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return cv;
}

const microGridHalo = (() => {
  const size = 760;
  const step = 48;
  const cv = createCanvas(size, size);
  const gctx = cv.getContext('2d');
  gctx.strokeStyle = 'rgba(17, 19, 24, 0.09)';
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
// EDITORIAL TYPOGRAPHY HELPERS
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
    tracking = -2.4,
    align = 'center',
    color = COL.ink,
    alpha = 1,
    scale = 1,
    dx = 0,
    dy = 0,
    shadow = 'none',
  } = opts;
  if (alpha <= 0.005) return 0;

  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.translate(x + dx, y + dy);
  if (scale !== 1) ctx.scale(scale, scale);

  if (shadow === 'sunlit') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 14;
  } else if (shadow === 'soft') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
  } else if (shadow === 'dark') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
  }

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

function drawRibbonText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const {
    padX = 28,
    padY = 12,
    tracking = -fontSize * 0.045,
    onLight = true,
    alpha = 1,
    tone = 'cobalt', // 'cobalt' | 'ink' | 'crimson'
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
  ctx.shadowColor = onLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = onLight ? 28 : 22;
  ctx.shadowOffsetX = onLight ? 8 : 0;
  ctx.shadowOffsetY = onLight ? 18 : 10;
  ctx.fillStyle =
    tone === 'crimson'
      ? makeCrimsonGrad(ctx, x0, y0, x0 + bw, y0 + bh)
      : tone === 'ink'
      ? makeInkGrad(ctx, x0, y0, x0, y0 + bh)
      : makeCobaltGrad(ctx, x0, y0, x0 + bw, y0 + bh);
  ctx.fillRect(x0, y0, bw * sweep, bh);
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

function drawExtrudedHeroText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const { tracking = -fontSize * 0.05, onLight = true, depth = 9, glintPhase = -1, alpha = 1, tone = 'cobalt' } = opts;
  if (progress <= 0.01 || alpha <= 0.005) return;
  const sc = lerp(0.86, 1.0, springSettle(progress));

  ctx.save();
  ctx.globalAlpha *= clamp(alpha) * clamp(progress * 3.5);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.font = `800 ${fontSize}px InterExtraBold`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const tw = measureTight(ctx, text, tracking);
  const startX = -tw * 0.5;

  const paintStr = (ox, oy, fill) => {
    ctx.fillStyle = fill;
    let x = startX + ox;
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], x, oy);
      x += ctx.measureText(text[i]).width + tracking;
    }
  };

  ctx.save();
  ctx.shadowColor = onLight ? 'rgba(15, 28, 60, 0.28)' : 'rgba(37, 99, 235, 0.45)';
  ctx.shadowBlur = onLight ? 36 : 38;
  ctx.shadowOffsetX = onLight ? 10 : 0;
  ctx.shadowOffsetY = onLight ? 22 : 8;
  paintStr(depth * 0.45, depth, tone === 'crimson' ? '#6B1010' : COL.cobaltDeep);
  ctx.restore();

  const bevel = tone === 'crimson' ? '#7F1D1D' : '#102C7A';
  for (let d = depth; d >= 1; d--) paintStr(d * 0.42, d * 0.9, bevel);

  const fg = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
  if (tone === 'crimson') {
    fg.addColorStop(0, '#F87171');
    fg.addColorStop(0.5, COL.crimson);
    fg.addColorStop(1, COL.crimsonDark);
  } else if (onLight) {
    fg.addColorStop(0, COL.sky);
    fg.addColorStop(0.45, COL.cobalt);
    fg.addColorStop(0.85, COL.cobaltDark);
    fg.addColorStop(1, '#102D7A');
  } else {
    fg.addColorStop(0, '#93C5FD');
    fg.addColorStop(0.45, COL.blue);
    fg.addColorStop(1, COL.cobaltDark);
  }
  paintStr(0, 0, fg);

  if (glintPhase > 0 && glintPhase < 1) {
    const gx = startX + tw * lerp(0.18, 0.88, glintPhase);
    const gy = -fontSize * 0.34;
    const gs = Math.sin(glintPhase * Math.PI) * 32;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? gs : gs * 0.14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawPointerArrow(ctx, cx, cy, size, angleRad, progress, color = COL.cobalt) {
  if (progress <= 0.01) return;
  const s = springSettle(progress);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(-size * 0.44, -size * 0.42);
  ctx.lineTo(-size * 0.16, 0);
  ctx.lineTo(-size * 0.44, size * 0.42);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawSlash(ctx, x0, y0, x1, y1, progress, color = COL.cobalt, width = 12) {
  const p = easeOutExpo(clamp(progress));
  if (p <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(lerp(x0, x1, p), lerp(y0, y1, p));
  ctx.stroke();
  ctx.restore();
}

function drawFloatingCheck(ctx, cx, cy, r, p) {
  if (p <= 0.02) return;
  const sc = springSettle(clamp(p * 1.25));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = makeCobaltGrad(ctx, 0, -r, 0, r);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const chk = easeOutCubic(clamp((p - 0.18) / 0.62));
  if (chk > 0.01) {
    ctx.strokeStyle = COL.white;
    ctx.lineWidth = Math.max(4, r * 0.18);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const a = [-r * 0.38, r * 0.03];
    const b = [-r * 0.09, r * 0.32];
    const c = [r * 0.42, -r * 0.26];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    if (chk < 0.42) {
      const u = chk / 0.42;
      ctx.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u));
    } else {
      const u = (chk - 0.42) / 0.58;
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(lerp(b[0], c[0], u), lerp(b[1], c[1], u));
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Minimalist clean 2D Side-Profile Vector Airplane (no noisy details)
function drawJetSilhouette(ctx, cx, cy, scale, color = COL.ink, windowsSquare = true, crackP = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const drawHalf = (xOff, dir) => {
    ctx.save();
    ctx.translate(xOff, 0);
    ctx.rotate(dir * crackP * 0.12);
    ctx.fillStyle = color;
    ctx.beginPath();
    // Clean streamlined fuselage profile
    ctx.moveTo(-240, 12);
    ctx.quadraticCurveTo(-245, -18, -195, -24);
    ctx.lineTo(155, -24);
    // Nose cone
    ctx.quadraticCurveTo(228, -22, 248, 8);
    ctx.quadraticCurveTo(232, 24, 170, 24);
    ctx.lineTo(-185, 24);
    ctx.quadraticCurveTo(-235, 22, -240, 12);
    ctx.closePath();
    ctx.fill();

    // Tail fin
    ctx.beginPath();
    ctx.moveTo(-165, -20);
    ctx.lineTo(-222, -96);
    ctx.lineTo(-188, -96);
    ctx.lineTo(-105, -20);
    ctx.closePath();
    ctx.fill();

    // Swept wing
    ctx.beginPath();
    ctx.moveTo(15, 6);
    ctx.lineTo(-55, 62);
    ctx.lineTo(-22, 62);
    ctx.lineTo(68, 6);
    ctx.closePath();
    ctx.fill();

    // Crisp cabin windows
    ctx.fillStyle = windowsSquare ? COL.sky : '#FFFFFF';
    for (let i = -3; i <= 3; i++) {
      const wx = i * 32;
      const wy = -8;
      ctx.beginPath();
      ctx.roundRect(wx - 9, wy - 7, 18, 14, windowsSquare ? 2 : 7);
      ctx.fill();
    }
    ctx.restore();
  };

  if (crackP <= 0.01) {
    drawHalf(0, 0);
  } else {
    // Split cleanly left & right halves!
    ctx.save();
    ctx.beginPath();
    ctx.rect(-360, -160, 358, 320);
    ctx.clip();
    drawHalf(-crackP * 26, -1);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(2, -160, 360, 320);
    ctx.clip();
    drawHalf(crackP * 26, 1);
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================================
// ACT 1 (0.00..7.00s) — SQUARE WINDOWS & HIDDEN MID-AIR FLAW
// ============================================================================
function renderAct1(ctx, sunlitBg, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(t, 0.08, 0.65));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 930 - 380);
  ctx.restore();

  // Headline
  if (t < 2.75) {
    const out = 1 - easeOutCubic(norm(t, 2.48, 2.75));
    drawMaskedText(ctx, 'Airplanes used to have', W * 0.5, 420, norm(t, 0.05, 0.45), {
      font: '600 44px InterSemiBold',
      tracking: -1.1,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'square windows', W * 0.5, 516, 70, norm(t, 0.95, 1.45), {
      padX: 32,
      padY: 13,
      onLight: true,
      tone: 'cobalt',
      alpha: out,
    });
  } else {
    drawMaskedText(ctx, 'until a hidden flaw', W * 0.5, 420, norm(t, 2.78, 3.22), {
      font: 'italic 700 48px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 76,
    });
    drawRibbonText(ctx, 'broke two jets apart', W * 0.5, 516, 62, norm(t, 3.95, 4.48), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'crimson',
    });
  }

  // Hero Square Window floating on Sunlit Paper -> cracks & splits apart at t=4.25s
  const winEnter = springSettle(norm(t, 0.18, 0.72));
  const splitP = easeInOutCubic(norm(t, 4.25, 5.15));
  const cx = W * 0.5;
  const cy = 960;
  const ww = 310;
  const wh = 340;

  const drawWindowPane = (dx, rot) => {
    ctx.save();
    ctx.translate(cx + dx, cy);
    ctx.scale(winEnter, winEnter);
    ctx.rotate(rot);

    // Outer metallic aluminum window frame (with sunlit drop shadow)
    ctx.shadowColor = 'rgba(15, 23, 42, 0.20)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.roundRect(-ww * 0.5 - 32, -wh * 0.5 - 32, ww + 64, wh + 64, 18);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = COL.ink;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner sky glass gradient (sharp 90° corners!)
    const skyG = ctx.createLinearGradient(0, -wh * 0.5, 0, wh * 0.5);
    skyG.addColorStop(0, COL.cobaltDark);
    skyG.addColorStop(0.5, COL.blue);
    skyG.addColorStop(1, '#BAE6FD');
    ctx.fillStyle = skyG;
    ctx.beginPath();
    ctx.roundRect(-ww * 0.5, -wh * 0.5, ww, wh, 6);
    ctx.fill();

    // Cloud band floating smoothly across window
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-ww * 0.5, -wh * 0.5, ww, wh, 6);
    ctx.clip();
    const cloudX = lerp(-80, 80, norm(t, 0, 7.0));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cloudX, 95, 190, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sharp corner highlight markers pulsing crimson on flaw reveal
    const flawA = clamp(norm(t, 3.25, 3.85));
    if (flawA > 0.01) {
      ctx.strokeStyle = COL.crimson;
      ctx.lineWidth = 5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const kx = sx * ww * 0.5;
        const ky = sy * wh * 0.5;
        ctx.beginPath();
        ctx.moveTo(kx - sx * 36, ky);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx, ky - sy * 36);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  if (splitP <= 0.01) {
    drawWindowPane(0, 0);
  } else {
    // Clean split halves separating left & right
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 620, cx - 2, 700);
    ctx.clip();
    drawWindowPane(-splitP * 48, -splitP * 0.045);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(cx + 2, 620, cx, 700);
    ctx.clip();
    drawWindowPane(splitP * 48, splitP * 0.045);
    ctx.restore();
  }

  drawTight(ctx, t < 4.2 ? 'Sharp 90° corner frame' : 'in mid-air', cx, 1310, {
    font: 'italic 700 42px SerifBoldItalic',
    color: t < 4.2 ? COL.inkSoft : COL.crimson,
    alpha: easeOutCubic(norm(t, 0.65, 1.15)),
  });
}

// ============================================================================
// ACT 2 (7.00..16.30s) — 1950s FIRST PASSENGER JET ("THE FUTURE OF FLYING")
// ============================================================================
function renderAct2(ctx, sunlitBg, t) {
  const lt = t - 7.00;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 620 - 380);
  ctx.restore();

  // Reverse-rolling year 2025 -> 1950
  const yrP = easeOutQuart(norm(lt, 0.25, 1.45));
  const yr = Math.round(lerp(2025, 1950, yrP));

  drawMaskedText(ctx, 'Back in the', W * 0.5, 416, norm(lt, 0.12, 0.48), {
    font: 'italic 700 48px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 74,
  });

  drawExtrudedHeroText(ctx, `${yr}s`, W * 0.5, 560, 186, norm(lt, 0.18, 0.65), {
    onLight: true,
    depth: 10,
    glintPhase: norm(lt, 1.45, 2.35),
  });

  // Sleek Cobalt Flight Track + Minimalist 2D Vector Jet gliding across
  const jetP = easeOutCubic(norm(lt, 2.15, 5.25));
  const jx = lerp(-240, W * 0.5, clamp(jetP * 1.15));
  const jy = 940;

  // Dashed flight trajectory
  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(96, jy + 18);
  ctx.lineTo(jx, jy + 18);
  ctx.stroke();
  ctx.restore();

  if (jetP > 0.01) {
    drawJetSilhouette(ctx, jx, jy, 1.35, COL.ink, true, 0);
  }

  // Sub-labels synced to "world's first passenger jet" -> "the future of flying"
  if (lt < 6.00) {
    const out = 1 - easeOutCubic(norm(lt, 5.72, 6.00));
    drawMaskedText(ctx, "The world's first passenger jet", W * 0.5, 1180, norm(lt, 1.85, 2.35), {
      font: '700 46px InterBold',
      tracking: -1.4,
      color: COL.ink,
      alpha: out,
      bandH: 76,
    });
    drawTight(ctx, 'sleek square cabin windows', W * 0.5, 1254, {
      font: 'italic 600 36px SerifItalic',
      color: COL.cobalt,
      alpha: easeOutCubic(norm(lt, 3.60, 4.10)) * out,
    });
  } else {
    drawMaskedText(ctx, 'Everyone thought it was', W * 0.5, 1168, norm(lt, 6.05, 6.45), {
      font: '600 40px InterSemiBold',
      tracking: -0.9,
      color: COL.inkSoft,
      bandH: 68,
    });
    drawRibbonText(ctx, 'the future of flying', W * 0.5, 1264, 62, norm(lt, 6.95, 7.45), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
    drawPointerArrow(ctx, W * 0.5 - 334, 1264, 34, 0, norm(lt, 7.35, 7.75), COL.cobalt);
  }
}

// ============================================================================
// ACT 3 (16.30..21.50s) — DARK NIGHT BEAT: "TWO TORE OPEN IN THE SKY"
// ============================================================================
function renderAct3(ctx, nightBg, t) {
  const lt = t - 16.30;
  ctx.drawImage(nightBg, 0, 0);

  drawMaskedText(ctx, 'Then, in a single year', W * 0.5, 420, norm(lt, 0.12, 0.55), {
    font: 'italic 700 48px SerifBoldItalic',
    color: 'rgba(255,255,255,0.78)',
    shadow: 'dark',
    bandH: 76,
  });

  drawExtrudedHeroText(ctx, '2 JETS', W * 0.5, 574, 148, norm(lt, 1.85, 2.35), {
    onLight: false,
    depth: 8,
    tone: 'crimson',
    glintPhase: norm(lt, 2.35, 3.30),
  });

  // Two clean white vector silhouettes breaking along parallel flight lines
  const crackP = easeInOutCubic(norm(lt, 2.75, 3.65));
  for (let idx = 0; idx < 2; idx++) {
    const jy = 860 + idx * 240;
    const enter = easeOutCubic(norm(lt, 1.65 + idx * 0.35, 2.25 + idx * 0.35));
    if (enter <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = enter;
    drawJetSilhouette(ctx, W * 0.5, jy, 1.05, COL.white, true, crackP);
    ctx.restore();
  }

  drawRibbonText(ctx, 'tore open in the sky', W * 0.5, 1330, 58, norm(lt, 2.95, 3.45), {
    padX: 30,
    padY: 12,
    onLight: false,
    tone: 'crimson',
  });
}

// ============================================================================
// ACT 4 (21.50..32.60s) — GIANT WATER TANK PRESSURE TEST (3,000+ FLIGHTS)
// ============================================================================
function renderAct4(ctx, sunlitBg, t) {
  const lt = t - 21.50;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.10, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 920 - 380);
  ctx.restore();

  if (lt < 1.50) {
    drawMaskedText(ctx, 'To find out why,', W * 0.5, 860, norm(lt, 0.12, 0.55), {
      font: 'italic 700 66px SerifBoldItalic',
      color: COL.ink,
      shadow: 'sunlit',
      bandH: 96,
    });
    return;
  }

  if (lt > 9.30) {
    drawMaskedText(ctx, 'Here is what they', W * 0.5, 790, norm(lt, 9.35, 9.75), {
      font: 'italic 700 54px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 80,
    });
    drawRibbonText(ctx, 'discovered', W * 0.5, 896, 86, norm(lt, 9.75, 10.25), {
      padX: 34,
      padY: 14,
      onLight: true,
      tone: 'cobalt',
    });
    return;
  }

  // Tank Title
  drawMaskedText(ctx, 'Engineers sank a real plane', W * 0.5, 340, norm(lt, 1.55, 2.00), {
    font: '600 40px InterSemiBold',
    tracking: -1.0,
    color: COL.inkSoft,
    bandH: 68,
  });
  drawRibbonText(ctx, 'Giant water tank test', W * 0.5, 428, 56, norm(lt, 2.55, 3.05), {
    padX: 28,
    padY: 11,
    onLight: true,
    tone: 'cobalt',
  });

  // Open Borderless Hydro-Tank Cross-Section
  const tx = 130;
  const ty = 580;
  const tw = W - 260;
  const th = 500;
  const fillP = easeOutCubic(norm(lt, 2.20, 3.60));
  const cycleWave = 0.5 + 0.5 * Math.sin((lt - 3.4) * 3.8);
  const jetDrop = easeOutCubic(norm(lt, 1.85, 2.85));

  // Tank open architectural U-frame
  ctx.save();
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx, ty + th);
  ctx.lineTo(tx + tw, ty + th);
  ctx.lineTo(tx + tw, ty);
  ctx.stroke();

  // Translucent Sky-Cobalt Water Fill inside U-tank
  const waterH = th * 0.84 * fillP;
  const waterTop = ty + th - waterH;
  if (waterH > 4) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(tx + 3, ty, tw - 6, th - 3);
    ctx.clip();

    const wg = ctx.createLinearGradient(0, waterTop, 0, ty + th);
    wg.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    wg.addColorStop(1, 'rgba(37, 99, 235, 0.36)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(tx, ty + th);
    for (let x = tx; x <= tx + tw; x += 12) {
      const waveY = waterTop + Math.sin(x * 0.025 + lt * 4.2) * (6 + cycleWave * 5);
      ctx.lineTo(x, waveY);
    }
    ctx.lineTo(tx + tw, ty + th);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Submerged Jet Fuselage Cross-Section
  const jy = lerp(ty - 60, ty + th * 0.58, jetDrop);
  drawJetSilhouette(ctx, W * 0.5, jy, 1.15, COL.ink, true, 0);

  // Subtle pressure cycle arrows pumping in & out around fuselage
  if (lt > 3.50) {
    const pAlpha = clamp((lt - 3.50) * 2.0);
    const offset = lerp(-18, 18, cycleWave);
    ctx.save();
    ctx.globalAlpha = pAlpha;
    ctx.strokeStyle = COL.cobalt;
    ctx.lineWidth = 5;
    for (const dir of [-1, 1]) {
      const ax = W * 0.5 + dir * (280 + offset);
      ctx.beginPath();
      ctx.moveTo(ax, jy - 26);
      ctx.lineTo(ax - dir * 24, jy);
      ctx.lineTo(ax, jy + 26);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Flight Cycles Counter ("testing thousands of flights")
  const flights = Math.round(lerp(0, 3000, easeOutQuart(norm(lt, 4.20, 8.20))));
  drawExtrudedHeroText(ctx, `${flights.toLocaleString()}+`, W * 0.5, 1255, 118, norm(lt, 4.10, 4.65), {
    onLight: true,
    depth: 7,
    glintPhase: norm(lt, 7.60, 8.75),
  });
  drawTight(ctx, 'simulated flights', W * 0.5, 1360, {
    font: 'italic 700 40px SerifBoldItalic',
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(lt, 4.60, 5.10)),
  });
}

// ============================================================================
// ACT 5 (32.60..39.30s) — HIGH ALTITUDE THIN AIR + BALLOON CABIN PRESSURE
// ============================================================================
function renderAct5(ctx, sunlitBg, t) {
  const lt = t - 32.60;
  ctx.drawImage(sunlitBg, 0, 0);

  const alt = Math.round(lerp(0, 36000, easeOutCubic(norm(lt, 0.25, 2.20))));
  const inflateP = easeInOutCubic(norm(lt, 3.60, 5.80));

  drawMaskedText(ctx, 'High in the sky', W * 0.5, 340, norm(lt, 0.15, 0.55), {
    font: 'italic 700 46px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 72,
  });

  drawExtrudedHeroText(ctx, `${alt.toLocaleString()} ft`, W * 0.5, 456, 112, norm(lt, 0.20, 0.65), {
    onLight: true,
    depth: 7,
  });

  // Circular Aircraft Cabin Cross-Section inflating like a balloon
  const cx = W * 0.5;
  const cy = 960;
  const baseR = 175;
  const curR = baseR + inflateP * 52 + (lt > 3.6 ? Math.sin(lt * 5) * 4 : 0);

  // Sparse low-pressure outside air dots
  ctx.save();
  ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
  const rng = mulberry32(36000);
  for (let i = 0; i < 24; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = 290 + rng() * 160;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Expanding Fuselage Skin Circle
  ctx.save();
  ctx.shadowColor = 'rgba(37, 99, 235, 0.22)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 16;
  const cg = ctx.createRadialGradient(cx, cy, 20, cx, cy, curR);
  cg.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  cg.addColorStop(1, 'rgba(37, 99, 235, 0.48)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, curR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, curR, 0, Math.PI * 2);
  ctx.stroke();

  // Outward Radial Pressure Arrows
  if (inflateP > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp(inflateP * 2);
    ctx.strokeStyle = COL.cobalt;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const r0 = 78;
      const r1 = curR - 22;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTight(ctx, '+8.2 psi', cx, cy, {
    font: '800 54px InterExtraBold',
    tracking: -1.8,
    color: COL.ink,
  });

  if (lt < 3.45) {
    drawTight(ctx, 'Outside air is super thin', cx, 1340, {
      font: '700 40px InterBold',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(lt, 1.45, 2.00)),
    });
  } else {
    drawRibbonText(ctx, 'Cabin inflates like a balloon', cx, 1340, 48, norm(lt, 3.65, 4.20), {
      padX: 28,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
  }
}

// ============================================================================
// ACT 6 (39.30..50.10s) — SHARP CORNERS TRAP STRESS -> TINY CRACKS -> SNAP
// ============================================================================
function renderAct6(ctx, sunlitBg, t) {
  const lt = t - 39.30;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 930 - 380);
  ctx.restore();

  const stressP = easeInOutCubic(norm(lt, 1.40, 4.20));
  const crackP = easeOutCubic(norm(lt, 5.40, 8.20));
  const snapP = easeOutExpo(norm(lt, 9.35, 9.95));

  // Top Headline
  if (lt < 5.20) {
    const out = 1 - easeOutCubic(norm(lt, 4.92, 5.20));
    drawMaskedText(ctx, 'On a square window', W * 0.5, 360, norm(lt, 0.12, 0.50), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'Stress traps in corners', W * 0.5, 456, 62, norm(lt, 1.85, 2.40), {
      padX: 28,
      padY: 12,
      onLight: true,
      tone: 'crimson',
      alpha: out,
    });
  } else {
    drawMaskedText(ctx, 'Tiny cracks form over time', W * 0.5, 360, norm(lt, 5.30, 5.75), {
      font: '700 44px InterBold',
      tracking: -1.2,
      color: COL.ink,
      bandH: 72,
    });
    drawRibbonText(ctx, snapP > 0.1 ? 'Metal snaps' : 'Corner fatigue', W * 0.5, 456, 66, norm(lt, snapP > 0.1 ? 9.30 : 5.95, snapP > 0.1 ? 9.75 : 6.45), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'crimson',
    });
  }

  // Hero Square Window with Animated Stress Concentration Corners & Propagating Crack
  const cx = W * 0.5;
  const cy = 940;
  const ww = 380;
  const wh = 410;

  ctx.save();
  ctx.translate(cx, cy);
  if (snapP > 0.01) ctx.rotate(snapP * 0.03);

  // Outer Frame
  ctx.shadowColor = 'rgba(15, 23, 42, 0.20)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.roundRect(-ww * 0.5 - 38, -wh * 0.5 - 38, ww + 76, wh + 76, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Inner Frame Sky
  ctx.fillStyle = makeCobaltGrad(ctx, 0, -wh * 0.5, 0, wh * 0.5);
  ctx.beginPath();
  ctx.roundRect(-ww * 0.5, -wh * 0.5, ww, wh, 6);
  ctx.fill();

  // Corner Stress Heat Concentric Rings at all 4 sharp 90° corners
  if (stressP > 0.02) {
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const kx = sx * ww * 0.5;
      const ky = sy * wh * 0.5;
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const rad = (24 + rIdx * 24) * stressP;
        ctx.strokeStyle = `rgba(220, 38, 38, ${(0.85 - rIdx * 0.24) * stressP})`;
        ctx.lineWidth = 5 - rIdx;
        ctx.beginPath();
        ctx.arc(kx, ky, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = COL.crimson;
      ctx.beginPath();
      ctx.arc(kx, ky, 14 * stressP, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Propagating Jagged Fatigue Crack shooting from top-right sharp corner
  if (crackP > 0.02) {
    const pts = [
      [ww * 0.5, -wh * 0.5],
      [ww * 0.5 + 34, -wh * 0.5 - 28],
      [ww * 0.5 + 64, -wh * 0.5 - 78],
      [ww * 0.5 + 112, -wh * 0.5 - 118],
      [ww * 0.5 + 152, -wh * 0.5 - 178],
    ];
    const segs = pts.length - 1;
    const progSeg = crackP * segs;
    ctx.strokeStyle = COL.crimson;
    ctx.lineWidth = 7 + snapP * 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < segs; i++) {
      const u = clamp(progSeg - i);
      if (u <= 0) break;
      ctx.lineTo(lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u));
    }
    ctx.stroke();
  }
  ctx.restore();

  drawTight(ctx, '90° corners multiply local stress', cx, 1340, {
    font: 'italic 700 40px SerifBoldItalic',
    color: COL.crimson,
    alpha: easeOutCubic(norm(lt, 2.20, 2.80)),
  });
}

// ============================================================================
// ACT 7 (50.10..57.65s) — CONTINUOUS SHAPE MORPH: SQUARE -> ROUND WINDOW
// ============================================================================
function renderAct7(ctx, sunlitBg, t) {
  const lt = t - 50.10;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 930 - 380);
  ctx.restore();

  // Morph Square (r=10) -> Smooth Oval Airplane Window (r=158)
  const morphP = springSettle(norm(lt, 0.25, 1.45));
  const cx = W * 0.5;
  const cy = 920;
  const ww = lerp(380, 326, morphP);
  const wh = lerp(410, 448, morphP);
  const wr = lerp(10, 163, morphP);

  // Headline
  if (lt < 2.80) {
    drawMaskedText(ctx, 'Making windows round', W * 0.5, 360, norm(lt, 0.12, 0.55), {
      font: '700 46px InterBold',
      tracking: -1.4,
      color: COL.ink,
      bandH: 74,
    });
    drawRibbonText(ctx, 'fixed everything', W * 0.5, 456, 68, norm(lt, 1.05, 1.55), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
  } else {
    drawMaskedText(ctx, 'Pressure spreads smoothly', W * 0.5, 360, norm(lt, 2.95, 3.45), {
      font: '700 46px InterBold',
      tracking: -1.4,
      color: COL.ink,
      bandH: 74,
    });
    drawRibbonText(ctx, 'around the curve', W * 0.5, 456, 64, norm(lt, 4.05, 4.60), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
  }

  // Morphing Window Frame
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(37, 99, 235, 0.22)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.roundRect(-ww * 0.5 - 36, -wh * 0.5 - 36, ww + 72, wh + 72, wr + 32);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = makeCobaltGrad(ctx, 0, -wh * 0.5, 0, wh * 0.5);
  ctx.beginPath();
  ctx.roundRect(-ww * 0.5, -wh * 0.5, ww, wh, wr);
  ctx.fill();

  // Smooth Continuous Flow Streamlines circling the curved window perimeter
  if (morphP > 0.65) {
    const flowA = clamp((morphP - 0.65) * 3);
    ctx.save();
    ctx.globalAlpha = flowA;
    ctx.strokeStyle = COL.sky;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.setLineDash([48, 36]);
    ctx.lineDashOffset = -lt * 160;
    ctx.beginPath();
    ctx.roundRect(-ww * 0.5 - 56, -wh * 0.5 - 56, ww + 112, wh + 112, wr + 52);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  drawFloatingCheck(ctx, cx + 190, cy - 230, 38, norm(lt, 1.35, 1.95));

  drawTight(ctx, 'No weak corner to crack', cx, 1340, {
    font: 'italic 700 44px SerifBoldItalic',
    color: COL.cobalt,
    alpha: easeOutCubic(norm(lt, 4.45, 5.10)),
  });
}

// ============================================================================
// ACT 8 (57.65..68.00s) — TINY BREATHER HOLE + BALANCED PRESSURE + SAFE FLIGHT FINALE
// ============================================================================
function renderAct8(ctx, sunlitBg, t) {
  const lt = t - 57.65;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 930 - 380);
  ctx.restore();

  // Sub-Act 8A (lt 0..2.75s): Tiny breather hole at bottom of oval window
  if (lt < 2.75) {
    const out = 1 - easeOutCubic(norm(lt, 2.48, 2.75));
    drawMaskedText(ctx, 'And that tiny hole', W * 0.5, 360, norm(lt, 0.12, 0.55), {
      font: 'italic 700 48px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: out,
      bandH: 74,
    });
    drawRibbonText(ctx, 'at the bottom?', W * 0.5, 456, 66, norm(lt, 1.00, 1.50), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
      alpha: out,
    });

    const cx = W * 0.5;
    const cy = 940;
    ctx.save();
    ctx.globalAlpha = out;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.roundRect(cx - 200, cy - 260, 400, 520, 200);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = COL.ink;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = makeCobaltGrad(ctx, 0, cy - 220, 0, cy + 220);
    ctx.beginPath();
    ctx.roundRect(cx - 163, cy - 224, 326, 448, 163);
    ctx.fill();

    // Highlighted Breather Hole at bottom
    const pulse = 1 + Math.sin(lt * 8) * 0.14;
    ctx.fillStyle = COL.ink;
    ctx.beginPath();
    ctx.arc(cx, cy + 166, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COL.white;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy + 166, 26 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    drawPointerArrow(ctx, cx - 108, cy + 166, 34, 0, norm(lt, 0.85, 1.35), COL.white);
    ctx.restore();
    return;
  }

  // Sub-Act 8B (lt 2.75..6.55s): 3-Pane Glass Layer Cross-Section Balancing Pressure & Stopping Fog
  if (lt < 6.55) {
    const out = 1 - easeOutCubic(norm(lt, 6.25, 6.55));
    const flowP = easeOutCubic(norm(lt, 3.05, 5.20));

    drawMaskedText(ctx, 'Balances pressure', W * 0.5, 360, norm(lt, 2.85, 3.30), {
      font: '800 64px InterExtraBold',
      tracking: -2.4,
      color: COL.ink,
      alpha: out,
      bandH: 88,
    });
    drawRibbonText(ctx, '& stops fogging', W * 0.5, 458, 60, norm(lt, 4.75, 5.30), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
      alpha: out,
    });

    // Clean 3-Layer Acrylic Glass Cross-Section
    const cx = W * 0.5;
    const cy = 920;
    ctx.save();
    ctx.globalAlpha = out;
    for (const [label, dx, wPane, col] of [
      ['Outer', -180, 34, COL.cobalt],
      ['Middle', 0, 26, COL.blue],
      ['Inner', 180, 24, COL.ink],
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(cx + dx - wPane * 0.5, cy - 220, wPane, 420, 12);
      ctx.fill();
      drawTight(ctx, label, cx + dx, cy - 256, {
        font: '700 26px InterBold',
        color: COL.inkSoft,
      });
    }

    // Bleed Hole gap & Equalizing Airflow Arrows passing through middle pane
    ctx.fillStyle = COL.bgMid;
    ctx.fillRect(cx - 18, cy + 92, 36, 28);

    ctx.strokeStyle = COL.sky;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.setLineDash([20, 16]);
    ctx.lineDashOffset = -lt * 110;
    ctx.beginPath();
    ctx.moveTo(cx + 150, cy + 106);
    ctx.lineTo(cx - 140 * flowP, cy + 106);
    ctx.stroke();

    // Clean vertical pointer line from label below panes up to bleed hole
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 236);
    ctx.lineTo(cx, cy + 128);
    ctx.stroke();

    drawTight(ctx, 'Bleed hole', cx, cy + 270, {
      font: 'italic 700 34px SerifBoldItalic',
      color: COL.cobalt,
    });
    ctx.restore();
    return;
  }

  // Sub-Act 8C Finale (lt 6.55..10.35s): Two Simple Tricks Keeping Every Flight Safe Today
  const fA = easeOutCubic(norm(lt, 6.60, 7.10));
  drawMaskedText(ctx, 'Two simple tricks', W * 0.5, 410, norm(lt, 6.60, 7.05), {
    font: 'italic 700 54px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 82,
  });

  // Two sunlit summary icons floating cleanly side-by-side
  const drawPillSummary = (x, num, title, sub, p) => {
    const sp = springSettle(p);
    if (sp <= 0.01) return;
    ctx.save();
    ctx.translate(x, 820);
    ctx.scale(sp, sp);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.roundRect(-185, -180, 370, 360, 40);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    drawFloatingCheck(ctx, 0, -76, 36, p);
    drawTight(ctx, title, 0, 22, { font: '800 36px InterExtraBold', tracking: -1.1, color: COL.ink });
    drawTight(ctx, sub, 0, 72, { font: 'italic 600 28px SerifItalic', color: COL.inkSoft });
    ctx.restore();
  };

  drawPillSummary(W * 0.5 - 210, '01', 'Oval Curve', 'Spreads stress', norm(lt, 6.75, 7.35));
  drawPillSummary(W * 0.5 + 210, '02', 'Breather Hole', 'Balances pressure', norm(lt, 7.05, 7.65));

  drawRibbonText(ctx, 'keeping every flight safe today', W * 0.5, 1180, 50, norm(lt, 7.55, 8.20), {
    padX: 30,
    padY: 13,
    onLight: true,
    tone: 'cobalt',
    alpha: fA,
  });

  drawTight(ctx, 'made by mia', W * 0.5, 1310, {
    font: '600 24px InterSemiBold',
    tracking: 2.2,
    color: COL.inkMute,
    alpha: easeOutCubic(norm(lt, 8.40, 9.00)),
  });
}

// ============================================================================
// TRANSITIONS
// ============================================================================
function txBrightSweep(ctx, a, b, rawP) {
  const p = easeInOutQuart(clamp(rawP));
  if (p < 0.5) ctx.drawImage(a, 0, 0);
  else ctx.drawImage(b, 0, 0);
  const flash = Math.sin(p * Math.PI);
  ctx.fillStyle = `rgba(248, 250, 252, ${Math.pow(flash, 0.85) * 0.96})`;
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
  if (t < 7.00) renderAct1(ctx, sunlitBg, t);
  else if (t < 16.30) renderAct2(ctx, sunlitBg, t);
  else if (t < 21.50) renderAct3(ctx, nightBg, t);
  else if (t < 32.60) renderAct4(ctx, sunlitBg, t);
  else if (t < 39.30) renderAct5(ctx, sunlitBg, t);
  else if (t < 50.10) renderAct6(ctx, sunlitBg, t);
  else if (t < 57.65) renderAct7(ctx, sunlitBg, t);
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
    const sampleTimes = [2.0, 12.0, 19.5, 27.0, 37.0, 46.0, 54.0, 66.0];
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
    { at: 7.00, style: 'slideX' },
    { at: 16.30, style: 'iris', cy: 940 },
    { at: 21.50, style: 'bright' },
    { at: 32.60, style: 'slideY' },
    { at: 39.30, style: 'iris', cy: 960 },
    { at: 50.10, style: 'bright' },
    { at: 57.65, style: 'slideX' },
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

    if (t > 67.65) {
      ctx.fillStyle = `rgba(248, 250, 252, ${norm(t, 67.65, 68.00) * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }

    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }

    if ((frameIdx + 1) % 160 === 0 || frameIdx + 1 === TOTAL_FRAMES) {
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
  console.log(`\nDONE Airplane Windows Motion Reel -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
