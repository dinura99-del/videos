#!/usr/bin/env node
/**
 * Made by Mia — 30-Second Wi-Fi Sensing Editorial Video Compositor (v2)
 * Features:
 *  - Pinterest reference-matched giant asymmetric stacked & overlapping glossy typography
 *  - Soft-rounded frosted-duotone tactile 3D icons (matching user's camera icon reference)
 *  - Zero stick-figure illustrations anywhere
 *  - Sunlit warm paper drafting grid, fluted-glass louver slices, diagonal light wipes
 *  - Exact 1080x1920 @ 30fps H.264 MP4 + AAC 192kbps stereo
 */

import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 30;
const TOTAL_FRAMES = 900; // 30.000s exact
const FRAME_BYTES = W * H * 4;

const INPUT_VIDEO = path.resolve('public/assets/aistudio/202612050953_6dd67a64.mp4');
const INPUT_AUDIO = path.resolve('tmp_audio/master_mix.wav');
const OUTPUT_VIDEO = path.resolve('public/assets/made_by_mia_wifi_sensing_final.mp4');

fs.mkdirSync(path.dirname(OUTPUT_VIDEO), { recursive: true });

// Register system editorial fonts
const fontMap = [
  ['/usr/share/fonts/truetype/noto/NotoSansDisplay-Regular.ttf', 'EditorialSans'],
  ['/usr/share/fonts/truetype/noto/NotoSansDisplay-Bold.ttf', 'EditorialSansBold'],
  ['/usr/share/fonts/truetype/noto/NotoSansDisplay-Italic.ttf', 'EditorialSansItalic'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-Italic.ttf', 'EditorialSerifItalic'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', 'EditorialSerifBoldItalic'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-Regular.ttf', 'EditorialSerif'],
];
for (const [fp, alias] of fontMap) {
  if (fs.existsSync(fp)) GlobalFonts.registerFromPath(fp, alias);
}

// Restrained Editorial Color System (NO lime neon, NO AI blue/purple/cyan)
const C = {
  paperLight: '#F4F1EB',
  paperMid: '#EAE5DC',
  paperDeep: '#DFD9CE',
  ink: '#1A1917',
  inkSoft: '#49453F',
  gridLine: 'rgba(42, 39, 34, 0.13)',
  gridMajor: 'rgba(42, 39, 34, 0.28)',
  ribbon: 'rgba(176, 170, 159, 0.38)',
  // Primary editorial accent: Crimson / Cinnabar
  redBright: '#E62E2E',
  red: '#C81E1E',
  redDeep: '#841010',
  redGlow: 'rgba(220, 32, 32, 0.42)',
  // Sculpted frosted icon surfaces (duotone warm slate, alabaster, crimson, soft amber)
  slateTop: '#6C6963',
  slateMid: '#46433E',
  slateBot: '#252320',
  slateBase: '#181715',
  frostWhite: 'rgba(248, 245, 240, 0.92)',
  frostSoft: 'rgba(248, 245, 240, 0.62)',
  cream: '#F5F1E9',
  amberTop: '#F4C977',
  amberBot: '#C98A28',
};

// Easing Helpers
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutExpo = (x) => {
  const c = clamp(x);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
const easeInOutQuart = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};
const easeOutBack = (x) => {
  const c = clamp(x);
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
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

// Pre-render sunlit warm editorial paper + diagonal window gobo
function buildPaperBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, C.paperLight);
  bg.addColorStop(0.55, C.paperMid);
  bg.addColorStop(1, C.paperDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(-0.56);
  const bands = [
    [-980, 260, 'rgba(30, 26, 20, 0.055)'],
    [-520, 220, 'rgba(255, 253, 248, 0.36)'],
    [-120, 210, 'rgba(30, 26, 20, 0.050)'],
    [240, 280, 'rgba(255, 253, 248, 0.32)'],
    [640, 290, 'rgba(30, 26, 20, 0.060)'],
  ];
  for (const [y, h, col] of bands) {
    const g = ctx.createLinearGradient(0, y - 90, 0, y + h + 90);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.28, col);
    g.addColorStop(0.72, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1400, y - 90, 2800, h + 180);
  }
  ctx.restore();

  const vig = ctx.createRadialGradient(W * 0.48, H * 0.45, 220, W * 0.5, H * 0.5, 1180);
  vig.addColorStop(0, 'rgba(255,255,255,0)');
  vig.addColorStop(1, 'rgba(28,24,18,0.085)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const rng = mulberry32(20261205);
  const grainTile = createCanvas(256, 256);
  const gctx = grainTile.getContext('2d');
  const gdata = gctx.createImageData(256, 256);
  for (let i = 0; i < gdata.data.length; i += 4) {
    const v = 128 + (rng() - 0.5) * 40;
    gdata.data[i] = v;
    gdata.data[i + 1] = v - 2;
    gdata.data[i + 2] = v - 5;
    gdata.data[i + 3] = 13;
  }
  gctx.putImageData(gdata, 0, 0);
  ctx.fillStyle = ctx.createPattern(grainTile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}
const paperBackdrop = buildPaperBackdrop();

// Signature 4x4 Editorial Drafting Grid (Ref 1)
function drawDraftingGrid(ctx, gx, gy, gw, gh, alpha = 1, drawRibbon = true, phase = 0) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (drawRibbon) {
    ctx.save();
    ctx.strokeStyle = C.ribbon;
    ctx.lineWidth = 78;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx - 120, gy + gh + 260);
    ctx.bezierCurveTo(
      gx + gw * 0.08,
      gy + gh * 0.46 + Math.sin(phase) * 16,
      gx + gw * 0.85,
      gy + gh * 0.52 - Math.cos(phase) * 16,
      gx + gw + 130,
      gy - 120
    );
    ctx.stroke();
    ctx.restore();
  }
  const major = 4;
  const minorPer = 4;
  ctx.strokeStyle = C.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= major * minorPer; i++) {
    const x = gx + (gw * i) / (major * minorPer);
    ctx.moveTo(x, gy);
    ctx.lineTo(x, gy + gh);
  }
  for (let j = 0; j <= major * minorPer; j++) {
    const y = gy + (gh * j) / (major * minorPer);
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
  }
  ctx.stroke();

  ctx.strokeStyle = C.gridMajor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= major; i++) {
    const x = gx + (gw * i) / major;
    ctx.moveTo(x, gy);
    ctx.lineTo(x, gy + gh);
  }
  for (let j = 0; j <= major; j++) {
    const y = gy + (gh * j) / major;
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(28, 25, 22, 0.52)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i <= major; i++) {
    for (let j = 0; j <= major; j++) {
      const x = gx + (gw * i) / major;
      const y = gy + (gh * j) / major;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(28, 25, 22, 0.42)';
  for (let i = 0; i < major; i++) {
    for (let j = 0; j < major; j++) {
      ctx.beginPath();
      ctx.arc(gx + ((i + 0.5) * gw) / major, gy + ((j + 0.5) * gh) / major, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// REFERENCE-MATCHED TYPOGRAPHY HELPERS (Screenshots 1 & 2)
// ============================================================================

/**
 * Draw tight-tracked display text (manual kerning tweak for ultra-crisp Pinterest impact).
 * Supports glossy diagonal gradient fills (like the "$30,000" screenshot) + subtle depth glow.
 */
function measureTight(ctx, text, trackingPx) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += trackingPx;
  }
  return w;
}

function drawTightText(ctx, text, x, y, opts = {}) {
  const {
    font = '700 124px EditorialSansBold',
    tracking = -4.5,
    align = 'center',
    style = 'white', // 'white' | 'crimson' | 'ink' | 'cream' | 'glossyCrimson' | 'glossyWhite' | 'glossyInk'
    alpha = 1,
    scale = 1,
    yOffset = 0,
    xOffset = 0,
    darkBg = true,
    glow = false,
  } = opts;
  if (alpha <= 0.005) return 0;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const totalW = measureTight(ctx, text, tracking);
  let startX = x - totalW / 2;
  if (align === 'left') startX = x;
  if (align === 'right') startX = x - totalW;

  const anchorX = align === 'center' ? x : align === 'left' ? x : x;
  ctx.translate(anchorX + xOffset, y + yOffset);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.translate(-anchorX, -y);

  // Subtle metallic/glossy diagonal sheen gradient (like the $30,000 reference!)
  let fill = '#FFFFFF';
  const sizeMatch = font.match(/(\d+)px/);
  const fs = sizeMatch ? Number(sizeMatch[1]) : 100;
  if (style === 'glossyCrimson') {
    const g = ctx.createLinearGradient(startX, y - fs * 0.55, startX + totalW * 0.55, y + fs * 0.55);
    if (darkBg) {
      g.addColorStop(0, '#FF5C5C');
      g.addColorStop(0.32, '#EE2626');
      g.addColorStop(0.62, '#FF4242');
      g.addColorStop(1, '#C91818');
    } else {
      g.addColorStop(0, '#ED3B3B');
      g.addColorStop(0.35, '#C81E1E');
      g.addColorStop(0.68, '#DF2929');
      g.addColorStop(1, '#9E1414');
    }
    fill = g;
  } else if (style === 'glossyWhite') {
    const g = ctx.createLinearGradient(startX, y - fs * 0.5, startX, y + fs * 0.55);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.6, '#F2EEE7');
    g.addColorStop(1, '#C9C3B8');
    fill = g;
  } else if (style === 'glossyInk') {
    const g = ctx.createLinearGradient(startX, y - fs * 0.55, startX + totalW * 0.35, y + fs * 0.55);
    g.addColorStop(0, '#3D3A35');
    g.addColorStop(0.42, '#1C1B19');
    g.addColorStop(1, '#0F0E0D');
    fill = g;
  } else if (style === 'crimson') {
    fill = C.red;
  } else if (style === 'ink') {
    fill = C.ink;
  } else if (style === 'cream') {
    fill = C.cream;
  }

  // Optional soft radial ambient lift / glow (Ref 1 "$30,000" style, restrained)
  if (glow && style.includes('Crimson')) {
    ctx.save();
    ctx.shadowColor = darkBg ? 'rgba(225, 34, 34, 0.55)' : 'rgba(180, 22, 22, 0.25)';
    ctx.shadowBlur = darkBg ? 38 : 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = darkBg ? 4 : 10;
    ctx.fillStyle = fill;
    let cx = startX;
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cx, y);
      cx += ctx.measureText(text[i]).width + tracking;
    }
    ctx.restore();
  }

  // Crisp drop shadow for depth & contrast
  ctx.shadowColor = darkBg ? 'rgba(0, 0, 0, 0.74)' : 'rgba(22, 18, 14, 0.18)';
  ctx.shadowBlur = darkBg ? 24 : 18;
  ctx.shadowOffsetX = darkBg ? 0 : 6;
  ctx.shadowOffsetY = darkBg ? 8 : 11;
  ctx.fillStyle = fill;

  let cx = startX;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cx, y);
    cx += ctx.measureText(text[i]).width + tracking;
  }

  // Very subtle upper specular bevel hairline on giant glossy hero text
  if (style.startsWith('glossy') && fs >= 84) {
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = style === 'glossyInk' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.4;
    let sx = startX;
    for (let i = 0; i < text.length; i++) {
      ctx.strokeText(text[i], sx, y);
      sx += ctx.measureText(text[i]).width + tracking;
    }
  }

  ctx.restore();
  return totalW;
}

