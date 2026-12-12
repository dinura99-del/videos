#!/usr/bin/env node
/**
 * Made by Mia — 50-Second Costco $1.50 Hot Dog Motion Graphics Reel (v5 — Clean Reference Style)
 *
 * Built directly from the 3 Pinterest reference videos' true design language:
 *  - ZERO full-bleed background photos, ZERO SaaS cards, ZERO `STEP 01` boxes, ZERO clutter
 *  - Pure luminous sunlit off-white cutaways (#F5F7FA) with soft diagonal natural window shadows
 *  - Short, punchy cutaways (2.5s - 5s) so Mia stays on camera ~65% of the reel
 *  - Ref 2 signature: sharp-edged Royal Cobalt ribbon bars with long soft realistic directional shadows
 *  - Ref 2 signature: giant glossy extruded 3D numbers over radial-faded micro-grid halos
 *  - Ref 1/3 signature: tight stacked Inter + italic Serif word-by-word A-roll captions at chest height
 *  - Ref 3 signature: crisp animated pen slashes & outlined pointer arrows
 *  - Native 24 fps 1:1 lock (1,200 frames, ZERO duplicate frames, 2s keyframes, smooth VBV stream)
 *  - Royal Cobalt (#2563EB) + Deep Ink (#141820) + Sunlit White (#F5F7FA) — ZERO orange
 *  - Strict social-media safe zone (y = 240..1320, x = 80..980)
 */

import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1200; // 50.000s exact (native 24fps 1:1 lock with 5 x 240f clips)
const FRAME_BYTES = W * H * 4;

const INPUT_VIDEO = path.resolve('public/assets/costco_raw_50s.mp4');
const INPUT_AUDIO = path.resolve('tmp_costco/master_mix.wav');
const OUTPUT_VIDEO = path.resolve('public/assets/made_by_mia_costco_final.mp4');

fs.mkdirSync(path.dirname(OUTPUT_VIDEO), { recursive: true });

// Real Inter font family (@fontsource/inter) + Noto Serif Display Italic for refined contrast
const fontFiles = [
  ['node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'InterRegular'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemiBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtraBold'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-Italic.ttf', 'SerifItalic'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', 'SerifBoldItalic'],
];
for (const [fp, alias] of fontFiles) {
  if (fs.existsSync(fp)) {
    GlobalFonts.registerFromPath(fp, alias);
  } else {
    console.warn('Missing font file:', fp);
  }
}

// Pure, ultra-clean palette (ZERO orange)
const COL = {
  bgTop: '#F7F8FB',
  bgMid: '#F1F3F7',
  bgBot: '#E8ECF2',
  ink: '#141821',
  inkSoft: '#525C6E',
  cobalt: '#2563EB',
  cobaltDark: '#163FA8',
  cobaltDeep: '#0D266B',
  cobaltBright: '#60A5FA',
  cobaltSoft: '#DBEAFE',
  white: '#FFFFFF',
};

// Social-media safe vertical center for A-roll captions (matches user's chest reference!)
const AROLL_Y = 1125;

// Snappy After Effects-style easing curves
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeOutExpo = (x) => {
  const c = clamp(x);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
const easeInOutQuart = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};
const easeOutBack = (x, s = 1.18) => {
  const c = clamp(x);
  return 1 + (s + 1) * Math.pow(c - 1, 3) + s * Math.pow(c - 1, 2);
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

// ============================================================================
// PRE-RENDERED LUMINOUS SUNLIT STUDIO WHITE BACKDROP (Ref 2 signature!)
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

  // Soft diagonal natural window-light rays (exact Ref 2 atmosphere — airy & bright!)
  ctx.save();
  ctx.translate(W * 0.5, H * 0.48);
  ctx.rotate(-0.62);
  const bands = [
    [-920, 290, 'rgba(20, 28, 48, 0.055)'],
    [-460, 260, 'rgba(255, 255, 255, 0.62)'],
    [-40, 210, 'rgba(20, 28, 48, 0.048)'],
    [320, 310, 'rgba(255, 255, 255, 0.52)'],
    [760, 300, 'rgba(20, 28, 48, 0.055)'],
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

  // Ultra-fine imperceptible studio paper micro-grain (static so zero H.264 bitrate waste!)
  const rng = mulberry32(2026);
  const tile = createCanvas(256, 256);
  const tctx = tile.getContext('2d');
  const td = tctx.createImageData(256, 256);
  for (let i = 0; i < td.data.length; i += 4) {
    const v = 128 + (rng() - 0.5) * 28;
    td.data[i] = v;
    td.data[i + 1] = v;
    td.data[i + 2] = v;
    td.data[i + 3] = 9;
  }
  tctx.putImageData(td, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}
const sunlitBg = buildSunlitBackdrop();

// Radial-faded micro-grid halo behind hero numbers (exact Ref 2 '10K' treatment!)
function drawFadedMicroGrid(ctx, cx, cy, size, step = 44, alpha = 1) {
  if (alpha <= 0.01) return;
  const gcv = createCanvas(size, size);
  const gctx = gcv.getContext('2d');
  gctx.strokeStyle = 'rgba(20, 28, 48, 0.13)';
  gctx.lineWidth = 1.25;
  gctx.beginPath();
  for (let p = step * 0.5; p < size; p += step) {
    gctx.moveTo(p, 0);
    gctx.lineTo(p, size);
    gctx.moveTo(0, p);
    gctx.lineTo(size, p);
  }
  gctx.stroke();

  // Soft circular radial mask so edges dissolve seamlessly into pure white!
  gctx.globalCompositeOperation = 'destination-in';
  const rad = gctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.49);
  rad.addColorStop(0, 'rgba(0,0,0,1)');
  rad.addColorStop(0.62, 'rgba(0,0,0,0.45)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = rad;
  gctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(gcv, cx - size * 0.5, cy - size * 0.5);
  ctx.restore();
}
// Pre-render one crisp 700x700 faded micro-grid once for ultra-fast rendering!
const microGridHalo = (() => {
  const cv = createCanvas(720, 720);
  drawFadedMicroGrid(cv.getContext('2d'), 360, 360, 720, 48, 1);
  return cv;
})();

// ============================================================================
// SIGNATURE REFERENCE MOTION-GRAPHICS TYPOGRAPHY HELPERS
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
    color = COL.white,
    alpha = 1,
    scale = 1,
    dx = 0,
    dy = 0,
    shadow = 'none', // 'none' | 'aroll' | 'sunlit' | 'soft'
  } = opts;
  if (alpha <= 0.005) return 0;

  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.translate(x + dx, y + dy);
  if (scale !== 1) ctx.scale(scale, scale);

  if (shadow === 'aroll') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
  } else if (shadow === 'sunlit') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 14;
  } else if (shadow === 'soft') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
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

