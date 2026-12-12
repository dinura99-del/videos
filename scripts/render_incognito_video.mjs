#!/usr/bin/env node
/**
 * INCOGNITO MODE & BROWSER FINGERPRINTING — ADVANCED FLAT KINETIC EDITORIAL (v4)
 * Made by Mia | 1080×1920 @ 24fps | 1,096 frames (45.6667s)
 *
 * Craft Upgrades (After-Effects-Grade Smooth 2D Flat Motion):
 *   - Subtle architectural drafting grid + soft diagonal daylight band on Cool Titanium (#EFF2F7)
 *   - 4 choreographed camera/mask transitions (vertical shutter blinds, directional slide whips,
 *     circular iris wipes, cross-zoom settles) instead of static fades
 *   - Masked kinetic slide-up typography + strikethrough slash + rolling odometers + hash scramble
 *   - Dynamic A-roll accents (Incognito slash badge, viewfinder brackets, circular focus halo,
 *     live 0.04s match timer, Cyber Mint protected badge & underline wipe)
 *   - 100% Pure 2D Flat | 100% Inter Font Family | Zero 3D, Zero card borders, Zero mouse pointers
 */
import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1096;
const FRAME_BYTES = W * H * 4;
const BENCH_ONLY = process.argv.includes('--bench');

const RAW_VIDEO = 'tmp_incognito/raw_video.mp4';
const AUDIO_WAV = 'tmp_incognito/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_incognito_final.mp4';

// ============================================================================
// FRESH HARDWARE / MACHINE COLOR PALETTE
// ============================================================================
const C = {
  bg: '#EFF2F7',
  surface: '#FFFFFF',
  surfaceAlt: '#E2E7F0',
  rule: '#CFD6E3',
  ruleLight: '#DCE2EC',

  ink: '#0F141D',
  inkSoft: '#475467',
  inkMute: '#7F8B9C',

  cobalt: '#1A56DB',
  cobaltTint: '#DCE8FF',
  cobaltDeep: '#123BA0',

  laser: '#D92662',
  laserTint: '#FCE6EE',

  mint: '#0B9D7A',
  mintTint: '#DAF5EC',

  capWhite: '#FFFFFF',
  capDim: 'rgba(255, 255, 255, 0.42)',
  capAccent: '#7CC4FF',
};

// ============================================================================
// 100% INTER FONT FAMILY
// ============================================================================
const INTER_FONTS = [
  ['node_modules/@fontsource/inter/files/inter-latin-300-normal.woff2', 'InterLight'],
  ['node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'InterReg'],
  ['node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'InterMed'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'InterSemi'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'InterBold'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'InterExtra'],
  ['node_modules/@fontsource/inter/files/inter-latin-900-normal.woff2', 'InterBlack'],
];
for (const [fp, name] of INTER_FONTS) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, name);
}

// ============================================================================
// EASING, SPRING & KINETIC TYPOGRAPHY HELPERS
// ============================================================================
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeOutQuint = (x) => 1 - Math.pow(1 - clamp(x), 5);
const easeInOutCubic = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const easeInOutQuart = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};
const easeOutBack = (x, s = 1.45) => {
  const c = clamp(x);
  const t = c - 1;
  return 1 + (s + 1) * t * t * t + s * t * t;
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
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cur, y);
    cur += ctx.measureText(text[i]).width + trackPx;
  }
  ctx.restore();
}

// Clip-masked kinetic slide-up typography (pure After Effects editorial reveal)
function drawMaskedSlide(ctx, text, x, y, trackPx, align, p, bandH = 104) {
  const e = easeOutQuart(p);
  if (e <= 0.005) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y - bandH * 0.56, W, bandH * 1.12);
  ctx.clip();
  ctx.globalAlpha *= clamp(e * 1.6);
  const dy = (1 - e) * bandH * 0.72;
  drawTight(ctx, text, x, y + dy, trackPx, align);
  ctx.restore();
}

// ============================================================================
// COOL TITANIUM ARCHITECTURAL STUDIO CANVAS (Daylight Shaft + Fine Grid)
// ============================================================================
function buildTitaniumCanvas() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // Clean subtle diagonal daylight bands (pure 2D flat studio sheen, zero blur)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.moveTo(-180, 320);
  ctx.lineTo(W + 180, -40);
  ctx.lineTo(W + 180, 290);
  ctx.lineTo(-180, 650);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(-180, 960);
  ctx.lineTo(W + 180, 600);
  ctx.lineTo(W + 180, 760);
  ctx.lineTo(-180, 1120);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Ultra-quiet precision drafting grid (60px spacing + subtle + intersection ticks)
  const step = 60;
  ctx.strokeStyle = 'rgba(207, 214, 227, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 60; x < W; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 60; y < H; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  ctx.fillStyle = 'rgba(127, 139, 156, 0.24)';
  for (let x = 180; x < W; x += 240) {
    for (let y = 240; y < H; y += 240) {
      ctx.fillRect(x - 4, y - 0.75, 8, 1.5);
      ctx.fillRect(x - 0.75, y - 4, 1.5, 8);
    }
  }

  // Subtle matte grain
  const rng = mulberry32(31942);
  const tile = createCanvas(256, 256);
  const gctx = tile.getContext('2d');
  const gd = gctx.createImageData(256, 256);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = 132 + (rng() - 0.5) * 24;
    gd.data[i] = v - 2;
    gd.data[i + 1] = v;
    gd.data[i + 2] = v + 4;
    gd.data[i + 3] = 5;
  }
  gctx.putImageData(gd, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);

  return cv;
}