// Crimson solid bar wipe (Ref 2 accent, restrained use)
function drawRedBarText(ctx, text, cx, cy, fontSize, wipeProgress, opts = {}) {
  const { padX = 28, padY = 12, darkBg = false } = opts;
  const p = easeOutExpo(wipeProgress);
  if (p <= 0.005) return;
  ctx.save();
  ctx.font = `700 ${fontSize}px EditorialSansBold`;
  const tw = measureTight(ctx, text, -2.2);
  const bw = tw + padX * 2;
  const bh = fontSize * 1.06 + padY * 2;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  ctx.save();
  ctx.shadowColor = darkBg ? 'rgba(0,0,0,0.58)' : 'rgba(22,16,14,0.24)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 12;
  const bg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  bg.addColorStop(0, '#DE2626');
  bg.addColorStop(1, '#A61414');
  ctx.fillStyle = bg;
  ctx.fillRect(bx, by, bw * p, bh);
  ctx.restore();

  const tp = easeOutCubic(clamp((wipeProgress - 0.08) / 0.72));
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by - 10, bw * p + 2, bh + 20);
  ctx.clip();
  drawTightText(ctx, text, cx, cy + 2, {
    font: `700 ${fontSize}px EditorialSansBold`,
    tracking: -2.2,
    style: 'white',
    alpha: tp,
    yOffset: (1 - tp) * 14,
    darkBg: true,
  });
  ctx.restore();
  ctx.restore();
}

// Crisp outlined vector pointer arrow (inspired by Screenshot 1's paper-plane icon)
function drawOutlinedPointer(ctx, cx, cy, size, rotation, progress, color = C.redBright) {
  const p = easeOutBack(progress);
  if (p <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale(p, p);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(-size * 0.52, -size * 0.44);
  ctx.lineTo(-size * 0.22, 0);
  ctx.lineTo(-size * 0.52, size * 0.44);
  ctx.closePath();
  ctx.moveTo(-size * 0.22, 0);
  ctx.lineTo(size * 0.58, 0);
  ctx.stroke();
  ctx.restore();
}

// Crisp outlined subtle hand-drawn underline
function drawHandUnderline(ctx, x1, x2, y, progress, color = C.redBright, thickness = 6) {
  const p = easeOutCubic(progress);
  if (p <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 36;
  const maxStep = Math.floor(steps * p);
  for (let i = 0; i <= maxStep; i++) {
    const u = i / steps;
    const px = lerp(x1, x2, u);
    const py = y - Math.sin(u * Math.PI) * 8 + Math.sin(u * Math.PI * 2) * 2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// SOFT FROSTED-DUOTONE SCULPTED 3D ICONS (Screenshot 3 Camera Icon Style!)
// Plump rounded squircles, lush soft inner gradients, translucent frosted cutouts,
// delicate 1px bright inner bevel rim, detached rounded base pill, ZERO stick limbs!
// ============================================================================

function drawFrostedSquircleBody(ctx, x, y, w, h, r, palette = 'slate', shadowScale = 1) {
  // Soft directional ambient drop shadow matching diagonal window light
  ctx.save();
  ctx.shadowColor =
    palette === 'crimson'
      ? 'rgba(130, 18, 18, 0.28)'
      : palette === 'amber'
        ? 'rgba(120, 78, 16, 0.24)'
        : 'rgba(24, 21, 18, 0.24)';
  ctx.shadowBlur = 44 * shadowScale;
  ctx.shadowOffsetX = 16 * shadowScale;
  ctx.shadowOffsetY = 28 * shadowScale;

  // Lush vertical + bottom-weighted soft gradient (exact Screenshot 3 feel!)
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (palette === 'crimson') {
    g.addColorStop(0, '#EB6B6B');
    g.addColorStop(0.45, '#DC3B3B');
    g.addColorStop(0.85, '#BE1818');
    g.addColorStop(1, '#A31212');
  } else if (palette === 'amber') {
    g.addColorStop(0, '#F7DBA0');
    g.addColorStop(0.45, '#E9B95B');
    g.addColorStop(0.88, '#CE8E29');
    g.addColorStop(1, '#B8791B');
  } else if (palette === 'alabaster') {
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.65, '#F0ECE4');
    g.addColorStop(1, '#DDD6CA');
  } else {
    // Warm editorial slate-stone duotone (default)
    g.addColorStop(0, '#8A857C');
    g.addColorStop(0.42, '#625E57');
    g.addColorStop(0.82, '#35322E');
    g.addColorStop(1, '#262420');
  }

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();

  // Soft bottom radial concentration pool (signature depth cue in Screenshot 3!)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  const pool = ctx.createRadialGradient(x + w * 0.5, y + h * 0.92, w * 0.06, x + w * 0.5, y + h * 0.92, w * 0.62);
  if (palette === 'crimson') {
    pool.addColorStop(0, 'rgba(130, 8, 8, 0.52)');
  } else if (palette === 'amber') {
    pool.addColorStop(0, 'rgba(160, 92, 10, 0.42)');
  } else if (palette === 'alabaster') {
    pool.addColorStop(0, 'rgba(140, 132, 118, 0.22)');
  } else {
    pool.addColorStop(0, 'rgba(14, 12, 10, 0.48)');
  }
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(x, y, w, h);

  // Upper frosted sheen
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.45);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h * 0.45);
  ctx.restore();

  // Crisp 1.8px bright inner glass bevel rim
  ctx.save();
  ctx.strokeStyle = palette === 'alabaster' ? 'rgba(255,255,255,0.9)' : 'rgba(255, 253, 249, 0.45)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, Math.max(2, r - 1));
  ctx.stroke();
  ctx.restore();
}

// Detached solid-deeper rounded pill base directly under sculpted icon (Screenshot 3 exact motif!)
function drawIconBasePill(ctx, cx, y, w, h, palette = 'slate') {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 18, 15, 0.22)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle =
    palette === 'crimson'
      ? '#9A1111'
      : palette === 'amber'
        ? '#A86E16'
        : '#1E1C19';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, h, h * 0.5);
  ctx.fill();
  ctx.restore();
}