// Ref 2 Signature: Sharp-edged Royal Cobalt ribbon bar with LONG SOFT REALISTIC SUNLIGHT SHADOW!
function drawCobaltRibbonText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const {
    padX = 24,
    padY = 10,
    tracking = -fontSize * 0.045,
    onLight = true,
    alpha = 1,
    barColor = COL.cobalt,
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

  // Realistic directional sunlit drop shadow cast onto studio floor
  ctx.save();
  ctx.shadowColor = onLight ? 'rgba(18, 30, 58, 0.28)' : 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = onLight ? 28 : 22;
  ctx.shadowOffsetX = onLight ? 8 : 0;
  ctx.shadowOffsetY = onLight ? 18 : 10;
  const g = ctx.createLinearGradient(x0, y0, x0, y0 + bh);
  g.addColorStop(0, barColor === COL.cobalt ? '#2E6DF5' : barColor);
  g.addColorStop(1, barColor === COL.cobalt ? '#1A4AC2' : barColor);
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, bw * sweep, bh);
  ctx.restore();

  // Crisp masked white text emerging tightly inside the ribbon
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

// Ref 2 Signature: Giant Glossy Extruded 3D Cobalt Hero Stat (like Ref 2's '10K' & Ref 1's '$30,000'!)
function drawExtrudedHeroText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const { tracking = -fontSize * 0.05, onLight = true, depth = 9, glintPhase = -1, alpha = 1 } = opts;
  if (progress <= 0.01 || alpha <= 0.005) return;
  const sc = lerp(0.82, 1.0, easeOutBack(progress, 1.15));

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

  // Long soft ground shadow
  ctx.save();
  ctx.shadowColor = onLight ? 'rgba(15, 28, 60, 0.30)' : 'rgba(29, 78, 216, 0.55)';
  ctx.shadowBlur = onLight ? 36 : 38;
  ctx.shadowOffsetX = onLight ? 10 : 0;
  ctx.shadowOffsetY = onLight ? 22 : 8;
  paintStr(depth * 0.45, depth, COL.cobaltDeep);
  ctx.restore();

  // Subtle 3D bevel extrusion stack
  for (let d = depth; d >= 1; d--) {
    const shade = onLight ? '#0F2B72' : '#102F82';
    paintStr(d * 0.42, d * 0.9, shade);
  }

  // Glossy metallic-cobalt face gradient
  const fg = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
  if (onLight) {
    fg.addColorStop(0, '#3B82F6');
    fg.addColorStop(0.45, '#2563EB');
    fg.addColorStop(0.85, '#1740AC');
    fg.addColorStop(1, '#102D7A');
  } else {
    fg.addColorStop(0, '#93C5FD');
    fg.addColorStop(0.32, '#3B82F6');
    fg.addColorStop(0.75, '#2563EB');
    fg.addColorStop(1, '#1D4ED8');
  }
  paintStr(0, 0, fg);

  // Subtle top specular glint star (exact Ref 2 '10K' corner sparkle!)
  if (glintPhase > 0 && glintPhase < 1) {
    const gx = startX + tw * lerp(0.18, 0.88, glintPhase);
    const gy = -fontSize * 0.34;
    const gs = Math.sin(glintPhase * Math.PI) * 34;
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

// Ref 3 Signature: Outlined directional arrow icon beside kinetic words
function drawPointerArrow(ctx, cx, cy, size, angleRad, progress, color = COL.cobaltBright) {
  if (progress <= 0.01) return;
  const s = easeOutBack(progress, 1.3);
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

// Ref 3 Signature: Crisp diagonal/horizontal animated pen slash
function drawSlash(ctx, x0, y0, x1, y1, progress, color = COL.cobalt, width = 10) {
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

// Clean floating minimal sunlit 2.5D icons (cast directly onto sunlit white — NO cards/boxes!)
function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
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

function drawMinimalHotDog(ctx, cx, cy, s, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.34);
  ctx.shadowColor = 'rgba(15, 28, 60, 0.24)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 16;
  // Clean frosted slate bun
  const bg = ctx.createLinearGradient(0, -s * 0.22, 0, s * 0.22);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#DCE3EE');
  ctx.fillStyle = bg;
  roundRect(ctx, -s * 0.42, -s * 0.20, s * 0.84, s * 0.40, s * 0.20);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // Sleek cobalt frank capsule
  const fg = ctx.createLinearGradient(0, -s * 0.11, 0, s * 0.11);
  fg.addColorStop(0, '#3B82F6');
  fg.addColorStop(1, '#1A4AC2');
  ctx.fillStyle = fg;
  roundRect(ctx, -s * 0.50, -s * 0.105, s * 1.0, s * 0.21, s * 0.105);
  ctx.fill();
  // Crisp white wave detail
  ctx.strokeStyle = '#EFF6FF';
  ctx.lineWidth = s * 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    const px = (i / 3) * s * 0.34;
    const py = (i % 2 === 0 ? -1 : 1) * s * 0.036;
    if (i === -3) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMinimalSoda(ctx, cx, cy, s, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(15, 28, 60, 0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 16;
  // Straw
  ctx.strokeStyle = COL.cobalt;
  ctx.lineWidth = s * 0.08;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.22);
  ctx.lineTo(s * 0.08, -s * 0.48);
  ctx.lineTo(s * 0.24, -s * 0.52);
  ctx.stroke();
  // Cup body
  const cg = ctx.createLinearGradient(-s * 0.26, 0, s * 0.26, 0);
  cg.addColorStop(0, '#FFFFFF');
  cg.addColorStop(1, '#D8E0EC');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-s * 0.26, -s * 0.20);
  ctx.lineTo(s * 0.26, -s * 0.20);
  ctx.lineTo(s * 0.18, s * 0.42);
  ctx.lineTo(-s * 0.18, s * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // Cobalt lid
  ctx.fillStyle = COL.cobalt;
  roundRect(ctx, -s * 0.31, -s * 0.28, s * 0.62, s * 0.12, s * 0.06);
  ctx.fill();
  // Cobalt center band
  ctx.fillStyle = '#3B82F6';
  ctx.fillRect(-s * 0.21, s * 0.02, s * 0.42, s * 0.13);
  ctx.restore();
}

function drawPresenterFrame(ctx, presenterCanvas, zoom = 1.0) {
  ctx.save();
  ctx.translate(W * 0.5, H * 0.42);
  ctx.scale(zoom, zoom);
  ctx.drawImage(presenterCanvas, -W * 0.5, -H * 0.42, W, H);
  ctx.restore();
  // Feather soft readability gradient strictly behind chest captions (invisible edges)
  const g = ctx.createLinearGradient(0, AROLL_Y - 230, 0, AROLL_Y + 250);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.44)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, AROLL_Y - 230, W, 480);
}

// ============================================================================
// SCENES (SHORT, ULTRA-CLEAN SUNLIT CUTAWAYS + LIVE WORD-BY-WORD A-ROLL!)
// ============================================================================

// SCENE 1 (0.00 - 5.55s): Mia A-Roll Opening Hook
function renderScene1(ctx, t, presenterCanvas) {
  drawPresenterFrame(ctx, presenterCanvas, lerp(1.0, 1.055, norm(t, 0, 5.55)));

  if (t < 2.98) {
    const out = 1 - easeOutCubic(norm(t, 2.70, 2.96));
    drawTight(ctx, 'A hot dog for just', W * 0.5, AROLL_Y - 88, {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 0.10, 0.42)) * out,
      dy: (1 - easeOutCubic(norm(t, 0.10, 0.42))) * 18,
    });
    drawExtrudedHeroText(ctx, '$1.50?', W * 0.5, AROLL_Y + 8, 152, norm(t, 0.98, 1.42), {
      onLight: false,
      depth: 7,
      glintPhase: norm(t, 1.32, 2.15),
      alpha: out,
    });
    drawTight(ctx, 'combo deal', W * 0.5, AROLL_Y + 104, {
      font: 'italic 700 48px SerifBoldItalic',
      tracking: -0.4,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 1.38, 1.72)) * out,
    });
  } else {
    drawTight(ctx, "In America, that's almost", W * 0.5, AROLL_Y - 76, {
      font: '600 38px InterSemiBold',
      tracking: -0.8,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 3.04, 3.36)),
      dy: (1 - easeOutCubic(norm(t, 3.04, 3.36))) * 16,
    });
    drawCobaltRibbonText(ctx, 'impossible', W * 0.5, AROLL_Y + 6, 86, norm(t, 3.70, 4.14), {
      padX: 30,
      padY: 12,
      onLight: false,
    });
    drawPointerArrow(ctx, W * 0.5 - 122, AROLL_Y + 96, 36, -0.32, norm(t, 4.12, 4.44), COL.cobaltBright);
    drawTight(ctx, 'today.', W * 0.5 + 16, AROLL_Y + 96, {
      font: '700 48px InterBold',
      tracking: -1.4,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 4.16, 4.48)),
    });
  }
}