// ============================================================================
// PURE 2D FLAT MACHINE PRIMITIVES
// ============================================================================
function drawFlatToggle(ctx, cx, cy, w, h, onFrac, onColor = C.mint) {
  const f = clamp(onFrac);
  const offRGB = [207, 214, 227];
  const onRGB =
    onColor === C.laser ? [217, 38, 98] : onColor === C.mint ? [11, 157, 122] : [26, 86, 219];
  const r = Math.round(lerp(offRGB[0], onRGB[0], f));
  const g = Math.round(lerp(offRGB[1], onRGB[1], f));
  const b = Math.round(lerp(offRGB[2], onRGB[2], f));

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

function drawFlatCheckCircle(ctx, cx, cy, r, p, bgCol = C.mint, checkCol = '#FFFFFF') {
  if (p <= 0.02) return;
  const sc = easeOutBack(clamp(p * 1.35), 1.35);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.fillStyle = bgCol;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  const cp = clamp((p - 0.18) / 0.62);
  if (cp > 0.01) {
    ctx.strokeStyle = checkCol;
    ctx.lineWidth = Math.max(3, r * 0.22);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const x0 = -r * 0.42, y0 = r * 0.04;
    const x1 = -r * 0.12, y1 = r * 0.34;
    const x2 = r * 0.44, y2 = -r * 0.28;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    if (cp < 0.4) {
      const u = cp / 0.4;
      ctx.lineTo(lerp(x0, x1, u), lerp(y0, y1, u));
    } else {
      const u = (cp - 0.4) / 0.6;
      ctx.lineTo(x1, y1);
      ctx.lineTo(lerp(x1, x2, u), lerp(y1, y2, u));
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlatIncognitoMark(ctx, cx, cy, scale = 1, col = C.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = col;

  ctx.beginPath();
  ctx.roundRect(-78, -12, 156, 12, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-50, -12);
  ctx.lineTo(-37, -64);
  ctx.quadraticCurveTo(-16, -72, 0, -62);
  ctx.quadraticCurveTo(16, -72, 37, -64);
  ctx.lineTo(50, -12);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = col;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.arc(-34, 34, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34, 34, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 32, 13, Math.PI * 1.12, -Math.PI * 0.12, false);
  ctx.stroke();
  ctx.restore();
}

function drawViewfinderBrackets(ctx, x, y, w, h, len, alpha = 0.34, col = '#FFFFFF') {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'square';
  const corners = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * len, cy);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// 7 ADVANCED PURE FULL-SCREEN 2D FLAT SCENES
// ============================================================================

// SCENE 1 (2.45..4.35s) — FULL-SCREEN COOKIES BLOCKED vs ODOMETER 99% LIVE
function renderSceneCookiesBlockedFull(ctx, bg, t) {
  const lt = t - 2.45;
  ctx.drawImage(bg, 0, 0);

  const iconP = easeOutBack(norm(lt, 0.0, 0.38), 1.35);
  const slashP = easeInOutCubic(norm(lt, 0.08, 0.50));
  const cookieOff = easeInOutQuart(norm(lt, 0.34, 0.86));
  const livePop = easeOutQuart(norm(lt, 0.64, 1.06));
  const countP = easeOutCubic(norm(lt, 0.68, 1.38));
  const pct = Math.round(lerp(12, 99, countP));

  const cx = W / 2;
  const gy = 416;

  // Concentric shockwave ring on slash completion
  const ringU = norm(lt, 0.36, 1.25);
  if (ringU > 0 && ringU < 1) {
    ctx.strokeStyle = `rgba(217, 38, 98, ${(1 - ringU) * 0.42})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, gy, 126 + ringU * 110, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Top circular Incognito emblem with diagonal Signal Magenta strike
  ctx.save();
  ctx.translate(cx, gy);
  ctx.scale(iconP, iconP);
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.arc(0, 0, 126, 0, Math.PI * 2);
  ctx.fill();
  drawFlatIncognitoMark(ctx, 0, 8, 1.0, slashP > 0.45 ? C.inkSoft : C.ink);
  if (slashP > 0.02) {
    ctx.strokeStyle = C.laser;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-88, 84);
    ctx.lineTo(lerp(-88, 88, slashP), lerp(84, -84, slashP));
    ctx.stroke();
  }
  ctx.restore();

  // Masked kinetic slide-up display headlines
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '900 84px InterBlack';
  drawMaskedSlide(ctx, 'Cookies blocked.', cx, 636, -3.4, 'center', norm(lt, 0.04, 0.42), 108);

  ctx.fillStyle = C.laser;
  ctx.font = '900 84px InterBlack';
  drawMaskedSlide(ctx, 'Still trackable.', cx, 728, -3.4, 'center', norm(lt, 0.22, 0.62), 108);
  ctx.restore();

  // Strip #1: Cookies Toggle Snapping OFF
  const s1Enter = easeOutQuart(norm(lt, 0.14, 0.50));
  const bw = W - 136;
  const bx = 68;
  const swY = 860 + (1 - s1Enter) * 24;

  ctx.save();
  ctx.globalAlpha = s1Enter;
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(bx, swY, bw, 224, 34);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '800 42px InterExtra';
  drawTight(ctx, 'Cookies', bx + 48, swY + 86, -1.2, 'left');
  ctx.fillStyle = cookieOff > 0.5 ? C.cobalt : C.inkMute;
  ctx.font = '600 28px InterSemi';
  drawTight(ctx, cookieOff > 0.5 ? 'Blocked in private tab' : 'Blocking...', bx + 48, swY + 144, -0.3, 'left');

  drawFlatToggle(ctx, bx + bw - 132, swY + 112, 168, 92, 1 - cookieOff, C.cobalt);
  ctx.restore();

  // Strip #2: Identity 99% Odometer Live
  const vy = 1124 + (1 - livePop) * 26;
  ctx.save();
  ctx.globalAlpha = livePop;
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(bx, vy, bw, 240, 34);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '800 40px InterExtra';
  drawTight(ctx, 'Device identity', bx + 48, vy + 92, -1.2, 'left');
  ctx.fillStyle = C.laser;
  ctx.font = '600 27px InterSemi';
  drawTight(ctx, 'Tracked without files', bx + 48, vy + 148, -0.3, 'left');

  const popScale = pct >= 99 ? 1 + 0.08 * Math.exp(-Math.max(0, lt - 1.38) * 14) : 1;
  ctx.save();
  ctx.translate(bx + bw - 48, vy + 98);
  ctx.scale(popScale, popScale);
  ctx.fillStyle = C.laser;
  ctx.font = '900 84px InterBlack';
  drawTight(ctx, `${pct}%`, 0, 0, -3.2, 'right');
  ctx.restore();

  ctx.fillStyle = C.laserTint;
  ctx.beginPath();
  ctx.roundRect(bx + bw - 178, vy + 156, 130, 44, 22);
  ctx.fill();
  ctx.fillStyle = C.laser;
  ctx.font = '800 21px InterExtra';
  drawTight(ctx, 'Live ID', bx + bw - 113, vy + 179, -0.2, 'center');
  ctx.restore();
}

// SCENE 2 (7.85..11.20s) — FULL-BLEED VERTICAL SPLIT WIPE: 0 FILES vs 99% ODOMETER + HISTORY SHRED
function renderSceneSplitWipe(ctx, bg, t) {
  const lt = t - 7.85;
  const splitX = W / 2;
  const wipe = easeInOutCubic(norm(lt, 1.78, 2.58)); // synced with "wipe your local history"

  ctx.drawImage(bg, 0, 0);

  // Right vertical full-bleed half: Machine Cobalt sweeping cleanly into Signal Magenta
  const rightEnter = easeOutQuart(norm(lt, 0.06, 0.50));
  const rx = lerp(W, splitX, rightEnter);
  const colLerp = easeInOutCubic(norm(lt, 0.42, 0.96));
  const rr = Math.round(lerp(26, 217, colLerp));
  const rg = Math.round(lerp(86, 38, colLerp));
  const rb = Math.round(lerp(219, 98, colLerp));
  ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
  ctx.fillRect(rx, 0, W - rx, H);

  // Left Side: Masked giant "0" + History row wiper
  const lPop = easeOutQuart(norm(lt, 0.04, 0.42));
  ctx.save();
  ctx.globalAlpha = lPop;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '900 228px InterBlack';
  drawMaskedSlide(ctx, '0', splitX / 2, 610, -8, 'center', norm(lt, 0.05, 0.45), 250);

  ctx.fillStyle = C.inkSoft;
  ctx.font = '700 36px InterBold';
  drawMaskedSlide(ctx, 'Files saved', splitX / 2, 756, -0.6, 'center', norm(lt, 0.14, 0.52), 54);

  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 26px InterSemi';
  drawTight(ctx, 'Cookies blocked', splitX / 2, 806, -0.2, 'center');

  // Local history strip with 3 wireframe history rows literally wiping away cleanly
  const hEnter = easeOutQuart(norm(lt, 1.48, 1.98));
  if (hEnter > 0.02) {
    ctx.save();
    ctx.globalAlpha = hEnter;
    const lx = 48;
    const lw = splitX - 96;
    const ly = 1190;
    const lh = 166;

    ctx.fillStyle = C.surface;
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, lh, 22);
    ctx.fill();

    // 3 wireframe history bars shrinking away as wipe advances
    const rowWidths = [0.82, 0.64, 0.74];
    rowWidths.forEach((rw, idx) => {
      const rem = clamp(1 - wipe * (1.25 - idx * 0.12));
      if (rem > 0.02) {
        ctx.fillStyle = C.surfaceAlt;
        ctx.beginPath();
        ctx.roundRect(lx + 24, ly + 26 + idx * 20, (lw - 48) * rw * rem, 10, 5);
        ctx.fill();
      }
    });

    // Cobalt sweep progress bar inside bottom of card
    ctx.fillStyle = C.cobaltTint;
    ctx.beginPath();
    ctx.roundRect(lx + 16, ly + 92, (lw - 32) * wipe, 58, 14);
    ctx.fill();

    ctx.fillStyle = C.ink;
    ctx.font = '700 25px InterBold';
    drawTight(ctx, 'Local history', splitX / 2, ly + 114, -0.4, 'center');
    ctx.fillStyle = C.cobalt;
    ctx.font = '600 20px InterSemi';
    drawTight(ctx, wipe > 0.65 ? 'Wiped only' : 'Clearing...', splitX / 2, ly + 139, -0.2, 'center');
    ctx.restore();
  }
  ctx.restore();

  // Right Side: Rolling Odometer 00% -> 99% + Concentric Signal Ping
  const rPop = easeOutQuart(norm(lt, 0.22, 0.64));
  const odoP = easeOutCubic(norm(lt, 0.26, 1.02));
  const rPct = Math.round(lerp(14, 99, odoP));
  const rcx = splitX + splitX / 2;

  ctx.save();
  ctx.globalAlpha = rPop;
  ctx.textBaseline = 'middle';

  // Expanding calm white ring behind 99%
  const pingU = norm(lt, 1.0, 2.35);
  if (pingU > 0 && pingU < 1) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - pingU) * 0.34})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rcx, 610, 120 + pingU * 140, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 184px InterBlack';
  drawTight(ctx, `${rPct}%`, rcx, 610, -9.5, 'center');

  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = '700 36px InterBold';
  drawMaskedSlide(ctx, 'Still recognized', rcx, 756, -0.6, 'center', norm(lt, 0.32, 0.72), 54);

  ctx.fillStyle = 'rgba(255,255,255,0.84)';
  ctx.font = '600 26px InterSemi';
  drawTight(ctx, 'Zero files needed', rcx, 806, -0.2, 'center');

  // Bottom-right verdict box aligned with left box
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(splitX + 48, 1190, splitX - 96, 166, 22);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px InterBold';
  drawTight(ctx, 'Remote tracking', rcx, 1254, -0.4, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 21px InterSemi';
  drawTight(ctx, 'Completely active', rcx, 1296, -0.2, 'center');
  ctx.restore();
}

// SCENE 3 (12.65..16.55s) — ROTATING RADAR SWEEP + DATA PACKET NETWORK
function renderSceneRadialObservers(ctx, bg, t) {
  const lt = t - 12.65;
  ctx.drawImage(bg, 0, 0);

  // Top-left masked kinetic editorial headline
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '500 38px InterMed';
  drawMaskedSlide(ctx, 'Even inside private tabs', 72, 204, -0.8, 'left', norm(lt, 0.02, 0.36), 54);
  ctx.fillStyle = C.ink;
  ctx.font = '900 80px InterBlack';
  drawMaskedSlide(ctx, 'three observers', 68, 282, -3.2, 'left', norm(lt, 0.10, 0.46), 98);
  ctx.fillStyle = C.laser;
  ctx.font = '900 80px InterBlack';
  drawMaskedSlide(ctx, 'still watch you.', 68, 366, -3.2, 'left', norm(lt, 0.22, 0.58), 98);
  ctx.restore();

  const hubX = W / 2;
  const hubY = 980;
  const hubP = easeOutBack(norm(lt, 0.05, 0.42), 1.3);

  // Subtle concentric radar circles
  for (const rad of [210, 355]) {
    ctx.strokeStyle = C.ruleLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hubX, hubY, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Smooth continuous rotating radar sweep wedge
  const sweepAng = -Math.PI * 0.7 + lt * 1.45;
  ctx.save();
  ctx.fillStyle = 'rgba(26, 86, 219, 0.07)';
  ctx.beginPath();
  ctx.moveTo(hubX, hubY);
  ctx.arc(hubX, hubY, 355, sweepAng - 0.55, sweepAng);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 86, 219, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hubX, hubY);
  ctx.lineTo(hubX + Math.cos(sweepAng) * 355, hubY + Math.sin(sweepAng) * 355);
  ctx.stroke();
  ctx.restore();

  const nodes = [
    { at: 0.14, x: 256, y: 660, title: 'Internet provider', tag: 'Logs domains', col: C.cobalt },
    { at: 1.44, x: 824, y: 660, title: 'Your boss', tag: 'Sees work traffic', col: C.cobalt },
    { at: 2.34, x: 540, y: 1370, title: 'Sites you visit', tag: 'Browser fingerprint', col: C.laser },
  ];

  // Vector lines + live traveling data packet dots
  for (const nd of nodes) {
    const p = easeOutQuart(norm(lt, nd.at, nd.at + 0.38));
    if (p <= 0.02) continue;
    ctx.save();
    ctx.strokeStyle = nd.col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hubX, hubY);
    ctx.lineTo(lerp(hubX, nd.x, p), lerp(hubY, nd.y, p));
    ctx.stroke();

    if (p > 0.85) {
      for (let pkt = 0; pkt < 2; pkt++) {
        const u = ((lt - nd.at) * 0.95 + pkt * 0.5) % 1;
        const px = lerp(hubX, nd.x, u);
        const py = lerp(hubY, nd.y, u);
        ctx.fillStyle = nd.col;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Center Hub Disc
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.scale(hubP, hubP);
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 25px InterExtra';
  drawTight(ctx, 'Private', 0, -12, -0.5, 'center');
  ctx.fillStyle = C.capAccent;
  ctx.font = '600 22px InterSemi';
  drawTight(ctx, 'Session', 0, 18, -0.3, 'center');
  ctx.restore();

  // Outer Observer Nodes (spring overshoot scale)
  for (const nd of nodes) {
    const p = easeOutBack(norm(lt, nd.at + 0.12, nd.at + 0.48), 1.25);
    if (p <= 0.02) continue;
    const isLaser = nd.col === C.laser;

    if (isLaser) {
      for (let ring = 0; ring < 2; ring++) {
        const ringU = norm(lt, nd.at + 0.20 + ring * 0.32, nd.at + 1.35 + ring * 0.32);
        if (ringU > 0 && ringU < 1) {
          ctx.strokeStyle = `rgba(217, 38, 98, ${(1 - ringU) * 0.44})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, 82 + ringU * 104, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    ctx.save();
    ctx.translate(nd.x, nd.y);
    ctx.scale(p, p);

    ctx.fillStyle = isLaser ? C.laser : C.surface;
    ctx.beginPath();
    ctx.roundRect(-190, -76, 380, 152, 76);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLaser ? '#FFFFFF' : C.ink;
    ctx.font = '800 32px InterExtra';
    drawTight(ctx, nd.title, 0, -16, -0.8, 'center');

    ctx.fillStyle = isLaser ? 'rgba(255,255,255,0.88)' : C.cobalt;
    ctx.font = '600 22px InterSemi';
    drawTight(ctx, nd.tag, 0, 26, -0.2, 'center');
    ctx.restore();
  }
}

// SCENE 4 (18.60..28.28s) — LIVE 5-POINT FINGERPRINT WEB POLYGON + HASH SCRAMBLE LOCK
function renderScenePolygonFingerprint(ctx, bg, t) {
  const lt = t - 18.60;
  ctx.drawImage(bg, 0, 0);

  // Browser URL bar strip at top
  const loadProg = easeInOutCubic(norm(lt, 0.12, 1.02));
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(68, 136, W - 136, 78, 18);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '700 25px InterBold';
  drawTight(ctx, 'example-site.com', 106, 175, -0.4, 'left');
  ctx.fillStyle = loadProg >= 0.98 ? C.laser : C.cobalt;
  ctx.font = '600 21px InterSemi';
  drawTight(ctx, loadProg >= 0.98 ? 'Reading device' : 'Loading', W - 106, 175, -0.2, 'right');

  ctx.fillStyle = loadProg >= 0.98 ? C.laser : C.cobalt;
  ctx.fillRect(88, 208, (W - 176) * loadProg, 4);

  // Left-aligned clean editorial title with masked swap at mergeP
  const mergeP = easeOutQuart(norm(lt, 7.35, 8.15)); // ~25.95s
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '500 32px InterMed';
  drawMaskedSlide(ctx, 'The instant a page loads', 72, 286, -0.4, 'left', norm(lt, 0.05, 0.42), 48);

  if (mergeP < 0.02) {
    ctx.fillStyle = C.ink;
    ctx.font = '900 72px InterBlack';
    drawMaskedSlide(ctx, 'Invisible code scans:', 68, 356, -2.8, 'left', norm(lt, 0.18, 0.56), 92);
  } else {
    ctx.save();
    ctx.globalAlpha = 1 - mergeP;
    ctx.fillStyle = C.ink;
    ctx.font = '900 72px InterBlack';
    drawTight(ctx, 'Invisible code scans:', 68, 356 - mergeP * 40, -2.8, 'left');
    ctx.restore();

    ctx.fillStyle = C.laser;
    ctx.font = '900 72px InterBlack';
    drawMaskedSlide(ctx, 'One unique ID.', 68, 356, -2.8, 'left', mergeP, 92);
  }
  ctx.restore();

  const cx = W / 2;
  const cy = 815;
  const maxR = 232;

  // Concentric pentagon radar rings
  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 2;
  for (const frac of [0.45, 0.72, 1.0]) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(ang) * maxR * frac;
      const py = cy + Math.sin(ang) * maxR * frac;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const signals = [
    { at: 2.75, label: 'Screen size', val: '1440×900', rFrac: 0.90 },
    { at: 3.92, label: 'Fonts', val: '48 faces', rFrac: 0.84 },
    { at: 4.52, label: 'Timezone', val: 'UTC -5', rFrac: 0.78 },
    { at: 5.10, label: 'Battery', val: '74%', rFrac: 0.86 },
    { at: 6.22, label: 'Graphics GPU', val: 'Apple M3', rFrac: 0.96 },
  ];

  // Radial spoke lines
  ctx.strokeStyle = C.rule;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
    ctx.stroke();
  }

  const pts = signals.map((sg, i) => {
    const p = easeOutBack(norm(lt, sg.at, sg.at + 0.36), 1.25);
    const pulseU = norm(lt, sg.at - 0.14, sg.at + 0.14);
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const rad = maxR * sg.rFrac * clamp(p, 0, 1.06);
    return {
      x: cx + Math.cos(ang) * rad,
      y: cy + Math.sin(ang) * rad,
      tx: cx + Math.cos(ang) * maxR * sg.rFrac,
      ty: cy + Math.sin(ang) * maxR * sg.rFrac,
      lx: cx + Math.cos(ang) * (maxR + 96),
      ly: cy + Math.sin(ang) * (maxR + 74),
      p: clamp(p, 0, 1.1),
      pulseU,
      sg,
    };
  });

  if (pts.some((pt) => pt.p > 0.02)) {
    ctx.fillStyle = mergeP > 0.35 ? 'rgba(217, 38, 98, 0.16)' : 'rgba(26, 86, 219, 0.14)';
    ctx.strokeStyle = mergeP > 0.35 ? C.laser : C.cobalt;
    ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Traveling pulse dots from center -> vertex on arrival + Vertex dots & labels
  pts.forEach((pt, idx) => {
    if (pt.pulseU > 0 && pt.pulseU < 1) {
      ctx.fillStyle = idx === 4 ? C.laser : C.cobalt;
      ctx.beginPath();
      ctx.arc(lerp(cx, pt.tx, pt.pulseU), lerp(cy, pt.ty, pt.pulseU), 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pt.p <= 0.02) return;
    const isLast = idx === 4 || mergeP > 0.35;
    ctx.fillStyle = isLast ? C.laser : C.cobalt;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 11 * clamp(pt.p, 0, 1.15), 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = clamp(pt.p);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    ctx.font = '700 24px InterBold';
    drawTight(ctx, pt.sg.label, pt.lx, pt.ly - 14, -0.4, 'center');
    ctx.fillStyle = isLast ? C.laser : C.cobalt;
    ctx.font = '800 25px InterExtra';
    drawTight(ctx, pt.sg.val, pt.lx, pt.ly + 18, -0.4, 'center');
    ctx.restore();
  });

  // Lower spec grid
  const cols = 2;
  const colW = (W - 156) / 2;
  signals.forEach((sg, idx) => {
    const p = easeOutQuart(norm(lt, sg.at, sg.at + 0.28));
    if (p <= 0.02) return;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const tx = 68 + col * (colW + 20);
    const ty = 1170 + row * 94 + (1 - p) * 14;
    const rw = idx === 4 ? W - 136 : colW;

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = idx === 4 ? C.laserTint : C.surface;
    ctx.beginPath();
    ctx.roundRect(tx, ty, rw, 78, 16);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.inkSoft;
    ctx.font = '600 22px InterSemi';
    drawTight(ctx, sg.label, tx + 26, ty + 39, -0.2, 'left');

    ctx.fillStyle = idx === 4 ? C.laser : C.ink;
    ctx.font = '800 24px InterExtra';
    drawTight(ctx, sg.val, tx + rw - 26, ty + 39, -0.4, 'right');
    ctx.restore();
  });

  // Final Unique ID Banner with live tumbling hexadecimal scramble lock
  if (mergeP > 0.02) {
    const hashes = ['ID #A4-3910-C', 'ID #D2-7108-M', 'ID #E7-5294-Q', 'ID #F9-8421-A'];
    const scrambleIdx = Math.min(3, Math.floor(norm(lt, 7.20, 7.62) * 4));
    const displayHash = hashes[scrambleIdx];

    const iy = 1488 + (1 - mergeP) * 18;
    ctx.save();
    ctx.globalAlpha = mergeP;
    ctx.fillStyle = C.laser;
    ctx.beginPath();
    ctx.roundRect(68, iy, W - 136, 146, 26);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = '600 24px InterSemi';
    drawTight(ctx, 'Combined browser fingerprint', 112, iy + 44, -0.2, 'left');

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 54px InterBlack';
    drawTight(ctx, displayHash, 112, iy + 96, -1.8, 'left');
    ctx.restore();
  }
}

// SCENE 5 (30.35..35.05s) — CAMERA PULL-OUT CROWD MATRIX + HORIZONTAL PAN TO TWIN TABS
function renderSceneCrowdAndTabs(ctx, bg, t) {
  const lt = t - 30.35;
  ctx.drawImage(bg, 0, 0);

  const isolateP = easeOutQuart(norm(lt, 0.16, 1.12));
  const panP = easeInOutQuart(norm(lt, 1.84, 2.32)); // smooth camera horizontal pan Phase A -> Phase B!

  // Phase A: 168-node Crowd Matrix with camera zoom pull-out & rolling odometer "1 in 286,777."
  if (panP < 0.99) {
    const panX = -panP * W;
    const camZoom = lerp(1.68, 1.0, easeOutQuart(norm(lt, 0.0, 0.92)));
    const cols = 12;
    const rows = 14;
    const stepX = 76;
    const stepY = 66;
    const gx0 = W / 2 - ((cols - 1) * stepX) / 2;
    const gy0 = 260;
    const heroR = 6;
    const heroC = 5;
    const hx = gx0 + heroC * stepX;
    const hy = gy0 + heroR * stepY;

    ctx.save();
    ctx.translate(panX, 0);

    // Zoomed matrix centered smoothly around hero node (hx, hy)
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-hx, -hy);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = gx0 + c * stepX;
        const dy = gy0 + r * stepY;
        const isHero = r === heroR && c === heroC;
        if (isHero) {
          ctx.globalAlpha = 1.0;
          const ringU = norm(lt, 0.45, 1.45);
          if (ringU > 0 && ringU < 1) {
            ctx.strokeStyle = `rgba(217, 38, 98, ${(1 - ringU) * 0.48})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(dx, dy, 22 + ringU * 82, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Target viewfinder brackets locking around hero dot
          drawViewfinderBrackets(ctx, dx - 38, dy - 38, 76, 76, 14, isolateP * 0.85, C.laser);

          ctx.globalAlpha = 1.0;
          ctx.fillStyle = C.laser;
          ctx.beginPath();
          ctx.arc(dx, dy, lerp(11, 24, isolateP), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = C.rule;
          ctx.globalAlpha = lerp(0.98, 0.44, isolateP);
          ctx.beginPath();
          ctx.arc(dx, dy, 9.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    const odoVal = Math.round(lerp(12000, 286777, easeOutCubic(norm(lt, 0.20, 1.08))));
    const odoStr = `1 in ${odoVal.toLocaleString('en-US')}.`;

    ctx.globalAlpha = isolateP;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.inkSoft;
    ctx.font = '500 34px InterMed';
    drawMaskedSlide(ctx, 'Hardware combination uniqueness', 72, 1292, -0.4, 'left', isolateP, 50);
    ctx.fillStyle = C.laser;
    ctx.font = '900 104px InterBlack';
    drawTight(ctx, odoStr, 68, 1384, -4.2, 'left');
    ctx.restore();
  }

  // Phase B: Twin Tabs gliding in from right with Signal Magenta link cables fusing into Footer
  if (panP > 0.01) {
    const bxOff = (1 - panP) * W;
    const p1 = easeOutQuart(norm(lt, 2.02, 2.50));
    const p2 = easeOutQuart(norm(lt, 3.00, 3.50));
    const cableP = easeInOutCubic(norm(lt, 3.45, 3.92));
    const lockP = easeOutBack(norm(lt, 3.68, 4.18), 1.25);

    ctx.save();
    ctx.translate(bxOff, 0);

    const colW = (W - 168) / 2;
    const cols = [
      { x: 68, p: p1, num: 'Tab 01', title: 'Cookies cleared', sub: 'Storage wiped to zero' },
      { x: 68 + colW + 32, p: p2, num: 'Tab 02', title: 'Fresh private tab', sub: 'New incognito session' },
    ];

    for (const col of cols) {
      if (col.p <= 0.02) continue;
      const cy = 240 + (1 - col.p) * 28;
      ctx.save();
      ctx.globalAlpha = col.p;
      ctx.fillStyle = C.surface;
      ctx.beginPath();
      ctx.roundRect(col.x, cy, colW, 740, 28);
      ctx.fill();

      ctx.fillStyle = C.surfaceAlt;
      ctx.beginPath();
      ctx.roundRect(col.x + 28, cy + 28, colW - 56, 52, 14);
      ctx.fill();

      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.inkMute;
      ctx.font = '700 20px InterBold';
      drawTight(ctx, col.num, col.x + 48, cy + 54, -0.2, 'left');

      ctx.fillStyle = C.ink;
      ctx.font = '800 34px InterExtra';
      drawTight(ctx, col.title, col.x + 32, cy + 168, -1.0, 'left');
      ctx.fillStyle = C.inkSoft;
      ctx.font = '500 22px InterMed';
      drawTight(ctx, col.sub, col.x + 32, cy + 216, -0.2, 'left');

      ctx.fillStyle = C.bg;
      ctx.beginPath();
      ctx.roundRect(col.x + 32, cy + 280, colW - 64, 18, 9);
      ctx.roundRect(col.x + 32, cy + 318, (colW - 64) * 0.72, 18, 9);
      ctx.fill();

      ctx.fillStyle = C.laserTint;
      ctx.beginPath();
      ctx.roundRect(col.x + 28, cy + 564, colW - 56, 136, 20);
      ctx.fill();

      ctx.fillStyle = C.laser;
      ctx.font = '600 20px InterSemi';
      drawTight(ctx, 'Assigned fingerprint', col.x + colW / 2, cy + 606, -0.2, 'center');
      ctx.font = '900 32px InterBlack';
      drawTight(ctx, '#F9-8421-A', col.x + colW / 2, cy + 654, -0.8, 'center');
      ctx.restore();
    }

    // Twin Magenta connector lines drawing down from both columns into unified signature bar
    if (cableP > 0.02) {
      ctx.strokeStyle = C.laser;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const col of cols) {
        const sx = col.x + colW / 2;
        const sy = 980;
        const ey = 1080;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, lerp(sy, ey, cableP));
        ctx.stroke();
      }
    }

    if (lockP > 0.02) {
      ctx.save();
      ctx.translate(W / 2, 1150);
      ctx.scale(lerp(0.92, 1.0, clamp(lockP, 0, 1.06)), lerp(0.92, 1.0, clamp(lockP, 0, 1.06)));
      ctx.globalAlpha = clamp(lockP);
      ctx.fillStyle = C.laser;
      ctx.beginPath();
      ctx.roundRect(-(W - 136) / 2, -70, W - 136, 140, 26);
      ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 44px InterBlack';
      drawTight(ctx, 'Identical signature: #F9-8421-A', 0, 0, -1.4, 'center');
      ctx.restore();
    }

    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    ctx.font = '900 72px InterBlack';
    drawMaskedSlide(ctx, 'Still the same you.', 72, 1380, -2.8, 'left', norm(lt, 3.80, 4.25), 90);
    ctx.restore();
  }
}

// SCENE 6 (37.36..42.65s) — SIDE-BY-SIDE BROWSERS + EXPANDING CYBER MINT RIPPLE SHIELD
function renderSceneBrowserShields(ctx, bg, t) {
  const lt = t - 37.36;
  ctx.drawImage(bg, 0, 0);

  const braveP = easeOutBack(norm(lt, 1.54, 1.98), 1.25);     // ~38.92s ("Brave")
  const firefoxP = easeOutBack(norm(lt, 2.14, 2.58), 1.25);   // ~39.52s ("or Firefox")
  const toggleOn = easeInOutQuart(norm(lt, 3.16, 3.88));       // ~40.54s ("strict protection on")
  const rippleP = easeOutCubic(norm(lt, 3.45, 4.10));
  const isProtected = toggleOn > 0.55;

  // Top masked editorial lead
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '500 34px InterMed';
  drawMaskedSlide(ctx, 'To actually block tracking', 72, 186, -0.4, 'left', norm(lt, 0.04, 0.42), 50);
  ctx.fillStyle = isProtected ? C.mint : C.ink;
  ctx.font = '900 74px InterBlack';
  drawMaskedSlide(ctx, 'Switch browsers.', 68, 258, -2.9, 'left', norm(lt, 0.14, 0.54), 94);
  ctx.restore();

  const colW = (W - 168) / 2;
  const cols = [
    { x: 68, p: braveP, name: 'Brave', desc: 'Randomizes signals', kind: 'shield' },
    { x: 68 + colW + 32, p: firefoxP, name: 'Firefox', desc: 'Blocks trackers', kind: 'orbit' },
  ];

  cols.forEach((col) => {
    const pC = clamp(col.p, 0, 1.06);
    const active = pC > 0.4;
    ctx.save();
    ctx.globalAlpha = lerp(0.55, 1.0, clamp(pC));
    ctx.fillStyle = active ? C.surface : C.surfaceAlt;
    ctx.beginPath();
    ctx.roundRect(col.x, 356, colW, 500, 28);
    ctx.fill();

    const ecx = col.x + colW / 2;
    const ecy = 516;
    ctx.save();
    ctx.translate(ecx, ecy);
    ctx.scale(lerp(0.86, 1.0, pC), lerp(0.86, 1.0, pC));

    if (col.kind === 'shield') {
      ctx.fillStyle = active ? C.cobalt : C.inkMute;
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(54, -42);
      ctx.lineTo(54, 8);
      ctx.bezierCurveTo(54, 44, 26, 64, 0, 74);
      ctx.bezierCurveTo(-26, 64, -54, 44, -54, 8);
      ctx.lineTo(-54, -42);
      ctx.closePath();
      ctx.fill();

      const chk = clamp((pC - 0.35) / 0.65);
      if (chk > 0.02) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, 4);
        ctx.lineTo(lerp(-18, -4, clamp(chk * 2)), lerp(4, 18, clamp(chk * 2)));
        if (chk > 0.5) {
          const u = (chk - 0.5) * 2;
          ctx.lineTo(lerp(-4, 22, u), lerp(18, -12, u));
        }
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = active ? C.cobalt : C.inkMute;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 28, -0.4 + (1 - clamp(pC)) * 1.4, -0.4 + Math.PI * 1.45 * clamp(pC));
      ctx.stroke();
    }
    ctx.restore();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    ctx.font = '900 44px InterBlack';
    drawTight(ctx, col.name, ecx, 676, -1.4, 'center');
    ctx.fillStyle = active ? C.cobalt : C.inkSoft;
    ctx.font = '600 23px InterSemi';
    drawTight(ctx, col.desc, ecx, 728, -0.2, 'center');
    ctx.restore();
  });

  // Full-width Strict Protection Strip with true After-Effects circular clip-mask color inversion!
  const swEnter = easeOutQuart(norm(lt, 2.68, 3.14));
  if (swEnter > 0.02) {
    const sy = 924 + (1 - swEnter) * 18;
    const swW = W - 136;
    const swH = 210;
    const knobX = W - 178;
    const knobY = sy + 105;

    ctx.save();
    ctx.globalAlpha = swEnter;
    ctx.beginPath();
    ctx.roundRect(68, sy, swW, swH, 30);
    ctx.clip();

    // Pass 1: Base light surface + dark ink text
    ctx.fillStyle = C.surface;
    ctx.fillRect(68, sy, swW, swH);

    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    ctx.font = '800 36px InterExtra';
    drawTight(ctx, 'Strict fingerprint protection', 112, sy + 78, -1.0, 'left');
    ctx.fillStyle = C.inkMute;
    ctx.font = '600 24px InterSemi';
    drawTight(ctx, 'Hardware randomization', 112, sy + 132, -0.2, 'left');

    // Pass 2: Expanding circular Cyber Mint flood + crisp inverted white text inside the circle!
    if (rippleP > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(knobX, knobY, rippleP * 980, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = C.mint;
      ctx.fillRect(68, sy, swW, swH);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 36px InterExtra';
      drawTight(ctx, 'Strict fingerprint protection', 112, sy + 78, -1.0, 'left');
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 24px InterSemi';
      drawTight(ctx, 'Hardware randomization', 112, sy + 132, -0.2, 'left');
      ctx.restore();
    }

    drawFlatToggle(ctx, knobX, knobY, 146, 82, toggleOn, isProtected ? C.cobaltDeep : C.mint);
    ctx.restore();
  }

  // Lower summary with masked Mint swap
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '500 38px InterMed';
  drawTight(ctx, 'Turn strict protection', 72, 1290, -0.6, 'left');
  ctx.fillStyle = isProtected ? C.mint : C.cobalt;
  ctx.font = '900 96px InterBlack';
  drawTight(ctx, isProtected ? 'always on.' : 'to maximum.', 68, 1380, -3.8, 'left');
  ctx.restore();
}

// SCENE 7 (42.65..43.80s) — FULL-SCREEN RADIAL TICK AUDIT GAUGE (COVER YOUR TRACKS)
function renderSceneGaugeFull(ctx, bg, t) {
  const lt = t - 42.65;
  ctx.drawImage(bg, 0, 0);

  const sweep = easeInOutCubic(norm(lt, 0.06, 0.82));
  const checkP = norm(lt, 0.70, 1.06);
  const done = sweep > 0.72;

  const cx = W / 2;
  const gy = 1090;
  const R = 310;

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 28px InterSemi';
  drawMaskedSlide(ctx, 'coveryourtracks.eff.org', cx, 430, -0.2, 'center', norm(lt, 0.0, 0.28), 46);
  ctx.fillStyle = C.ink;
  ctx.font = '900 72px InterBlack';
  drawMaskedSlide(ctx, 'Cover Your Tracks', cx, 514, -2.6, 'center', norm(lt, 0.06, 0.34), 92);

  // 36 Precision Architectural Degree Ticks around outer arc
  const ticks = 36;
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const ang = Math.PI + frac * Math.PI;
    const active = frac <= sweep;
    const r0 = R + 42;
    const r1 = i % 6 === 0 ? R + 64 : R + 54;
    ctx.strokeStyle = active ? (done ? C.mint : C.cobalt) : C.rule;
    ctx.lineWidth = i % 6 === 0 ? 3.5 : 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, gy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, gy + Math.sin(ang) * r1);
    ctx.stroke();
  }

  // Track background semi-circle arc
  ctx.strokeStyle = C.surfaceAlt;
  ctx.lineWidth = 44;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, gy, R, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Active sweep arc interpolating Signal Magenta -> Cyber Mint
  const ar = Math.round(lerp(217, 11, sweep));
  const ag = Math.round(lerp(38, 157, sweep));
  const ab = Math.round(lerp(98, 122, sweep));
  ctx.strokeStyle = `rgb(${ar}, ${ag}, ${ab})`;
  ctx.beginPath();
  ctx.arc(cx, gy, R, Math.PI, Math.PI + Math.PI * sweep);
  ctx.stroke();

  // Expanding Cyber Mint confirmation halo + checkmark circle
  if (done) {
    const hU = norm(lt, 0.72, 1.15);
    if (hU > 0 && hU < 1) {
      ctx.strokeStyle = `rgba(11, 157, 122, ${(1 - hU) * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, gy - 154, 46 + hU * 76, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFlatCheckCircle(ctx, cx, gy - 154, 46, checkP, C.mint, '#FFFFFF');
  }

  ctx.fillStyle = done ? C.mint : C.laser;
  ctx.font = '900 76px InterBlack';
  drawTight(ctx, done ? 'Protected' : `${Math.round(lerp(22, 100, sweep))}%`, cx, gy - 44, -2.8, 'center');

  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 28px InterSemi';
  drawTight(ctx, done ? 'Randomized browser fingerprint' : 'Auditing device signals...', cx, gy + 28, -0.2, 'center');

  const pillAlpha = easeOutQuart(norm(lt, 0.60, 0.98));
  ctx.globalAlpha = pillAlpha;
  ctx.fillStyle = C.mintTint;
  ctx.beginPath();
  ctx.roundRect(cx - 210, gy + 116, 420, 74, 37);
  ctx.fill();
  ctx.fillStyle = C.mint;
  ctx.font = '800 28px InterExtra';
  drawTight(ctx, 'Fingerprint randomized', cx, gy + 153, -0.4, 'center');
  ctx.restore();
}

// ============================================================================
// SAFE-ZONE KINETIC MASKED INTER CAPTIONS (With Kinetic Strikethrough & Highlight Swipes!)
// ============================================================================
const CAPTIONS = [
  {
    start: 0.04, end: 2.42, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'Incognito', at: 0.06 }, { w: 'mode', at: 0.56 }] },
      { kind: 'hero', size: 112, words: [{ w: 'does', at: 0.94 }, { w: 'not', at: 1.20 }, { w: 'hide', at: 1.44, strikeAt: 1.48 }] },
      { kind: 'body', size: 68, words: [{ w: 'you', at: 1.74 }, { w: 'at', at: 1.94 }, { w: 'all.', at: 2.08 }] },
    ],
  },
  {
    start: 4.35, end: 7.82, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'websites', at: 4.35 }, { w: 'still', at: 4.75 }, { w: 'recognize', at: 5.02 }] },
      { kind: 'body', size: 68, words: [{ w: 'your', at: 5.64 }, { w: 'exact', at: 5.80 }, { w: 'device', at: 6.18 }] },
      { kind: 'hero', size: 116, words: [{ w: 'with', at: 6.56 }, { w: '99%', at: 6.78, pillCol: C.laser }, { w: 'accuracy,', at: 7.22 }] },
    ],
  },
  {
    start: 11.20, end: 12.64, y: 1045,
    lines: [
      { kind: 'body', size: 72, words: [{ w: 'is', at: 11.22 }, { w: 'wipe', at: 11.54 }, { w: 'your', at: 11.88 }] },
      { kind: 'hero', size: 118, words: [{ w: 'local', at: 12.06 }, { w: 'history.', at: 12.34 }] },
    ],
  },
  {
    start: 16.56, end: 18.60, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'still', at: 16.56 }, { w: 'see', at: 16.80 }, { w: 'everything', at: 17.08 }] },
      { kind: 'body', size: 66, words: [{ w: 'through', at: 17.44 }, { w: 'browser', at: 17.66 }] },
      { kind: 'hero', size: 104, words: [{ w: 'fingerprinting.', at: 18.02, underlineAt: 18.04, underlineCol: C.capAccent }] },
    ],
  },
  {
    start: 28.28, end: 30.34, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'Think', at: 28.28 }, { w: 'about', at: 28.44 }, { w: 'it.', at: 28.58 }] },
      { kind: 'hero', size: 114, words: [{ w: 'Almost', at: 29.02 }, { w: 'nobody', at: 29.34 }] },
      { kind: 'body', size: 70, words: [{ w: 'on', at: 29.70 }, { w: 'earth', at: 29.88 }] },
    ],
  },
  {
    start: 35.06, end: 37.36, y: 1045,
    lines: [
      { kind: 'body', size: 70, words: [{ w: 'ad', at: 35.34 }, { w: 'networks', at: 35.62 }] },
      { kind: 'hero', size: 114, words: [{ w: 'instantly', at: 36.10 }, { w: 'know', at: 36.52 }] },
      { kind: 'body', size: 72, words: [{ w: 'it', at: 36.74 }, { w: 'is', at: 36.88 }, { w: 'you.', at: 37.06 }] },
    ],
  },
  {
    start: 43.80, end: 45.66, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'on', at: 43.78 }] },
      { kind: 'hero', size: 106, words: [{ w: 'Cover', at: 43.90, underlineAt: 43.94, underlineCol: C.mint }, { w: 'Your', at: 44.24, underlineAt: 44.24, underlineCol: C.mint }, { w: 'Tracks.', at: 44.60, underlineAt: 44.60, underlineCol: C.mint }] },
    ],
  },
];