// 1. Sculpted Frosted Camera Icon (Direct homage to user's Screenshot 3 in our editorial palette!)
function drawSculptedCameraIcon(ctx, cx, cy, scale = 1, dim = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Detached rounded dark-slate base pill underneath
  drawIconBasePill(ctx, 0, 128, 252, 74, 'slate');

  // Plump top viewfinder hump fused seamlessly into squircle body
  ctx.save();
  const topG = ctx.createLinearGradient(0, -210, 0, -135);
  topG.addColorStop(0, '#969188');
  topG.addColorStop(1, '#7D7870');
  ctx.fillStyle = topG;
  ctx.beginPath();
  ctx.roundRect(-84, -206, 168, 92, [44, 44, 10, 10]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,253,249,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Main plump rounded squircle body
  drawFrostedSquircleBody(ctx, -182, -148, 364, 304, 88, 'slate', 1.15);

  // Thick frosted alabaster ring lens (exact bold donut cutout from Screenshot 3!)
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 245, 240, 0.92)';
  ctx.lineWidth = 38;
  ctx.shadowColor = 'rgba(0,0,0,0.16)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(0, 6, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner soft sheen dot inside lens aperture
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(-18, -12, 24, 0, Math.PI * 2);
  ctx.fill();

  // Crisp frosted white circular flash dot (upper right)
  ctx.fillStyle = 'rgba(248, 245, 240, 0.95)';
  ctx.beginPath();
  ctx.arc(108, -72, 20, 0, Math.PI * 2);
  ctx.fill();

  if (dim > 0) {
    ctx.fillStyle = `rgba(235, 231, 223, ${dim * 0.34})`;
    ctx.beginPath();
    ctx.roundRect(-195, -215, 390, 425, 92);
    ctx.fill();
  }
  ctx.restore();
}

// 2. Sculpted Smooth User Bust / Presence Avatar Icon (ZERO stick limbs! Exact LottieFiles frosted style)
function drawSculptedAvatar(ctx, cx, cy, scale = 1, palette = 'crimson', breathe = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * (1 + breathe * 0.025), scale * (1 + breathe * 0.02));

  // Smooth glossy sphere head
  const hg = ctx.createRadialGradient(-10, -48, 4, 0, -38, 34);
  if (palette === 'frost') {
    hg.addColorStop(0, '#FFFFFF');
    hg.addColorStop(1, '#E6E1D7');
  } else if (palette === 'crimson') {
    hg.addColorStop(0, '#F47676');
    hg.addColorStop(0.55, '#D12626');
    hg.addColorStop(1, '#921010');
  } else {
    hg.addColorStop(0, '#969188');
    hg.addColorStop(0.55, '#54504A');
    hg.addColorStop(1, '#262420');
  }
  ctx.fillStyle = hg;
  ctx.shadowColor = 'rgba(20,16,12,0.20)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.arc(0, -38, 30, 0, Math.PI * 2);
  ctx.fill();

  // Plump rounded dome shoulders (pillow squircle arch — zero stick arms/legs!)
  const sg = ctx.createLinearGradient(0, -4, 0, 56);
  if (palette === 'frost') {
    sg.addColorStop(0, 'rgba(255,255,255,0.96)');
    sg.addColorStop(1, 'rgba(232,226,216,0.92)');
  } else if (palette === 'crimson') {
    sg.addColorStop(0, '#EA5D5D');
    sg.addColorStop(0.6, '#C81E1E');
    sg.addColorStop(1, '#8A0F0F');
  } else {
    sg.addColorStop(0, '#858077');
    sg.addColorStop(0.6, '#48453F');
    sg.addColorStop(1, '#22201D');
  }
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.roundRect(-50, 0, 100, 56, [48, 48, 22, 22]);
  ctx.fill();

  ctx.restore();
}

// 3. Sculpted Frosted Wi-Fi Router Icon (Screenshot 3 style)
function drawSculptedRouterIcon(ctx, cx, cy, scale = 1, pulse = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawIconBasePill(ctx, 0, 44, 72, 22, 'slate');
  drawFrostedSquircleBody(ctx, -46, -54, 92, 104, 28, 'slate', 0.55);

  // Thick frosted signal arcs inside router badge
  ctx.strokeStyle = 'rgba(248, 245, 240, 0.92)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(0, 14, 28, -Math.PI * 0.78, -Math.PI * 0.22);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 14, 15, -Math.PI * 0.78, -Math.PI * 0.22);
  ctx.stroke();

  // Crimson center pulse dot
  ctx.fillStyle = '#F04444';
  ctx.beginPath();
  ctx.arc(0, 18, 6.5 + Math.sin(pulse) * 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 4. Sculpted Frosted Smart Home Tile (Plump rounded house squircle + blooming warm amber light!)
function drawSculptedSmartHomeIcon(ctx, cx, cy, scale, lampOn, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Detached base pill
  drawIconBasePill(ctx, 0, 166, 260, 72, lampOn > 0.35 ? 'amber' : 'slate');

  // Plump rounded roof gable
  ctx.save();
  ctx.shadowColor = 'rgba(24,20,16,0.22)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 14;
  ctx.shadowOffsetY = 26;
  const rg = ctx.createLinearGradient(0, -230, 0, 180);
  if (lampOn > 0.01) {
    // Smooth warm editorial transition as light blooms inside the home
    rg.addColorStop(0, lerpHex('#8A857C', '#E6B966', lampOn * 0.85));
    rg.addColorStop(0.55, lerpHex('#56524B', '#C98F2E', lampOn * 0.82));
    rg.addColorStop(1, lerpHex('#292723', '#8E5B14', lampOn * 0.75));
  } else {
    rg.addColorStop(0, '#8A857C');
    rg.addColorStop(0.55, '#56524B');
    rg.addColorStop(1, '#292723');
  }
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(0, -222);
  ctx.quadraticCurveTo(22, -222, 42, -206);
  ctx.lineTo(186, -84);
  ctx.quadraticCurveTo(208, -64, 208, -34);
  ctx.lineTo(208, 108);
  ctx.quadraticCurveTo(208, 188, 128, 188);
  ctx.lineTo(-128, 188);
  ctx.quadraticCurveTo(-208, 188, -208, 108);
  ctx.lineTo(-208, -34);
  ctx.quadraticCurveTo(-208, -64, -186, -84);
  ctx.lineTo(-42, -206);
  ctx.quadraticCurveTo(-22, -222, 0, -222);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.50)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // Warm ambient light rings blooming behind the frosted interior cutout
  if (lampOn > 0.02) {
    const glow = ctx.createRadialGradient(0, 8, 18, 0, 8, 180);
    glow.addColorStop(0, `rgba(255, 246, 214, ${0.65 * lampOn})`);
    glow.addColorStop(0.55, `rgba(255, 224, 148, ${0.26 * lampOn})`);
    glow.addColorStop(1, 'rgba(255, 224, 148, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 8, 180, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thick frosted alabaster pendant lamp ring / warm sun-bulb inside home (exact Screenshot 3 donut feel!)
  ctx.save();
  ctx.strokeStyle = 'rgba(252, 249, 242, 0.94)';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(0, 6, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Soft glowing inner bulb core
  ctx.fillStyle = `rgba(255, 244, 204, ${0.25 + 0.72 * lampOn})`;
  ctx.beginPath();
  ctx.arc(0, 6, 28 + lampOn * 6, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top-right frosted rounded rays when illuminated
  if (lampOn > 0.1) {
    ctx.strokeStyle = `rgba(255, 250, 236, ${0.85 * lampOn})`;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (t - 20.2) * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 92, 6 + Math.sin(a) * 92);
      ctx.lineTo(Math.cos(a) * (104 + lampOn * 14), 6 + Math.sin(a) * (104 + lampOn * 14));
      ctx.stroke();
    }
  }
  ctx.restore();

  // Floating subtle crimson wireless wave badge sweeping toward the house from the left
  for (let k = 0; k < 3; k++) {
    const u = ((((t - 20.0) * 0.78 + k * 0.33) % 1) + 1) % 1;
    const rad = 230 + u * 115;
    ctx.strokeStyle = `rgba(200, 30, 30, ${(1 - u) * 0.45})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 8, rad, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
  }

  ctx.restore();
}

// 5. Sculpted Frosted Assisted Living Care Icon (Warm Crimson Duotone Squircle + Frosted Heart-Wave)
function drawSculptedAssistedLivingIcon(ctx, cx, cy, scale, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Detached deep crimson base pill
  drawIconBasePill(ctx, 0, 154, 256, 72, 'crimson');

  // Plump rounded crimson-duotone squircle body (exact Screenshot 3 lighting!)
  drawFrostedSquircleBody(ctx, -192, -168, 384, 346, 98, 'crimson', 1.15);

  // Protective subtle breathing pulse rings outside squircle
  const beat = Math.pow(Math.max(0, Math.sin((t - 22.0) * 3.8)), 4);
  for (let k = 0; k < 2; k++) {
    const rOff = 24 + k * 28 + beat * 12;
    ctx.strokeStyle = `rgba(200, 30, 30, ${(0.34 - k * 0.14) * (0.7 + beat * 0.4)})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(-192 - rOff, -168 - rOff, 384 + rOff * 2, 346 + rOff * 2, 98 + rOff * 0.7);
    ctx.stroke();
  }

  // Sculpted smooth frosted alabaster Heart inside (expressing human care & dignity)
  ctx.save();
  ctx.scale(1 + beat * 0.055, 1 + beat * 0.055);
  ctx.fillStyle = 'rgba(252, 248, 244, 0.94)';
  ctx.shadowColor = 'rgba(110, 10, 10, 0.22)';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, 76);
  ctx.bezierCurveTo(-18, 60, -104, 12, -104, -44);
  ctx.bezierCurveTo(-104, -92, -62, -112, -30, -96);
  ctx.bezierCurveTo(-14, -88, -4, -74, 0, -64);
  ctx.bezierCurveTo(4, -74, 14, -88, 30, -96);
  ctx.bezierCurveTo(62, -112, 104, -92, 104, -44);
  ctx.bezierCurveTo(104, 12, 18, 60, 0, 76);
  ctx.closePath();
  ctx.fill();

  // Delicate smooth crimson wireless-signal wave nested inside the frosted heart
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#C81E1E';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 12, 42, -Math.PI * 0.76, -Math.PI * 0.24);
  ctx.stroke();
  ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.arc(0, 12, 21, -Math.PI * 0.76, -Math.PI * 0.24);
  ctx.stroke();
  ctx.fillStyle = '#C81E1E';
  ctx.beginPath();
  ctx.arc(0, 16, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function lerpHex(hexA, hexB, t) {
  const c = clamp(t);
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, c));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, c));
  const b = Math.round(lerp(pa & 255, pb & 255, c));
  return `rgb(${r},${g},${b})`;
}