// SCENE 2A (5.55 - 8.15s): Pure Sunlit Cutaway — Extruded "40" + "DECADES" (Ref 2 '10K' style!)
function renderScene2A(ctx, t) {
  ctx.drawImage(sunlitBg, 0, 0);
  const gridA = easeOutCubic(norm(t, 5.58, 6.08));
  ctx.save();
  ctx.globalAlpha = gridA;
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 770 - 360);
  ctx.restore();

  const count = Math.min(40, Math.max(1, Math.round(lerp(1, 40, easeOutQuart(norm(t, 5.66, 6.86))))));
  const label = `${count}+`;

  drawTight(ctx, 'kept alive for', W * 0.5, 616, {
    font: '600 38px InterSemiBold',
    tracking: -0.9,
    color: COL.ink,
    shadow: 'soft',
    alpha: easeOutCubic(norm(t, 5.60, 5.96)),
    dy: (1 - easeOutCubic(norm(t, 5.60, 5.96))) * 18,
  });

  drawExtrudedHeroText(ctx, label, W * 0.5, 768, 224, norm(t, 5.62, 6.08), {
    onLight: true,
    depth: 11,
    glintPhase: norm(t, 6.82, 7.65),
  });

  drawCobaltRibbonText(ctx, 'years unchanged', W * 0.5, 926, 46, norm(t, 7.06, 7.50), {
    padX: 24,
    padY: 10,
    onLight: true,
  });
}

