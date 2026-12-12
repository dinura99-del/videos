#!/usr/bin/env node
/**
 * SMART TV SPYING (v3) — PURE 2D FLAT SWISS / APPLE EDITORIAL MOTION GRAPHICS
 * Made by Mia | 1080×1920 @ 24fps | 46.1s (3.83s dead air trimmed)
 *
 * Design System (Zero 3D, Zero Drop Shadows, Zero Glow, Generous Whitespace):
 *   - Pure flat warm ivory paper (#F7F5F0) with whisper-fine paper grain
 *   - Crisp deep charcoal ink (#171716) & warm graphite (#5E5A52 / #948E84)
 *   - Single solid flat accent: Swiss Steel-Blue (#256380 on light paper, #8ACAE8 on A-roll)
 *   - Thin uniform hairlines (#D6D0C4) — NO 3D bevels, NO clay gradients, NO glass sheen, NO ribbons
 *   - Authentic flat modern OLED TV with clean cinema player UI & viewfinder capture brackets
 *   - Uncluttered single-focus diagrams with massive open whitespace
 *   - Bigger, tight-tracked stacked captions positioned HIGHER (y=1135 A-roll, y=1585 split)
 *     in STRICT natural Left-to-Right / Top-to-Bottom reading order.
 */
import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const FRAME_BYTES = W * H * 4;

const RAW_VIDEO = 'tmp_tv/raw_video.mp4';
const AUDIO_WAV = 'tmp_tv/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_smarttv_final.mp4';

// ============================================================================
// PURE FLAT EDITORIAL PALETTE (Zero Gradients, Zero Glow, Zero Shadows)
// ============================================================================
const C = {
  paper: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceAlt: '#ECE8DF',
  rule: '#D6D0C4',
  ruleLight: '#E6E1D7',

  ink: '#171716',
  inkSoft: '#5A564E',
  inkMute: '#8D877D',

  // Single flat primary accent: Editorial Steel-Blue (harmonizes with Mia's slate-blue walls)
  accent: '#256380',
  accentTint: '#E4EEF3',
  accentBorder: '#B7CED9',
  accentMuted: '#C5D8E2',

  // Flat OLED TV interior tones
  tvBezel: '#171716',
  tvBg: '#182026',
  tvSky: '#23313B',
  tvHillFar: '#2D414F',
  tvHillNear: '#1E2C36',
  tvBar: '#2E3A42',

  // A-roll caption colors
  capWhite: '#FFFFFF',
  capDim: 'rgba(255, 255, 255, 0.38)',
  capAccent: '#8ACAE8',

  // Micro indicator only (REC dot & Wi-Fi off slash)
  red: '#C94A3E',
};

// ============================================================================
// FONT REGISTRATION
// ============================================================================
const FONTS = [
  ['node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'InterMed'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemi'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtra'],
];
for (const [fp, name] of FONTS) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, name);
}

const SERIF_PATHS = [
  '/usr/share/fonts/truetype/noto/NotoSerifDisplay-BoldItalic.ttf',
  '/usr/share/fonts/truetype/noto/NotoSerif-BoldItalic.ttf',
  'node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2',
];
let HAS_SERIF = false;
for (const sp of SERIF_PATHS) {
  if (fs.existsSync(sp)) {
    GlobalFonts.registerFromPath(sp, 'SerifItalic');
    HAS_SERIF = sp.includes('Serif');
    break;
  }
}

const MONO_PATHS = [
  '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',
  'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2',
];
for (const mp of MONO_PATHS) {
  if (fs.existsSync(mp)) {
    GlobalFonts.registerFromPath(mp, 'TechMono');
    break;
  }
}

// ============================================================================
// EASING & TYPOGRAPHY HELPERS (Calm Apple/Swiss Deceleration)
// ============================================================================
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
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

// ============================================================================
// FLAT WARM IVORY PAPER BACKDROP (Serene, Open, Zero Busy Noise)
// ============================================================================
function buildFlatPaper() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // Barely-perceptible organic matte paper grain
  const rng = mulberry32(91827);
  const tile = createCanvas(256, 256);
  const gctx = tile.getContext('2d');
  const gd = gctx.createImageData(256, 256);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = 136 + (rng() - 0.5) * 32;
    gd.data[i] = v;
    gd.data[i + 1] = v - 1;
    gd.data[i + 2] = v - 3;
    gd.data[i + 3] = 5;
  }
  gctx.putImageData(gd, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}

/** Quiet Swiss editorial header bar at top with generous margin */
function drawSwissHeader(ctx, num, label, alpha = 1) {
  const mx = 104;
  const y = 196;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = '700 20px TechMono';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.accent;
  drawTight(ctx, num, mx, y, 1.8, 'left');
  ctx.fillStyle = C.inkMute;
  drawTight(ctx, label, W - mx, y, 2.6, 'right');

  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(mx, y + 26, W - mx * 2, 1.5);
  ctx.restore();
}