// Helper: Draw Presenter A-Roll with subtle zoom & measured dark gradient scrim over cream hoodie
function drawPresenter(ctx, srcCanvas, zoom = 1.0, scrimStrength = 0.86) {
  ctx.save();
  const sw = W * zoom;
  const sh = H * zoom;
  ctx.drawImage(srcCanvas, (W - sw) * 0.5, (H - sh) * 0.42, sw, sh);

  const topV = ctx.createLinearGradient(0, 0, 0, 260);
  topV.addColorStop(0, 'rgba(10, 9, 8, 0.34)');
  topV.addColorStop(1, 'rgba(10, 9, 8, 0)');
  ctx.fillStyle = topV;
  ctx.fillRect(0, 0, W, 260);

  if (scrimStrength > 0) {
    const bot = ctx.createLinearGradient(0, H * 0.50, 0, H);
    bot.addColorStop(0, 'rgba(12, 11, 10, 0)');
    bot.addColorStop(0.32, `rgba(12, 11, 10, ${0.46 * scrimStrength})`);
    bot.addColorStop(0.68, `rgba(10, 9, 8, ${0.84 * scrimStrength})`);
    bot.addColorStop(1, `rgba(8, 7, 6, ${0.95 * scrimStrength})`);
    ctx.fillStyle = bot;
    ctx.fillRect(0, H * 0.50, W, H * 0.50);
  }
  ctx.restore();
}