// SCENE 2B (8.15 - 10.05s): Quick Mia A-Roll — "and there's a clever reason why."
function renderScene2B(ctx, t, presenterCanvas) {
  drawPresenterFrame(ctx, presenterCanvas, lerp(1.03, 1.07, norm(t, 8.15, 10.05)));
  drawTight(ctx, "and there's a", W * 0.5, AROLL_Y - 72, {
    font: '600 38px InterSemiBold',
    tracking: -0.8,
    color: COL.white,
    shadow: 'aroll',
    alpha: easeOutCubic(norm(t, 8.24, 8.54)),
  });
  drawCobaltRibbonText(ctx, 'clever reason', W * 0.5, AROLL_Y + 4, 68, norm(t, 8.78, 9.18), {
    padX: 24,
    padY: 10,
    onLight: false,
  });
  drawTight(ctx, 'why.', W * 0.5, AROLL_Y + 86, {
    font: 'italic 700 58px SerifBoldItalic',
    tracking: -0.5,
    color: COL.white,
    shadow: 'aroll',
    alpha: easeOutCubic(norm(t, 9.28, 9.60)),
  });
}

// SCENE 3 (10.05 - 14.48s): Pure Sunlit Cutaway — Minimal Floating Combo + Reverse Reel "1985"
function renderScene3(ctx, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  // Subtle faded grid behind 1985
  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(t, 11.40, 12.10));
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 860 - 360);
  ctx.restore();

  // Clean floating minimal hot dog + soda cup (NO cards, NO boxes — direct sunlight shadow!)
  const dogP = easeOutBack(norm(t, 10.35, 10.82), 1.25);
  const cupP = easeOutBack(norm(t, 10.88, 11.35), 1.25);
  const floatY = Math.sin(t * 2.4) * 5;

  if (dogP > 0.01) drawMinimalHotDog(ctx, W * 0.5 - 118, 578 + floatY, 176, dogP);
  if (cupP > 0.01) drawMinimalSoda(ctx, W * 0.5 + 118, 572 - floatY, 176, cupP);
  drawTight(ctx, '+', W * 0.5, 578, {
    font: '700 44px InterBold',
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(t, 10.75, 11.08)),
  });

  drawTight(ctx, 'started back in', W * 0.5, 738, {
    font: 'italic 700 48px SerifBoldItalic',
    tracking: -0.4,
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(t, 11.12, 11.50)),
  });

  // Reverse rolling year: 2025 -> 1985
  const yrP = easeOutQuart(norm(t, 11.42, 12.34));
  const yr = Math.round(lerp(2025, 1985, yrP));
  drawExtrudedHeroText(ctx, String(yr), W * 0.5, 884, 210, norm(t, 11.38, 11.82), {
    onLight: true,
    depth: 10,
    glintPhase: norm(t, 12.34, 13.20),
  });

  drawCobaltRibbonText(ctx, 'hot dog & soda  ·  $1.50', W * 0.5, 1044, 34, norm(t, 12.50, 12.96), {
    padX: 22,
    padY: 10,
    onLight: true,
  });
}

// SCENE 4 (14.48 - 19.95s): Pure Sunlit Cutaway — Clean Floating Dual-Line Graph (ZERO card borders!)
function renderScene4(ctx, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  drawTight(ctx, 'Prices went up', W * 0.5, 420, {
    font: '800 66px InterExtraBold',
    tracking: -2.6,
    color: COL.ink,
    shadow: 'soft',
    alpha: easeOutCubic(norm(t, 14.58, 14.96)),
    dy: (1 - easeOutCubic(norm(t, 14.58, 14.96))) * 18,
  });
  drawTight(ctx, 'almost everywhere.', W * 0.5, 488, {
    font: 'italic 700 48px SerifBoldItalic',
    tracking: -0.5,
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(t, 14.96, 15.34)),
  });

  // Floating open graph zone (strictly padded: plot x = 140..760, right label zone = 785..980 — NEVER clips!)
  const x0 = 136;
  const x1 = 760;
  const yTop = 620;
  const yBot = 960;

  // Faint horizontal gridlines dissolving cleanly (no enclosing box!)
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 28, 48, 0.09)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 3; i++) {
    const gy = lerp(yTop, yBot, i / 3);
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x1, gy);
    ctx.stroke();
  }
  ctx.font = '600 22px InterSemiBold';
  ctx.fillStyle = COL.inkSoft;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('1985', x0, yBot + 20);
  ctx.textAlign = 'right';
  ctx.fillText('TODAY', x1, yBot + 20);
  ctx.restore();

  // Rising average inflation curve (separate upper lane yBot-60 -> yTop+12)
  const riseP = easeOutCubic(norm(t, 15.10, 17.20));
  const curveY = (u) => lerp(yBot - 68, yTop + 14, Math.pow(u, 1.38) - Math.sin(u * Math.PI * 3) * 0.025);

  if (riseP > 0.01) {
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const segs = 60;
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * riseP;
      const px = lerp(x0, x1, u);
      const py = curveY(u);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const ex = lerp(x0, x1, riseP);
    const ey = curveY(riseP);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (riseP > 0.88) {
      const la = norm(riseP, 0.88, 1.0);
      drawTight(ctx, '+190%', x1 + 26, curveY(1), {
        font: '800 44px InterExtraBold',
        tracking: -1.5,
        align: 'left',
        color: '#334155',
        alpha: la,
      });
      drawTight(ctx, 'AVG. PRICES', x1 + 26, curveY(1) + 34, {
        font: '600 18px InterSemiBold',
        tracking: 0.6,
        align: 'left',
        color: COL.inkSoft,
        alpha: la,
      });
    }
  }

  // Flat frozen Royal Cobalt $1.50 line (lower lane y = yBot - 16, NEVER crosses rising curve!)
  const flatP = easeOutCubic(norm(t, 18.04, 18.92));
  const flatY = yBot - 18;
  if (flatP > 0.01) {
    ctx.save();
    ctx.shadowColor = 'rgba(37, 99, 235, 0.30)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.strokeStyle = COL.cobalt;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, flatY);
    ctx.lineTo(lerp(x0, x1, flatP), flatY);
    ctx.stroke();
    ctx.restore();

    const fx = lerp(x0, x1, flatP);
    ctx.fillStyle = COL.cobalt;
    ctx.beginPath();
    ctx.arc(fx, flatY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(fx, flatY, 5, 0, Math.PI * 2);
    ctx.fill();

    if (flatP > 0.85) {
      const la = norm(flatP, 0.85, 1.0);
      drawTight(ctx, '$1.50', x1 + 26, flatY, {
        font: '800 48px InterExtraBold',
        tracking: -1.8,
        align: 'left',
        color: COL.cobalt,
        alpha: la,
      });
      drawTight(ctx, 'COSTCO', x1 + 26, flatY + 34, {
        font: '700 18px InterBold',
        tracking: 0.8,
        align: 'left',
        color: COL.cobalt,
        alpha: la,
      });
    }
  }

  // Bottom Ref 2 ribbon punchline
  drawCobaltRibbonText(ctx, 'stayed the same.', W * 0.5, 1118, 50, norm(t, 18.30, 18.82), {
    padX: 26,
    padY: 11,
    onLight: true,
  });
}