function drawMonoLabel(ctx, text, cx, cy, size = 19, color = C.inkMute, track = 2.4, align = 'center') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px TechMono`;
  ctx.textBaseline = 'middle';
  drawTight(ctx, text, cx, cy, track, align);
  ctx.restore();
}

/** Clean flat integrated headline on warm ivory paper (strict top-to-bottom order) */
function drawEditorialHeadline(ctx, lines, centerY, lt) {
  const gap = -4;
  const metrics = lines.map((ln) => ({
    ...ln,
    h: ln.kind === 'hero' ? ln.size * 1.02 : ln.size * 1.18,
  }));
  const totalH = metrics.reduce((a, b) => a + b.h, 0) + (metrics.length - 1) * gap;
  let curY = centerY - totalH / 2;

  metrics.forEach((m, idx) => {
    const delay = idx * 0.09;
    const p = easeOutQuart(norm(lt, delay, delay + 0.34));
    const cy = curY + m.h / 2 + (1 - p) * 16;

    ctx.save();
    ctx.globalAlpha = p;
    ctx.textBaseline = 'middle';
    if (m.kind === 'hero') {
      ctx.font = `800 ${m.size}px InterExtra`;
      ctx.fillStyle = m.color || C.accent;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.058, 'center');
    } else if (m.kind === 'serif') {
      ctx.font = HAS_SERIF ? `italic 700 ${m.size}px SerifItalic` : `600 ${m.size}px InterSemi`;
      ctx.fillStyle = m.color || C.inkSoft;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.032, 'center');
    } else {
      ctx.font = `700 ${m.size}px InterBold`;
      ctx.fillStyle = m.color || C.ink;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.048, 'center');
    }
    ctx.restore();

    curY += m.h + gap;
  });
}

// ============================================================================
// FLAT VECTOR ARTWORK — AUTHENTIC SLEEK MODERN OLED TV & CINEMA UI
// ============================================================================
function drawFlatCinemaArtwork(ctx, x, y, w, h, progress = 0.42) {
  // Crisp minimalist widescreen landscape artwork (flat editorial illustration)
  ctx.fillStyle = C.tvSky;
  ctx.fillRect(x, y, w, h);

  // Subtle flat sun/moon disc
  ctx.fillStyle = '#E6DEC8';
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.34, h * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Far mountain ridge (flat vector polygon)
  ctx.fillStyle = C.tvHillFar;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.62);
  ctx.lineTo(x + w * 0.24, y + h * 0.44);
  ctx.lineTo(x + w * 0.48, y + h * 0.59);
  ctx.lineTo(x + w * 0.70, y + h * 0.48);
  ctx.lineTo(x + w, y + h * 0.63);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Near foreground ridge (flat vector polygon)
  ctx.fillStyle = C.tvHillNear;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.74);
  ctx.lineTo(x + w * 0.32, y + h * 0.58);
  ctx.lineTo(x + w * 0.62, y + h * 0.72);
  ctx.lineTo(x + w * 0.88, y + h * 0.60);
  ctx.lineTo(x + w, y + h * 0.68);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Subtle top & bottom cinema UI bars (only when large enough)
  if (w >= 260) {
    // Top-left crisp pill: 4K HDR
    ctx.fillStyle = 'rgba(23, 23, 22, 0.58)';
    ctx.beginPath();
    ctx.roundRect(x + 22, y + 18, 84, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#F7F5F0';
    ctx.font = '700 12px TechMono';
    ctx.textBaseline = 'middle';
    drawTight(ctx, '4K  HDR', x + 64, y + 30, 0.8, 'center');

    // Bottom minimalist player scrubber strip
    const barY = y + h - 28;
    const bx = x + 24;
    const bw = w - 48;
    ctx.fillStyle = 'rgba(247, 245, 240, 0.22)';
    ctx.fillRect(bx, barY, bw, 3.5);
    ctx.fillStyle = '#F7F5F0';
    ctx.fillRect(bx, barY, bw * clamp(progress), 3.5);
    ctx.beginPath();
    ctx.arc(bx + bw * clamp(progress), barY + 1.75, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp timestamp
    ctx.fillStyle = 'rgba(247, 245, 240, 0.72)';
    ctx.font = '600 12px TechMono';
    drawTight(ctx, '14:22', bx, barY - 14, 0.5, 'left');
    drawTight(ctx, '1:52:00', bx + bw, barY - 14, 0.5, 'right');
  }
}

/**
 * Razor-sharp flat modern OLED Smart TV silhouette.
 * Zero 3D bevels, zero heavy drop shadows, authentic sleek proportions!
 */
function drawFlatOLEDTV(ctx, cx, cy, w, h, opts = {}) {
  const {
    scanU = -1,
    flash = 0,
    brackets = false,
    progress = 0.42,
    recDot = true,
    stand = true,
  } = opts;

  const bezel = Math.max(4, Math.round(w * 0.015));
  const rx = cx - w / 2;
  const ry = cy - h / 2;
  const sx = rx + bezel;
  const sy = ry + bezel;
  const sw = w - bezel * 2;
  const sh = h - bezel * 2;

  ctx.save();

  // Ultra-slim flat architectural twin splayed legs (modern LG/Sony OLED silhouette)
  if (stand) {
    const legY = ry + h;
    const legH = Math.max(12, h * 0.105);
    const legInset = w * 0.24;
    const splay = w * 0.045;
    ctx.strokeStyle = C.tvBezel;
    ctx.lineWidth = Math.max(3, w * 0.010);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rx + legInset, legY - 1);
    ctx.lineTo(rx + legInset - splay, legY + legH);
    ctx.moveTo(rx + w - legInset, legY - 1);
    ctx.lineTo(rx + w - legInset + splay, legY + legH);
    ctx.stroke();

    // Whisper-thin flat floor baseline underneath legs
    ctx.fillStyle = C.rule;
    ctx.fillRect(rx - w * 0.05, legY + legH + 2, w * 1.10, 1.5);
  }

  // Flat precision OLED chassis frame
  ctx.fillStyle = C.tvBezel;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, Math.max(5, bezel * 1.1));
  ctx.fill();

  // Inner screen clip
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, Math.max(2, bezel * 0.4));
  ctx.clip();

  drawFlatCinemaArtwork(ctx, sx, sy, sw, sh, progress);

  // Crisp 4-corner camera viewfinder crop brackets when capturing
  if (brackets) {
    const pad = 16;
    const len = 24;
    ctx.strokeStyle = flash > 0.05 ? '#FFFFFF' : 'rgba(247, 245, 240, 0.70)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(sx + pad, sy + pad + len);
    ctx.lineTo(sx + pad, sy + pad);
    ctx.lineTo(sx + pad + len, sy + pad);
    // Top-right
    ctx.moveTo(sx + sw - pad - len, sy + pad);
    ctx.lineTo(sx + sw - pad, sy + pad);
    ctx.lineTo(sx + sw - pad, sy + pad + len);
    // Bottom-left
    ctx.moveTo(sx + pad, sy + sh - pad - len);
    ctx.lineTo(sx + pad, sy + sh - pad);
    ctx.lineTo(sx + pad + len, sy + sh - pad);
    // Bottom-right
    ctx.moveTo(sx + sw - pad - len, sy + sh - pad);
    ctx.lineTo(sx + sw - pad, sy + sh - pad);
    ctx.lineTo(sx + sw - pad, sy + sh - pad - len);
    ctx.stroke();
  }

  // Razor-thin flat horizontal scanner line (ZERO glow!)
  if (scanU >= 0) {
    const lineY = lerp(sy, sy + sh, scanU);
    ctx.fillStyle = 'rgba(138, 202, 232, 0.14)';
    ctx.fillRect(sx, Math.max(sy, lineY - 18), sw, Math.min(18, lineY - sy));
    ctx.fillStyle = '#B8E0F2';
    ctx.fillRect(sx, lineY - 1, sw, 2.2);
  }

  // Crisp flat shutter blink
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(flash * 0.72).toFixed(3)})`;
    ctx.fillRect(sx, sy, sw, sh);
  }
  ctx.restore();

  // Tiny flat LED dot on bottom bezel edge
  if (recDot && w >= 260) {
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.arc(rx + w - bezel * 2.4, ry + h - bezel * 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Clean flat iOS/tvOS toggle switch (zero gradients, zero drop shadow) */
function drawFlatToggle(ctx, cx, cy, w, h, onFrac) {
  const f = clamp(onFrac);
  const r = Math.round(lerp(214, 37, f));
  const g = Math.round(lerp(208, 99, f));
  const b = Math.round(lerp(196, 128, f));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
  ctx.fill();

  const pad = Math.round(h * 0.10);
  const kr = (h - pad * 2) / 2;
  const kx = lerp(-w / 2 + pad + kr, w / 2 - pad - kr, f);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(kx, 0, kr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Crisp flat phone wireframe/filled icon */
function drawFlatPhone(ctx, cx, cy, active = false) {
  const w = 112;
  const h = 188;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = active ? C.accent : C.surface;
  ctx.strokeStyle = active ? C.accent : C.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 20);
  ctx.fill();
  ctx.stroke();

  // Inner screen
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 8, -h / 2 + 12, w - 16, h - 24, 12);
  ctx.fill();

  // Dynamic island pill
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.roundRect(-16, -h / 2 + 20, 32, 5, 2.5);
  ctx.fill();

  // Crisp flat AD block inside phone
  ctx.fillStyle = active ? C.accent : C.surfaceAlt;
  ctx.beginPath();
  ctx.roundRect(-34, -22, 68, 44, 6);
  ctx.fill();

  if (active) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px InterExtra';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AD', 0, 1);
  }

  // Minimal flat feed lines
  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(-34, 34, 68, 6);
  ctx.fillRect(-34, 48, 44, 6);
  ctx.restore();
}