// ============================================================================
// SCENE 1 (0.00 - 3.25s): HOOK — Presenter + Screenshot 1 & 2 Kinetic Type
// "Your Wi-Fi does more than connect your phone."
// ============================================================================
function renderScene1(ctx, t, presenterCanvas) {
  const zoom = lerp(1.0, 1.05, easeInOutQuart(norm(t, 0, 3.3)));
  drawPresenter(ctx, presenterCanvas, zoom, 0.88);

  // Subtle expanding outer warm hairline arcs (never crossing face)
  if (t > 0.55 && t < 3.3) {
    const env = Math.sin(norm(t, 0.55, 3.25) * Math.PI);
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const u = ((t - 0.55) * 0.55 + k * 0.33) % 1;
      const rad = 420 + u * 520;
      const a = (1 - u) * 0.16 * env;
      ctx.strokeStyle = k === 0 ? `rgba(220, 38, 38, ${a * 1.35})` : `rgba(245, 241, 233, ${a})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(W * 0.5, 690, rad, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Beat A (0.38 - 1.72s): Screenshot 2 "$30,000 / Business" overlapping hero lockup!
  //   "Your" (tucked flush top-left) / giant glossy crimson "Wi-Fi" / overlapping italic serif "does more"
  if (t < 1.76) {
    const out = 1 - easeOutCubic(norm(t, 1.54, 1.76));
    const pYour = easeOutCubic(norm(t, 0.36, 0.62));
    const pWifi = easeOutBack(norm(t, 0.58, 0.96));
    const pMore = easeOutCubic(norm(t, 1.05, 1.38));

    const cy = 1485;
    drawTightText(ctx, 'Your', W * 0.5 - 205, cy - 82, {
      font: '700 62px EditorialSansBold',
      tracking: -1.8,
      align: 'left',
      style: 'glossyWhite',
      alpha: pYour * out,
      yOffset: (1 - pYour) * 18,
    });
    drawTightText(ctx, 'Wi-Fi', W * 0.5, cy, {
      font: '700 176px EditorialSansBold',
      tracking: -7.5,
      style: 'glossyCrimson',
      alpha: clamp(norm(t, 0.58, 0.76)) * out,
      scale: lerp(0.84, 1.0, pWifi),
      glow: true,
    });
    // Overlapping expressive italic serif cutting across lower edge of "Wi-Fi" (exact "Business" motif!)
    drawTightText(ctx, 'does more', W * 0.5 + 24, cy + 88, {
      font: 'italic 700 96px EditorialSerifBoldItalic',
      tracking: -2.0,
      style: 'glossyWhite',
      alpha: pMore * out,
      yOffset: (1 - pMore) * 24,
    });
  } else {
    // Beat B (1.72 - 3.25s): Screenshot 1 "to / Understand / [arrow] your value" asymmetric tight stack!
    const pThan = easeOutCubic(norm(t, 1.72, 1.96));
    const pConn = easeOutBack(norm(t, 1.82, 2.18));
    const pArrow = norm(t, 2.02, 2.34);
    const pYour = easeOutCubic(norm(t, 2.12, 2.40));
    const pPhone = easeOutCubic(norm(t, 2.24, 2.58));

    const cy = 1495;
    // "than" tucked flush above the "on" of "Connect"
    drawTightText(ctx, 'than', W * 0.5 - 265, cy - 86, {
      font: '700 66px EditorialSansBold',
      tracking: -2.0,
      align: 'left',
      style: 'glossyWhite',
      alpha: pThan,
      yOffset: (1 - pThan) * 18,
    });
    // Giant tight-tracked "Connect"
    drawTightText(ctx, 'Connect', W * 0.5, cy, {
      font: '700 152px EditorialSansBold',
      tracking: -6.5,
      style: 'glossyWhite',
      alpha: clamp(norm(t, 1.82, 2.02)),
      scale: lerp(0.88, 1.0, pConn),
    });
    // Bottom-right nested row: [outlined pointer arrow] + "your" + "phone." (crimson!)
    drawOutlinedPointer(ctx, W * 0.5 - 208, cy + 102, 62, -0.52, pArrow, C.redBright);
    drawTightText(ctx, 'your', W * 0.5 - 128, cy + 98, {
      font: '700 76px EditorialSansBold',
      tracking: -2.5,
      align: 'left',
      style: 'glossyWhite',
      alpha: pYour,
      yOffset: (1 - pYour) * 18,
    });
    drawTightText(ctx, 'phone', W * 0.5 + 48, cy + 98, {
      font: '700 84px EditorialSansBold',
      tracking: -2.8,
      align: 'left',
      style: 'glossyCrimson',
      alpha: pPhone,
      yOffset: (1 - pPhone) * 18,
      glow: true,
    });
    drawHandUnderline(ctx, W * 0.5 + 46, W * 0.5 + 292, cy + 146, norm(t, 2.42, 2.86), C.redBright, 6);
  }
}

// ============================================================================
// SCENE 2 (3.25 - 9.85s): FROSTED SCULPTED ROOM TILE & WAVE SCATTERING
// Zero stick-men! Smooth sculpted avatar orb gliding through frosted concentric waves.
// ============================================================================
function renderScene2(ctx, t) {
  ctx.drawImage(paperBackdrop, 0, 0);

  const enter = easeOutCubic(norm(t, 3.20, 3.62));
  const gx = 96;
  const gy = 540;
  const gw = 888;
  const gh = 760;
  drawDraftingGrid(ctx, gx, gy, gw, gh, enter, true, (t - 3.2) * 0.35);

  // Sculpted frosted-alabaster rounded room tile (Screenshot 3 surface philosophy!)
  const tileIn = easeOutBack(norm(t, 3.30, 3.82));
  const tx = gx + 36;
  const ty = gy + 48;
  const tw = gw - 72;
  const th = gh - 96;

  ctx.save();
  ctx.translate(W * 0.5, ty + th * 0.5);
  const sc = lerp(0.92, 1.0, clamp(tileIn, 0, 1.03));
  ctx.scale(sc, sc);
  ctx.translate(-W * 0.5, -(ty + th * 0.5));
  ctx.globalAlpha = enter;

  // Detached warm stone shadow-pill base
  drawIconBasePill(ctx, W * 0.5, ty + th - 26, tw * 0.78, 56, 'slate');
  drawFrostedSquircleBody(ctx, tx, ty, tw, th, 68, 'alabaster', 1.1);

  // Clipped interior wave stage
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(tx + 14, ty + 14, tw - 28, th - 28, 56);
  ctx.clip();

  // Subtle architectural zone rug (soft warm stone squircle, zero harsh strokes)
  ctx.fillStyle = 'rgba(204, 197, 184, 0.34)';
  ctx.beginPath();
  ctx.roundRect(tx + 215, ty + 108, 415, 448, 44);
  ctx.fill();

  const srcX = tx + 108;
  const srcY = ty + th * 0.5;

  // Gliding sculpted avatar position (zero stick limbs!)
  const walkT = norm(t, 3.80, 9.45);
  const walkEase = lerp(walkT, easeInOutQuart(walkT), 0.35);
  const px = lerp(tx + 295, tx + 645, walkEase);
  const py = lerp(ty + th - 115, ty + 185, walkEase) + Math.sin(walkEase * Math.PI * 2.5) * 18;
  const distToPerson = Math.hypot(px - srcX, py - srcY);
  const angleToPerson = Math.atan2(py - srcY, px - srcX);
  const perturbStrength = clamp((t - 4.35) / 1.1);

  // Soft translucent motion-trail shadow orbs behind gliding avatar
  for (let e = 3; e >= 1; e--) {
    const eu = Math.max(0, walkEase - e * 0.048);
    if (eu <= 0.01) continue;
    const ex = lerp(tx + 295, tx + 645, eu);
    const ey = lerp(ty + th - 115, ty + 185, eu) + Math.sin(eu * Math.PI * 2.5) * 18;
    ctx.fillStyle = `rgba(200, 30, 30, ${0.06 + (3 - e) * 0.04})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 38 - e * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Propagating concentric waves that visibly BEND & SCATTER in crimson behind the sculpted avatar!
  const speed = 158;
  const spacing = 74;
  const numWaves = 12;
  let disturbance = 0;

  for (let w = 0; w < numWaves; w++) {
    const baseR = ((((t - 3.0) * speed + w * spacing) % (numWaves * spacing)) + numWaves * spacing) % (numWaves * spacing);
    if (baseR < 42 || baseR > tw * 1.08) continue;
    const baseAlpha = clamp(1 - baseR / (tw * 1.04)) * 0.42;
    const deltaR = baseR - distToPerson;
    const isBehind = deltaR > -28 && deltaR < 260;
    disturbance += Math.exp(-Math.pow(deltaR / 42, 2));

    const segs = 80;
    const a0 = -Math.PI * 0.46;
    const a1 = Math.PI * 0.46;

    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const ang = lerp(a0, a1, i / segs);
      let r = baseR;
      if (isBehind) {
        const dAng = ang - angleToPerson;
        const cone = 0.22 + Math.max(0, deltaR) * 0.0008;
        const mask = Math.exp(-Math.pow(dAng / cone, 2));
        const decay = Math.exp(-Math.max(0, deltaR) / 165) * clamp((deltaR + 30) / 42);
        r += (-30 * mask + 13 * Math.sin(dAng * 16 - deltaR * 0.065) * mask * perturbStrength) * decay;
      }
      const vx = srcX + Math.cos(ang) * r;
      const vy = srcY + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.strokeStyle = `rgba(66, 62, 56, ${baseAlpha})`;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Thick smooth crimson scattered arc segment when narration reaches "changes the wireless signals"
    if (isBehind && t > 5.05) {
      const rf = easeOutCubic(norm(t, 5.05, 5.75));
      const decay = Math.exp(-Math.max(0, deltaR) / 150) * clamp((deltaR + 30) / 38);
      const cone = 0.24 + Math.max(0, deltaR) * 0.00085;
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const ang = lerp(angleToPerson - cone * 1.45, angleToPerson + cone * 1.45, i / 36);
        const dAng = ang - angleToPerson;
        const mask = Math.exp(-Math.pow(dAng / cone, 2));
        const r =
          baseR +
          (-30 * mask + 13 * Math.sin(dAng * 16 - deltaR * 0.065) * mask * perturbStrength) * decay;
        const vx = srcX + Math.cos(ang) * r;
        const vy = srcY + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.strokeStyle = `rgba(208, 30, 30, ${decay * rf * 0.88})`;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // Sculpted Frosted Wi-Fi Router Icon on left edge
  drawSculptedRouterIcon(ctx, srcX, srcY, 1.05, t * 5.0);

  // Sculpted Smooth Frosted Presence Avatar gliding across room (ZERO stick man!)
  const bob = Math.sin(t * 5.2) * 3.5;
  drawSculptedAvatar(ctx, px, py + bob, 0.92, t > 5.3 ? 'crimson' : 'slate', Math.sin(t * 4.0) * 0.4);

  ctx.restore(); // end tile clip
  ctx.restore(); // end scale

  // Thick, smooth rounded-cap layered wave ribbon right below the tile (NO dashboard!)
  const oscY = gy + gh + 108;
  const oscX0 = gx + 54;
  const oscW = gw - 108;
  const oscIn = easeOutCubic(norm(t, 5.20, 5.90));
  if (oscIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = oscIn;
    ctx.lineCap = 'round';
    // Soft shadow-ribbon behind
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      const pts = 140;
      const act = clamp(disturbance * 0.8, 0, 1.2);
      for (let i = 0; i <= pts; i++) {
        const u = i / pts;
        const x = oscX0 + u * oscW * oscIn;
        const env = Math.sin(u * Math.PI);
        const burst = Math.exp(-Math.pow((u - (0.25 + walkEase * 0.5)) / 0.16, 2));
        const base = Math.sin(u * 22 - t * 4.8 + layer * 0.7) * 9;
        const shift = Math.sin(u * 44 - t * 8.6 + layer * 0.9) * 28 * burst * (0.55 + act * 0.45);
        const y = oscY + (base + shift) * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = layer === 0 ? 'rgba(200, 30, 30, 0.24)' : t > 6.4 ? C.red : C.ink;
      ctx.lineWidth = layer === 0 ? 11 : 5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // TOP & BOTTOM PINTEREST-STYLE STACKED TYPOGRAPHY
  if (t < 5.32) {
    const out = 1 - easeOutCubic(norm(t, 5.02, 5.32));
    const p1 = easeOutCubic(norm(t, 3.32, 3.68));
    const p2 = easeOutBack(norm(t, 3.72, 4.18));
    drawTightText(ctx, 'When someone', W * 0.5 - 295, 294, {
      font: '700 46px EditorialSansBold',
      tracking: -1.4,
      align: 'left',
      style: 'ink',
      alpha: p1 * 0.75 * out,
      yOffset: (1 - p1) * 14,
      darkBg: false,
    });
    drawTightText(ctx, 'Moves', W * 0.5 - 110, 378, {
      font: '700 134px EditorialSansBold',
      tracking: -5.5,
      style: 'glossyInk',
      alpha: clamp(norm(t, 3.72, 3.96)) * out,
      scale: lerp(0.88, 1.0, p2),
      darkBg: false,
    });
    drawTightText(ctx, 'through a room,', W * 0.5 + 108, 446, {
      font: 'italic 700 58px EditorialSerifBoldItalic',
      tracking: -1.2,
      style: 'crimson',
      alpha: easeOutCubic(norm(t, 4.12, 4.52)) * out,
      darkBg: false,
    });
  } else {
    const p1 = easeOutCubic(norm(t, 5.34, 5.72));
    const p2 = easeOutBack(norm(t, 6.25, 6.72));
    drawTightText(ctx, 'their body changes the', W * 0.5, 290, {
      font: '700 44px EditorialSansBold',
      tracking: -1.2,
      style: 'ink',
      alpha: p1 * 0.72,
      yOffset: (1 - p1) * 14,
      darkBg: false,
    });
    drawTightText(ctx, 'Signals', W * 0.5, 386, {
      font: '700 144px EditorialSansBold',
      tracking: -6.0,
      style: 'glossyCrimson',
      alpha: clamp(norm(t, 6.25, 6.52)),
      scale: lerp(0.86, 1.0, p2),
      darkBg: false,
      glow: true,
    });
    drawTightText(ctx, 'wireless', W * 0.5 + 88, 464, {
      font: 'italic 700 66px EditorialSerifBoldItalic',
      tracking: -1.5,
      style: 'glossyInk',
      alpha: easeOutCubic(norm(t, 6.55, 6.95)),
      darkBg: false,
    });
  }

  // Bottom punchline: "around them" / giant "real time."
  const pAround = easeOutCubic(norm(t, 7.62, 8.02));
  const pReal = easeOutBack(norm(t, 8.20, 8.68));
  drawTightText(ctx, 'around them in', W * 0.5, 1492, {
    font: '700 44px EditorialSansBold',
    tracking: -1.0,
    style: 'ink',
    alpha: pAround * 0.72,
    yOffset: (1 - pAround) * 14,
    darkBg: false,
  });
  drawTightText(ctx, 'real time.', W * 0.5, 1584, {
    font: 'italic 700 112px EditorialSerifBoldItalic',
    tracking: -2.8,
    style: 'glossyInk',
    alpha: clamp(norm(t, 8.20, 8.48)),
    scale: lerp(0.9, 1.0, pReal),
    darkBg: false,
  });
  drawHandUnderline(ctx, W * 0.5 - 230, W * 0.5 + 230, 1644, norm(t, 8.62, 9.12), C.red, 6.5);
}

// ============================================================================
// SCENE 3 (9.85 - 14.40s): PRESENTER A-ROLL — Screenshot 1 & 2 Tight Kinetic Type
// "Special Wi-Fi sensing equipment analyzes those tiny signal changes"
// ============================================================================
function renderScene3(ctx, t, presenterCanvas) {
  const zoom = lerp(1.065, 1.015, easeOutCubic(norm(t, 9.85, 14.4)));
  drawPresenter(ctx, presenterCanvas, zoom, 0.88);

  const cy = 1485;

  if (t < 12.18) {
    // Beat A: Screenshot 1 asymmetric tight stack
    const out = 1 - easeOutCubic(norm(t, 11.92, 12.18));
    const pSpec = easeOutCubic(norm(t, 10.02, 10.36));
    const pSens = easeOutBack(norm(t, 10.55, 11.02));
    const pEq = easeOutCubic(norm(t, 11.24, 11.62));

    drawTightText(ctx, 'Special Wi-Fi', W * 0.5 - 295, cy - 88, {
      font: '700 58px EditorialSansBold',
      tracking: -1.8,
      align: 'left',
      style: 'glossyWhite',
      alpha: pSpec * out,
      yOffset: (1 - pSpec) * 16,
    });
    drawTightText(ctx, 'Sensing', W * 0.5, cy, {
      font: '700 156px EditorialSansBold',
      tracking: -6.5,
      style: 'glossyCrimson',
      alpha: clamp(norm(t, 10.55, 10.78)) * out,
      scale: lerp(0.86, 1.0, pSens),
      glow: true,
    });
    drawOutlinedPointer(ctx, W * 0.5 - 235, cy + 98, 56, -0.35, norm(t, 11.12, 11.45) * out, '#F5F1E9');
    drawTightText(ctx, 'equipment', W * 0.5 - 160, cy + 96, {
      font: '700 76px EditorialSansBold',
      tracking: -2.4,
      align: 'left',
      style: 'glossyWhite',
      alpha: pEq * out,
      yOffset: (1 - pEq) * 16,
    });
  } else {
    // Beat B: Screenshot 2 overlapping glossy lockup + inline smooth dual wave
    const pAn = easeOutCubic(norm(t, 12.14, 12.48));
    const pSig = easeOutBack(norm(t, 12.82, 13.26));
    const pTiny = easeOutCubic(norm(t, 13.06, 13.48));

    drawTightText(ctx, 'analyzes those', W * 0.5 - 260, cy - 92, {
      font: '700 52px EditorialSansBold',
      tracking: -1.4,
      align: 'left',
      style: 'glossyWhite',
      alpha: pAn,
      yOffset: (1 - pAn) * 14,
    });
    drawTightText(ctx, 'Signal', W * 0.5, cy - 8, {
      font: '700 162px EditorialSansBold',
      tracking: -6.8,
      style: 'glossyWhite',
      alpha: clamp(norm(t, 12.82, 13.04)),
      scale: lerp(0.88, 1.0, pSig),
    });
    // Overlapping crimson italic serif cutting over bottom of "Signal"
    drawTightText(ctx, 'tiny changes', W * 0.5 + 18, cy + 78, {
      font: 'italic 700 88px EditorialSerifBoldItalic',
      tracking: -2.0,
      style: 'glossyCrimson',
      alpha: pTiny,
      yOffset: (1 - pTiny) * 20,
      glow: true,
    });

    // Clean inline smooth baseline vs. shifted wave ribbon below
    const wp = easeOutCubic(norm(t, 13.15, 13.75));
    const wy = cy + 168;
    const wx0 = W * 0.5 - 250;
    const ww = 500;
    ctx.save();
    ctx.globalAlpha = wp;
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(245, 241, 233, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const u = i / 72;
      const x = wx0 + u * ww * wp;
      const y = wy + Math.sin(u * Math.PI * 4 - t * 3.8) * 15 * Math.sin(u * Math.PI);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = C.redBright;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const u = i / 72;
      const x = wx0 + u * ww * wp;
      const y = wy + Math.sin(u * Math.PI * 4 - t * 3.8 + 0.72) * 19 * Math.sin(u * Math.PI);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

// ============================================================================
// SCENE 4 (14.40 - 18.10s): SCULPTED FROSTED PRESENCE VS. MOTION ICONS
// ZERO stick men! Two plump frosted-duotone 3D icon tiles over the sunlit grid.
// ============================================================================
function renderScene4(ctx, t) {
  ctx.drawImage(paperBackdrop, 0, 0);

  const gx = 96;
  const gy = 460;
  const gw = 888;
  const gh = 960;
  drawDraftingGrid(ctx, gx, gy, gw, gh, 1, true, (t - 14.4) * 0.4);

  // Header
  drawTightText(ctx, 'to detect when someone is', W * 0.5, 315, {
    font: '700 48px EditorialSansBold',
    tracking: -1.4,
    style: 'ink',
    alpha: easeOutCubic(norm(t, 14.44, 14.84)) * 0.76,
    darkBg: false,
  });

  // ---- TOP HERO TILE: STILL PRESENCE (14.48s+) ----
  const p1 = easeOutBack(norm(t, 14.50, 15.05));
  const c1x = W * 0.5;
  const c1y = 700;
  const breathe = Math.sin((t - 14.5) * 2.8);

  ctx.save();
  ctx.translate(c1x, c1y);
  ctx.scale(lerp(0.84, 1.0, p1), lerp(0.84, 1.0, p1));
  ctx.globalAlpha = clamp(norm(t, 14.50, 14.82));

  // Soft concentric breathing rings emanating from the presence tile
  for (let k = 0; k < 3; k++) {
    const pad = 28 + k * 34 + breathe * (4 + k * 2);
    ctx.strokeStyle = k === 0 ? 'rgba(200, 30, 30, 0.36)' : `rgba(50, 46, 42, ${0.18 - k * 0.04})`;
    ctx.lineWidth = k === 0 ? 4.5 : 2.6;
    ctx.beginPath();
    ctx.roundRect(-145 - pad, -135 - pad, 290 + pad * 2, 270 + pad * 2, 76 + pad * 0.5);
    ctx.stroke();
  }

  // Detached base pill + frosted warm slate squircle (Screenshot 3 style!)
  drawIconBasePill(ctx, 0, 118, 198, 54, 'slate');
  drawFrostedSquircleBody(ctx, -145, -135, 290, 268, 76, 'slate', 1.0);

  // Sculpted smooth frosted alabaster avatar bust inside (ZERO stick arms/legs!)
  drawSculptedAvatar(ctx, 0, 14, 1.28, 'frost', breathe);
  ctx.restore();

  // Overlapping editorial label: "[present] in a room"
  drawRedBarText(ctx, 'present', W * 0.5 - 142, 922, 54, norm(t, 15.18, 15.66), {
    padX: 26,
    padY: 10,
  });
  drawTightText(ctx, 'in a room', W * 0.5 + 14, 924, {
    font: '700 54px EditorialSansBold',
    tracking: -1.8,
    align: 'left',
    style: 'ink',
    alpha: easeOutCubic(norm(t, 15.56, 15.96)),
    darkBg: false,
  });

  // ---- BOTTOM HERO COMPOSITION: ACTIVE MOTION (16.52s+) ----
  const p2 = easeOutBack(norm(t, 16.54, 17.08));
  if (p2 > 0.01) {
    const c2y = 1220;
    const glide = easeInOutQuart(norm(t, 16.58, 18.12));
    const leadX = lerp(W * 0.5 - 65, W * 0.5 + 150, glide);

    ctx.save();
    ctx.globalAlpha = clamp(norm(t, 16.54, 16.86));

    // Three cascading translucent frosted echo tiles (lush duotone motion trail — ZERO stick man!)
    for (let e = 3; e >= 1; e--) {
      const ex = leadX - e * 82;
      const ea = 0.20 + (3 - e) * 0.16;
      ctx.save();
      ctx.globalAlpha *= ea;
      drawFrostedSquircleBody(ctx, ex - 108, c2y - 106, 216, 212, 62, 'crimson', 0.35);
      ctx.restore();
    }

    // Lead sculpted crimson-duotone motion tile
    ctx.save();
    ctx.translate(leadX, c2y);
    ctx.scale(lerp(0.85, 1.0, p2), lerp(0.85, 1.0, p2));
    drawIconBasePill(ctx, 0, 96, 168, 48, 'crimson');
    drawFrostedSquircleBody(ctx, -122, -118, 244, 228, 68, 'crimson', 1.0);
    // Frosted forward-gliding avatar bust + sleek rounded motion chevrons
    drawSculptedAvatar(ctx, 14, 10, 1.06, 'frost', 0.25);
    ctx.strokeStyle = 'rgba(255, 250, 245, 0.85)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-78, -24);
    ctx.lineTo(-56, 0);
    ctx.lineTo(-78, 24);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Tight stacked Pinterest caption below
    drawTightText(ctx, 'or', W * 0.5 - 248, 1456, {
      font: '700 52px EditorialSansBold',
      tracking: -1.4,
      align: 'right',
      style: 'ink',
      alpha: clamp(norm(t, 16.65, 16.98)) * 0.72,
      darkBg: false,
    });
    drawTightText(ctx, 'moving around,', W * 0.5 - 220, 1456, {
      font: 'italic 700 84px EditorialSerifBoldItalic',
      tracking: -2.2,
      align: 'left',
      style: 'glossyInk',
      alpha: clamp(norm(t, 16.72, 17.12)),
      darkBg: false,
    });
  }
}

// ============================================================================
// SCENE 5 (18.10 - 20.20s): SCULPTED FROSTED CAMERA ICON + CRIMSON SLASH
// Direct match to user's Screenshot 3 camera style in our editorial palette!
// ============================================================================
function renderScene5(ctx, t) {
  ctx.drawImage(paperBackdrop, 0, 0);

  let shakeX = 0;
  let shakeY = 0;
  if (t >= 18.88 && t < 19.22) {
    const dt = t - 18.88;
    const mag = Math.exp(-dt * 14) * 14;
    shakeX = Math.sin(dt * 95) * mag;
    shakeY = Math.cos(dt * 80) * mag * 0.6;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  const gx = 108;
  const gy = 560;
  const gw = 864;
  const gh = 780;
  drawDraftingGrid(ctx, gx, gy, gw, gh, 1, true, 1.4);

  const camIn = easeOutBack(norm(t, 18.10, 18.54));
  const slashP = easeOutExpo(norm(t, 18.86, 19.20));
  const camDim = easeOutCubic(norm(t, 18.92, 19.35));
  drawSculptedCameraIcon(ctx, W * 0.5, gy + gh * 0.5 - 4, lerp(0.80, 1.06, camIn), camDim);

  // Glossy crimson diagonal slash cutting sharply across the sculpted camera
  if (slashP > 0.01) {
    ctx.save();
    const x0 = W * 0.5 - 245;
    const y0 = gy + gh * 0.5 - 235;
    const x1 = lerp(x0, W * 0.5 + 245, slashP);
    const y1 = lerp(y0, gy + gh * 0.5 + 235, slashP);
    ctx.shadowColor = 'rgba(130, 14, 14, 0.36)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 14;
    const sg = ctx.createLinearGradient(x0, y0, x1, y1);
    sg.addColorStop(0, '#F03838');
    sg.addColorStop(1, '#9E1212');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  // Screenshot 2 overlapping giant typography
  drawRedBarText(ctx, 'without ever', W * 0.5, 412, 68, norm(t, 18.20, 18.62), {
    padX: 36,
    padY: 16,
  });

  const pUsing = easeOutCubic(norm(t, 18.74, 19.08));
  drawTightText(ctx, 'using a', W * 0.5 - 190, 1418, {
    font: '700 52px EditorialSansBold',
    tracking: -1.4,
    align: 'left',
    style: 'ink',
    alpha: pUsing * 0.72,
    darkBg: false,
  });
  drawTightText(ctx, 'Camera.', W * 0.5, 1506, {
    font: '700 138px EditorialSansBold',
    tracking: -5.8,
    style: 'glossyInk',
    alpha: pUsing,
    scale: lerp(0.9, 1.0, easeOutBack(norm(t, 18.82, 19.22))),
    darkBg: false,
  });

  ctx.restore();
}

// ============================================================================
// SCENE 6 (20.20 - 24.30s): SCULPTED FROSTED SMART HOMES & ASSISTED LIVING
// ZERO stick men! Plump soft-gradient 3D icons floating over sunlit grid.
// ============================================================================
function renderScene6(ctx, t) {
  ctx.drawImage(paperBackdrop, 0, 0);

  const gx = 96;
  const gy = 510;
  const gw = 888;
  const gh = 820;
  drawDraftingGrid(ctx, gx, gy, gw, gh, 1, true, (t - 20.2) * 0.3);

  // Quiet top lead-in
  drawTightText(ctx, 'Researchers are exploring this for', W * 0.5, 366, {
    font: '700 44px EditorialSansBold',
    tracking: -1.2,
    style: 'ink',
    alpha: easeOutCubic(norm(t, 20.28, 20.68)) * 0.74,
    darkBg: false,
  });

  // Smooth horizontal gallery slide from Smart Homes to Assisted Living
  const slide = easeInOutQuart(norm(t, 22.00, 22.48));
  const cy = gy + gh * 0.5 - 10;
  const gap = 960;

  if (slide < 0.99) {
    const lampOn = easeOutCubic(norm(t, 20.95, 21.68));
    const pop = easeOutBack(norm(t, 20.24, 20.72));
    drawSculptedSmartHomeIcon(ctx, W * 0.5 - slide * gap, cy, lerp(0.86, 1.12, pop), lampOn, t);
  }
  if (slide > 0.01) {
    drawSculptedAssistedLivingIcon(ctx, W * 0.5 + (1 - slide) * gap, cy, 1.12, t);
  }

  // Reference-matched giant typography below
  if (slide < 0.5) {
    const a = easeOutCubic(norm(t, 20.75, 21.18)) * (1 - slide * 2);
    drawTightText(ctx, 'Smart', W * 0.5 - 40, 1468, {
      font: '700 132px EditorialSansBold',
      tracking: -5.5,
      style: 'glossyInk',
      alpha: a,
      yOffset: (1 - a) * 18,
      darkBg: false,
    });
    drawTightText(ctx, 'homes', W * 0.5 + 115, 1546, {
      font: 'italic 700 96px EditorialSerifBoldItalic',
      tracking: -2.2,
      style: 'glossyCrimson',
      alpha: a,
      darkBg: false,
    });
  } else {
    const a = clamp((slide - 0.5) * 2);
    drawTightText(ctx, 'and', W * 0.5 - 245, 1408, {
      font: '700 50px EditorialSansBold',
      tracking: -1.2,
      align: 'left',
      style: 'ink',
      alpha: a * 0.72,
      darkBg: false,
    });
    drawTightText(ctx, 'Assisted', W * 0.5, 1484, {
      font: '700 132px EditorialSansBold',
      tracking: -5.5,
      style: 'glossyCrimson',
      alpha: a,
      darkBg: false,
      glow: true,
    });
    drawTightText(ctx, 'living.', W * 0.5 + 118, 1564, {
      font: 'italic 700 94px EditorialSerifBoldItalic',
      tracking: -2.2,
      style: 'glossyInk',
      alpha: a,
      darkBg: false,
    });
  }
}

// ============================================================================
// SCENE 7 (24.30 - 30.00s): PRESENTER FINALE — Screenshot 1 & 2 Tight Kinetic Type
// "Here's the remarkable part: those invisible signals are already moving all around you."
// ============================================================================
function renderScene7(ctx, t, presenterCanvas) {
  const zoom = lerp(1.005, 1.075, easeInOutQuart(norm(t, 24.30, 30.0)));
  drawPresenter(ctx, presenterCanvas, zoom, 0.88);

  // Subtle large concentric hairline wave rings around outer dark studio edges
  if (t >= 26.42) {
    const env = easeOutCubic(norm(t, 26.42, 27.30));
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const u = ((t - 26.42) * 0.34 + k * 0.2) % 1;
      const rad = 360 + u * 640;
      const a = Math.sin(u * Math.PI) * 0.20 * env;
      ctx.strokeStyle = k === 0 ? `rgba(220, 36, 36, ${a * 1.4})` : `rgba(245, 241, 233, ${a})`;
      ctx.lineWidth = k === 0 ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(W * 0.5, 720, rad, -Math.PI * 0.86, -Math.PI * 0.14);
      ctx.stroke();
    }
    ctx.restore();
  }

  const cy = 1480;

  if (t < 26.35) {
    // Beat A: "Here's the / Remarkable / part:"
    const out = 1 - easeOutCubic(norm(t, 25.95, 26.35));
    const p1 = easeOutCubic(norm(t, 24.44, 24.80));
    const p2 = easeOutBack(norm(t, 24.78, 25.24));
    drawTightText(ctx, "Here's the", W * 0.5 - 355, cy - 82, {
      font: '700 54px EditorialSansBold',
      tracking: -1.6,
      align: 'left',
      style: 'glossyWhite',
      alpha: p1 * out,
      yOffset: (1 - p1) * 16,
    });
    drawTightText(ctx, 'Remarkable', W * 0.5, cy, {
      font: '700 124px EditorialSansBold',
      tracking: -5.2,
      style: 'glossyWhite',
      alpha: clamp(norm(t, 24.78, 25.04)) * out,
      scale: lerp(0.88, 1.0, p2),
    });
    drawTightText(ctx, 'part:', W * 0.5 + 310, cy + 84, {
      font: 'italic 700 78px EditorialSerifBoldItalic',
      tracking: -1.6,
      align: 'right',
      style: 'glossyCrimson',
      alpha: easeOutCubic(norm(t, 25.24, 25.60)) * out,
      glow: true,
    });
  } else if (t < 27.78) {
    // Beat B: "those / Invisible / signals" (Screenshot 2 overlapping glossy lockup!)
    const out = 1 - easeOutCubic(norm(t, 27.54, 27.78));
    const p1 = easeOutCubic(norm(t, 26.46, 26.76));
    const p2 = easeOutBack(norm(t, 26.64, 27.08));
    const p3 = easeOutCubic(norm(t, 27.02, 27.36));
    drawTightText(ctx, 'those', W * 0.5 - 290, cy - 84, {
      font: '700 56px EditorialSansBold',
      tracking: -1.6,
      align: 'left',
      style: 'glossyWhite',
      alpha: p1 * out,
    });
    drawTightText(ctx, 'Invisible', W * 0.5, cy, {
      font: '700 152px EditorialSansBold',
      tracking: -6.2,
      style: 'glossyCrimson',
      alpha: clamp(norm(t, 26.64, 26.86)) * out,
      scale: lerp(0.86, 1.0, p2),
      glow: true,
    });
    drawTightText(ctx, 'signals', W * 0.5 + 65, cy + 86, {
      font: 'italic 700 94px EditorialSerifBoldItalic',
      tracking: -2.0,
      style: 'glossyWhite',
      alpha: p3 * out,
      yOffset: (1 - p3) * 18,
    });
  } else {
    // Beat C: Screenshot 1 asymmetric tight stack: "are already / Moving / [arrow] all around you."
    const p1 = easeOutCubic(norm(t, 27.76, 28.04));
    const p2 = easeOutBack(norm(t, 27.94, 28.34));
    const p3 = easeOutCubic(norm(t, 28.48, 28.86));
    drawTightText(ctx, 'are already', W * 0.5 - 275, cy - 84, {
      font: '700 56px EditorialSansBold',
      tracking: -1.6,
      align: 'left',
      style: 'glossyWhite',
      alpha: p1,
      yOffset: (1 - p1) * 14,
    });
    drawTightText(ctx, 'Moving', W * 0.5, cy, {
      font: '700 154px EditorialSansBold',
      tracking: -6.2,
      style: 'glossyWhite',
      alpha: clamp(norm(t, 27.94, 28.14)),
      scale: lerp(0.88, 1.0, p2),
    });
    drawOutlinedPointer(ctx, W * 0.5 - 280, cy + 96, 54, -0.42, norm(t, 28.32, 28.65), C.redBright);
    drawTightText(ctx, 'all around', W * 0.5 - 216, cy + 94, {
      font: '700 66px EditorialSansBold',
      tracking: -2.0,
      align: 'left',
      style: 'glossyWhite',
      alpha: p3,
      yOffset: (1 - p3) * 14,
    });
    drawTightText(ctx, 'you.', W * 0.5 + 140, cy + 94, {
      font: '700 72px EditorialSansBold',
      tracking: -2.2,
      align: 'left',
      style: 'glossyCrimson',
      alpha: easeOutCubic(norm(t, 28.72, 29.08)),
      glow: true,
    });
  }

  // Quiet brand closing mark
  const pBrand = easeOutCubic(norm(t, 28.60, 29.25));
  if (pBrand > 0.01) {
    ctx.save();
    ctx.globalAlpha = pBrand * 0.85;
    ctx.strokeStyle = 'rgba(245, 241, 233, 0.30)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - 68, 1756);
    ctx.lineTo(W * 0.5 + 68, 1756);
    ctx.stroke();
    ctx.font = '700 24px EditorialSansBold';
    ctx.fillStyle = '#F5F1E9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M A D E   B Y   M I A', W * 0.5, 1796);
    ctx.restore();
  }
}

// ============================================================================
// TRANSITIONS (Ref 2 diagonal sunlit light-wipe & Ref 3 fluted-glass louver slice)
// ============================================================================
function renderDiagonalLightWipe(ctx, fromCanvas, toCanvas, progress) {
  const p = easeInOutQuart(progress);
  ctx.drawImage(fromCanvas, 0, 0);
  ctx.save();
  const edge = lerp(-260, W + H + 260, p);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(edge, 0);
  ctx.lineTo(edge - H * 0.55, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(toCanvas, 0, 0);
  ctx.restore();

  const seamAlpha = Math.sin(p * Math.PI) * 0.85;
  ctx.save();
  ctx.translate(edge - H * 0.275, H * 0.5);
  ctx.rotate(Math.atan2(H, -H * 0.55));
  const g = ctx.createLinearGradient(0, -140, 0, 140);
  g.addColorStop(0, 'rgba(255, 252, 245, 0)');
  g.addColorStop(0.5, `rgba(255, 252, 245, ${seamAlpha})`);
  g.addColorStop(1, 'rgba(255, 252, 245, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1500, -140, 3000, 280);
  ctx.restore();
}

function renderFlutedLouverTransition(ctx, fromCanvas, toCanvas, progress) {
  const slats = 28;
  const sw = W / slats;
  ctx.drawImage(fromCanvas, 0, 0);
  for (let i = 0; i < slats; i++) {
    const delay = (i / slats) * 0.42;
    const local = easeInOutQuart(clamp((progress - delay) / 0.58));
    if (local <= 0.01) continue;
    const sx = i * sw;
    const rw = sw * local;
    ctx.drawImage(toCanvas, sx, 0, rw + 0.6, H, sx, 0, rw + 0.6, H);
    const ribA = Math.sin(local * Math.PI) * 0.34;
    if (ribA > 0.01) {
      ctx.fillStyle = `rgba(255, 255, 255, ${ribA})`;
      ctx.fillRect(sx + rw - 2, 0, 2.5, H);
      ctx.fillStyle = `rgba(15, 14, 12, ${ribA * 0.85})`;
      ctx.fillRect(sx, 0, 1.5, H);
    }
  }
}

function renderSlideUpTransition(ctx, fromCanvas, toCanvas, progress) {
  const p = easeOutExpo(progress);
  ctx.drawImage(fromCanvas, 0, -p * 90);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = -16;
  ctx.drawImage(toCanvas, 0, lerp(H, 0, p));
  ctx.restore();
}

// ============================================================================
// MAIN STREAMING RENDER PIPELINE
// ============================================================================
async function main() {
  console.log('Starting Made by Mia v2 render (1080x1920 @ 30fps, 900 frames)...');
  const startMs = Date.now();

  const mainCanvas = createCanvas(W, H);
  const mainCtx = mainCanvas.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');
  const presenterCanvas = createCanvas(W, H);
  const presenterCtx = presenterCanvas.getContext('2d');

  const decoder = spawn('ffmpeg', [
    '-loglevel', 'error',
    '-i', INPUT_VIDEO,
    '-vf', 'fps=30,scale=1080:1920,eq=contrast=1.04:saturation=1.02:brightness=0.008',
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
    '-crf', '18',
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
    '-t', '30.0',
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

  let lastPresenterBuf = null;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const pBuf = await readNextFrame(lastPresenterBuf);
    if (pBuf) {
      lastPresenterBuf = pBuf;
      const needsPresenter = t < 3.5 || (t >= 9.6 && t < 14.6) || t >= 24.05;
      if (needsPresenter) {
        presenterCtx.putImageData(
          new ImageData(new Uint8ClampedArray(pBuf.buffer, pBuf.byteOffset, FRAME_BYTES), W, H),
          0,
          0
        );
      }
    }

    if (t < 3.06) {
      renderScene1(mainCtx, t, presenterCanvas);
    } else if (t < 3.44) {
      renderScene1(ctxA, t, presenterCanvas);
      renderScene2(ctxB, t);
      renderDiagonalLightWipe(mainCtx, bufA, bufB, norm(t, 3.06, 3.44));
    } else if (t < 9.66) {
      renderScene2(mainCtx, t);
    } else if (t < 10.04) {
      renderScene2(ctxA, t);
      renderScene3(ctxB, t, presenterCanvas);
      renderFlutedLouverTransition(mainCtx, bufA, bufB, norm(t, 9.66, 10.04));
    } else if (t < 14.22) {
      renderScene3(mainCtx, t, presenterCanvas);
    } else if (t < 14.54) {
      renderScene3(ctxA, t, presenterCanvas);
      renderScene4(ctxB, t);
      renderSlideUpTransition(mainCtx, bufA, bufB, norm(t, 14.22, 14.54));
    } else if (t < 18.08) {
      renderScene4(mainCtx, t);
    } else if (t < 20.02) {
      renderScene5(mainCtx, t);
    } else if (t < 20.38) {
      renderScene5(ctxA, t);
      renderScene6(ctxB, t);
      renderDiagonalLightWipe(mainCtx, bufA, bufB, norm(t, 20.02, 20.38));
    } else if (t < 24.12) {
      renderScene6(mainCtx, t);
    } else if (t < 24.50) {
      renderScene6(ctxA, t);
      renderScene7(ctxB, t, presenterCanvas);
      renderFlutedLouverTransition(mainCtx, bufA, bufB, norm(t, 24.12, 24.50));
    } else {
      renderScene7(mainCtx, t, presenterCanvas);
    }

    if (t > 29.75) {
      mainCtx.fillStyle = `rgba(10, 9, 8, ${norm(t, 29.75, 30.0) * 0.35})`;
      mainCtx.fillRect(0, 0, W, H);
    }

    const outRaw = mainCtx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await new Promise((r) => encoder.stdin.once('drain', r));
    }

    if ((f + 1) % 150 === 0 || f === TOTAL_FRAMES - 1) {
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