// SCENE 5 (19.95 - 25.05s): Mia A-Roll — "When rising costs threatened the deal, leadership REFUSED"
function renderScene5(ctx, t, presenterCanvas) {
  const baseZ = lerp(1.01, 1.05, norm(t, 19.95, 22.80));
  const punch = easeOutExpo(norm(t, 22.84, 23.22)) * 0.055;
  drawPresenterFrame(ctx, presenterCanvas, baseZ + punch);

  if (t < 22.30) {
    const out = 1 - easeOutCubic(norm(t, 22.02, 22.28));
    drawTight(ctx, 'When', W * 0.5, AROLL_Y - 76, {
      font: '600 38px InterSemiBold',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 20.18, 20.48)) * out,
    });
    drawCobaltRibbonText(ctx, 'rising costs ↑', W * 0.5, AROLL_Y + 2, 68, norm(t, 20.74, 21.14), {
      padX: 26,
      padY: 10,
      onLight: false,
      alpha: out,
    });
    drawTight(ctx, 'threatened the deal,', W * 0.5, AROLL_Y + 86, {
      font: 'italic 700 48px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 21.24, 21.58)) * out,
    });
  } else {
    drawTight(ctx, "Costco's leadership", W * 0.5, AROLL_Y - 88, {
      font: '600 40px InterSemiBold',
      tracking: -0.9,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 22.34, 22.64)),
    });
    drawExtrudedHeroText(ctx, 'REFUSED', W * 0.5, AROLL_Y + 6, 126, norm(t, 22.82, 23.24), {
      onLight: false,
      depth: 7,
      glintPhase: norm(t, 23.18, 24.05),
    });
    drawTight(ctx, 'to let it go.', W * 0.5 - 64, AROLL_Y + 102, {
      font: 'italic 700 48px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 23.38, 23.72)),
    });
    // Tiny sleek struck-through "$2.50" tag beside "to let it go."
    const ta = easeOutCubic(norm(t, 23.24, 23.52));
    drawTight(ctx, '$2.50', W * 0.5 + 148, AROLL_Y + 104, {
      font: '700 34px InterBold',
      color: 'rgba(255,255,255,0.58)',
      alpha: ta,
    });
    drawSlash(
      ctx,
      W * 0.5 + 98,
      AROLL_Y + 116,
      W * 0.5 + 198,
      AROLL_Y + 90,
      norm(t, 23.46, 23.82),
      COL.cobaltBright,
      5
    );
  }
}