function drawStackedCaption(ctx, cap, t, extraAlpha = 1) {
  const inA = clamp((t - cap.start) / 0.08);
  const outA = cap.end >= 45.60 ? 1.0 : 1 - clamp((t - (cap.end - 0.06)) / 0.06);
  const alpha = inA * outA * extraAlpha;
  if (alpha <= 0.01) return;

  const lineGap = -8;
  const prepared = cap.lines.map((ln) => {
    const isHero = ln.kind === 'hero';
    const font = isHero ? `900 ${ln.size}px InterBlack` : `700 ${ln.size}px InterBold`;
    const track = isHero ? -ln.size * 0.048 : -ln.size * 0.036;
    const wordGap = Math.round(ln.size * (isHero ? 0.21 : 0.24));
    ctx.font = font;
    const widths = ln.words.map((wd) => measureTight(ctx, wd.w, track));
    const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, widths.length - 1) * wordGap;
    const lineH = ln.size * (isHero ? 0.98 : 1.06);
    return { ...ln, isHero, font, track, wordGap, widths, totalW, lineH };
  });

  const maxSafeW = 800;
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
      // Micro-slide pop on spoken word (easeOutBack settle)
      const pop = spoken ? 1 + 0.055 * Math.exp(-age * 16) : 1.0;
      const slideY = spoken ? (1 - easeOutQuart(clamp(age / 0.12))) * 10 : 0;
      const color = !spoken ? C.capDim : ln.isHero ? (wd.pillCol ? '#FFFFFF' : C.capAccent) : C.capWhite;

      ctx.save();
      ctx.translate(x + ww / 2, cy + slideY);
      ctx.scale(pop, pop);
      ctx.globalAlpha = alpha;

      // Optional flat kinetic pill highlight behind hero metric ("99%")
      if (wd.pillCol && spoken) {
        const pillW = (ww + 34) * easeOutQuart(clamp(age / 0.14));
        ctx.fillStyle = wd.pillCol;
        ctx.beginPath();
        ctx.roundRect(-pillW / 2, -ln.lineH * 0.44, pillW, ln.lineH * 0.88, 22);
        ctx.fill();
      }

      ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = color;
      drawTight(ctx, wd.w, 0, 0, ln.track, 'center');

      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.5;
      drawTight(ctx, wd.w, 0, 0, ln.track, 'center');
      clearShadow(ctx);

      // Optional kinetic Signal Magenta strikethrough ("hide")
      if (wd.strikeAt && t >= wd.strikeAt) {
        const sp = easeOutCubic(norm(t, wd.strikeAt, wd.strikeAt + 0.24));
        ctx.strokeStyle = C.laser;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-ww * 0.52, 4);
        ctx.lineTo(lerp(-ww * 0.52, ww * 0.52, sp), 4);
        ctx.stroke();
      }

      // Optional kinetic accent underline ("fingerprinting.", "Cover Your Tracks.")
      if (wd.underlineAt && t >= wd.underlineAt) {
        const up = easeOutQuart(norm(t, wd.underlineAt, wd.underlineAt + 0.22));
        ctx.fillStyle = wd.underlineCol || C.capAccent;
        ctx.beginPath();
        ctx.roundRect(-ww * 0.5, ln.lineH * 0.44, ww * up, 7, 3.5);
        ctx.fill();
      }

      ctx.restore();
      x += ww + ln.wordGap;
    }

    curY += ln.lineH + lineGap;
  }

  ctx.restore();
}

