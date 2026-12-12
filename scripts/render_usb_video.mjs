#!/usr/bin/env node
/**
 * SOFT 3D SUNLIT EDITORIAL REDESIGN v6 — Matching the beloved Wi-Fi Sensing aesthetic!
 * Airport USB Port / Juice Jacking Security Warning (Mia, 5 clips, 47.2917s, 1135 frames @ 24fps)
 *
 * Features:
 *   - 100% pure procedural Soft-3D Frosted-Duotone sculpted icons & Alabaster architectural boards
 *     (ZERO real photos/images, ZERO flat PowerPoint slides, ZERO 1px UI card borders!)
 *   - Sunlit warm editorial paper backdrop (#F4F1EB -> #EAE5DC -> #DFD9CE) with diagonal
 *     window-gobo sunlight & shadow bands, fine paper grain, 4x4 drafting grid & sweeping ribbon
 *   - Signature transitions from Wi-Fi video: Diagonal Sunlit Light-Wipe, 28-slat Fluted Glass
 *     Louver slice, and Smooth Slide-Up with depth shadow
 *   - Single cohesive accent family matching Mia's top: Editorial Lavender (#A89BFF on dark A-roll)
 *     & Sculpted Violet (#6E5AE0 / #8C7CF0 / #523FC2 on sunlit paper) + Warm Slate-Stone + Alabaster
 *   - BIGGER, tighter-tracked (-0.062em hero / -0.052em supporting), ultra-professional
 *     word-by-word spring-animated editorial captions with nested line heights, mixed serif
 *     italics, subtle outlined cursor pointers & hand-drawn wavy underlines!
 */
import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1135;
const FRAME_BYTES = W * H * 4;

const RAW_VIDEO = 'tmp_usb/raw_video.mp4';
const AUDIO_WAV = 'tmp_usb/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_usb_final.mp4';

// Warm Editorial Paper + Soft-3D Violet/Lavender + Slate-Stone System (Zero yellow, zero rainbow!)
const C = {
  paperLight: '#F4F1EB',
  paperMid: '#EAE5DC',
  paperDeep: '#DFD9CE',
  ink: '#1A1917',
  inkSoft: '#49453F',
  gridLine: 'rgba(42, 39, 34, 0.12)',
  gridMajor: 'rgba(42, 39, 34, 0.25)',
  ribbon: 'rgba(176, 170, 159, 0.36)',
  // Single Primary Accent: Editorial Lavender (dark A-roll) / Rich Violet (sunlit paper)
  lavBright: '#A89BFF',
  violet: '#6E5AE0',
  violetBright: '#8573F2',
  violetDeep: '#4B39B5',
  // Alabaster / Frost
  frostWhite: 'rgba(250, 248, 244, 0.94)',
  frostSoft: 'rgba(250, 248, 244, 0.64)',
  pureW: '#FFFFFF',
  obsidian: '#0A0A0D',
};

const FONTS = [
  ['node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'InterMed'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemi'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtra'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', 'SerifBI'],
  ['/usr/share/fonts/truetype/noto/NotoSerifDisplay-Regular.ttf', 'SerifReg'],
];
for (const [fp, name] of FONTS) {
  if (fs.existsSync(fp)) GlobalFonts.registerFromPath(fp, name);
  else if (name === 'SerifReg') GlobalFonts.registerFromPath('/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf', name);
  else throw new Error(`Missing font: ${fp}`);
}

const MONO_CANDIDATES = [
  '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
  'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2',
];
for (const mp of MONO_CANDIDATES) {
  if (fs.existsSync(mp)) {
    GlobalFonts.registerFromPath(mp, 'TechMono');
    break;
  }
}

// ============================================================================
// EASING & PHYSICS
// ============================================================================
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeInQuart = (x) => Math.pow(clamp(x), 4);
const easeOutExpo = (x) => {
  const c = clamp(x);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
const easeInOutQuart = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};
const easeInOutCubic = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const easeOutBack = (x, s = 1.35) => {
  const c = clamp(x) - 1;
  return 1 + c * c * ((s + 1) * c + s);
};
function springPop(x) {
  const t = clamp(x);
  if (t === 0 || t === 1) return t;
  const c4 = (2 * Math.PI) / 2.6;
  return 1 + Math.pow(2, -9.8 * t) * Math.sin((t * 3.5 - 0.52) * c4) * 0.36;
}