// SCENE 6 (25.05 - 29.95s): Pure Sunlit Cutaway — "cheap meal" slash -> "a promise" + minimal check
function renderScene6(ctx, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  if (t < 27.46) {
    const out = 1 - easeOutCubic(norm(t, 27.18, 27.45));
    ctx.save();
    ctx.globalAlpha = out;
    drawTight(ctx, 'more than just a', W * 0.5, 720, {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(t, 25.16, 25.52)),
    });
    drawTight(ctx, 'cheap meal.', W * 0.5, 816, {
      font: '800 108px InterExtraBold',
      tracking: -4.4,
      color: COL.ink,
      shadow: 'sunlit',
      alpha: easeOutCubic(norm(t, 25.52, 25.90)),
    });
    drawSlash(ctx, 210, 824, W - 210, 808, norm(t, 26.28, 26.68), COL.cobalt, 14);
    ctx.restore();
  } else {
    // Minimal clean checkmark circle floating directly on sunlit white (NO box, NO clipart seal!)
    const cp = easeOutBack(norm(t, 27.58, 28.04), 1.25);
    const cy = 620;
    ctx.save();
    ctx.translate(W * 0.5, cy);
    ctx.scale(cp, cp);
    ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 16;
    const cg = ctx.createLinearGradient(0, -68, 0, 68);
    cg.addColorStop(0, '#3B82F6');
    cg.addColorStop(1, '#1A4AC2');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const chk = easeOutCubic(norm(t, 27.84, 28.26));
    if (chk > 0.01) {
      ctx.strokeStyle = COL.white;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const a = [-26, 2];
      const b = [-6, 22];
      const c = [29, -18];
      if (chk < 0.42) {
        const u = chk / 0.42;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u));
      } else {
        const u = (chk - 0.42) / 0.58;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(lerp(b[0], c[0], u), lerp(b[1], c[1], u));
      }
      ctx.stroke();
    }
    ctx.restore();

    drawTight(ctx, 'it became', W * 0.5, 766, {
      font: 'italic 700 50px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(t, 27.52, 27.84)),
    });
    drawCobaltRibbonText(ctx, 'a promise', W * 0.5, 868, 92, norm(t, 27.68, 28.14), {
      padX: 34,
      padY: 14,
      onLight: true,
    });
    drawTight(ctx, 'to customers.', W * 0.5, 976, {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.ink,
      alpha: easeOutCubic(norm(t, 28.28, 28.64)),
    });
  }
}

// SCENE 7 (29.95 - 34.10s): Mia A-Roll — "Why keep it so cheap? Because people remember a great deal."
function renderScene7(ctx, t, presenterCanvas) {
  drawPresenterFrame(ctx, presenterCanvas, lerp(1.01, 1.06, norm(t, 29.95, 34.10)));

  if (t < 31.86) {
    const out = 1 - easeOutCubic(norm(t, 31.58, 31.84));
    drawTight(ctx, 'Why keep it', W * 0.5, AROLL_Y - 58, {
      font: '600 48px InterSemiBold',
      tracking: -1.4,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 30.18, 30.50)) * out,
    });
    drawCobaltRibbonText(ctx, 'so cheap?', W * 0.5, AROLL_Y + 32, 78, norm(t, 30.68, 31.08), {
      padX: 28,
      padY: 12,
      onLight: false,
      alpha: out,
    });
  } else {
    drawTight(ctx, 'Because people', W * 0.5, AROLL_Y - 76, {
      font: '600 40px InterSemiBold',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 31.92, 32.24)),
    });
    drawCobaltRibbonText(ctx, 'remember', W * 0.5, AROLL_Y + 6, 86, norm(t, 32.32, 32.74), {
      padX: 30,
      padY: 12,
      onLight: false,
    });
    drawPointerArrow(ctx, W * 0.5 - 178, AROLL_Y + 96, 36, -0.32, norm(t, 32.78, 33.10), COL.cobaltBright);
    drawTight(ctx, 'a great deal.', W * 0.5 + 18, AROLL_Y + 96, {
      font: 'italic 700 50px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 32.82, 33.14)),
    });
  }
}

// SCENE 8 (34.10 - 39.75s): Pure Sunlit Cutaway — Ultra-Clean Horizontal 3-Word Flow + Slash
function renderScene8(ctx, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  if (t < 37.18) {
    const out = 1 - easeOutCubic(norm(t, 36.92, 37.16));
    ctx.save();
    ctx.globalAlpha = out;

    const nodes = [
      { x: 222, label: 'Shoppers', sub: 'walk in', t0: 34.24, cobalt: false },
      { x: 540, label: 'Visits', sub: 'fill carts', t0: 34.98, cobalt: false },
      { x: 858, label: 'Loyalty', sub: 'stays high', t0: 35.72, cobalt: true },
    ];

    // Trimmed crisp horizontal arrows floating on sunlit white (NO boxes!)
    for (let i = 0; i < 2; i++) {
      const ap = easeOutCubic(norm(t, nodes[i].t0 + 0.44, nodes[i].t0 + 0.72));
      if (ap <= 0.01) continue;
      const ax0 = nodes[i].x + 92;
      const ax1 = nodes[i + 1].x - 92;
      const ay = 780;
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 28, 48, 0.34)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax0, ay);
      ctx.lineTo(lerp(ax0, ax1, ap), ay);
      ctx.stroke();
      if (ap > 0.78) {
        ctx.fillStyle = 'rgba(20, 28, 48, 0.45)';
        ctx.beginPath();
        ctx.moveTo(ax1 + 4, ay);
        ctx.lineTo(ax1 - 10, ay - 8);
        ctx.lineTo(ax1 - 10, ay + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    nodes.forEach((nd, i) => {
      const sp = easeOutBack(norm(t, nd.t0, nd.t0 + 0.44), 1.22);
      const a = clamp(norm(t, nd.t0, nd.t0 + 0.22));
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = a * out;
      ctx.translate(nd.x, 780);
      ctx.scale(sp, sp);

      ctx.shadowColor = nd.cobalt ? 'rgba(37, 99, 235, 0.28)' : 'rgba(15, 28, 60, 0.16)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = 6;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = nd.cobalt ? COL.cobalt : COL.white;
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      ctx.font = '800 30px InterExtraBold';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = nd.cobalt ? COL.white : COL.ink;
      ctx.fillText(`0${i + 1}`, 0, 1);
      ctx.restore();

      drawTight(ctx, nd.label, nd.x, 878, {
        font: '800 38px InterExtraBold',
        tracking: -1.4,
        color: nd.cobalt ? COL.cobalt : COL.ink,
        alpha: a * out,
      });
      drawTight(ctx, nd.sub, nd.x, 920, {
        font: 'italic 600 28px SerifItalic',
        color: COL.inkSoft,
        alpha: a * out,
      });
    });

    drawCobaltRibbonText(ctx, 'builds real loyalty', W * 0.5, 1058, 44, norm(t, 36.02, 36.50), {
      padX: 24,
      padY: 10,
      onLight: true,
      alpha: out,
    });
    ctx.restore();
  } else {
    drawTight(ctx, "The goal isn't just", W * 0.5, 728, {
      font: '600 44px InterSemiBold',
      tracking: -1.1,
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(t, 37.24, 37.60)),
    });
    drawTight(ctx, 'selling hot dogs.', W * 0.5, 822, {
      font: '800 88px InterExtraBold',
      tracking: -3.6,
      color: COL.ink,
      shadow: 'sunlit',
      alpha: easeOutCubic(norm(t, 37.54, 37.90)),
    });
    drawSlash(ctx, 174, 830, W - 174, 814, norm(t, 38.04, 38.48), COL.cobalt, 14);
  }
}