// ============================================================================
// LIVE A-ROLL PRESENTER + KINETIC VISUAL OVERLAYS
// ============================================================================
function drawPresenterFrame(ctx, arollCanvas, t) {
  let zoom = 1.22;
  if (t < 2.45) {
    // Rhythmic push + subtle emphasis bump on "does not hide"
    const base = lerp(1.20, 1.26, norm(t, 0.00, 2.45));
    const bump = 0.045 * Math.sin(clamp(norm(t, 0.90, 1.80)) * Math.PI);
    zoom = base + bump;
  } else if (t >= 4.35 && t < 7.85) zoom = lerp(1.22, 1.29, norm(t, 4.35, 7.85));
  else if (t >= 11.20 && t < 12.65) zoom = lerp(1.29, 1.35, norm(t, 11.20, 12.65));
  else if (t >= 16.55 && t < 18.60) zoom = lerp(1.22, 1.30, norm(t, 16.55, 18.60));
  else if (t >= 28.28 && t < 30.35) zoom = lerp(1.22, 1.38, easeInOutCubic(norm(t, 28.28, 30.35)));
  else if (t >= 35.05 && t < 37.36) zoom = lerp(1.25, 1.33, norm(t, 35.05, 37.36));
  else if (t >= 43.80) zoom = lerp(1.24, 1.32, norm(t, 43.80, 45.67));

  ctx.fillStyle = '#0F141D';
  ctx.fillRect(0, 0, W, H);

  const sw = W / zoom;
  const sh = H / zoom;
  const sx = (W - sw) * 0.45;
  const sy = (H - sh) * 0.46;
  ctx.drawImage(arollCanvas, sx, sy, sw, sh, 0, 0, W, H);

  // Subtle contrast protection band behind y=1045 captions
  const band = ctx.createLinearGradient(0, 820, 0, 1280);
  band.addColorStop(0, 'rgba(15, 20, 29, 0)');
  band.addColorStop(0.32, 'rgba(15, 20, 29, 0.34)');
  band.addColorStop(0.68, 'rgba(15, 20, 29, 0.34)');
  band.addColorStop(1, 'rgba(15, 20, 29, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 820, W, 460);

  // 1) Opener (0.08..2.42s): Sleek top-right Incognito badge that slashes on "does not hide"
  if (t >= 0.08 && t < 2.45) {
    const enter = easeOutBack(norm(t, 0.08, 0.42), 1.35);
    const slashP = easeInOutCubic(norm(t, 1.18, 1.62));
    const bx = W - 134;
    const by = 220;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(enter, enter);
    ctx.fillStyle = 'rgba(15, 20, 29, 0.80)';
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    drawFlatIncognitoMark(ctx, 0, 4, 0.46, '#FFFFFF');
    if (slashP > 0.02) {
      ctx.strokeStyle = C.laser;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-42, 40);
      ctx.lineTo(lerp(-42, 42, slashP), lerp(40, -40, slashP));
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2) A-Roll (4.35..7.85s): Viewfinder corner brackets + Live 99% Telemetry Meter
  if (t >= 4.40 && t < 7.82) {
    const p = easeOutQuart(norm(t, 4.40, 4.82));
    drawViewfinderBrackets(ctx, 52, 148, W - 104, H - 310, 32, p * 0.32, '#FFFFFF');

    const pct = Math.round(lerp(24, 99, easeOutQuart(norm(t, 4.70, 6.85))));
    const bw = 278;
    const bh = 112;
    const bx = W - 64 - bw;
    const by = Math.round(164 + (1 - p) * 16);

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = 'rgba(15, 20, 29, 0.82)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 22);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 19px InterSemi';
    drawTight(ctx, 'Device recognition', bx + 24, by + 34, -0.2, 'left');

    ctx.fillStyle = pct >= 90 ? C.laser : C.capAccent;
    ctx.font = '900 38px InterBlack';
    drawTight(ctx, `${pct}%`, bx + 24, by + 74, -1.2, 'left');

    for (let i = 0; i < 6; i++) {
      const active = pct >= (i + 1) * 16;
      ctx.fillStyle = active ? (pct >= 90 ? C.laser : C.capAccent) : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.roundRect(bx + 148 + i * 18, by + 56, 11, 32, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3) A-Roll (16.58..18.58s): Crisp Cobalt-to-Magenta circular focus ring framing Mia
  if (t >= 16.58 && t < 18.60) {
    const rp = easeOutQuart(norm(t, 16.60, 17.12));
    const rot = (t - 16.58) * 0.8;
    ctx.save();
    ctx.translate(W * 0.51, 560);
    ctx.globalAlpha = rp * 0.62;
    ctx.strokeStyle = t > 17.85 ? C.laser : C.capAccent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 295, rot, rot + Math.PI * 1.68 * rp);
    ctx.stroke();
    ctx.restore();
  }

  // 4) Dramatic Suspense Darkening Vignette during 0.70s Silence Drop (28.75..29.65s)
  if (t >= 28.55 && t < 30.35) {
    const dIn = norm(t, 28.55, 28.95);
    const dOut = 1 - norm(t, 29.55, 30.15);
    const vigA = clamp(dIn * dOut) * 0.44;
    if (vigA > 0.01) {
      const vg = ctx.createRadialGradient(W / 2, 560, 240, W / 2, 760, 1150);
      vg.addColorStop(0, 'rgba(15, 20, 29, 0)');
      vg.addColorStop(1, `rgba(15, 20, 29, ${vigA})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // 5) Ad Network Instant Match Badge with counting 0.00s -> 0.04s readout (35.12..37.30s)
  if (t >= 35.12 && t < 37.30) {
    const p = easeOutQuart(norm(t, 35.12, 35.50));
    const ms = lerp(0.00, 0.04, easeOutCubic(norm(t, 35.22, 35.65))).toFixed(2);
    const bw = 340;
    const bh = 74;
    const bx = W - 64 - bw;
    const by = Math.round(164 + (1 - p) * 16);

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = 'rgba(15, 20, 29, 0.84)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 37);
    ctx.fill();

    ctx.fillStyle = C.laser;
    ctx.beginPath();
    ctx.arc(bx + 38, by + bh / 2, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px InterBold';
    drawTight(ctx, `Ad ID matched: ${ms}s`, bx + 64, by + bh / 2, -0.3, 'left');
    ctx.restore();
  }

  // 6) Finale Protected Badge (43.86..45.65s)
  if (t >= 43.86) {
    const p = easeOutQuart(norm(t, 43.86, 44.24));
    const bw = 310;
    const bh = 74;
    const bx = W - 64 - bw;
    const by = Math.round(164 + (1 - p) * 16);

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = 'rgba(15, 20, 29, 0.84)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 37);
    ctx.fill();

    drawFlatCheckCircle(ctx, bx + 38, by + bh / 2, 16, p, C.mint, '#FFFFFF');

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px InterBold';
    drawTight(ctx, 'Score: Protected', bx + 70, by + bh / 2, -0.3, 'left');
    ctx.restore();
  }
}

// ============================================================================
// SCENE SCHEDULE + 4 CHOREOGRAPHED AFTER-EFFECTS TRANSITIONS (0.28s)
// ============================================================================
const SCENES = [
  { id: 'cookiesFull', start: 2.45,  end: 4.35 },
  { id: 'splitWipe',   start: 7.85,  end: 11.20 },
  { id: 'observers',   start: 12.78, end: 16.55 },
  { id: 'polygon',     start: 18.60, end: 28.28 },
  { id: 'crowdTabs',   start: 30.35, end: 35.05 },
  { id: 'browsers',    start: 37.36, end: 42.65 },
  { id: 'gaugeFull',   start: 42.65, end: 43.86 },
];
const TR = 0.24;

// Intentional transition styles at exact cut boundaries
const BOUNDARY_STYLE = {
  '2.45': 'slideUp',       // Full Mia -> Full Cookies Blocked card pushes cleanly up
  '4.35': 'zoomDissolve',  // Cookies Blocked -> Full Mia
  '7.85': 'shutters',      // Full Mia -> Split Wipe via 12 vertical shutter blinds (Ref #1 style!)
  '11.20': 'zoomDissolve', // Split Wipe -> Full Mia
  '12.78': 'irisOut',      // Full Mia -> Radial Radar expands circularly cleanly after "local history."
  '16.55': 'zoomDissolve', // Radial Radar -> Full Mia
  '18.60': 'shutters',     // Full Mia -> Polygon Web via architectural vertical shutters
  '28.28': 'zoomDissolve', // Polygon Web -> Dramatic Full Mia
  '30.35': 'irisOut',      // Dramatic Mia -> Crowd Matrix dot zooms out smoothly
  '35.05': 'zoomDissolve', // Twin Tabs -> Full Mia
  '37.36': 'slideUp',      // Full Mia -> Switch Browsers pushes cleanly up
  '42.65': 'slideLeft',    // Switch Browsers -> Cover Your Tracks Gauge slides cleanly left
  '43.86': 'irisOut',      // Cover Your Tracks Gauge -> Iris opens smoothly onto Mia Finale!
};

function isFullLightScene(id) {
  return id !== null;
}

function renderLayer(ctx, id, arollCanvas, bg, t) {
  if (!id) drawPresenterFrame(ctx, arollCanvas, t);
  else if (id === 'cookiesFull') renderSceneCookiesBlockedFull(ctx, bg, t);
  else if (id === 'splitWipe') renderSceneSplitWipe(ctx, bg, t);
  else if (id === 'observers') renderSceneRadialObservers(ctx, bg, t);
  else if (id === 'polygon') renderScenePolygonFingerprint(ctx, bg, t);
  else if (id === 'crowdTabs') renderSceneCrowdAndTabs(ctx, bg, t);
  else if (id === 'browsers') renderSceneBrowserShields(ctx, bg, t);
  else if (id === 'gaugeFull') renderSceneGaugeFull(ctx, bg, t);
}

function sceneIdAt(t) {
  const s = SCENES.find((sc) => t >= sc.start && t < sc.end);
  return s ? s.id : null;
}

function drawChoreographedTransition(ctx, fromC, toC, pRaw, style) {
  const p = easeInOutQuart(pRaw);

  if (style === 'slideUp') {
    const outScale = lerp(1.0, 0.94, p);
    ctx.fillStyle = '#0F141D';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2 - p * 180);
    ctx.scale(outScale, outScale);
    ctx.globalAlpha = 1 - p * 0.4;
    ctx.drawImage(fromC, -W / 2, -H / 2);
    ctx.restore();

    ctx.drawImage(toC, 0, (1 - p) * H);
    return;
  }

  if (style === 'slideLeft') {
    ctx.drawImage(fromC, -p * W * 0.35, 0);
    ctx.drawImage(toC, (1 - p) * W, 0);
    return;
  }

  if (style === 'shutters') {
    ctx.drawImage(fromC, 0, 0);
    const cols = 12;
    const colW = W / cols;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      const localP = easeInOutCubic(clamp((pRaw * 1.35 - (i / cols) * 0.35)));
      const w = colW * localP;
      if (w > 0.5) {
        ctx.rect(i * colW, 0, w + 1, H);
      }
    }
    ctx.clip();
    ctx.drawImage(toC, 0, 0);
    ctx.restore();
    return;
  }

  if (style === 'irisOut') {
    ctx.drawImage(fromC, 0, 0);
    const r = p * 1240;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(toC, 0, 0);
    ctx.restore();
    return;
  }

  // Default: smooth cross-zoom scale settle
  const outSc = lerp(1.0, 1.04, p);
  const inSc = lerp(1.03, 1.0, p);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(outSc, outSc);
  ctx.drawImage(fromC, -W / 2, -H / 2);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(W / 2, H / 2);
  ctx.scale(inSc, inSc);
  ctx.drawImage(toC, -W / 2, -H / 2);
  ctx.restore();
}

// ============================================================================
// STREAMING FFMPEG PIPE
// ============================================================================
async function main() {
  const bg = buildTitaniumCanvas();
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
  const tStart = Date.now();

  const mainC = createCanvas(W, H);
  const ctx = mainC.getContext('2d');
  const arollC = createCanvas(W, H);
  const arollCtx = arollC.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  if (BENCH_ONLY) {
    const sampleTimes = [1.45, 3.25, 8.8, 14.8, 25.9, 31.2, 40.9, 43.4, 44.5];
    const b0 = Date.now();
    for (let rep = 0; rep < 3; rep++) {
      for (const st of sampleTimes) {
        const id = sceneIdAt(st);
        renderLayer(ctx, id, arollC, bg, st);
        if (!isFullLightScene(id)) {
          for (const cap of CAPTIONS) {
            if (st >= cap.start && st <= cap.end) {
              drawStackedCaption(ctx, cap, st, 1);
              break;
            }
          }
        }
        ctx.getImageData(0, 0, W, H);
      }
    }
    const elapsed = (Date.now() - b0) / 1000;
    const nFrames = sampleTimes.length * 3;
    console.log(
      `BENCH: ${nFrames} mixed frames in ${elapsed.toFixed(2)}s -> ${(nFrames / elapsed).toFixed(2)} fps (est total ${Math.round(TOTAL_FRAMES / (nFrames / elapsed))}s)`
    );
    return;
  }

  const decoder = spawn(
    'ffmpeg',
    ['-v', 'error', '-i', RAW_VIDEO, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-vsync', 'passthrough', 'pipe:1'],
    { stdio: ['ignore', 'pipe', 'inherit'] }
  );

  const encoder = spawn(
    'ffmpeg',
    [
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

  const boundaries = Array.from(
    new Set(SCENES.flatMap((s) => [s.start, s.end]).filter((b) => b > 0.05 && b < 45.60))
  ).sort((a, b) => a - b);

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
      const bnd = boundaries.find((b) => Math.abs(t - b) < TR / 2);

      if (bnd !== undefined) {
        const fromId = sceneIdAt(bnd - 0.02);
        const toId = sceneIdAt(bnd + 0.02);
        if (fromId !== toId) {
          const p = norm(t, bnd - TR / 2, bnd + TR / 2);
          renderLayer(ctxA, fromId, arollC, bg, t);
          if (!isFullLightScene(fromId)) {
            for (const cap of CAPTIONS) {
              if (t >= cap.start && t <= cap.end) {
                drawStackedCaption(ctxA, cap, t, 1);
                break;
              }
            }
          }
          renderLayer(ctxB, toId, arollC, bg, t);
          if (!isFullLightScene(toId)) {
            for (const cap of CAPTIONS) {
              if (t >= cap.start && t <= cap.end) {
                drawStackedCaption(ctxB, cap, t, 1);
                break;
              }
            }
          }
          const style = BOUNDARY_STYLE[bnd.toFixed(2)] || 'zoomDissolve';
          drawChoreographedTransition(ctx, bufA, bufB, p, style);
        } else {
          renderLayer(ctx, toId, arollC, bg, t);
          if (!isFullLightScene(toId)) {
            for (const cap of CAPTIONS) {
              if (t >= cap.start && t <= cap.end) {
                drawStackedCaption(ctx, cap, t, 1);
                break;
              }
            }
          }
        }
      } else {
        const curId = sceneIdAt(t);
        renderLayer(ctx, curId, arollC, bg, t);
        if (!isFullLightScene(curId)) {
          for (const cap of CAPTIONS) {
            if (t >= cap.start && t <= cap.end) {
              drawStackedCaption(ctx, cap, t, 1);
              break;
            }
          }
        }
      }

      const outPixels = ctx.getImageData(0, 0, W, H).data;
      const ok = encoder.stdin.write(Buffer.from(outPixels.buffer, outPixels.byteOffset, FRAME_BYTES));
      if (!ok) await waitDrain();

      frameIdx++;
      if (frameIdx % 120 === 0 || frameIdx === TOTAL_FRAMES) {
        const el = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(
          `Rendered ${frameIdx}/${TOTAL_FRAMES} (${Math.round((frameIdx / TOTAL_FRAMES) * 100)}%) in ${el}s [${(frameIdx / Math.max(0.1, (Date.now() - tStart) / 1000)).toFixed(2)} fps]`
        );
      }
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(
    `DONE Incognito Machine Flat v4 -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${frameIdx} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