function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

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
// SUNLIT WARM EDITORIAL PAPER BACKDROP + 4x4 DRAFTING GRID (Exact Wi-Fi Feel!)
// ============================================================================
function buildPaperBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, C.paperLight);
  bg.addColorStop(0.55, C.paperMid);
  bg.addColorStop(1, C.paperDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Diagonal architectural window gobo sunlight & shadow bands
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(-0.56);
  const bands = [
    [-980, 260, 'rgba(30, 26, 20, 0.055)'],
    [-520, 220, 'rgba(255, 253, 248, 0.38)'],
    [-120, 210, 'rgba(30, 26, 20, 0.050)'],
    [240, 280, 'rgba(255, 253, 248, 0.34)'],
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

  const rng = mulberry32(20261207);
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

  // Subtle major cross intersection dots
  ctx.fillStyle = C.gridMajor;
  for (let i = 0; i <= major; i++) {
    for (let j = 0; j <= major; j++) {
      const x = gx + (gw * i) / major;
      const y = gy + (gh * j) / major;
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// TIGHT-TRACKED EDITORIAL TYPOGRAPHY HELPERS
// ============================================================================
function measureTight(ctx, text, trackPx) {
  if (!text) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += trackPx;
  }
  return total;
}

function drawTight(ctx, text, x, y, trackPx, align = 'center') {
  if (!text) return;
  const total = measureTight(ctx, text, trackPx);
  let cur = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cur, y);
    cur += ctx.measureText(text[i]).width + trackPx;
  }
}

/** Crisp solid accent highlight bar with wipe reveal (exact Wi-Fi "without ever" / "present" bar!) */
function drawAccentBarText(ctx, text, cx, cy, fontSize, wipeProgress, opts = {}) {
  const p = easeOutExpo(wipeProgress);
  if (p <= 0.01) return;
  const { bg = C.violet, fg = C.pureW, padX = 28, padY = 14, track = -fontSize * 0.052 } = opts;
  ctx.save();
  ctx.font = `800 ${fontSize}px InterExtra`;
  const tw = measureTight(ctx, text, track);
  const bw = tw + padX * 2;
  const bh = fontSize + padY * 2;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(75, 57, 181, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = bg;
  ctx.fillRect(bx, by, bw * p, bh);
  ctx.restore();

  ctx.beginPath();
  ctx.rect(bx, by, bw * p, bh);
  ctx.clip();
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  drawTight(ctx, text, cx, cy + 2, track, 'center');
  ctx.restore();
}

/** Signature Wi-Fi outlined editorial cursor pointer */
function drawOutlinedPointer(ctx, cx, cy, size, rotation, progress, color = C.lavBright) {
  const p = easeOutBack(progress, 1.35);
  if (p <= 0.02) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale(p, p);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.52);
  ctx.lineTo(size * 0.44, size * 0.42);
  ctx.lineTo(0, size * 0.18);
  ctx.lineTo(-size * 0.44, size * 0.42);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** Delicate hand-drawn editorial wavy underline */
function drawHandUnderline(ctx, x1, x2, y, progress, color = C.violet, thickness = 5, wavy = false) {
  const p = easeOutExpo(progress);
  if (p <= 0.01) return;
  const endX = lerp(x1, x2, p);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (!wavy) {
    ctx.moveTo(x1, y + 2);
    ctx.quadraticCurveTo((x1 + endX) / 2, y - 3, endX, y + 1);
  } else {
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const xx = lerp(x1, endX, u);
      const yy = y + Math.sin(u * Math.PI * 5) * 4.5;
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** Concentric delicate architectural ripple rings around soft-3D hero icons */
function drawSubtleRings(ctx, cx, cy, baseR, count, colorRGB, t, maxAlpha = 0.22) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const u = (t * 0.55 + i / count) % 1;
    const r = baseR + u * 160;
    const a = (1 - u) * maxAlpha;
    ctx.strokeStyle = `rgba(${colorRGB},${a.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - r, cy - r, r * 2, r * 2, r * 0.48);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// SOFT FROSTED-DUOTONE SCULPTED 3D PRIMITIVES (Exact Wi-Fi Clay/Glass Style!)
// ============================================================================
function drawFrostedSquircleBody(ctx, x, y, w, h, r, palette = 'slate', shadowScale = 1) {
  ctx.save();
  ctx.shadowColor =
    palette === 'violet'
      ? 'rgba(72, 52, 175, 0.28)'
      : palette === 'alabaster'
        ? 'rgba(30, 26, 20, 0.16)'
        : 'rgba(24, 21, 18, 0.25)';
  ctx.shadowBlur = 44 * shadowScale;
  ctx.shadowOffsetX = 16 * shadowScale;
  ctx.shadowOffsetY = 28 * shadowScale;

  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (palette === 'violet') {
    g.addColorStop(0, '#B8AEFF');
    g.addColorStop(0.40, '#8A78F2');
    g.addColorStop(0.84, '#624ED4');
    g.addColorStop(1, '#4C3AB5');
  } else if (palette === 'alabaster') {
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.65, '#F0ECE4');
    g.addColorStop(1, '#DDD6CA');
  } else if (palette === 'lavenderSoft') {
    g.addColorStop(0, '#EBE7FF');
    g.addColorStop(0.55, '#CFC6FC');
    g.addColorStop(1, '#B3A6F7');
  } else {
    // Warm editorial slate-stone duotone (exact Wi-Fi camera/router material!)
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

  // Bottom radial concentration pool (signature soft-3D depth cue!)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  const pool = ctx.createRadialGradient(x + w * 0.5, y + h * 0.92, w * 0.06, x + w * 0.5, y + h * 0.92, w * 0.65);
  if (palette === 'violet') {
    pool.addColorStop(0, 'rgba(42, 24, 130, 0.48)');
  } else if (palette === 'alabaster') {
    pool.addColorStop(0, 'rgba(135, 128, 114, 0.22)');
  } else if (palette === 'lavenderSoft') {
    pool.addColorStop(0, 'rgba(92, 74, 198, 0.24)');
  } else {
    pool.addColorStop(0, 'rgba(14, 12, 10, 0.48)');
  }
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(x, y, w, h);

  // Upper frosted glass sheen
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.44);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h * 0.44);
  ctx.restore();

  // Delicate 1.8px bright inner glass bevel rim
  ctx.save();
  ctx.strokeStyle = palette === 'alabaster' ? 'rgba(255,255,255,0.92)' : 'rgba(255, 253, 249, 0.48)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, Math.max(2, r - 1));
  ctx.stroke();
  ctx.restore();
}

function drawIconBasePill(ctx, cx, y, w, h, palette = 'slate') {
  ctx.save();
  ctx.shadowColor = 'rgba(20, 18, 15, 0.20)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = palette === 'violet' ? '#3E2E9C' : '#1E1C19';
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, h, h * 0.5);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// CUSTOM SCULPTED SOFT-3D USB / SECURITY ICONS (Zero Flat Shapes!)
// ============================================================================
function drawSculptedShieldIcon(ctx, cx, cy, scale = 1, pulse = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawIconBasePill(ctx, 0, 158, 198, 28, 'violet');
  drawFrostedSquircleBody(ctx, -152, -152, 304, 304, 82, 'violet', 1.15);

  // Soft frosted alabaster shield emblem centered inside
  ctx.save();
  ctx.scale(1 + pulse * 0.03, 1 + pulse * 0.03);
  ctx.fillStyle = C.frostWhite;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.bezierCurveTo(44, -86, 78, -68, 78, -56);
  ctx.lineTo(78, 4);
  ctx.bezierCurveTo(78, 56, 32, 86, 0, 98);
  ctx.bezierCurveTo(-32, 86, -78, 56, -78, 4);
  ctx.lineTo(-78, -56);
  ctx.bezierCurveTo(-78, -68, -44, -86, 0, -86);
  ctx.closePath();
  ctx.fill();

  // Carved violet exclamation mark inside shield
  ctx.fillStyle = C.violetDeep;
  ctx.beginPath();
  ctx.roundRect(-11, -44, 22, 62, 11);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawSculptedUsbPortIcon(ctx, cx, cy, scale = 1, palette = 'slate') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawIconBasePill(ctx, 0, 130, 210, 26, palette);
  drawFrostedSquircleBody(ctx, -165, -124, 330, 248, 66, palette, 1.0);

  // Recessed metallic USB-A slot cavity
  ctx.fillStyle = '#181715';
  ctx.beginPath();
  ctx.roundRect(-108, -48, 216, 96, 20);
  ctx.fill();

  // Inner top tongue bar with frosted gradient
  const tg = ctx.createLinearGradient(0, -34, 0, 2);
  tg.addColorStop(0, '#F5F2EC');
  tg.addColorStop(1, '#CFC8BC');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.roundRect(-90, -32, 180, 34, 8);
  ctx.fill();

  // 4 sculpted contact pins
  const pinXs = [-64, -22, 22, 64];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 1 || i === 2 ? C.violetBright : '#8F8A80';
    ctx.beginPath();
    ctx.roundRect(pinXs[i] - 11, -24, 22, 18, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawSculptedChipIcon(ctx, cx, cy, scale = 1, pulse = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Sculpted silver-slate legs extending on all 4 sides
  ctx.fillStyle = '#524E48';
  for (let i = -1; i <= 1; i++) {
    const off = i * 44;
    ctx.beginPath();
    ctx.roundRect(off - 9, -138, 18, 276, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-138, off - 9, 276, 18, 8);
    ctx.fill();
  }

  drawIconBasePill(ctx, 0, 114, 152, 22, 'violet');
  drawFrostedSquircleBody(ctx, -106, -106, 212, 212, 52, 'violet', 1.05);

  // Inner frosted silicon die core
  ctx.fillStyle = C.frostWhite;
  const s = 44 * (1 + pulse * 0.04);
  ctx.beginPath();
  ctx.roundRect(-s, -s, s * 2, s * 2, 18);
  ctx.fill();

  ctx.fillStyle = C.violetDeep;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSculptedPhoneIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawIconBasePill(ctx, 0, 102, 92, 16, 'slate');
  drawFrostedSquircleBody(ctx, -64, -98, 128, 196, 32, 'slate', 0.85);

  // Frosted inner glass screen
  ctx.fillStyle = C.frostWhite;
  ctx.beginPath();
  ctx.roundRect(-48, -76, 96, 152, 18);
  ctx.fill();

  // Dynamic island pill
  ctx.fillStyle = '#2B2926';
  ctx.beginPath();
  ctx.roundRect(-18, -66, 36, 9, 4.5);
  ctx.fill();

  ctx.restore();
}

function drawSculptedPadlockIcon(ctx, cx, cy, scale = 1, shackleDrop = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Plump sculpted metallic slate shackle dropping smoothly into body
  const lift = (1 - shackleDrop) * 58;
  ctx.save();
  ctx.shadowColor = 'rgba(24, 21, 18, 0.18)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 12;
  ctx.strokeStyle = '#3F3C37';
  ctx.lineWidth = 42;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -108 - lift, 86, Math.PI, 0, false);
  ctx.lineTo(86, -26 - lift * 0.65);
  ctx.moveTo(-86, -108 - lift);
  ctx.lineTo(-86, -10);
  ctx.stroke();

  // Soft highlight along shackle top
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, -112 - lift, 86, Math.PI * 1.15, Math.PI * 1.85, false);
  ctx.stroke();
  ctx.restore();

  drawIconBasePill(ctx, 0, 174, 224, 30, 'violet');
  drawFrostedSquircleBody(ctx, -164, -68, 328, 236, 72, 'violet', 1.2);

  // Frosted alabaster keyhole
  ctx.fillStyle = C.frostWhite;
  ctx.beginPath();
  ctx.arc(0, 32, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-13, 46, 26, 56, 12);
  ctx.fill();

  ctx.restore();
}

function drawSculptedOutletScene(ctx, cx, cy, scale, plugInP, checkP) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Plump Alabaster AC Wall Plate
  drawIconBasePill(ctx, 0, 198, 260, 28, 'slate');
  drawFrostedSquircleBody(ctx, -195, -195, 390, 390, 88, 'alabaster', 1.15);

  // Recessed AC outlet slots (visible before adapter plugs in)
  ctx.fillStyle = '#35322E';
  ctx.beginPath();
  ctx.roundRect(-62, -56, 24, 72, 10);
  ctx.roundRect(38, -56, 24, 72, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 56, 20, Math.PI, 0, false);
  ctx.lineTo(20, 74);
  ctx.lineTo(-20, 74);
  ctx.closePath();
  ctx.fill();

  // Compact Sculpted Slate USB-C Wall Adapter gliding cleanly forward onto the plate!
  if (plugInP > 0.01) {
    const p = easeOutBack(plugInP, 1.18);
    const dy = (1 - p) * 140;
    const sc = lerp(1.18, 1.0, p);
    ctx.save();
    ctx.translate(0, dy);
    ctx.scale(sc, sc);
    ctx.globalAlpha = clamp(plugInP * 2.4);

    // Subtle braided cable curving smoothly downward from adapter bottom
    ctx.strokeStyle = '#524E48';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.bezierCurveTo(0, 220, -18, 265, -72, 330);
    ctx.stroke();

    drawFrostedSquircleBody(ctx, -108, -108, 216, 216, 58, 'slate', 0.95);

    // Frosted top lightning emblem (power only!)
    ctx.fillStyle = C.frostWhite;
    ctx.beginPath();
    ctx.moveTo(10, -54);
    ctx.lineTo(-34, 8);
    ctx.lineTo(2, 8);
    ctx.lineTo(-10, 54);
    ctx.lineTo(34, -8);
    ctx.lineTo(-2, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Plump floating Soft-3D Violet Checkmark badge popping on the upper-right corner!
  if (checkP > 0.01) {
    const cp = easeOutBack(checkP, 1.45);
    ctx.save();
    ctx.translate(154, -144);
    ctx.scale(cp, cp);
    drawFrostedSquircleBody(ctx, -64, -64, 128, 128, 64, 'violet', 0.75);
    ctx.strokeStyle = C.pureW;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(-6, 24);
    ctx.lineTo(30, -18);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawMiniFileToken(ctx, cx, cy, kind, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  drawFrostedSquircleBody(ctx, -38, -38, 76, 76, 22, 'violet', 0.45);
  ctx.fillStyle = C.frostWhite;
  if (kind === 'photo') {
    ctx.beginPath();
    ctx.arc(-11, -11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20, 18);
    ctx.lineTo(-4, -2);
    ctx.lineTo(8, 10);
    ctx.lineTo(14, 3);
    ctx.lineTo(22, 18);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'key') {
    ctx.beginPath();
    ctx.arc(-9, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.violetDeep;
    ctx.beginPath();
    ctx.arc(-9, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.frostWhite;
    ctx.beginPath();
    ctx.roundRect(1, -4, 22, 8, 3);
    ctx.roundRect(15, 2, 6, 9, 2);
    ctx.fill();
  } else {
    // Document lines
    ctx.beginPath();
    ctx.roundRect(-18, -14, 36, 7, 3.5);
    ctx.roundRect(-18, -2, 28, 7, 3.5);
    ctx.roundRect(-18, 10, 32, 7, 3.5);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// SOFT-3D SUNLIT PAPER SCENES (100% Procedural, ZERO Real Images!)
// ============================================================================

// SCENE 1 (4.45..7.12s): FBI WARNS — Soft-3D Violet Shield + Editorial Typography
function renderScene1FBI(ctx, paper, t) {
  const lt = t - 4.45;
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 110, 520, 860, 860, 0.92, true, lt * 0.9);

  const iconIn = easeOutBack(norm(lt, 0.08, 0.56), 1.3);
  const floatY = Math.sin(lt * 2.6) * 10;
  const pulse = (Math.sin(lt * 5.2) + 1) * 0.5;

  drawSubtleRings(ctx, W / 2, 950 + floatY, 152, 3, '110, 90, 224', lt, 0.24);
  drawSculptedShieldIcon(ctx, W / 2, 950 + floatY, 1.12 * clamp(iconIn), pulse);

  // Top stacked editorial headline
  const topA = easeOutCubic(norm(lt, 0.05, 0.34));
  ctx.save();
  ctx.globalAlpha = topA;
  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 44px InterBold';
  ctx.textBaseline = 'middle';
  drawTight(ctx, 'Even the', W / 2, 325, -44 * 0.050, 'center');
  ctx.restore();

  drawAccentBarText(ctx, 'FBI warns', W / 2, 422, 86, norm(lt, 0.16, 0.58), {
    bg: C.violet,
    padX: 38,
    padY: 16,
    track: -86 * 0.058,
  });

  // Bottom nested editorial headline (exact Wi-Fi "Smart homes" / "real time." composition!)
  const b1 = easeOutExpo(norm(lt, 0.72, 1.18));
  const b2 = easeOutExpo(norm(lt, 1.10, 1.56));
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (b1 > 0.01) {
    ctx.globalAlpha = b1;
    ctx.fillStyle = C.ink;
    ctx.font = '800 104px InterExtra';
    drawTight(ctx, 'free public', W / 2, 1485 + (1 - b1) * 34, -104 * 0.062, 'center');
  }
  if (b2 > 0.01) {
    ctx.globalAlpha = b2;
    ctx.fillStyle = C.violet;
    ctx.font = '700 italic 114px SerifBI';
    drawTight(ctx, 'chargers.', W / 2, 1572 + (1 - b2) * 30, -114 * 0.036, 'center');
  }
  ctx.restore();
  drawHandUnderline(ctx, W / 2 - 210, W / 2 + 210, 1598, norm(lt, 1.38, 1.92), C.violet, 6, false);

  // Delicate cursor pointer accent
  drawOutlinedPointer(ctx, W / 2 + 258, 1538, 38, -0.58, norm(lt, 1.50, 1.92), C.violet);
}

// SCENE 2 (13.15..17.42s): ALABASTER 3D STAGE BOARD — POWER + FILES/DATA FLOW
function renderScene2CableBoard(ctx, paper, t) {
  const lt = t - 13.15;
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 88, 510, 904, 880, 0.85, true, lt * 0.7);

  const dataOn = easeOutExpo(norm(lt, 1.52, 2.15));
  const boardIn = easeOutCubic(norm(lt, 0, 0.36));

  // Signature Wi-Fi Alabaster Architectural 3D Board w/ dark detached base bar!
  const bx = 92;
  const by = 590 + (1 - boardIn) * 60;
  const bw = W - 184;
  const bh = 680;
  drawIconBasePill(ctx, W / 2, by + bh + 12, bw - 140, 26, 'slate');
  drawFrostedSquircleBody(ctx, bx, by, bw, bh, 64, 'alabaster', 1.15);

  // Inside the 3D board: USB port on left <-> Smartphone on right connected by smooth curves!
  const xL = bx + 165;
  const xR = bx + bw - 145;
  const cy = by + bh * 0.5;

  // Outer power conductors (top & bottom curved rails)
  const pwrOffsets = [-115, 115];
  for (let i = 0; i < 2; i++) {
    const oy = pwrOffsets[i];
    ctx.strokeStyle = 'rgba(53, 50, 46, 0.28)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xL + 70, cy + oy * 0.35);
    ctx.bezierCurveTo(xL + 210, cy + oy, xR - 210, cy + oy, xR - 70, cy + oy * 0.35);
    ctx.stroke();

    // Gliding slate power pulse bead
    const u = (lt * 0.65 + i * 0.5) % 1;
    const px = lerp(xL + 75, xR - 75, u);
    const py = cy + Math.sin(u * Math.PI) * oy * 0.84 + oy * 0.16;
    ctx.fillStyle = '#35322E';
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner violet data lanes opening up in Phase B!
  if (dataOn > 0.01) {
    ctx.save();
    ctx.globalAlpha = dataOn;
    const dataOffsets = [-38, 38];
    for (let i = 0; i < 2; i++) {
      const oy = dataOffsets[i];
      ctx.strokeStyle = C.violetBright;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(xL + 70, cy + oy * 0.5);
      ctx.bezierCurveTo(xL + 210, cy + oy * 1.15, xR - 210, cy + oy * 1.15, xR - 70, cy + oy * 0.5);
      ctx.stroke();
    }

    // 3 plump floating soft-3D file tokens traveling across from phone/port!
    const kinds = ['photo', 'key', 'doc'];
    for (let k = 0; k < 3; k++) {
      const u = (lt * 0.44 + k * 0.33) % 1;
      const fx = lerp(xL + 115, xR - 115, k % 2 === 0 ? u : 1 - u);
      const fy = cy + Math.sin(u * Math.PI * 2 + k) * 34;
      const edgeFade = Math.min(u * 5, (1 - u) * 5, 1);
      drawMiniFileToken(ctx, fx, fy, kinds[k], dataOn * edgeFade);
    }
    ctx.restore();
  }

  // Left sculpted mini USB port & Right sculpted Smartphone
  drawSculptedUsbPortIcon(ctx, xL, cy, 0.52, dataOn > 0.25 ? 'violet' : 'slate');
  drawSculptedPhoneIcon(ctx, xR, cy, 0.92);

  // Subtle inline label inside board bottom
  ctx.fillStyle = dataOn > 0.3 ? C.violet : 'rgba(26,25,23,0.45)';
  ctx.font = '700 24px TechMono';
  ctx.textAlign = 'center';
  drawTight(ctx, dataOn > 0.3 ? '+5V POWER  ·  D− / D+ DATA ACTIVE' : '+5V ELECTRICITY ONLY?', W / 2, by + bh - 46, 1.5, 'center');
  ctx.textAlign = 'left';

  // Signature Wi-Fi live oscilloscope waveform directly under the board!
  const wy = by + bh + 118;
  ctx.save();
  ctx.strokeStyle = dataOn > 0.25 ? C.violet : '#38342F';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const wx1 = 150;
  const wx2 = W - 150;
  for (let x = wx1; x <= wx2; x += 6) {
    const u = (x - wx1) / (wx2 - wx1);
    const env = Math.sin(u * Math.PI);
    const amp = lerp(18, 42, dataOn) * Math.pow(env, 1.4);
    const s = Math.sin(u * 26 - lt * 10) * 0.65 + Math.cos(u * 48 + lt * 14) * 0.35;
    const y = wy + s * amp;
    if (x === wx1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Top headline transitioning cleanly from Power -> Files & Data
  ctx.save();
  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 42px InterBold';
  ctx.textBaseline = 'middle';
  drawTight(ctx, 'inside one charging cable', W / 2, 290, -42 * 0.048, 'center');
  if (lt < 1.52) {
    ctx.fillStyle = C.ink;
    ctx.font = '800 108px InterExtra';
    drawTight(ctx, 'Electricity', W / 2, 396, -108 * 0.062, 'center');
  } else {
    const dIn = easeOutExpo(norm(lt, 1.52, 1.95));
    ctx.globalAlpha = dIn;
    ctx.fillStyle = C.violet;
    ctx.font = '800 112px InterExtra';
    drawTight(ctx, 'Files & Data', W / 2, 392 + (1 - dIn) * 28, -112 * 0.062, 'center');
    ctx.fillStyle = C.ink;
    ctx.font = '700 italic 62px SerifBI';
    drawTight(ctx, 'both ways', W / 2 + 120, 466, -62 * 0.032, 'center');
  }
  ctx.restore();

  // Bottom whisper editorial tagline (matching Wi-Fi "around them in real time.")
  const botText = dataOn > 0.3 ? 'in real time.' : 'not just power.';
  ctx.save();
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 34px InterSemi';
  drawTight(ctx, dataOn > 0.3 ? 'photos, passwords & files' : 'carries more than electricity', W / 2, wy + 82, -34 * 0.04, 'center');
  ctx.fillStyle = C.ink;
  ctx.font = '700 italic 82px SerifBI';
  drawTight(ctx, botText, W / 2, wy + 160, -82 * 0.036, 'center');
  ctx.restore();
  drawHandUnderline(ctx, W / 2 - 175, W / 2 + 175, wy + 180, dataOn > 0.3 ? norm(lt, 1.85, 2.4) : norm(lt, 0.45, 0.95), C.violet, 5, false);
}

// SCENE 3 (20.55..23.35s): 50/50 SUNLIT SOFT-3D CHIP REVEAL + LIVE MIA
function renderScene3SplitChip(ctx, arollCanvas, paper, t) {
  const lt = t - 20.55;
  const dur = 2.80;
  const splitY = 980;

  // Bottom half: live Mia edge-to-edge (her face centered comfortably above captions!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, splitY, W, H - splitY);
  ctx.clip();
  const z = lerp(1.06, 1.12, lt / dur);
  const sRatio = W / H;
  const dRatio = W / (H - splitY);
  const sh = (W / dRatio) / z;
  const sw = W / z;
  const sx = (W - sw) / 2;
  const sy = clamp((H - sh) * 0.24, 0, H - sh);
  ctx.drawImage(arollCanvas, sx, sy, sw, sh, 0, splitY, W, H - splitY);

  // Subtle lower scrim for ultra-crisp large captions below Mia's chin
  const scrim = ctx.createLinearGradient(0, splitY + 380, 0, H);
  scrim.addColorStop(0, 'rgba(0,0,0,0)');
  scrim.addColorStop(0.5, 'rgba(0,0,0,0.48)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, splitY + 380, W, H - splitY - 380);
  ctx.restore();

  // Top half: sunlit warm editorial paper + 4x4 grid + sculpted USB socket sliding aside to reveal violet chip!
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 130, 140, 820, 720, 0.85, true, lt * 0.9);

  const reveal = easeInOutQuart(norm(lt, 0.28, 1.05));
  const pulse = (Math.sin(lt * 5.8) + 1) * 0.5;
  const socketX = lerp(W / 2, W / 2 - 205, reveal);
  const chipX = lerp(W / 2 + 20, W / 2 + 190, reveal);

  // Dotted subtle connection trail between socket & hidden chip
  if (reveal > 0.15) {
    ctx.save();
    ctx.strokeStyle = 'rgba(110,90,224,0.45)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(socketX + 110, 520);
    ctx.lineTo(chipX - 95, 520);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Hidden soft-3D violet silicon microchip emerging from behind the socket!
  if (reveal > 0.05) {
    drawSubtleRings(ctx, chipX, 520, 112, 2, '110, 90, 224', lt, 0.25 * reveal);
    drawSculptedChipIcon(ctx, chipX, 520, 0.86 * easeOutBack(reveal, 1.25), pulse);
  }
  // Sculpted slate USB-A socket housing
  drawSculptedUsbPortIcon(ctx, socketX, 520, 0.84, 'slate');

  // Top label bar inside sunlit split half
  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 32px InterBold';
  ctx.textBaseline = 'middle';
  drawTight(ctx, 'hidden behind the socket', W / 2, 200, -32 * 0.045, 'center');
  drawAccentBarText(ctx, 'malware chip', chipX, 756, 40, norm(lt, 0.85, 1.32), {
    bg: C.violet,
    padX: 22,
    padY: 10,
    track: -40 * 0.05,
  });
  drawOutlinedPointer(ctx, chipX - 135, 676, 32, 0.72, norm(lt, 0.96, 1.38), C.violet);

  // Soft natural shadow resting over Mia's video seam
  const seam = ctx.createLinearGradient(0, splitY - 22, 0, splitY);
  seam.addColorStop(0, 'rgba(0,0,0,0)');
  seam.addColorStop(1, 'rgba(20,18,15,0.14)');
  ctx.fillStyle = seam;
  ctx.fillRect(0, splitY - 22, W, 22);
  ctx.restore();
}

// SCENE 4 (25.00..27.10s): SOFT-3D TRANSFER DIAL (00%->100%) -> SCULPTED PADLOCK
function renderScene4TransferLock(ctx, paper, t) {
  const lt = t - 25.00;
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 110, 490, 860, 880, 0.9, true, lt * 1.1);

  const locked = lt >= 1.36;

  if (!locked) {
    const prog = easeInOutCubic(norm(lt, 0.04, 1.30));
    const pct = Math.min(100, Math.round(prog * 100));
    const cx = W / 2;
    const cy = 920;

    // Soft-3D Alabaster circular dial disk
    drawIconBasePill(ctx, cx, cy + 292, 320, 28, 'slate');
    drawFrostedSquircleBody(ctx, cx - 280, cy - 280, 560, 560, 280, 'alabaster', 1.2);

    // Track ring & plump sweeping violet arc
    ctx.save();
    ctx.strokeStyle = 'rgba(42,39,34,0.09)';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 222, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = C.violet;
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 222, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();

    // Giant ultra-tight tracked tabular counter
    ctx.fillStyle = C.ink;
    ctx.font = '800 186px InterExtra';
    ctx.textBaseline = 'middle';
    drawTight(ctx, String(pct).padStart(2, '0'), cx - 18, cy - 6, -186 * 0.068, 'center');
    ctx.fillStyle = C.violet;
    ctx.font = '800 58px InterExtra';
    ctx.fillText('%', cx + 114, cy - 48);
    ctx.restore();

    ctx.fillStyle = C.inkSoft;
    ctx.font = '700 40px InterBold';
    drawTight(ctx, 'The second you plug in', W / 2, 385, -40 * 0.05, 'center');
    ctx.fillStyle = C.ink;
    ctx.font = '700 italic 78px SerifBI';
    drawTight(ctx, 'installing silently...', W / 2, 1440, -78 * 0.036, 'center');
  } else {
    const st = lt - 1.36;
    const pop = easeOutBack(norm(st, 0, 0.34), 1.38);
    const shackle = easeOutExpo(norm(st, 0.02, 0.24));

    drawSubtleRings(ctx, W / 2, 910, 172, 3, '110, 90, 224', st * 1.4, 0.28);
    drawSculptedPadlockIcon(ctx, W / 2, 910, 1.04 * clamp(pop), shackle);

    drawAccentBarText(ctx, 'LOCKED.', W / 2, 1340, 98, norm(st, 0.04, 0.34), {
      bg: C.violet,
      padX: 46,
      padY: 16,
      track: -98 * 0.062,
    });

    ctx.fillStyle = C.inkSoft;
    ctx.font = '700 italic 60px SerifBI';
    drawTight(ctx, 'in under two seconds', W / 2, 1465, -60 * 0.034, 'center');
  }
}

// SCENE 5 (31.95..34.80s): SOFT-3D AC WALL OUTLET & ADAPTER + CHECKMARK
function renderScene5WallOutlet(ctx, paper, t) {
  const lt = t - 31.95;
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 110, 500, 860, 860, 0.9, true, lt * 0.8);

  const plugInP = norm(lt, 0.32, 0.96);
  const checkP = norm(lt, 1.02, 1.50);
  const floatY = Math.sin(lt * 2.2) * 8;

  drawSculptedOutletScene(ctx, W / 2, 920 + floatY, 1.02, plugInP, checkP);

  // Top header
  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 42px InterBold';
  drawTight(ctx, 'Always use your own', W / 2, 322, -42 * 0.048, 'center');
  drawAccentBarText(ctx, 'wall outlet', W / 2, 422, 82, norm(lt, 0.16, 0.60), {
    bg: C.violet,
    padX: 38,
    padY: 15,
    track: -82 * 0.058,
  });

  // Bottom nested editorial statement (matching Wi-Fi "Smart homes" lockup!)
  const bP = easeOutExpo(norm(lt, 0.95, 1.48));
  ctx.save();
  ctx.globalAlpha = bP;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.ink;
  ctx.font = '800 112px InterExtra';
  drawTight(ctx, 'Power', W / 2 - 42, 1505 + (1 - bP) * 28, -112 * 0.064, 'center');
  ctx.fillStyle = C.violet;
  ctx.font = '700 italic 108px SerifBI';
  drawTight(ctx, 'only.', W / 2 + 128, 1576 + (1 - bP) * 28, -108 * 0.036, 'center');
  ctx.restore();
  drawHandUnderline(ctx, W / 2 - 190, W / 2 + 220, 1602, norm(lt, 1.32, 1.85), C.violet, 6, false);
}

// SCENE 6 (38.05..42.32s): ALABASTER 3D STAGE BOARD — 4 SCULPTED SOFT-3D PINS
function renderScene6DataBlocker(ctx, paper, t) {
  const lt = t - 38.05;
  ctx.drawImage(paper, 0, 0);
  drawDraftingGrid(ctx, 88, 500, 904, 880, 0.88, true, lt * 0.75);

  const dropP = easeInOutQuart(norm(lt, 0.98, 1.65));
  const flowOn = easeOutExpo(norm(lt, 1.50, 2.05));

  // Signature Wi-Fi Alabaster Architectural 3D Board
  const bx = 92;
  const by = 560;
  const bw = W - 184;
  const bh = 740;
  drawIconBasePill(ctx, W / 2, by + bh + 12, bw - 140, 26, 'slate');
  drawFrostedSquircleBody(ctx, bx, by, bw, bh, 64, 'alabaster', 1.15);

  // 4 plump sculpted soft-3D vertical capsule pins inside the board!
  const pinW = 132;
  const pinH = 490;
  const gap = 52;
  const totW = 4 * pinW + 3 * gap;
  const sx = W / 2 - totW / 2;
  const py = by + 98;
  const labels = ['+5V', 'D−', 'D+', 'GND'];

  for (let i = 0; i < 4; i++) {
    const isData = i === 1 || i === 2;
    const px = sx + i * (pinW + gap);

    if (!isData) {
      drawIconBasePill(ctx, px + pinW / 2, py + pinH + 10, pinW - 22, 16, flowOn > 0.1 ? 'violet' : 'slate');
      drawFrostedSquircleBody(ctx, px, py, pinW, pinH, 46, flowOn > 0.1 ? 'violet' : 'slate', 0.7);

      // Smooth rising frosted-white light pulses inside outer power pins!
      if (flowOn > 0.05) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(px, py, pinW, pinH, 46);
        ctx.clip();
        for (let k = 0; k < 2; k++) {
          const u = (lt * 0.85 + k * 0.5 + i * 0.1) % 1;
          const wy = py + pinH - u * (pinH + 180) + 90;
          const wg = ctx.createLinearGradient(0, wy - 72, 0, wy + 72);
          wg.addColorStop(0, 'rgba(255,255,255,0)');
          wg.addColorStop(0.5, `rgba(255,255,255,${(0.62 * flowOn).toFixed(3)})`);
          wg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = wg;
          ctx.fillRect(px, wy - 72, pinW, 144);
        }
        ctx.restore();
      }

      ctx.fillStyle = flowOn > 0.1 ? C.violet : C.ink;
      ctx.font = '700 28px TechMono';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], px + pinW / 2, py + pinH + 64);
    } else {
      // Middle data pins (D− / D+) physically split into top & bottom stubs and retract!
      const stubH = (pinH * 0.48) * (1 - dropP);
      if (stubH > 14) {
        ctx.save();
        ctx.globalAlpha = 1 - dropP * 0.85;
        drawFrostedSquircleBody(ctx, px, py, pinW, stubH, Math.min(40, stubH / 2), 'slate', 0.35);
        drawFrostedSquircleBody(ctx, px, py + pinH - stubH, pinW, stubH, Math.min(40, stubH / 2), 'slate', 0.35);
        ctx.restore();
      }
      ctx.fillStyle = `rgba(26,25,23,${lerp(0.55, 0.20, dropP).toFixed(3)})`;
      ctx.font = '700 26px TechMono';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], px + pinW / 2, py + pinH + 64);
    }
  }
  ctx.textAlign = 'left';

  // Crisp negative-space badge inside the opened middle gap once data pins retract!
  if (dropP > 0.45) {
    drawAccentBarText(ctx, 'NO DATA', W / 2, py + pinH / 2, 42, norm(dropP, 0.45, 0.96), {
      bg: '#2A2825',
      fg: C.pureW,
      padX: 26,
      padY: 12,
      track: -42 * 0.04,
    });
  }

  // Top header
  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 42px InterBold';
  drawTight(ctx, 'USB data blocker removes', W / 2, 315, -42 * 0.048, 'center');
  drawAccentBarText(ctx, 'data pins', W / 2, 412, 82, norm(lt, 0.18, 0.65), {
    bg: C.violet,
    padX: 38,
    padY: 14,
    track: -82 * 0.058,
  });

  // Bottom statement
  const safeP = easeOutExpo(norm(lt, 1.62, 2.08));
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (safeP > 0.01) {
    ctx.globalAlpha = safeP;
    ctx.fillStyle = C.violet;
    ctx.font = '800 116px InterExtra';
    drawTight(ctx, '100% Safe', W / 2, 1515 + (1 - safeP) * 32, -116 * 0.064, 'center');
    ctx.fillStyle = C.ink;
    ctx.font = '700 italic 76px SerifBI';
    drawTight(ctx, 'charging.', W / 2 + 128, 1584 + (1 - safeP) * 28, -76 * 0.036, 'center');
  }
  ctx.restore();
  drawHandUnderline(ctx, W / 2 - 225, W / 2 + 225, 1610, norm(lt, 1.92, 2.45), C.violet, 6, false);
}

// ============================================================================
// BIGGER, TIGHTER-TRACKED (-0.062em) WORD-BY-WORD EDITORIAL CAPTIONS
// Exact speech-synced timestamps + Wi-Fi nested serif/sans lockup + AE spring pop!
// ============================================================================
const CAPTION_CHUNKS = [
  // Clip 1 (0.00..9.58s)
  {
    start: 0.06, end: 1.18,
    accent: { kind: 'pointer', ox: -250, oy: 108, rot: -0.65, at: 0.25 },
    rows: [
      [{ w: 'Never', at: 0.06, role: 'hero', size: 148 }, { w: 'plug', at: 0.48, role: 'norm', size: 96 }],
      [{ w: 'your', at: 0.72, role: 'norm', size: 88 }, { w: 'phone', at: 0.90, role: 'norm', size: 92 }],
    ],
  },
  {
    start: 1.18, end: 2.38,
    rows: [
      [{ w: 'directly', at: 1.18, role: 'serifAccent', size: 134 }],
      [{ w: 'into', at: 1.68, role: 'norm', size: 84 }, { w: 'an', at: 1.88, role: 'norm', size: 84 }],
    ],
  },
  {
    start: 2.38, end: 3.55,
    accent: { kind: 'wave', w: 340, oy: 120, at: 2.86 },
    rows: [
      [{ w: 'airport', at: 2.38, role: 'norm', size: 88 }],
      [{ w: 'USB', at: 2.76, role: 'hero', size: 158 }, { w: 'port.', at: 3.12, role: 'norm', size: 112 }],
    ],
  },
  {
    start: 3.84, end: 4.44,
    rows: [
      [{ w: 'Even', at: 3.84, role: 'norm', size: 86 }, { w: 'the', at: 4.06, role: 'norm', size: 86 }],
      [{ w: 'FBI', at: 4.22, role: 'hero', size: 154 }],
    ],
  },
  // (4.45..7.12s: Scene 1 Sunlit Soft-3D FBI Shield)
  {
    start: 7.12, end: 8.56,
    accent: { kind: 'wave', w: 320, oy: 124, at: 7.90 },
    rows: [
      [{ w: 'can', at: 7.12, role: 'norm', size: 82 }, { w: 'secretly', at: 7.36, role: 'serif', size: 108 }],
      [{ w: 'steal', at: 7.82, role: 'hero', size: 154 }, { w: 'your', at: 8.20, role: 'norm', size: 92 }],
    ],
  },
  {
    start: 8.56, end: 9.52,
    rows: [
      [{ w: 'personal', at: 8.56, role: 'norm', size: 92 }],
      [{ w: 'data.', at: 8.98, role: 'hero', size: 158 }],
    ],
  },

  // Clip 2 (9.58..19.17s)
  {
    start: 9.66, end: 11.35,
    accent: { kind: 'pointer', ox: -225, oy: 108, rot: -0.52, at: 10.60 },
    rows: [
      [{ w: 'Here’s', at: 9.66, role: 'norm', size: 82 }, { w: 'how', at: 9.96, role: 'norm', size: 82 }, { w: 'the', at: 10.22, role: 'norm', size: 82 }],
      [{ w: 'trap', at: 10.48, role: 'hero', size: 154 }, { w: 'works.', at: 10.90, role: 'norm', size: 98 }],
    ],
  },
  {
    start: 11.50, end: 13.12,
    rows: [
      [{ w: 'Your', at: 11.50, role: 'norm', size: 82 }, { w: 'charging', at: 11.76, role: 'norm', size: 86 }],
      [{ w: 'cable', at: 12.12, role: 'hero', size: 142 }, { w: 'doesn’t', at: 12.56, role: 'norm', size: 92 }],
    ],
  },
  // (13.15..17.42s: Scene 2 Sunlit Alabaster 3D Cable Board)
  {
    start: 17.44, end: 19.08,
    rows: [
      [{ w: 'straight', at: 17.48, role: 'norm', size: 84 }, { w: 'into', at: 17.90, role: 'norm', size: 84 }, { w: 'your', at: 18.20, role: 'norm', size: 84 }],
      [{ w: 'phone.', at: 18.50, role: 'hero', size: 154 }],
    ],
  },

  // Clip 3 (19.17..28.79s)
  {
    start: 19.22, end: 20.52,
    rows: [
      [{ w: 'Cybercriminals', at: 19.22, role: 'hero', size: 118 }],
      [{ w: 'hide', at: 20.02, role: 'norm', size: 90 }, { w: 'tiny', at: 20.26, role: 'serif', size: 108 }],
    ],
  },
  // Over Scene 3 50/50 Split (cleanly below Mia's chin!)
  {
    start: 20.55, end: 21.74, cy: 1715,
    rows: [
      [{ w: 'hardware', at: 20.62, role: 'norm', size: 78 }],
      [{ w: 'chips', at: 21.06, role: 'hero', size: 138 }],
    ],
  },
  {
    start: 21.76, end: 23.32, cy: 1715,
    rows: [
      [{ w: 'inside', at: 21.78, role: 'norm', size: 78 }, { w: 'public', at: 22.06, role: 'norm', size: 78 }],
      [{ w: 'stations.', at: 22.34, role: 'hero', size: 132 }],
    ],
  },
  {
    start: 23.42, end: 24.96,
    rows: [
      [{ w: 'The', at: 23.46, role: 'norm', size: 80 }, { w: 'second', at: 23.66, role: 'serif', size: 98 }, { w: 'you', at: 23.96, role: 'norm', size: 80 }],
      [{ w: 'plug', at: 24.16, role: 'hero', size: 152 }, { w: 'in', at: 24.52, role: 'hero', size: 152 }],
    ],
  },
  // (25.00..27.10s: Scene 4 Soft-3D Transfer Dial -> Padlock)
  {
    start: 27.12, end: 28.02,
    rows: [
      [{ w: 'and', at: 27.12, role: 'norm', size: 80 }, { w: 'locks', at: 27.30, role: 'norm', size: 88 }, { w: 'or', at: 27.48, role: 'norm', size: 80 }],
      [{ w: 'drains', at: 27.58, role: 'hero', size: 148 }, { w: 'your', at: 27.90, role: 'norm', size: 86 }],
    ],
  },
  {
    start: 28.02, end: 28.76,
    rows: [
      [{ w: 'accounts.', at: 28.06, role: 'hero', size: 148 }],
    ],
  },

  // Clip 4 (28.79..37.75s)
  {
    start: 28.84, end: 30.08,
    rows: [
      [{ w: 'Luckily,', at: 28.84, role: 'serif', size: 102 }],
      [{ w: 'avoiding', at: 29.36, role: 'hero', size: 142 }],
    ],
  },
  {
    start: 30.08, end: 31.18,
    rows: [
      [{ w: 'this', at: 30.08, role: 'norm', size: 82 }, { w: 'is', at: 30.20, role: 'norm', size: 82 }, { w: 'super', at: 30.30, role: 'norm', size: 82 }],
      [{ w: 'easy.', at: 30.48, role: 'hero', size: 154 }],
    ],
  },
  {
    start: 31.30, end: 31.92,
    rows: [
      [{ w: 'Always', at: 31.30, role: 'serifAccent', size: 112 }, { w: 'use', at: 31.56, role: 'norm', size: 86 }, { w: 'your', at: 31.72, role: 'norm', size: 86 }],
    ],
  },
  // (31.95..34.80s: Scene 5 Soft-3D AC Wall Outlet & Adapter)
  {
    start: 34.86, end: 36.22,
    rows: [
      [{ w: 'or', at: 34.92, role: 'norm', size: 84 }, { w: 'carry', at: 35.12, role: 'norm', size: 88 }, { w: 'a', at: 35.44, role: 'norm', size: 84 }],
      [{ w: 'cheap', at: 35.60, role: 'serifAccent', size: 144 }],
    ],
  },
  {
    start: 36.22, end: 37.68,
    rows: [
      [{ w: 'USB', at: 36.24, role: 'norm', size: 92 }, { w: 'data', at: 36.56, role: 'norm', size: 92 }],
      [{ w: 'blocker.', at: 36.86, role: 'hero', size: 148 }],
    ],
  },

  // Clip 5 (37.75..47.29s; 38.05..42.32s is Scene 6 Alabaster 3D 4-Pin Board)
  {
    start: 42.38, end: 43.20,
    rows: [
      [{ w: 'Stay', at: 42.38, role: 'norm', size: 96 }, { w: 'safe.', at: 42.68, role: 'hero', size: 138 }],
    ],
  },
  {
    start: 43.22, end: 44.38,
    rows: [
      [{ w: 'Do', at: 43.22, role: 'norm', size: 84 }, { w: 'you', at: 43.38, role: 'norm', size: 84 }, { w: 'still', at: 43.58, role: 'hero', size: 136 }, { w: 'use', at: 43.92, role: 'norm', size: 84 }],
    ],
  },
  {
    start: 44.38, end: 45.52,
    rows: [
      [{ w: 'public', at: 44.38, role: 'norm', size: 88 }],
      [{ w: 'USB', at: 44.56, role: 'hero', size: 156 }, { w: 'ports?', at: 44.94, role: 'norm', size: 112 }],
    ],
  },
  {
    start: 45.68, end: 47.22,
    accent: { kind: 'pointer', ox: -310, oy: 102, rot: -0.60, at: 46.42 },
    rows: [
      [{ w: 'Let', at: 45.68, role: 'norm', size: 74 }, { w: 'me', at: 45.82, role: 'norm', size: 74 }, { w: 'know', at: 45.96, role: 'norm', size: 74 }, { w: 'in', at: 46.12, role: 'norm', size: 74 }, { w: 'the', at: 46.22, role: 'norm', size: 74 }],
      [{ w: 'comments.', at: 46.32, role: 'hero', size: 144 }],
    ],
  },
];

function wordStyle(tok) {
  // Tight Swiss/Apple display tracking (significantly reduced letter spacing!)
  if (tok.role === 'hero') {
    return {
      font: `800 ${tok.size}px InterExtra`,
      color: C.lavBright,
      track: -tok.size * 0.062,
      isHero: true,
    };
  }
  if (tok.role === 'serifAccent') {
    return {
      font: `700 italic ${tok.size}px SerifBI`,
      color: C.lavBright,
      track: -tok.size * 0.038,
      isHero: true,
    };
  }
  if (tok.role === 'serif') {
    return {
      font: `700 italic ${tok.size}px SerifBI`,
      color: C.pureW,
      track: -tok.size * 0.036,
      isHero: false,
    };
  }
  return {
    font: `700 ${tok.size}px InterBold`,
    color: C.pureW,
    track: -tok.size * 0.052,
    isHero: false,
  };
}

function drawKineticCaption(ctx, chunk, t) {
  const cy = chunk.cy ?? 1235;
  const maxRowW = 948;

  let latestAt = -1;
  for (const row of chunk.rows) {
    for (const tok of row) {
      if (t >= tok.at && tok.at > latestAt) latestAt = tok.at;
    }
  }
  if (latestAt < 0) return;

  const exitP = easeInQuart(norm(t, chunk.end - 0.09, chunk.end));
  const chunkAlpha = 1 - exitP;
  const chunkExitY = -exitP * 22;
  const chunkExitScale = 1 - exitP * 0.03;
  if (chunkAlpha <= 0.01) return;

  const rowMetrics = chunk.rows.map((row) => {
    // Tight natural word spacing matching reduced letter spacing!
    const gapBase = row.length >= 4 ? 16 : 20;
    let totalW = 0;
    let maxH = 0;
    const measured = row.map((tok) => {
      const st = wordStyle(tok);
      ctx.font = st.font;
      const w = measureTight(ctx, tok.w, st.track);
      maxH = Math.max(maxH, tok.size);
      totalW += w;
      return { tok, st, w };
    });
    totalW += Math.max(0, row.length - 1) * gapBase;
    const fit = totalW > maxRowW ? maxRowW / totalW : 1;
    return { measured, totalW: totalW * fit, maxH: maxH * fit, gap: gapBase * fit, fit };
  });

  // Tight vertical editorial nesting (exact Wi-Fi stacked magazine headline feel!)
  const lineGap = -12;
  const blockH = rowMetrics.reduce((a, r) => a + r.maxH, 0) + Math.max(0, rowMetrics.length - 1) * lineGap;
  let curY = cy - blockH / 2 + chunkExitY;

  ctx.save();
  ctx.translate(W / 2, cy);
  ctx.scale(chunkExitScale, chunkExitScale);
  ctx.translate(-W / 2, -cy);

  for (const rm of rowMetrics) {
    const rowCy = curY + rm.maxH / 2;
    let curX = W / 2 - rm.totalW / 2;

    for (const item of rm.measured) {
      const { tok, st, w } = item;
      const scaledW = w * rm.fit;
      const age = t - tok.at;
      if (age >= 0) {
        const sp = springPop(clamp(age / 0.22));
        const sc = lerp(0.78, 1.0, sp);
        const yOff = (1 - easeOutExpo(clamp(age / 0.18))) * 24;
        const fadeIn = clamp(age / 0.05);

        const isCurrent = Math.abs(tok.at - latestAt) < 0.001;
        const sinceNext = isCurrent ? 0 : clamp((t - latestAt) / 0.14);
        const focusAlpha = st.isHero ? 1.0 : lerp(1.0, 0.80, sinceNext);
        const wordAlpha = fadeIn * focusAlpha * chunkAlpha;

        const wx = curX + scaledW / 2;
        const wy = rowCy + yOff;

        // Subtle 2-tap vertical velocity blur on impact frames
        if (age < 0.08 && wordAlpha > 0.08) {
          const vel = (1 - age / 0.08) * 14;
          ctx.save();
          ctx.translate(wx, wy + vel);
          ctx.scale(sc * rm.fit, sc * rm.fit);
          ctx.font = st.font;
          ctx.textBaseline = 'middle';
          ctx.fillStyle = st.color;
          ctx.globalAlpha = wordAlpha * 0.22;
          drawTight(ctx, tok.w, 0, 0, st.track, 'center');
          ctx.restore();
        }

        // Crisp dual-pass cinema shadow (no harsh outline stroke!)
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(sc * rm.fit, sc * rm.fit);
        ctx.font = st.font;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = st.color;
        ctx.globalAlpha = wordAlpha;

        ctx.shadowColor = 'rgba(0,0,0,0.62)';
        ctx.shadowBlur = 34;
        ctx.shadowOffsetY = 10;
        drawTight(ctx, tok.w, 0, 0, st.track, 'center');

        ctx.shadowColor = 'rgba(0,0,0,0.78)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        drawTight(ctx, tok.w, 0, 0, st.track, 'center');
        clearShadow(ctx);
        ctx.restore();
      }
      curX += scaledW + rm.gap;
    }
    curY += rm.maxH + lineGap;
  }

  // Optional delicate Wi-Fi editorial ornament (outlined pointer or wavy underline)
  if (chunk.accent && t >= chunk.accent.at) {
    ctx.save();
    ctx.globalAlpha = chunkAlpha * 0.92;
    const ap = norm(t, chunk.accent.at, chunk.accent.at + 0.32);
    if (chunk.accent.kind === 'pointer') {
      drawOutlinedPointer(ctx, W / 2 + chunk.accent.ox, cy + chunk.accent.oy + chunkExitY, 34, chunk.accent.rot, ap, C.lavBright);
    } else if (chunk.accent.kind === 'wave') {
      drawHandUnderline(ctx, W / 2 - chunk.accent.w / 2, W / 2 + chunk.accent.w / 2, cy + chunk.accent.oy + chunkExitY, ap, C.lavBright, 5, true);
    }
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// SIGNATURE WI-FI TRANSITIONS (Diagonal Light-Wipe, Fluted Louver, Slide-Up)
// ============================================================================
function renderDiagonalLightWipe(ctx, fromC, toC, progress) {
  const p = easeInOutQuart(progress);
  ctx.drawImage(fromC, 0, 0);
  ctx.save();
  const edge = lerp(-260, W + H + 260, p);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(edge, 0);
  ctx.lineTo(edge - H * 0.55, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(toC, 0, 0);
  ctx.restore();

  const seamA = Math.sin(p * Math.PI) * 0.80;
  if (seamA > 0.01) {
    ctx.save();
    ctx.translate(edge - H * 0.275, H * 0.5);
    ctx.rotate(Math.atan2(H, -H * 0.55));
    const g = ctx.createLinearGradient(0, -130, 0, 130);
    g.addColorStop(0, 'rgba(255,252,245,0)');
    g.addColorStop(0.5, `rgba(255,252,245,${seamA.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,252,245,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1500, -130, 3000, 260);
    ctx.restore();
  }
}

function renderFlutedLouverTransition(ctx, fromC, toC, progress) {
  const slats = 28;
  const sw = W / slats;
  ctx.drawImage(fromC, 0, 0);
  for (let i = 0; i < slats; i++) {
    const delay = (i / slats) * 0.40;
    const local = easeInOutQuart(clamp((progress - delay) / 0.60));
    if (local <= 0.01) continue;
    const sx = i * sw;
    const rw = sw * local;
    ctx.drawImage(toC, sx, 0, rw + 0.6, H, sx, 0, rw + 0.6, H);
    const ribA = Math.sin(local * Math.PI) * 0.30;
    if (ribA > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${ribA.toFixed(3)})`;
      ctx.fillRect(sx + rw - 2, 0, 2.5, H);
      ctx.fillStyle = `rgba(15,14,12,${(ribA * 0.8).toFixed(3)})`;
      ctx.fillRect(sx, 0, 1.5, H);
    }
  }
}

function renderSlideUpTransition(ctx, fromC, toC, progress) {
  const p = easeOutExpo(progress);
  ctx.drawImage(fromC, 0, -p * 85);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.38)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = -14;
  ctx.drawImage(toC, 0, lerp(H, 0, p));
  ctx.restore();
}

// ============================================================================
// A-ROLL PRESENTER RENDERER (with subtle axial cuts, handheld breath & scrim)
// ============================================================================
function drawPresenterFrame(ctx, arollCanvas, t) {
  let zoom = 1.0;
  if (t < 0.36) zoom = lerp(1.12, 1.0, easeOutExpo(t / 0.36));
  else if (t >= 2.38 && t < 4.45) zoom = 1.075;
  else if (t >= 7.12 && t < 9.58) zoom = lerp(1.04, 1.08, norm(t, 7.12, 9.58));
  else if (t >= 11.50 && t < 13.15) zoom = 1.06;
  else if (t >= 23.40 && t < 25.00) zoom = lerp(1.01, 1.12, easeOutCubic(norm(t, 23.40, 25.00)));
  else if (t >= 28.79 && t < 31.95) zoom = 1.055;
  else if (t >= 34.80 && t < 38.05) zoom = lerp(1.03, 1.08, norm(t, 34.80, 38.05));
  else if (t >= 43.22) zoom = lerp(1.0, 1.07, easeOutCubic(norm(t, 43.22, 47.29)));

  const driftX = Math.sin(t * 1.32) * 2.5;
  const driftY = Math.cos(t * 1.04) * 2.0;

  ctx.fillStyle = C.obsidian;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 + driftX, H / 2 + driftY);
  ctx.scale(zoom, zoom);
  ctx.drawImage(arollCanvas, -W / 2, -H / 2, W, H);
  ctx.restore();

  // Soft studio lower-third gradient scrim extending cleanly to bottom edge (H = 1920)
  const vig = ctx.createLinearGradient(0, 930, 0, H);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.38, 'rgba(0,0,0,0.44)');
  vig.addColorStop(0.75, 'rgba(0,0,0,0.34)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 930, W, H - 930);

  // Subtle decorative concentric architectural arcs behind Mia on closing CTA (Wi-Fi ending motif!)
  if (t >= 43.22) {
    const a = easeOutCubic(norm(t, 43.22, 43.8)) * 0.10;
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.lineWidth = 1.5;
    for (let r = 340; r <= 760; r += 140) {
      ctx.beginPath();
      ctx.arc(W / 2, 420, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Word-by-word tight-tracked captions on live A-roll
  for (const chunk of CAPTION_CHUNKS) {
    if (t >= chunk.start && t <= chunk.end) {
      drawKineticCaption(ctx, chunk, t);
      break;
    }
  }

  // Bare subtle closing prompt + "MADE BY MIA" footer stamp
  if (t >= 43.40) {
    const a = easeOutCubic(norm(t, 43.40, 43.80));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 16;
    ctx.font = '700 24px TechMono';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    drawTight(ctx, 'YES   ·   NEVER', W / 2, 1440, 4.8, 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.font = '600 20px TechMono';
    drawTight(ctx, 'MADE BY MIA', W / 2, 1790, 5.2, 'center');
    clearShadow(ctx);
    ctx.restore();
  }
}

// Scene schedule with Wi-Fi signature transitions (duration 0.28s each)
const SCENES = [
  { id: 's1', start: 4.45, end: 7.12, inTr: 'diag', outTr: 'louver' },
  { id: 's2', start: 13.15, end: 17.42, inTr: 'slide', outTr: 'diag' },
  { id: 's3', start: 20.55, end: 23.35, inTr: 'louver', outTr: 'slide', hasCaptions: true },
  { id: 's4', start: 25.00, end: 27.10, inTr: 'diag', outTr: 'louver' },
  { id: 's5', start: 31.95, end: 34.80, inTr: 'slide', outTr: 'diag' },
  { id: 's6', start: 38.05, end: 42.32, inTr: 'louver', outTr: 'diag' },
];
const TR_DUR = 0.28;

function drawSceneById(ctx, id, arollCanvas, paper, t) {
  if (id === 's1') renderScene1FBI(ctx, paper, t);
  else if (id === 's2') renderScene2CableBoard(ctx, paper, t);
  else if (id === 's3') {
    renderScene3SplitChip(ctx, arollCanvas, paper, t);
    for (const chunk of CAPTION_CHUNKS) {
      if (t >= chunk.start && t <= chunk.end) {
        drawKineticCaption(ctx, chunk, t);
        break;
      }
    }
  }
  else if (id === 's4') renderScene4TransferLock(ctx, paper, t);
  else if (id === 's5') renderScene5WallOutlet(ctx, paper, t);
  else if (id === 's6') renderScene6DataBlocker(ctx, paper, t);
}

function applyTransition(ctx, kind, fromC, toC, p) {
  if (kind === 'diag') renderDiagonalLightWipe(ctx, fromC, toC, p);
  else if (kind === 'louver') renderFlutedLouverTransition(ctx, fromC, toC, p);
  else renderSlideUpTransition(ctx, fromC, toC, p);
}

// ============================================================================
// STREAMING FFMPEG PIPE (1:1 Native 24fps, zero lag, VBV capped)
// ============================================================================
async function main() {
  const paper = buildPaperBackdrop();
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
  const tStart = Date.now();

  const decoder = spawn('ffmpeg', [
    '-v', 'error', '-i', RAW_VIDEO,
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-vsync', 'passthrough', 'pipe:1',
  ], { stdio: ['ignore', 'pipe', 'inherit'] });

  const encoder = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
    '-i', AUDIO_WAV,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level:v', '4.1',
    '-pix_fmt', 'yuv420p', '-crf', '19', '-maxrate', '4200k', '-bufsize', '8400k',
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

  const mainCanvas = createCanvas(W, H);
  const ctx = mainCanvas.getContext('2d');
  const arollCanvas = createCanvas(W, H);
  const arollCtx = arollCanvas.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  let chunks = [];
  let buffered = 0;
  let frameIdx = 0;

  for await (const chunk of decoder.stdout) {
    chunks.push(chunk);
    buffered += chunk.length;
    while (buffered >= FRAME_BYTES && frameIdx < TOTAL_FRAMES) {
      const combined = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, buffered);
      const frameBuf = combined.subarray(0, FRAME_BYTES);
      const rest = combined.subarray(FRAME_BYTES);
      chunks = rest.length > 0 ? [rest] : [];
      buffered = rest.length;

      const imgData = new ImageData(new Uint8ClampedArray(frameBuf.buffer, frameBuf.byteOffset, FRAME_BYTES), W, H);
      arollCtx.putImageData(imgData, 0, 0);

      const t = frameIdx / FPS;
      const active = SCENES.find((s) => t >= s.start && t < s.end);

      if (!active) {
        drawPresenterFrame(ctx, arollCanvas, t);
      } else if (t < active.start + TR_DUR) {
        // Smooth transition INTO soft-3D scene
        const p = norm(t, active.start, active.start + TR_DUR);
        drawPresenterFrame(ctxA, arollCanvas, t);
        drawSceneById(ctxB, active.id, arollCanvas, paper, t);
        applyTransition(ctx, active.inTr, bufA, bufB, p);
      } else if (t > active.end - TR_DUR) {
        // Smooth transition OUT OF soft-3D scene back to Mia
        const p = norm(t, active.end - TR_DUR, active.end);
        drawSceneById(ctxA, active.id, arollCanvas, paper, t);
        drawPresenterFrame(ctxB, arollCanvas, t);
        applyTransition(ctx, active.outTr, bufA, bufB, p);
      } else {
        drawSceneById(ctx, active.id, arollCanvas, paper, t);
      }

      // Soft optimistic exposure lift on Clip Join 3 (28.79s)
      const dtPivot = Math.abs(t - 691 / FPS);
      if (dtPivot < 0.11) {
        const fp = Math.pow(1 - dtPivot / 0.11, 2.2) * 0.45;
        ctx.fillStyle = `rgba(244,241,235,${fp.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      const outPixels = ctx.getImageData(0, 0, W, H).data;
      const ok = encoder.stdin.write(Buffer.from(outPixels.buffer, outPixels.byteOffset, FRAME_BYTES));
      if (!ok) await waitDrain();

      frameIdx++;
      if (frameIdx % 120 === 0 || frameIdx === TOTAL_FRAMES) {
        const el = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`Rendered ${frameIdx}/${TOTAL_FRAMES} (${Math.round((frameIdx / TOTAL_FRAMES) * 100)}%) in ${el}s [${(frameIdx / Math.max(0.1, (Date.now() - tStart) / 1000)).toFixed(2)} fps]`);
      }
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)));
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`DONE v6 -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${frameIdx} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