// SCENE 9 (39.75 - 50.00s): Mia A-Roll Finale (Clean, Confident, Zero Fake Poll Widget!)
function renderScene9(ctx, t, presenterCanvas) {
  drawPresenterFrame(ctx, presenterCanvas, lerp(1.01, 1.075, norm(t, 39.75, 50.0)));

  if (t < 43.65) {
    const out = 1 - easeOutCubic(norm(t, 43.34, 43.62));
    drawTight(ctx, 'making customers feel', W * 0.5, AROLL_Y - 68, {
      font: '600 40px InterSemiBold',
      tracking: -0.9,
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 40.16, 40.52)) * out,
    });
    drawCobaltRibbonText(ctx, 'real value.', W * 0.5, AROLL_Y + 18, 86, norm(t, 41.18, 41.64), {
      padX: 30,
      padY: 12,
      onLight: false,
      alpha: out,
    });
  } else if (t < 47.34) {
    const out = 1 - easeOutCubic(norm(t, 47.04, 47.32));
    drawTight(ctx, "America's most", W * 0.5, AROLL_Y - 82, {
      font: '600 42px InterSemiBold',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 43.82, 44.18)) * out,
    });
    drawExtrudedHeroText(ctx, 'FAMOUS', W * 0.5, AROLL_Y + 8, 132, norm(t, 44.74, 45.18), {
      onLight: false,
      depth: 7,
      glintPhase: norm(t, 45.10, 46.10),
      alpha: out,
    });
    drawTight(ctx, 'food deal.', W * 0.5, AROLL_Y + 102, {
      font: 'italic 700 52px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 45.28, 45.64)) * out,
    });
  } else {
    drawTight(ctx, 'Would you', W * 0.5, AROLL_Y - 62, {
      font: 'italic 700 58px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: easeOutCubic(norm(t, 47.40, 47.74)),
    });
    drawCobaltRibbonText(ctx, 'buy one?', W * 0.5, AROLL_Y + 28, 92, norm(t, 47.72, 48.18), {
      padX: 34,
      padY: 14,
      onLight: false,
    });
    drawTight(ctx, 'made by mia', W * 0.5, AROLL_Y + 126, {
      font: '600 24px InterSemiBold',
      tracking: 2.2,
      color: 'rgba(255,255,255,0.72)',
      alpha: easeOutCubic(norm(t, 48.42, 48.92)),
    });
  }
}