/** Crisp flat laptop icon */
function drawFlatLaptop(ctx, cx, cy, active = false) {
  const w = 204;
  const h = 132;
  ctx.save();
  ctx.translate(cx, cy);

  // Lid
  ctx.fillStyle = active ? C.accent : C.surface;
  ctx.strokeStyle = active ? C.accent : C.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 12);
  ctx.fill();
  ctx.stroke();

  // Inner display
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 6);
  ctx.fill();

  // Flat base deck
  ctx.fillStyle = active ? C.accent : C.ink;
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 22, h / 2 + 2, w + 44, 10, 5);
  ctx.fill();

  // Crisp AD banner on laptop screen
  ctx.fillStyle = active ? C.accent : C.surfaceAlt;
  ctx.beginPath();
  ctx.roundRect(-42, -24, 84, 42, 6);
  ctx.fill();
  if (active) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px InterExtra';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AD', 0, -2);
  }

  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(-58, 28, 116, 6);
  ctx.restore();
}

// ============================================================================
// 8 ULTRA-CLEAN, AIRY FLAT 2D MOTION GRAPHICS SCENES
// ============================================================================

// SCENE 1 (0.00..3.50s) — HOOK: Sleek Flat OLED TV + Orderly 4-Slot Filmstrip
function renderSceneHookTV(ctx, paper, t) {
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '01', 'AUTOMATIC CAPTURE');

  // Synced to shutter clicks in audio_final.wav: 0.48, 1.32, 2.18, 3.02s
  const shots = [0.48, 1.32, 2.18, 3.02];
  let flash = 0;
  let count = 0;
  for (const st of shots) {
    if (t >= st) {
      count++;
      const dt = t - st;
      if (dt < 0.13) flash = Math.max(flash, 1 - dt / 0.13);
    }
  }

  // Orderly horizontal 4-slot flat capture filmstrip (ZERO cluttered floating tilted cards!)
  const slotW = 192;
  const slotH = 108;
  const slotGap = 24;
  const totalW = slotW * 4 + slotGap * 3;
  const startX = (W - totalW) / 2;
  const stripY = 408;

  shots.forEach((st, i) => {
    const sx = startX + i * (slotW + slotGap);
    const captured = t >= st;
    const p = captured ? easeOutQuart(norm(t, st, st + 0.24)) : 0;

    if (!captured) {
      // Quiet empty dashed frame
      ctx.save();
      ctx.strokeStyle = C.rule;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.roundRect(sx, stripY, slotW, slotH, 6);
      ctx.stroke();
      ctx.restore();
      drawMonoLabel(ctx, `0${i + 1}`, sx + slotW / 2, stripY + slotH / 2, 16, C.rule, 1.5);
    } else {
      ctx.save();
      ctx.translate(sx + slotW / 2, stripY + slotH / 2 + (1 - p) * 14);
      ctx.globalAlpha = p;
      ctx.fillStyle = C.surface;
      ctx.strokeStyle = i === count - 1 ? C.accent : C.rule;
      ctx.lineWidth = i === count - 1 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-slotW / 2, -slotH / 2, slotW, slotH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-slotW / 2 + 5, -slotH / 2 + 5, slotW - 10, slotH - 10, 3);
      ctx.clip();
      drawFlatCinemaArtwork(ctx, -slotW / 2 + 5, -slotH / 2 + 5, slotW - 10, slotH - 10, 0.35 + i * 0.08);
      ctx.restore();
      ctx.restore();

      drawMonoLabel(ctx, `IMG_0${i + 1}`, sx + slotW / 2, stripY + slotH + 22, 14, i === count - 1 ? C.accent : C.inkMute, 1.2);
    }
  });

  // Hero Flat OLED Smart TV with massive breathing room!
  const tvIn = easeOutQuart(norm(t, 0, 0.32));
  const scanU = (t * 0.90) % 1;
  ctx.save();
  ctx.globalAlpha = lerp(0.85, 1, tvIn);
  drawFlatOLEDTV(ctx, W / 2, 816 + (1 - tvIn) * 16, 760, 428, {
    scanU,
    flash,
    brackets: true,
    progress: 0.36 + t * 0.04,
    recDot: true,
    stand: true,
  });
  ctx.restore();

  // Minimal flat live counter directly underneath floor line
  const blink = (Math.sin(t * 7) + 1) * 0.5;
  ctx.fillStyle = `rgba(201, 74, 62, ${(0.45 + blink * 0.55).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(W / 2 - 122, 1118, 5, 0, Math.PI * 2);
  ctx.fill();
  drawMonoLabel(ctx, `FRAMES CAPTURED: 0${count}`, W / 2 + 12, 1118, 17, C.inkSoft, 2.0);

  // Airy editorial headline (generous whitespace above & below!)
  drawEditorialHeadline(
    ctx,
    [
      { text: 'Your TV takes', size: 58, kind: 'body' },
      { text: 'screenshots', size: 122, kind: 'hero' },
      { text: 'every few seconds.', size: 60, kind: 'serif' },
    ],
    1390,
    t
  );
}

// SCENE 2 (6.10..9.42s) — DATA SOLD TO ADVERTISERS (Directly on Paper — Zero Bulky Box!)
function renderSceneAdBrokers(ctx, paper, t) {
  const lt = t - 6.10;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '02', 'DATA PIPELINE');

  const cy = 770;
  const xL = 228;
  const xR = W - 228;
  const inP = easeOutQuart(norm(lt, 0, 0.36));

  ctx.save();
  ctx.globalAlpha = inP;

  // Single razor-clean horizontal vector rail with subtle tick marks
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(xL + 132, cy);
  ctx.lineTo(xR - 102, cy);
  ctx.stroke();

  // Animated progress dashes / moving flat screenshot packet (1 crisp packet, zero clutter!)
  const u = (lt * 0.58) % 1;
  const px = lerp(xL + 150, xR - 120, u);
  const edgeA = Math.min(u * 5, (1 - u) * 5, 1);

  ctx.save();
  ctx.globalAlpha = inP * edgeA;
  ctx.fillStyle = C.surface;
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(px - 44, cy - 28, 88, 56, 6);
  ctx.fill();
  ctx.stroke();
  drawFlatCinemaArtwork(ctx, px - 38, cy - 22, 76, 44, 0.45);
  ctx.restore();

  drawMonoLabel(ctx, 'VIEWING DATA  →', W / 2, cy - 66, 17, C.accent, 2.2);

  // Left: Sleek miniature Flat OLED TV
  drawFlatOLEDTV(ctx, xL, cy, 224, 126, {
    scanU: (lt * 0.9) % 1,
    recDot: false,
    stand: true,
    progress: 0.48,
  });
  drawMonoLabel(ctx, 'YOUR TV', xL, cy + 120, 18, C.inkSoft, 2.2);

  // Right: Crisp flat solid steel-blue Advertiser Target circle
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.arc(xR, cy, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(xR, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(xR, cy, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(xR, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();

  drawMonoLabel(ctx, 'ADVERTISERS', xR, cy + 120, 18, C.accent, 2.2);
  ctx.restore();

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Selling your viewing', size: 58, kind: 'body' },
      { text: 'data', size: 132, kind: 'hero' },
      { text: 'behind your back.', size: 60, kind: 'serif' },
    ],
    1375,
    lt
  );
}

// SCENE 3 (11.80..16.65s) — ACR DEFAULT-ON (Authentic Flat Apple/tvOS Settings Row!)
function renderSceneACRToggle(ctx, paper, t) {
  const lt = t - 11.80;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '03', 'AUTOMATIC CONTENT RECOGNITION');

  // Synced to toggle pop SFX at 12.15s (lt = 0.35s)
  const toggleOn = easeInOutQuart(norm(lt, 0.25, 0.72));
  const isOn = toggleOn > 0.5;

  // Big clean ACR monogram above sheet
  ctx.save();
  ctx.fillStyle = C.ink;
  ctx.font = '800 96px InterExtra';
  ctx.textBaseline = 'middle';
  drawTight(ctx, 'ACR', W / 2, 430, -96 * 0.055, 'center');
  ctx.restore();

  // Crisp flat white iOS/tvOS Settings Row Card (thin 1.5px hairline, zero shadow!)
  const bx = 104;
  const by = 560;
  const bw = W - 208;
  const bh = 250;

  ctx.fillStyle = C.surface;
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 22);
  ctx.fill();
  ctx.stroke();

  // Breadcrumb micro header inside sheet
  drawMonoLabel(ctx, 'SETTINGS   /   PRIVACY', bx + 44, by + 48, 16, C.inkMute, 2.0, 'left');
  ctx.fillStyle = isOn ? C.accentTint : C.surfaceAlt;
  ctx.beginPath();
  ctx.roundRect(bx + bw - 204, by + 30, 160, 36, 18);
  ctx.fill();
  drawMonoLabel(ctx, isOn ? 'DEFAULT: ON' : 'SETUP', bx + bw - 124, by + 48, 14, isOn ? C.accent : C.inkSoft, 1.4);

  // Thin 1px horizontal divider
  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(bx + 44, by + 84, bw - 88, 1.5);

  // Settings row text (left) + clean flat toggle (right)
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '700 34px InterBold';
  drawTight(ctx, 'Content Recognition', bx + 44, by + 150, -34 * 0.035, 'left');
  ctx.fillStyle = C.inkMute;
  ctx.font = '500 24px InterMed';
  drawTight(ctx, 'Identify shows, ads & HDMI inputs', bx + 44, by + 194, -24 * 0.02, 'left');
  ctx.restore();

  drawFlatToggle(ctx, bx + bw - 118, by + 168, 148, 82, toggleOn);

  // Ultra-clean minimalist adoption bar below (lots of breathing room!)
  const barY = 934;
  const barP = easeOutExpo(norm(lt, 1.25, 2.35));
  drawMonoLabel(ctx, 'SMART TVS WITH ACR ENABLED', bx, barY - 28, 16, C.inkMute, 1.9, 'left');
  drawMonoLabel(ctx, `${Math.round(92 * barP)}%`, bx + bw, barY - 28, 18, C.accent, 1.2, 'right');

  ctx.fillStyle = C.ruleLight;
  ctx.beginPath();
  ctx.roundRect(bx, barY, bw, 8, 4);
  ctx.fill();
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.roundRect(bx, barY, bw * 0.92 * barP, 8, 4);
  ctx.fill();

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Turned on', size: 58, kind: 'body' },
      { text: 'by default', size: 120, kind: 'hero' },
      { text: 'inside almost every TV.', size: 58, kind: 'serif' },
    ],
    1375,
    lt
  );
}

// SCENE 4 (19.25..25.54s) — 50/50 FLAT SPLIT-SCREEN (Orthogonal Bus Line, Zero Overlap!)
function renderSceneSourcesSplit(ctx, arollCanvas, paper, t) {
  const lt = t - 19.25;
  const splitY = 890;

  // Bottom pane: Live Mia framed comfortably higher so captions sit higher & clear of her face!
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, splitY, W, H - splitY);
  ctx.clip();
  const z = lerp(1.04, 1.09, lt / 6.29);
  const paneH = H - splitY;
  const dRatio = W / paneH;
  const sh = (W / dRatio) / z;
  const sw = W / z;
  const sx = (W - sw) / 2;
  const sy = clamp((H - sh) * 0.40, 0, H - sh);
  ctx.drawImage(arollCanvas, sx, sy, sw, sh, 0, splitY, W, paneH);

  // Seamless lower gradient scrim extending all the way to H = 1920
  const scrim = ctx.createLinearGradient(0, splitY + 380, 0, H);
  scrim.addColorStop(0, 'rgba(12, 14, 16, 0)');
  scrim.addColorStop(0.45, 'rgba(12, 14, 16, 0.48)');
  scrim.addColorStop(1, 'rgba(12, 14, 16, 0.78)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, splitY + 380, W, H - (splitY + 380));
  ctx.restore();

  // Top pane: Pure flat ivory paper with 3 crisp flat tiles & straight Swiss bus line!
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  ctx.drawImage(paper, 0, 0);

  drawMonoLabel(ctx, '04   ·   EVERY INPUT TRACKED', W / 2, 198, 19, C.inkMute, 2.8);

  // Synced to audio pops: 20.10s (lt 0.85), 21.85s (lt 2.60), 23.60s (lt 4.35)
  const items = [
    { num: '01', label: 'STREAMING', at: 0.80, x: 224, kind: 'play' },
    { num: '02', label: 'LIVE CABLE', at: 2.55, x: 540, kind: 'cable' },
    { num: '03', label: 'HDMI GAMES', at: 4.30, x: 856, kind: 'game' },
  ];

  const iy = 448;
  const busY = 694;

  // Clean straight horizontal bus bar connecting the 3 vertical stems (no messy curves!)
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(224, busY);
  ctx.lineTo(856, busY);
  ctx.moveTo(540, busY);
  ctx.lineTo(540, 744);
  ctx.stroke();

  for (const it of items) {
    const active = lt >= it.at;
    const p = active ? easeOutQuart(norm(lt, it.at, it.at + 0.25)) : 0;

    // Straight vertical stem starting cleanly BELOW the label
    ctx.strokeStyle = active ? C.accent : C.rule;
    ctx.lineWidth = active ? 2.5 : 2;
    ctx.beginPath();
    ctx.moveTo(it.x, iy + 156);
    ctx.lineTo(it.x, busY);
    ctx.stroke();

    // Small active dot at bus junction
    if (active) {
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.arc(it.x, busY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp flat square icon tile (zero shadow, zero gradient!)
    ctx.save();
    ctx.translate(it.x, iy - p * 6);
    ctx.fillStyle = active ? C.accent : C.surface;
    ctx.strokeStyle = active ? C.accent : C.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-88, -88, 176, 176, 24);
    ctx.fill();
    ctx.stroke();

    const col = active ? '#FFFFFF' : C.ink;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;

    if (it.kind === 'play') {
      ctx.beginPath();
      ctx.moveTo(-20, -30);
      ctx.lineTo(32, 0);
      ctx.lineTo(-20, 30);
      ctx.closePath();
      ctx.fill();
    } else if (it.kind === 'cable') {
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 12, 40, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 12, 22, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 22, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(-44, -22, 88, 44, 20);
      ctx.fill();
      ctx.fillStyle = active ? C.accent : C.surface;
      ctx.fillRect(-29, -3.5, 18, 7);
      ctx.fillRect(-23.5, -9, 7, 18);
      ctx.beginPath();
      ctx.arc(18, -5.5, 4.8, 0, Math.PI * 2);
      ctx.arc(28, 5.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawMonoLabel(ctx, it.label, it.x, iy + 126, 17, active ? C.accent : C.inkMute, 1.8);
  }

  // Quiet flat status tag at bottom of bus
  ctx.fillStyle = C.accentTint;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 122, 748, 244, 42, 21);
  ctx.fill();
  drawMonoLabel(ctx, 'ALL SCANNED', W / 2, 769, 16, C.accent, 2.2);
  ctx.restore();

  // Razor-thin flat divider seam
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, splitY - 1, W, 2);
}

// SCENE 5 (25.54..28.42s) — FLAT PIXEL MATRIX SCANNER (Crisp Geometric Grid!)
function renderScenePixelScan(ctx, paper, t) {
  const lt = t - 25.54;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '05', 'FRAME FINGERPRINTING');

  const fw = 840;
  const fh = 480;
  const fx = (W - fw) / 2;
  const fy = 492;

  // Sleek thin flat TV outline frame (zero puffy bezel!)
  ctx.fillStyle = C.surface;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 12);
  ctx.fill();
  ctx.stroke();

  const cols = 12;
  const rows = 7;
  const pad = 34;
  const gap = 8;
  const cw = (fw - pad * 2 - (cols - 1) * gap) / cols;
  const ch = (fh - pad * 2 - (rows - 1) * gap) / rows;
  const scanX = lerp(fx + pad - 20, fx + fw - pad + 20, easeInOutCubic(norm(lt, 0.12, 2.45)));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = fx + pad + c * (cw + gap);
      const cy = fy + pad + r * (ch + gap);
      const mid = cx + cw / 2;
      const active = Math.abs(mid - scanX) < 58;
      const done = mid < scanX;
      ctx.fillStyle = active ? C.accent : done ? C.accentMuted : C.surfaceAlt;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 3);
      ctx.fill();
    }
  }

  // Razor-thin flat vertical sweep rule (zero glow!)
  if (scanX >= fx + 12 && scanX <= fx + fw - 12) {
    ctx.fillStyle = C.ink;
    ctx.fillRect(scanX - 1.5, fy + 16, 3, fh - 32);
  }

  const pxCount = Math.round(lerp(0, 2073600, easeOutCubic(norm(lt, 0.12, 2.35))));
  drawMonoLabel(ctx, `${pxCount.toLocaleString()} PX   ·   1920 × 1080`, W / 2, fy + fh + 58, 19, C.accent, 2.0);

  drawEditorialHeadline(
    ctx,
    [
      { text: 'The TV scans every', size: 58, kind: 'body' },
      { text: 'pixel', size: 132, kind: 'hero' },
      { text: 'on your screen.', size: 60, kind: 'serif' },
    ],
    1375,
    lt
  );
}

// SCENE 6 (28.42..32.50s) — CROSS-DEVICE AD TARGETING (Clean Orthogonal Tree!)
function renderSceneCrossDevice(ctx, paper, t) {
  const lt = t - 28.42;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '06', 'CROSS-DEVICE PROFILE');

  // Synced to audio pops: 29.80s (lt 1.38s), 30.80s (lt 2.38s)
  const phoneOn = lt >= 1.35;
  const laptopOn = lt >= 2.32;

  const tvX = W / 2;
  const tvY = 516;
  const splitBarY = 738;
  const pX = 304;
  const lX = 762;
  const devY = 936;

  // Clean Swiss orthogonal step connectors (no droopy overlapping curves!)
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'square';

  // Vertical trunk from TV stand down to horizontal bar
  ctx.strokeStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(tvX, tvY + 122);
  ctx.lineTo(tvX, splitBarY);
  ctx.stroke();

  // Left branch -> Phone
  ctx.strokeStyle = phoneOn ? C.accent : C.rule;
  ctx.lineWidth = phoneOn ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tvX, splitBarY);
  ctx.lineTo(pX, splitBarY);
  ctx.lineTo(pX, devY - 110);
  ctx.stroke();

  // Right branch -> Laptop
  ctx.strokeStyle = laptopOn ? C.accent : C.rule;
  ctx.lineWidth = laptopOn ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tvX, splitBarY);
  ctx.lineTo(lX, splitBarY);
  ctx.lineTo(lX, devY - 82);
  ctx.stroke();

  // Subtle junction node
  ctx.fillStyle = phoneOn || laptopOn ? C.accent : C.ink;
  ctx.beginPath();
  ctx.arc(tvX, splitBarY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  drawFlatOLEDTV(ctx, tvX, tvY, 316, 178, {
    scanU: (lt * 0.85) % 1,
    recDot: true,
    stand: true,
    progress: 0.56,
  });

  drawFlatPhone(ctx, pX, devY, phoneOn);
  drawFlatLaptop(ctx, lX, devY + 18, laptopOn);

  drawMonoLabel(ctx, 'YOUR PHONE', pX, devY + 132, 18, phoneOn ? C.accent : C.inkMute, 2.0);
  drawMonoLabel(ctx, 'YOUR LAPTOP', lX, devY + 132, 18, laptopOn ? C.accent : C.inkMute, 2.0);

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Target ads across your', size: 56, kind: 'body' },
      { text: 'phone & laptop.', size: 102, kind: 'hero' },
    ],
    1385,
    lt
  );
}

// SCENE 7 (34.55..37.71s) — FIX #1: PRIVACY SETTING OFF (Minimal Flat Sheet!)
function renderScenePrivacyOff(ctx, paper, t) {
  const lt = t - 34.55;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '07', 'HOW TO STOP IT  ·  FIX 01');

  // Synced to Privacy OFF chime at 35.65s (lt = 1.10s)
  const offP = easeInOutQuart(norm(lt, 0.90, 1.44));
  const isOff = offP > 0.55;

  const bx = 104;
  const by = 540;
  const bw = W - 208;
  const bh = 308;

  // Flat white settings sheet (1.5px hairline border, zero shadow!)
  ctx.fillStyle = C.surface;
  ctx.strokeStyle = isOff ? C.accentBorder : C.rule;
  ctx.lineWidth = isOff ? 2 : 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 22);
  ctx.fill();
  ctx.stroke();

  drawMonoLabel(ctx, 'TV SETTINGS   /   PRIVACY', bx + 44, by + 50, 16, C.inkMute, 2.0, 'left');
  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(bx + 44, by + 84, bw - 88, 1.5);

  // Clean horizontal row: Viewing Info Services + Flat Toggle sliding OFF
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '700 34px InterBold';
  drawTight(ctx, 'Viewing Info Services', bx + 44, by + 150, -34 * 0.035, 'left');
  ctx.fillStyle = C.inkMute;
  ctx.font = '500 24px InterMed';
  drawTight(ctx, 'Automatic Content Recognition', bx + 44, by + 194, -24 * 0.02, 'left');
  ctx.restore();

  drawFlatToggle(ctx, bx + bw - 118, by + 168, 148, 82, 1 - offP);

  // Subtle status footer inside sheet
  ctx.fillStyle = isOff ? C.accentTint : C.surfaceAlt;
  ctx.beginPath();
  ctx.roundRect(bx + 44, by + 236, bw - 88, 44, 10);
  ctx.fill();
  drawMonoLabel(
    ctx,
    isOff ? '✓   DISABLED  ·  TRACKING OFF' : '●   ACTIVE  ·  CAPTURING SCREEN',
    W / 2,
    by + 258,
    16,
    isOff ? C.accent : C.inkSoft,
    1.8
  );

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Disable', size: 58, kind: 'body' },
      { text: 'viewing info', size: 118, kind: 'hero' },
      { text: 'in privacy settings.', size: 58, kind: 'serif' },
    ],
    1360,
    lt
  );
}

// SCENE 8 (39.45..43.12s) — FIX #2: DISCONNECT WI-FI + USE STREAMING STICK
function renderSceneStreamingStick(ctx, paper, t) {
  const lt = t - 39.45;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '08', 'EVEN SIMPLER  ·  FIX 02');

  // Synced to streaming stick chime at 41.20s (lt = 1.75s)
  const slashP = easeOutExpo(norm(lt, 0.32, 0.86));
  const stickIn = easeOutQuart(norm(lt, 1.48, 2.02));

  const cy = 740;
  const lx = 304;
  const rx = W - 304;
  const rad = 122;

  // Left: Crisp flat white circle with Wi-Fi arcs + sharp vermilion slash
  ctx.save();
  ctx.translate(lx, cy);
  ctx.fillStyle = C.surface;
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const wAlpha = lerp(1, 0.28, slashP);
  ctx.strokeStyle = `rgba(23, 23, 22, ${wAlpha.toFixed(3)})`;
  ctx.fillStyle = `rgba(23, 23, 22, ${wAlpha.toFixed(3)})`;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 26, 62, Math.PI * 1.20, Math.PI * 1.80);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 26, 36, Math.PI * 1.20, Math.PI * 1.80);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 34, 9, 0, Math.PI * 2);
  ctx.fill();

  if (slashP > 0.01) {
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-58, 58);
    ctx.lineTo(lerp(-58, 58, slashP), lerp(58, -58, slashP));
    ctx.stroke();
  }
  ctx.restore();
  drawMonoLabel(ctx, '01  TV WI-FI OFF', lx, cy + rad + 48, 17, C.inkSoft, 1.8);

  // Wide minimal arrow between circles
  ctx.strokeStyle = C.inkMute;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 36, cy);
  ctx.lineTo(W / 2 + 36, cy);
  ctx.lineTo(W / 2 + 20, cy - 14);
  ctx.moveTo(W / 2 + 36, cy);
  ctx.lineTo(W / 2 + 20, cy + 14);
  ctx.stroke();

  // Right: Crisp solid steel-blue circle with flat minimalist HDMI Streaming Stick
  ctx.save();
  ctx.translate(rx, cy + (1 - stickIn) * 22);
  ctx.globalAlpha = lerp(0.15, 1, stickIn);
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fill();

  // HDMI metallic connector tab (flat light rectangle)
  ctx.fillStyle = '#D9E5EC';
  ctx.beginPath();
  ctx.roundRect(-18, -74, 36, 24, 4);
  ctx.fill();

  // Stick body (pure crisp white flat capsule)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-38, -52, 76, 122, 16);
  ctx.fill();

  // Minimal steel-blue play triangle carved on stick
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.lineTo(18, 9);
  ctx.lineTo(-10, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  drawMonoLabel(ctx, '02  STREAMING STICK', rx, cy + rad + 48, 17, C.accent, 1.8);

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Disconnect Wi-Fi,', size: 58, kind: 'body' },
      { text: 'use a stick.', size: 120, kind: 'hero' },
    ],
    1375,
    lt
  );
}

// ============================================================================
// HIGHER, BIGGER, TIGHT-TRACKED STACKED CAPTIONS (A-ROLL & 50/50 SPLIT ONLY!)
// - Moved HIGHER UP as requested: y = 1135 on A-roll, y = 1585 on 50/50 split!
// - STRICT natural Left-to-Right / Top-to-Bottom spoken word order
// - Tight tracking: -0.062em hero / -0.052em body / -0.036em serif italic
// ============================================================================
const AROLL_CAPTIONS = [
  // A-roll #1: 3.50..6.10s
  {
    start: 3.42, end: 4.35, y: 1135,
    lines: [
      { kind: 'body', size: 88, words: [{ w: 'every', at: 3.10 }, { w: 'few', at: 3.44 }] },
      { kind: 'hero', size: 146, words: [{ w: 'seconds,', at: 3.72 }] },
    ],
  },
  {
    start: 4.35, end: 6.08, y: 1135,
    lines: [
      { kind: 'body', size: 84, words: [{ w: 'and', at: 4.35 }] },
      { kind: 'hero', size: 146, words: [{ w: 'selling', at: 4.62 }] },
      { kind: 'body', size: 82, words: [{ w: 'that', at: 5.08 }, { w: 'exact', at: 5.34 }, { w: 'viewing', at: 5.72 }] },
    ],
  },

  // A-roll #2: 9.42..11.80s
  {
    start: 9.44, end: 11.78, y: 1135,
    lines: [
      { kind: 'body', size: 84, words: [{ w: 'It’s', at: 9.44 }, { w: 'called', at: 9.86 }] },
      { kind: 'hero', size: 136, words: [{ w: 'Automatic', at: 10.22 }] },
      { kind: 'serif', size: 100, words: [{ w: 'Content', at: 11.15 }] },
    ],
  },

  // A-roll #3: 16.65..19.25s
  {
    start: 16.72, end: 19.18, y: 1135,
    lines: [
      { kind: 'body', size: 86, words: [{ w: 'Here', at: 16.82 }, { w: 'is', at: 17.20 }, { w: 'what', at: 17.44 }, { w: 'it', at: 17.78 }] },
      { kind: 'hero', size: 152, words: [{ w: 'tracks.', at: 18.02 }] },
    ],
  },

  // 50/50 Split-Screen: 19.25..25.54s (HIGHER at y=1585, clear below Mia's chin!)
  {
    start: 19.30, end: 21.14, y: 1585,
    lines: [
      { kind: 'body', size: 66, words: [{ w: 'Whether', at: 19.30 }, { w: 'you’re', at: 19.68 }, { w: 'streaming', at: 19.98 }] },
      { kind: 'hero', size: 114, words: [{ w: 'Netflix,', at: 20.42 }] },
    ],
  },
  {
    start: 21.20, end: 22.86, y: 1585,
    lines: [
      { kind: 'body', size: 66, words: [{ w: 'watching', at: 21.22 }] },
      { kind: 'hero', size: 114, words: [{ w: 'live', at: 21.74 }, { w: 'cable,', at: 22.10 }] },
    ],
  },
  {
    start: 22.92, end: 25.48, y: 1585,
    lines: [
      { kind: 'body', size: 64, words: [{ w: 'or', at: 22.92 }, { w: 'playing', at: 23.14 }, { w: 'games', at: 23.58 }] },
      { kind: 'hero', size: 114, words: [{ w: 'via', at: 24.08 }, { w: 'HDMI,', at: 24.48 }] },
    ],
  },

  // A-roll #4: 32.50..34.55s
  {
    start: 32.54, end: 34.52, y: 1135,
    lines: [
      { kind: 'hero', size: 144, words: [{ w: 'To', at: 32.54 }, { w: 'stop', at: 32.78 }, { w: 'it,', at: 33.10 }] },
      { kind: 'body', size: 84, words: [{ w: 'open', at: 33.42 }, { w: 'your', at: 33.80 }, { w: 'TV', at: 34.06 }] },
    ],
  },

  // A-roll #5: 37.71..39.45s
  {
    start: 37.76, end: 39.42, y: 1135,
    lines: [
      { kind: 'body', size: 86, words: [{ w: 'Or', at: 37.76 }, { w: 'even', at: 38.04 }] },
      { kind: 'hero', size: 148, words: [{ w: 'simpler,', at: 38.42 }] },
    ],
  },

  // A-roll #6 (Closing CTA): 43.12..46.12s
  {
    start: 43.16, end: 45.04, y: 1125,
    lines: [
      { kind: 'body', size: 84, words: [{ w: 'Did', at: 43.16 }, { w: 'you', at: 43.40 }, { w: 'know', at: 43.62 }] },
      { kind: 'body', size: 84, words: [{ w: 'your', at: 43.92 }, { w: 'TV', at: 44.14 }] },
      { kind: 'hero', size: 140, words: [{ w: 'tracks', at: 44.42 }, { w: 'you?', at: 44.76 }] },
    ],
  },
  {
    start: 45.08, end: 46.16, y: 1135,
    lines: [
      { kind: 'body', size: 86, words: [{ w: 'Let', at: 45.10 }, { w: 'me', at: 45.28 }, { w: 'know', at: 45.46 }] },
      { kind: 'hero', size: 148, words: [{ w: 'below.', at: 45.72 }] },
    ],
  },
];

function drawStackedCaption(ctx, cap, t, extraAlpha = 1) {
  const inA = clamp((t - cap.start) / 0.09);
  const outA = 1 - clamp((t - (cap.end - 0.07)) / 0.07);
  const alpha = inA * outA * extraAlpha;
  if (alpha <= 0.01) return;

  const lineGap = -10;
  const prepared = cap.lines.map((ln) => {
    const isHero = ln.kind === 'hero';
    const isSerif = ln.kind === 'serif';
    const font = isHero
      ? `800 ${ln.size}px InterExtra`
      : isSerif && HAS_SERIF
        ? `italic 700 ${ln.size}px SerifItalic`
        : `700 ${ln.size}px InterBold`;
    const track = isHero
      ? -ln.size * 0.062
      : isSerif
        ? -ln.size * 0.036
        : -ln.size * 0.052;
    const wordGap = Math.round(ln.size * (isHero ? 0.21 : 0.24));
    ctx.font = font;
    const widths = ln.words.map((wd) => measureTight(ctx, wd.w, track));
    const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, widths.length - 1) * wordGap;
    const lineH = ln.size * (isHero ? 0.98 : 1.06);
    return { ...ln, isHero, isSerif, font, track, wordGap, widths, totalW, lineH };
  });

  const maxSafeW = 944;
  const widest = Math.max(...prepared.map((p) => p.totalW));
  const fitScale = widest > maxSafeW ? maxSafeW / widest : 1;

  const totalH = prepared.reduce((a, b) => a + b.lineH, 0) + Math.max(0, prepared.length - 1) * lineGap;
  let curY = -totalH / 2;

  ctx.save();
  ctx.translate(W / 2, cap.y);
  ctx.scale(fitScale, fitScale);
  ctx.textBaseline = 'middle';

  for (const ln of prepared) {
    ctx.font = ln.font;
    const cy = curY + ln.lineH / 2;
    let x = -ln.totalW / 2;

    for (let i = 0; i < ln.words.length; i++) {
      const wd = ln.words[i];
      const ww = ln.widths[i];
      const spoken = t >= wd.at;
      const age = Math.max(0, t - wd.at);
      const sc = spoken ? 1 + 0.034 * Math.exp(-age * 16) : 1.0;
      const color = !spoken
        ? C.capDim
        : ln.isHero
          ? C.capAccent
          : C.capWhite;

      ctx.save();
      ctx.translate(x + ww / 2, cy);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;

      // Crisp, subtle legibility shadow (zero glow, zero heavy drop!)
      ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = color;
      drawTight(ctx, wd.w, 0, 0, ln.track, 'center');

      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.5;
      drawTight(ctx, wd.w, 0, 0, ln.track, 'center');
      clearShadow(ctx);
      ctx.restore();

      x += ww + ln.wordGap;
    }

    curY += ln.lineH + lineGap;
  }

  ctx.restore();
}

// ============================================================================
// LIVE A-ROLL PRESENTER RENDERER (Seamless Scrim Starting Higher for y=1135)
// ============================================================================
function drawPresenterFrame(ctx, arollCanvas, t) {
  let zoom = 1.0;
  if (t >= 3.50 && t < 6.10) zoom = lerp(1.01, 1.06, norm(t, 3.50, 6.10));
  else if (t >= 9.42 && t < 11.80) zoom = 1.06;
  else if (t >= 16.65 && t < 19.25) zoom = lerp(1.02, 1.07, norm(t, 16.65, 19.25));
  else if (t >= 32.50 && t < 34.55) zoom = 1.07;
  else if (t >= 37.71 && t < 39.45) zoom = 1.05;
  else if (t >= 43.12 && t < 45.08) zoom = lerp(1.02, 1.06, norm(t, 43.12, 45.08));
  else if (t >= 45.08) zoom = 1.10;

  ctx.fillStyle = '#12171A';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.drawImage(arollCanvas, -W / 2, -H / 2, W, H);
  ctx.restore();

  // Seamless lower gradient scrim extending ALL the way to H = 1920 (higher soft band for y=1135 captions!)
  const scrim = ctx.createLinearGradient(0, 820, 0, H);
  scrim.addColorStop(0, 'rgba(10, 13, 16, 0)');
  scrim.addColorStop(0.28, 'rgba(10, 13, 16, 0.34)');
  scrim.addColorStop(0.62, 'rgba(10, 13, 16, 0.46)');
  scrim.addColorStop(1, 'rgba(10, 13, 16, 0.68)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 820, W, H - 820);

  if (t >= 43.25) {
    const a = easeOutCubic(norm(t, 43.25, 43.65));
    ctx.save();
    ctx.globalAlpha = a;
    drawMonoLabel(ctx, 'YES   ·   NO', W / 2, 1358, 21, 'rgba(255,255,255,0.78)', 5.2);
    drawMonoLabel(ctx, 'MADE BY MIA', W / 2, 1740, 18, 'rgba(255,255,255,0.44)', 5.4);
    ctx.restore();
  }
}

// ============================================================================
// SCENE SCHEDULE + CLEAN FLAT CROSS-DISSOLVE (0.24s)
// ============================================================================
const SCENES = [
  { id: 'hook',   start: 0.00,  end: 3.50 },
  { id: 'ads',    start: 6.10,  end: 9.42 },
  { id: 'acr',    start: 11.80, end: 16.65 },
  { id: 'split',  start: 19.25, end: 25.54 },
  { id: 'pixels', start: 25.54, end: 28.42 },
  { id: 'cross',  start: 28.42, end: 32.50 },
  { id: 'priv',   start: 34.55, end: 37.71 },
  { id: 'stick',  start: 39.45, end: 43.12 },
];
const TR = 0.24;

function isFullLightScene(id) {
  return id !== null && id !== 'split';
}

function renderLayer(ctx, id, arollCanvas, paper, t) {
  if (!id) drawPresenterFrame(ctx, arollCanvas, t);
  else if (id === 'hook') renderSceneHookTV(ctx, paper, t);
  else if (id === 'ads') renderSceneAdBrokers(ctx, paper, t);
  else if (id === 'acr') renderSceneACRToggle(ctx, paper, t);
  else if (id === 'split') renderSceneSourcesSplit(ctx, arollCanvas, paper, t);
  else if (id === 'pixels') renderScenePixelScan(ctx, paper, t);
  else if (id === 'cross') renderSceneCrossDevice(ctx, paper, t);
  else if (id === 'priv') renderScenePrivacyOff(ctx, paper, t);
  else if (id === 'stick') renderSceneStreamingStick(ctx, paper, t);
}

function sceneIdAt(t) {
  const s = SCENES.find((sc) => t >= sc.start && t < sc.end);
  return s ? s.id : null;
}

/** Crisp calm flat cross-dissolve (zero flash, zero disorienting zoom!) */
function drawFlatDissolve(ctx, fromC, toC, pRaw) {
  const p = easeInOutCubic(pRaw);
  ctx.drawImage(fromC, 0, 0);
  ctx.save();
  ctx.globalAlpha = p;
  ctx.drawImage(toC, 0, 0);
  ctx.restore();
}

// ============================================================================
// STREAMING FFMPEG PIPE (Native 24fps, -vsync passthrough, VBV capped)
// ============================================================================
async function main() {
  const paper = buildFlatPaper();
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

  const mainC = createCanvas(W, H);
  const ctx = mainC.getContext('2d');
  const arollC = createCanvas(W, H);
  const arollCtx = arollC.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  const boundaries = Array.from(
    new Set(SCENES.flatMap((s) => [s.start, s.end]).filter((b) => b > 0.05))
  ).sort((a, b) => a - b);

  let chunks = [];
  let buffered = 0;
  let frameIdx = 0;

  for await (const chunk of decoder.stdout) {
    chunks.push(chunk);
    buffered += chunk.length;
    while (buffered >= FRAME_BYTES) {
      const combined = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, buffered);
      const frameBuf = combined.subarray(0, FRAME_BYTES);
      const rest = combined.subarray(FRAME_BYTES);
      chunks = rest.length > 0 ? [rest] : [];
      buffered = rest.length;

      const imgData = new ImageData(
        new Uint8ClampedArray(frameBuf.buffer, frameBuf.byteOffset, FRAME_BYTES),
        W,
        H
      );
      arollCtx.putImageData(imgData, 0, 0);

      const t = frameIdx / FPS;
      const bnd = boundaries.find((b) => Math.abs(t - b) < TR / 2);
      let capVisibility = 1.0;

      if (bnd !== undefined) {
        const fromId = sceneIdAt(bnd - 0.02);
        const toId = sceneIdAt(bnd + 0.02);
        if (fromId !== toId) {
          const p = norm(t, bnd - TR / 2, bnd + TR / 2);
          renderLayer(ctxA, fromId, arollC, paper, t);
          renderLayer(ctxB, toId, arollC, paper, t);
          drawFlatDissolve(ctx, bufA, bufB, p);
          capVisibility = lerp(isFullLightScene(fromId) ? 0 : 1, isFullLightScene(toId) ? 0 : 1, easeInOutCubic(p));
        } else {
          renderLayer(ctx, toId, arollC, paper, t);
          capVisibility = isFullLightScene(toId) ? 0 : 1;
        }
      } else {
        const curId = sceneIdAt(t);
        renderLayer(ctx, curId, arollC, paper, t);
        capVisibility = isFullLightScene(curId) ? 0 : 1;
      }

      if (capVisibility > 0.01) {
        for (const cap of AROLL_CAPTIONS) {
          if (t >= cap.start && t <= cap.end) {
            drawStackedCaption(ctx, cap, t, capVisibility);
            break;
          }
        }
      }

      const outPixels = ctx.getImageData(0, 0, W, H).data;
      const ok = encoder.stdin.write(Buffer.from(outPixels.buffer, outPixels.byteOffset, FRAME_BYTES));
      if (!ok) await waitDrain();

      frameIdx++;
      if (frameIdx % 120 === 0) {
        const el = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`Rendered ${frameIdx} frames in ${el}s [${(frameIdx / Math.max(0.1, (Date.now() - tStart) / 1000)).toFixed(2)} fps]`);
      }
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`DONE SmartTV v3 (Flat 2D) -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${frameIdx} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