// ============================================================================
// REF 2 SIGNATURE SILKY BRIGHT LIGHT-WIPE TRANSITION + CLEAN SLIDE
// ============================================================================
function txBrightSweep(ctx, a, b, rawP) {
  const p = easeInOutQuart(clamp(rawP));
  if (p < 0.5) {
    ctx.drawImage(a, 0, 0);
  } else {
    ctx.drawImage(b, 0, 0);
  }
  // Luminous diagonal white-out flash (matches Ref 2's 0:04 / 0:13 / 0:26 silky cut!)
  const flash = Math.sin(p * Math.PI);
  ctx.fillStyle = `rgba(246, 248, 252, ${Math.pow(flash, 0.85) * 0.96})`;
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

// ============================================================================
// NATIVE 24 FPS STREAMING RENDER LOOP (ZERO DUPLICATE FRAMES, SMOOTH VBV!)
// ============================================================================
async function main() {
  const startMs = Date.now();
  const mainCanvas = createCanvas(W, H);
  const mainCtx = mainCanvas.getContext('2d');
  mainCtx.imageSmoothingEnabled = true;
  mainCtx.imageSmoothingQuality = 'high';

  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  ctxA.imageSmoothingEnabled = true;
  ctxA.imageSmoothingQuality = 'high';

  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');
  ctxB.imageSmoothingEnabled = true;
  ctxB.imageSmoothingQuality = 'high';

  const presenterCanvas = createCanvas(W, H);
  const presenterCtx = presenterCanvas.getContext('2d');

  const decoder = spawn('ffmpeg', [
    '-loglevel', 'error',
    '-i', INPUT_VIDEO,
    '-vf', 'scale=1080:1920:flags=lanczos,unsharp=3:3:0.28:3:3:0.0,eq=contrast=1.04:saturation=1.03:brightness=0.005',
    '-vsync', 'passthrough',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    'pipe:1',
  ]);

  const encoder = spawn('ffmpeg', [
    '-y',
    '-loglevel', 'error',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-r', `${FPS}`,
    '-i', 'pipe:0',
    '-i', INPUT_AUDIO,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '20',
    '-maxrate', '3800k',
    '-bufsize', '7600k',
    '-g', '48',
    '-keyint_min', '24',
    '-sc_threshold', '40',
    '-bf', '2',
    '-pix_fmt', 'yuv420p',
    '-profile:v', 'high',
    '-level', '4.1',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-colorspace', 'bt709',
    '-movflags', '+faststart',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-t', '50.0',
    OUTPUT_VIDEO,
  ]);

  decoder.stderr.on('data', (d) => process.stderr.write(`[dec] ${d}`));
  encoder.stderr.on('data', (d) => process.stderr.write(`[enc] ${d}`));

  const encDone = new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`encoder exited ${code}`))));
    encoder.on('error', reject);
  });

  const chunks = [];
  let buffered = 0;
  let decEnded = false;
  let waiters = [];

  decoder.stdout.on('data', (chunk) => {
    chunks.push(chunk);
    buffered += chunk.length;
    if (buffered >= FRAME_BYTES * 3) decoder.stdout.pause();
    while (waiters.length > 0 && (buffered >= FRAME_BYTES || decEnded)) waiters.shift()();
  });
  decoder.stdout.on('end', () => {
    decEnded = true;
    while (waiters.length > 0) waiters.shift()();
  });

  async function readNextFrame(lastFrame) {
    while (buffered < FRAME_BYTES && !decEnded) {
      decoder.stdout.resume();
      await new Promise((r) => waiters.push(r));
    }
    if (buffered < FRAME_BYTES) return lastFrame;
    const out = Buffer.allocUnsafe(FRAME_BYTES);
    let offset = 0;
    while (offset < FRAME_BYTES) {
      const head = chunks[0];
      const need = FRAME_BYTES - offset;
      if (head.length <= need) {
        head.copy(out, offset);
        offset += head.length;
        chunks.shift();
      } else {
        head.copy(out, offset, 0, need);
        chunks[0] = head.subarray(need);
        offset += need;
      }
    }
    buffered -= FRAME_BYTES;
    if (buffered < FRAME_BYTES * 2 && !decEnded) decoder.stdout.resume();
    return out;
  }

  let lastBuf = null;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const pBuf = await readNextFrame(lastBuf);
    if (pBuf) {
      lastBuf = pBuf;
      const needsPresenter =
        t < 5.70 ||
        (t >= 7.98 && t < 10.22) ||
        (t >= 19.78 && t < 25.22) ||
        (t >= 29.78 && t < 34.26) ||
        t >= 39.60;
      if (needsPresenter) {
        presenterCtx.putImageData(
          new ImageData(new Uint8ClampedArray(pBuf.buffer, pBuf.byteOffset, FRAME_BYTES), W, H),
          0,
          0
        );
      }
    }

    if (t < 5.38) {
      renderScene1(mainCtx, t, presenterCanvas);
    } else if (t < 5.66) {
      renderScene1(ctxA, t, presenterCanvas);
      renderScene2A(ctxB, t);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 5.38, 5.66));
    } else if (t < 8.00) {
      renderScene2A(mainCtx, t);
    } else if (t < 8.26) {
      renderScene2A(ctxA, t);
      renderScene2B(ctxB, t, presenterCanvas);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 8.00, 8.26));
    } else if (t < 9.90) {
      renderScene2B(mainCtx, t, presenterCanvas);
    } else if (t < 10.18) {
      renderScene2B(ctxA, t, presenterCanvas);
      renderScene3(ctxB, t);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 9.90, 10.18));
    } else if (t < 14.32) {
      renderScene3(mainCtx, t);
    } else if (t < 14.60) {
      renderScene3(ctxA, t);
      renderScene4(ctxB, t);
      txCleanSlide(mainCtx, bufA, bufB, norm(t, 14.32, 14.60), 'x');
    } else if (t < 19.82) {
      renderScene4(mainCtx, t);
    } else if (t < 20.10) {
      renderScene4(ctxA, t);
      renderScene5(ctxB, t, presenterCanvas);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 19.82, 20.10));
    } else if (t < 24.90) {
      renderScene5(mainCtx, t, presenterCanvas);
    } else if (t < 25.18) {
      renderScene5(ctxA, t, presenterCanvas);
      renderScene6(ctxB, t);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 24.90, 25.18));
    } else if (t < 29.82) {
      renderScene6(mainCtx, t);
    } else if (t < 30.10) {
      renderScene6(ctxA, t);
      renderScene7(ctxB, t, presenterCanvas);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 29.82, 30.10));
    } else if (t < 33.96) {
      renderScene7(mainCtx, t, presenterCanvas);
    } else if (t < 34.24) {
      renderScene7(ctxA, t, presenterCanvas);
      renderScene8(ctxB, t);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 33.96, 34.24));
    } else if (t < 39.66) {
      renderScene8(mainCtx, t);
    } else if (t < 39.94) {
      renderScene8(ctxA, t);
      renderScene9(ctxB, t, presenterCanvas);
      txBrightSweep(mainCtx, bufA, bufB, norm(t, 39.66, 39.94));
    } else {
      renderScene9(mainCtx, t, presenterCanvas);
    }

    if (t > 49.72) {
      mainCtx.fillStyle = `rgba(0, 0, 0, ${norm(t, 49.72, 50.0) * 0.35})`;
      mainCtx.fillRect(0, 0, W, H);
    }

    const outRaw = mainCtx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await new Promise((r) => encoder.stdin.once('drain', r));
    }

    if ((f + 1) % 240 === 0 || f === TOTAL_FRAMES - 1) {
      console.log(`Rendered ${f + 1}/${TOTAL_FRAMES} frames (${((Date.now() - startMs) / 1000).toFixed(1)}s)`);
    }
  }

  encoder.stdin.end();
  await encDone;
  const stats = fs.statSync(OUTPUT_VIDEO);
  console.log(`Done! Output: ${OUTPUT_VIDEO} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
